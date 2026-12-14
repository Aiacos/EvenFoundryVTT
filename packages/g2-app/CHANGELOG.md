# @evf/g2-app

## 0.5.0

### Minor Changes

- 075c5e8: Browser view of the HUD (ADR-0021): the app opened with `?view=1` draws sheet, map and menus in the page and takes ↑ ↓ Enter Esc as the R1 gestures; the pairing window offers «Apri la vista occhiali nel browser» (QR flow and tailnet link, where the view has its own room), so a browser tab and the glasses are connected at the same time. `?demo=…&view=1` shows the demo scenes without glasses.
- 075c5e8: Tailnet link (ADR-0020 Amendment 1): when the relay setting is a Tailscale address, «Collega occhiali G2» shows a link `#relay=…&user=<Foundry user>` that never expires instead of the QR. Room and key derive from the hub and the user name on both sides; refused for any address outside a tailnet.

### Patch Changes

- 481133d: Glasses → Foundry frames now leave in call order: sealing is async, so a later frame could overtake an earlier one (e.g. two quick actions arriving swapped). Same per-device queue the Foundry projector already used.
- 75253a7: HUD over BLE: an image tile identical to the one in flight is never sent twice; the 100 ms image gap is measured from the end of the previous send; a timed-out bridge call keeps the queue blocked until it settles (30 s hard cap); a page placement that throws or times out is retried instead of switching to the full-screen fallback for good; the tick and image pipeline pause on FOREGROUND_EXIT / ABNORMAL_EXIT; device settings are mirrored into the Even Hub SDK key-value store like the credentials.
- c987462: Glasses HUD design fixes (Impeccable critique 2026-10-31): the reaction prompt names the reaction with its countdown in the title, shows only the weapon per row, flags the header chip «▲ REAZIONE» and ignores a reflex double-tap in its first second; full-screen failures lead with the cause, mark the stuck step ✗ and end with the remedy, never printing «-»; long lists show ▲/▼ row cues and their position; the result puts «d20 16 +6 = 22 · COLPITO» on one line with action → target in the title; targets show enemy health; frozen data is dimmed harder under a «■ CONGELATO» chip; «Vantaggio» is a row of Actions; death saves say what is left; concentration shrinks to its hourglass before another condition chip is cut; «Occhiali usati da un'altra app».
- 0b01cce: Phone page (Impeccable critique): buttons use the page font (the `font` shorthand was invalid); a waiting step «In attesa di Foundry…» with the code countdown and «Annulla» replaces the offline P02 until the first welcome; secondary text and placeholder meet WCAG AA in light and dark; «Pausa» / «Riprendi» replace «Disconnetti» (Foundry's revoke) and «Dimentica associazione» asks first; P02 opens with a summary («Tutto ok: puoi mettere via il telefono»), puts «Collega di nuovo» first with one primary action when offline, hides empty rows, keeps settings in «Preferenze» with a short explanation of the map options; the code field groups 4-4-4-4 as you type, links its error with `aria-invalid` / `aria-describedby`, and the document language follows the UI; 44 px disclosures and checkboxes; the retry countdown is no longer re-announced; the boot line moved under «Diagnostica».
- dd43dbf: The character portrait shows on the glasses: the projector sends `actor.img` / the prototype token as `asset` pictures (144 px) and the glasses resolve them, instead of fetching a Foundry-relative path that the phone (GitHub Pages / `.ehpk`) could never load — the HUD used to fall back to the class emblem for the whole session.
- 075c5e8: Review fixes: live chat lines reach the glasses' log; spell slots, resources, item uses and conditions update as they change; the tracker clears when the encounter ends; an enemy's concentration stays with the GM; audit messages keep device-supplied text out of their HTML; the pairing window no longer loops on a failing start and accepts an `https://` relay address; the menu cursor follows its entry; a roll request survives a reaction prompt; «Annulla» keeps a confirmed pairing; «Pausa» survives a phone unlock; stale updates are dropped; the map art cache holds a whole scene; device keys must be exactly 32 bytes.
- Updated dependencies [075c5e8]
- Updated dependencies [dea350d]
- Updated dependencies [8a0c69b]
- Updated dependencies [075c5e8]
- Updated dependencies [075c5e8]
  - @evf/shared-protocol@0.5.0

## 0.4.4

### Patch Changes

- 0f081df: «Scansiona QR»: centred-crop decode steps, lenient camera result, camera timeout, HEIC fallback and photo details in the error (measured on 840 simulated phone photos); Foundry pairing window: «Ingrandisci QR» draws the QR about twice as large.

## 0.4.3

### Patch Changes

- acee2a4: Pairing that survives real phones (ADR-0019 Amendment 2): the sealed channel works on plain-http pages through an audited `@noble` crypto fallback (same bytes on the wire); a phone ignores an already-used `#c=` link instead of overwriting its working pairing, clears a code nobody answered within 5 minutes and reads the link on `hashchange` and from `?c=`; the phone page gets «Collega di nuovo», a boot line (`app · secure · crypto · link · relay`) and precise errors; new states `code-pending`, `actor`, `replaced` and the S10 «no answer to the code» notice; the Foundry window keeps the QR when closed (projector-owned expiry), shows live status under the QR and «Ripristina predefinito» for a non-default app page or relay; the projector sends one full push per link and paces frames to 40/s. Review follow-ups: the phone reads the pairing link before stripping it from the live address (every QR was «no valid code» in a real browser), remembers spent codes across «Scollega» / «Dimentica associazione», gives back a pairing a reloaded link replaced if the code gets no answer, says `hello` again on `peer-up` while connected and survives a failing inbound frame; `?c=` pasted or scanned pairs; the Foundry window has «Annulla QR», keeps the QR when reopened from the Players list, and each pairing stays on the relay it was made on.
- Updated dependencies [acee2a4]
  - @evf/shared-protocol@0.4.3

## 0.4.2

### Patch Changes

- 35d7fcf: Pairing on the phone: «Scansiona QR» decodes screen photos at 1024 → 640 → 400 px (plus the native `BarcodeDetector` where available) and says when the camera is unavailable; the code field accepts the whole pairing link, without a length cap or forced capitals; link keys are read case-insensitively.
- Updated dependencies [35d7fcf]
  - @evf/shared-protocol@0.4.2

## 0.4.1

### Patch Changes

- 4d4d7c5: Pairing QR now carries only the 16-character code (`…/app/#c=<CODE>`, about 63 characters instead of 201): the QR is small enough for the Even Realities App to scan from a screen, and the link is short enough to type. The window also shows the plain app address for developer mode (open it, then type the code). Pairings made with v0.3.0 keep working.
- Updated dependencies [4d4d7c5]
  - @evf/shared-protocol@0.4.1

## 0.4.0

### Minor Changes

- 65ada3a: Relay pairing (ADR-0019): connect the glasses alone, with one QR, without a GM and without any Foundry login on the phone.

  - «Collega occhiali G2» / «Connect G2 glasses» (right-click your name in the Players list, Alt+G, or Settings): opening the window shows the QR and a 16-character code at once; the glasses reconnect by themselves whenever that browser has Foundry open. «Scollega» to forget them.
  - Your Foundry tab streams the sheet, the map (scene pictures now work on The Forge CDN too) and your actions through an end-to-end encrypted relay (`packages/relay`, Cloudflare Worker); Foundry no longer needs public HTTPS.
  - The glasses app ships on Even Hub (FoundryVTT G2 HUD: «Scansiona QR» with the phone camera, or the code) and on GitHub Pages `/app/`; it is no longer inside the module zip (Foundry ≥ 14.361 serves module HTML as text).
  - Migration: pair the glasses again once. The "(G2)" users of the previous version are no longer used — the GM may delete them.

### Patch Changes

- Updated dependencies [65ada3a]
  - @evf/shared-protocol@0.4.0

## 0.3.2

### Patch Changes

- d19da6e: Login errors on The Forge: a login wall (private game) or Forge Automatic User Management taking over `/join` is now reported as a clear "The Forge is intercepting the login" cause (credentials kept) instead of showing a raw HTML page. Setup guide + wiki explain the private-game requirements.

## 0.3.1

### Patch Changes

- 06f4d3c: Even Hub manifest: drop `min_app_version` (optional since SDK 0.0.14; the packer stamps the floor of the SDK we build against, now pinned with `--sdk-ver`). The module release ships the refreshed `.ehpk`. Adds `pnpm wizard` for one-command G2 hardware tests (LAN server + QR).

## 0.3.0

### Minor Changes

- ff883b1: ADR-0016 direct Foundry → G2 streaming. The g2-app is now built into the module
  (`packages/foundry-module/g2/`) and served by Foundry at
  `/modules/evenfoundryvtt/g2/index.html`; the Even Realities App loads it by scanning the
  pairing QR shown in Foundry. The phone logs in as a dedicated "(G2)" Foundry user and talks
  to the GM-client projector over `module.evenfoundryvtt` with AES-GCM sealed envelopes;
  all writes still go through the GM-side `dispatchTool` pipeline (ADR-0011).

  **Removed:** the Node bridge (`@evf/bridge`), the V2 MCP server (`@evf/foundry-mcp`) and the
  Docker Compose deployment (`deploy/`). There is no longer a GHCR bridge image or a separate
  `g2-app-dist.zip` release asset — the module zip is the only artefact. Bridge-only protocol
  (handshake/resume/debug events), the g2-app bridge wizard and audio capture are gone; voice/MCP
  need a new ADR before returning.

- 1e3e055: ADR-0017 player-owned glasses. Each player pairs their own G2 from Foundry
  (self-service `PairG2App` or the Players-list shortcut): the pairing QR carries an
  ECDH-custodied, per-device credential, and writes run on the player's own client first,
  falling back to the active GM (per-device responder election). The projector re-checks
  actor ownership live on every invoke, so revoking ownership after pairing takes effect
  immediately. There is no long-lived shared bearer token any more.

  **Migration:** remove the bridge container and re-pair every pair of glasses from the
  Foundry Players list — old bridge pairings are not compatible.

- 1e3e055: ADR-0018 D&D-sheet HUD «Scheda da tavolo G2». The glasses render a pixel HUD built with
  `@evf/shared-render` (bitmap fonts, icons, 16-level pixmaps, INV-1 pixel golden
  fixtures): portrait, header (HP / AC / turn / action economy / conditions), a pixelated
  scene map, the sheet page, and a native-text context zone driven by R1 gestures
  (ADR-0012 gesture model: tap opens actions, double-tap at root exits).

  `@evf/shared-render` gains the pixel renderer (`Pixmap`, fonts, icons,
  `matchPixelFixture`); the INV-1 fixture matchers move to a test-only `./testing` subpath so
  the browser bundle never pulls `node:fs` / `vitest`.

- 1e3e055: Ports from the bridge-era g2-app, re-implemented for the direct channel:

  - GM roll request: besides «Done» (real dice at the table), the request view can roll the
    check / skill / saving throw in Foundry (`skill-check` tool, current advantage).
  - Consumables pick a target like weapons (`use-item` `targets`; «no target» = self).
  - Read-only «Feats…» list (origin feats tagged) when the sheet carries feats.
  - Phone «Diagnostics» shows the EVF module version from `welcome.moduleVersion` and warns
    when the glasses app was built for a different module version.
  - Lifecycle: `ABNORMAL_EXIT_EVENT` closes the connection gracefully (app-submission QA);
    a press counts only from a real touch source (`sysEvent.eventSource` 1–3).
  - `app.json`: description, icon, `min_app_version`, `min_sdk_version` 0.0.15 and a version
    kept equal to the package version (`scripts/sync-app-json.mjs`, run by `version-packages`).

- 1e3e055: Real-G2 page geometry. The real Even Hub host rejects a page whose image containers are
  not on the proven grid (a rejected `rebuildPageContainer` leaves 0 containers → blank
  glasses; the simulator accepts any offset). The sheet HUD keeps its exact look but now
  draws the top band (portrait + header + map) into one 576 × 144 framebuffer sent as two
  288 × 144 image tiles at (0,0) and (288,0), plus the sheet tile at (0,144); full-screen
  states use the 2 × 2 grid of 288 × 144 tiles; the fourth slot (288,144) stays reserved in
  the sheet layout because images draw above the zone-E text. Container ids follow the host's
  declaration order (images first, then text: `full` 0–3 + 4, `sheet` 0–2 + 3–6), with
  exactly one `' '` event-capture container. Tiles are hashed and resent individually (an AC
  change resends only the left tile, the HP box straddles both top tiles), keeping priority
  and ≥ 100 ms pacing; the map inside the right tile stays ≤ 1 fps. If the host rejects the sheet page at start-up or on
  rebuild, the HUD logs it to the debug channel and falls back to the full-screen 2 × 2 layout
  instead of leaving a dead screen.

### Patch Changes

- Updated dependencies [ff883b1]
- Updated dependencies [1e3e055]
- Updated dependencies [1e3e055]
- Updated dependencies [1e3e055]
- Updated dependencies [a823240]
  - @evf/shared-protocol@0.3.0
  - @evf/shared-render@0.2.0

## 0.2.2

### Patch Changes

- e11cf2c: Dev/deploy ergonomics for on-glasses testing and the permanent-install (Even Hub submission) path.

  - `pnpm --filter @evf/g2-app dev` now binds `--host 0.0.0.0 --port 5173` so the Even app can reach
    the dev server over the LAN (scan the `dev:qr` QR → dev mode, no trial expiry).
  - Turnkey HTTPS deploy: `deploy/Caddyfile` + `deploy/docker-compose.https.yml` (Caddy reverse
    proxy with auto Let's Encrypt — fronts the bridge + serves the g2-app plugin host), and
    `deploy/sync-app-whitelist.mjs` to fill `app.json`'s network whitelist from `deploy/.env`.
    Documented in `docs/release/evenhub.md` (incl. Cloudflare/Tailscale tunnel alternatives for
    homelabs without a public IP).

- be05f4b: Fix the phone-setup wizard showing raw i18n key names (e.g. `evf.wizard.step1.title`) instead
  of labels. The wizard fetched all strings from the bridge (`/v1/i18n/{lang}`), but Step 1 is
  where you enter the bridge URL — so there is no bridge to fetch from yet (chicken-and-egg), and
  the catalog also never defined the wizard keys. Adds a bundled IT/EN wizard catalog
  (`wizard/i18n-catalog.ts`, all 44 keys) used as the base, with the bridge catalog merged on top
  when connected. Every wizard step is now readable with no bridge.

## 0.2.1

### Patch Changes

- cf4330d: Add an Even Hub-compatible app icon and a `description` to the plugin manifest, and document the
  dev-mode test flow (fixing the "trial version expired" trap).

  - `app.json` now carries `description` + `icon` (`icon.png`), bundled into the `.ehpk` (the Even
    Hub `pack` accepts both fields). The icon is a greyscale d20 (Even Hub requires monochrome
    foreground + background), regenerable via `assets/generate-icon.py`; the same icon is reused as
    the Docker image / Compose icon (OCI label).
  - New scripts: `pack:ehpk` (fresh build + pack) and `dev:qr` (`evenhub qr` for on-device dev mode
    with hot reload — the no-expiry path; `.ehpk` portal trials expire). Documented in README, the
    Even Hub runbook, and the wiki (`docs/wiki/Testing-and-Distribution.md`).

## 0.2.0

### Minor Changes

- 36aea7f: Retire the `long-press` R1 gesture (ADR-0012; GEST-01 / EXIT-01 / LIFE-01).

  Canonical Even Realities docs (`guides/input-events`, INV-2 re-verified 2026-05-31)
  confirm the complete hardware gesture set is **press / double-press / swipe-up /
  swipe-down only** — there is no long-press / duration-based input.

  - **GEST-01** — `long-press` removed from the wire enum (`R1GesturePayloadSchema`), the
    bridge gesture surface, the internal `R1Gesture` union, all 12 panels, the status-HUD
    hint chip (token `long=` → `qa=`, field `longPressLabel` → `quickActionLabel`), i18n
    keys, and tests. The Quick-Action menu now opens via **over-scroll** (swipe-up at the
    focused layer's top boundary) — new `Layer.isAtTopBoundary()` + the renamed
    `quick-action-overscroll-dispatcher`. Per-panel context actions remapped:
    `inventory`/`spellbook` Action Options → `tap`; `template-placement` cancel → `double-tap`.
  - **EXIT-01 / LIFE-03** — new `root-exit-dispatcher`: a `double-tap` on the bare map root
    calls `bridge.shutDownPageContainer(1)` (Mode 1 graceful exit dialog), satisfying the
    Even Hub app-submission requirement.
  - **LIFE-01** — INV-2 verification of the SDK lifecycle surface (`OsEventTypeList` 4/5/6 +
    `shutDownPageContainer`) documented in ADR-0012.

  `Specs.md` §3.2/§7.13a/§7.14.x + ASCII mockups (INV-1), `README.md`, and the showcase were
  updated atomically (INV-3).

### Patch Changes

- 722d63e: Emit the Vite HTML entry at the dist root (`dist/index.html`) via `root: 'src'` +
  `outDir: '../dist'`, and restore the Even Hub manifest `entrypoint` to the canonical
  `index.html`. This supersedes the earlier `src/index.html` band-aid (which leaked
  Vite's source path into the published manifest) and re-aligns `app.json` with the
  documented entrypoint in `docs/release/evenhub.md`, `.planning/REQUIREMENTS.md`
  (DIST-EHUB-01) and `Specs.md`. Verified: `evenhub pack` succeeds against
  `dist/index.html`.
- Updated dependencies [36aea7f]
  - @evf/shared-protocol@0.2.0
  - @evf/shared-render@0.1.1

## 0.1.1

### Patch Changes

- cfc02e5: Fix `app.json` `entrypoint` to `src/index.html` — Vite emits the entry at
  `dist/src/index.html`, so the Even Hub `pack` step now resolves it correctly
  (verified: `Successfully packed ... (99940 bytes)`).
- 83d0c0c: Add Even Hub manifest (`app.json`) for the g2-app plugin + CI packaging pipeline
  (`evenhub-pack.yml`) that builds and packs a submission-ready `.ehpk` on every merge
  to main. Closes DIST-EHUB-01 (portal submission remains manual — Even Hub has no
  non-interactive CI submit). See `docs/release/evenhub.md`.

## 0.1.0

### Minor Changes

- 40d3a52: Quick Task 260529-h5e — Debug Console (Waves 1-4: shared-protocol schemas + bridge backend + CRT dashboard + g2-app display-op mirror)

  Dev-only, gated observability + command system for the bridge.

  **@evf/shared-protocol (Wave 1):**

  - Add lean debug-console schemas under `src/debug/debug-events.ts`: `DebugEventSchema`,
    `DisplayOpPayloadSchema` (+ `R1_DEBUG_DISPLAYOP_TYPE`), `DebugInjectBodySchema`,
    `DebugDispatchBodySchema` (optional UUID `idempotencyKey`), `DebugGestureBodySchema`
    (reuses the canonical 5 R1 gesture kinds). All re-exported from the package barrel.

  **@evf/bridge (Wave 2):**

  - `isDebugEnabled()` existence gate (prod-safe double opt-in via `EVF_DEBUG` +
    `EVF_DEBUG_ALLOW_PROD`); when off, `/debug/*` routes are never registered (genuine 404).
  - `DebugEventBus` bounded ring buffer (push/query/subscribe/clear) with STRUCTURAL token
    redaction (scrubs known session tokens + token-shaped fields in summaries and nested payloads).
  - `registerDebugRoutes()` — 7 secret-gated endpoints (`/debug/state|events|inject|dispatch-tool|
simulate-gesture|displayop` + WS `/debug/stream`). `requireSecret` mirrors the timing-safe
    `secretsEqual` from `internal-delta.ts`. `/debug/dispatch-tool` routes through the SAME injected
    `dispatchToolFn` (ADR-0011 — no `activity.use` in the bridge; socketlib handler count unchanged)
    and generates a FRESH uuid per call when `idempotencyKey` is omitted.
  - Additive `DeltaEmitter.onEmit?` hook (default undefined = zero overhead) + gated WS inbound tap
    (`makeInboundTap`, no work per message when disabled). `SessionStore.listSessions()` added for
    the redacted snapshot.

  **@evf/bridge (Wave 3):**

  - Single-file phosphor-green CRT debug console dashboard, inlined as a TS string constant
    (`dashboard.ts`) so it survives the tsup bundle with no runtime asset resolution. Served at
    `GET /debug/console` (+ `/debug` alias), secret-gated: 200 `text/html` when enabled+authed,
    401 on bad secret, 404 when debug disabled. Live WS `/debug/stream` feed with direction/type/
    session filters, `/debug/state` poll panel, and inject/dispatch-tool/simulate-gesture forms.

  **@evf/g2-app (Wave 4):**

  - `DebugMirror` (`src/engine/debug-mirror.ts`) copies the PerfProbe zero-overhead pattern:
    `record()` is a hard no-op when disabled (no allocations, sink never called); when enabled it
    stamps `ts` and POSTs a `DisplayOpPayload` to the bridge `/debug/displayop` sink.
  - `LayerManager` gains an optional injected `debugMirror?` (default undefined ⇒ byte-identical to
    prior behavior — all existing tests pass unchanged). When present it records `mount`/`destroy`
    ops during a bundle and a `rebuild` (z-stack summary + container count) after `_flushPage()`.
  - Boot wiring (`boot-engine-core.ts`) constructs the mirror enabled ONLY under `?debug=true`
    (parallel to the perf-probe `?probe=true` opt-in); default off. The mirror POSTs to a debug HTTP
    endpoint — it never calls `activity.use` and adds no socketlib handler (ADR-0011; Gate 8 = 17).
    The live "what the glasses show" feed is hardware-deferred; software tests mock the POST sink.

- 5e53f98: Phase 4a: G2 Engine + Raster + Status HUD — layer manager, raster pipeline (image-q + upng-js + xxhash-wasm + OffscreenCanvas Web Worker singleton), Status HUD z=1 with IT/EN/DE width budgets, glyph fallback, 9 INV-1 ASCII fixtures.

### Patch Changes

- 4d49f90: Fix 3 G2 SDK-conformance findings: portrait image-tile target (CRITICAL), audio-stream WS bearer auth for WKWebView (IMPORTANT), and R1 wire-kind provenance comment (INV-2).

  **B1 — CRITICAL (g2-app):** Portrait override in `map-base-layer.ts` was targeting `'map-capture'` (the TEXT capture container) with a non-existent `index` field hidden behind an `as unknown as` cast. Fixed to use a typed `ImageRawDataUpdate({ containerName: 'map-tile-${slot}', imageData: bytes })` targeting the correct IMAGE tile container, and check `ImageRawDataUpdateResult.isSuccess(result)` with a `console.warn` on failure. INV-4 cast removed.

  **B2 — IMPORTANT production bug (g2-app + bridge):** Browser/WKWebView WebSocket ignores the `headers` option — the bearer was silently dropped in production, causing close 1008 on every audio-stream WS upgrade. Fixed both sides: `audio-capture.ts` appends `?token=<encoded>` to the WS URL (with the Authorization header retained for the Node-ws test path); `audio-stream-route.ts` reads `?token=` as a header fallback, routing both through the same `tokenCache.validate` gate. Token is never logged. New test ASR-09 asserts query-param auth succeeds without an Authorization header.

  **B3 — INV-2 doc drift (g2-app):** `r1-event-source.ts` comment incorrectly attributed wire kinds to "flat string enums from the Even Hub SDK". Corrected to state they are the bridge's server-side-normalized strings mapped from `OsEventTypeList` + `EventSourceType.TOUCH_EVENT_FROM_RING`. Comment-only change.

- f44b008: Quick-task 260529-g0j: three source-verified write-path/dispatcher hardening fixes.

  - **FIX D** (`tool-registry.ts` `dispatchTool`): close the in-flight idempotency race. A module-scoped `Map<cacheKey, Promise<ToolResult>>` collapses truly-concurrent duplicate calls (same bearer + idempotencyKey, both cache-misses) to ONE `handler.handle`, ONE `moduleIdempotencyStore.set`, and ONE audit-log write; the second caller awaits the shared promise and receives the identical result. The entry is deleted in a `finally`, so only OVERLAPPING calls are deduped — a later sequential retry re-runs (preserving WR-01: failures are not cached and stay retryable). Cache-hit short-circuit and always-resolves-never-rejects semantics unchanged.
  - **FIX E** (`combat-movement-tracker.ts`): add a `deleteCombat` hook that clears `_state` + `_lastPosition` so stale `usedThisTurn` from an ended encounter cannot leak into a freshly created combat before its first turn-advance. Mirrors the existing defensive try/catch/never-return-false pattern; the unsubscribe closure now also `Hooks.off`s the deleteCombat hook.
  - **FIX F** (`reaction-prompt-dispatcher.ts` `handleClose`): add an early-return idempotency guard (`if (mountedPanel === null) return;`) so a late gesture after the 5s auto-timeout does not issue a redundant second destroy bundle. Mirrors the auto-timeout's existing `mountedPanel !== null` gate.

- c80d16f: Quick-task 260529-khy: codebase-review fixes — Tier 1 (R1/R2/R3) + Tier 3 hardening.

  **Wave 1 — R1 FULL WebSocket reconnect rewire (CRITICAL, g2-app):**
  After a WS reconnect, ALL functionality recovers (display + input + outbound
  action dispatch) AND repeated reconnects work.

  - BLOCKER 1 — repeated-reconnect close re-arm (`ws-reconnect.ts`): the controller
    tracks `currentWs` and re-arms its `'close'` listener on the new socket after each
    successful reconnect, so a second/third disconnect is detected (previously reconnect
    worked exactly once → permanent dark on the next drop). `dispose()` removes the
    listener from `currentWs`, not the original socket.
  - BLOCKER 2 — outbound + missed inbound (`ws-sender.ts`, `status-hud-layer.ts`,
    `boot-engine-core.ts`): new `WsSender` holder gives panels/probes a stable
    outbound-socket indirection (`send`/`swap`) structurally assignable to the narrow
    panel `{send}` interfaces, so a reconnect's `holder.swap(newWs)` redirects every
    outbound sender (perfProbe + SlotPicker + both ActionOptionsModal) with no panel
    churn. A new optional `onReconnected(newWs)` controller callback fires after resume
    (before chip-unmount on both resume paths); the boot handler swaps the holder +
    disposes-and-re-attaches all 7 inbound listeners against the live socket — including
    reaction-prompt + portrait (the two sources missed in the first rewire) — plus
    `StatusHudLayer.rebindWsEvents` for the 3 HUD channels.

  **Wave 2 — Tier 1 robustness:**

  - R2 (g2-app `raster-controller.ts`): a fatal worker error now settles ALL pending
    frames (and a debounced `pendingPayload`) with the existing `RasterResponse.error`
    shape, clears the map and logs — previously a worker crash left awaiting callers
    parked forever.
  - R3 (foundry-module `combat-action-tracker.ts`): subscribe `deleteCombat` (mirroring
    combat-movement-tracker FIX E) to clear `_state` + `_attackIdSeen` on combat removal;
    unsubscribe closure offs the new hook id. (Hooks.on, not a socketlib handler — CI
    Gate 8 socketlib count stays 17.)

  **Wave 3 — Tier 3 hardening:**

  - R-longpress (g2-app spellbook + inventory panels): long-press now resolves the item
    under the cursor ROW via a header-aware row→item map instead of indexing the flat
    array with the content-row scroll offset (which dispatched the wrong item after
    scrolling past a section header).
  - shared-protocol schema bounds: `d20` → `int().min(1).max(20).nullable()`; debug-events
    `id` `.min(1)`, `ts` (+ perf-sample) and layer-index `z` `.int()`.
  - foundry-mcp `spell-lookup.ts`: relocate mass-cure-wounds (level 5) into a dedicated L5
    grouping + fix block-count comments (SPELL_LOOKUP length stays 70, SKT-02 gate).
  - foundry-mcp `bridge-client.ts`: snapshot getters pass `null` default to `_restGet`
    (network failure → null, not undefined); `ws.onclose` early-returns on a pre-handshake
    close so it does not fall through to the 4001 / other-close branches.
  - foundry-module `character-reader.ts`: spell `range.value === 0` with a non-self/touch
    unit renders `--` (not `0m`).
  - validation-harness `inv-suite.ts`: INV-5 returns `skipped` (not green) when the COR-
    vitest run exits 0 with no matching tests ("no test files found").

  Backward compatible: `onReconnected` is optional; `WsSender`, `rebindWsEvents`,
  `worker.onerror`, the deleteCombat hook and the row→item maps are all additive; schema
  tightenings reject only previously-invalid values; the bridge-client null default makes
  the `… | null` return type honest.

- Updated dependencies [498c01f]
- Updated dependencies [0eaa5aa]
- Updated dependencies [7f5d0d1]
- Updated dependencies [a05f35e]
- Updated dependencies [6959c54]
- Updated dependencies [40d3a52]
- Updated dependencies [5e53f98]
- Updated dependencies [c80d16f]
  - @evf/shared-protocol@0.1.0
  - @evf/shared-render@0.1.0
