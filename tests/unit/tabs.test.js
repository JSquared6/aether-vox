import { afterEach, expect, it, vi } from 'vitest';
import { openChannel, tellOtherTabs } from '../../src/data/tabs.js';

afterEach(() => vi.unstubAllGlobals());

it('passes messages between tabs, both ways', () => {
  const channel = { postMessage: vi.fn() };
  vi.stubGlobal(
    'BroadcastChannel',
    class {
      constructor() {
        return channel;
      }
    },
  );
  const onMessage = vi.fn();
  openChannel(onMessage);
  tellOtherTabs({ saved: 5 });
  expect(channel.postMessage).toHaveBeenCalledWith({ saved: 5 });
  channel.onmessage({ data: { tapes: true } });
  expect(onMessage).toHaveBeenCalledWith({ tapes: true });
});
