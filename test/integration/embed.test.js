import { jest } from '@jest/globals';
import { waitForFunction, waitForText } from '../helpers/wait-for.js';
import docsifyInit from '../helpers/docsify-init.js';

describe('Embed', function () {
  test('embed file code fragment renders', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

          [filename](_media/example1.js ':include :type=code :fragment=demo')
        `,
      },
      routes: {
        '_media/example1.js': `
            let myURL = 'https://api.example.com/data';
            /// [demo]
            const result = fetch(myURL)
              .then(response => {
                return response.json();
              })
              .then(myJson => {
                console.log(JSON.stringify(myJson));
              });
            /// [demo]
            result.then(console.log).catch(console.error);
        `,
      },
    });

    // Wait for the embedded fragment to be fetched and rendered into #main
    expect(
      await waitForText('#main', 'console.log(JSON.stringify(myJson));'),
    ).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    expect(mainText).not.toContain('https://api.example.com/data');
    expect(mainText).not.toContain(
      'result.then(console.log).catch(console.error);',
    );
  });

  test('embed file full line fragment identifier', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

          [filename](_media/example1.html ':include :type=code :fragment=demo :omitFragmentLine')
        `,
      },
      routes: {
        '_media/example1.html': `
            <script>
            let myURL = 'https://api.example.com/data';
            /// [demo] Full line fragment identifier (all of these words here should not be included in fragment)
            const result = fetch(myURL)
              .then(response => {
                return response.json();
              })
              .then(myJson => {
                console.log(JSON.stringify(myJson));
              });
            <!-- /// [demo] -->
            result.then(console.log).catch(console.error);
            </script>
        `,
      },
    });

    // Wait for the embedded fragment to be fetched and rendered into #main
    expect(
      await waitForText('#main', 'console.log(JSON.stringify(myJson));'),
    ).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    expect(mainText).not.toContain('https://api.example.com/data');
    expect(mainText).not.toContain('Full line fragment identifier');
    expect(mainText).not.toContain('-->');
    expect(mainText).not.toContain(
      'result.then(console.log).catch(console.error);',
    );
  });

  test('embed multiple file code fragments', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

          [filename](_media/example1.js ':include :type=code :fragment=demo')

          [filename](_media/example2.js ":include :type=code :fragment=something")

          # Text between

          [filename](_media/example3.js ':include :fragment=something_else_not_code')

          [filename](_media/example4.js ':include :fragment=demo')

          # Text after
        `,
      },
      routes: {
        '_media/example1.js': `
            let example1 = 1;
            /// [demo]
            example1 += 10;
            /// [demo]
            console.log(example1);`,
        '_media/example2.js': `
            let example1 = 1;
            ### [something]
            example2 += 10;
            ### [something]
            console.log(example2);`,
        '_media/example3.js': `
            let example3 = 1;
            ### [something_else_not_code]
            example3 += 10;
            /// [something_else_not_code]
            console.log(example3);`,
        '_media/example4.js': `
            let example4 = 1;
            ### No fragment here
            example4 += 10;
            /// No fragment here
            console.log(example4);`,
      },
    });

    expect(await waitForText('#main', 'example1 += 10;')).toBeTruthy();
    expect(await waitForText('#main', 'example2 += 10;')).toBeTruthy();
    expect(await waitForText('#main', 'example3 += 10;')).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    expect(mainText).toContain('Text between');
    expect(mainText).toContain('Text after');
    expect(mainText).not.toContain('let example1 = 1;');
    expect(mainText).not.toContain('let example2 = 1;');
    expect(mainText).not.toContain('let example3 = 1;');
    expect(mainText).not.toContain('console.log(example1);');
    expect(mainText).not.toContain('console.log(example2);');
    expect(mainText).not.toContain('console.log(example3);');
    expect(mainText).not.toContain('console.log(example4);');
    expect(mainText).not.toContain('example4 += 10;');
    expect(mainText).not.toContain('No fragment here');
  });

  test('embed multiple includes in same paragraph', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

          [first](_media/first.md ':include') middle paragraph text [second](_media/second.md ':include')
        `,
      },
      routes: {
        '_media/first.md': 'first include content',
        '_media/second.md': 'second include content',
      },
    });

    expect(await waitForText('#main', 'first include content')).toBeTruthy();
    expect(await waitForText('#main', 'second include content')).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    const firstIndex = mainText.indexOf('first include content');
    const middleIndex = mainText.indexOf('middle paragraph text');
    const secondIndex = mainText.indexOf('second include content');

    expect(firstIndex).toBeGreaterThan(-1);
    expect(middleIndex).toBeGreaterThan(-1);
    expect(secondIndex).toBeGreaterThan(-1);
    expect(firstIndex).toBeLessThan(middleIndex);
    expect(middleIndex).toBeLessThan(secondIndex);
    expect(mainText).not.toContain("_media/first.md ':include'");
    expect(mainText).not.toContain("_media/second.md ':include'");
  });

  test('embed markdown file strips front matter when plugin is installed', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          ---
          title: Homepage
          ---

          # Embed Test

          [front matter include](_media/content.md ':include')
        `,
      },
      routes: {
        '_media/content.md': `
          ---
          title: Include
          ---

          included front matter content
        `,
      },
      scriptURLs: ['/dist/plugins/front-matter.js'],
    });

    expect(
      await waitForText('#main', 'included front matter content'),
    ).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    expect(mainText).not.toContain('title: Homepage');
    expect(mainText).not.toContain('title: Include');
  });

  test('embed multiple include code fragments in same paragraph', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

          [first](_media/first.js ':include :type=code :fragment=demo') [second](_media/second.js ':include :type=code :fragment=demo')
        `,
      },
      routes: {
        '_media/first.js': `
          const first = 1;
          /// [demo]
          console.log('first demo line');
          /// [demo]
          console.log('first outside');
        `,
        '_media/second.js': `
          const second = 1;
          /// [demo]
          console.log('second demo line');
          /// [demo]
          console.log('second outside');
        `,
      },
    });

    expect(
      await waitForText('#main', "console.log('first demo line');"),
    ).toBeTruthy();
    expect(
      await waitForText('#main', "console.log('second demo line');"),
    ).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    const firstIndex = mainText.indexOf("console.log('first demo line');");
    const secondIndex = mainText.indexOf("console.log('second demo line');");

    expect(firstIndex).toBeGreaterThan(-1);
    expect(secondIndex).toBeGreaterThan(-1);
    expect(firstIndex).toBeLessThan(secondIndex);
    expect(mainText).not.toContain('first outside');
    expect(mainText).not.toContain('second outside');
  });

  test('embed multiple includes in same table cell', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

Command | Description | Parameters
---: | --- | ---
\`do-something\` | Does something. | [first include](_media/first.md ':include') middle table text [second include](_media/second.md ':include')
        `,
      },
      routes: {
        '_media/first.md': 'first table include content',
        '_media/second.md': 'second table include content',
      },
    });

    expect(
      await waitForText('#main', 'first table include content'),
    ).toBeTruthy();
    expect(
      await waitForText('#main', 'second table include content'),
    ).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    const firstIndex = mainText.indexOf('first table include content');
    const middleIndex = mainText.indexOf('middle table text');
    const secondIndex = mainText.indexOf('second table include content');

    expect(firstIndex).toBeGreaterThan(-1);
    expect(middleIndex).toBeGreaterThan(-1);
    expect(secondIndex).toBeGreaterThan(-1);
    expect(firstIndex).toBeLessThan(middleIndex);
    expect(middleIndex).toBeLessThan(secondIndex);
    expect(mainText).not.toContain("_media/first.md ':include'");
    expect(mainText).not.toContain("_media/second.md ':include'");
  });

  test('failed embed URL does not block page render', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

          [missing](_media/missing.md ':include')

          Text after missing embed

          [ok](_media/ok.md ':include')
        `,
      },
      routes: {
        '_media/missing.md': {
          status: 404,
          body: 'Not Found',
          contentType: 'text/markdown',
        },
        '_media/ok.md': 'reachable include content',
      },
    });

    expect(await waitForText('#main', 'Text after missing embed')).toBeTruthy();
    expect(
      await waitForText('#main', 'reachable include content'),
    ).toBeTruthy();
  });

  test.each([
    {
      name: 'local',
      include: '_media/page.md',
      expected: `${process.env.TEST_HOST}/_media/./image.png`,
    },
    {
      name: 'external',
      include: 'https://example.com/repo/page.md',
      expected: 'https://example.com/repo/./image.png',
    },
  ])(
    'embed $name markdown resolves relative links against its URL',
    async ({ include, expected }) => {
      await docsifyInit({
        markdown: {
          homepage: `
            # Embed Test

            [include](${include} ':include')
          `,
        },
        routes: {
          [include]: '![image](./image.png)',
        },
      });

      expect(
        await waitForFunction(() => !!document.querySelector('#main img')),
      ).toBeTruthy();
      expect(document.querySelector('#main img').getAttribute('src')).toBe(
        expected,
      );
    },
  );

  test('embed file table cell', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

Command | Description | Parameters
---: | --- | ---
**Something** | |
\`do-something\` | Does something. | [include content](_media/content.md ':include')
**Something else** | |
\`etc.\` | Etc. | |
        `,
      },
      routes: {
        '_media/content.md': `this is include content`,
      },
    });

    const mainText = document.querySelector('#main').textContent;
    expect(mainText).toContain('Something');
    expect(mainText).toContain('this is include content');
  });

  test('embed nested markdown includes relative to the including file', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

          [a](_media/a.md ':include')

          Text after includes
        `,
      },
      routes: {
        '_media/a.md': `
          level a content

          [b](parts/b.md ':include')
        `,
        '_media/parts/b.md': `
          level b content

          [c](c.md ':include')
        `,
        '_media/parts/c.md': 'level c content',
      },
    });

    expect(await waitForText('#main', 'level c content')).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    const order = ['level a', 'level b', 'level c', 'Text after includes'].map(
      text => mainText.indexOf(text),
    );
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(order[0]).toBeGreaterThan(-1);
  });

  test('embed nested markdown include inside a table cell', async () => {
    await docsifyInit({
      markdown: {
        homepage: `
          # Embed Test

Command | Description
--- | ---
\`do-something\` | [outer](_media/outer.md ':include')
        `,
      },
      routes: {
        '_media/outer.md': `outer cell content [inner](inner.md ':include')`,
        '_media/inner.md': 'inner cell content',
      },
    });

    expect(
      await waitForText('td:last-child', 'inner cell content'),
    ).toBeTruthy();
    expect(document.querySelector('td:last-child').textContent).toContain(
      'outer cell content',
    );
  });

  test('embed nested markdown include strips front matter', async () => {
    await docsifyInit({
      markdown: {
        homepage: `[outer](_media/outer.md ':include')`,
      },
      routes: {
        '_media/outer.md': `[inner](inner.md ':include')`,
        '_media/inner.md': `
          ---
          title: Inner
          ---

          nested front matter content
        `,
      },
      scriptURLs: ['/dist/plugins/front-matter.js'],
    });

    expect(
      await waitForText('#main', 'nested front matter content'),
    ).toBeTruthy();
    expect(document.querySelector('#main').textContent).not.toContain(
      'title: Inner',
    );
  });

  test.each([
    {
      name: 'a self-include',
      routes: {
        '_media/a.md': `self content [again](a.md ':include')`,
      },
    },
    {
      name: 'an include cycle',
      routes: {
        '_media/a.md': `cycle a content [b](b.md ':include')`,
        '_media/b.md': `cycle b content [a](a.md ':include')`,
      },
    },
    {
      name: 'an include cycle through ../ paths',
      routes: {
        '_media/a.md': `parent a content [b](sub/b.md ':include')`,
        '_media/sub/b.md': `child b content [a](../a.md ':include')`,
      },
    },
    {
      name: 'an include cycle through ./ paths',
      routes: {
        '_media/a.md': `dot a content [b](./b.md ':include')`,
        '_media/b.md': `dot b content [a](./a.md ':include')`,
      },
    },
  ])('embed stops expanding $name', async ({ name, routes }) => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await docsifyInit({
      markdown: {
        homepage: `
          [a](_media/a.md ':include')

          Text after cycle (${name})
        `,
      },
      routes,
    });

    expect(await waitForText('#main', 'Text after cycle')).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    Object.values(routes).forEach(body => {
      const text = body.split(' [')[0];
      expect(mainText.split(text).length - 1).toBe(1);
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('circular include'),
    );
    warn.mockRestore();
  });

  test('embed does not expand a page that includes itself', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await docsifyInit({
      markdown: {
        homepage: `page self content [self](README.md ':include')`,
      },
    });

    expect(await waitForText('#main', 'page self content')).toBeTruthy();
    expect(
      document.querySelector('#main').textContent.split('page self content'),
    ).toHaveLength(2);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('circular include'),
    );
  });

  test('embed does not expand a self-include when a heading is opened directly', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await docsifyInit({
      testURL: `${process.env.TEST_HOST}/docsify-init.html#/self?id=alpha`,
      routes: {
        'self.md': `
          # Alpha

          [self](self.md ':include')
        `,
      },
    });

    expect(await waitForText('#main', 'Alpha')).toBeTruthy();
    expect(document.querySelectorAll('#main h1')).toHaveLength(1);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('circular include'),
    );
  });

  test.each([
    { first: 'a', second: 'b' },
    { first: 'b', second: 'a' },
  ])(
    'embed expands identical pages independently when opening $first before $second',
    async ({ first, second }) => {
      jest.spyOn(console, 'warn').mockImplementation(() => {});

      // Both pages include a.md, which is only circular on a.md itself.
      const headingCounts = { a: 1, b: 2 };
      const content = `
        # Alpha

        [a](a.md ':include')
      `;
      const expectPage = async page => {
        // Heading links carry the route, so they show which page is rendered.
        await waitForFunction(() =>
          document
            .querySelector('#main h1 a')
            ?.getAttribute('href')
            .startsWith(`#/${page}?`),
        );
        expect(document.querySelectorAll('#main h1')).toHaveLength(
          headingCounts[page],
        );
      };

      await docsifyInit({
        testURL: `${process.env.TEST_HOST}/docsify-init.html#/${first}`,
        routes: { 'a.md': content, 'b.md': content },
      });
      await expectPage(first);

      window.location.hash = `#/${second}`;
      await expectPage(second);
    },
  );

  test('embed allows a file to include another fragment of itself', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await docsifyInit({
      markdown: {
        homepage: `[one](_media/parts.md ':include :fragment=one')`,
      },
      routes: {
        '_media/parts.md': `
          ### [one]
          fragment one content [two](parts.md ':include :fragment=two')
          ### [one]

          ### [two]
          fragment two content
          ### [two]
        `,
      },
    });

    expect(await waitForText('#main', 'fragment two content')).toBeTruthy();
    expect(warn).not.toHaveBeenCalled();
  });

  test('embed stops expanding includes nested more than 10 levels deep', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const routes = {};
    for (let i = 0; i < 12; i++) {
      routes[`_media/d${i}.md`] =
        `depth ${i} content [next](d${i + 1}.md ':include')`;
    }

    await docsifyInit({
      markdown: {
        homepage: `
          [first](_media/d0.md ':include')

          Text after chain
        `,
      },
      routes,
    });

    expect(await waitForText('#main', 'Text after chain')).toBeTruthy();

    const mainText = document.querySelector('#main').textContent;
    expect(mainText).toContain('depth 9 content');
    expect(mainText).not.toContain('depth 10 content');
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('at most 10 levels'),
    );
  });

  test.each([
    { type: 'iframe', selector: 'iframe' },
    { type: 'video', selector: 'video' },
    { type: 'audio', selector: 'audio' },
  ])('embed %s escapes URL for XSS safety', async ({ type, selector }) => {
    const dangerousUrl = 'https://example.com/?q="><svg/onload=alert(1)>';

    await docsifyInit({
      markdown: {
        homepage: `[media](${dangerousUrl} ':include :type=${type}')`,
      },
    });

    expect(
      await waitForFunction(() => !!document.querySelector(selector)),
    ).toBe(true);

    const mediaElm = document.querySelector(selector);
    expect(mediaElm.getAttribute('src')).toBe(dangerousUrl);
    expect(mediaElm.hasAttribute('onload')).toBe(false);
  });
});
