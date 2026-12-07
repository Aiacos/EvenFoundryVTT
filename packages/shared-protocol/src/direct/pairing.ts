/**
 * Pairing secrets handed from a Foundry client (the projector) to the G2 app (ADR-0019,
 * Amendment 1).
 *
 * A pairing is a relay **room** plus an AES-256 device **key**, both derived with HKDF from
 * one 16-char Crockford-base32 **code** (80 bits, {@link deriveCodePairing}). Nothing about
 * Foundry — no user, no password, no URL — ever reaches the phone.
 *
 * - **QR path**: `<app-url>#c=<CODE>[&relay=<ws(s)://…>]` — the code only, so the QR stays
 *   small (≈ 63 characters, QR version 4) and scannable from a screen, and the link is short
 *   enough to type. The URL fragment never reaches any server. `relay` is present only for
 *   development / self-hosted relays.
 * - **Manual path**: the same code typed on the phone page.
 *
 * Single use: the projector rotates room and key to fresh random values on the first
 * `welcome`, and an unused code expires after {@link PAIRING_TTL_MS} (5 minutes).
 *
 * - **Tailnet path** (ADR-0020 Amendment 1): `<app-url>#relay=<ws(s)://hub>&user=<name>` —
 *   a relay reachable only inside the project tailnet plus the Foundry user name. Room and
 *   key derive from those two ({@link deriveTailnetPairing}): no code, no expiry, no
 *   rotation, the link works every time. The key is **not** a secret — the tailnet is the
 *   trust boundary — so both ends refuse this path on any other host
 *   ({@link isTailnetHost}).
 *
 * @see docs/architecture/0019-relay-pairing-player-projector.md §Decision Outcome 3 + Amendment 1
 * @see docs/architecture/0020-project-tailnet-replaces-relay.md Amendment 1
 */
import { z } from 'zod';
import { toBase64Url } from './base64url.js';
import { hkdfSha256 } from './crypto.js';

/**
 * Lifetime of an unused code / QR (ms): the projector forgets it after this, so the glasses
 * may give up on an unanswered code after the same time. Single source for both sides.
 */
export const PAIRING_TTL_MS = 5 * 60_000;

/** URL fragment key carrying the pairing code. */
export const PAIRING_CODE_KEY = 'c' as const;
/** URL fragment key carrying a non-default relay (development / self-hosting). */
export const PAIRING_RELAY_KEY = 'relay' as const;

/** Relay room id: base64url, 22 chars = 128 bits (the relay accepts 22–64). */
export const RoomIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22,64}$/);

/**
 * AES-256 device key: base64url of exactly 32 bytes (43 characters, optional `=` padding),
 * so a corrupted stored key reads as "no pairing" instead of failing later at import.
 */
export const DeviceKeySchema = z.string().regex(/^[A-Za-z0-9_-]{43}=?$/);

