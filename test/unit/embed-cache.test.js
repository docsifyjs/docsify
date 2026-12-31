import _mock from 'xhr-mock';
import { HashHistory } from '../../src/core/router/history/hash.js';
import { Compiler } from '../../src/core/render/compiler.js';
import { prerenderEmbed } from '../../src/core/render/embed.js';

const mock = _mock.default;

const createRouter = basePath => new HashHistory({ basePath });

afterEach(() => {
  window.location.hash = '';
});

test('reuses prerendered tokens across anchors without mixing pages or content directories', () => {
  let lexerCalls = 0;
  const createCompiler = contentBase => ({
    contentBase,
    router: createRouter(contentBase),
    config: {},
    _marked: {
      lexer: () => {
        lexerCalls += 1;
        return Object.assign([], { links: {} });
      },
    },
  });
  const compiler = createCompiler('/docs/');
  const render = (path, target = compiler) => {
    window.location.hash = path;
    prerenderEmbed({ compiler: target, raw: '# Example' }, () => {});
  };

  render('/first/?id=one');
  render('/first/?id=two');
  render('/first/');
  expect(lexerCalls).toBe(1);

  render('/first/page');
  render('/first/page?id=one');
  expect(lexerCalls).toBe(2);

  render('/second/');
  expect(lexerCalls).toBe(3);

  render('/first/');
  expect(lexerCalls).toBe(3);

  render('/first/', createCompiler('/other/'));
  expect(lexerCalls).toBe(4);
});

describe('nested includes', () => {
  beforeEach(() => mock.setup());
  afterEach(() => mock.teardown());

  test('resolve against the including file and stay cached per page', async () => {
    const compiler = new Compiler({}, createRouter('/nested/'));
    ['first', 'second'].forEach(dir => {
      mock.get(`/nested/${dir}/outer.md`, {
        body: `[inner](parts/inner.md ':include')`,
      });
      mock.get(`/nested/${dir}/parts/inner.md`, { body: `${dir} inner` });
    });
    const render = path => {
      window.location.hash = path;
      return new Promise(resolve =>
        prerenderEmbed(
          { compiler, raw: `[outer](outer.md ':include')` },
          tokens => resolve(JSON.stringify(tokens)),
        ),
      );
    };

    expect(await render('/first/')).toContain('first inner');
    expect(await render('/second/')).toContain('second inner');
    expect(await render('/first/')).toContain('first inner');
  });
});
