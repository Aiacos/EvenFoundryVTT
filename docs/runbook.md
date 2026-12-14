# Runbook — EvenFoundryVTT (relay pairing)

What to check when the glasses won't connect or stop updating, and how to operate the
shared pieces (relay, GitHub Pages, Even Hub build). Since ADR-0019 the phone never talks
to Foundry ([ADR-0019](architecture/0019-relay-pairing-player-projector.md)). Four pieces
can fail:

1. **the glasses app**: **FoundryVTT G2 HUD** in the Even Realities App WebView (Even Hub
   install, or the GitHub Pages page `/app/` in developer mode).
2. **the relay**: `wss://evf-relay.evf-relay.workers.dev`, a Cloudflare Worker with one Durable
   Object per room ([`packages/relay`](../packages/relay/README.md)). It forwards sealed
   frames and stores nothing.
3. **the projector**: the `evenfoundryvtt` module in the Foundry tab that showed the QR (the
   player's, or a GM's for a player without a device). It reads dnd5e data, runs every
   action through `dispatchTool` and streams the HUD.
4. **the network path of the projector tab** to the relay (firewall, proxy, CSP).

Upgrading from v0.12 (module ≤ 0.2.x): the "(G2)" users, GM enablement and the
Foundry-served `g2/` page are gone. Every pair of glasses must be connected once more
([setup guide](setup-guide.md)).

---

## 🏗️ What talks to what

```
[G2] ⇄ BLE ⇄ [Even App WebView: FoundryVTT G2 HUD]
                    │ wss://evf-relay.evf-relay.workers.dev/r/<room>?role=glasses
                    ▼
             [relay: Worker + Durable Object "room"] ── opaque AES-256-GCM frames, nothing stored
                    ▲
                    │ wss://…/r/<room>?role=projector
             [projector: the Foundry tab that paired (player, or GM for a player without a device)]
```

| Step | Who | Failure shows up as |
|---|---|---|
| Relay check | pairing window → `GET /health` | window: *This browser cannot reach the relay* + **How to fix** |
| Pairing | QR / 16-char code → room + key | phone: *That is not an EvenFoundryVTT pairing QR* / *Invalid code* / *Code already used on this phone* / *Pairing failed: <msg>*; boot line `link none` = the code never reached the page |
| Room join | both ends open `/r/<room>` | phone: *relay not reachable*, retry with backoff 1 → 30 s |
| `peer-up` → `hello` → `welcome` | projector tab present in the room | first pairing: *Code waiting for Foundry* (`code-pending`), cleared after 5 min (S10 *NO ANSWER TO THE CODE*); later: *Player's Foundry closed* (`no-projector`), link kept open; hello refused: *Character unavailable* (`actor`) |
| Live updates | projector hooks → sealed pushes | stale sheet/map; the phone page goes offline (S12) |

---

## 🐞 Diagnose from the phone

