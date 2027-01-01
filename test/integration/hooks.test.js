import docsifyInit from '../helpers/docsify-init.js';
import { waitForFunction } from '../helpers/wait-for.js';

// Suite
// -----------------------------------------------------------------------------
describe('hooks (sidebar, navbar, coverpage)', function () {
  test('beforeEach transforms sidebar markdown', async () => {
    await docsifyInit({
      config: {
        plugins: [
          function (hook) {
            hook.beforeEach(markdown =>
              markdown.replace('Sidebar Home', 'Sidebar Hooked'),
            );
          },
        ],
      },
      markdown: {
        homepage: '# Hello World',
        sidebar: `
          - [Sidebar Home](home)
        `,
      },
      waitForSelector: '.sidebar-nav a',
    });

    expect(document.querySelector('.sidebar-nav a').textContent).toContain(
      'Sidebar Hooked',
    );
  });

  test('afterEach transforms sidebar HTML', async () => {
    await docsifyInit({
      config: {
        plugins: [
          function (hook) {
            hook.afterEach(
              html => `${html}<span data-hook="sidebar-after"></span>`,
            );
          },
        ],
      },
      markdown: {
        homepage: '# Hello World',
        sidebar: `
          - [Sidebar Home](home)
        `,
      },
      waitForSelector: '.sidebar-nav a',
    });

    expect(
      document.querySelector('.sidebar-nav [data-hook="sidebar-after"]'),
    ).not.toBeNull();
  });

  test('beforeEach and afterEach apply to navbar markdown', async () => {
    await docsifyInit({
      config: {
        plugins: [
          function (hook) {
            hook.beforeEach(markdown =>
              markdown.replace('Nav Home', 'Nav Hooked'),
            );
            hook.afterEach(
              html => `${html}<span data-hook="nav-after"></span>`,
            );
          },
        ],
      },
      markdown: {
        homepage: '# Hello World',
        navbar: `
          - [Nav Home](home)
        `,
      },
      waitForSelector: '.app-nav a',
    });

    expect(document.querySelector('.app-nav a').textContent).toContain(
      'Nav Hooked',
    );
    expect(
      document.querySelector('.app-nav [data-hook="nav-after"]'),
    ).not.toBeNull();
  });

  test('beforeEach and afterEach apply to coverpage markdown', async () => {
    await docsifyInit({
      config: {
        plugins: [
          function (hook) {
            hook.beforeEach(markdown =>
              markdown.replace('Cover Title', 'Cover Hooked'),
            );
            hook.afterEach(
              html => `${html}<span data-hook="cover-after"></span>`,
            );
          },
        ],
      },
      markdown: {
        homepage: '# Hello World',
        coverpage: `
          # Cover Title

          > Cover description
        `,
      },
      waitForSelector: '.cover-main h1',
    });

    expect(document.querySelector('.cover-main').textContent).toContain(
      'Cover Hooked',
    );
    expect(
      document.querySelector('.cover-main [data-hook="cover-after"]'),
    ).not.toBeNull();
  });

  test('does not invoke hooks for the auto-generated sidebar', async () => {
    const beforeEachCalls = [];
    const afterEachCalls = [];

    await docsifyInit({
      config: {
        plugins: [
          function (hook) {
            hook.beforeEach(markdown => {
              beforeEachCalls.push(markdown);
            });
            hook.afterEach(html => {
              afterEachCalls.push(html);
            });
          },
        ],
      },
      markdown: {
        homepage: `
          # Hello World

          ## Section
        `,
      },
      waitForSelector: '.sidebar-nav a',
    });

    expect(beforeEachCalls).toHaveLength(1);
    expect(afterEachCalls).toHaveLength(1);
    expect(beforeEachCalls[0]).toContain('# Hello World');
  });

  test('async beforeEach hooks on the sidebar finish before doneEach', async () => {
    const order = [];

    await docsifyInit({
      config: {
        plugins: [
          function (hook) {
            hook.beforeEach((markdown, next) => {
              if (markdown.includes('Sidebar Home')) {
                setTimeout(() => {
                  order.push('sidebar-beforeEach');
                  next(markdown.replace('Sidebar Home', 'Sidebar Async'));
                }, 50);
              } else {
                next(markdown);
              }
            });
            hook.doneEach(() => {
              order.push('doneEach');
            });
          },
        ],
      },
      markdown: {
        homepage: '# Hello World',
        sidebar: `
          - [Sidebar Home](home)
        `,
      },
      waitForSelector: '.sidebar-nav a',
    });

    await waitForFunction(
      () => document.querySelector('.sidebar-nav a')?.textContent,
    );

    expect(document.querySelector('.sidebar-nav a').textContent).toContain(
      'Sidebar Async',
    );
    expect(order.indexOf('sidebar-beforeEach')).toBeGreaterThan(-1);
    expect(order.indexOf('sidebar-beforeEach')).toBeLessThan(
      order.indexOf('doneEach'),
    );
  });
});
