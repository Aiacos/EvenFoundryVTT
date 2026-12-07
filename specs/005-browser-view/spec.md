# 005 — Browser view of the HUD

**Status: done (2026-12-07).** Decision: [ADR-0021](../../docs/architecture/0021-browser-view-of-the-hud.md).

## Goal

See what the glasses show — portrait, header, map, sheet, context panel — in a browser tab, at
the same time as the glasses, and drive it with the keyboard.

## Requirements

- R1 `?view=1` opens the app as a view; without it nothing changes (phone, Even App).
- R2 The view shows the HUD's own containers: 2×2 image tiles, firmware texts, scaled to the page.
- R3 ↑ ↓ Enter/Space Esc/Backspace and four buttons send swipe up / down, press, double press.
- R4 A view and the glasses of one user are connected together (own pairing, own room).
- R5 The Foundry window offers the link in both pairing modes (QR, tailnet).
- R6 IT + EN strings; keyboard focusable; buttons ≥ 44 px with labels.

## Known limitations

- Text columns of the context panel are approximate (system font, not the firmware font).
- With the QR flow the view spends a code like a scan: glasses first, then «Nuovo QR».
- Not yet tried against a live Foundry next to real glasses (TODO.md).
