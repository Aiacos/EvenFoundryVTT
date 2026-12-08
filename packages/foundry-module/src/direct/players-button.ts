/**
 * «Occhiali G2» button under the Players list (ADR-0022): the pairing window is one visible
 * click away, and the button's dot says whether glasses paired in this browser are
 * connected. The context-menu entry and `Alt+G` (`players-menu.ts`) stay.
 *
 * Hook: `renderPlayers(application, element)` — the Players list is an ApplicationV2 on
 * Foundry 13+ (`<aside id="players">`, seen on 14.371 on 2026-12-08); other modules append
 * their own controls to the same element.
 *
 * @see https://foundryvtt.com/api/v13/classes/foundry.applications.ui.Players.html
 * @see https://foundryvtt.com/api/v13/functions/hookEvents.renderApplicationV2.html
 */

/** Hook fired when the Players list renders. */
export const PLAYERS_RENDER_HOOK = 'renderPlayers' as const;

/** Element id of the button. */
export const PAIR_BUTTON_ID = 'evf-players-pair' as const;

/** Glasses paired in this browser: none, paired but not connected, at least one connected. */
export type PairSummary = 'none' | 'offline' | 'online';

/** Sets the state of the button (dot colour, tooltip, accessible name). */
function paint(button: HTMLElement, state: PairSummary): void {
  const text = game.i18n.localize(`evf.players_button.${state}`);
  button.dataset.state = state;
  button.dataset.tooltip = text;
  button.setAttribute('aria-label', text);
}

/**
 * Puts the button at the end of the Players list element, once (a re-render keeps it).
 *
 * @param root - the Players list element (the hook's second argument)
 * @param open - opens the pairing window
 * @param summary - current state of the glasses paired in this browser
 */
export function mountPairButton(root: unknown, open: () => void, summary: () => PairSummary): void {
  if (!(root instanceof HTMLElement)) return;
  const doc = root.ownerDocument;
  let button = doc.getElementById(PAIR_BUTTON_ID);
  if (button === null) {
    button = doc.createElement('button');
    button.id = PAIR_BUTTON_ID;
    button.className = 'evf-pair-button';
    button.setAttribute('type', 'button');
    const icon = doc.createElement('i');
    icon.className = 'fas fa-glasses';
    icon.setAttribute('aria-hidden', 'true');
    const label = doc.createElement('span');
    label.textContent = game.i18n.localize('evf.players_button.label');
    const dot = doc.createElement('span');
    dot.className = 'evf-pair-button__dot';
    dot.setAttribute('aria-hidden', 'true');
    button.append(icon, label, dot);
    button.addEventListener('click', open);
  }
  if (button.parentElement !== root) root.append(button);
  paint(button, summary());
}

/**
 * Mounts the button whenever the Players list renders and repaints it when a device's
 * state changes. Call once during `init`.
 *
 * @param open - opens the pairing window
 * @param summary - current state of the glasses paired in this browser
 * @param subscribe - calls the listener when a device's state changes (the projector's)
 * @returns the Foundry hook id
 */
export function registerPairButton(
  open: () => void,
  summary: () => PairSummary,
  subscribe: (listener: () => void) => unknown,
): number {
  subscribe(() => {
    const button = document.getElementById(PAIR_BUTTON_ID);
    if (button !== null) paint(button, summary());
  });
  return Hooks.on(PLAYERS_RENDER_HOOK, (_app: unknown, element: unknown) => {
    mountPairButton(element, open, summary);
  });
}
