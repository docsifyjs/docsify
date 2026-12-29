/**
 * Gen toc tree
 * @link https://github.com/killercup/grock/blob/5280ae63e16c5739e9233d9009bc235ed7d79a50/styles/solarized/assets/js/behavior.coffee#L54-L81
 * @param  {Array} toc List of TOC elements
 * @param  {Number} maxLevel Deep level
 * @return {Array} Headlines
 */
export function genTree(toc, maxLevel) {
  const headlines = [];
  const stack = [];

  toc.forEach(headline => {
    const level = headline.depth || 1;

    if (level > maxLevel) {
      return;
    }

    // Nest under the nearest previous heading with a smaller depth.
    // Headings can skip a level (an h3 directly after an h1, for
    // example), so looking for a parent at exactly level - 1 can
    // attach a heading to an earlier section or leave it at the
    // top level out of document order.
    while (stack.length && stack[stack.length - 1].level >= level) {
      stack.pop();
    }

    const parent = stack[stack.length - 1]?.headline;

    if (parent) {
      parent.children = [...(parent.children || []), headline];
    } else {
      headlines.push(headline);
    }

    stack.push({ level, headline });
  });

  return headlines;
}
