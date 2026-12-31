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

  test.each([
    ['- Alpha\n- Beta\n- Gamma', 'Alpha Beta Gamma'],
    ['- [ ] Alpha\n- [x] Beta', 'Alpha Beta'],
    ['- Alpha\n  - Beta\n  - Gamma\n- Delta', 'Alpha Beta Gamma Delta'],
    ['- Alpha\n\n  Beta\n\n- Gamma', 'Alpha Beta Gamma'],
    ['1. Run:\n   ```\n   npm start\n   ```\n2. Done', 'Run: npm start Done'],
    [
      '- Run:\n  ```\n  npm start\n  ```\n  then wait',
      'Run: npm start then wait',
    ],
    ['- # Alpha\n  Beta', 'Alpha Beta'],
    ['- [ ] Alpha\n\n- [x] Beta\n\n  Gamma', 'Alpha Beta Gamma'],
    ['> Alpha\n>\n> Beta', 'Alpha Beta'],
    ['- Alpha\n  ***\n  Beta', 'Alpha Beta'],
    ['- Alpha\n  <!-- comment -->\n  Beta', 'Alpha Beta'],
  ])('separates the text of adjacent blocks in %j', (markdown, expected) => {
    expect(markdownToTxt(markdown)).toBe(expected);
  });

  test('does not add spaces around inline HTML', () => {
    expect(markdownToTxt('Al<b>ph</b>a')).toBe('Alpha');
  });
});
