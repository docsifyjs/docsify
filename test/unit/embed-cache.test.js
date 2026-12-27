import _mock from 'xhr-mock';
import { Compiler } from '../../src/core/render/compiler.js';
import { prerenderEmbed } from '../../src/core/render/embed.js';

const mock = _mock.default;

test('reuses prerendered tokens across anchors without mixing content directories', () => {
  let currentPath = '/first/?id=one';
  let lexerCalls = 0;
  const compiler = {
    contentBase: '/docs/',
    router: {
      getCurrentPath: () => currentPath,
      getFile: () => `/docs${currentPath}.md`,
    },
    config: {},
    _marked: {
      lexer: () => {
        lexerCalls += 1;
        return Object.assign([], { links: {} });
      },
    },
  };
  const render = target =>
    prerenderEmbed({ compiler: target, raw: '# Example' }, () => {});

  render(compiler);
  currentPath = '/first/?id=two';
  render(compiler);
  currentPath = '/first/page';
  render(compiler);
  expect(lexerCalls).toBe(1);

  currentPath = '/second/';
  render(compiler);
  expect(lexerCalls).toBe(2);

  currentPath = '/first/';
  render(compiler);
  expect(lexerCalls).toBe(2);

  render({ ...compiler, contentBase: '/other/' });
  expect(lexerCalls).toBe(3);
});

describe('nested includes', () => {
  beforeEach(() => mock.setup());
  afterEach(() => mock.teardown());

  test('resolve against the including file and stay cached per page directory', async () => {
    let currentPath = '/first/';
    const compiler = new Compiler(
      {},
      {
        getBasePath: () => '/nested/',
        getCurrentPath: () => currentPath,
        getFile: () => `/nested${currentPath}README.md`,
      },
    );
    ['first', 'second'].forEach(dir => {
      mock.get(`/nested/${dir}/outer.md`, {
        body: `[inner](parts/inner.md ':include')`,
      });
      mock.get(`/nested/${dir}/parts/inner.md`, { body: `${dir} inner` });
    });
    const render = () =>
      new Promise(resolve =>
        prerenderEmbed(
          { compiler, raw: `[outer](outer.md ':include')` },
          tokens => resolve(JSON.stringify(tokens)),
        ),
      );

    expect(await render()).toContain('first inner');
    currentPath = '/second/';
    expect(await render()).toContain('second inner');
    currentPath = '/first/';
    expect(await render()).toContain('first inner');
  });
});
