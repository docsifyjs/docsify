import { stripIndent } from 'common-tags';
import {
  getParentPath,
  getPath,
  isAbsolutePath,
  stringifyQuery,
} from '../router/util.js';
import { get } from '../util/ajax.js';

const cached = new Map();

// How many levels of markdown includes are expanded inside one another.
const MAX_EMBED_DEPTH = 10;

/**
 * Resolves a URL to an absolute form with `.` and `..` segments collapsed.
 *
 * @param {string} url - The URL to resolve.
 * @returns {string} - The absolute URL, or `url` if it can't be parsed.
 */
function normalizeUrl(url) {
  try {
    return new URL(url, window.location.href).href;
  } catch {
    // Keep the raw URL; fetching it fails anyway.
    return url;
  }
}

/**
 * Builds the key used to detect circular includes, so the same file (and
 * fragment) reached through different relative paths gives the same key.
 *
 * @param {string} url - The include URL.
 * @param {string} [fragment] - The `:fragment` of the include, if any.
 * @returns {string} - The key for this include.
 */
function getEmbedKey(url, fragment = '') {
  return `${normalizeUrl(url).split('#')[0]}#${fragment}`;
}

/**
 * Builds the getEmbedKey key of the current page from the URL its content is
 * fetched from, so every heading (`?id=`) of a page gives the same key.
 *
 * @param {any} router - The docsify router.
 * @returns {string} - The key for the current page.
 */
function getPageKey(router) {
  const { path, query } = router.parse();
  return getEmbedKey(router.getFile(path) + stringifyQuery(query, ['id']));
}

/**
 * Extracts the content between matching fragment markers in the text.
 *
 * Supported markers:
 * - ### [fragment] ... ### [fragment]
 * - /// [fragment] ... /// [fragment]
 *
 * @param {string} text - The input text that may contain embedded fragments.
 * @param {string} fragment - The fragment identifier to search for.
 * @param {boolean} fullLine - Boolean flag to enable full-line matching of fragment identifiers.
 * @returns {string} - The extracted and dedented content, or an empty string if not found.
 */
function extractFragmentContent(text, fragment, fullLine) {
  if (!fragment) {
    return text;
  }
  let fragmentRegex = `(?:###|\\/\\/\\/)\\s*\\[${fragment}\\]`;
  const contentRegex = `[\\s\\S]*?`;
  if (fullLine) {
    // Match full line containing fragment identifier (e.g. /// [demo])
    fragmentRegex = `.*${fragmentRegex}.*\n`;
  }
  const pattern = new RegExp(
    `(?:${fragmentRegex})(${contentRegex})(?:${fragmentRegex})`,
  ); // content is the capture group
  const match = text.match(pattern);
  return stripIndent((match || [])[1] || '').trim();
}

function walkFetchEmbed({ embedTokens, compile, fetch, frontMatter }, cb) {
  if (!embedTokens.length) {
    return cb({});
  }

  const processStep = step => {
    const currentToken = embedTokens[step];

    const next = text => {
      let embedToken;
      if (text) {
        if (currentToken.embed.type === 'markdown') {
          let path = currentToken.embed.url.split('/');
          path.pop();
          path = path.join('/');
          // The include URL already has an origin when basePath is a full URL
          const origin = isAbsolutePath(path)
            ? ''
            : `${window.location.protocol}//${window.location.host}`;
          // Resolves relative links to absolute
          text = text.replace(/\[([^[\]]+)\]\(([^)]+)\)/g, x => {
            const linkBeginIndex = x.indexOf('(');
            if (x.slice(linkBeginIndex, linkBeginIndex + 2) === '(.') {
              return (
                x.substring(0, linkBeginIndex) +
                `(${origin}${path}/` +
                x.substring(linkBeginIndex + 1, x.length - 1) +
                ')'
              );
            }
            return x;
          });

          // This may contain YAML front matter and will need to be stripped.
          const frontMatterInstalled = frontMatter?.installed;
          if (frontMatterInstalled) {
            text = frontMatter?.parseMarkdown(text);
          }

          if (currentToken.embed.fragment) {
            text = extractFragmentContent(
              text,
              currentToken.embed.fragment,
              currentToken.embed.omitFragmentLine,
            );
          }

          embedToken = compile.lexer(text);
        } else if (currentToken.embed.type === 'code') {
          if (currentToken.embed.fragment) {
            text = extractFragmentContent(
              text,
              currentToken.embed.fragment,
              currentToken.embed.omitFragmentLine,
            );
          }

          embedToken = compile.lexer(
            '```' +
              currentToken.embed.lang +
              '\n' +
              text.replace(/`/g, '@DOCSIFY_QM@') +
              '\n```\n',
          );
        } else if (currentToken.embed.type === 'mermaid') {
          embedToken = [
            {
              type: 'html',
              text: /* html */ `<div class="mermaid">\n${text}\n</div>`,
            },
          ];
          /** @type {any} */ (embedToken).links = {};
        } else {
          embedToken = [{ type: 'html', text }];
          /** @type {any} */ (embedToken).links = {};
        }
      }

      cb({
        token: currentToken,
        embedToken,
        rowIndex: currentToken.rowIndex,
        cellIndex: currentToken.cellIndex,
        tokenRef: currentToken.tokenRef,
      });

      if (step + 1 >= embedTokens.length) {
        cb({});
      } else {
        processStep(step + 1);
      }
    };

    if (currentToken.embed.url) {
      get(currentToken.embed.url).then(next, () => next());
    } else {
      next(currentToken.embed.html);
    }
  };

  processStep(0);
}

