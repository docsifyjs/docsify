/**
 * Anchors the entire route pattern, including all alternatives.
 * @param {string} matcher the string to match
 * @returns {string}
 */
export function makeExactMatcher(matcher) {
  return `^(?:${matcher})$`;
}
