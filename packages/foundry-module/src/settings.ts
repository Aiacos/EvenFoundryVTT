/**
 * @evf/foundry-module — settings registration (ADR-0019).
 *
 * - hidden client-scope pairing store (`direct/pairing-store.ts`);
 * - «Collega occhiali G2» settings menu (every user — players pair their own glasses),
 *   plus the Players-list entry and the `Alt+G` keybinding (`direct/players-menu.ts`);
 * - the «Occhiali G2» button under the Players list (`direct/players-button.ts`);
 * - the client-scope connection preset (ADR-0022: Standard · Tailscale · Sviluppo locale ·
 *   Personalizzato) and the two URLs only «Personalizzato» / «Tailscale» read: the
 *   glasses-app page the QR opens and the relay origin;
 * - the first-run step: presets for URLs set before v0.6, and a one-time hint.
 *
 * Also reads `detectedLocale` from `game.i18n.lang` (I18N-01, locale detection at
 * module boot).
 *
 * @see docs/architecture/0019-relay-pairing-player-projector.md
 * @see docs/architecture/0022-simple-setup.md
 */

import { DEFAULT_APP_URL, DEFAULT_RELAY_URL } from '@evf/shared-protocol';
import {
  CONNECTION_PRESETS,
  type ConnectionEnv,
  type ConnectionPreset,
  legacyPreset,
  resolveEndpoints,
  standardEndpoints,
  tailnetSuggested,
  toPreset,
} from './direct/connection.js';
import { createPairG2App } from './direct/PairG2App.js';
import type { PairingEndpoints } from './direct/pairing-flow.js';
import { listPairings, registerPairingSettings } from './direct/pairing-store.js';
import { type PairSummary, registerPairButton } from './direct/players-button.js';
import { registerPairShortcuts } from './direct/players-menu.js';
import type { Projector } from './direct/projector.js';
import { SETTINGS_RENDER_HOOK, syncConnectionFields } from './direct/settings-form.js';
import { MODULE_ID } from './module-id.js';

/** Setting key: connection preset (`direct/connection.ts`). */
export const CONNECTION_SETTING = 'connection' as const;
/** Setting key (hidden): the first-run step ran in this browser. */
export const SETUP_DONE_SETTING = 'setupDone' as const;

/** Setting key: page of the glasses app the pairing QR opens. */
export const APP_URL_SETTING = 'appUrl' as const;
/** Setting key: relay origin (`wss://…`). */
export const RELAY_URL_SETTING = 'relayUrl' as const;

/**
 * Locale detected from `game.i18n.lang` at module init time.
 * Normalised to primary subtag only (e.g. "it-IT" → "it").
 */
export let detectedLocale = 'en';

/** Reads a string setting, falling back to `fallback` when empty or unset. */
function stringSetting(key: string, fallback: string): string {
  const value = game.settings.get(MODULE_ID, key);
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}

/** Production defaults of the two URL settings. */
const DEFAULT_ENDPOINTS: PairingEndpoints = {
  appUrl: DEFAULT_APP_URL,
  relayUrl: DEFAULT_RELAY_URL,
};

/** The two URL settings as stored (empty = default). */
function storedUrls(): PairingEndpoints {
  return {
    appUrl: stringSetting(APP_URL_SETTING, DEFAULT_APP_URL),
    relayUrl: stringSetting(RELAY_URL_SETTING, DEFAULT_RELAY_URL),
  };
}

/** Host of this Foundry tab and manifest of the installed module. */
function connectionEnv(): ConnectionEnv {
  return {
    hostname: globalThis.location?.hostname ?? '',
    manifest: game.modules.get(MODULE_ID)?.manifest,
  };
}

/** The chosen connection preset. */
function connectionPreset(): ConnectionPreset {
  return toPreset(game.settings.get(MODULE_ID, CONNECTION_SETTING));
}

/** Setting key of each pairing endpoint. */
const ENDPOINT_SETTINGS: Record<keyof PairingEndpoints, string> = {
  appUrl: APP_URL_SETTING,
  relayUrl: RELAY_URL_SETTING,
};

/**
 * Current app page + relay: the connection preset resolved against the two URL settings.
 * The relay is in its `ws(s)://` spelling: a pasted `https://…/` would pass the health
 * check and then be refused by the pairing store.
 */
export function pairingEndpoints(): PairingEndpoints {
  return resolveEndpoints(connectionPreset(), storedUrls(), connectionEnv());
}

/** App page + relay of «Standard»: what the pairing window compares the current ones to. */
export function defaultEndpoints(): PairingEndpoints {
  return standardEndpoints(connectionEnv());
}

/**
 * Puts one pairing endpoint back to its default (the pairing window's «Ripristina
 * predefinito»): the URL setting is reset and the preset follows what is left — «Standard»
 * once both URLs are the defaults. The next QR uses it at once. Glasses already paired keep
 * the relay of their QR, and the projector keeps serving each pairing on the relay it was
 * made on (`Pairing.relay`), so a relay change never splits a working pairing — it applies
 * only to pairings made from now on (and, after a reload, to records older than v0.4.2).
 *
 * @param which - `appUrl` (page the QR opens) or `relayUrl`
 */
