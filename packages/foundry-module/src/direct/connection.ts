/**
 * Connection preset (ADR-0022): one choice in the module settings in place of two URLs.
 *
 * - `standard` — the hosted app page and the project relay (nothing to configure);
 * - `tailnet`  — a relay inside the user's tailnet: the pairing window shows a permanent
 *   link instead of the QR (ADR-0020 Amendment 1). The relay is the stored one when it is a
 *   tailnet address, otherwise the hub on the machine Foundry is opened on;
 * - `dev`      — the app from a checkout (`pnpm start`, Vite on this PC), project relay;
 * - `custom`   — the two stored URLs, as before v0.6.
 *
 * Pure: the browser environment (host of the Foundry tab, manifest of the installed
 * module) is passed in.
 *
 * @see docs/architecture/0022-simple-setup.md
 */
import {
  DEFAULT_APP_URL,
  DEFAULT_RELAY_URL,
  isTailnetHost,
  normalizeRelayUrl,
} from '@evf/shared-protocol';
import type { PairingEndpoints } from './pairing-flow.js';

/** The presets, in the order the settings menu lists them. */
export const CONNECTION_PRESETS = ['standard', 'tailnet', 'dev', 'custom'] as const;
/** One connection preset. */
export type ConnectionPreset = (typeof CONNECTION_PRESETS)[number];

/** App page of a checkout: `pnpm start` serves Vite on this port. */
export const DEV_APP_URL = 'http://localhost:5173/';

/** HTTPS port the hub is published on (`pnpm start` → Tailscale hub: `tailscale serve`). */
export const HUB_PORT = 8787;

/** Release tag of the preview channel (`.github/workflows/preview.yml`). */
const PREVIEW_TAG = 'preview';

/** App page of the preview channel: GitHub Pages `/preview/app/` (`pages.yml`). */
export const PREVIEW_APP_URL = DEFAULT_APP_URL.replace(/app\/$/, `${PREVIEW_TAG}/app/`);

/** What the resolution needs from the browser. */
export interface ConnectionEnv {
  /** Host name of the Foundry tab (`location.hostname`). */
  hostname: string;
  /** `manifest` of the installed module (`game.modules.get(id).manifest`). */
  manifest: string | undefined;
}

/** Narrows a stored setting value to a preset (`standard` for anything else). */
export function toPreset(value: unknown): ConnectionPreset {
  return CONNECTION_PRESETS.find((preset) => preset === value) ?? 'standard';
}

/** Whether the installed module comes from the preview channel. */
export function isPreviewBuild(manifest: string | undefined): boolean {
  return manifest?.includes(`/releases/download/${PREVIEW_TAG}/`) ?? false;
}

/**
 * App page + relay of the `standard` preset: production, or the preview app page when the
 * module was installed from the preview manifest (a preview module needs its own app build).
 */
export function standardEndpoints(env: ConnectionEnv): PairingEndpoints {
  return {
    appUrl: isPreviewBuild(env.manifest) ? PREVIEW_APP_URL : DEFAULT_APP_URL,
    relayUrl: DEFAULT_RELAY_URL,
  };
}

/**
 * App page + relay for `preset`.
 *
 * @param preset - the chosen preset
 * @param stored - the two URL settings (used by `custom`; the relay also by `tailnet`)
 * @param env - host of the Foundry tab and manifest of the installed module
 */
export function resolveEndpoints(
  preset: ConnectionPreset,
  stored: PairingEndpoints,
  env: ConnectionEnv,
): PairingEndpoints {
  const standard = standardEndpoints(env);
  switch (preset) {
    case 'standard':
      return standard;
    case 'dev':
      return { appUrl: DEV_APP_URL, relayUrl: standard.relayUrl };
    case 'tailnet': {
      const relay = normalizeRelayUrl(stored.relayUrl);
      // No tailnet relay stored: the hub on the machine Foundry is opened on
      // (`pnpm start` publishes it there). Off a tailnet the pairing window refuses it.
      return {
        appUrl: standard.appUrl,
        relayUrl: isTailnetHost(relay) ? relay : `wss://${env.hostname}:${HUB_PORT}`,
      };
    }
    case 'custom':
      return { appUrl: stored.appUrl, relayUrl: normalizeRelayUrl(stored.relayUrl) };
  }
}

/** Whether `relay` is on this machine (`localhost`, `127.x.x.x`). */
function isLoopback(relay: string): boolean {
  return /^[a-z]+:\/\/(localhost|127(\.\d{1,3}){3})(:\d+)?(\/|$)/i.test(relay);
}

/**
 * Preset of a browser that set the two URLs before presets existed: `tailnet` for a
 * tailnet relay, `custom` for any other non-default value (a development relay on loopback
 * included: it pairs with the QR, as it did before), `standard` otherwise.
 */
export function legacyPreset(stored: PairingEndpoints): ConnectionPreset {
  const trim = (url: string): string => url.replace(/\/+$/, '');
  const relay = normalizeRelayUrl(stored.relayUrl);
  if (trim(relay) !== trim(DEFAULT_RELAY_URL)) {
    return isTailnetHost(relay) && !isLoopback(relay) ? 'tailnet' : 'custom';
  }
  return trim(stored.appUrl) === trim(DEFAULT_APP_URL) ? 'standard' : 'custom';
}

/**
 * Whether to offer the `tailnet` preset: Foundry is opened on a MagicDNS name (`*.ts.net`)
 * and the user never chose anything.
 */
export function tailnetSuggested(preset: ConnectionPreset, hostname: string): boolean {
  return preset === 'standard' && hostname.toLowerCase().endsWith('.ts.net');
}

/** Which of the two URL fields a preset reads (the settings form shows only these). */
export function fieldsOf(preset: ConnectionPreset): ReadonlyArray<keyof PairingEndpoints> {
  if (preset === 'custom') return ['appUrl', 'relayUrl'];
  return preset === 'tailnet' ? ['relayUrl'] : [];
}
