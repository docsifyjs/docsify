import {
  removeAtag,
  getAndRemoveConfig,
  getAndRemoveDocsifyIgnoreConfig,
} from '../../src/core/render/utils.js';
import { tree } from '../../src/core/render/tpl.js';
import { slugify } from '../../src/core/render/slugify.js';

// Suite
// -----------------------------------------------------------------------------
describe('core/render/utils', () => {
  // removeAtag()
  // ---------------------------------------------------------------------------
  describe('removeAtag()', () => {
    test('removeAtag from a link', () => {
      const result = removeAtag('<a href="www.example.com">content</a>');

      expect(result).toBe('content');
    });

    test('removeAtag preserves non-anchor tags starting with a', () => {
      expect(
        removeAtag(
          '<abbr title="Application Programming Interface">API</abbr>',
        ),
      ).toBe('<abbr title="Application Programming Interface">API</abbr>');

      expect(
        removeAtag(
          '<a href="https://example.com"><abbr title="Application Programming Interface">API</abbr></a>',
        ),
      ).toBe('<abbr title="Application Programming Interface">API</abbr>');

      expect(removeAtag('<article><span>Section</span></article>')).toBe(
        '<article><span>Section</span></article>',
      );
    });

    test('removeAtag removes bare, uppercase, and attributed anchor tags', () => {
      expect(removeAtag('<a>bare</a>')).toBe('bare');
      expect(
        removeAtag('<A HREF="https://example.com" title="a > b">link</A >'),
      ).toBe('link');
      expect(removeAtag('<a/>empty')).toBe('empty');
    });
  });

  // getAndRemoveDocsifyIgnoreConfig()
  // ---------------------------------------------------------------------------
  describe('getAndRemoveDocsifyIgnoreConfig()', () => {
    test('getAndRemoveDocsifyIgnoreConfig from <!-- {docsify-ignore} -->', () => {
      const { content, ignoreAllSubs, ignoreSubHeading } =
        getAndRemoveDocsifyIgnoreConfig(
          'My Ignore Title<!-- {docsify-ignore} -->',
        );
      expect(content).toBe('My Ignore Title');
      expect(ignoreSubHeading).toBeTruthy();
      expect(ignoreAllSubs === undefined).toBeTruthy();
    });

    test('getAndRemoveDocsifyIgnoreConfig from <!-- {docsify-ignore-all} -->', () => {
      const { content, ignoreAllSubs, ignoreSubHeading } =
        getAndRemoveDocsifyIgnoreConfig(
          'My Ignore Title<!-- {docsify-ignore-all} -->',
        );
      expect(content).toBe('My Ignore Title');
      expect(ignoreAllSubs).toBeTruthy();
      expect(ignoreSubHeading === undefined).toBeTruthy();
    });

    test('getAndRemoveDocsifyIgnoreConfig from {docsify-ignore}', () => {
      const { content, ignoreAllSubs, ignoreSubHeading } =
        getAndRemoveDocsifyIgnoreConfig('My Ignore Title{docsify-ignore}');
      expect(content).toBe('My Ignore Title');
      expect(ignoreSubHeading).toBeTruthy();
      expect(ignoreAllSubs === undefined).toBeTruthy();
    });

    test('getAndRemoveDocsifyIgnoreConfig from {docsify-ignore-all}', () => {
      const { content, ignoreAllSubs, ignoreSubHeading } =
        getAndRemoveDocsifyIgnoreConfig('My Ignore Title{docsify-ignore-all}');
      expect(content).toBe('My Ignore Title');
      expect(ignoreAllSubs).toBeTruthy();
      expect(ignoreSubHeading === undefined).toBeTruthy();
    });
  });

  // getAndRemoveConfig()
  // ---------------------------------------------------------------------------
  describe('getAndRemoveConfig()', () => {
    test('parse simple config', () => {
      const result = getAndRemoveConfig(
        "[filename](_media/example.md ':include')",
      );

      expect(result).toMatchObject({
        config: {},
        str: "[filename](_media/example.md ':include')",
      });
    });

    test('parse config with arguments', () => {
      const result = getAndRemoveConfig(
        "[filename](_media/example.md ':include :foo=bar :baz test')",
      );

      expect(result).toMatchObject({
        config: {
          foo: 'bar',
          baz: true,
        },
        str: "[filename](_media/example.md ':include test')",
      });
    });

    test('parse config with key arguments img', () => {
      const result = getAndRemoveConfig(
        "![logo](https://docsify.js.org/_media/icon.svg ' :size=50x100 ')",
      );

      expect(result).toMatchObject({
        config: {
          size: '50x100',
        },
        str: "![logo](https://docsify.js.org/_media/icon.svg ' ')",
      });
    });

    test('parse config with key arguments', () => {
      const result = getAndRemoveConfig(
        "[filename](_media/example.md ' :class=foo ')",
      );

      expect(result).toMatchObject({
        config: {
          class: 'foo',
        },
        str: "[filename](_media/example.md ' ')",
      });
    });

    test('parse config with same key arguments', () => {
      const result = getAndRemoveConfig(
        "[filename](_media/example.md ' :class=foo :class=bar :bb=aa ')",
      );

      expect(result).toMatchObject({
        config: {
          class: ['foo', 'bar'],
        },
        str: "[filename](_media/example.md ' ')",
      });
    });

    test('parse config with double quotes', () => {
      const result = getAndRemoveConfig(
        '[filename](_media/example.md ":include")',
      );

      expect(result).toMatchObject({
        config: {},
        str: '[filename](_media/example.md ":include")',
      });
    });
  });
});

