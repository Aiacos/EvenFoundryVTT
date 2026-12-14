# @evf/foundry-module

## 0.4.0

### Minor Changes

- 075c5e8: Browser view of the HUD (ADR-0021): the app opened with `?view=1` draws sheet, map and menus in the page and takes ↑ ↓ Enter Esc as the R1 gestures; the pairing window offers «Apri la vista occhiali nel browser» (QR flow and tailnet link, where the view has its own room), so a browser tab and the glasses are connected at the same time. `?demo=…&view=1` shows the demo scenes without glasses.
- 1d6a65c: Simpler setup (ADR-0022): one **Connection** setting (Standard · Tailscale · Local development · Custom) replaces typing the app page and relay addresses, which now show only for the choices that read them; an **«Occhiali G2»** button under the Players list opens the pairing window and shows whether glasses are connected; a one-time hint on first load; «Usa Tailscale» when Foundry is opened on a `*.ts.net` name. A module installed from the preview manifest pairs with the preview app page. Addresses set before this version keep working.
- 075c5e8: Tailnet link (ADR-0020 Amendment 1): when the relay setting is a Tailscale address, «Collega occhiali G2» shows a link `#relay=…&user=<Foundry user>` that never expires instead of the QR. Room and key derive from the hub and the user name on both sides; refused for any address outside a tailnet.

### Patch Changes

- dd43dbf: The character portrait shows on the glasses: the projector sends `actor.img` / the prototype token as `asset` pictures (144 px) and the glasses resolve them, instead of fetching a Foundry-relative path that the phone (GitHub Pages / `.ehpk`) could never load — the HUD used to fall back to the class emblem for the whole session.
- dea350d: Projector review fixes. Privacy: the glasses' combat tracker leaves out hidden combatants and shows exact HP/AC only for friendly or owned ones; pushes stop as soon as the tab loses ownership; on a GM tab the glasses see the player's chat, never the GM's whispers; ownership follows Foundry's `testUserPermission` (an explicit lower level wins over an OWNER default). Write path: `move-token` keeps `actor_id` and moves only the paired actor's token, `drop-concentration` deletes only the concentration effect, a replayed `invoke` no longer resets the player's targets, pending template placements are bounded. Performance: the map is re-sent only when it changed (hooks of other scenes ignored), character snapshots are built only for projected actors, pictures encode 4 at a time and the hello push no longer stalls later requests. Races: a tab queued behind the projector lock dials the current room; a QR expiring mid-rotation no longer forgets the new pairing.
- 8a0c69b: Security/robustness: the idempotency cache now outlives the envelope replay window (2 × 120 s), so a sealed `invoke` re-delivered by the relay can no longer run an action twice; `asset` data is capped so every sealed frame fits the relay's 1 MiB limit (an oversized scene picture used to get the projector ejected and re-sent in a loop) — oversized or failed pictures fall back to the schematic map and are retried after 60 s instead of never; picture cache 96 → 256.
- 075c5e8: Review fixes: live chat lines reach the glasses' log; spell slots, resources, item uses and conditions update as they change; the tracker clears when the encounter ends; an enemy's concentration stays with the GM; audit messages keep device-supplied text out of their HTML; the pairing window no longer loops on a failing start and accepts an `https://` relay address; the menu cursor follows its entry; a roll request survives a reaction prompt; «Annulla» keeps a confirmed pairing; «Pausa» survives a phone unlock; stale updates are dropped; the map art cache holds a whole scene; device keys must be exactly 32 bytes.
- d17f7d3: Write-path handlers share one copy of the "No connected GM" mapping, the chat-card id reader and the MidiQOL probe (`handlers/common.ts`); no behaviour change.
- Updated dependencies [075c5e8]
- Updated dependencies [dea350d]
- Updated dependencies [8a0c69b]
- Updated dependencies [075c5e8]
- Updated dependencies [075c5e8]
  - @evf/shared-protocol@0.5.0

## 0.3.4

### Patch Changes

- 0f081df: «Scansiona QR»: centred-crop decode steps, lenient camera result, camera timeout, HEIC fallback and photo details in the error (measured on 840 simulated phone photos); Foundry pairing window: «Ingrandisci QR» draws the QR about twice as large.

## 0.3.3

### Patch Changes

