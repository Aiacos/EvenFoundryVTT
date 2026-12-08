/**
 * Entry-point tests: `init` registers settings + «Collega occhiali G2» (menu, Players
 * list, keybinding); `ready` starts the projector on every client (ADR-0019).
 */
import {
  DEFAULT_APP_URL,
  DEFAULT_RELAY_URL,
  generateDeviceKey,
  generateRoomId,
} from '@evf/shared-protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type FoundryMock, installFoundry, makeUser } from './__tests__/direct-fixtures.js';

let f: FoundryMock;

beforeEach(() => {
  vi.resetModules();
  f = installFoundry();
  // No real sockets in tests: the projector's relay links never connect.
  vi.stubGlobal(
    'WebSocket',
    class {
      readyState = 0;
      onopen = null;
      onmessage = null;
      onclose = null;
      onerror = null;
      send(): void {}
      close(): void {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

async function load() {
  return import('./module.js');
}

describe('module entry', () => {
  it('MOD-01 exports MODULE_ID and registers init + ready once', async () => {
    const mod = await load();
    expect(mod.MODULE_ID).toBe('evenfoundryvtt');
    expect(f.hooks.once).toHaveBeenCalledWith('init', expect.any(Function));
    expect(f.hooks.once).toHaveBeenCalledWith('ready', expect.any(Function));
  });

  it('MOD-02 init registers the client settings and an unrestricted pairing menu', async () => {
    await load();
    f.fire('init');
    const settings = f.game.settings as {
      register: ReturnType<typeof vi.fn>;
      registerMenu: ReturnType<typeof vi.fn>;
    };
    expect(
      settings.register.mock.calls.map((c) => [c[1], (c[2] as { scope: string }).scope]),
    ).toEqual([
      ['g2Pairings', 'client'],
      ['setupDone', 'client'],
      ['connection', 'client'],
      ['appUrl', 'client'],
      ['relayUrl', 'client'],
    ]);
    const connection = settings.register.mock.calls.find((c) => c[1] === 'connection')?.[2] as {
      choices: Record<string, string>;
      default: string;
    };
    expect(Object.keys(connection.choices)).toEqual(['standard', 'tailnet', 'dev', 'custom']);
    expect(connection.default).toBe('standard');
    expect(settings.registerMenu).toHaveBeenCalledWith(
      'evenfoundryvtt',
      'pairG2',
      expect.objectContaining({ name: 'evf.settings.pair_button', restricted: false }),
    );
    expect(f.keybindings.has('evenfoundryvtt.pairGlasses')).toBe(true);
  });

  it('MOD-02b pairing endpoints default to production and honour overrides', async () => {
    await load();
    f.fire('init');
    const { pairingEndpoints } = await import('./settings.js');
    expect(pairingEndpoints()).toEqual({ appUrl: DEFAULT_APP_URL, relayUrl: DEFAULT_RELAY_URL });
    f.settings.set('evenfoundryvtt.relayUrl', ' ws://10.0.0.2:8787 ');
    f.settings.set('evenfoundryvtt.appUrl', '');
    // «Standard» ignores the two URLs; «Personalizzato» reads them.
    expect(pairingEndpoints()).toEqual({ appUrl: DEFAULT_APP_URL, relayUrl: DEFAULT_RELAY_URL });
    f.settings.set('evenfoundryvtt.connection', 'custom');
    expect(pairingEndpoints()).toEqual({
      appUrl: DEFAULT_APP_URL,
      relayUrl: 'ws://10.0.0.2:8787',
    });
    f.settings.set('evenfoundryvtt.connection', 'dev');
    expect(pairingEndpoints()).toEqual({
      appUrl: 'http://localhost:5173/',
      relayUrl: DEFAULT_RELAY_URL,
    });
  });

  it('MOD-02e a module installed from the preview manifest pairs with the preview app page', async () => {
    await load();
    f.fire('init');
    const { defaultEndpoints, pairingEndpoints } = await import('./settings.js');
    (f.game.modules as { get: unknown }).get = () => ({
      active: true,
      manifest: 'https://github.com/Aiacos/EvenFoundryVTT/releases/download/preview/module.json',
    });
    const preview = 'https://aiacos.github.io/EvenFoundryVTT/preview/app/';
    expect(pairingEndpoints().appUrl).toBe(preview);
    expect(defaultEndpoints()).toEqual({ appUrl: preview, relayUrl: DEFAULT_RELAY_URL });
  });

  it('MOD-02f first run: old URLs get their preset, a browser without glasses gets one hint', async () => {
    await load();
    f.fire('init');
    const { firstRun, pairingEndpoints } = await import('./settings.js');
    f.settings.set('evenfoundryvtt.relayUrl', 'wss://relay.my.example');
    await firstRun();
    expect(f.settings.get('evenfoundryvtt.connection')).toBe('custom');
    expect(pairingEndpoints().relayUrl).toBe('wss://relay.my.example');
    expect(f.notifications.info).toHaveBeenCalledTimes(1);
    expect(f.notifications.info).toHaveBeenCalledWith('evf.welcome');
    // Second load of the same browser: nothing again, and a later choice is kept.
    f.settings.set('evenfoundryvtt.connection', 'standard');
    await firstRun();
    expect(f.settings.get('evenfoundryvtt.connection')).toBe('standard');
    expect(f.notifications.info).toHaveBeenCalledTimes(1);
  });

  it('MOD-02g first run with defaults keeps «Standard»; glasses already paired get no hint', async () => {
    await load();
    f.fire('init');
    const store = await import('./direct/pairing-store.js');
    await store.savePairing({
      deviceId: 'dev1',
      room: generateRoomId(),
      key: generateDeviceKey(),
      actorId: 'thorin',
      label: 'Thorin',
      createdAt: 0,
      lastSeenAt: null,
      expiresAt: null,
    });
    const { firstRun, pairSummary } = await import('./settings.js');
    await firstRun();
    expect(f.settings.get('evenfoundryvtt.connection')).toBeUndefined();
    expect(f.notifications.info).not.toHaveBeenCalled();
    expect(pairSummary({ status: () => 'waiting' })).toBe('offline');
    expect(pairSummary({ status: () => 'online' })).toBe('online');
    await store.removePairing('dev1');
    expect(pairSummary({ status: () => 'online' })).toBe('none');
  });

  it('MOD-02h «Usa Tailscale» is offered on a *.ts.net Foundry and switches the preset', async () => {
    await load();
    f.fire('init');
    const { pairingEndpoints, tailnetOffered, useTailnet } = await import('./settings.js');
    expect(tailnetOffered()).toBe(false);
    vi.stubGlobal('location', { hostname: 'nas.tail1234.ts.net' });
    expect(tailnetOffered()).toBe(true);
    await useTailnet();
    expect(tailnetOffered()).toBe(false);
    expect(pairingEndpoints()).toEqual({
      appUrl: DEFAULT_APP_URL,
      relayUrl: 'wss://nas.tail1234.ts.net:8787',
    });
  });

  it('MOD-02i the settings form and the Players list are wired at init', async () => {
    await load();
    f.fire('init');
    const form = document.createElement('section');
    form.innerHTML = `
      <div class="form-group"><select name="evenfoundryvtt.connection"><option value="standard"></option></select></div>
      <div class="form-group"><input name="evenfoundryvtt.appUrl"></div>`;
    f.fire('renderSettingsConfig', {}, form);
    expect((form.querySelectorAll('.form-group')[1] as HTMLElement).hidden).toBe(true);
    const list = document.createElement('aside');
    document.body.append(list);
    f.fire('renderPlayers', {}, list);
    const button = list.querySelector('button') as HTMLButtonElement;
    expect(button.dataset.state).toBe('none');
    button.remove();
    list.remove();
  });

  it('MOD-02d «Ripristina predefinito» writes the production default of one endpoint', async () => {
    await load();
    f.fire('init');
    const { pairingEndpoints, resetPairingEndpoint } = await import('./settings.js');
    f.settings.set('evenfoundryvtt.connection', 'custom');
    f.settings.set('evenfoundryvtt.appUrl', 'http://192.168.1.67:5173/');
    f.settings.set('evenfoundryvtt.relayUrl', 'ws://192.168.1.67:8787');
    await resetPairingEndpoint('appUrl');
    expect(pairingEndpoints()).toEqual({
      appUrl: DEFAULT_APP_URL,
      relayUrl: 'ws://192.168.1.67:8787',
    });
    await resetPairingEndpoint('relayUrl');
    expect(pairingEndpoints()).toEqual({ appUrl: DEFAULT_APP_URL, relayUrl: DEFAULT_RELAY_URL });
    // Both URLs are the defaults again: the preset is «Standard».
    expect(f.settings.get('evenfoundryvtt.connection')).toBe('standard');
    // «Sviluppo locale» stores no URL: its notice's reset goes back to «Standard» too.
    f.settings.set('evenfoundryvtt.connection', 'dev');
    await resetPairingEndpoint('appUrl');
    expect(pairingEndpoints()).toEqual({ appUrl: DEFAULT_APP_URL, relayUrl: DEFAULT_RELAY_URL });
  });

  it('MOD-02c the Players list entry and the keybinding open the window; failures are logged', async () => {
    await load();
    f.fire('init');
    f.users.push(makeUser('p1', 'Luca'));
    const items: Array<{ callback: (li: HTMLElement) => void }> = [];
    f.fire('getUserContextOptions', {}, items);
    const li = document.createElement('li');
    li.dataset.userId = 'p1';
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    Object.defineProperty(foundry.applications, 'instances', {
      get() {
        throw new Error('boom');
      },
    });
    items[0]?.callback(li);
    f.keybindings.get('evenfoundryvtt.pairGlasses')?.onDown?.();
    await vi.waitFor(() =>
      expect(error).toHaveBeenCalledWith(
        '[EVF] could not open the pairing window',
        expect.any(Error),
      ),
    );
    error.mockRestore();
  });

  it('MOD-03 detectedLocale normalises the Foundry language tag', async () => {
    (f.game.i18n as { lang: string }).lang = 'it-IT';
    await load();
    f.fire('init');
    const { detectedLocale } = await import('./settings.js');
    expect(detectedLocale).toBe('it');
  });

  it('MOD-04 detectedLocale falls back to en without game.i18n', async () => {
    (f.game as { i18n?: unknown }).i18n = undefined;
    await load();
    f.fire('init');
    const { detectedLocale } = await import('./settings.js');
    expect(detectedLocale).toBe('en');
  });

  it('MOD-05 ready starts the projector and wires every delta source', async () => {
    await load();
    f.fire('init');
    f.fire('ready');
    await vi.waitFor(() => {
      const hooks = f.hooks.on.mock.calls.map((c) => c[0]);
      for (const h of [
        'updateToken',
        'createChatMessage',
        'updateActor',
        'updateCombat',
        'dnd5e.preUseActivity',
      ]) {
        expect(hooks).toContain(h);
      }
    });
  });

  it('MOD-06 combat trackers follow the paired actors on turn change', async () => {
    const mod = await load();
    f.fire('init');
    const store = await import('./direct/pairing-store.js');
    await store.savePairing({
      deviceId: 'dev1',
      room: generateRoomId(),
      key: generateDeviceKey(),
      actorId: 'thorin',
      label: 'Thorin',
      createdAt: 0,
      lastSeenAt: null,
      expiresAt: null,
    });
    const push = vi.spyOn(mod.projector, 'pushDelta');
    f.fire('ready');
    await vi.waitFor(() =>
      expect(f.hooks.on.mock.calls.map((c) => c[0])).toContain('updateCombat'),
    );
    f.fire('updateCombat', {}, { turn: 1 }, {}, 'gm1');
    const topics = push.mock.calls.map((c) => [c[0], (c[1] as { actorId?: string }).actorId]);
    expect(topics).toContainEqual(['r1.action.economy', 'thorin']);
    expect(topics).toContainEqual(['r1.movement.budget', 'thorin']);
    mod.projector.stop();
  });

  it('MOD-07 a failing projector start is logged, never thrown into Foundry', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    (f.game.settings as { get: ReturnType<typeof vi.fn> }).get.mockImplementation(() => {
      throw new Error('storage');
    });
    await load();
    f.fire('ready');
    await vi.waitFor(() =>
      expect(error).toHaveBeenCalledWith('[EVF] projector failed to start', expect.any(Error)),
    );
    error.mockRestore();
  });
});
