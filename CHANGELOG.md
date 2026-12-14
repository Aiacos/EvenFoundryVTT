# 📝 Changelog

One line per user-visible change, newest first, each with its reference (PR, ADR, spec). Package
details: Changesets changelogs of [foundry-module](packages/foundry-module/CHANGELOG.md),
[g2-app](packages/g2-app/CHANGELOG.md), [shared-protocol](packages/shared-protocol/CHANGELOG.md).
Design history: [Specs.md changelog](Specs.md). Rules: [CLAUDE.md P12](CLAUDE.md).

## 🚀 Unreleased

- [x] A development relay on this machine (`ws://127.0.0.1…`) pairs with the QR again: the
      permanent link shows only with **Collegamento** = **Tailscale** —
      [`PairG2App.ts`](packages/foundry-module/src/direct/PairG2App.ts)
- [x] CI runs on the pinned `ubuntu-24.04` image: `ubuntu-latest` moved to 26.04, where the
      pinned Playwright cannot install Chromium — [`ci.yml`](.github/workflows/ci.yml)
- [x] Simpler setup: one **Collegamento** setting (Standard · Tailscale · Sviluppo locale ·
      Personalizzato) instead of two addresses, an **«Occhiali G2»** button under the Players
      list, a hint on first load, «Usa Tailscale» on a `*.ts.net` Foundry —
      [ADR-0022](docs/architecture/0022-simple-setup.md), [specs/006](specs/006-simple-setup/spec.md)
- [x] `pnpm start`: one menu for every developer flow, with `foundry` (browser view with your
      Foundry) and `hub` (relay inside a tailnet); `pnpm wizard` is now `pnpm start` —
      [`wizard.sh`](scripts/wizard.sh)
- [x] Preview channel: a pull request labelled `preview` can be installed from a manifest URL,
      with the app of the same commit — [`preview.yml`](.github/workflows/preview.yml)
- [x] Repository cleanup: Spec Kit folders of superseded architectures (`specs/001…003`), a
      dead reader function, a duplicate test file and obsolete v0.3 upgrade notes removed;
      internal-only symbols no longer exported — [ADR-0022](docs/architecture/0022-simple-setup.md)
- [x] Browser view: «Apri la vista occhiali nel browser» shows sheet, map and menus in a browser
      tab at the same time as the glasses (keyboard ↑ ↓ Invio Esc); `?demo=…&view=1` for the demo
      scenes — [ADR-0021](docs/architecture/0021-browser-view-of-the-hud.md), [specs/005](specs/005-browser-view/spec.md)
- [x] Tailnet link: with a Tailscale relay address the pairing window shows a link (hub + your user
      name) that never expires — no QR, no code — [ADR-0020 Amendment 1](docs/architecture/0020-project-tailnet-replaces-relay.md), [runbook](docs/runbook.md)
- [x] Live chat lines reach the glasses' log (they were dropped: wrong message shape) —
      [`projector.ts`](packages/foundry-module/src/direct/projector.ts) (PJ-23, PJ-23b)
- [x] Spell slots, class resources, item uses and conditions update on the glasses as they change;
      the tracker clears when the encounter ends and follows roster changes —
      [`hook-subscribers.ts`](packages/foundry-module/src/readers/hook-subscribers.ts), [`projector.ts`](packages/foundry-module/src/direct/projector.ts) (PJ-24b)
- [x] Glasses menus: the cursor stays on the same entry when the list changes under it; a roll
      request is no longer lost behind a reaction prompt —
      [`state-machine.ts`](packages/g2-app/src/hud/input/state-machine.ts)
- [x] Phone: «Annulla» with nothing pending keeps the pairing; «Pausa» survives a phone unlock; late
      or replayed updates are dropped — [`session.ts`](packages/g2-app/src/direct/session.ts)
- [x] Map with many tokens no longer re-decodes its pictures on every frame (cache 64 → 192) —
      [`image.ts`](packages/g2-app/src/hud/map-art/image.ts), [perf audit](docs/perf/glasses-audit-2026-12-07.md)
- [x] Pairing window: a failing start shows «Riprova» once instead of looping; an `https://` relay
      address is accepted — [`PairG2App.ts`](packages/foundry-module/src/direct/PairG2App.ts) (PA-13b)
