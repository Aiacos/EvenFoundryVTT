# ✅ TODO

Open work only, as checkable items. Every item links where it comes from (spec task, ADR,
issue, PR or file) — see [CLAUDE.md P12](CLAUDE.md). Tick it in the commit that finishes it; when
the release ships, move the line to [CHANGELOG.md](CHANGELOG.md) and delete it here.

## 🔐 Maintainer — one-time setup (relay pairing, ADR-0019)

- [x] Cloudflare: relay deployed at `wss://evf-relay.evf-relay.workers.dev` (subdomain `evf-relay`,
      `validate:relay` GO, 2026-09-26) — [runbook §Relay and Pages](docs/runbook.md)
- [x] Repo secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` set 2026-09-26 (automatic redeploys; local copy in `~/.config/evenfoundryvtt/cloudflare.env`) —
      [`relay-deploy.yml`](.github/workflows/relay-deploy.yml)
- [x] Settings › Pages › Source = **GitHub Actions** (2026-09-26; `/app/` live) — [`pages.yml`](.github/workflows/pages.yml)
- [ ] Even Hub portal: upload the release `.ehpk`, beta group with the table's players, privacy URL
      `https://aiacos.github.io/EvenFoundryVTT/privacy.html` — [docs/release/evenhub.md](docs/release/evenhub.md)
