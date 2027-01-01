import emojiData from './emoji-data.js';

function replaceEmojiShorthand(m, $1, useNativeEmoji) {
  const emojiMatch = emojiData.data[$1];

  let result = m;

  if (emojiMatch) {
    if (useNativeEmoji && /unicode/.test(emojiMatch)) {
      const codePoints = emojiMatch
        .replace('unicode/', '')
        .replace(/\.png.*/, '');
      // Separate multi-character emoji with zero width joiner sequence (ZWJ)
      // Hat tip: https://about.gitlab.com/blog/2018/05/30/journey-in-native-unicode-emoji/#emoji-made-up-of-multiple-characters
      let separator = '&zwj;';
      let suffix = '&#xFE0E;';

      if (/^1f1[ef]|-e007f$/.test(codePoints)) {
        // Flags are pairs of regional indicators or tag sequences. A ZWJ
        // splits them into separate characters.
        separator = suffix = '';
      } else if (/-20e3$/.test(codePoints)) {
        // Keycaps need the emoji variation selector instead of a ZWJ
        separator = '&#xFE0F;';
        suffix = '';
      }

      const emojiUnicode = codePoints
        .split('-')
        .map(u => `&#x${u};`)
        .join(separator)
        .concat(suffix);
      result = /* html */ `<span class="emoji">${emojiUnicode}</span>`;
    } else {
      result = /* html */ `<img src="${emojiData.baseURL}${emojiMatch}.png" alt="${$1}" class="emoji" loading="lazy">`;
    }
  }

  return result;
}

export function emojify(text, useNativeEmoji) {
  return (
    text
      // Mark colons in tags
      .replace(
        /<(code|pre|script|template)[^>]*?>[\s\S]+?<\/(code|pre|script|template)>/g,
        m => m.replace(/:/g, '__colon__'),
      )
      // Mark colons in comments
      .replace(/<!--[\s\S]+?-->/g, m => m.replace(/:/g, '__colon__'))
      // Mark colons in URIs
      .replace(/([a-z]{2,}:)?\/\/[^\s'">)]+/gi, m =>
        m.replace(/:/g, '__colon__'),
      )
      // Replace emoji shorthand codes
      .replace(/:([a-z0-9_\-+]+?):/g, (m, $1) =>
        replaceEmojiShorthand(m, $1, useNativeEmoji),
      )
      // Restore colons in tags and comments
      .replace(/__colon__/g, ':')
  );
}