- [x] Audit messages carry no device-supplied text in their HTML; an enemy's concentration stays
      with the GM; level-0 characters and not-started encounters no longer drop the snapshot —
      [`audit-log.ts`](packages/foundry-module/src/write-path/audit-log.ts), [`combat-reader.ts`](packages/foundry-module/src/readers/combat-reader.ts)
- [x] Constitution v1.4.1: `STATUS.md`, web-surface toolkit, Spec Kit retired —
      [CONSTITUTION.md](docs/architecture/CONSTITUTION.md)
- [x] Glasses reaction prompt: reaction type and seconds left in the title, only the weapon per row,
      header chip «▲ REAZIONE», a reflex ●● in the first second is ignored —
      [`state-machine.ts`](packages/g2-app/src/hud/input/state-machine.ts), [ADR-0012](docs/architecture/0012-r1-gesture-model-overscroll-exit-lifecycle.md)
- [x] Glasses failure screens: the cause is the headline, the stuck step is marked ✗ and the remedy
      replaces the progress bar; unknown names never print «-» —
      [`fullscreen.ts`](packages/g2-app/src/hud/zones/fullscreen.ts)
- [x] Glasses lists: ▲ / ▼ on the edge rows when the list goes on, position in an empty title;
      «Vantaggio» one tap away in Actions — [`context.ts`](packages/g2-app/src/hud/text/context.ts), [`entries.ts`](packages/g2-app/src/hud/input/entries.ts)
- [x] Glasses result «d20 16 +6 = 22 · COLPITO» with action → target in the title; enemy health in
      the target list; death saves say what is left; whole condition chips —
      [`context.ts`](packages/g2-app/src/hud/text/context.ts), [`header.ts`](packages/g2-app/src/hud/zones/header.ts)
- [x] Glasses offline: frozen zones dimmed to 30 % under a «■ CONGELATO» chip; «Occhiali usati da
      un'altra app» — [`view.ts`](packages/g2-app/src/hud/view.ts), [`i18n.ts`](packages/g2-app/src/hud/i18n.ts)
- [x] Phone page: «In attesa di Foundry…» step with the code countdown and «Annulla» instead of an
      offline page; calm «Tutto ok» summary, recovery first with one primary, «Preferenze»
      disclosure, «Pausa» / «Riprendi» (no more «Disconnetti»), confirmed «Dimentica associazione»,
      live 4-4-4-4 code grouping, WCAG AA contrast, 44 px targets and linked errors —
      [`phone-page.ts`](packages/g2-app/src/phone/phone-page.ts), [`phone.css`](packages/g2-app/src/phone/phone.css)
- [x] The character portrait finally shows on the glasses (sent as a picture, not a Foundry path the
      phone cannot load) — [`projector.ts`](packages/foundry-module/src/direct/projector.ts), [`session.ts`](packages/g2-app/src/direct/session.ts)
- [x] The glasses' combat tracker hides hidden combatants and enemy HP/AC; pushes stop when the
      tab loses the character; a GM tab never shows its whispers on a player's glasses —
      [`combat-reader.ts`](packages/foundry-module/src/readers/combat-reader.ts), [`ownership.ts`](packages/foundry-module/src/direct/ownership.ts)
- [x] Ownership follows Foundry's permission test (an explicit lower level beats an OWNER default) —
      [`ownership.ts`](packages/foundry-module/src/direct/ownership.ts)
- [x] A device moves only its own token and drops only its concentration —
      [`move-token.ts`](packages/foundry-module/src/write-path/handlers/move-token.ts), [`drop-concentration.ts`](packages/foundry-module/src/write-path/handlers/drop-concentration.ts)
- [x] A replayed action no longer resets the player's targets; pending template placements are
      bounded — [`tool-registry.ts`](packages/foundry-module/src/write-path/tool-registry.ts), [`place-template.ts`](packages/foundry-module/src/write-path/handlers/place-template.ts)