/** Relay override accepted in a pairing link: `ws://` or `wss://`, no query or fragment. */
export const RelayUrlSchema = z
  .string()
  .regex(/^wss?:\/\/[^\s#?&]+$/)
  .max(256);

/** URL fragment key carrying the Foundry user name of a tailnet link. */
export const PAIRING_USER_KEY = 'user' as const;
/**
 * Query key that opens the app as the browser view of the HUD (ADR-0021): `?view=1`. It is
 * a query key, not a fragment key, so it survives the removal of the pairing fragment and a
 * reload of the tab.
 */
export const PAIRING_VIEW_KEY = 'view' as const;

/** What a code link (QR) carries. */
export interface CodeLink {
  /** Normalised 16-char code (no dashes). */
  code: string;
  /** Relay override; absent = the relay the app was built for. */
  relay?: string;
}

/** What a tailnet link carries (ADR-0020 Amendment 1). */
export interface TailnetLink {
  /** Relay on the tailnet, `ws(s)://…` ({@link isTailnetHost}). */
  relay: string;
  /** Foundry user name, trimmed, 1–{@link TAILNET_USER_MAX} characters. */
  user: string;
  /**
   * The link of the browser view (ADR-0021): it meets the projector in a room of its own,
   * so a browser tab and the glasses of the same user are connected at the same time.
   */
  view?: boolean;
}

/** A pairing link: a single-use code, or a tailnet relay + user. */
export type PairingLink = CodeLink | TailnetLink;

/** Whether `link` is a tailnet link (no code, no expiry). */
export function isTailnetLink(link: PairingLink): link is TailnetLink {
  return 'user' in link;
}

const encoder = new TextEncoder();

/** Generates a fresh random 128-bit room id. */
export function generateRoomId(): string {
  return toBase64Url(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

/**
 * Builds the QR URL: the glasses-app page plus the code (and a non-default relay) in the
 * fragment.
 *
 * @param appUrl - Page URL of the glasses app (any existing fragment is dropped).
 * @throws Error when the code or the relay is invalid
 */
export function buildPairingUrl(appUrl: string, link: CodeLink): string {
  const code = normalizeManualCode(link.code);
  if (code === null) throw new Error('invalid pairing code');
  const relay =
    link.relay === undefined ? '' : `&${PAIRING_RELAY_KEY}=${RelayUrlSchema.parse(link.relay)}`;
  return `${appUrl.split('#')[0]}#${PAIRING_CODE_KEY}=${code}${relay}`;
}

/**
 * Extracts the pairing link from `location.hash` (`#c=…`, or `#relay=…&user=…` of a
 * tailnet link), if any. Keys are matched case-insensitively: a link typed on a phone
 * keyboard often arrives capitalised. A code wins over a `user` key.
 */
export function readPairingFragment(hash: string): PairingLink | null {
  const params = new Map<string, string>();
  new URLSearchParams(hash.replace(/^#/, '')).forEach((value, key) => {
    params.set(key.toLowerCase(), value);
  });
  const raw = params.get(PAIRING_CODE_KEY);
  const relay = params.get(PAIRING_RELAY_KEY);
  const user = params.get(PAIRING_USER_KEY);
  if (raw === undefined && user !== undefined) return tailnetLink(relay, user);
  const code = raw === undefined ? null : normalizeManualCode(raw);
  if (code === null) return null;
  if (relay === undefined) return { code };
  const parsed = RelayUrlSchema.safeParse(relay);
  return parsed.success ? { code, relay: parsed.data } : null;
}

/**
 * Extracts the pairing link from any scanned or pasted text: a full pairing URL (the
 * fragment is what matters, whatever the origin; without a fragment, its `?c=` query — the
 * fallback the app itself accepts for hosts that drop the fragment), a bare fragment, or
 * just the code.
 */
export function readPairingText(text: string): PairingLink | null {
  const trimmed = text.trim();
  const hashAt = trimmed.indexOf('#');
  if (hashAt >= 0) return readPairingFragment(trimmed.slice(hashAt));
  const queryAt = trimmed.indexOf('?');
  if (queryAt >= 0) return readPairingFragment(trimmed.slice(queryAt + 1));
  if (trimmed.includes('=')) return readPairingFragment(trimmed);
  const code = normalizeManualCode(trimmed);
  return code === null ? null : { code };
}

// ─── Manual code ─────────────────────────────────────────────────────────────

/** Crockford base32 alphabet (no I, L, O, U — unambiguous when typed). */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const MANUAL_CODE_LENGTH = 16;

/** Generates a random 16-char code (80 bits), grouped `XXXX-XXXX-XXXX-XXXX`. */
export function generateManualCode(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(MANUAL_CODE_LENGTH));
  let code = '';
  for (const b of bytes) code += CROCKFORD[b & 31];
  return formatManualCode(code);
}

/** Groups a normalised code in blocks of four for display. */
export function formatManualCode(code: string): string {
  return (code.match(/.{1,4}/g) ?? []).join('-');
}

/**
 * Normalises user input: uppercase, strips separators, maps ambiguous glyphs
 * (O→0, I/L→1). Returns `null` unless exactly 16 valid characters remain.
 */
export function normalizeManualCode(input: string): string | null {
  const cleaned = input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  if (cleaned.length !== MANUAL_CODE_LENGTH) return null;
  for (const ch of cleaned) if (!CROCKFORD.includes(ch)) return null;
  return cleaned;
}

/** Room + key derived from a manual code. */
export interface CodePairing {
  room: string;
  key: string;
}

const HKDF_SALT = encoder.encode('evf-pair-v2');

/**
 * Derives the relay room (128 bits) and the AES key (256 bits) of a manual code with
 * HKDF-SHA256 (distinct `info` labels, so knowing the room reveals nothing of the key).
 * Works without WebCrypto too (`crypto.ts` fallback): same room and key.
 *
 * @throws Error('invalid manual code') when the code does not normalise to 16 chars
 */
export async function deriveCodePairing(code: string): Promise<CodePairing> {
  const normalized = normalizeManualCode(code);
  if (normalized === null) throw new Error('invalid manual code');
  const ikm = encoder.encode(normalized);
  return {
    room: toBase64Url(await hkdfSha256(ikm, HKDF_SALT, encoder.encode('evf-room'), 16)),
    key: toBase64Url(await hkdfSha256(ikm, HKDF_SALT, encoder.encode('evf-key'), 32)),
  };
}

// ─── Tailnet link (ADR-0020 Amendment 1) ─────────────────────────────────────

/** Longest Foundry user name a tailnet link carries. */
export const TAILNET_USER_MAX = 64;

/**
 * Whether `relay` can only be reached from inside a tailnet (or from this machine): a
 * MagicDNS name (`*.ts.net`), an address of Tailscale's CGNAT range (100.64.0.0/10), or
 * loopback (development, tests). The tailnet path derives its key from public values, so it
 * is allowed on these hosts only.
 *
 * @see https://tailscale.com/kb/1015/100.x-addresses — "100.64.0.0/10" (read 2026-12-07)
 * @see https://tailscale.com/kb/1081/magicdns — machine name + tailnet DNS name, `….ts.net` (read 2026-12-07)
 */
export function isTailnetHost(relay: string): boolean {
  let host: string;
  try {
    host = new URL(relay).hostname.toLowerCase();
  } catch {
    // Not a URL at all: not a tailnet relay.
    return false;
  }
  if (host === 'localhost' || host.endsWith('.ts.net')) return true;
  const ip = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(host);
  if (ip === null) return false;
  const [first, second] = [Number(ip[1]), Number(ip[2])];
  return first === 127 || (first === 100 && second >= 64 && second <= 127);
}

/**
 * `relay` as `ws(s)://host[/prefix]`: the `http(s)://` spelling, surrounding spaces and a
 * trailing slash are accepted (what a person pastes), so the stored value passes
 * {@link RelayUrlSchema}.
 */
export function normalizeRelayUrl(relay: string): string {
  return relay
    .trim()
    .replace(/^http(s?):\/\//i, 'ws$1://')
    .replace(/\/+$/, '');
}

/** Whether a page URL's query asks for the browser view of the HUD (`?view=1`). */
export function isBrowserViewQuery(search: string): boolean {
  return new URLSearchParams(search).get(PAIRING_VIEW_KEY) === '1';
}

/**
 * `url` (a pairing link or the bare app page) opened as the browser view: `view=1` added
 * to its query, the fragment kept.
 */
export function browserViewUrl(url: string): string {
  const at = url.indexOf('#');
  const [page, fragment] = at < 0 ? [url, ''] : [url.slice(0, at), url.slice(at)];
  return `${page}${page.includes('?') ? '&' : '?'}${PAIRING_VIEW_KEY}=1${fragment}`;
}

/** A validated tailnet link, or null (no relay, relay off the tailnet, empty / long user). */
function tailnetLink(relay: string | undefined, user: string): TailnetLink | null {
  if (relay === undefined) return null;
  const parsed = RelayUrlSchema.safeParse(normalizeRelayUrl(relay));
  const name = user.trim();
  if (!parsed.success || !isTailnetHost(parsed.data)) return null;
  if (name === '' || name.length > TAILNET_USER_MAX) return null;
  return { relay: parsed.data, user: name };
}

/** {@link tailnetLink}, naming what is wrong. */
function requireTailnetLink(link: TailnetLink): TailnetLink {
  const valid = tailnetLink(link.relay, link.user);
  if (valid !== null) return link.view === true ? { ...valid, view: true } : valid;
  const relay = RelayUrlSchema.safeParse(normalizeRelayUrl(link.relay));
  throw new Error(
    relay.success && isTailnetHost(relay.data) ? 'invalid user' : 'not a tailnet relay',
  );
}

/**
 * Builds the tailnet link: the glasses-app page plus the hub and the Foundry user name in
 * the fragment (which never reaches a server).
 *
 * @param appUrl - Page URL of the glasses app (any existing fragment is dropped).
 * @throws Error('not a tailnet relay') when the relay is not on a tailnet ({@link isTailnetHost})
 * @throws Error('invalid user') when the user name is empty or longer than {@link TAILNET_USER_MAX}
 */
export function buildTailnetUrl(appUrl: string, link: TailnetLink): string {
  const { relay, user, view } = requireTailnetLink(link);
  const url = `${appUrl.split('#')[0]}#${PAIRING_RELAY_KEY}=${relay}&${PAIRING_USER_KEY}=${encodeURIComponent(user)}`;
  return view === true ? browserViewUrl(url) : url;
}

const TAILNET_SALT = encoder.encode('evf-tailnet-v1');

/**
 * Derives the relay room and the AES key of a tailnet link from the hub's host and the user
 * name (case and surrounding spaces ignored), so the projector tab of that user and their
 * phone meet without exchanging anything. Deterministic and **not secret**: whoever can
 * reach the hub and knows a user name derives the same pair — the tailnet is the boundary.
 *
 * @throws Error('not a tailnet relay') / Error('invalid user') as {@link buildTailnetUrl}
 */
export async function deriveTailnetPairing(link: TailnetLink): Promise<CodePairing> {
  const { relay, user, view } = requireTailnetLink(link);
  // The browser view has a room and a key of its own (one socket per role in a room).
  const identity = `${new URL(relay).host.toLowerCase()}\n${user.normalize('NFKC').toLowerCase()}${view === true ? '\nview' : ''}`;
  const ikm = encoder.encode(identity);
  return {
    room: toBase64Url(await hkdfSha256(ikm, TAILNET_SALT, encoder.encode('evf-room'), 16)),
    key: toBase64Url(await hkdfSha256(ikm, TAILNET_SALT, encoder.encode('evf-key'), 32)),
  };
}
