import { stripIndent } from 'common-tags';
import docsifyInit from '../helpers/docsify-init.js';
import { waitForText } from '../helpers/wait-for.js';

// Suite
// -----------------------------------------------------------------------------
describe('render', function () {
  // Helpers
  // ---------------------------------------------------------------------------
  describe('callouts', () => {
    beforeEach(async () => {
      await docsifyInit();
    });

    test('caution', () => {
      const output = window.marked('> [!CAUTION]\n> Text');

      expect(output).toMatchInlineSnapshot(`
"<div class="callout caution"><p>
Text</p></div>"
`);
    });

    test('important', () => {
      const output = window.marked('> [!IMPORTANT]\n> Text');

      expect(output).toMatchInlineSnapshot(`
"<div class="callout important"><p>
Text</p></div>"
`);
    });

    test('note', () => {
      const output = window.marked('> [!NOTE]\n> Text');

      expect(output).toMatchInlineSnapshot(`
"<div class="callout note"><p>
Text</p></div>"
`);
    });

    test('tip', () => {
      const output = window.marked('> [!TIP]\n> Text');

      expect(output).toMatchInlineSnapshot(`
"<div class="callout tip"><p>
Text</p></div>"
`);
    });

    test('warning', () => {
      const output = window.marked('> [!WARNING]\n> Text');

      expect(output).toMatchInlineSnapshot(`
"<div class="callout warning"><p>
Text</p></div>"
`);
    });

    test('important (legacy)', () => {
      const output = window.marked('!> Important content');

      expect(output).toMatchInlineSnapshot(
        `"<p class="callout important">Important content</p>"`,
      );
    });

    test('tip (legacy)', () => {
      const output = window.marked('?> General tip');

      expect(output).toMatchInlineSnapshot(
        `"<p class="callout tip">General tip</p>"`,
      );
    });
  });

  // Lists
  // ---------------------------------------------------------------------------
  describe('lists', function () {
    beforeEach(async () => {
      await docsifyInit();
    });

    test('as unordered task list', async function () {
      const output = window.marked(stripIndent`
        - [x] Task 1
        - [ ] Task 2
        - [ ] Task 3
      `);

      expect(output).toMatchInlineSnapshot(
        '"<ul class="task-list"><li class="task-list-item"><label><input checked="" disabled="" type="checkbox"> Task 1</label></li><li class="task-list-item"><label><input disabled="" type="checkbox"> Task 2</label></li><li class="task-list-item"><label><input disabled="" type="checkbox"> Task 3</label></li></ul>"',
      );
    });

    test('as ordered task list', async function () {
      const output = window.marked(stripIndent`
        1. [ ] Task 1
        2. [x] Task 2
      `);

      expect(output).toMatchInlineSnapshot(
        '"<ol class="task-list"><li class="task-list-item"><label><input disabled="" type="checkbox"> Task 1</label></li><li class="task-list-item"><label><input checked="" disabled="" type="checkbox"> Task 2</label></li></ol>"',
      );
    });

    test('as loose task list', async function () {
      const output = window.marked(stripIndent`
        - [x] Task 1

        - [ ] Task 2
      `);

      expect(output).toMatchInlineSnapshot(
        '"<ul class="task-list"><li class="task-list-item"><label><p><input checked="" disabled="" type="checkbox"> Task 1</p></label></li><li class="task-list-item"><label><p><input disabled="" type="checkbox"> Task 2</p></label></li></ul>"',
      );
    });

    test('as task list with a second paragraph in a task', async function () {
      const tokens = window.marked.lexer(stripIndent`
        - [x] Task 1
        - [ ] Task 2

          Details
      `);
      const expected =
        '<ul class="task-list"><li class="task-list-item"><label><p><input checked="" disabled="" type="checkbox"> Task 1</p></label></li><li class="task-list-item"><label><p><input disabled="" type="checkbox"> Task 2</p><p>Details</p></label></li></ul>';

      expect(window.marked.parser(tokens)).toBe(expected);
      // The tokens of a page are cached and rendered again on the next visit
      expect(window.marked.parser(tokens)).toBe(expected);
    });

    test('normal unordered', async function () {
      const output = window.marked(stripIndent`
        - [linktext](link)
        - just text
      `);

      expect(output).toMatchInlineSnapshot(
        '"<ul ><li><a href="#/link" >linktext</a></li><li>just text</li></ul>"',
      );
    });

    test('unordered with custom start', async function () {
      const output = window.marked(stripIndent`
        1. first
        2. second

        text

        3. third
      `);

      expect(output).toMatchInlineSnapshot(
        '"<ol ><li>first</li><li>second</li></ol><p>text</p><ol start="3"><li>third</li></ol>"',
      );
    });

    test('nested', async function () {
      const output = window.marked(stripIndent`
        - 1
        - 2
          - 2 a
          - 2 b
        - 3
      `);

      expect(output).toMatchInlineSnapshot(
        '"<ul ><li>1</li><li>2<ul ><li>2 a</li><li>2 b</li></ul></li><li>3</li></ul>"',
      );
    });
  });

  // Code
  // ---------------------------------------------------------------------------
  describe('code', function () {
    beforeEach(async () => {
      await docsifyInit();
    });

    test('escapes language metadata to prevent attribute injection', async function () {
      const output = window.marked(stripIndent`
        \`\`\`js" onmouseover="alert(1)
        const answer = 42;
        \`\`\`
      `);

      expect(output).not.toContain('" onmouseover="alert(1)');
      expect(output).toContain(
        'data-lang="js&quot; onmouseover=&quot;alert(1)"',
      );
      expect(output).toContain(
        'class="language-js&quot; onmouseover=&quot;alert(1)"',
      );
    });

    test('keeps declared language class for normal fences', async function () {
      const output = window.marked(stripIndent`
        \`\`\`js
        const answer = 42;
        \`\`\`
      `);

      expect(output).toContain('data-lang="js"');
      expect(output).toContain('class="language-js"');
      expect(output).toContain('token keyword');
    });
  });

  // Images
  // ---------------------------------------------------------------------------
  describe('images', function () {
    beforeEach(async () => {
      await docsifyInit();
    });

    test('regular', async function () {
      const output = window.marked('![alt text](http://imageUrl)');

      expect(output).toMatchInlineSnapshot(
        '"<p><img src="http://imageUrl" data-origin="http://imageUrl" alt="alt text"  /></p>"',
      );
    });

    test('class', async function () {
      const output = window.marked(
        "![alt text](http://imageUrl ':class=someCssClass')",
      );

      expect(output).toMatchInlineSnapshot(
        '"<p><img src="http://imageUrl" data-origin="http://imageUrl" alt="alt text" class="someCssClass" /></p>"',
      );
    });

    test('id', async function () {
      const output = window.marked(
        "![alt text](http://imageUrl ':id=someCssID')",
      );

      expect(output).toMatchInlineSnapshot(
        '"<p><img src="http://imageUrl" data-origin="http://imageUrl" alt="alt text" id="someCssID" /></p>"',
      );
    });

    test('no-zoom', async function () {
      const output = window.marked("![alt text](http://imageUrl ':no-zoom')");

      expect(output).toMatchInlineSnapshot(
        '"<p><img src="http://imageUrl" data-origin="http://imageUrl" alt="alt text" data-no-zoom /></p>"',
      );
    });

    test('width and height', async function () {
      const output = window.marked(
        "![alt text](http://imageUrl ':size=WIDTHxHEIGHT')",
      );

      expect(output).toMatchInlineSnapshot(
        '"<p><img src="http://imageUrl" data-origin="http://imageUrl" alt="alt text" width="WIDTH" height="HEIGHT" /></p>"',
      );
    });

    test('width', async function () {
      const output = window.marked("![alt text](http://imageUrl ':size=50')");

      expect(output).toMatchInlineSnapshot(
        '"<p><img src="http://imageUrl" data-origin="http://imageUrl" alt="alt text" width="50" /></p>"',
      );
    });

    test('escapes image alt and title to prevent attribute injection', async function () {
      const output = window.marked(
        '![alt" onerror="alert(1)](http://imageUrl \'title" onerror="alert(1)\')',
      );

      expect(output).not.toContain(' onerror="alert(1)"');
      expect(output).toContain('alt="alt&quot; onerror=&quot;alert(1)"');
      expect(output).toContain('title="title&quot; onerror=&quot;alert(1)"');
    });
  });

  // Headings
  // ---------------------------------------------------------------------------
  describe('headings', function () {
    beforeEach(async () => {
      await docsifyInit();
    });

    test('h1', async function () {
      const output = window.marked('# h1 tag');

      expect(output).toMatchInlineSnapshot(
        '"<h1 id="h1-tag" tabindex="-1"><a href="#/?id=h1-tag" data-id="h1-tag" class="anchor"><span>h1 tag</span></a></h1>"',
      );
    });

    test('h2', async function () {
      const output = window.marked('## h2 tag');

      expect(output).toMatchInlineSnapshot(
        '"<h2 id="h2-tag" tabindex="-1"><a href="#/?id=h2-tag" data-id="h2-tag" class="anchor"><span>h2 tag</span></a></h2>"',
      );
    });

    test('h3', async function () {
      const output = window.marked('### h3 tag');

      expect(output).toMatchInlineSnapshot(
        '"<h3 id="h3-tag" tabindex="-1"><a href="#/?id=h3-tag" data-id="h3-tag" class="anchor"><span>h3 tag</span></a></h3>"',
      );
    });

    test('h4', async function () {
      const output = window.marked('#### h4 tag');

      expect(output).toMatchInlineSnapshot(
        '"<h4 id="h4-tag" tabindex="-1"><a href="#/?id=h4-tag" data-id="h4-tag" class="anchor"><span>h4 tag</span></a></h4>"',
      );
    });

    test('h5', async function () {
      const output = window.marked('##### h5 tag');

      expect(output).toMatchInlineSnapshot(
        '"<h5 id="h5-tag" tabindex="-1"><a href="#/?id=h5-tag" data-id="h5-tag" class="anchor"><span>h5 tag</span></a></h5>"',
      );
    });

    test('h6', async function () {
      const output = window.marked('###### h6 tag');

      expect(output).toMatchInlineSnapshot(
        '"<h6 id="h6-tag" tabindex="-1"><a href="#/?id=h6-tag" data-id="h6-tag" class="anchor"><span>h6 tag</span></a></h6>"',
      );
    });

    test.each([
      [
        'The :hover pseudo-class',
        'The :hover pseudo-class',
        'the-hover-pseudo-class',
      ],
      ['The :id parameter', 'The :id parameter', 'the-id-parameter'],
      ['Listening on :8080', 'Listening on :8080', 'listening-on-8080'],
      ['The :hover rule :id=custom', 'The :hover rule', 'custom'],
    ])('keeps words that start with a colon: %s', (markdown, text, id) => {
      document.body.innerHTML = window.marked(`## ${markdown}`);
      const heading = document.querySelector('h2');

      expect(heading.textContent).toBe(text);
      expect(heading.id).toBe(id);
    });
  });

  // Links
  // ---------------------------------------------------------------------------
  describe('link', function () {
    beforeEach(async () => {
      await docsifyInit();
    });

    test('regular', async function () {
      const output = window.marked('[alt text](http://url)');

      expect(output).toMatchInlineSnapshot(
        `"<p><a href="http://url" target="_blank" rel="noopener">alt text</a></p>"`,
      );
    });

    test('linkrel', async function () {
      // const { docsify } = await init('default', {
      //   externalLinkTarget: '_blank',
      //   externalLinkRel: 'noopener',
      // });
      const output = window.marked('[alt text](http://www.example.com)');

      expect(output).toMatchInlineSnapshot(
        `"<p><a href="http://www.example.com" target="_blank" rel="noopener">alt text</a></p>"`,
      );
    });

    test('disabled', async function () {
      const output = window.marked("[alt text](http://url ':disabled')");

      expect(output).toMatchInlineSnapshot(
        `"<p><a href="javascript:void(0)" target="_blank" rel="noopener" disabled>alt text</a></p>"`,
      );
    });

    test('target for absolute path', async function () {
      const output = window.marked("[alt text](http://url ':target=_self')");

      expect(output).toMatchInlineSnapshot(
        `"<p><a href="http://url" target="_self">alt text</a></p>"`,
      );
    });

    test.each([
      'https://example.org/first',
      '/first',
      'mailto:first@example.org',
    ])('does not leak a target override from %s into later links', href => {
      const container = document.createElement('div');
      container.innerHTML = window.marked(
        `[First](${href} ':target=_self')\n\n[Second](https://example.org/second)`,
      );

      const secondLink = container.querySelectorAll('a')[1];
      expect(secondLink.target).toBe('_blank');
      expect(secondLink.rel).toBe('noopener');
    });

    test('target for relative path', async function () {
      const output = window.marked("[alt text](/url ':target=_blank')");

      expect(output).toMatchInlineSnapshot(
        '"<p><a href="#/url" target="_blank">alt text</a></p>"',
      );
    });

    test('class', async function () {
      const output = window.marked(
        "[alt text](http://url ':class=someCssClass')",
      );

      expect(output).toMatchInlineSnapshot(
        `"<p><a href="http://url" target="_blank" rel="noopener" class="someCssClass">alt text</a></p>"`,
      );
    });

    test('multi class config', async function () {
      const output = window.marked(
        "[alt text](http://url ':class=someCssClass :class=anotherCssClass')",
      );

      expect(output).toMatchInlineSnapshot(
        `"<p><a href="http://url" target="_blank" rel="noopener" class="someCssClass anotherCssClass">alt text</a></p>"`,
      );
    });

    test('id', async function () {
      const output = window.marked("[alt text](http://url ':id=someCssID')");

      expect(output).toMatchInlineSnapshot(
        `"<p><a href="http://url" target="_blank" rel="noopener" id="someCssID">alt text</a></p>"`,
      );
    });

    test('escapes link title to prevent attribute injection', async function () {
      const output = window.marked(
        `[alt text](http://url 'title" onclick="alert(1)')`,
      );

      expect(output).not.toContain(' onclick="alert(1)"');
      expect(output).toContain('title="title&quot; onclick=&quot;alert(1)"');
    });
  });

  // Skip Link
  // ---------------------------------------------------------------------------
  describe('skip link', () => {
    test('renders default skip link and label', async () => {
      await docsifyInit();

      const elm = document.getElementById('skip-to-content');
      const expectText = 'Skip to main content';

      expect(elm.textContent).toBe(expectText);
      expect(elm.outerHTML).toMatchInlineSnapshot(
        `"<button type="button" id="skip-to-content" class="primary">Skip to main content</button>"`,
      );
    });

    test('renders custom label from config string', async () => {
      const expectText = 'test';

      await docsifyInit({
        config: {
          skipLink: expectText,
        },
      });

      const elm = document.getElementById('skip-to-content');

      expect(elm.textContent).toBe(expectText);
    });

    test('renders custom label from config object', async () => {
      const getSkipLinkText = () =>
        document.getElementById('skip-to-content').textContent;

      await docsifyInit({
        config: {
          skipLink: {
            '/dir1/dir2/': 'baz',
            '/dir1/': 'bar',
          },
        },
      });

      window.location.hash = '/dir1/dir2/';
      await waitForText('#skip-to-content', 'baz');
      expect(getSkipLinkText()).toBe('baz');

      window.location.hash = '/dir1/';
      await waitForText('#skip-to-content', 'bar');
      expect(getSkipLinkText()).toBe('bar');

      // Fallback to default
      window.location.hash = '';
      await waitForText('#skip-to-content', 'Skip to main content');
      expect(getSkipLinkText()).toBe('Skip to main content');
    });

    test('does not render skip link when false', async () => {
      await docsifyInit({
        config: {
          skipLink: false,
        },
      });
      const elm = document.getElementById('skip-to-content') || false;

      expect(elm).toBe(false);
    });
  });
});