- [x] Map re-sent only when it changed (other scenes' hooks ignored); character snapshots only for
      projected actors; pictures encoded 4 at a time without stalling requests —
      [`projector.ts`](packages/foundry-module/src/direct/projector.ts), [`map-assets.ts`](packages/foundry-module/src/direct/map-assets.ts)
- [x] A tab waiting for the projector lock dials the current room; a QR expiring mid-rotation no
      longer forgets the new pairing — [`projector.ts`](packages/foundry-module/src/direct/projector.ts)
- [x] Glasses HUD over BLE: no duplicate send of a tile already in flight, 100 ms image gap from the
      end of the previous send, a timed-out bridge call no longer overlaps the next one —
      [`zone-sender.ts`](packages/g2-app/src/hud/zones/zone-sender.ts), [`bridge-queue.ts`](packages/g2-app/src/hud/bridge-queue.ts)
- [x] Glasses HUD: one slow page placement no longer drops the sheet for the full-screen fallback for
      the whole session; HUD paused while the app is in the background —
      [`index.ts`](packages/g2-app/src/hud/index.ts), [ADR-0012](docs/architecture/0012-r1-gesture-model-overscroll-exit-lifecycle.md)
- [x] Phone settings (language, map) survive a wiped WebView storage: mirrored into the Even Hub SDK
      store like the pairing — [`settings.ts`](packages/g2-app/src/direct/settings.ts)
- [x] A sealed action re-sent by the relay can no longer run twice; scene pictures too big for a
      relay frame fall back to the schematic map instead of looping the projector — [`SECURITY.md`](SECURITY.md)
- [x] Glasses → Foundry frames keep their order (two quick actions could arrive swapped) —
      [`session.ts`](packages/g2-app/src/direct/session.ts)
- [x] Constitution v1.3.0: 15 principles (new P13 architecture, P14 pre-commit checks, P15 plugins &
      skills); every commit now runs Biome + typecheck + related tests —
      [constitution](docs/architecture/CONSTITUTION.md), [CLAUDE.md](CLAUDE.md), [`.husky/pre-commit`](.husky/pre-commit)
- [x] «Scansiona QR» measured on 840 simulated phone photos of the real Foundry QR: centred-crop
      decode steps (+18 photos, none lost), camera result read leniently (the SDK dropped partial
      host answers), 120 s camera timeout, `<img>` fallback for HEIC, photo size/type in the error;
      Foundry «Ingrandisci QR» (QR about 2× larger: ~40 % → ~90 % reads from 30 cm) —
      [`qr-scan.ts`](packages/g2-app/src/phone/qr-scan.ts), [`PairG2App.ts`](packages/foundry-module/src/direct/PairG2App.ts)

- [x] Pairing works on plain-http pages too (phone on `http://<LAN-IP>`, Foundry on `http://192.168…`):
      audited `@noble` crypto fallback when WebCrypto is hidden, same bytes on the wire —
      [ADR-0019 Amd 2](docs/architecture/0019-relay-pairing-player-projector.md), [`crypto.ts`](packages/shared-protocol/src/direct/crypto.ts)
- [x] Reopening an already-used QR/link no longer breaks a working pairing («Codice già usato su
      questo telefono»); an unanswered code is cleared after 5 min with a notice —
      [`credentials.ts`](packages/g2-app/src/direct/credentials.ts), [ADR-0019 Amd 2](docs/architecture/0019-relay-pairing-player-projector.md)
- [x] Phone: «Collega di nuovo» card on the Connection page, boot line `app · secure · crypto · link · relay`,
      precise pairing errors; the link is read on `hashchange`, from `?c=` and in any case; legacy `#evf=` named —
      [`phone-page.ts`](packages/g2-app/src/phone/phone-page.ts)
- [x] Glasses + phone: new states «Codice in attesa di Foundry», «Personaggio non disponibile», «Presi da
      un'altra app», S10 «NESSUNA RISPOSTA AL CODICE» (+ `?demo=` scenarios) —
      [`session.ts`](packages/g2-app/src/direct/session.ts)
- [x] Foundry: closing «Collega occhiali G2» keeps the QR (projector-owned expiry); live status under the
      QR; «Ripristina predefinito» for a non-default app page / relay (undo of the v0.3.0/0.3.1
      `dev:glasses` advice) — [`PairG2App.ts`](packages/foundry-module/src/direct/PairG2App.ts)
- [x] Foundry: «Annulla QR» kills a shown QR at once; reopening the window from the Players list
      keeps the QR of that character; each pairing stays on the relay it was made on —
      [`PairG2App.ts`](packages/foundry-module/src/direct/PairG2App.ts), [`pairing-store.ts`](packages/foundry-module/src/direct/pairing-store.ts)
- [x] Phone: the pairing link is read before it is stripped from the (live) address — every QR
      was «senza codice valido» in a real browser; spent codes stay spent after «Scollega» /
      «Dimentica associazione»; a link over an older pairing gives it back if unanswered;
      notices for a used / invalid / old link on P02 and P03 — [`credentials.ts`](packages/g2-app/src/direct/credentials.ts)
- [x] Glasses say `hello` again on a `peer-up` while connected (projector socket replaced: no
      frozen HUD); one failing inbound frame no longer blocks the next ones —
      [`session.ts`](packages/g2-app/src/direct/session.ts)
- [x] Pairing E2E in its own package (`packages/e2e`): real projector + real session + the built
      bundle in Chromium on `http://127.0.0.1` and `http://<LAN-IP>`, all against `wrangler dev`
      in CI — [`pairing.e2e.test.ts`](packages/e2e/src/pairing.e2e.test.ts)
- [x] Glasses: before any character arrives (code pending, character refused, Foundry closed at the
      first pairing) the full S11 screen names the cause instead of an empty dimmed sheet —
      [`screen.ts`](packages/g2-app/src/hud/screen.ts)
- [x] One full push per link and outgoing frames paced to 40/s: no relay 1008 after pairing on
      big scenes — [`relay-connection.ts`](packages/foundry-module/src/direct/relay-connection.ts)
- [x] `pnpm dev:glasses` tells v0.3.0/0.3.1 users to reset «Glasses app page (advanced)»; docs no
      longer point that setting at a LAN URL — [`scripts/wizard.sh`](scripts/wizard.sh), [runbook](docs/runbook.md)

## 📦 v0.3.2 — 2026-09-26

- [x] «Scansiona QR» reads photos of a screen far more reliably (1024 → 640 → 400 px ladder,
      native `BarcodeDetector` when present: 7/16 → 14/16 simulated photos) and explains a
      missing camera instead of doing nothing — [g2-app qr-scan](packages/g2-app/src/phone/qr-scan.ts)
- [x] The code field takes the whole pairing link too: no 24-character cap, no forced capitals
      — [g2-app phone page](packages/g2-app/src/phone/phone-page.ts)
- [x] `pnpm dev:glasses` prints the QR of the LAN app (`--code` pairs in one scan) —
      [scripts/wizard.sh](scripts/wizard.sh)

## 📦 v0.3.1 — 2026-09-26

- [x] Short pairing QR: only the code (`…/app/#c=<CODE>`, ~63 chars) — scannable by the Even
      Realities App and short enough to type — [ADR-0019 Amd 1](docs/architecture/0019-relay-pairing-player-projector.md)

## 📦 v0.3.0 — 2026-09-26 (spec v0.13.0)

- [x] Relay pairing: one QR or code, no GM, no Foundry login on the phone; «Collega occhiali G2»
      via right-click on your name or Alt+G — [PR #60](https://github.com/Aiacos/EvenFoundryVTT/pull/60),
      [ADR-0019](docs/architecture/0019-relay-pairing-player-projector.md)
- [x] Glasses app on Even Hub («Scansiona QR» with the phone camera) and GitHub Pages `/app/`;
      no longer inside the module zip — [PR #60](https://github.com/Aiacos/EvenFoundryVTT/pull/60)
- [x] Map art from The Forge CDN now shows on the glasses — [PR #60](https://github.com/Aiacos/EvenFoundryVTT/pull/60)
- [x] Migration note for players: pair the glasses again once; old "(G2)" users can be deleted —
      [release notes](https://github.com/Aiacos/EvenFoundryVTT/releases/tag/v0.3.0)

## 📦 v0.2.2 — 2026-09-24

- [x] The Forge login wall reported clearly instead of raw HTML — [release](https://github.com/Aiacos/EvenFoundryVTT/releases/tag/v0.2.2)

## 📦 v0.2.1 — 2026-09-24

- [x] `pnpm wizard` for one-command hardware tests; ordered projector sends — [release](https://github.com/Aiacos/EvenFoundryVTT/releases/tag/v0.2.1)

## 📦 v0.2.0 — 2026-09-24

- [x] Direct Foundry → G2 streaming, D&D-sheet HUD, bridge and Docker removed —
      [release](https://github.com/Aiacos/EvenFoundryVTT/releases/tag/v0.2.0), [ADR-0016](docs/architecture/0016-direct-foundry-streaming.md)

## 📦 Earlier

- [x] Bridge era up to `v0.1.55` — [releases](https://github.com/Aiacos/EvenFoundryVTT/releases?q=v0.1)