export async function resetPairingEndpoint(which: keyof PairingEndpoints): Promise<void> {
  await game.settings.set(MODULE_ID, ENDPOINT_SETTINGS[which], DEFAULT_ENDPOINTS[which]);
  await game.settings.set(MODULE_ID, CONNECTION_SETTING, legacyPreset(storedUrls()));
}

/** Whether the pairing window offers «Usa Tailscale» (Foundry opened on a `*.ts.net` name). */
export function tailnetOffered(): boolean {
  return tailnetSuggested(connectionPreset(), connectionEnv().hostname);
}

/** «Usa Tailscale»: switches this browser to the `tailnet` preset. */
export async function useTailnet(): Promise<void> {
  await game.settings.set(MODULE_ID, CONNECTION_SETTING, 'tailnet' satisfies ConnectionPreset);
}

/** Glasses paired in this browser, for the «Occhiali G2» button. */
export function pairSummary(projector: Pick<Projector, 'status'>): PairSummary {
  const pairings = listPairings();
  if (pairings.length === 0) return 'none';
  return pairings.some((p) => projector.status(p.deviceId) === 'online') ? 'online' : 'offline';
}

/**
 * First `ready` of this browser with v0.6+: URLs set before presets existed get their
 * preset («Personalizzato» or «Tailscale»), and a browser with no glasses paired is told
 * once where the pairing window is. Call before the projector starts.
 */
export async function firstRun(): Promise<void> {
  if (game.settings.get(MODULE_ID, SETUP_DONE_SETTING) === true) return;
  const legacy = legacyPreset(storedUrls());
  if (legacy !== 'standard') await game.settings.set(MODULE_ID, CONNECTION_SETTING, legacy);
  if (listPairings().length === 0) ui.notifications?.info(game.i18n.localize('evf.welcome'));
  await game.settings.set(MODULE_ID, SETUP_DONE_SETTING, true);
}

/**
 * Registers settings, the pairing menu and its shortcuts. Must be called inside
 * `Hooks.once("init")`.
 *
 * @param projector - projector instance shared with the pairing window
 */
export function registerSettings(projector: Projector): void {
  // I18N-01: detect locale at module boot, normalise to primary tag. Guarded because
  // `game.i18n` may be undefined at `init` on some Foundry v13 builds (HUMAN-UAT).
  const lang = game.i18n?.lang ?? 'en';
  detectedLocale = lang.split('-')[0] || 'en';

  registerPairingSettings();
  game.settings.register(MODULE_ID, SETUP_DONE_SETTING, {
    scope: 'client',
    config: false,
    type: Boolean,
    default: false,
  });
  game.settings.register(MODULE_ID, CONNECTION_SETTING, {
    name: 'evf.settings.connection',
    hint: 'evf.settings.connection_hint',
    scope: 'client',
    config: true,
    type: String,
    choices: Object.fromEntries(
      CONNECTION_PRESETS.map((preset) => [preset, `evf.settings.connection_${preset}`]),
    ),
    default: 'standard' satisfies ConnectionPreset,
    requiresReload: true,
  });
  game.settings.register(MODULE_ID, APP_URL_SETTING, {
    name: 'evf.settings.app_url',
    hint: 'evf.settings.app_url_hint',
    scope: 'client',
    config: true,
    type: String,
    default: DEFAULT_APP_URL,
  });
  game.settings.register(MODULE_ID, RELAY_URL_SETTING, {
    name: 'evf.settings.relay_url',
    hint: 'evf.settings.relay_url_hint',
    scope: 'client',
    config: true,
    type: String,
    default: DEFAULT_RELAY_URL,
    requiresReload: true,
  });

  Hooks.on(SETTINGS_RENDER_HOOK, (_app: unknown, element: unknown) => {
    syncConnectionFields(element, {
      connection: `${MODULE_ID}.${CONNECTION_SETTING}`,
      urls: {
        appUrl: `${MODULE_ID}.${APP_URL_SETTING}`,
        relayUrl: `${MODULE_ID}.${RELAY_URL_SETTING}`,
      },
    });
  });

  const PairG2App = createPairG2App(projector, pairingEndpoints, resetPairingEndpoint, {
    defaults: defaultEndpoints,
    tailnet: { offered: tailnetOffered, use: useTailnet },
    link: () => connectionPreset() === 'tailnet',
  });
  game.settings.registerMenu(MODULE_ID, 'pairG2', {
    name: 'evf.settings.pair_button',
    label: 'evf.settings.pair_button',
    hint: 'evf.settings.pair_hint',
    icon: 'fas fa-glasses',
    type: PairG2App,
    restricted: false,
  });
  const open = (actorId: string | null): void => {
    PairG2App.openFor(actorId).catch((err: unknown) => {
      console.error('[EVF] could not open the pairing window', err);
    });
  };
  registerPairShortcuts(open);
  registerPairButton(
    () => open(null),
    () => pairSummary(projector),
    (listener) => projector.subscribe(listener),
  );
}