- **Summary** (top of P02): *All set: you can put the phone away* / *Connecting…* / *Paused* /
  *Offline*, with the cause (the retry countdown sits below it, outside the live region):
  - *the Foundry tab that paired these glasses is closed* (HUD: *Player's Foundry closed*):
    open Foundry in that browser; it reconnects by itself, no countdown.
  - *relay not reachable*: the phone has no internet or the relay is down (check
    [health](#-relay-and-pages)).
  - *app in background*: expected; the page reconnects on foreground re-entry.
  - *code waiting for an answer from Foundry* (HUD: *Code waiting for Foundry*): the code is
    saved, no `welcome` yet. After `PAIRING_TTL_MS` (5 min) it is cleared and the phone shows
    *No answer to the code…*.
  - *Foundry cannot find your character* (HUD: *Character unavailable*): the projector
    answered `hello` with `actor_missing` / `forbidden_actor`; retries every 30 s.
  - *another app took this pairing* (HUD: *Glasses used by another app*): relay close 4000; no
    automatic reconnect — **Reconnect** takes it back.
- **Relay / Foundry / Character / GM:** confirms the relay origin in use, the Foundry user
  whose tab projects, the paired character and the world's GM.
- **Latency:** ping → pong through the relay and the projector.
- **Diagnostics ▸** (IT: *Diagnostica*): module version, recent errors (newest first), the
  debug log, and **Forget pairing**.
- **Reconnect** reopens the relay socket. **Pause** (IT *Pausa*) stops the session and keeps
  the credentials; **Resume** reconnects (Foundry's **Disconnect** is the revoke — a different
  action). **Pair again** (IT *Collega di nuovo*, open by itself while offline, listed before
  the facts) has **Scan QR** + the code field: a stale pairing is never a dead end.
- **Waiting step:** after a code or scan the phone shows *Waiting for Foundry…* (countdown to
  the 5-minute expiry when this page sent the code, **Cancel** = forget the pending code) until
  the first `welcome`, instead of an offline P02.
- **Boot line** (under *Diagnostics* on every phone view, no secrets, no `?debug` needed):
  `app <ver> · secure yes|no · crypto webcrypto|fallback · link none|code|invalid|legacy|used · relay <host>`.
  `secure no · crypto fallback` = a plain-http page (works; https recommended). `link none`
  after a developer-mode Scan QR = the Even App did not pass `#c=` (type the code). `link used`
  = this phone already used that code (ignored, pairing kept; the phone says so). `link invalid`
  = the link carried no valid 16-character code (type it). `link legacy` = a `#evf=` QR
  from module 0.3.0.
- **Verbose log without a deploy:** set *Glasses app page (advanced)* to
  `https://aiacos.github.io/EvenFoundryVTT/app/?debug=1` (the query survives into the QR link),
  pair, read *Diagnostics*, then **Restore default**.

---

## 🐞 Diagnose from Foundry (projector tab)

### Pairing window

**Connect G2 glasses** (Players list right-click, **Alt+G**, or *Configure Settings* ›
*EvenFoundryVTT*):

- **Relay:** checked on open. *This browser cannot reach the relay `<url>`* means the tab
  cannot open the relay (firewall, proxy, extension, CSP). **Try again** re-checks.
- **Endpoint notices** (top of the window): a non-default *Glasses app page* or *Relay* is
  flagged — plain `http:`/`ws:` on a non-loopback host in red (*The QR opens a plain http://
  page on the local network…*), anything else as a warning — with **Restore default**, which
  writes the default and shows a new QR.
- **Live status under the QR:** *Relay connected* / *Relay not connected*, *Waiting for the
  glasses…* / *Glasses in the room*, and why the last glasses frame was refused: *clocks are
  apart (over 2 minutes)* (`stale`), *different key* (`auth`: an old or foreign code),
  *invalid format* (`malformed`: app and module versions differ). Cleared by the next good frame.
- **Closing the window keeps the QR:** the projector owns the expiry (timer, prune at start,
  check on each frame), so a scan after ✕/ESC still pairs and reopening shows the same QR.
- **Glasses connected to this browser:** each pairing with its character, status
  (*online* · *waiting for the glasses* · *relay unreachable*), last contact and
  **Disconnect**. Pairings live in a hidden client-scope setting of **this browser**: another
  browser or computer doesn't see them.

### Browser console (F12 on the projector tab)

| Message | Meaning |
|---|---|
| `[EVF] relay <url> unreachable: …` | The relay health check failed from this tab. |
| `[EVF] relay: another projector took over this device — standing by` | A newer projector socket joined the same room (another browser with the same pairing). This tab stops reconnecting. |
| `[EVF] projector: rejected a frame for <device> (…)` | Wrong or old key (an old QR, a stale pairing). Connect again. |
| `[EVF] projector: malformed message for <device>` | Protocol mismatch: update the module and the app so both come from the same release. |
| `[EVF] projector lock for <device> failed` | Web Locks error; the tab could not become the projector. Reload it. |
| `[EVF] map picture skipped (<src>): …` | Scene art could not be loaded or downsized in the tab (CORS, missing file). The glasses fall back to the schematic map. |
| `[EVF] projector: failed to push to a G2 device` | Send failed; usually transient. |
| `[EVF] could not notify <device> of the revocation` | The glasses were offline during **Disconnect**; the pairing is forgotten anyway. |
| `[EVF] projector: could not forget the expired QR of <device>` | The projector's expiry timer failed to remove an unused pairing; reopen the window (it prunes again) or reload the tab. |
| `[EVF] could not reset the appUrl setting` / `relayUrl` | **Restore default** failed; set the value by hand in *Configure Settings*. |

Only **one tab per browser** projects a device (Web Lock); other tabs of the same browser
wait and take over when it closes.

### Audit log

Every action that runs through `dispatchTool` (attack, cast, use item, end turn…) writes
a GM-only hidden chat message flagged `flags.evf.audit`
([ADR-0011](architecture/0011-foundry-write-path-single-workflow-origin.md)):

```js
game.messages.contents
  .filter((m) => m.flags?.evf?.audit)
  .slice(-20)
  .forEach((m) => console.log(m.flags.evf.audit));
```

Each entry holds `tool`, `payload`, `idempotencyKey` (the request `rid`), `actorId`,
`result`, `timestamp` and `bearer_id`. `bearer_id` is a hash of the device principal
`g2:<deviceId>`, never a secret.

---

## 🚀 Relay and Pages

Operator tasks for the shared infrastructure. The production relay origin is
`DEFAULT_RELAY_URL` in `packages/shared-protocol/src/direct/relay.ts`
(`wss://evf-relay.evf-relay.workers.dev`), and it must match the `.ehpk` whitelist in
`packages/g2-app/app.json` (CI Gate 10, `scripts/check-relay-origin.mjs`).

### One-time setup (maintainer)

1. **Cloudflare:** the project's account uses the workers.dev subdomain **`evf-relay`** (first
   deploy 2026-09-26 with `npx wrangler login` + `npx wrangler deploy` in `packages/relay`). If
   the relay ever moves, change `DEFAULT_RELAY_URL` **and** both whitelist entries in
   `packages/g2-app/app.json` in the same commit (CI Gate 10 checks they match).
2. **Secrets:** create an API token (template *Edit Cloudflare Workers*) and add the repo
   secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. **Deploy:** *Actions → Relay Deploy → Run workflow* (`.github/workflows/relay-deploy.yml`;
   it also runs on every merge to `main` touching `packages/relay/`). Without the secrets the
   job tests the relay and only warns. With them it runs `wrangler deploy` and checks
   `/health` of the production origin.
4. **GitHub Pages:** *Settings › Pages › Build and deployment › Source* = **GitHub Actions**.
   `.github/workflows/pages.yml` then publishes `docs/` plus the glasses app under `/app/`
   (`https://aiacos.github.io/EvenFoundryVTT/app/`, the page the pairing QR opens) and the
   privacy page (`…/privacy.html`) on every merge to `main`.

### Verify

```bash
curl https://evf-relay.evf-relay.workers.dev/health            # → ok
RELAY_URL=wss://evf-relay.evf-relay.workers.dev pnpm --filter @evf/validation-harness validate:relay:skip-hardware
curl -sI https://aiacos.github.io/EvenFoundryVTT/app/ | head -1   # → HTTP/2 200
```

`validate:relay` checks health, CORS, a room round-trip (with RTT) and, informationally, the 1 MiB
frame cap (exit `0` GO · `1` NO-GO · `2` skipped · `3` usage error). The full run (`validate:relay`, needs a TTY, phone, G2) adds the
manual checklist **G1** (relay reachable from a Forge v14 private game tab and from
self-hosted v13/v14) and **G2** (store/private-build whitelist, camera QR decode on iOS and
Android, credentials survive app kill + 5-minute lock). Evidence goes to `docs/perf/phase-0/`.

### Quota monitoring

The relay runs on the Cloudflare **free plan**: 100 000 requests/day; outgoing WebSocket
messages are free, incoming ones count 20 : 1 as requests. Idle rooms cost nothing
(WebSocket Hibernation). Watch *Cloudflare dashboard → Workers & Pages → evf-relay →
Metrics* (requests, errors, Durable Object usage) and log the measured requests per session
as gate **G3**. Hitting the daily limit shows as *relay not reachable* for everyone until the
daily reset: move to the paid plan or ask heavy tables to self-host.

### Self-hosting a relay

```bash
pnpm --filter @evf/relay dev                                   # wrangler dev → http://localhost:8787
CLOUDFLARE_API_TOKEN=… pnpm --filter @evf/relay deploy          # → https://evf-relay.<your-subdomain>.workers.dev
```

Then, in the module settings of the projector browser, set **Connection** to **Custom** and
**Relay (advanced)** (`relayUrl`, client scope) to `wss://…`, and reload. The QR carries the override to the glasses, so
**pair with the QR, not the code** (the code always means the default relay). A self-hosted
relay works only with the **sideloaded** app (developer mode → Scan QR, or `pnpm dev:glasses`):
the Even Hub build whitelists only the default relay. An `https://` Foundry page cannot open
`ws://`; use `wss://` or an `http://` Foundry for a LAN relay.

---

### Tailnet hub: a link instead of the QR (ADR-0020 Amendment 1)

For a table whose phones and laptops are all on one Tailscale network. Not verified end to end
yet (TODO.md › Tailnet link): the Serve docs do not mention WebSocket.

```bash
pnpm start --mode hub               # relay on 127.0.0.1:8787 + `tailscale serve --https=8787 8787`
                                    # → wss://<machine>.<tailnet>.ts.net:8787, until Ctrl-C
```

The hub takes its own HTTPS port, so whatever the machine already serves on 443 stays. The first
time, Tailscale may refuse with *serve config denied*: run `sudo tailscale set --operator=$USER`
once (the wizard prints this), and HTTPS certificates must be enabled for the tailnet.

1. In the module settings of your browser set **Connection** to **Tailscale**. With Foundry
   opened on the hub machine's tailnet name nothing else is needed (the pairing window also
   offers **Use Tailscale** by itself); otherwise set **Relay (advanced)** to
   `wss://<machine>.<tailnet>.ts.net:8787` (an `https://` address is accepted too).
2. Open «Collega occhiali G2»: instead of a QR it shows a link ending in
   `#relay=…&user=<your Foundry user name>`. «Copia link» and open it on the phone, in the Even
   App (sideloaded / Pages app — the store build reaches only the public relay).
3. The link never expires; reopen it whenever you want. Keep that Foundry tab open, as always.

Anyone on the tailnet who knows a user name can open that user's link: use it only on a tailnet
you trust ([SECURITY.md](../SECURITY.md)).

### Browser view: the HUD in a browser tab (ADR-0021)

To see sheet and map in a browser while the glasses show them:

- **QR flow:** connect the glasses as usual, then «Nuovo QR» and click «Apri la vista occhiali
  nel browser» instead of scanning (the link uses the code, like a scan).
- **Tailnet link:** click «Apri la vista occhiali nel browser» — it has its own permanent link.
- Click the view, then ↑ ↓ move, Enter presses, Esc goes back. The address keeps `?view=1`: a
  reload reconnects by itself.
- Without Foundry: `pnpm --filter @evf/g2-app dev`, then `http://localhost:5173/?demo=combat-my-turn&view=1`.

## 🔐 Disconnect

1. In the browser that paired: **Connect G2 glasses** → **Disconnect** next to the glasses →
   confirm.
2. The module sends a sealed `{t:'revoked'}` and forgets the pairing. The glasses go back to
   the "not paired" screen (S10).
3. If the glasses were offline, the console logs `could not notify … of the revocation`. The
   pairing is forgotten anyway; the glasses show *Player's Foundry closed* until the player
   uses **Forget pairing** or connects again.

Lost phone: disconnect right away. The relay room dies with the key; nothing else to revoke.

## 🔐 Connect again

Connect again when you changed browser or computer, cleared browser data, changed the
character, or the glasses stay on *Player's Foundry closed* with the tab open (the pairing is
missing in this browser). Open **Connect G2 glasses** in the browser that will project during
play and scan the new QR with **Pair again** on the phone (no need to *Forget pairing* first).

