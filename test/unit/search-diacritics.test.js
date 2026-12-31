import { jest } from '@jest/globals';
import { marked } from 'marked';
import { slugify } from '../../src/core/render/slugify.js';

const records = [];
jest.unstable_mockModule('dexie', () => ({
  default: class {
    version() {
      return { stores() {} };
    }
    expires = { get: () => ({ version: 2, value: Infinity }) };
    search = { where: () => ({ toArray: () => records }) };
  },
}));

const { genIndex, init, search } = await import(
  '../../src/plugins/search/search.js'
);

beforeAll(async () => {
  window.marked = marked;
  window.Docsify = { slugify };
  const router = { toURL: (path, { id }) => path + id };
  const markdown = [
    '# Qué es',
    'Go to café today, or to another cafe & bar.',
    '# Decomposed',
    'A re\u0301sume\u0301 with combining marks.',
    '# 문서',
    '한국어 문서입니다.',
  ].join('\n\n');
  records.push(...Object.values(genIndex('/', markdown, router, 2, 'test')));
  await init({ paths: ['/'] }, {});
});

test('results keep the diacritical marks of the page', () => {
  for (const query of ['cafe', 'café']) {
    const [result] = search(query);
    expect(result.title).toBe('Qué es');
    expect(result.page).toBe('Qué es');
    expect(result.content).toBe(
      'Go to <mark>café</mark> today, or to another <mark>cafe</mark> &amp; bar.',
    );
  }
});

test('combining marks stay with the letter before them', () => {
  expect(search('resume')[0].content).toBe(
    'A <mark>re\u0301sume\u0301</mark> with combining marks.',
  );
});

test('a match that ends inside a syllable marks all of it', () => {
  expect(search('하')[0].content).toBe('<mark>한</mark>국어 문서입니다.');
});
