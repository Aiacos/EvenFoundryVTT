import {
  DEFAULT_RELAY_URL,
  deriveCodePairing,
  deriveTailnetPairing,
  normalizeManualCode,
  PAIRING_TTL_MS,
  readPairingText,
} from '@evf/shared-protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFoundry, makeActor, makeUser } from '../__tests__/direct-fixtures.js';
import { ownedCharacters, userOwnsActor } from './ownership.js';
import {
  checkRelay,
  expirePairing,
  startPairing,
  startTailnetPairing,
  tailnetDeviceId,
} from './pairing-flow.js';
import { getPairing, listPairings, updatePairing } from './pairing-store.js';

const APP = 'https://aiacos.github.io/EvenFoundryVTT/app/';

function setup(localIsGM = false) {
  const luca = makeUser('p1', 'Luca');
  const f = installFoundry({
    users: [luca, makeUser('gm2', 'Marta', { isGM: true, role: 4 })],
    localIsGM,
    actors: [
      makeActor('thorin', 'Thorin', { ownership: { p1: 3 } }),
      makeActor('borin', 'Borin', { ownership: { default: 3 } }),
      makeActor('goblin', 'Goblin', { ownership: {} }),
      makeActor('npc', 'Npc', { type: 'npc', ownership: { p1: 3 } }),
      // Everyone owns it except Luca, explicitly lowered to LIMITED.
      makeActor('lent', 'Lent', { ownership: { default: 3, p1: 1 } }),
    ],
  });
  if (!localIsGM) f.game.user = luca;
  return f;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ownership', () => {
  beforeEach(() => setup());

  it('OW-01 player owns by user id or default; never an unknown actor', () => {
    expect(userOwnsActor('thorin', 'p1')).toBe(true);
    expect(userOwnsActor('borin', 'p1')).toBe(true);
    expect(userOwnsActor('goblin', 'p1')).toBe(false);
    expect(userOwnsActor('missing', 'p1')).toBe(false);
  });

  it('OW-04 an explicit lower per-user level beats an OWNER default', () => {
    expect(userOwnsActor('lent', 'p1')).toBe(false);
    expect(ownedCharacters('p1').map((a) => a.id)).not.toContain('lent');
  });

  it('OW-05 an unknown user owns nothing', () => {
    expect(userOwnsActor('borin', 'ghost')).toBe(false);
  });

  it('OW-02 a GM owns every actor', () => {
    expect(userOwnsActor('goblin', 'gm2')).toBe(true);
  });

  it('OW-03 ownedCharacters lists owned characters only, by name', () => {
    expect(ownedCharacters('p1')).toEqual([
      { id: 'borin', name: 'Borin' },
      { id: 'thorin', name: 'Thorin' },
    ]);
  });
});

describe('startPairing (no GM, no Foundry user)', () => {
  beforeEach(() => setup());

  it('PF-01 stores a pending pairing whose room/key derive from the shown code', async () => {
    const session = await startPairing(
      'thorin',
      { appUrl: APP, relayUrl: DEFAULT_RELAY_URL },
      1_000,
    );
    expect(session.expiresAt).toBe(1_000 + PAIRING_TTL_MS);
    expect(session.code).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
    expect(session.qrSvg).toContain('<svg');
    const stored = getPairing(session.deviceId);
    expect(stored).toMatchObject({
      actorId: 'thorin',
      label: 'Thorin',
      expiresAt: session.expiresAt,
    });
    const derived = await deriveCodePairing(session.code);
    expect(stored?.room).toBe(derived.room);
    expect(stored?.key).toBe(derived.key);
    expect(normalizeManualCode(session.code)).not.toBeNull();
    expect(session.url).toBe(`${APP}#c=${normalizeManualCode(session.code)}`);
    expect(session.url.length).toBeLessThanOrEqual(64);
    expect(readPairingText(session.url)).toEqual({ code: normalizeManualCode(session.code) });
    // Quiet zone of 4 modules around a small (version 4, 33 modules) QR: 41 × 41 viewBox.
    expect(session.qrSvg).toContain('viewBox="0 0 41 41"');
  });

  it('PF-02 embeds a non-default relay (dev / self-host) in the QR', async () => {
    const session = await startPairing('thorin', { appUrl: APP, relayUrl: 'ws://10.0.0.2:8787' });
    expect(readPairingText(session.url)?.relay).toBe('ws://10.0.0.2:8787');
    // Regression: the pairing remembers its relay (the glasses keep the QR's relay), so a
    // later «Ripristina predefinito» of the relay setting does not split the two ends.
    expect(getPairing(session.deviceId)?.relay).toBe('ws://10.0.0.2:8787');
  });

  it('PF-03 refuses actors the user does not own, and unknown actors', async () => {
    const endpoints = { appUrl: APP, relayUrl: DEFAULT_RELAY_URL };
    await expect(startPairing('goblin', endpoints)).rejects.toThrow('does not own');
    await expect(startPairing('missing', endpoints)).rejects.toThrow('not found');
  });

  it('PF-04 expirePairing forgets only a still-pending pairing', async () => {
    const session = await startPairing('thorin', { appUrl: APP, relayUrl: DEFAULT_RELAY_URL });
    expect(await expirePairing(session.deviceId)).toBe(true);
    expect(getPairing(session.deviceId)).toBeNull();
    expect(await expirePairing(session.deviceId)).toBe(false);
  });
});

