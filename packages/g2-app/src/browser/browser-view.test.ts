// @vitest-environment happy-dom
import { ImageRawDataUpdateResult, OsEventTypeList } from '@evenrealities/even_hub_sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildRebuildPage, buildStartupPage, containerId } from '../hud/layout.js';
import { mountBrowserView } from './browser-view.js';

const STRINGS = {
  title: 'Glasses view',
  keys: 'keys',
  up: 'Swipe up',
  down: 'Swipe down',
  tap: 'Press',
  back: 'Back',
};

function mount() {
  const host = document.createElement('div');
  host.append(document.createElement('main'));
  document.body.append(host);
  let n = 0;
  const urls = {
    createObjectURL: vi.fn((_blob: Blob) => `blob:evf/${++n}`),
    revokeObjectURL: vi.fn(),
  };
  const view = mountBrowserView(host, STRINGS, urls);
  const section = host.querySelector('.evf-view') as HTMLElement;
  return { host, urls, view, section };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('browser view of the HUD (ADR-0021)', () => {
  it('BV-01 shows the page the HUD declares: tiles on the 2×2 grid, texts in zone E', async () => {
    const { host, view, section } = mount();
    // Above the phone page, labelled, focusable.
    expect(host.firstElementChild).toBe(section);
    expect(section.getAttribute('aria-label')).toBe('Glasses view');
    const page = buildStartupPage('sheet', { ctxBody: { content: '▶ Attacca', color: 4 } }, []);
    expect(await view.bridge.createStartUpPageContainer(page)).toBe(0);
    const images = [...section.querySelectorAll('img')];
    expect(images.map((i) => [i.style.left, i.style.top, i.style.width, i.style.height])).toEqual([
      ['0%', '0%', '50%', '50%'],
      ['50%', '0%', '50%', '50%'],
      ['0%', '50%', '50%', '50%'],
    ]);
    const texts = [...section.querySelectorAll('pre')];
    expect(texts).toHaveLength(4);
    expect(texts.map((t) => t.textContent)).toContain('▶ Attacca');
    expect(section.querySelectorAll('pre.evf-view__framed')).toHaveLength(1);
  });

  it('BV-02 text and image updates land in their container; pictures are released', async () => {
    const { view, section, urls } = mount();
    await view.bridge.createStartUpPageContainer(buildStartupPage('sheet', {}, []));
    const body = containerId('sheet', 'ctxBody');
    expect(
      await view.bridge.textContainerUpgrade({ containerID: body, content: 'Colpito' } as never),
    ).toBe(true);
    expect([...section.querySelectorAll('pre')].map((t) => t.textContent)).toContain('Colpito');
    const tl = containerId('sheet', 'tl');
    const png = new Uint8Array([137, 80, 78, 71]);
    expect(await view.bridge.updateImageRawData({ containerID: tl, imageData: png } as never)).toBe(
      ImageRawDataUpdateResult.success,
    );
    expect(section.querySelectorAll('img')[0]?.getAttribute('src')).toBe('blob:evf/1');
    expect(urls.createObjectURL.mock.calls[0]?.[0].type).toBe('image/png');
    // The next picture of the same tile frees the previous one.
    await view.bridge.updateImageRawData({ containerID: tl, imageData: [1, 2] } as never);
    expect(urls.revokeObjectURL).toHaveBeenCalledWith('blob:evf/1');
    // A new page (mode change) replaces every container and frees its pictures.
    expect(await view.bridge.rebuildPageContainer(buildRebuildPage('full', {}, []))).toBe(true);
    expect(urls.revokeObjectURL).toHaveBeenCalledWith('blob:evf/2');
    expect(section.querySelectorAll('img')).toHaveLength(4);
    expect(section.querySelectorAll('pre')).toHaveLength(1);
  });

  it('BV-03 updates for a container the page does not have are refused, never thrown', async () => {
    const { view } = mount();
    await view.bridge.createStartUpPageContainer(buildStartupPage('full', {}, []));
    expect(await view.bridge.textContainerUpgrade({ containerID: 99, content: 'x' } as never)).toBe(
      false,
    );
    for (const update of [
      { containerID: 99, imageData: [1] },
      { imageData: [1] },
      { containerID: 0, imageData: 'base64' },
      { containerID: 0 },
    ]) {
      expect(await view.bridge.updateImageRawData(update as never)).toBe(
        ImageRawDataUpdateResult.imageException,
      );
    }
  });

  it('BV-04 keyboard and buttons send the four R1 gestures; back at the root keeps the view', async () => {
    const { view, section } = mount();
    const seen: string[] = [];
    const off = view.bridge.onEvenHubEvent((event) => {
      if (event.textEvent?.eventType === OsEventTypeList.SCROLL_TOP_EVENT) seen.push('up');
      else if (event.textEvent?.eventType === OsEventTypeList.SCROLL_BOTTOM_EVENT)
        seen.push('down');
      else if (event.sysEvent?.eventType === OsEventTypeList.DOUBLE_CLICK_EVENT)
        seen.push('double');
      else if (event.sysEvent !== undefined) seen.push('tap');
    });
    const key = (k: string, target: HTMLElement = section) => {
      const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(key('ArrowUp')).toBe(true);
    key('ArrowDown');
    key('Enter');
    key(' ');
    key('Escape');
    key('Backspace');
    // Other keys stay with the browser.
    expect(key('Tab')).toBe(false);
    expect(seen).toEqual(['up', 'down', 'tap', 'tap', 'double', 'double']);
    const buttons = [...section.querySelectorAll('button')];
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Swipe up',
      'Swipe down',
      'Press',
      'Back',
    ]);
    seen.length = 0;
    for (const b of buttons) b.click();
    expect(seen).toEqual(['up', 'down', 'tap', 'double']);
    // Enter on a focused button is the button's own click, not a second gesture.
    seen.length = 0;
    key('Enter', buttons[2]);
    expect(seen).toEqual([]);
    expect(await view.bridge.shutDownPageContainer(1)).toBe(true);
    expect(section.isConnected).toBe(true);
    off();
    key('Enter');
    expect(seen).toEqual([]);
  });

  it('BV-05 unmount removes the view, its listeners and its pictures', async () => {
    const { view, section, urls } = mount();
    await view.bridge.createStartUpPageContainer(buildStartupPage('full', {}, []));
    await view.bridge.updateImageRawData({
      containerID: 0,
      imageData: new ArrayBuffer(2),
    } as never);
    const listener = vi.fn();
    view.bridge.onEvenHubEvent(listener);
    view.unmount();
    expect(section.isConnected).toBe(false);
    expect(urls.revokeObjectURL).toHaveBeenCalledWith('blob:evf/1');
    section.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(listener).not.toHaveBeenCalled();
  });
});
