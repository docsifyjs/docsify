import docsifyInit from '../helpers/docsify-init.js';

describe('Test sidebar render toc structure', function () {
  test('Render sidebar with loadSidebar=true and the _sidebar.md file', async () => {
    await docsifyInit({
      config: {
        loadSidebar: '_sidebar.md',
      },
      markdown: {
        homepage: '# Hello World',
        sidebar: `
        - Getting started
            - [Level1](QuickStart.md)
                - [Level2](QuickStart2.md)
        `,
      },
      waitForSelector: '.sidebar-nav > ul',
    });

    const sidebarElm = document.querySelector('.sidebar');
    /**
     * Expected render result
     * ==========================
     *<ul>
     *   <li>
     *       Getting started
     *       <ul>
     *           <li>
     *               <a href="#/QuickStart" title="Level1">Level1</a>
     *               <ul>
     *               <li><a href="#/QuickStart2" title="Level2">Level2</a></li>
     *               </ul>
     *           </li>
     *       </ul>
     *   </li>
     * </ul>
     */

    const GettingStarted = document.querySelector('.sidebar-nav > ul > li');
    const level1_Elm = document.querySelector(
      '.sidebar-nav > ul > li > ul> li',
    );
    const level1_A_tag = level1_Elm.querySelector('a');

    const level2_Elm = level1_Elm.querySelector(' ul > li ');

    const level2_A_tag = level2_Elm.querySelector('a');

    expect(sidebarElm).not.toBeNull();
    expect(GettingStarted).not.toBeNull();
    expect(level1_Elm).not.toBeNull();
    expect(level1_A_tag).not.toBeNull();
    expect(level2_Elm).not.toBeNull();
    expect(level2_A_tag).not.toBeNull();
    expect(level1_A_tag.textContent).toContain('Level1');
    expect(level2_A_tag.textContent).toContain('Level2');
  });

  test('Render sidebar with loadSidebar=false should be same to loadSidebar=true sidebar structure', async () => {
    await docsifyInit({
      config: {
        loadSidebar: false,
      },
      markdown: {
        homepage: `
        # Getting started
           some thing
        ## Level1
            foo
        ### Level2
            bar
        `,
      },
      waitForSelector: '.sidebar-nav > ul',
    });

    const sidebarElm = document.querySelector('.sidebar');
    /**
     * Expected render result
     * ==========================
     *<ul>
     *   <li>
     *       Getting started
     *       <ul>
     *           <li>
     *               <a href="#/QuickStart" title="Level1">Level1</a>
     *               <ul>
     *               <li><a href="#/QuickStart2" title="Level2">Level2</a></li>
     *               </ul>
     *           </li>
     *       </ul>
     *   </li>
     * </ul>
     */

    const appSubSidebarTargetElm = document.querySelector('.sidebar-nav > ul');
    expect(appSubSidebarTargetElm).not.toBeNull();
    const ulClass = appSubSidebarTargetElm.className;
    // the sidebar-nav > ul should have the class app-sub-sidebar
    expect(ulClass).toContain('app-sub-sidebar');

    const GettingStarted = document.querySelector('.sidebar-nav > ul > li');
    const level1_Elm = document.querySelector(
      '.sidebar-nav > ul > li > ul> li',
    );
    const level1_A_tag = level1_Elm.querySelector('a');

    const level2_Elm = level1_Elm.querySelector(' ul > li ');

    const level2_A_tag = level2_Elm.querySelector('a');

    expect(sidebarElm).not.toBeNull();
    expect(GettingStarted).not.toBeNull();
    expect(level1_Elm).not.toBeNull();
    expect(level1_A_tag).not.toBeNull();
    expect(level2_Elm).not.toBeNull();
    expect(level2_A_tag).not.toBeNull();
    expect(level1_A_tag.textContent).toContain('Level1');
    expect(level2_A_tag.textContent).toContain('Level2');
  });

  test('Render sidebar should ignore headings in blockquote by default', async () => {
    await docsifyInit({
      config: {
        loadSidebar: false,
      },
      markdown: {
        homepage: `
        # Normal Title
        > # Quoted Title
        > #Quoted Title Without Space
        ## Section Title
        `,
      },
      waitForSelector: '.sidebar-nav > ul',
    });

    const sidebarText = document.querySelector('.sidebar-nav').textContent;

    expect(sidebarText).toContain('Normal Title');
    expect(sidebarText).toContain('Section Title');
    expect(sidebarText).not.toContain('Quoted Title');
    expect(sidebarText).not.toContain('Quoted Title Without Space');
  });

  test('Render sidebar preserves abbreviation markup in headings while stripping nested links', async () => {
    await docsifyInit({
      config: {
        loadSidebar: false,
      },
      markdown: {
        homepage: `
        # <abbr title="Application Programming Interface">API</abbr>
        ## [<abbr title="HyperText Markup Language">HTML</abbr>](https://example.com)
        `,
      },
      waitForSelector: '.sidebar-nav > ul',
    });

    const mainAbbr = document.querySelector('#main h1 abbr');
    expect(mainAbbr).not.toBeNull();
    expect(mainAbbr.getAttribute('title')).toBe(
      'Application Programming Interface',
    );
    expect(mainAbbr.textContent).toBe('API');

    const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
    expect(sidebarLinks).toHaveLength(2);

    const apiAbbr = sidebarLinks[0].querySelector('abbr');
    expect(apiAbbr).not.toBeNull();
    expect(apiAbbr.getAttribute('title')).toBe(
      'Application Programming Interface',
    );
    expect(apiAbbr.textContent).toBe('API');

    const htmlAbbr = sidebarLinks[1].querySelector('abbr');
    expect(htmlAbbr).not.toBeNull();
    expect(htmlAbbr.getAttribute('title')).toBe('HyperText Markup Language');
    expect(htmlAbbr.textContent).toBe('HTML');
    expect(sidebarLinks[1].querySelector('a')).toBeNull();
  });
});
