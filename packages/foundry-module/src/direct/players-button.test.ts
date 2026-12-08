import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type FoundryMock, installFoundry } from '../__tests__/direct-fixtures.js';
import {
  mountPairButton,
  PAIR_BUTTON_ID,
  type PairSummary,
  PLAYERS_RENDER_HOOK,
  registerPairButton,
} from './players-button.js';

let f: FoundryMock;
let list: HTMLElement;

beforeEach(() => {
  f = installFoundry();
  list = document.createElement('aside');
  list.id = 'players';
  document.body.append(list);
});
afterEach(() => {
  list.remove();
  vi.unstubAllGlobals();
});

const button = (): HTMLElement => document.getElementById(PAIR_BUTTON_ID) as HTMLElement;

describe('«Occhiali G2» button', () => {
  it('PB-01 is added to the Players list, labelled, and opens the window', () => {
    const open = vi.fn();
    mountPairButton(list, open, () => 'none');
    expect(button().parentElement).toBe(list);
    expect(button().getAttribute('type')).toBe('button');
    expect(button().textContent).toBe('evf.players_button.label');
    expect(button().getAttribute('aria-label')).toBe('evf.players_button.none');
    button().click();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('PB-02 a re-render keeps one button and shows the new state', () => {
    const open = vi.fn();
    let state: PairSummary = 'offline';
    mountPairButton(list, open, () => state);
    state = 'online';
    mountPairButton(list, open, () => state);
    expect(list.querySelectorAll(`#${PAIR_BUTTON_ID}`)).toHaveLength(1);
    expect(button().dataset.state).toBe('online');
    expect(button().dataset.tooltip).toBe('evf.players_button.online');
    button().click();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('PB-03 a list rebuilt by Foundry gets the button back', () => {
    mountPairButton(list, vi.fn(), () => 'none');
    const rebuilt = document.createElement('aside');
    document.body.append(rebuilt);
    mountPairButton(rebuilt, vi.fn(), () => 'none');
    expect(button().parentElement).toBe(rebuilt);
    rebuilt.remove();
  });

  it('PB-04 registerPairButton mounts on render and repaints on a device change', () => {
    let state: PairSummary = 'none';
    let changed = (): void => {};
    registerPairButton(
      vi.fn(),
      () => state,
      (listener) => {
        changed = listener;
      },
    );
    changed(); // no list yet: nothing to paint
    f.fire(PLAYERS_RENDER_HOOK, {}, list);
    expect(button().dataset.state).toBe('none');
    state = 'online';
    changed();
    expect(button().dataset.state).toBe('online');
  });

  it('PB-05 a non-element root (legacy jQuery wrapper) is ignored', () => {
    mountPairButton({ 0: list }, vi.fn(), () => 'none');
    expect(document.getElementById(PAIR_BUTTON_ID)).toBeNull();
  });
});