- acee2a4: Pairing that survives real phones (ADR-0019 Amendment 2): the sealed channel works on plain-http pages through an audited `@noble` crypto fallback (same bytes on the wire); a phone ignores an already-used `#c=` link instead of overwriting its working pairing, clears a code nobody answered within 5 minutes and reads the link on `hashchange` and from `?c=`; the phone page gets «Collega di nuovo», a boot line (`app · secure · crypto · link · relay`) and precise errors; new states `code-pending`, `actor`, `replaced` and the S10 «no answer to the code» notice; the Foundry window keeps the QR when closed (projector-owned expiry), shows live status under the QR and «Ripristina predefinito» for a non-default app page or relay; the projector sends one full push per link and paces frames to 40/s. Review follow-ups: the phone reads the pairing link before stripping it from the live address (every QR was «no valid code» in a real browser), remembers spent codes across «Scollega» / «Dimentica associazione», gives back a pairing a reloaded link replaced if the code gets no answer, says `hello` again on `peer-up` while connected and survives a failing inbound frame; `?c=` pasted or scanned pairs; the Foundry window has «Annulla QR», keeps the QR when reopened from the Players list, and each pairing stays on the relay it was made on.
- Updated dependencies [acee2a4]
  - @evf/shared-protocol@0.4.3

## 0.3.2

### Patch Changes

- 35d7fcf: Pairing on the phone: «Scansiona QR» decodes screen photos at 1024 → 640 → 400 px (plus the native `BarcodeDetector` where available) and says when the camera is unavailable; the code field accepts the whole pairing link, without a length cap or forced capitals; link keys are read case-insensitively.
- Updated dependencies [35d7fcf]
  - @evf/shared-protocol@0.4.2

## 0.3.1

### Patch Changes

- 4d4d7c5: Pairing QR now carries only the 16-character code (`…/app/#c=<CODE>`, about 63 characters instead of 201): the QR is small enough for the Even Realities App to scan from a screen, and the link is short enough to type. The window also shows the plain app address for developer mode (open it, then type the code). Pairings made with v0.3.0 keep working.
- Updated dependencies [4d4d7c5]
  - @evf/shared-protocol@0.4.1

## 0.3.0

### Minor Changes

- 65ada3a: Relay pairing (ADR-0019): connect the glasses alone, with one QR, without a GM and without any Foundry login on the phone.

  - «Collega occhiali G2» / «Connect G2 glasses» (right-click your name in the Players list, Alt+G, or Settings): opening the window shows the QR and a 16-character code at once; the glasses reconnect by themselves whenever that browser has Foundry open. «Scollega» to forget them.
  - Your Foundry tab streams the sheet, the map (scene pictures now work on The Forge CDN too) and your actions through an end-to-end encrypted relay (`packages/relay`, Cloudflare Worker); Foundry no longer needs public HTTPS.
  - The glasses app ships on Even Hub (FoundryVTT G2 HUD: «Scansiona QR» with the phone camera, or the code) and on GitHub Pages `/app/`; it is no longer inside the module zip (Foundry ≥ 14.361 serves module HTML as text).
  - Migration: pair the glasses again once. The "(G2)" users of the previous version are no longer used — the GM may delete them.

### Patch Changes

- Updated dependencies [65ada3a]
  - @evf/shared-protocol@0.4.0

## 0.2.2

### Patch Changes

- d19da6e: Login errors on The Forge: a login wall (private game) or Forge Automatic User Management taking over `/join` is now reported as a clear "The Forge is intercepting the login" cause (credentials kept) instead of showing a raw HTML page. Setup guide + wiki explain the private-game requirements.

## 0.2.1

### Patch Changes

- 06f4d3c: Even Hub manifest: drop `min_app_version` (optional since SDK 0.0.14; the packer stamps the floor of the SDK we build against, now pinned with `--sdk-ver`). The module release ships the refreshed `.ehpk`. Adds `pnpm wizard` for one-command G2 hardware tests (LAN server + QR).
- 4b206c1: Projector: messages to each G2 device are sealed and emitted in call order. Async sealing let later deltas overtake earlier ones (the glasses saw `seq` gaps and resynced everything) and could deliver a message sealed with a freshly rotated key before the `welcome` announcing it.

## 0.2.0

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

