import { isExternal, noop } from '../../util/core.js';
import { on } from '../../util/dom.js';
import {
  getClickedLink,
  getPath,
  getSidebarNavigationTarget,
  isCurrentContextNavigation,
  parseQuery,
} from '../util.js';
import { History } from './base.js';

export class HTML5History extends History {
  mode = 'history';

  getCurrentPath() {
    const base = this.getBasePath();
    let path = window.location.pathname;

    if (base && path.indexOf(base) === 0) {
      path = path.slice(base.length);
    }

    return (path || '/') + window.location.search + window.location.hash;
  }

  /**
   * @param {(params: any) => void} [cb]
   * @param {AbortSignal} [signal]
   */
  onchange(cb = noop, signal = undefined) {
    on(
      'click',
      e => {
        const el = getClickedLink(e);

        if (el && isCurrentContextNavigation(e, el) && !isExternal(el.href)) {
          e.preventDefault();
          const url = el.href;
          window.history.pushState({ key: url }, '', url);
          cb({
            focusTarget: getSidebarNavigationTarget(el),
            source: 'navigate',
          });
        }
      },
      { signal },
    );

    on(
      'popstate',
      () => {
        cb({ source: 'history' });
      },
      { signal },
    );
  }

  /**
   * Parse the url
   * @param {string} [path=location.href] URL to be parsed
   * @return {import('../index.js').Route} { path, query, file, response }
   */
  parse(path = location.href) {
    let query = '';

    const queryIndex = path.indexOf('?');
    if (queryIndex >= 0) {
      query = path.slice(queryIndex + 1);
      path = path.slice(0, queryIndex);
    }

    const base = getPath(location.origin);
    const baseIndex = path.indexOf(base);

    if (baseIndex > -1) {
      path = path.slice(baseIndex + base.length);
    }

    return {
      path,
      file: this.getFile(path),
      query: parseQuery(query),
      response: {},
    };
  }

  normalize() {}
}
