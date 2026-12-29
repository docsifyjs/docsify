import { genTree } from '../../src/core/render/gen-tree.js';

describe('core/render/gen-tree', () => {
  test('nests headings under the nearest shallower heading', () => {
    const toc = [
      { depth: 1, title: 'A' },
      { depth: 2, title: 'B' },
      { depth: 3, title: 'C' },
      { depth: 2, title: 'D' },
      { depth: 1, title: 'E' },
      { depth: 2, title: 'F' },
    ];

    expect(genTree(toc, 6)).toEqual([
      {
        depth: 1,
        title: 'A',
        children: [
          { depth: 2, title: 'B', children: [{ depth: 3, title: 'C' }] },
          { depth: 2, title: 'D' },
        ],
      },
      { depth: 1, title: 'E', children: [{ depth: 2, title: 'F' }] },
    ]);
  });

  test('does not nest a heading under a previous section when a level is skipped', () => {
    const toc = [
      { depth: 1, title: 'A' },
      { depth: 2, title: 'B' },
      { depth: 1, title: 'C' },
      { depth: 3, title: 'D' },
    ];

    expect(genTree(toc, 6)).toEqual([
      { depth: 1, title: 'A', children: [{ depth: 2, title: 'B' }] },
      { depth: 1, title: 'C', children: [{ depth: 3, title: 'D' }] },
    ]);
  });

  test('keeps document order when a level is skipped', () => {
    const toc = [
      { depth: 1, title: 'A' },
      { depth: 3, title: 'B' },
      { depth: 2, title: 'C' },
    ];

    expect(genTree(toc, 6)).toEqual([
      {
        depth: 1,
        title: 'A',
        children: [
          { depth: 3, title: 'B' },
          { depth: 2, title: 'C' },
        ],
      },
    ]);
  });

  test('still omits headings deeper than maxLevel', () => {
    const toc = [
      { depth: 1, title: 'A' },
      { depth: 2, title: 'B' },
      { depth: 3, title: 'C' },
      { depth: 2, title: 'D' },
    ];

    expect(genTree(toc, 2)).toEqual([
      {
        depth: 1,
        title: 'A',
        children: [
          { depth: 2, title: 'B' },
          { depth: 2, title: 'D' },
        ],
      },
    ]);
  });
});
