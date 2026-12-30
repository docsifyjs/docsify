import {
  imageCompiler,
  resolveImageUrl,
} from '../../src/core/render/compiler/image.js';

describe('image compiler', () => {
  const createRouter = file => ({
    getFile: () => file,
    getCurrentPath: () => '/en/guide/serialization',
  });

  it('resolves relative images against an aliased remote Markdown file', () => {
    const router = createRouter(
      'https://raw.githubusercontent.com/org/repo/docsify_test/en/guide/serialization.md',
    );

    expect(
      resolveImageUrl(
        '../../assets/packet.jpg',
        '/',
        router,
      ),
    ).toBe(
      'https://raw.githubusercontent.com/org/repo/docsify_test/en/guide/../../assets/packet.jpg',
    );
  });

  it('keeps existing path resolution for local Markdown files', () => {
    const router = createRouter('/docs/en/guide/serialization.md');

    expect(resolveImageUrl('packet.jpg', '/docs/', router)).toBe(
      '/docs/en/guide/packet.jpg',
    );
  });

  it('uses the resolved URL in generated image tags', () => {
    const renderer = {};
    const router = createRouter(
      'https://raw.githubusercontent.com/org/repo/docsify_test/en/guide/serialization.md',
    );
    imageCompiler({ renderer, contentBase: '/', router });

    expect(
      renderer.image({
        href: 'packet.jpg',
        title: '',
        text: 'packet',
      }),
    ).toContain(
      'src="https://raw.githubusercontent.com/org/repo/docsify_test/en/guide/packet.jpg"',
    );
  });
});