/**
 * Finds the include links in paragraphs and table cells of a token list.
 *
 * @param {any[]} tokens - Tokens produced by the marked lexer.
 * @param {any} compiler - The docsify compiler.
 * @param {string} [basePath] - Directory used to resolve relative include
 * paths. Defaults to the directory of the current route.
 * @returns {any[]} - The include descriptors to fetch.
 */
function collectEmbedTokens(tokens, compiler, basePath) {
  const embedTokens = [];

  tokens.forEach((token, index) => {
    if (token.type === 'paragraph') {
      (token.tokens || []).forEach(
        (
          /** @type {{ type: string; href: any; title: any; }} */ inlineToken,
          inlineIndex,
        ) => {
          if (inlineToken.type !== 'link') {
            return;
          }

          const embed = compiler.compileEmbed(
            inlineToken.href,
            inlineToken.title,
            basePath,
          );
          if (embed) {
            embedTokens.push({
              index,
              tokenRef: token,
              inlineIndex,
              embed,
            });
          }
        },
      );
    } else if (token.type === 'table') {
      token.rows.forEach((row, rowIndex) => {
        row.forEach((cell, cellIndex) => {
          (cell.tokens || []).forEach((inlineToken, inlineIndex) => {
            if (inlineToken.type !== 'link') {
              return;
            }

            const embed = compiler.compileEmbed(
              inlineToken.href,
              inlineToken.title,
              basePath,
            );
            if (embed) {
              embedTokens.push({
                index,
                tokenRef: token,
                rowIndex,
                cellIndex,
                inlineIndex,
                embed,
              });
            }
          });
        });
      });
    }
  });

  return embedTokens;
}

/**
 * Places one fetched embed into the token list held by `state`.
 *
 * `state.moves` and `state.tokenInsertState` keep track of which tokens have
 * been embedded so far, so that we know where to insert the embedded tokens
 * as they are returned.
 *
 * @param {{ tokens: any, links: any, moves: any[], tokenInsertState: WeakMap<any, any> }} state
 * @param {any} result - A result passed to the walkFetchEmbed callback.
 */
function applyEmbed(
  state,
  { embedToken, token, rowIndex, cellIndex, tokenRef },
) {
  const { moves, tokenInsertState } = state;

  Object.assign(state.links, embedToken.links);

  if (typeof rowIndex === 'number' && typeof cellIndex === 'number') {
    const cell = tokenRef.rows[rowIndex][cellIndex];
    if (typeof token.inlineIndex === 'number') {
      cell.embedTokenMap ||= {};
      const existing = cell.embedTokenMap[token.inlineIndex];
      cell.embedTokenMap[token.inlineIndex] = existing
        ? existing.concat(embedToken)
        : embedToken;
    }

    // Keep the flattened array for backward compatibility with older render paths.
    if (cell.embedTokens && cell.embedTokens.length) {
      cell.embedTokens = cell.embedTokens.concat(embedToken);
    } else {
      cell.embedTokens = embedToken;
    }
  } else if (tokenRef.type === 'paragraph') {
    if (typeof token.inlineIndex === 'number') {
      tokenRef.embedTokenMap ||= {};
      const existing = tokenRef.embedTokenMap[token.inlineIndex];
      tokenRef.embedTokenMap[token.inlineIndex] = existing
        ? existing.concat(embedToken)
        : embedToken;
    }

    // Keep a flattened form as a fallback for custom renderers.
    if (tokenRef.embedTokens && tokenRef.embedTokens.length) {
      tokenRef.embedTokens = tokenRef.embedTokens.concat(embedToken);
    } else {
      tokenRef.embedTokens = embedToken;
    }
  } else {
    const insertState = tokenInsertState.get(tokenRef);

    if (insertState) {
      const insertAt = insertState.nextIndex;

      state.tokens = state.tokens
        .slice(0, insertAt)
        .concat(embedToken, state.tokens.slice(insertAt));
      moves.push({ start: insertAt, delta: embedToken.length });
      insertState.nextIndex = insertAt + embedToken.length;
    } else {
      // iterate through the array of previously inserted tokens
      // to determine where the current embedded tokens should be inserted
      let index = token.index;
      moves.forEach(pos => {
        if (index > pos.start) {
          index += pos.delta;
        }
      });

      state.tokens = state.tokens
        .slice(0, index)
        .concat(embedToken, state.tokens.slice(index + 1));
      moves.push({ start: index, delta: embedToken.length - 1 });
      tokenInsertState.set(tokenRef, {
        nextIndex: index + embedToken.length,
      });
    }
  }
}

