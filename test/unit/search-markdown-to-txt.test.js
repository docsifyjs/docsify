import { markdownToTxt } from '../../src/plugins/search/markdown-to-txt.js';

describe('search markdown to text', () => {
  test.each([
    ['**a *formatted* word**', 'a formatted word'],
    ['**a `code` word**', 'a code word'],
    ['**[link](https://example.org)**', 'link https://example.org'],
    ['**plain bold text**', 'plain bold text'],
  ])('extracts nested inline content from %s', (markdown, expected) => {
    expect(markdownToTxt(markdown)).toBe(expected);
  });
});

describe('search callout markers', () => {
  test.each([
    ['The closing token is `?>` or `!>`', 'The closing token is ?> or !>'],
    ['`?>` starts an example', '?> starts an example'],
    ['Plain !> text', 'Plain !> text'],
    ['!> Important', 'Important'],
    ['?> **Tip** with `!>`', 'Tip with !>'],
  ])('indexes %s', (markdown, expected) => {
    expect(markdownToTxt(markdown)).toBe(expected);
  });
});
