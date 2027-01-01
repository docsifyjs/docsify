import {
  init as initComponent,
  update as updateComponent,
} from './component.js';
import { init as initSearch } from './search.js';

/**
 * @type {{
 *   placeholder: string;
 *   noData: string;
 *   paths: string[] | 'auto';
 *   depth: number;
 *   maxAge: number;
 *   namespace?: string;
 *   pathNamespaces?: RegExp | string[];
 *   keyBindings: string[];
 *   insertAfter?: string;
 *   insertBefore?: string;
 *   resultSource?: 'none' | 'page' | 'breadcrumb';
 * }} */
const CONFIG = {
  placeholder: 'Type to search',
  noData: 'No Results!',
  paths: 'auto',
  depth: 2,
  maxAge: 86400000, // 1 day
  namespace: undefined,
  pathNamespaces: undefined,
  keyBindings: ['/', 'meta+k', 'ctrl+k'],
  insertAfter: undefined, // CSS selector
  insertBefore: undefined, // CSS selector
  resultSource: 'none', // 'none' | 'page' | 'breadcrumb'
};

const install = function (hook, vm) {
  const { util } = Docsify;
  const opts = vm.config.search || CONFIG;

  if (Array.isArray(opts)) {
    CONFIG.paths = opts;
  } else if (typeof opts === 'object') {
    CONFIG.paths = Array.isArray(opts.paths) ? opts.paths : 'auto';
    CONFIG.maxAge = util.isPrimitive(opts.maxAge) ? opts.maxAge : CONFIG.maxAge;
    CONFIG.placeholder = opts.placeholder || CONFIG.placeholder;
    CONFIG.noData = opts.noData || CONFIG.noData;
    CONFIG.depth = opts.depth || CONFIG.depth;
    CONFIG.namespace = opts.namespace || CONFIG.namespace;
    CONFIG.pathNamespaces = opts.pathNamespaces || CONFIG.pathNamespaces;
    CONFIG.keyBindings = opts.keyBindings || CONFIG.keyBindings;
    CONFIG.resultSource = opts.resultSource || CONFIG.resultSource;
  }

  const isAuto = CONFIG.paths === 'auto';

  hook.init(() => {
    const { keyBindings } = vm.config;

    // Add key bindings
    if (keyBindings.constructor === Object) {
      keyBindings.focusSearch = {
        bindings: CONFIG.keyBindings,
        async callback() {
          const sidebarElm = document.querySelector('.sidebar');

          const searchElm = /** @type {HTMLInputElement | null | undefined} */ (
            sidebarElm?.querySelector('input[type="search"]')
          );

          if (!sidebarElm || !searchElm) {
            return;
          }

          if (!sidebarElm.classList.contains('show')) {
            const sidebarToggleElm = /** @type {HTMLButtonElement | null} */ (
              document.querySelector('button.sidebar-toggle')
            );

            sidebarToggleElm?.click();
          }

          const focusedElm = document.activeElement;

          // Wait for the sidebar's transitions before focusing its search field.
          await Promise.allSettled(
            sidebarElm
              .getAnimations()
              .filter(animation => animation instanceof CSSTransition)
              .map(transition => transition.finished),
          );

          if (
            sidebarElm.classList.contains('show') &&
            document.activeElement === focusedElm
          ) {
            searchElm.focus();
          }
        },
      };
    }
  });
  hook.mounted(_ => {
    initComponent(CONFIG, vm);
    !isAuto && initSearch(CONFIG, vm);
  });
  hook.doneEach(_ => {
    updateComponent(CONFIG, vm);
    isAuto && initSearch(CONFIG, vm);
  });
};

window.$docsify = window.$docsify || {};
window.$docsify.plugins = [install, ...(window.$docsify.plugins || [])];
