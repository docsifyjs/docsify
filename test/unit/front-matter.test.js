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

  test('keeps a # that is not preceded by whitespace in a value', () => {
    const result = parseFrontMatter(
      '---\ntitle: C# basics\nlink: https://example.com/guide#setup\ntags: [c#, f#]\n---\n# Body\n',
    );

    expect(result.attributes).toEqual({
      title: 'C# basics',
      link: 'https://example.com/guide#setup',
      tags: ['c#', 'f#'],
    });
  });

  test('strips a comment that starts after whitespace', () => {
    const result = parseFrontMatter(
      '---\ntitle: Hello # a comment\nauthor: "Jane # Doe" # quoted\n---\n# Body\n',
    );

    expect(result.attributes).toEqual({
      title: 'Hello',
      author: 'Jane # Doe',
    });
  });

  test('strips a comment after an apostrophe in an unquoted value', () => {
    const result = parseFrontMatter(
      "---\ntitle: C# Developer's Guide # draft\nauthor: 'Jane # Doe' # quoted\ntags: ['a # b', c] # list\n---\n# Body\n",
    );

    expect(result.attributes).toEqual({
      title: "C# Developer's Guide",
      author: 'Jane # Doe',
      tags: ['a # b', 'c'],
    });
  });

  test("treats '' in a single-quoted value as an escaped quote", () => {
    const result = parseFrontMatter(
      "---\ntitle: 'Jane''s #1 Guide' # draft\ntags: ['Jane''s #1 Guide', Docs]\n---\n# Body\n",
    );

    expect(result.attributes).toEqual({
      title: "Jane's #1 Guide",
      tags: ["Jane's #1 Guide", 'Docs'],
    });
  });

  test("keeps '' escapes next to quotes, commas and comments", () => {
    const result = parseFrontMatter(
      "---\nauthor: 'Jane''' # note\nempty: '' # note\ntags: ['it''s, ok', 'a # b'] # list\nitems:\n  - 'Jane''s #1' # x\n---\n# Body\n",
    );

    expect(result.attributes).toEqual({
      author: "Jane'",
      empty: '',
      tags: ["it's, ok", 'a # b'],
      items: ["Jane's #1"],
    });
  });

  test('only parses values that look like dates as dates', () => {
    const result = parseFrontMatter(
      '---\ntitle: C# 12\nlink: https://example.com/guide#123\nversion: Version 2\ndate: 2024-01-15\nupdated: 2024-01-15T10:30:00Z\n---\n# Body\n',
    );
    const { date, updated, ...rest } = result.attributes;

    expect(rest).toEqual({
      title: 'C# 12',
      link: 'https://example.com/guide#123',
      version: 'Version 2',
    });
    expect(date).toBeInstanceOf(Date);
    expect(date.toISOString()).toBe('2024-01-15T00:00:00.000Z');
    expect(updated).toBeInstanceOf(Date);
    expect(updated.toISOString()).toBe('2024-01-15T10:30:00.000Z');
  });

  test('ignores content whose first line only contains dashes', () => {
    const markdown = 'Intro --- text\n\n---\n\nmiddle\n\n---\n\nend\n';
    const result = parseFrontMatter(markdown);

    expect(result.attributes).toEqual({});
    expect(result.body).toBe(markdown);
  });
});
