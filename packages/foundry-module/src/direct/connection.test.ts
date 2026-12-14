import { DEFAULT_APP_URL, DEFAULT_RELAY_URL } from '@evf/shared-protocol';
import { describe, expect, it } from 'vitest';
import {
  DEV_APP_URL,
  fieldsOf,
  isPreviewBuild,
  legacyPreset,
  PREVIEW_APP_URL,
  resolveEndpoints,
  toPreset,
} from './connection.js';

const RELEASE = 'https://github.com/Aiacos/EvenFoundryVTT/releases/latest/download/module.json';
const PREVIEW = 'https://github.com/Aiacos/EvenFoundryVTT/releases/download/preview/module.json';
const env = { hostname: 'foundry.example', manifest: RELEASE };
const defaults = { appUrl: DEFAULT_APP_URL, relayUrl: DEFAULT_RELAY_URL };
const custom = { appUrl: 'https://my.example/app/', relayUrl: 'https://relay.my.example/' };

describe('connection preset', () => {
  it('CN-01 standard ignores the stored URLs', () => {
    expect(resolveEndpoints('standard', custom, env)).toEqual(defaults);
  });

  it('CN-02 custom uses the stored URLs, the relay in its ws spelling', () => {
    expect(resolveEndpoints('custom', custom, env)).toEqual({
      appUrl: 'https://my.example/app/',
      relayUrl: 'wss://relay.my.example',
    });
  });

  it('CN-03 dev opens the app of the checkout on the project relay', () => {
    expect(resolveEndpoints('dev', custom, env)).toEqual({
      appUrl: DEV_APP_URL,
      relayUrl: DEFAULT_RELAY_URL,
    });
  });

  it('CN-04 tailnet keeps a stored tailnet relay', () => {
    const stored = { ...defaults, relayUrl: 'wss://hub.tail1234.ts.net' };
    expect(resolveEndpoints('tailnet', stored, env).relayUrl).toBe('wss://hub.tail1234.ts.net');
  });

  it('CN-05 tailnet without a stored tailnet relay uses the machine Foundry is opened on', () => {
    const onTailnet = { hostname: 'nas.tail1234.ts.net', manifest: RELEASE };
    expect(resolveEndpoints('tailnet', defaults, onTailnet)).toEqual({
      appUrl: DEFAULT_APP_URL,
      relayUrl: 'wss://nas.tail1234.ts.net:8787',
    });
  });

  it('CN-06 a module installed from the preview manifest opens the preview app page', () => {
    expect(PREVIEW_APP_URL).toBe('https://aiacos.github.io/EvenFoundryVTT/preview/app/');
    expect(isPreviewBuild(PREVIEW)).toBe(true);
    expect(isPreviewBuild(RELEASE)).toBe(false);
    expect(isPreviewBuild(undefined)).toBe(false);
    const preview = { hostname: 'foundry.example', manifest: PREVIEW };
    expect(resolveEndpoints('standard', custom, preview).appUrl).toBe(PREVIEW_APP_URL);
    expect(resolveEndpoints('tailnet', defaults, preview).appUrl).toBe(PREVIEW_APP_URL);
    expect(resolveEndpoints('dev', defaults, preview).appUrl).toBe(DEV_APP_URL);
  });

  it('CN-07 URLs set before presets existed map to a preset', () => {
    expect(legacyPreset(defaults)).toBe('standard');
    expect(legacyPreset({ ...defaults, appUrl: `${DEFAULT_APP_URL}//` })).toBe('standard');
    expect(legacyPreset({ ...defaults, appUrl: 'http://192.168.1.5:5173/' })).toBe('custom');
    expect(legacyPreset({ ...defaults, relayUrl: 'ws://192.168.1.5:8787' })).toBe('custom');
    expect(legacyPreset({ ...defaults, relayUrl: 'https://hub.tail1234.ts.net/' })).toBe('tailnet');
    expect(legacyPreset({ ...defaults, relayUrl: 'ws://100.64.0.7:8787' })).toBe('tailnet');
    // A development relay on this machine keeps pairing with the QR.
    expect(legacyPreset({ ...defaults, relayUrl: 'ws://127.0.0.1:8799' })).toBe('custom');
    expect(legacyPreset({ ...defaults, relayUrl: 'http://localhost:8787/' })).toBe('custom');
  });

  it('CN-08 toPreset narrows a stored value; fieldsOf lists the URL fields a preset reads', () => {
    expect(toPreset('dev')).toBe('dev');
    expect(toPreset('nonsense')).toBe('standard');
    expect(toPreset(undefined)).toBe('standard');
    expect(fieldsOf('standard')).toEqual([]);
    expect(fieldsOf('dev')).toEqual([]);
    expect(fieldsOf('tailnet')).toEqual(['relayUrl']);
    expect(fieldsOf('custom')).toEqual(['appUrl', 'relayUrl']);
  });
});
