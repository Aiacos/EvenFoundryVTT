# 005 — Plan

1. `shared-protocol/direct/pairing.ts`: `PAIRING_VIEW_KEY`, `isBrowserViewQuery`, `browserViewUrl`,
   `TailnetLink.view` (own HKDF input).
2. `g2-app/src/browser/browser-view.ts`: display bridge drawn with plain DOM (no canvas, no
   framework); styles in `phone/phone.css`; strings in `phone/i18n.ts`.
3. `g2-app/src/direct/app.ts`: `AppEnvironment.browserView` used when there is no bridge;
   `main.ts`: `?view=1` → no SDK bridge, lazy import; demo scenes on the view.
4. `g2-app/src/direct/credentials.ts`: a tailnet link read with `?view=1` is the view's link.
5. `foundry-module`: `viewUrl` on both session kinds, second tailnet pairing, link in the
   template, IT + EN strings.
6. Tests first for each step; Chromium check; ADR, changelog, runbook, tracking files.