describe('core/render/tpl', () => {
  test('remove html tag in tree', () => {
    const result = tree([
      {
        level: 2,
        slug: '#/cover?id=basic-usage',
        title: '<span style="color:red">Basic usage</span>',
      },
      {
        level: 2,
        slug: '#/cover?id=custom-background',
        title: 'Custom background',
      },
      {
        level: 2,
        slug: '#/cover?id=test',
        title:
          '<img src="/docs/_media/favicon.ico" data-origin="/_media/favicon.ico" alt="ico">Test',
      },
    ]);

    expect(result).toBe(
      /* html */ '<ul class="app-sub-sidebar"><li><a class="section-link" href="#/cover?id=basic-usage" title="Basic usage"><span style="color:red">Basic usage</span></a></li><li><a class="section-link" href="#/cover?id=custom-background" title="Custom background">Custom background</a></li><li><a class="section-link" href="#/cover?id=test" title="Test"><img src="/docs/_media/favicon.ico" data-origin="/_media/favicon.ico" alt="ico">Test</a></li></ul>',
    );
  });
});

describe('core/render/slugify', () => {
  beforeEach(() => {
    slugify.clear();
  });

  test('slugify()', () => {
    const htmlStrippedSlug = slugify(
      'Bla bla bla <svg aria-label="broken" class="broken" viewPort="0 0 1 1"><circle cx="0.5" cy="0.5"/></svg>',
    );
    expect(htmlStrippedSlug).toBe('bla-bla-bla-');

    const nestedHtmlStrippedSlug = slugify(
      'Another <span style="font-size: 1.2em" class="foo bar baz">broken <span class="aaa">example</span></span>',
    );
    expect(nestedHtmlStrippedSlug).toBe('another-broken-example');

    const emojiRemovedSlug = slugify('emoji test ⚠️🔥✅');
    expect(emojiRemovedSlug).toBe('emoji-test-');

    const multiSpaceSlug = slugify('Title    with   multiple spaces');
    expect(multiSpaceSlug).toBe('title----with---multiple-spaces');

    const numberLeadingSlug = slugify('123abc');
    expect(numberLeadingSlug).toBe('_123abc');

    const firstDuplicate = slugify('duplicate');
    expect(firstDuplicate).toBe('duplicate');

    const secondDuplicate = slugify('duplicate');
    expect(secondDuplicate).toBe('duplicate-1');

    const thirdDuplicate = slugify('duplicate');
    expect(thirdDuplicate).toBe('duplicate-2');

    const mixedCaseSlug = slugify('This Is Mixed CASE');
    expect(mixedCaseSlug).toBe('this-is-mixed-case');

    const chinesePreservedSlug = slugify('你好 world');
    expect(chinesePreservedSlug).toBe('你好-world');

    const specialCharSlug = slugify('C++ vs. Java & Python!');
    expect(specialCharSlug).toBe('c-vs-java--python');

    const docsifyIgnoreSlug = slugify(
      'Ignore Heading <!-- {docsify-ignore} -->',
    );
    expect(docsifyIgnoreSlug).toBe('ignore-heading-');

    const quoteCleanedSlug = slugify('"The content"');
    expect(quoteCleanedSlug).toBe('the-content');

    const markdownLinkSlug = slugify(
      '[5.0.0-rc.4](https://github.com/docsifyjs/docsify/compare/v5.0.0-rc.3...v5.0.0-rc.4) (2026-03-11)',
    );
    expect(markdownLinkSlug).toBe('_500-rc4-2026-03-11');
  });

  test('slugify.clear() resets duplicate tracking', () => {
    expect(slugify('duplicate')).toBe('duplicate');
    expect(slugify('duplicate')).toBe('duplicate-1');

    slugify.clear();

    expect(slugify('duplicate')).toBe('duplicate');
  });

  test('slugify() does not reuse a numbered slug that is already taken', () => {
    expect(slugify('Example')).toBe('example');
    expect(slugify('Example')).toBe('example-1');
    expect(slugify('Example 1')).toBe('example-1-1');

    slugify.clear();

    expect(slugify('Example 1')).toBe('example-1');
    expect(slugify('Example')).toBe('example');
    expect(slugify('Example')).toBe('example-2');
    expect(slugify('Example')).toBe('example-3');
  });

  test('slugify() handles inherited property names as new slugs', () => {
    expect(slugify('constructor')).toBe('constructor');
    expect(slugify('constructor')).toBe('constructor-1');
    expect(slugify('__proto__')).toBe('__proto__');
    expect(slugify('__proto__')).toBe('__proto__-1');
  });
});
