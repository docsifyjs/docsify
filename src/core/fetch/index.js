import { getParentPath, stringifyQuery } from '../router/util.js';
import { noop, isExternal } from '../util/core.js';
import { get } from '../util/ajax.js';

/** @typedef {import('../Docsify.js').Constructor} Constructor */

/**
 * @template {!Constructor} T
 * @param {T} Base - The class to extend
 */
export function Fetch(Base) {
  return class Fetch extends Base {
    /**
     * @param {any} path
     * @param {any} qs
     * @param {any} file
     * @param {any} next
     * @param {any} vm
     * @param {any} [first]
     */
    #loadNested(path, qs, file, next, vm, first) {
      path = first ? path : path.replace(/\/$/, '');
      path = getParentPath(path);

      if (!path) {
        next('');
        return;
      }

      get(
        vm.router.getFile(path + file) + qs,
        false,
        vm.config.requestHeaders,
      ).then(next, _error => this.#loadNested(path, qs, file, next, vm));
    }

    /** @type {any} */
    #last;

    #isReady = false;

    /**
     * Incremented by every `$fetch()`. Async work started for a page checks it
     * so a slow load of an earlier page can't render over a newer one.
     */
    _fetchId = 0;

    /**
     * Wraps a callback so it is skipped if another page load has started since
     * the wrapper was created.
     * @param {Function} fn
     */
    #latest = fn => {
      const id = this._fetchId;
      return (/** @type {any[]} */ ...args) =>
        id === this._fetchId ? fn(...args) : undefined;
    };

    #abort = () => this.#last && this.#last.abort && this.#last.abort();

    /**
     * @param {any} url
     * @param {any} requestHeaders
     */
    #request = (url, requestHeaders) => {
      this.#abort();
      this.#last = get(url, true, requestHeaders);
      return this.#last;
    };

    /**
     * @param {any} path
     * @param {any} config
     */
    #get404Path = (path, config) => {
      const { notFoundPage, ext } = config;
      const defaultPath = '_404' + (ext || '.md');
      let key;
      let path404;

      switch (typeof notFoundPage) {
        case 'boolean':
          path404 = defaultPath;
          break;
        case 'string':
          path404 = notFoundPage;
          break;

        case 'object':
          key = Object.keys(notFoundPage)
            .sort((a, b) => b.length - a.length)
            .filter(k => path.match(new RegExp('^' + k)))[0];

          path404 = (key && notFoundPage[key]) || defaultPath;
          break;

        default:
          break;
      }

      return path404;
    };

    /**
     * @param {any} path
     * @param {any} qs
     * @param {any} loadSidebar
     * @param {any} cb
     */
    _loadSideAndNav(path, qs, loadSidebar, cb) {
      return () => {
        /**
         * @param {any} result
         */
        const renderSidebar = result => {
          this._renderSidebar(result);
          cb();
        };
        const renderLatestSidebar = this.#latest(renderSidebar);

        if (!loadSidebar) {
          // Although, we don't load sidebar from sidebar file, we still need call the render to auto generate sidebar from headings toc
          renderSidebar(null);
          return;
        }

        // Load sidebar from the sidebar file
        this.#loadNested(
          path,
          qs,
          loadSidebar,
          renderLatestSidebar,
          this,
          true,
        );
      };
    }

    _fetch(cb = noop) {
      const { query } = this.route;
      const { path } = this.route;

      // Prevent loading remote content via URL hash
      // Ex: https://foo.com/#//bar.com/file.md
      if (isExternal(path)) {
        history.replaceState(null, '', '#');
        this.router.normalize();
      } else {
        const qs = stringifyQuery(query, ['id']);
        const { loadNavbar, requestHeaders, loadSidebar } = this.config;
        // Abort last request

        const file = this.router.getFile(path);

        this.isRemoteUrl = isExternal(file);
        // Current page is html
        this.isHTML = /\.html$/g.test(file);

        // create a handler that should be called if content was fetched successfully
        /**
         * @param {any} text
         * @param {any} [opt]
         * @param {any} [response]
         */
        const contentFetched = this.#latest((text, opt, response) => {
          this.route.response = response;
          this._renderMain(
            text,
            opt,
            this._loadSideAndNav(path, qs, loadSidebar, cb),
          );
        });

        // and a handler that is called if content failed to fetch
        /**
         * @param {any} _error
         * @param {any} [response]
         */
        const contentFailedToFetch = this.#latest((_error, response) => {
          this.route.response = response;
          this._fetchFallbackPage(path, qs, cb) || this._fetch404(file, qs, cb);
        });

        // attempt to fetch content from a virtual route, and fallback to fetching the actual file
        if (!this.isRemoteUrl) {
          this.matchVirtualRoute(path).then(
            this.#latest((/** @type {any} */ contents) => {
              if (typeof contents === 'string') {
                contentFetched(contents);
              } else {
                this.#request(file + qs, requestHeaders).then(
                  contentFetched,
                  contentFailedToFetch,
                );
              }
            }),
          );
        } else {
          // if the requested url is not local, just fetch the file
          this.#request(file + qs, requestHeaders).then(
            contentFetched,
            contentFailedToFetch,
          );
        }

        // Load nav
        loadNavbar &&
          this.#loadNested(
            path,
            qs,
            loadNavbar,
            this.#latest((/** @type {string} */ text) => this._renderNav(text)),
            this,
            true,
          );
      }
    }

    _fetchCover() {
      const { coverpage, requestHeaders } = this.config;
      const query = this.route.query;
      const root = getParentPath(this.route.path);

      if (coverpage) {
        let path = null;
        const routePath = this.route.path;
        if (typeof coverpage === 'string') {
          if (routePath === '/') {
            path = coverpage;
          }
        } else if (Array.isArray(coverpage)) {
          path = coverpage.indexOf(routePath) > -1 && '_coverpage';
        } else {
          const cover = coverpage[routePath];
          path = cover === true ? '_coverpage' : cover;
        }

        const coverOnly = Boolean(path) && this.config.onlyCover;
        if (path) {
          path = this.router.getFile(root + path);
          this.coverIsHTML = /\.html$/g.test(path);
          get(path + stringifyQuery(query, ['id']), false, requestHeaders).then(
            this.#latest(text => this._renderCover(text, coverOnly)),
          );
        } else {
          this._renderCover(null, coverOnly);
        }

        return coverOnly;
      }
    }

    $fetch(cb = noop, onNavigate = this.onNavigate.bind(this)) {
      this._fetchId++;

      const done = () => {
        this.callHook('doneEach');
        cb();

        if (!this.#isReady) {
          this.#isReady = true;
          this.callHook('ready');
        }
      };

      const onlyCover = this._fetchCover();

      if (onlyCover) {
        done();
      } else {
        this._fetch(() => {
          onNavigate();
          done();
        });
      }
    }

    /**
     * @param {any} path
     * @param {any} qs
     * @param {any} [cb]
     */
    _fetchFallbackPage(path, qs, cb = noop) {
      const {
        requestHeaders,
        fallbackLanguages,
        fallbackDefaultLanguage,
        loadSidebar,
      } = this.config;

      if (!fallbackLanguages) {
        return false;
      }

      const local = path.split('/')[1];

      if (fallbackLanguages.indexOf(local) === -1) {
        return false;
      }

      const newPath = this.router.getFile(
        path.replace(new RegExp(`^/${local}`), fallbackDefaultLanguage),
      );
      const req = this.#request(newPath + qs, requestHeaders);

      req.then(
        /**
         * @param {any} text
         * @param {any} [opt]
         */
        this.#latest((text, opt) =>
          this._renderMain(
            text,
            opt,
            this._loadSideAndNav(path, qs, loadSidebar, cb),
          ),
        ),
        /** @param {any} _error */
        this.#latest(_error => this._fetch404(path, qs, cb)),
      );

      return true;
    }

    /**
     * Load the 404 page
     * @param {String} path URL to be loaded
     * @param {*} qs TODO: define
     * @param {Function} cb Callback
     * @returns {Boolean} True if the requested page is not found
     */
    _fetch404(path, qs, cb = noop) {
      const { loadSidebar, requestHeaders, notFoundPage } = this.config;

      const fnLoadSideAndNav = this._loadSideAndNav(path, qs, loadSidebar, cb);
      if (notFoundPage) {
        const path404 = this.#get404Path(path, this.config);

        this.#request(this.router.getFile(path404), requestHeaders).then(
          /**
           * @param {any} text
           * @param {any} [opt]
           */
          this.#latest((text, opt) =>
            this._renderMain(text, opt, fnLoadSideAndNav),
          ),
          /** @param {any} _error */
          this.#latest(_error => this._renderMain(null, {}, fnLoadSideAndNav)),
        );
        return true;
      }

      this._renderMain(null, {}, fnLoadSideAndNav);
      return false;
    }

    initFetch() {
      this.$fetch();
    }
  };
}