---

## 🐞 Common errors and recovery

| Symptom | Diagnosis | Recovery |
|---|---|---|
| Pairing window: *cannot reach the relay* | Firewall, proxy, extension or CSP blocks `evf-relay.evf-relay.workers.dev`; or the relay is down | `curl https://evf-relay.evf-relay.workers.dev/health` from that network. Allow the origin, change network, or self-host a relay (above). |
| *Player's Foundry closed* although Foundry is open | Open in a different browser/profile than the one that paired, or the tab is suspended | Use the pairing browser, bring the tab to the front, or connect again from this browser. |
| Glasses stop on phone lock | App sideloaded from the QR in developer mode | Install **FoundryVTT G2 HUD** from Even Hub (beta/store). |
| Every scan says *Invalid code* / *not a pairing QR*; boot line `secure no` (v0.3.2 and older) | The QR opened a plain-http LAN page (the v0.3.0/0.3.1 `dev:glasses` wizard set *Glasses app page (advanced)* to it): no WebCrypto there | Update; press **Restore default** in the pairing window. Current builds pair on http through the crypto fallback. |
| Phone: *No answer to the code…* | QR expired or used elsewhere, projector tab closed, or clocks > 2 min apart (the window shows *clocks are apart*) | New QR; fix date/time; keep the tab open. |
| Phone: *Code already used on this phone* | A spent `#c=` link reopened (Even App reload, re-scan after a lock, photo of the QR) | Nothing if connected; otherwise a new QR. |
| Glasses: *Glasses used by another app* | Another app instance joined the same room (relay close 4000) | **Reconnect** on the phone you want to use. |
| Projector socket closed with 1008 right after pairing (module ≤ 0.3.2) | Double `hello` → two full pushes, > 60 frames/s on a scene with many pictures | Update: one push per link, outgoing frames paced to 40/s. |
| Even App says *"trial version expired"* | A portal trial upload expired | Beta build or re-scan in developer mode; see [release/evenhub.md](release/evenhub.md). |
| Relay Deploy green but `/health` fails | Secrets missing (job warned and skipped) or subdomain ≠ `evf-relay` | Add the secrets; align `DEFAULT_RELAY_URL` + `app.json` with the real subdomain. |
| `/app/` returns 404 | Pages source not set to GitHub Actions, or `pages.yml` not run yet | Set the source, then *Actions → Pages → Run workflow*. |
| White glasses with a modified build; fine in the simulator | Image tiles off the 2 × 2 grid of 288 × 144: the real host rejects `rebuildPageContainer` | Keep images on (0,0) (288,0) (0,144) (288,144) ([firmware matrix](firmware-compatibility.md)). |
| Sheet updates, map frozen or schematic | BLE throughput low (map ≤ 1 fps, 100 ms pacing), or scene art not loadable in the tab | Move the phone closer; check `[EVF] map picture skipped` in the console. |
| Actions return `forbidden_actor` / `actor_missing` | Wrong or deleted character | Connect again with an existing character you own. |
| Attack posts a card but no rolls | midi-qol not active: vanilla `activity.use()` only posts the card | Enable midi-qol for full automation. |

---

## 📚 See also

- [Setup guide](setup-guide.md) · [Firmware compatibility](firmware-compatibility.md) · [Privacy](privacy.md)
- [ADR-0019](architecture/0019-relay-pairing-player-projector.md) · [ADR-0011](architecture/0011-foundry-write-path-single-workflow-origin.md)
- [`packages/relay/README.md`](../packages/relay/README.md) — relay wire contract
- [Even Hub packaging](release/evenhub.md) · [Module release](release/foundry-module.md)
- [G2 sheet UX](design/g2-sheet-ux.html) — S10 not paired · S11 connecting · S12 offline ([screenshots](design/img/))
- [`packages/foundry-module/README.md`](../packages/foundry-module/README.md) — security model