- 1e3e055: Direct-channel hardening and ports:

  - The projector re-checks on every hello / get / invoke that the paired player still owns
    the actor (revoking ownership in Foundry takes effect at once; denials are audited).
  - Pairing lists only characters the chosen player owns (Players-list shortcut and GM
    pairing window) and refuses a stale selection.
  - `welcome.moduleVersion` reports the running `evenfoundryvtt` version to the glasses.
  - `details.classLabel` carries the multiclass label (e.g. «Fighter / Wizard»).
  - Removed payload schemas nothing used any more (`r1`, `frame`, `perf-probe`, template /
    scene / concentration leftovers, combatant `tokenUuid`) and stale bridge-era wording.

- a823240: New `skill-check` write tool: `actor.rollSkill({ skill, advantage, disadvantage },
{ configure: false })` (dnd5e 5.x config-object API), registered in the module
  `ToolId`/`TOOL_IDS` and the shared `TOOL_ID_SCHEMA`, dispatched through the same
  single-workflow-origin `dispatchTool` path as every other write tool (ADR-0011).
  The input takes `kind: 'skill' | 'check' | 'save'` (default `skill`) with `skill` /
  `ability`, the same vocabulary as the GM roll-request card, so the glasses can answer a
  request with `rollSkill`, `rollAbilityCheck` or `rollSavingThrow`. `TOOL_ID_SCHEMA` also
  gains the missing `end-turn`.

### Patch Changes