/**
 * Fetches the includes found in `tokens` and merges them in. Markdown
 * includes are expanded recursively, resolving their relative include paths
 * against the included file's directory. An include that would revisit a
 * file (or the same fragment of it) in its own include chain, or go deeper
 * than MAX_EMBED_DEPTH, is left as a plain link.
 *
 * @param {{ compiler: any, tokens: any, fetch?: any, basePath?: string, depth: number, visited: Set<string> }} options - `visited` holds
 * the getEmbedKey keys of the current page and its include chain.
 * @param {(tokens: any) => void} done - Called with the expanded tokens.
 */
function expandEmbeds(
  { compiler, tokens, fetch, basePath, depth, visited },
  done,
) {
  const compile = compiler._marked;
  const frontMatter = compiler.config.frontMatter;
  const embedTokens = collectEmbedTokens(tokens, compiler, basePath).filter(
    ({ embed }) => {
      if (embed.type !== 'markdown') {
        return true;
      }
      if (isAbsolutePath(embed.url)) {
        // Collapse `.` and `..` left by the relative link rewrite above.
        embed.url = normalizeUrl(embed.url);
      }
      if (visited.has(getEmbedKey(embed.url, embed.fragment))) {
        // eslint-disable-next-line no-console
        console.warn(`Docsify: skipped circular include of ${embed.url}`);
        return false;
      }
      if (depth >= MAX_EMBED_DEPTH) {
        // eslint-disable-next-line no-console
        console.warn(
          `Docsify: skipped include of ${embed.url}, includes can be nested at most ${MAX_EMBED_DEPTH} levels deep`,
        );
        return false;
      }
      return true;
    },
  );
  const results = [];
  // One pending slot for the fetch walk plus one per nested expansion.
  let pending = 1;

  const finish = () => {
    pending -= 1;
    if (pending) {
      return;
    }

    const state = {
      tokens,
      links: tokens.links || {},
      moves: [],
      tokenInsertState: new WeakMap(),
    };
    // Apply in document order, regardless of when nested includes finished.
    results.forEach(result => applyEmbed(state, result));
    state.tokens.links = state.links;
    done(state.tokens);
  };

  walkFetchEmbed({ compile, embedTokens, fetch, frontMatter }, result => {
    const { token, embedToken } = result;

    if (!token) {
      return finish();
    }
    if (!embedToken) {
      return;
    }

    results.push(result);

    if (token.embed.type === 'markdown') {
      const { url, fragment } = token.embed;

      pending += 1;
      expandEmbeds(
        {
          compiler,
          tokens: embedToken,
          fetch,
          basePath: getParentPath(url),
          depth: depth + 1,
          visited: new Set(visited).add(getEmbedKey(url, fragment)),
        },
        expanded => {
          result.embedToken = expanded;
          finish();
        },
      );
    }
  });
}

export function prerenderEmbed({ compiler, raw = '', fetch }, done) {
  // Match the base used by compileEmbed to resolve relative includes.
  const contentDirectory = getPath(
    compiler.contentBase,
    getParentPath(compiler.router.getCurrentPath()),
  );
  const pageKey = getPageKey(compiler.router);
  // The expansion depends on the directory that relative includes resolve
  // against and on the page that starts the include chain. An alias can serve
  // the same file from several directories, so neither implies the other.
  const cacheKey = JSON.stringify([contentDirectory, pageKey]);
  let pageCache = cached.get(cacheKey);
  if (!pageCache) {
    pageCache = new Map();
    cached.set(cacheKey, pageCache);
  }

  const hit = pageCache.get(raw);
  if (hit) {
    const copy = hit.tokens.slice();
    copy.links = hit.links;
    return done(copy);
  }

  expandEmbeds(
    {
      compiler,
      tokens: compiler._marked.lexer(raw),
      fetch,
      depth: 0,
      // Seed with the current page so including it is caught at every level.
      visited: new Set([pageKey]),
    },
    tokens => {
      pageCache.set(raw, { tokens: tokens.concat(), links: tokens.links });
      done(tokens);
    },
  );
}
