/**
 * Browser view of the glasses HUD (ADR-0021): in a plain browser there is no Even App
 * bridge, so the page draws what the glasses would show — the same page containers, tile
 * images and firmware texts the HUD sends — and the keyboard stands in for the R1 ring.
 * A browser tab paired this way is one more device of the projector, next to the real
 * glasses (each pairing has its own relay room).
 *
 * Only the part of the SDK bridge the HUD calls is implemented; nothing here runs inside
 * the Even App.
 *
 * @see docs/architecture/0021-browser-view-of-the-hud.md
 * @see https://hub.evenrealities.com/docs/build/display — container model (576 × 288)
 */
import {
  type CreateStartUpPageContainer,
  type EvenAppBridge,
  type EvenHubEvent,
  type ImageRawDataUpdate,
  ImageRawDataUpdateResult,
  type RebuildPageContainer,
  StartUpPageCreateResult,
  type TextContainerUpgrade,
} from '@evenrealities/even_hub_sdk';
import { gestureEvent, type TapGesture } from '../debug/bridge-tap.js';
import { SCREEN_H, SCREEN_W } from '../hud/layout.js';

/** The bridge calls the HUD makes (`hud/index.ts`): the whole surface of the view. */
export type DisplayBridge = Pick<
  EvenAppBridge,
  | 'createStartUpPageContainer'
  | 'rebuildPageContainer'
  | 'textContainerUpgrade'
  | 'updateImageRawData'
  | 'shutDownPageContainer'
  | 'onEvenHubEvent'
>;

/** Labels of the view (phone i18n: `viewTitle`, `viewKeys`, `viewUp`…). */
export interface BrowserViewStrings {
  title: string;
  keys: string;
  up: string;
  down: string;
  tap: string;
  back: string;
}

/** Object-URL factory of the page (`URL` in the browser; a fake in tests). */
export interface ObjectUrls {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
}

/** Handle returned by {@link mountBrowserView}. */
export interface BrowserView {
  bridge: DisplayBridge;
  /** Removes the view from the page and releases its pictures. */
  unmount(): void;
}

/** Key → gesture: arrows move, Enter / Space press, Escape / Backspace go back. */
const KEYS: Readonly<Record<string, TapGesture>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  Enter: 'tap',
  ' ': 'tap',
  Escape: 'double',
  Backspace: 'double',
};

type Page = CreateStartUpPageContainer | RebuildPageContainer;

/** A length on the 576 × 288 screen as a percentage of the view (it scales with the page). */
const pct = (value: number | undefined, of: number): string => `${((value ?? 0) / of) * 100}%`;

function place(
  el: HTMLElement,
  box: { xPosition?: number; yPosition?: number; width?: number; height?: number },
): void {
  el.style.left = pct(box.xPosition, SCREEN_W);
  el.style.top = pct(box.yPosition, SCREEN_H);
  el.style.width = pct(box.width, SCREEN_W);
  el.style.height = pct(box.height, SCREEN_H);
}

/** PNG bytes of an image update as a Blob, or null for a payload the view cannot show. */
function pngBlob(data: ImageRawDataUpdate['imageData']): Blob | null {
  if (data === undefined || typeof data === 'string') return null;
  const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : Uint8Array.from(data);
  return new Blob([bytes], { type: 'image/png' });
}

/**
 * Mounts the view as the first child of `host` and returns its display bridge.
 *
 * @param host - element the view is inserted into (before its other children)
 * @param strings - localized labels
 * @param urls - object-URL factory (default: the page's `URL`)
 */
export function mountBrowserView(
  host: HTMLElement,
  strings: BrowserViewStrings,
  urls: ObjectUrls = URL,
): BrowserView {
  const doc = host.ownerDocument;
  const section = doc.createElement('section');
  section.className = 'evf-view';
  section.tabIndex = 0;
  section.setAttribute('aria-label', strings.title);
  const title = doc.createElement('h2');
  title.textContent = strings.title;
  const screen = doc.createElement('div');
  screen.className = 'evf-view__screen';
  const controls = doc.createElement('div');
  controls.className = 'evf-view__controls';
  const keys = doc.createElement('p');
  keys.className = 'evf-view__keys';
  keys.textContent = strings.keys;
  section.append(title, screen, controls, keys);
  host.prepend(section);

  const listeners = new Set<(event: EvenHubEvent) => void>();
  const emit = (gesture: TapGesture): void => {
    for (const listener of [...listeners]) listener(gestureEvent(gesture));
  };
  const buttons: ReadonlyArray<[TapGesture, string, string]> = [
    ['up', '▲', strings.up],
    ['down', '▼', strings.down],
    ['tap', '●', strings.tap],
    ['double', '●●', strings.back],
  ];
  for (const [gesture, glyph, label] of buttons) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = glyph;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.addEventListener('click', () => emit(gesture));
    controls.append(button);
  }
  section.addEventListener('keydown', (event) => {
    // A focused button handles its own Enter / Space (one gesture, not two).
    if (event.target !== section) return;
    const gesture = KEYS[event.key];
    if (gesture === undefined) return;
    event.preventDefault();
    emit(gesture);
  });

  const images = new Map<number, HTMLImageElement>();
  const texts = new Map<number, HTMLElement>();
  const pictures = new Map<number, string>();
  const release = (): void => {
    for (const url of pictures.values()) urls.revokeObjectURL(url);
    pictures.clear();
  };

  /** Declares the containers of `page`, replacing the previous page (like the host does). */
  function show(page: Page): void {
    release();
    images.clear();
    texts.clear();
    screen.replaceChildren();
    for (const box of page.imageObject ?? []) {
      const img = doc.createElement('img');
      img.alt = '';
      place(img, box);
      if (box.containerID !== undefined) images.set(box.containerID, img);
      screen.append(img);
    }
    for (const box of page.textObject ?? []) {
      const pre = doc.createElement('pre');
      place(pre, box);
      pre.textContent = box.content ?? '';
      if ((box.borderWidth ?? 0) > 0) pre.classList.add('evf-view__framed');
      if (box.containerID !== undefined) texts.set(box.containerID, pre);
      screen.append(pre);
    }
  }

  const bridge: DisplayBridge = {
    async createStartUpPageContainer(page) {
      show(page);
      return StartUpPageCreateResult.success;
    },
    async rebuildPageContainer(page) {
      show(page);
      return true;
    },
    async textContainerUpgrade(update: TextContainerUpgrade) {
      const pre = update.containerID === undefined ? undefined : texts.get(update.containerID);
      if (pre === undefined) return false;
      pre.textContent = update.content ?? '';
      return true;
    },
    async updateImageRawData(update: ImageRawDataUpdate) {
      const id = update.containerID;
      const img = id === undefined ? undefined : images.get(id);
      const blob = pngBlob(update.imageData);
      if (id === undefined || img === undefined || blob === null) {
        return ImageRawDataUpdateResult.imageException;
      }
      const previous = pictures.get(id);
      const url = urls.createObjectURL(blob);
      pictures.set(id, url);
      img.src = url;
      if (previous !== undefined) urls.revokeObjectURL(previous);
      return ImageRawDataUpdateResult.success;
    },
    // A browser tab has no system exit dialog: «back» at the root leaves the view as it is.
    async shutDownPageContainer() {
      return true;
    },
    onEvenHubEvent(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };

  return {
    bridge,
    unmount() {
      listeners.clear();
      release();
      section.remove();
    },
  };
}
