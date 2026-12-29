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
  const markdown = '# 安装\n\n下载\n\n# 使用\n\n安装，配置\n\n# 卸载\n\n清理';
  records.push(...Object.values(genIndex('/', markdown, router, 2, 'test')));
  await init({ paths: ['/'] }, {});
});

test('a trailing separator does not match unrelated sections', () => {
  const results = search('安装，');
  expect(results.map(result => result.title)).toEqual(['使用', '安装']);
  expect(results[0].content).not.toContain('<mark></mark>');
  expect(search('无关，')).toEqual([]);
  expect(search('  ')).toEqual([]);
});

test('a separator can still match literally', () => {
  expect(search('，').map(result => result.title)).toEqual(['使用']);
});

test('heading words that start with a colon are indexed', () => {
  window.marked = marked;
  window.Docsify = { slugify };
  const router = { toURL: (path, { id }) => path + id };
  const markdown =
    '# The :hover pseudo-class\n\n# The :id parameter\n\n# Focus :id=custom';
  const index = genIndex('/', markdown, router, 2, 'test');

  expect(Object.values(index).map(({ slug, title }) => [slug, title])).toEqual([
    ['/the-hover-pseudo-class', 'The :hover pseudo-class'],
    ['/the-id-parameter', 'The :id parameter'],
    ['/custom', 'Focus'],
  ]);
});
