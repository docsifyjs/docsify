import parseFrontMatter from '../../src/plugins/front-matter/parser.js';

// Suite
// -----------------------------------------------------------------------------
describe('plugins/front-matter', () => {
  test('parses attributes and strips the front matter block', () => {
    const result = parseFrontMatter('---\ntitle: Hello\n---\n# Body\n');

    expect(result.attributes).toEqual({ title: 'Hello' });
    expect(result.body).toBe('# Body\n');
  });

  test('does not end the front matter at a value ending in an ellipsis', () => {
    const result = parseFrontMatter(
      '---\nsummary: Coming soon...\nauthor: Jane\n---\n# Body\n',
    );

    expect(result.attributes).toEqual({
      summary: 'Coming soon...',
      author: 'Jane',
    });
    expect(result.body).toBe('# Body\n');
  });

  test('does not end the front matter at a value ending in dashes', () => {
    const result = parseFrontMatter(
      '---\ntitle: Draft---\nauthor: Jane\n---\n# Body\n',
    );

    expect(result.attributes).toEqual({ title: 'Draft---', author: 'Jane' });
    expect(result.body).toBe('# Body\n');
  });

  test('accepts an ellipsis line as the closing delimiter', () => {
    const result = parseFrontMatter('---\ntitle: Hello\n...\n# Body\n');

    expect(result.attributes).toEqual({ title: 'Hello' });
    expect(result.body).toBe('# Body\n');
  });

  test('ignores content whose first line only contains dashes', () => {
    const markdown = 'Intro --- text\n\n---\n\nmiddle\n\n---\n\nend\n';
    const result = parseFrontMatter(markdown);

    expect(result.attributes).toEqual({});
    expect(result.body).toBe(markdown);
  });
});
