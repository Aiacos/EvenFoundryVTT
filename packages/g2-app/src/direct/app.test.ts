import type { EvenAppBridge, EvenHubEvent } from '@evenrealities/even_hub_sdk';
import { OsEventTypeList } from '@evenrealities/even_hub_sdk';
import {
  buildPairingUrl,
  buildTailnetUrl,
  deriveCodePairing,
  deriveTailnetPairing,
} from '@evf/shared-protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { phoneStrings } from '../phone/i18n.js';
import { MemoryStorage, settle } from './__fixtures__/direct-fixtures.js';
import { foregroundTransition, startApp } from './app.js';
import { CREDENTIALS_STORAGE_KEY } from './credentials.js';
import { SETTINGS_STORAGE_KEY } from './settings.js';

const APP = 'https://aiacos.github.io/EvenFoundryVTT/app/index.html';

function environment(url: string, bridge: EvenAppBridge | null) {
  const u = new URL(url);
  const root = document.createElement('main');
  return {
    root,
    location: { pathname: u.pathname, search: u.search, hash: u.hash },
    history: { replaceState: vi.fn() },
    storage: new MemoryStorage(),
    deviceLanguage: () => 'en-US',
    appVersion: '0.4.0',
    relayUrl: 'wss://relay.example',
    getBridge: async () => bridge,
    startHud: vi.fn(() => vi.fn()),
    // The relay is unreachable: every open fails.
    openRelay: vi.fn(async (_relay: string, _room: string): Promise<never> => {
      throw new Error('offline');
    }),
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('browser view (ADR-0021)', () => {
  it("a tailnet link opened with ?view=1 pairs in the view's own room, and keeps ?view=1 in the URL", async () => {
    const hub = 'ws://127.0.0.1:8787';
    const env = environment(`${APP}?view=1#relay=${hub}&user=Luca`, null);
    const app = await startApp(env);
    const view = await deriveTailnetPairing({ relay: hub, user: 'Luca', view: true });
    expect(env.openRelay.mock.calls[0]?.slice(0, 2)).toEqual([hub, view.room]);
    expect(env.history.replaceState).toHaveBeenCalledWith(
      null,
      '',
      '/EvenFoundryVTT/app/index.html?view=1',
    );
    app.stop();
  });

  it('without the Even App bridge the HUD runs on the browser view; stop() unmounts it', async () => {
    const env = environment(APP, null);
    const display = { bridge: {} as EvenAppBridge, unmount: vi.fn() };
    const browserView = vi.fn(async () => display);
    const app = await startApp({ ...env, browserView });
    expect(env.startHud).toHaveBeenCalledWith(display.bridge, app.store, app.session);
    const stopHud = env.startHud.mock.results[0]?.value as ReturnType<typeof vi.fn>;
    app.stop();
    expect(stopHud).toHaveBeenCalledTimes(1);
    expect(display.unmount).toHaveBeenCalledTimes(1);
  });

  it('inside the Even App the browser view is never mounted', async () => {
    const bridge = {
      onEvenHubEvent: vi.fn(() => vi.fn()),
      getLocalStorage: vi.fn(async () => ''),
      setLocalStorage: vi.fn(async () => true),
    } as unknown as EvenAppBridge;
    const env = environment(APP, bridge);
    const browserView = vi.fn();
    const app = await startApp({ ...env, browserView });
    expect(browserView).not.toHaveBeenCalled();
    expect(env.startHud).toHaveBeenCalledWith(bridge, app.store, app.session);
    app.stop();
  });
});

describe('foregroundTransition', () => {
  it('maps sysEvent foreground events and ignores others', () => {
    const sys = (eventType: OsEventTypeList) =>
      ({ sysEvent: { eventType } }) as unknown as EvenHubEvent;
    expect(foregroundTransition(sys(OsEventTypeList.FOREGROUND_ENTER_EVENT))).toBe('enter');
    expect(foregroundTransition(sys(OsEventTypeList.FOREGROUND_EXIT_EVENT))).toBe('exit');
    expect(foregroundTransition(sys(OsEventTypeList.ABNORMAL_EXIT_EVENT))).toBe('abnormal');
    expect(foregroundTransition(sys(OsEventTypeList.CLICK_EVENT))).toBeNull();
    expect(foregroundTransition({} as EvenHubEvent)).toBeNull();
  });
});

describe('startApp', () => {
  it('desktop preview: mounts the phone page only, shows P03 without credentials', async () => {
    const env = environment(APP, null);
    const app = await startApp(env);
    expect(env.startHud).not.toHaveBeenCalled();
    expect(app.store.get().connection.status).toBe('unpaired');
    expect(env.root.querySelector('[data-view="setup"]')).not.toBeNull();
    app.stop();
    expect(env.root.childElementCount).toBe(0);
  });

  it('inside the Even App: consumes the QR fragment, mirrors storage, starts the HUD, routes lifecycle', async () => {
    const code = '7QK3MX9P2HRAC4TE';
    const pairing = await deriveCodePairing(code);
    let onEvent: (e: EvenHubEvent) => void = () => {};
    const stopEvents = vi.fn();
    const bridge = {
      setLocalStorage: vi.fn(async () => true),
      getLocalStorage: vi.fn(async () => ''),
      onEvenHubEvent: vi.fn((cb: (e: EvenHubEvent) => void) => {
        onEvent = cb;
        return stopEvents;
      }),
    } as unknown as EvenAppBridge;
    const env = environment(buildPairingUrl(APP, { code }), bridge);
    const app = await startApp(env);
    await settle();
    expect(env.history.replaceState).toHaveBeenCalled();
    expect(JSON.parse(env.storage.data.get(CREDENTIALS_STORAGE_KEY) ?? '')).toMatchObject({
      ...pairing,
      from: pairing.room,
    });
    expect(app.session.info().boot.link).toBe('code');
    expect(env.openRelay).toHaveBeenCalledWith('wss://relay.example', pairing.room);
    expect(bridge.setLocalStorage).toHaveBeenCalled();
    expect(env.startHud).toHaveBeenCalledWith(bridge, app.store, app.session);
    expect(app.store.get().connection).toMatchObject({ status: 'offline', cause: 'network' });

    onEvent({
      sysEvent: { eventType: OsEventTypeList.FOREGROUND_EXIT_EVENT },
    } as unknown as EvenHubEvent);
    expect(app.store.get().connection).toMatchObject({ status: 'offline', cause: 'background' });
    const opensBefore = env.openRelay.mock.calls.length;
    onEvent({
      sysEvent: { eventType: OsEventTypeList.FOREGROUND_ENTER_EVENT },
    } as unknown as EvenHubEvent);
    onEvent({ sysEvent: { eventType: OsEventTypeList.CLICK_EVENT } } as unknown as EvenHubEvent);
    await settle();
    expect(env.openRelay.mock.calls.length).toBe(opensBefore + 1);
    expect(app.store.get().connection).toMatchObject({ status: 'offline', cause: 'network' });
    // ABNORMAL_EXIT (app-submission QA): graceful close, like a background transition.
    onEvent({
      sysEvent: { eventType: OsEventTypeList.ABNORMAL_EXIT_EVENT },
    } as unknown as EvenHubEvent);
    expect(app.store.get().connection).toMatchObject({ status: 'offline', cause: 'background' });
    app.stop();
    expect(stopEvents).toHaveBeenCalled();
  });

  it('restores device settings from the SDK store when WebView storage lost them, and mirrors saves', async () => {
    const sdkStore: Record<string, string> = {
      [SETTINGS_STORAGE_KEY]: JSON.stringify({ locale: 'it', mapCellPx: 12 }),
    };
    const bridge = {
      setLocalStorage: vi.fn(async (key: string, value: string) => {
        sdkStore[key] = value;
        return true;
      }),
      getLocalStorage: vi.fn(async (key: string) => sdkStore[key] ?? ''),
      onEvenHubEvent: vi.fn(() => vi.fn()),
    } as unknown as EvenAppBridge;
    const env = environment(APP, bridge);
    const app = await startApp(env);
    expect(app.store.get().settings).toMatchObject({ locale: 'it', mapCellPx: 12 });
    expect(env.storage.data.get(SETTINGS_STORAGE_KEY)).toBe(sdkStore[SETTINGS_STORAGE_KEY]);
    app.session.updateSettings({ locale: 'en' });
    await settle();
    expect(JSON.parse(sdkStore[SETTINGS_STORAGE_KEY] ?? '')).toMatchObject({ locale: 'en' });
    app.stop();
  });

  it('reports the link state: none without a code, legacy for an old #evf= QR (P03 notice)', async () => {
    const plain = environment(APP, null);
    const app = await startApp(plain);
    expect(app.session.info().boot.link).toBe('none');
    app.stop();
    const legacy = environment(`${APP}#evf=eyJ2IjoxfQ`, null);
    const old = await startApp(legacy);
    expect(old.session.info().boot.link).toBe('legacy');
    expect(legacy.root.querySelector('[data-field="link-notice"]')?.textContent).toBe(
      phoneStrings('en').legacyLink,
    );
    expect(legacy.root.querySelector('[data-field="boot"]')?.textContent).toContain('link legacy');
    old.stop();
  });

  it('tailnet link (ADR-0020 Amd 1): hub + user pair at once, confirmed, and again on every open', async () => {
    const link = { relay: 'wss://evf-hub.tail1234.ts.net', user: 'Lorenzo' };
    const pairing = await deriveTailnetPairing(link);
    const env = environment(buildTailnetUrl(APP, link), null);
    const app = await startApp(env);
    await settle();
    // Stripped from the address bar, stored without `from` / `pendingSince`: nothing to
    // answer, nothing to expire.
    expect(env.history.replaceState).toHaveBeenCalledWith(
      null,
      '',
      '/EvenFoundryVTT/app/index.html',
    );
    expect(JSON.parse(env.storage.data.get(CREDENTIALS_STORAGE_KEY) ?? '')).toEqual({
      ...pairing,
      relay: link.relay,
    });
    expect(env.openRelay).toHaveBeenCalledWith(link.relay, pairing.room);
    expect(app.session.info().boot.link).toBe('code');
    app.stop();

    // The same link opened again (bookmark, relaunch): never «code already used».
    const again = environment(buildTailnetUrl(APP, link), null);
    again.storage = env.storage;
    const reopened = await startApp(again);
    await settle();
    expect(reopened.session.info().boot.link).toBe('code');
    expect(again.openRelay).toHaveBeenCalledWith(link.relay, pairing.room);
    expect(reopened.store.get().connection.status).not.toBe('unpaired');
    reopened.stop();
  });

  it('a user link to a relay outside the tailnet is refused: nothing stored, P03 notice', async () => {
    const env = environment(
      `${APP}#relay=wss://evf-relay.evf-relay.workers.dev&user=Lorenzo`,
      null,
    );
    const app = await startApp(env);
    await settle();
    expect(app.session.info().boot.link).toBe('invalid');
    expect(env.storage.data.has(CREDENTIALS_STORAGE_KEY)).toBe(false);
    expect(env.openRelay).not.toHaveBeenCalled();
    expect(env.history.replaceState).toHaveBeenCalled();
    app.stop();
  });

  it('a new #c= on the already-loaded page (hashchange) pairs', async () => {
    const env = environment(APP, null);
    let fire: () => void = () => {};
    const unlisten = vi.fn();
    const app = await startApp({
      ...env,
      hashChanges: (listener: () => void) => {
        fire = listener;
        return unlisten;
      },
    });
    expect(env.openRelay).not.toHaveBeenCalled();
    fire(); // unrelated hash change: nothing happens
    expect(env.openRelay).not.toHaveBeenCalled();
    env.location.hash = '#c=7QK3-MX9P-2HRA-C4TE';
    fire();
    await settle();
    const { room } = await deriveCodePairing('7QK3MX9P2HRAC4TE');
    expect(env.openRelay).toHaveBeenCalledWith('wss://relay.example', room);
    expect(app.session.info().boot.link).toBe('code');
    env.location.hash = '#c=nope';
    fire();
    await settle();
    expect(app.session.info().boot.link).toBe('invalid');
    app.stop();
    expect(unlisten).toHaveBeenCalledOnce();
  });

  it('regression: a new QR scanned into the page while the boot still connects is paired after it', async () => {
    const first = await deriveCodePairing('7QK3MX9P2HRAC4TE');
    const second = await deriveCodePairing('ABCDEFGHJKMNPQRS');
    const env = environment(buildPairingUrl(APP, { code: '7QK3MX9P2HRAC4TE' }), null);
    let release = (): void => {};
    env.openRelay.mockImplementation(async (_relay: string, room: string) => {
      // The boot link's relay open hangs (slow relay: up to the 10 s open timeout).
      if (room === first.room) {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      throw new Error('offline');
    });
    let fire: () => void = () => {};
    const started = startApp({
      ...env,
      hashChanges: (listener: () => void) => {
        fire = listener;
        return () => {};
      },
    });
    await vi.waitFor(() =>
      expect(env.openRelay).toHaveBeenCalledWith(expect.any(String), first.room),
    );
    env.location.hash = '#c=ABCD-EFGH-JKMN-PQRS';
    fire(); // the Even App reused the page: only the fragment changed
    release();
    const app = await started;
    await vi.waitFor(() =>
      expect(env.openRelay).toHaveBeenCalledWith('wss://relay.example', second.room),
    );
    expect(JSON.parse(env.storage.getItem(CREDENTIALS_STORAGE_KEY) ?? '{}')).toMatchObject({
      room: second.room,
    });
    app.stop();
  });

  it('a boot that fails before connecting (the bridge threw) rejects and stops listening', async () => {
    const env = environment(APP, null);
    const unlisten = vi.fn();
    await expect(
      startApp({
        ...env,
        getBridge: async () => {
          throw new Error('bridge exploded');
        },
        hashChanges: () => unlisten,
      }),
    ).rejects.toThrow('bridge exploded');
    expect(unlisten).toHaveBeenCalledOnce();
    expect(env.openRelay).not.toHaveBeenCalled();
  });

  it('a hashchange whose pairing fails is reported, never thrown', async () => {
    const env = environment(APP, null);
    let fire: () => void = () => {};
    const app = await startApp({
      ...env,
      hashChanges: (listener: () => void) => {
        fire = listener;
        return () => {};
      },
    });
    vi.spyOn(app.session, 'pairLink').mockRejectedValueOnce(new Error('boom'));
    env.location.hash = '#c=7QK3-MX9P-2HRA-C4TE';
    fire();
    await settle();
    expect(app.session.info().pairingError).toBe('boom');
    app.stop();
  });
});