- [ ] Enable GitHub private vulnerability reporting (Settings › Security) — [SECURITY.md](SECURITY.md)
- [x] Merge PR [#60](https://github.com/Aiacos/EvenFoundryVTT/pull/60) — released as module
      [v0.3.0](https://github.com/Aiacos/EvenFoundryVTT/releases/tag/v0.3.0) (2026-09-26)
- [ ] Cloudflare API token: add permission **Account › Workers Scripts › Edit** (today it can read
      only — Relay Deploy fails with "No access to the specified resource") —
      [`relay-deploy.yml`](.github/workflows/relay-deploy.yml)

## 🚀 CI/CD

- [ ] `release.yml` should trigger `pages.yml` after a release, so `/app/` never lags the tag (the
      live Pages bundle said 0.4.1 with older code) — [`release.yml`](.github/workflows/release.yml),
      [`pages.yml`](.github/workflows/pages.yml)
- [ ] `sim:check`: a `#c=` start-up scenario (and a `hashchange`) — [`sim-check.ts`](packages/g2-app/scripts/sim-check.ts)

- [ ] Release `sync-merge`: the bot's sync PR CI stays *action_required* and the posted
      `quality-gates` check-run is not counted, so the merge is refused (v0.3.0 needed a manual
      run approval) — [`release.yml`](.github/workflows/release.yml) job `sync-merge`

## 🥽 Hardware UAT (defer-hardware gates)

- [ ] G2 — Beta build on iOS + Android: «Scansiona QR», play, lock 5 min, kill/reopen —
      [specs/004 T027](specs/004-relay-pairing/tasks.md)
- [ ] G1 — Forge private v14 game + self-hosted v13: «Relay ✓», pairing, map, action —
      [specs/004 T028](specs/004-relay-pairing/tasks.md)
- [ ] G3 — measure relay requests / GB-s for one real session — [specs/004 T029](specs/004-relay-pairing/tasks.md)
- [ ] 2×2 tile geometry + BLE map pacing on real G2 — [ADR-0005 status note](docs/architecture/0005-phase0-go-no-go.md)
- [ ] Even App developer «Scan QR»: does `#c=` (and `?query`) reach the page? A second scan: fresh page or
      only a `hashchange`? Does a relaunch reload the scanned URL? (boot line `link …`) —
      [ADR-0019 Amd 2](docs/architecture/0019-relay-pairing-player-projector.md)
- [ ] Secure context of the sideloaded Pages page and of the installed `.ehpk` on iOS + Android (boot line
      `secure yes/no · crypto …`) — [ADR-0019 Amd 2](docs/architecture/0019-relay-pairing-player-projector.md)
- [ ] Camera (`captureImageFromCamera`) on a sideloaded page and in the installed app: photo size / type
      shown in *Nessun QR nella foto (…)*; decode rate with «Ingrandisci QR» at 15–30 cm —
      [`qr-scan.ts`](packages/g2-app/src/phone/qr-scan.ts)
- [ ] The Forge v14: ESC/✕ on the pairing window, `wss` to the relay under Forge's CSP, pairing after
      window close — [specs/004 T028](specs/004-relay-pairing/tasks.md)

## 🔐 Pairing hardening (deferred from the ADR-0019 Amd 2 investigation)

- [ ] Browser guard (H8): treat the page as inside the Even App only once `flutter_inappwebview.callHandler`
      appears; outside it, don't spend the code without «Collega comunque questo browser» —
      [`main.ts`](packages/g2-app/src/main.ts), [ADR-0019 Amd 2](docs/architecture/0019-relay-pairing-player-projector.md)
- [ ] Two-step rotation (old room kept until the glasses confirm the new one) —
      [`projector.ts`](packages/foundry-module/src/direct/projector.ts)
- [ ] Timeouts on SDK storage calls; don't wait on the mirror write —
      [`credentials.ts`](packages/g2-app/src/direct/credentials.ts)
- [ ] Another open Foundry tab picks up a pairing created in a different tab (storage event) —
      [`pairing-store.ts`](packages/foundry-module/src/direct/pairing-store.ts)
- [ ] PA-RACE ordering in the pairing window (fake-timing only today) —
      [`PairG2App.ts`](packages/foundry-module/src/direct/PairG2App.ts)
- [ ] Decide foundry-module chunks: `dist/` now ships `module.js` + hashed runtime + lazy `crypto-fallback-*.js`
      (or `splitting: false`, ~+32 KB inlined); install smoke on The Forge —
      [`tsup.config.ts`](packages/foundry-module/tsup.config.ts)
- [ ] Benchmark envelope sealing on the crypto fallback under `docs/perf/` (P4) —
      [`crypto-fallback.ts`](packages/shared-protocol/src/direct/crypto-fallback.ts)
- [ ] Phone text «causeCodePending» still says to keep the window open, but closing it no longer
      cancels the QR: reword to «keep the Foundry tab open» — [`i18n.ts`](packages/g2-app/src/phone/i18n.ts)
- [ ] Relay: drop inbound text frames carrying a top-level `relay` key so peers cannot forge
      `peer-up` / `peer-down` (review 2026-10-31) — [`room.ts`](packages/relay/src/room.ts)
- [ ] Relay: Worker-level rate limit per `CF-Connecting-IP` (room creation / reconnect loops can
      burn the free-plan quota) — [`index.ts`](packages/relay/src/index.ts)
- [ ] Relay: liveness (`setWebSocketAutoResponse` ping/pong + client heartbeat) so a phone that
      vanished without FIN is announced `peer-down` — [`room.ts`](packages/relay/src/room.ts)
- [ ] Relay: `webSocketClose` skips `retire` for any 4000 close, also a live socket's own — check
      `retire`'s status guard covers replaced sockets, then drop the early return — [`room.ts`](packages/relay/src/room.ts)
- [ ] Clock skew > 120 s: surface `stale` on the phone page (today only the Foundry window shows it) —
      [`envelope.ts`](packages/shared-protocol/src/direct/envelope.ts)

## 🔐 Project tailnet (ADR-0020, proposed 2026-11-01)

- [ ] Spike gates T1–T6 on real hardware (`validate:tailnet`, defer-hardware): WebSocket through
      `tailscale serve`, identity headers for shared users, MagicDNS in the Even WebView (iOS +
      Android, 5-min lock), Foundry tab self-hosted + Forge, free-plan count, Even Hub review of a
      `*.ts.net` origin — [ADR-0020](docs/architecture/0020-project-tailnet-replaces-relay.md)
- [x] Maintainer: hub on a home server / NAS; no application-level sealing («basta Tailscale»),
      2026-11-01 — [ADR-0020 §Decision 1/4](docs/architecture/0020-project-tailnet-replaces-relay.md)
- [ ] Maintainer: choose the tailnet name (fixes the `evf-hub.<tailnet>.ts.net` origin in `app.json`) —
      [ADR-0020](docs/architecture/0020-project-tailnet-replaces-relay.md)
- [ ] After GO: feature plan `specs/005-project-tailnet/` (hub service, identity rooms,
      remove QR pairing / relay deploy), INV-3 docs together — [ADR-0020](docs/architecture/0020-project-tailnet-replaces-relay.md)

## 🔐 Tailnet link (ADR-0020 Amendment 1, shipped 2026-12-07)

- [ ] Hardware: WebSocket through `tailscale serve` to `wrangler dev` (gate T1), phone on the
      tailnet opens the link and reconnects after a lock — [ADR-0020 Amendment 1](docs/architecture/0020-project-tailnet-replaces-relay.md)
- [ ] A hub that is not `wrangler dev` (plain Node port of the room relay, systemd unit) —
      [`packages/relay`](packages/relay/README.md)
- [ ] Show the tailnet link in `README.md` / setup guide / wiki / showcase once T1 passes on
      hardware (today: runbook + ADR only) — [runbook](docs/runbook.md)

## 🐞 Review 2026-12-07 — open findings

- [ ] An `invoke` blocks the device's inbox while dnd5e waits for a template placement; pass
      `create: { measuredTemplate: false }` after checking dnd5e — [`projector.ts`](packages/foundry-module/src/direct/projector.ts)
- [ ] `Activity#use()` returning `undefined` (cancelled) is reported as success — verify upstream,
      then map to a failure — [`packages/foundry-module/src/write-path`](packages/foundry-module/src/write-path)
- [ ] Action results are routed by user id, and some tool ids are missing from `TOOL_ID_SCHEMA` —
      [`action-result-watcher.ts`](packages/foundry-module/src/write-path/action-result-watcher.ts)
- [ ] Reaction watcher hook and `confirm-template-placement` strict schema vs injected `actor_id` —
      [`packages/foundry-module/src/write-path`](packages/foundry-module/src/write-path)
- [ ] QR expiry racing a rotation in progress; «Scollega» from a tab that does not hold the Web
      Lock; map viewers on a GM tab — [`projector.ts`](packages/foundry-module/src/direct/projector.ts)
- [ ] Glasses app: bridge that arrives after 1.5 s is ignored; offline cause strings and tap
      gating; a `hello` while welcomed; `settings.attach` without timeout; root scroll clamp;
      pact-slot message — [`session.ts`](packages/g2-app/src/direct/session.ts), [`app.ts`](packages/g2-app/src/direct/app.ts)

## ⚡ Performance (audit 2026-12-07)

- [ ] Benchmarks under `docs/perf/` for render, PNG encode, pixelation, tile hash, sealing, and a
      bundle-size gate in CI (P4) — [perf audit](docs/perf/glasses-audit-2026-12-07.md)
- [ ] Coalesce text updates latest-wins and character / combat pushes per actor —
      [perf audit P3, P10](docs/perf/glasses-audit-2026-12-07.md)
- [ ] HP box straddles two tiles (one HP change = 2 tiles, ≈ 5.2 kB); a timed-out tile is sent
      again unchanged — [perf audit P4, P5](docs/perf/glasses-audit-2026-12-07.md)
- [ ] Assets re-sent on every reconnect; duplicate snapshot `get` loop; `combat.targets` refreshes
      the map — [perf audit P6, P7](docs/perf/glasses-audit-2026-12-07.md)
- [ ] Decode the background at ≤ 768 px; one render per delta (`lastSyncAt`); offline dim by lookup
      table; span fills in the pixel primitives — [perf audit P8, P9, P11, P12](docs/perf/glasses-audit-2026-12-07.md)
- [ ] Measure all of the above on a real G2 over BLE (numbers today are desktop Node) —
      [perf audit](docs/perf/glasses-audit-2026-12-07.md)

## 📦 Simple setup (ADR-0022)

- [ ] Live check in Foundry: settings form hides the URL fields, «Occhiali G2» button, first-run
      hint — [specs/006 T009](specs/006-simple-setup/tasks.md)
- [ ] First run of the preview channel: create the label `preview`, label a pull request, install
      from the preview manifest — [specs/006 T010](specs/006-simple-setup/tasks.md)
- [ ] Hub mode end to end after `sudo tailscale set --operator=$USER` (also closes gate T1:
      WebSocket through `tailscale serve`) — [specs/006 T011](specs/006-simple-setup/tasks.md)
- [ ] Decide whether `docs/design/g2-thirds-layout.md` (superseded, only its pairing mocks
      P01–P03 still apply) is cut down to those mocks — [`docs/design/README.md`](docs/design/README.md)

## 🧩 Plugins and web surfaces

- [ ] Install the `unslop` skill (`claude plugin install unslop --marketplace heydamir/unslop`) and
      run it on the phone page, the Foundry window and the showcase — [CLAUDE.md P15](CLAUDE.md)
- [ ] Decide where Motion / Anime.js earn their bytes (showcase first), bundled and pinned —
      [CLAUDE.md P15](CLAUDE.md)
- [ ] Browser view: try a live pairing next to real glasses on one Foundry (QR flow and tailnet
      link) — [specs/005 T008](specs/005-browser-view/tasks.md), [ADR-0021](docs/architecture/0021-browser-view-of-the-hud.md)
- [ ] Browser view: firmware-like font for the context panel (columns are approximate today) —
      [`phone.css`](packages/g2-app/src/phone/phone.css)

## 🗺️ Next features

- [ ] Skill / save rolls started from the glasses — [Specs §10](Specs.md)
- [ ] Voice / MCP as a client of the direct channel — needs a new ADR ([ADR-0004](docs/architecture/0004-voice-via-mcp-not-internal.md))
