---
status: accepted
date: 2026-12-07
deciders: maintainer
consulted: —
informed: g2-app, foundry-module, shared-protocol
---

# ADR-0021: Browser view of the HUD — sheet and map in a browser tab, beside the glasses

## Status

Accepted and implemented 2026-12-07 (`specs/005-browser-view/`). Checked in Chromium (demo scenes
and the unpaired screen); a live pairing of a view next to real glasses is not yet verified.

## Context and Problem Statement

The maintainer asked to see the HUD (sheet, map, menus) in a browser **while** the glasses
receive it. Two facts stood in the way:

- a relay room has one socket per role: a second `glasses` client replaces the first
  ([`room.ts`](../../packages/relay/src/room.ts));
- in a plain browser the app shows only the phone page — the HUD talks to the Even Hub SDK
  bridge, which exists only inside the Even App.

## Decision Drivers

- Core Value: the browser view is an extra for the table (GM screen, streaming, debugging); it
  must not change anything on the glasses or the phone.
- No protocol or relay change; no second implementation of the HUD (P8, P15).
- Nothing guessed on the phone: a wrong "this is a browser" guess would leave the glasses dark.

## Considered Options

1. **A browser tab is one more device** — the app, opened with `?view=1`, draws the HUD's own
   page containers in the page; it pairs like glasses, in its own room.
2. A third relay role (`viewer`) that receives a copy of the glasses' frames.
3. Render the HUD inside the Foundry pairing window.

## Decision Outcome

**Option 1.**

- `?view=1` (query key `view`, `PAIRING_VIEW_KEY`) makes the app skip the SDK bridge and mount
  `mountBrowserView` ([`browser-view.ts`](../../packages/g2-app/src/browser/browser-view.ts)):
  a display bridge with exactly the calls the HUD makes (create / rebuild page, text upgrade,
  image update, events, shutdown). Tiles are the HUD's own PNGs, texts the firmware texts;
  ↑ ↓ Enter Esc (and four buttons) send the four R1 gestures. The module is a lazy chunk.
- The mode is explicit, never detected: `waitForEvenAppBridge()` resolves in any browser
  (seen 2026-12-07: without `?view=1` a desktop tab gets a bridge whose calls never answer).
- A view is a pairing of its own: with the QR flow, «Apri la vista occhiali nel browser» opens
  the same single-use link with `?view=1` (pair the glasses first, then «Nuovo QR»); with the
  tailnet link (ADR-0020 Amendment 1) the view has its own derived room and key (`view` in the
  HKDF input) and the projector serves both pairings at once.
- `?demo=<scenario>&view=1` shows the demo scenes without glasses or simulator (P5).

### Consequences

- **Good:** glasses and browser at the same time; no relay, protocol or HUD change; a new way
  to look at HUD states without hardware.
- **Bad:** the projector sends everything twice (two devices); the firmware font is
  approximated (text columns are exact only on the G2); a view can act — it is a full device
  of that user, with the same live ownership checks.
- **Neutral:** image pacing (≥ 100 ms, one at a time) applies to the view as well.

### Rejected

- Option 2: a relay and protocol change (the sealed envelope binds `from>to` to two roles) for
  a read-only copy — and the phone would still have to forward nothing new.
- Option 3: the module never imports app sources; the HUD would need a second implementation.

## Confirmation

`browser-view.test.ts` BV-01…05, `app.test.ts` (browser view), `tailnet.test.ts` TN-10,
`pairing-flow.test.ts` PF-06, `PairG2App.test.ts` PA-19/20; Chromium screenshots of
`?view=1` and `?demo=combat-my-turn&view=1` taken on 2026-12-07.
