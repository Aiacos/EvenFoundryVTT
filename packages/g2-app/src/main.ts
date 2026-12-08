/**
 * Single entry of the glasses app (ADR-0019): binds the browser environment to
 * {@link startApp}. All logic lives in `direct/app.ts` (testable); this file only reads
 * globals.
 *
 * Debug surfaces (P5) are wired here and fail closed — without `?debug=1` / `?demo=…`
 * none of them exists:
 * - `?demo=<scenario>|tour` boots `demo/demo-app.ts` instead of the relay session;
 * - both modes create the debug channel (console.warn/error + uncaught errors + session
 *   diagnostics), tap the bridge (display mirror, `EVF_READY` marker) and expose
 *   `window.__evf`.
 *
 * @see docs/architecture/0019-relay-pairing-player-projector.md
 */
import { type EvenAppBridge, waitForEvenAppBridge } from '@evenrealities/even_hub_sdk';
import { DEFAULT_RELAY_URL, isBrowserViewQuery } from '@evf/shared-protocol';
import { type BridgeTap, tapBridge } from './debug/bridge-tap.js';
import { captureConsole, captureGlobalErrors, emitMarker } from './debug/capture.js';
import { createDebugLog, type DebugLog, setActiveDebugLog } from './debug/debug-log.js';
import { type DevtoolsHost, installDevtools } from './debug/devtools.js';
import { parseDebugFlags } from './debug/flags.js';
import { startDemo } from './demo/demo-app.js';
import { type BrowserDisplay, showBootFailure, startApp } from './direct/app.js';
import type { DiagnosticEntry } from './direct/session.js';
import { startHud } from './hud/index.js';
import { phoneStrings } from './phone/i18n.js';
import type { AppStore } from './state/app-store.js';

/** How long to wait for the Even App bridge before assuming a plain browser preview. */
const BRIDGE_WAIT_MS = 1_500;

/**
 * `?view=1` (ADR-0021): this tab is the browser view of the HUD. Explicit, never guessed —
 * the SDK hands out a bridge object in any browser, so "no Even App" cannot be detected
 * reliably, and a phone that guessed wrong would leave the glasses dark.
 */
const browserViewMode = isBrowserViewQuery(window.location.search);

/** Resolves the SDK bridge, or `null` when not running inside the Even Realities App. */
function getBridge(): Promise<EvenAppBridge | null> {
  if (browserViewMode) return Promise.resolve(null);
  return Promise.race([
    waitForEvenAppBridge(),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), BRIDGE_WAIT_MS)),
  ]);
}

/** `localStorage` may throw on access in locked-down WebViews; degrade to in-memory. */
function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

const timers = {
  now: () => Date.now(),
  setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
};

const root = document.getElementById('evf-phone');
if (root === null) throw new Error('index.html is missing #evf-phone');

const flags = parseDebugFlags(window.location.search);

/** Mounts the browser view above the phone page and returns its display. */
async function mountView(): Promise<BrowserDisplay> {
  const { mountBrowserView } = await import('./browser/browser-view.js');
  const t = phoneStrings(navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en');
  const view = mountBrowserView(document.body, {
    title: t.viewTitle,
    keys: t.viewKeys,
    up: t.viewUp,
    down: t.viewDown,
    tap: t.viewTap,
    back: t.viewBack,
  });
  // The view implements exactly the calls the HUD makes (DisplayBridge).
  return { bridge: view.bridge as EvenAppBridge, unmount: view.unmount };
}

/** Real app (relay session); `log` is non-null in `?debug=1` mode only. */
async function bootApp(mount: HTMLElement, log: DebugLog | null): Promise<void> {
  let tap: BridgeTap | null = null;
  let store: AppStore | null = null;
  if (log !== null) {
    installDevtools(window as DevtoolsHost, {
      state: () => ({ app: store?.get() ?? null, display: tap?.mirror() ?? {} }),
      events: (limit) => (limit === undefined ? log.entries() : log.tail(limit)),
      injector: () => tap?.inject ?? null,
    });
  }
  const handle = await startApp({
    root: mount,
    location: window.location,
    history: window.history,
    storage: browserStorage(),
    deviceLanguage: () => navigator.language,
    appVersion: __EVF_APP_VERSION__,
    relayUrl: __EVF_RELAY_URL__ || DEFAULT_RELAY_URL,
    hashChanges: (listener) => {
      window.addEventListener('hashchange', listener);
      return () => window.removeEventListener('hashchange', listener);
    },
    getBridge: async () => {
      const bridge = await getBridge();
      if (bridge === null || log === null) return bridge;
      tap = tapBridge(bridge, { timers });
      const lease = tap.lease();
      void lease.placed.then((ok) => {
        if (ok) emitMarker(log, 'EVF_READY');
      });
      return lease.bridge;
    },
    startHud: (bridge, s, actions) => {
      store = s;
      return startHud(bridge, s, actions);
    },
    // Lazy: the phone inside the Even App never downloads the browser view.
    ...(browserViewMode ? { browserView: mountView } : {}),
  });
  store = handle.store;
  if (log === null) return;
  // Mirror session diagnostics (ring of 20, entries shared by reference) into the channel.
  const seen = new WeakSet<DiagnosticEntry>();
  const sync = (entries: readonly DiagnosticEntry[]): void => {
    for (const d of entries) {
      if (seen.has(d)) continue;
      seen.add(d);
      log.push(d.level, 'session', d.message);
    }
  };
  sync(handle.session.info().diagnostics);
  handle.session.subscribeInfo((info) => sync(info.diagnostics));
}

/** Last-resort boot failure: logged (debug channel via the console capture) and shown. */
function bootFailed(error: unknown): void {
  if (root !== null) showBootFailure(root, error, navigator.language);
}

if (flags.debug) {
  const log = createDebugLog();
  setActiveDebugLog(log);
  captureConsole(log);
  captureGlobalErrors(log, window);
  log.push('info', 'debug', `debug channel on (${flags.demo === null ? 'debug=1' : 'demo'})`);
  if (flags.demo === null) {
    bootApp(root, log).catch(bootFailed);
  } else {
    let tapRef: BridgeTap | null = null;
    let scenario = (): string | undefined => undefined;
    let store: AppStore | null = null;
    installDevtools(window as DevtoolsHost, {
      state: () => {
        const name = scenario();
        return {
          app: store?.get() ?? null,
          display: tapRef?.mirror() ?? {},
          ...(name === undefined ? {} : { scenario: name }),
        };
      },
      events: (limit) => (limit === undefined ? log.entries() : log.tail(limit)),
      injector: () => tapRef?.inject ?? null,
    });
    void startDemo({
      root,
      request: flags.demo,
      dwellMs: flags.dwellMs,
      log,
      deviceLanguage: () => navigator.language,
      // `?demo=…&view=1`: the demo scenes on the browser view (no glasses, no simulator).
      getBridge: browserViewMode ? async () => (await mountView()).bridge : getBridge,
      startHud,
      timers,
    }).then(
      (demo) => {
        tapRef = demo.tap;
        store = demo.store;
        scenario = demo.current;
      },
      (error: unknown) => console.error('[demo] boot failed', error),
    );
  }
} else {
  bootApp(root, null).catch(bootFailed);
}
