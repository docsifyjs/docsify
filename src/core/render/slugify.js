let cache = Object.create(null);
const re = /[\u2000-\u206F\u2E00-\u2E7F\\'!"#$%&()*+,./:;<=>?@[\]^`{|}~]/g;

function lower(string) {
  return string.toLowerCase();
}

export function slugify(str) {
  if (typeof str !== 'string') {
    return '';
  }

  let slug = str
    .trim()
    .normalize('NFC')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\uFE0F/g, '')
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
    .replace(/[A-Z]+/g, lower)
    .replace(/<[^>]+>/g, '')
    .replace(re, '')
    .replace(/\s/g, '-')
    .replace(/^(\d)/, '_$1');
  // A numbered slug can itself be taken, e.g. by a heading that ends in "-1",
  // so keep counting until the slug is unique, and record the numbered slug
  // as well so a later heading cannot end up with the same id.
  const originalSlug = slug;

  while (Object.prototype.hasOwnProperty.call(cache, slug)) {
    cache[originalSlug]++;
    slug = originalSlug + '-' + cache[originalSlug];
  }

  cache[slug] = 0;

  return slug;
}

slugify.clear = function () {
  cache = Object.create(null);
};