- 184f172: Fix every write-path handler that called `activity.use({ configure: false, ... })`
  with the dialog-suppression flag in the WRONG (usage) argument. dnd5e 5.x
  `Activity#use(usage, dialog, message)` reads `configure` from the **dialog (2nd)**
  argument and defaults it to `true` (INV-2: foundryvtt/dnd5e
  `module/documents/activity/mixin.mjs` — `if (dialogConfig.configure && …)`), so the
  configuration dialog stayed enabled and `activity.use` awaited a dialog no one can
  answer from the glasses → every spell cast / item use / attack hung until the
  invoke timed out (~10 s). Verified live: cast-spell timed out; skill-check (which
  already used the 2nd arg) worked.

  Corrected `cast-spell`, `use-item`, `cast-shield`, `cast-counterspell`,
  `weapon-attack`, and `opportunity-attack` to `use(usage, { configure: false }[, message])`
  (opportunity-attack's `opportunityAttack` chat flag moved to its proper message arg).
  Widened the `Activity#use` type to the real 3-arg signature. Tests updated to assert
  the corrected call shape (regression).

- fbb9f83: Stop the audit-log write from stalling tool dispatch. `dispatchTool` awaits
  `writeAuditLog` before returning its result. On a player executor
  `ChatMessage.create` can hang indefinitely — observed live: a skill roll executed (its
  card appeared in Foundry) yet the glasses invoke still timed out because the audit write
  never resolved. `writeAuditLog` now bounds the create with `AUDIT_WRITE_TIMEOUT_MS`
  (2.5 s, well under the ~10 s invoke timeout), so a hung audit write resolves best-effort
  instead of stalling the action. Regression test added.
- 0ce4322: Stop reading the deprecated dnd5e `SpellData#preparation.{mode,prepared}` getters
  in `extractSpellbook` (they logged a compatibility-warning flood on every
  character snapshot for any spellcaster on dnd5e 5.1+). Now read the new top-level
  `SpellData#method` / `SpellData#prepared` fields, falling back to the legacy
  `preparation` object only for dnd5e < 5.1. No behavior change to the emitted
  spellbook; removes the console-warning spam.
  dnd5e 5.3 `prepared` is a number (0 unprepared, 1 prepared, 2 always): a spell counts as
  prepared when `prepared >= 1` (or it is a cantrip / innate / at-will) and as always
  prepared when `prepared === 2` (or innate); a legacy boolean is still accepted.
- 448a56c: Fix character snapshots being silently dropped for any actor with no temporary HP.
  dnd5e leaves `hp.temp` as `null` (not 0) when there is no temp HP; character-reader
  passed it through as `tempHp: null`, failing `CharacterSnapshotSchema`
  (`tempHp: number().nonnegative()`), so the snapshot never reached the glasses → empty
  sheet. Coerced to 0.
- 7f37b5f: Release CD now version-stamps the Foundry esmodule and stylesheet filenames
  (`dist/module.js` → `dist/module-<version>.js`, `styles/pair-g2.css` →
  `styles/pair-g2-<version>.css`) and points `module.json` `esmodules`/`styles` at them.
  Every release also attaches `evenfoundryvtt.ehpk` (packed from the same `g2/` bundle,
  `app.json` version synced from the g2-app package).

  The entry-point URL was stable across releases, so a CDN/browser HTTP cache
  keyed on `modules/evenfoundryvtt/dist/module.js` kept serving the OLD bundle even
  after `module.json`'s version bumped — Foundry reported the new version while still
  executing stale code (v0.1.49 spell casts kept hanging with the pre-fix handler
  despite the fix shipping in the artifact). A per-version filename guarantees a unique
  URL no cache can serve stale. The committed `module.json` keeps `dist/module.js` for
  local dev; the renames happen only in the release artifact.

- Updated dependencies [ff883b1]
- Updated dependencies [1e3e055]
- Updated dependencies [1e3e055]
- Updated dependencies [a823240]
  - @evf/shared-protocol@0.3.0

## 0.1.47

### Patch Changes

- Tokens no longer expire — campaign-long bearers (operator request). The 24h TTL is
  what made yesterday's token expire mid-session. New bearers (GM-direct, GM-ingested, or
  a player's self-service flag) are now minted with a far-future sentinel `expiresAt`
  (`NO_EXPIRY_MS`), so every `expiresAt > now` validation/push check treats them as
  never-expiring with no special-casing. Crucially, the rotation scheduler no longer
  rotates a non-expiring bearer (rotating it would change the token the player already
  pasted, defeating the purpose). The pair modal shows "Never expires (campaign-long)"
  with no countdown instead of a TTL. Legacy finite tokens still validate/rotate normally
  until they age out.

## 0.1.46

### Patch Changes

- A non-GM PLAYER can now pair and roll STANDALONE — no GM client required — and the
  pairing modal is fixed. The old model wrote a per-user `pendingPair` flag that a GM
  client had to ingest into the world `bearerRegistry`; a player alone (no GM online)
  was stranded — the token never reached the registry/bridge, so `boundUserId` was null
  and every skill check / attack / spell timed out. But a non-GM literally cannot write
  the world registry, so "pair as GM" was the only workaround — exactly what a player
  doesn't want.
  - **The `pendingPair` flag is now a first-class, self-authenticated bearer.** Only the
    owning user can write their own flag, so the token→user binding is trustworthy
    without a GM. `validateBearer` and `readBearerRegistry` (the bridge push) both
    resolve flag tokens, deduped registry-first, so a player's token routes + authorizes
    immediately. The module re-emits on `updateUser` so a mint reaches the bridge at once.
    A GM that later ingests the flag simply upgrades it to the persistent registry.
  - **PairModal fixes (from the user's screenshot):** the flag shows as a live `active`
    device with a real `createdAt+24h` countdown (no more "Awaiting connection…" / the
    literal "{time}" placeholder / "No devices paired" shown beside a token). Revoking a
    player device deletes the user's own flag via `unsetFlag` (works without GM, updates
    live — fixes "revoke only works after reopening"). The reveal toggle now flips inline
    `display` instead of a `.evf-hidden` CSS class that did nothing (the module ships no
    stylesheet) — so the access-token field no longer shows the masked dots AND the plain
    token at the same time.

## 0.1.45

### Patch Changes

- Pairing workflow rework — fixes "the generated token never works" and "the modal
  doesn't update dynamically".
  - **GM generates DIRECTLY into the registry.** Previously the PairModal ALWAYS wrote a
    per-user `pendingPair` flag (even for a GM), which then had to be ingested by a GM
    client to reach the world `bearerRegistry`. For an operator who IS the GM but plays
    on a non-GM user — or any setup where no GM client ingests — the token stayed a flag,
    never reached `listBearers()` / the bridge, and the glasses tap timed out
    (`boundUserId` null). Now a GM mint calls `generateBearer` directly → the token is a
    LIVE registry bearer immediately; only a genuine non-GM player uses the flag path.
  - **Modal auto-updates on registry change.** The open PairModal now listens for the
    `bearerRegistry` setting change and re-renders, so a non-GM's `pairing-in-progress`
    flips to `active` the instant a GM ingests it, and revokes/rotations reflect live —
    no more close-and-reopen.
  - **Registry changes re-emit to the bridge at once.** A new `updateSetting` hook
    re-pushes the bearer registry whenever it changes (generate / ingest / revoke /
    rotate), so a freshly-generated token is recognised within one round-trip instead of
    waiting up to a full heartbeat. Also defaults a first pairing's alias to a non-empty
    `'G2'` (empty aliases otherwise fail the bridge schema and drop the whole push).

## 0.1.44

### Patch Changes

- (g2-app) WS reconnect no longer strands the outbound channel — fixes the glasses tap
  silently failing to reach Foundry after any WS drop (e.g. a bridge restart). The
  reconnect path called `performCapabilityHandshake` on a freshly-created socket that was
  still in CONNECTING; the handshake `.send()`s immediately and throws on a non-OPEN
  socket, so every reconnect attempt failed, the bridge idle-timed-out the connection
  (close 4400), the backoff looped forever, and the `WsSender` was never swapped onto a
  live socket — so `tool.invoke` writes (skill check / attack / spell) vanished until a
  full app reload. The reconnect now awaits the socket's `open` before handshaking
  (mirroring boot's `awaitWsOpen`), so it reconnects cleanly, swaps the sender, and taps
  reach Foundry again. Verified live: after a bridge restart the sim re-handshakes with
  zero idle timeouts and a tapped skill's `tool.invoke` is received by the bridge.

## 0.1.43

### Patch Changes

- Skill rolls now actually fire in Foundry (three real bugs fixed end-to-end):
  - **Bearer-registry poisoning → routing dead for non-GM players.** A self-minted
    bearer may carry an empty `alias`, but the bridge's `BearerRegistryEntrySchema`
    requires `alias` min(1); since `bearers` is an array, ONE empty-alias entry failed
    the WHOLE snapshot's validation and the bridge silently dropped the entire registry
    push. With an empty bearer cache the bridge resolved `tool.invoke` `boundUserId` to
    null, so a non-GM player's owner-scoped poll never drained their own skill check /
    attack / spell (and there is no GM-fallback for a non-GM). The reader now coerces an
    empty/missing alias to a placeholder before emitting (alias is a display-only label),
    and the bridge handler defensively does the same — one unlabeled bearer can no longer
    strand routing for everyone.
  - **Skill roll blocked on a configuration dialog.** `skill-check` called
    `actor.rollSkill({...})` without suppressing the dnd5e roll-config dialog. Driven
    headlessly by the poller, that dialog never gets confirmed, the awaiting bridge
    Promise times out, and the glasses tap appears to do nothing. Now passes
    `dialog: { configure: false }` to fast-forward (matching how every `activity.use()`
    handler already suppresses its dialog).
  - (g2-app) **Skills panel didn't scroll.** The canvas Abilità list rendered all 18
    skills from the top with no windowing, so the cursor and every skill past the 9th
    scrolled off-screen and were unreachable. It now windows to follow the cursor and
    clamps down-scroll at the last skill (inventory/spellbook already windowed correctly).

## 0.1.42

### Patch Changes

- Bridge-restart self-heal (fixes a non-GM player being stranded after a bridge
  restart). Two bridge caches only repopulate on discrete events and go cold when the
  bridge (re)starts after a client's `ready`: the bearer registry (re-pushed on
  ready / bearer change / self-pair) and the per-actor character snapshot (pushed only
  on `updateActor`). A cold bearer cache makes `tool.invoke` routing resolve
  `boundUserId` to null — and since a non-GM has no GM-fallback drain, their own skill
  check / attack / spell silently times out; a cold snapshot cache leaves the glasses
  sheet / skills panel empty, so an interactive tap no-ops. A new leader-gated
  heartbeat (same cadence as the existing settings/roster heartbeats) re-emits BOTH the
  bearer registry and every player character's full snapshot, so a bridge restart
  self-heals within ~10s with no Foundry reload and no actor "nudge". Best-effort;
  never throws into the timer.

## 0.1.41

### Patch Changes

- Write channel resilience: the tool-invocation poller now performs a GM-fallback
  unfiltered drain in addition to the owner-scoped poll. When the bridge cannot route
  a queued write to a bound user — `boundUserId === null`, e.g. its bearer-registry
  cache went cold after a restart (the registry is only pushed on Foundry `ready`) —
  the request previously sat unrouted until it timed out, so skill checks / attacks /
  spells silently did nothing. A GM client now also drains the unfiltered slice and
  executes those orphaned (and genuinely global) requests. This is ADR-0014-safe: the
  per-actor write authz (`dispatchToolAuthorized` → `validateBearer` against Foundry's
  authoritative local registry) still gates execution by the request's own bearer, so a
  GM executing here cannot act as an actor the bearer does not own.

## 0.1.40

### Minor Changes

- Player-owned write execution (ADR-0011 Amendment 2): the tool-invocation poller
  is no longer GM-gated. Each client polls for ITS OWN user's invocations
  (`GET /internal/tool-requests?userId=<game.user.id>`) and executes them, so a
  PLAYER rolls their own actor's skill check / attack / spell **without a GM
  online**. The bridge routes each queued write to the bearer's bound user; the
  per-actor write authz (ADR-0014) is unchanged (the acting actor must be owned by
  the bearer's user, and the executing client IS that user).

## 0.1.39

### Minor Changes

- Phase-8 write channel: write tools now actually EXECUTE in Foundry. Previously
  the bridge could not reach Foundry for writes (its dispatch was a stub), so
  `tool.invoke` envelopes (cast-spell / use-item / skill-check) were dropped. A
  GM-gated poller now drains the bridge's tool-invocation queue
  (`GET /internal/tool-requests`), runs each invocation through the authoritative
  write path, and POSTs the result back (`POST /internal/tool-result`). Per-actor
  write authorization (ADR-0014) is enforced by a single shared
  `dispatchToolAuthorized` gate used by BOTH the socketlib adapter and the new
  poller — the acting `actor_id` must be owned by the bearer's bound user. No new
  socketlib handler (count stays 17). Requires a GM client online (ADR-0011).

### Patch Changes

- New `skill-check` write tool: rolls a skill check via `actor.rollSkill(...)` (as
  if clicking the skill button on the Foundry sheet). Wired to the g2-app
  interactive Skill panel + Quick Action `[K]` entry.
- Stop reading the deprecated dnd5e `SpellData#preparation.{mode,prepared}` getters
  in `extractSpellbook` (read `system.method`/`system.prepared` on 5.1+; fall back
  to `preparation` only for < 5.1). Removes the per-spell deprecation-warning flood.

## 0.1.38

### Patch Changes

- Fix: character snapshots were silently dropped by the bridge for any actor with
  NO temporary HP. dnd5e leaves `actor.system.attributes.hp.temp` as `null` (not 0)
  when there is no temp HP; character-reader passed it straight through as
  `tempHp: null`, which fails the bridge's `CharacterSnapshotSchema`
  (`tempHp: number().nonnegative()`). The bridge still answers `200` to the
  `/internal/delta` POST but never caches the snapshot, so `GET /v1/character/:id`
  returns `404` and the glasses sheet/HUD stay empty. Now coerced to `0`. The
  "active" character (whose temp HP is often set) worked, masking the bug.

## 0.1.37

### Patch Changes

- PairModal UX: the "active" pairing state now shows an explicit **"Generate new
  token"** button (mints a fresh bearer bound to the current user). Previously the
  active state offered only "Revoke", so there was no obvious way to re-pair or
  rotate without first revoking — confusing. Removed the now-dead
  `evf.pair.user.select_label` i18n string left over from the user-picker dropdown.

## 0.1.36

### Minor Changes

- Self-service device pairing: every Foundry user can mint their OWN G2 bearer
  token, bound to their own authenticated identity, with no manual GM action. The
  pair menu is no longer GM-restricted and the user-picker dropdown is removed —
  you pair only your own device. Secure by construction (ADR-0014): a user writes
  a `pendingPair` flag (carrying a client-generated token) on their OWN User
  document — only that user can write their own user flags — and a GM client
  auto-ingests it into the world-scope bearer registry, binding the token to the
  user the flag belongs to (never a client-asserted id), then pushes it to the
  bridge. socketlib is deliberately NOT used (it cannot authenticate the caller).
  No new socketlib handler (count stays 17). A GM client must be online to
  finalize a token (auto-ingested; world-scope writes are GM-only).

## 0.1.35

### Minor Changes

- ADR-0015 §C browser-capture: show a player's REAL view by capturing from their
  already-open Foundry browser — no headless re-login (which The Forge blocks by
  binding a session to its account's user). The module now polls the bridge
  (`/internal/stream-request`) for the requested actor and elects the actor's
  ACTIVE, CONSENTING, NON-GM owner as the stream leader; that client captures its
  own vision/fog/lighting directly. If no consenting owner is online, the default
  GM-wins election still applies (the map is never blank). Pairs with the bridge's
  `EVF_PLAYER_VIEW_HEADLESS=0` default (headless becomes a self-hosted-only fallback).

## 0.1.34

### Patch Changes

- ADR-0015 §C (BUG-4): roster heartbeat. The character-list reader emitted
  `r1.characters.available` only on `ready` + actor CRUD hooks, so after a bridge
  (re)start or stream-leadership migration the bridge `CharacterListCache` went
  cold until an actor changed — breaking the g2-app PC selector (`GET /v1/characters`)
  and the actor player-view (`actorId → userName` resolution → `unavailable`). The
  stream leader now re-publishes the roster on the same 10s cadence as the
  display-settings heartbeat, keeping the cache warm. Leader-gated; best-effort.

## 0.1.15

### Minor Changes

- Quick Task 260611-e71: frame_png wire format — greyscale lossless PNG (~1-5 KB vs ~884 KB RGBA).
  - `canvas-extractor.ts` now emits ONLY `frame_png` envelopes (never `frame_pixels`).
  - PNG encode via `UPNG.encode([rgbaLuma.buffer], w, h, 0, undefined, true)` (ctype=2 RGB, exact luma roundtrip, ~100–700× smaller than frame_pixels).
  - Identical-frame skip: FNV-1a 32-bit luma hash — no POST when content unchanged.
  - Leading+trailing hook throttle (THROTTLE_MS=200 ms): continuous canvasPan emits ~5 fps.
  - Live `captureIntervalMs` world setting (default 250 ms, range 100–5000 ms, step 50 ms) via TICK_MS=100 ms poll — DM can change cadence without module reload.

## 0.1.4

### Patch Changes

- e5b4a3f: Fix the "Pair Device" dialog crashing on Foundry v13+ with _"PairModal … is not renderable
  because it does not implement \_renderHTML and \_replaceHTML"_. `PairModal` mixed v1 `Application`
  patterns (`defaultOptions.template`, `getData`, `_activateListeners`) onto the abstract
  `ApplicationV2` base. Converted it to the real v13 API: `HandlebarsApplicationMixin(ApplicationV2)`
  - `static DEFAULT_OPTIONS`/`PARTS`, `_prepareContext()`, `_onRender()` (reads `this.element`),
    and `render({ force: true })`. The hand-rolled `foundry.applications.api` type declaration gained
    `HandlebarsApplicationMixin` + the v13 ApplicationV2 surface.

## 0.1.3

### Patch Changes

- 68deaf8: Distribution re-release: bundle the updated g2-app (Even Hub app icon + manifest `description` +
  dev-mode docs) into the release assets. No module source change — the foundry-module release is the
  distribution anchor that re-packages `g2-app-dist.zip` + the submission-ready `evenfoundryvtt.ehpk`
  (now carrying the icon + description) and attaches them to the GitHub Release.

## 0.1.2

### Patch Changes

- 2ac3fbd: Add `readme`, `manual`, `bugs`, and `changelog` links to `module.json` so the Foundry
  package listing surfaces the GitHub README, the showcase guide
  (`https://aiacos.github.io/EvenFoundryVTT/showcase/`), the issue tracker, and the
  releases changelog. (CI-only, no package change: the tagged-release CD now also packs
  and attaches the submission-ready Even Hub `evenfoundryvtt.ehpk` as a permanent GitHub
  Release asset, and `release.yml` gains `actions: write` so the tagged release auto-builds
  without a manual `workflow_dispatch`.)

## 0.1.1

### Patch Changes

- Updated dependencies [36aea7f]
  - @evf/shared-protocol@0.2.0

## 0.1.0

### Minor Changes

- 498c01f: Phase 2 Wave 0: module skeleton, module.json, settings panel, locale catalogs (EN + IT).

  Bootstraps `packages/foundry-module` from placeholder to a buildable Foundry module:

  - `module.json` with relationships.requires (socketlib, midi-qol, dnd5e), socket:true
  - tsup ESM build pipeline → `dist/module.js`
  - `src/module.ts`: MODULE_ID export, Hooks.once("init") bootstrap
  - `src/settings.ts`: registerSettings(), PairModalStub, detectedLocale (I18N-01)
  - `lang/en.json` + `lang/it.json`: 24 UI-A i18n keys (evf.pair._ + evf.settings._)
  - 10 unit tests, coverage ≥80%

- 7f5d0d1: Phase 2 Plan 05: Reader API + Foundry hooks + delta emitter

  - **@evf/shared-protocol**: Add Zod `strictObject` payload schemas for `CharacterSnapshot`, `CombatSnapshot`, `SceneViewport`, `EventLogEntry`, and `EventLogResponse`; re-export all from package index
  - **@evf/foundry-module**: Add `RingBuffer<T>` (200-entry, oldest-evict), character/combat/scene/event-log readers, `registerHookSubscribers()` for 5 Foundry hooks (updateActor, updateCombat, canvasReady, controlToken, createChatMessage, targetToken), `bridgeDeltaEmitter` fire-and-forget POST to bridge `/internal/delta`, extended socketlib GM handlers for all 5 snapshot reads
  - **@evf/bridge**: Add REST routes `GET /v1/character/:actorId`, `GET /v1/combat/current`, `GET /v1/scene/viewport`, `GET /v1/events`, `GET /v1/characters`; `POST /internal/delta` (EVF_INTERNAL_SECRET auth); `DeltaEmitter` WS fanout with capability routing and replay buffer integration

### Patch Changes

- 6959c54: Implement ADR-0003 Tool Registry: 7 Zod-typed tools in @evf/shared-protocol (cast_spell, weapon_attack, use_item, skill_check, move_token, place_template, set_targets), GET /v1/tools returns full entries with Zod 4 native .toJSONSchema(), POST /v1/tools/:name dispatches via stub returning phase-07-pending (write path lands in Phase 07 per D-15). Foundry-module socketlib-handlers gains 7 stub registrations for Phase 07 wiring.
- b516ab6: Forward weapon-attack `advantage` + weapon/spell `targets` to the dnd5e workflow via `MidiQOL.completeActivityUse` when present; honest single `console.warn` (no behavior change, no double-roll) when MidiQOL is absent.

  FIX-B + FIX-C: both protocol fields previously passed Zod validation but reached a dead end — neither write-path handler read them, so they had zero effect on the actual roll. This wires them through a MidiQOL capability split:

  - **MidiQOL present** (`typeof MidiQOL !== 'undefined' && game.modules.get('midi-qol')?.active`): `weapon-attack` forwards `midiOptions.targetUuids` + `advantage`/`disadvantage` (preserving the `i===0` Extra-Attack action economy and multi-attack progress emit); `cast-spell` forwards `midiOptions.targetUuids` merged with the spell slot override (concentration-conflict pre-check still runs first).
  - **MidiQOL absent**: behavior is byte-identical to today's `activity.use` — NO `rollAttack`, NO roll hook, NO `game.user.targets` mutation, no double-execution. A single honest `console.warn` surfaces that advantage/target auto-application requires MidiQOL.

  Backward-compat: `advantage='normal'` + empty `targets` is unchanged. No new public API surface — schema fields were already public; this only wires them into the workflow.

- 1f3f2bf: fix(foundry-module): combat-action-tracker reads `flags.evf.audit.tool` not `audit.toolId`

  The `createChatMessage` hook read `audit.toolId`, which `writeAuditLog`/`dispatchTool`
  never write (the real `AuditEntry` field is `tool`). The read was always `undefined`,
  short-circuiting before any action-economy `emit` — dead code per INV-4. Reading
  `audit.tool` (matching the sibling `action-result-watcher`) revives production
  action-economy tracking. Added a CAT-REGRESSION guard pinning the wire-shape field name.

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
- Updated dependencies [c80d16f]
  - @evf/shared-protocol@0.1.0
