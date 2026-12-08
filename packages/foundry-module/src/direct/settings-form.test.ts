import { describe, expect, it } from 'vitest';
import { syncConnectionFields } from './settings-form.js';

const names = {
  connection: 'evenfoundryvtt.connection',
  urls: { appUrl: 'evenfoundryvtt.appUrl', relayUrl: 'evenfoundryvtt.relayUrl' },
};

/** The module's part of the settings form, as Foundry renders it. */
function form(preset: string): HTMLElement {
  const root = document.createElement('section');
  root.innerHTML = `
    <div class="form-group"><select name="evenfoundryvtt.connection">
      <option value="standard"></option><option value="tailnet"></option>
      <option value="dev"></option><option value="custom"></option>
    </select></div>
    <div class="form-group" id="app"><input name="evenfoundryvtt.appUrl"></div>
    <div class="form-group" id="relay"><input name="evenfoundryvtt.relayUrl"></div>`;
  (root.querySelector('select') as HTMLSelectElement).value = preset;
  return root;
}
const hidden = (root: HTMLElement, id: string): boolean =>
  (root.querySelector(`#${id}`) as HTMLElement).hidden;

describe('settings form', () => {
  it('SF-01 standard and dev hide both URL fields', () => {
    for (const preset of ['standard', 'dev']) {
      const root = form(preset);
      syncConnectionFields(root, names);
      expect([hidden(root, 'app'), hidden(root, 'relay')]).toEqual([true, true]);
    }
  });

  it('SF-02 tailnet shows the relay, custom shows both', () => {
    const tailnet = form('tailnet');
    syncConnectionFields(tailnet, names);
    expect([hidden(tailnet, 'app'), hidden(tailnet, 'relay')]).toEqual([true, false]);
    const custom = form('custom');
    syncConnectionFields(custom, names);
    expect([hidden(custom, 'app'), hidden(custom, 'relay')]).toEqual([false, false]);
  });

  it('SF-03 the fields follow the menu while the form is open', () => {
    const root = form('standard');
    syncConnectionFields(root, names);
    const menu = root.querySelector('select') as HTMLSelectElement;
    menu.value = 'custom';
    menu.dispatchEvent(new Event('change'));
    expect([hidden(root, 'app'), hidden(root, 'relay')]).toEqual([false, false]);
    menu.value = 'standard';
    menu.dispatchEvent(new Event('change'));
    expect([hidden(root, 'app'), hidden(root, 'relay')]).toEqual([true, true]);
  });

  it('SF-04 a form without the menu, or a non-element, is left alone', () => {
    const root = document.createElement('section');
    root.innerHTML = '<div class="form-group" id="app"><input name="evenfoundryvtt.appUrl"></div>';
    syncConnectionFields(root, names);
    expect(hidden(root, 'app')).toBe(false);
    expect(() => syncConnectionFields({ 0: root }, names)).not.toThrow();
  });
});
