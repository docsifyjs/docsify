import docsifyInit from '../helpers/docsify-init.js';

// Suite
// -----------------------------------------------------------------------------
describe('Emoji', function () {
  // Tests
  // ---------------------------------------------------------------------------
  const emojiMarkdown = `
    :smile:

    :smile::smile:

    :smile: :smile:

    :smile::smile::smile:

    :smile: :smile: :smile:

    text:smile:

    :smile:text

    text:smile:text
  `;

  test('Renders native emoji characters (nativeEmoji:true)', async () => {
    await docsifyInit({
      config: {
        nativeEmoji: true,
      },
      markdown: {
        homepage: emojiMarkdown,
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Renders native emoji made of several code points (nativeEmoji:true)', async () => {
    await docsifyInit({
      config: {
        nativeEmoji: true,
      },
      markdown: {
        homepage:
          ':us: :aland_islands: :england: :one: :hash: :family_man_woman_boy:',
      },
      // _logHTML: true,
    });

    const emoji = Array.from(
      document.querySelectorAll('#main .emoji'),
      elm => elm.textContent,
    );

    expect(emoji).toEqual([
      // Flags: no joiner
      '\u{1F1FA}\u{1F1F8}',
      '\u{1F1E6}\u{1F1FD}',
      '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}',
      // Keycaps: emoji variation selector
      '1\u{FE0F}\u{20E3}',
      '#\u{FE0F}\u{20E3}',
      // Everything else: zero width joiner
      '\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F466}\u{FE0E}',
    ]);
  });

  test('Renders GitHub emoji images (nativeEmoji:false)', async () => {
    await docsifyInit({
      config: {
        nativeEmoji: false,
      },
      markdown: {
        homepage: emojiMarkdown,
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores all emoji shorthand codes (noEmoji:true)', async () => {
    await docsifyInit({
      config: {
        noEmoji: true,
      },
      markdown: {
        homepage: emojiMarkdown,
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores unmatched emoji shorthand codes', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          hh:mm

          hh:mm:ss

          Namespace::SubNameSpace

          Namespace::SubNameSpace::Class

          2014-12-29T16:11:20+00:00
        `,
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores emoji shorthand codes in comments', async () => {
    await docsifyInit({
      markdown: {
        homepage: 'Text <!-- :foo: :100: -->',
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores emoji shorthand codes in URIs', async () => {
    await docsifyInit({
      markdown: {
        homepage:
          'Url https://docsify.js.org/:foo:/ http://docsify.js.org/:100:/ ftp://docsify.js.org/:smile:/',
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores emoji shorthand codes in URIs while handling anchor content', async () => {
    await docsifyInit({
      markdown: {
        homepage: 'Achor tags [:100:](http://docsify.js.org/:100:/)',
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores emoji shorthand codes in html attributes', async () => {
    await docsifyInit({
      markdown: {
        homepage:
          /* html */ '<a href="http://domain.com/:smile:/"> <img src=\'http://domain.com/:smile:/file.png\'> <script src=http://domain.com/:smile:/file.js></script>',
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores emoji shorthand codes in style url() values', async () => {
    await docsifyInit({
      markdown: {
        homepage:
          /* html */ '<style>@import url(http://domain.com/:smile/file.css);</style>',
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  test('Ignores emoji shorthand codes in code, pre, script, and template tags', async () => {
    await docsifyInit({
      markdown: {
        homepage: /* html */ `
          <pre>:100:</pre>

          <code>:100:</code>

          <script>
            var test = ':100:';
          </script>

          <template>
            <p>:100</p>
          </template>
        `,
      },
      // _logHTML: true,
    });

    const mainElm = document.querySelector('#main');

    expect(mainElm.innerHTML).toMatchSnapshot();
  });

  describe('headings in the sidebar', () => {
    const homepage = '# :rocket: Start\n\n## :tada: News\n\n## Use `:tada:`\n';
    const getLinks = () =>
      [...document.querySelectorAll('.sidebar-nav .section-link')].map(
        elm => elm.innerHTML,
      );

    test.each([
      ['without a sidebar file', {}, 0],
      ['below the active page link', { sidebar: '- [Home](/)' }, 1],
    ])('Renders emoji %s', async (_, markdown, skipped) => {
      await docsifyInit({
        config: { nativeEmoji: true, subMaxLevel: 2 },
        markdown: { homepage, ...markdown },
        waitForSelector: '.section-link',
      });

      expect(getLinks()).toEqual(
        [
          '<span class="emoji">🚀︎</span> Start',
          '<span class="emoji">🎉︎</span> News',
          'Use <code>:tada:</code>',
        ].slice(skipped),
      );
    });

    test('Renders emoji as images', async () => {
      await docsifyInit({
        markdown: { homepage },
        waitForSelector: '.section-link',
      });

      expect(getLinks()[1]).toMatch(
        /^<img src="[^"]+1f389\.png[^"]*" alt="tada" class="emoji" loading="lazy"> News$/,
      );
    });

    test('Renders emoji shorthand as text (noEmoji:true)', async () => {
      await docsifyInit({
        config: { noEmoji: true },
        markdown: { homepage },
        waitForSelector: '.section-link',
      });

      expect(getLinks()[1]).toBe(':tada: News');
    });
  });
});
