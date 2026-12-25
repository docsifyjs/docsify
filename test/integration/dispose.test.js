import { jest } from '@jest/globals';
import docsifyInit from '../helpers/docsify-init.js';
import { waitForText } from '../helpers/wait-for.js';

describe('dispose()', function () {
  const navigate = hash => {
    window.location.hash = hash;
    window.dispatchEvent(new window.HashChangeEvent('hashchange'));
  };

  test('stops reacting to route changes and key bindings', async () => {
    const onKey = jest.fn();
    let vm;

    await docsifyInit({
      config: instance => {
        vm = instance;
        return { keyBindings: { test: { bindings: 'z', callback: onKey } } };
      },
      markdown: { homepage: '# Home' },
      routes: { 'one.md': '# One', 'two.md': '# Two' },
    });

    const press = () =>
      window.dispatchEvent(
        new window.KeyboardEvent('keydown', { key: 'z', code: 'KeyZ' }),
      );

    navigate('#/one');
    await waitForText('#main', 'One');
    press();
    expect(onKey).toHaveBeenCalledTimes(1);

    vm.dispose();
    navigate('#/two');
    press();

    expect(vm.route.path).toBe('/one');
    expect(onKey).toHaveBeenCalledTimes(1);
  });

  test('ignores a page that is still loading', async () => {
    let vm;

    await docsifyInit({
      config: instance => {
        vm = instance;
        return {};
      },
      markdown: { homepage: '# Home' },
    });

    vm.dispose();
    vm._renderMain('# Late');

    expect(document.querySelector('#main').textContent).toContain('Home');
  });
});
