export const taskListItemCompiler = ({ renderer }) =>
  (renderer.listitem = function (item) {
    let tokens = item.tokens;

    if (item.task && item.loose) {
      const [checkbox, paragraph, ...rest] = tokens;

      // The lexer leaves the checkbox in front of the paragraph when the item
      // only becomes loose later on, e.g. by its own second paragraph. Copy
      // the tokens, as they may be reused from the Prerender cache.
      if (checkbox.type === 'checkbox' && paragraph?.type === 'paragraph') {
        tokens = [
          { ...paragraph, tokens: [checkbox, ...paragraph.tokens] },
          ...rest,
        ];
      }
    }

    const text = this.parser?.parse(tokens);

    const isTaskItem = /^(?:<p>)?<input.*type="checkbox"[^>]*>/.test(text);
    const html = isTaskItem
      ? /* html */ `<li class="task-list-item"><label>${text}</label></li>`
      : /* html */ `<li>${text}</li>`;

    return html;
  });
