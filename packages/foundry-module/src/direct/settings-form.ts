/**
 * Module settings form (ADR-0022): the two URL fields are shown only for the connection
 * presets that read them, and follow the menu while the form is open.
 *
 * Hook: `renderSettingsConfig(application, element)` — `SettingsConfig` is an
 * ApplicationV2 on Foundry 13+, so `element` is an `HTMLElement`; each setting is a
 * `.form-group` whose control is named `<module>.<key>`.
 *
 * @see https://foundryvtt.com/api/v13/classes/foundry.applications.settings.SettingsConfig.html
 * @see https://foundryvtt.com/api/v13/functions/hookEvents.renderApplicationV2.html
 */
import { fieldsOf, toPreset } from './connection.js';
import type { PairingEndpoints } from './pairing-flow.js';

/** Hook fired when the settings window renders. */
export const SETTINGS_RENDER_HOOK = 'renderSettingsConfig' as const;

/** Control names (`<module>.<key>`) of the preset menu and of the two URL fields. */
export interface ConnectionFieldNames {
  connection: string;
  urls: Record<keyof PairingEndpoints, string>;
}

/**
 * Shows the URL fields the chosen preset reads and hides the others, now and on every
 * change of the menu. Does nothing when the form has no preset menu (another module's
 * settings window, or a Foundry that renders the form differently).
 *
 * @param root - the settings window element (the hook's second argument)
 * @param names - control names of the three settings
 */
export function syncConnectionFields(root: unknown, names: ConnectionFieldNames): void {
  if (!(root instanceof HTMLElement)) return;
  const menu = root.querySelector<HTMLSelectElement>(`select[name="${names.connection}"]`);
  if (menu === null) return;
  const apply = (): void => {
    const shown = fieldsOf(toPreset(menu.value));
    for (const key of ['appUrl', 'relayUrl'] as const) {
      const row = root.querySelector(`[name="${names.urls[key]}"]`)?.closest('.form-group');
      if (row instanceof HTMLElement) row.hidden = !shown.includes(key);
    }
  };
  menu.addEventListener('change', apply);
  apply();
}
