import {
  getAndRemoveHeadingId,
  removeAtag,
  getAndRemoveDocsifyIgnoreConfig,
} from '../utils.js';
import { emojify } from '../emojify.js';
import { slugify } from '../slugify.js';
import { stripUrlExceptId } from '../../router/util.js';

export const headingCompiler = ({ renderer, router, compiler }) =>
  (renderer.heading = function ({ tokens, depth, text }) {
    const parsedText = this.parser.parseInline(tokens);
    let { str, id } = getAndRemoveHeadingId(parsedText);
    const nextToc = { depth, title: str };

    const { content, ignoreAllSubs, ignoreSubHeading } =
      getAndRemoveDocsifyIgnoreConfig(str);
    str = content.trim();

    // The sidebar is built from the toc and not compiled again
    const { noEmoji, nativeEmoji } = compiler.config;
    const title = removeAtag(str);
    nextToc.title = noEmoji ? title : emojify(title, nativeEmoji);
    nextToc.ignoreAllSubs = ignoreAllSubs;
    nextToc.ignoreSubHeading = ignoreSubHeading;
    const slug = slugify(id || text);
    const url = router.toURL(router.getCurrentPath(), { id: slug });
    nextToc.slug = stripUrlExceptId(url);

    if (compiler.blockquoteDepth === 0) {
      compiler.toc.push(nextToc);
    }

    // Note: tabindex="-1" allows programmatically focusing on heading
    // elements after navigation. This is preferred over focusing on the link
    // within the heading because it matches the focus behavior of screen
    // readers when navigating page content.
    return `<h${depth} id="${slug}" tabindex="-1"><a href="${url}" data-id="${slug}" class="anchor"><span>${str}</span></a></h${depth}>`;
  });
