/**
 * Tailnet links (ADR-0020 Amendment 1): a relay on the project tailnet + a Foundry user
 * name instead of a QR / code.
 */
import { describe, expect, it } from 'vitest';
import {
  browserViewUrl,
  buildPairingUrl,
  buildTailnetUrl,
  deriveCodePairing,
  deriveTailnetPairing,
  isBrowserViewQuery,
  isTailnetHost,
  isTailnetLink,
  RoomIdSchema,
  readPairingFragment,
  readPairingText,
} from './pairing.js';

const APP = 'https://aiacos.github.io/EvenFoundryVTT/app/';
const HUB = 'wss://evf-hub.tail1234.ts.net';

describe('isTailnetHost', () => {
  it('TN-01 accepts MagicDNS names, the CGNAT range and loopback', () => {
    expect(isTailnetHost(HUB)).toBe(true);
    expect(isTailnetHost('wss://EVF-HUB.Tail1234.TS.NET:8443/x')).toBe(true);
    expect(isTailnetHost('ws://100.64.0.1:8787')).toBe(true);
    expect(isTailnetHost('ws://100.127.255.254:8787')).toBe(true);
    expect(isTailnetHost('ws://127.0.0.1:8787')).toBe(true);
    expect(isTailnetHost('ws://localhost:8787')).toBe(true);
  });

  it('TN-02 refuses public hosts, look-alikes and other private ranges', () => {
    expect(isTailnetHost('wss://evf-relay.evf-relay.workers.dev')).toBe(false);
    expect(isTailnetHost('wss://evf-hub.ts.net.example.com')).toBe(false);
    expect(isTailnetHost('wss://ts.net')).toBe(false);
    expect(isTailnetHost('wss://notts.net')).toBe(false);
    expect(isTailnetHost('ws://100.63.255.255:8787')).toBe(false);
    expect(isTailnetHost('ws://100.128.0.1:8787')).toBe(false);
    expect(isTailnetHost('ws://192.168.1.10:8787')).toBe(false);
    expect(isTailnetHost('not a url')).toBe(false);
  });
});

describe('tailnet link', () => {
  it('TN-03 round-trips through the URL fragment, user percent-encoded', () => {
    const url = buildTailnetUrl(APP, { relay: HUB, user: 'Lorenzo Rossi' });
    expect(url).toBe(`${APP}#relay=${HUB}&user=Lorenzo%20Rossi`);
    expect(readPairingText(url)).toEqual({ relay: HUB, user: 'Lorenzo Rossi' });
    expect(readPairingFragment('#USER=Luca&RELAY=ws://100.64.0.1:8787')).toEqual({
      relay: 'ws://100.64.0.1:8787',
      user: 'Luca',
    });
  });

  it('TN-04 accepts the https:// spelling of the hub and drops a trailing slash', () => {
    expect(readPairingFragment('#relay=https://evf-hub.tail1234.ts.net/&user=Luca')).toEqual({
      relay: HUB,
      user: 'Luca',
    });
    expect(buildTailnetUrl(APP, { relay: 'https://evf-hub.tail1234.ts.net/', user: 'Luca' })).toBe(
      `${APP}#relay=${HUB}&user=Luca`,
    );
  });

  it('TN-05 is refused off the tailnet, without a relay or with a bad user', () => {
    expect(
      readPairingFragment('#relay=wss://evf-relay.evf-relay.workers.dev&user=Luca'),
    ).toBeNull();
    expect(readPairingFragment('#user=Luca')).toBeNull();
    expect(readPairingFragment(`#relay=${HUB}&user=`)).toBeNull();
    expect(readPairingFragment(`#relay=${HUB}&user=%20%20`)).toBeNull();
    expect(readPairingFragment(`#relay=${HUB}&user=${'x'.repeat(65)}`)).toBeNull();
    expect(() => buildTailnetUrl(APP, { relay: 'wss://example.com', user: 'Luca' })).toThrow(
      'not a tailnet relay',
    );
    expect(() => buildTailnetUrl(APP, { relay: HUB, user: ' ' })).toThrow('invalid user');
  });

  it('TN-06 a code link stays a code link (the code wins over a stray user key)', () => {
    const url = buildPairingUrl(APP, { code: 'ABCD-EFGH-JKMN-PQRS' });
    const link = readPairingText(`${url}&user=Luca`);
    expect(link).toEqual({ code: 'ABCDEFGHJKMNPQRS' });
    expect(link !== null && isTailnetLink(link)).toBe(false);
    expect(isTailnetLink({ relay: HUB, user: 'Luca' })).toBe(true);
  });
});

describe('deriveTailnetPairing', () => {
  it('TN-07 both ends derive the same room and key, whatever the spelling', async () => {
    const a = await deriveTailnetPairing({ relay: HUB, user: 'Lorenzo' });
    const b = await deriveTailnetPairing({
      relay: 'https://EVF-HUB.tail1234.ts.net/',
      user: '  lorenzo ',
    });
    expect(a).toEqual(b);
    expect(RoomIdSchema.safeParse(a.room).success).toBe(true);
    expect(a.key).toHaveLength(43);
  });

  it('TN-08 another user or another hub is another room and key', async () => {
    const base = await deriveTailnetPairing({ relay: HUB, user: 'Lorenzo' });
    const otherUser = await deriveTailnetPairing({ relay: HUB, user: 'Luca' });
    const otherHub = await deriveTailnetPairing({
      relay: 'wss://other.tail1234.ts.net',
      user: 'Lorenzo',
    });
    expect(otherUser.room).not.toBe(base.room);
    expect(otherUser.key).not.toBe(base.key);
    expect(otherHub.room).not.toBe(base.room);
    expect(otherHub.key).not.toBe(base.key);
  });

  it('TN-09 never collides with a code of the same text, and refuses a public relay', async () => {
    const code = 'ABCDEFGHJKMNPQRS';
    const fromCode = await deriveCodePairing(code);
    const fromUser = await deriveTailnetPairing({ relay: HUB, user: code });
    expect(fromUser.room).not.toBe(fromCode.room);
    await expect(
      deriveTailnetPairing({ relay: 'wss://example.com', user: 'Luca' }),
    ).rejects.toThrow('not a tailnet relay');
  });

  it('TN-10 browser view (ADR-0021): `?view=1` before the fragment, and a room of its own', async () => {
    expect(browserViewUrl('https://a.example/app/#c=ABCD')).toBe(
      'https://a.example/app/?view=1#c=ABCD',
    );
    expect(browserViewUrl('https://a.example/app/?debug=1')).toBe(
      'https://a.example/app/?debug=1&view=1',
    );
    expect(isBrowserViewQuery('?debug=1&view=1')).toBe(true);
    for (const query of ['', '?view=0', '?preview=1'])
      expect(isBrowserViewQuery(query)).toBe(false);
    const hub = 'wss://evf-hub.tail1234.ts.net';
    const glasses = await deriveTailnetPairing({ relay: hub, user: 'Luca' });
    const view = await deriveTailnetPairing({ relay: hub, user: 'Luca', view: true });
    expect(view.room).not.toBe(glasses.room);
    expect(view.key).not.toBe(glasses.key);
    expect(
      buildTailnetUrl('https://a.example/app/', { relay: hub, user: 'Luca', view: true }),
    ).toBe(`https://a.example/app/?view=1#relay=${hub}&user=Luca`);
  });
});
