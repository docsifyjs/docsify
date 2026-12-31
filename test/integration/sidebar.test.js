import docsifyInit from '../helpers/docsify-init.js';
import { waitForText } from '../helpers/wait-for.js';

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

  test('Sub-sidebar only lists the headings of the page, not those of _sidebar.md', async () => {
    await docsifyInit({
      config: {
        loadSidebar: true,
        subMaxLevel: 3,
      },
      markdown: {
        homepage: `
          # Home

          ## Install
        `,
        sidebar: `
          ## Guides

          - [Home](/)

          ## Reference

          - [API](api)
        `,
      },
      waitForSelector: '.app-sub-sidebar',
    });

    const sidebarElm = document.querySelector('.sidebar-nav');
    const headings = [...sidebarElm.querySelectorAll('h2')];
    const sectionLinks = [...sidebarElm.querySelectorAll('.section-link')];

    expect(headings.map(elm => elm.textContent)).toEqual([
      'Guides',
      'Reference',
    ]);
    expect(sectionLinks.map(elm => elm.textContent)).toEqual(['Install']);
  });

  test('Header added by autoHeader does not affect the next page', async () => {
    // JSDOM does not implement innerText, which autoHeader reads
    Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
      configurable: true,
      get() {
        return this.textContent;
      },
    });

    try {
      await docsifyInit({
        config: {
          autoHeader: true,
          loadSidebar: true,
          subMaxLevel: 3,
        },
        markdown: {
          homepage: 'No title here',
          sidebar: `
            - [Install](/)
            - [Guide](guide)
          `,
        },
        routes: {
          'guide.md': `
            # Guide

            ## Install

            Guide content
          `,
        },
        waitForSelector: '#main > h1',
      });

      expect(document.querySelector('#main > h1').textContent).toBe('Install');

      window.location.hash = '#/guide';
      await waitForText('#main', 'Guide content');

      const sectionLinks = [...document.querySelectorAll('.section-link')];

      expect(document.querySelector('#main > h2').id).toBe('install');
      expect(sectionLinks.map(elm => elm.textContent)).toEqual(['Install']);
    } finally {
      delete window.HTMLElement.prototype.innerText;
    }
  });
});
