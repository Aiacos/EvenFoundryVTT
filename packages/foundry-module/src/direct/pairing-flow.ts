/**
 * Pairing flow behind the «Collega occhiali G2» window (ADR-0019 §Decision Outcome 3).
 *
 * One pairing session = one 16-char code (Crockford base32, 80 bits). The relay room and
 * the device key are both derived from it (`deriveCodePairing`), and the QR carries just
 * that code (`<app>#c=<CODE>`, ≈ 63 chars — small, scannable from a screen, short enough to
 * type), so QR and code are two views of one single-use secret. The pairing is
 * stored in THIS browser with `expiresAt`; the projector rotates room and key on the
 * first `hello` (QR spent). An unused session expires after {@link PAIRING_TTL_MS} and is
 * forgotten.
 *
 * No GM, no Foundry user, no password: any user who owns the actor can pair.
 *
 * When the relay setting points into a tailnet, the window shows a **tailnet link** instead
 * ({@link startTailnetPairing}, ADR-0020 Amendment 1): hub + this user's name, no code, no
 * expiry — the same link works every time.
 *
 * @see packages/shared-protocol/src/direct/pairing.ts
 * @see docs/architecture/0019-relay-pairing-player-projector.md
 */
import {
  browserViewUrl,
  buildPairingUrl,
  buildTailnetUrl,
  DEFAULT_RELAY_URL,
  deriveCodePairing,
  deriveTailnetPairing,
  generateManualCode,
  generateRoomId,
  PAIRING_TTL_MS,
  relayHealthUrl,
  type TailnetLink,
} from '@evf/shared-protocol';
import QRCode from 'qrcode';
import { userOwnsActor } from './ownership.js';
import { getPairing, removePairing, savePairing } from './pairing-store.js';

/** A freshly generated pairing, ready to be displayed. */
export interface PairingSession {
  deviceId: string;
  actorId: string;
  actorName: string;
  /** Code grouped `XXXX-XXXX-XXXX-XXXX`. */
  code: string;
  /** QR target URL (the code in the fragment). */
  url: string;
  /** The same link opened as the browser view of the HUD (ADR-0021); it spends the code too. */
  viewUrl: string;
  /** QR as an SVG string. */
  qrSvg: string;
  /** Epoch ms after which the session is expired. */
  expiresAt: number;
}

/** Where the QR points and which relay the devices meet on. */
export interface PairingEndpoints {
  appUrl: string;
  relayUrl: string;
}

/**
 * Starts a pairing of `actorId` for THIS browser's user: stores it (pending, with the relay
 * it is made on — the projector keeps serving it there even if the relay setting changes
 * later, since the glasses keep the relay of their QR) and returns the QR + code. The
 * caller opens the projector channel for `deviceId`.
 *
 * @throws when the actor does not exist or the current user does not own it
 */
export async function startPairing(
  actorId: string,
  endpoints: PairingEndpoints,
  now: number = Date.now(),
): Promise<PairingSession> {
  const actor = ownedActor(actorId);
  const code = generateManualCode();
  const { room, key } = await deriveCodePairing(code);
  const deviceId = generateRoomId();
  const expiresAt = now + PAIRING_TTL_MS;
  const label = actor.name.slice(0, 64);
  await savePairing({
    deviceId,
    room,
    key,
    relay: endpoints.relayUrl,
    actorId,
    label,
    createdAt: now,
    lastSeenAt: null,
    expiresAt,
  });
  const url = buildPairingUrl(endpoints.appUrl, {
    code,
    // Only non-default relays travel in the QR (development, self-hosting).
    ...(endpoints.relayUrl === DEFAULT_RELAY_URL ? {} : { relay: endpoints.relayUrl }),
  });
  return {
    deviceId,
    actorId,
    actorName: actor.name,
    code,
    url,
    viewUrl: browserViewUrl(url),
    qrSvg: await qr(url),
    expiresAt,
  };
}

/** The actor `actorId`, which THIS browser's user must own. */
function ownedActor(actorId: string): { name: string } {
  const actor = game.actors.get(actorId);
  if (actor === undefined) throw new Error(`actor ${actorId} not found`);
  if (!userOwnsActor(actorId, game.user.id)) {
    throw new Error(`${game.user.id} does not own actor ${actorId}`);
  }
  return actor;
}