describe('startTailnetPairing (ADR-0020 Amendment 1)', () => {
  const HUB = 'wss://evf-hub.tail1234.ts.net';
  beforeEach(() => setup());

  it('PF-06 stores a confirmed pairing derived from hub + user, and returns the link', async () => {
    const session = await startTailnetPairing('thorin', { appUrl: APP, relayUrl: HUB }, 5_000);
    const derived = await deriveTailnetPairing({ relay: HUB, user: 'Luca' });
    expect(session).toMatchObject({
      deviceId: tailnetDeviceId(derived.room),
      actorId: 'thorin',
      actorName: 'Thorin',
      user: 'Luca',
      url: `${APP}#relay=${HUB}&user=Luca`,
      changed: true,
    });
    expect(session.qrSvg).toContain('<svg');
    expect(readPairingText(session.url)).toEqual({ relay: HUB, user: 'Luca' });
    // ADR-0021: the browser view has its own link, room and confirmed pairing.
    const view = await deriveTailnetPairing({ relay: HUB, user: 'Luca', view: true });
    expect(view.room).not.toBe(derived.room);
    expect(session.viewUrl).toBe(`${APP}?view=1#relay=${HUB}&user=Luca`);
    expect(getPairing(session.viewDeviceId)).toMatchObject({
      ...view,
      actorId: 'thorin',
      label: 'Thorin · browser',
      expiresAt: null,
    });
    // Confirmed from the start: the projector neither rotates nor expires it.
    expect(getPairing(session.deviceId)).toEqual({
      deviceId: session.deviceId,
      ...derived,
      relay: HUB,
      actorId: 'thorin',
      label: 'Thorin',
      createdAt: 5_000,
      lastSeenAt: null,
      expiresAt: null,
    });
  });

  it('PF-07 the same character again changes nothing; another character replaces the pairing', async () => {
    const first = await startTailnetPairing('thorin', { appUrl: APP, relayUrl: HUB }, 5_000);
    await updatePairing(first.deviceId, { lastSeenAt: 6_000 });
    const again = await startTailnetPairing('thorin', { appUrl: APP, relayUrl: HUB }, 7_000);
    expect(again.changed).toBe(false);
    expect(getPairing(first.deviceId)).toMatchObject({ createdAt: 5_000, lastSeenAt: 6_000 });
    const other = await startTailnetPairing('borin', { appUrl: APP, relayUrl: HUB }, 8_000);
    expect(other).toMatchObject({ deviceId: first.deviceId, changed: true, url: first.url });
    expect(listPairings()).toHaveLength(2);
    expect(getPairing(first.deviceId)).toMatchObject({
      actorId: 'borin',
      label: 'Borin',
      createdAt: 5_000,
      lastSeenAt: 6_000,
    });
  });

  it('PF-08 refuses a relay outside the tailnet, actors not owned and a nameless user', async () => {
    await expect(
      startTailnetPairing('thorin', { appUrl: APP, relayUrl: DEFAULT_RELAY_URL }),
    ).rejects.toThrow('not a tailnet relay');
    await expect(startTailnetPairing('goblin', { appUrl: APP, relayUrl: HUB })).rejects.toThrow(
      'does not own',
    );
    (game.user as { name: string }).name = '  ';
    await expect(startTailnetPairing('thorin', { appUrl: APP, relayUrl: HUB })).rejects.toThrow(
      'invalid user',
    );
    expect(listPairings()).toEqual([]);
  });
});

describe('checkRelay (gate G1)', () => {
  it('PF-05 true on a 200 /health, false on errors and non-2xx', async () => {
    const fetchMock = vi.fn(async () => new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await checkRelay('wss://relay.example')).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('https://relay.example/health', expect.anything());
    fetchMock.mockResolvedValueOnce(new Response('no', { status: 503 }));
    expect(await checkRelay('wss://relay.example')).toBe(false);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    fetchMock.mockRejectedValueOnce(new TypeError('blocked by CSP'));
    expect(await checkRelay('wss://relay.example')).toBe(false);
  });
});