/** `url` as an SVG QR. */
function qr(url: string): Promise<string> {
  // Quiet zone of 4 modules: the QR standard's minimum, and what phone scanners expect.
  return QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 4 });
}

/** A tailnet link, ready to be displayed. */
export interface TailnetSession {
  deviceId: string;
  actorId: string;
  actorName: string;
  /** Foundry user the link connects as (this browser's user). */
  user: string;
  /** The link: glasses-app page + hub + user. */
  url: string;
  /** The link as an SVG QR. */
  qrSvg: string;
  /** The stored pairing changed (first link, or another character): its channel must restart. */
  changed: boolean;
  /** Pairing of the browser view (ADR-0021): a second room, served beside the glasses'. */
  viewDeviceId: string;
  /** Link that opens the HUD in a browser tab, connected at the same time as the glasses. */
  viewUrl: string;
}

/** Device id of the tailnet pairing that meets in `room` (one per hub and user). */
export function tailnetDeviceId(room: string): string {
  return `tailnet-${room}`;
}

/**
 * Serves `actorId` on the tailnet link of THIS browser's user (ADR-0020 Amendment 1): room
 * and key derive from the hub's host and the user name, the pairing is stored already
 * confirmed (`expiresAt: null` — the projector neither rotates nor expires it), and the
 * returned link works every time it is opened. One pairing per hub and user: choosing
 * another character replaces it.
 *
 * The key is not a secret: whoever reaches the hub and knows the user name gets in. That is
 * why the relay must be on a tailnet — {@link deriveTailnetPairing} refuses any other host.
 *
 * @throws when the actor does not exist, the current user does not own it, the relay is
 *   not a tailnet host or the user has no usable name
 */
export async function startTailnetPairing(
  actorId: string,
  endpoints: PairingEndpoints,
  now: number = Date.now(),
): Promise<TailnetSession> {
  const actor = ownedActor(actorId);
  const user = (game.user.name ?? '').trim();
  const link = { relay: endpoints.relayUrl, user };
  const viewLink = { ...link, view: true };
  /** Stores the confirmed pairing of `of` unless it is already there; true when it changed. */
  const serve = async (of: TailnetLink, label: string): Promise<[string, boolean]> => {
    const { room, key } = await deriveTailnetPairing(of);
    const deviceId = tailnetDeviceId(room);
    const stored = getPairing(deviceId);
    const changed = stored === null || stored.actorId !== actorId || stored.key !== key;
    if (changed) {
      await savePairing({
        deviceId,
        room,
        key,
        relay: endpoints.relayUrl,
        actorId,
        label: label.slice(0, 64),
        createdAt: stored?.createdAt ?? now,
        lastSeenAt: stored?.lastSeenAt ?? null,
        expiresAt: null,
      });
    }
    return [deviceId, changed];
  };
  const [deviceId, glassesChanged] = await serve(link, actor.name);
  const [viewDeviceId, viewChanged] = await serve(viewLink, `${actor.name.slice(0, 54)} · browser`);
  const url = buildTailnetUrl(endpoints.appUrl, link);
  return {
    deviceId,
    actorId,
    actorName: actor.name,
    user,
    url,
    qrSvg: await qr(url),
    changed: glassesChanged || viewChanged,
    viewDeviceId,
    viewUrl: buildTailnetUrl(endpoints.appUrl, viewLink),
  };
}

/**
 * Forgets a session whose QR/code was never used.
 *
 * @returns true when the pending pairing was removed
 */
export async function expirePairing(deviceId: string): Promise<boolean> {
  const pairing = getPairing(deviceId);
  if (pairing === null || pairing.expiresAt === null) return false;
  await removePairing(deviceId);
  return true;
}

/**
 * Whether the relay answers `GET /health` from this tab (gate G1: a CSP or a network
 * block would show up here before the player scans anything).
 */
export async function checkRelay(relayUrl: string, timeoutMs = 5_000): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(relayHealthUrl(relayUrl), { signal: controller.signal });
    return res.ok;
  } catch (err) {
    console.warn(`[EVF] relay ${relayUrl} unreachable: ${String(err)}`);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
