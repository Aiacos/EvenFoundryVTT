# Setup Guide — EvenFoundryVTT

How to get a D&D 5e character from Foundry onto the G2 glasses. The GM installs **one**
Foundry module; each player installs the **FoundryVTT G2 HUD** app from Even Hub and
scans one QR. There is no GM setup, no extra Foundry user and no Foundry login on the
phone ([ADR-0019](architecture/0019-relay-pairing-player-projector.md)).

> **Coming from v0.12 (module ≤ 0.2.x)?** The glasses app no longer ships inside the
> module and the "(G2)" users are gone. Update the module, install **FoundryVTT G2 HUD**
> on the phone and connect every pair of glasses once more (below). You can delete the
> old "&lt;Player&gt; (G2)" users from *User Management*.

**Canonical references:** [ADR-0019](architecture/0019-relay-pairing-player-projector.md) ·
[`packages/relay/README.md`](../packages/relay/README.md) ·
[`docs/design/g2-sheet-ux.html`](design/g2-sheet-ux.html) (glasses screens S10–S12) ·
[`packages/foundry-module/README.md`](../packages/foundry-module/README.md) ·
[privacy](privacy.md).

---

## 🎲 How it works in 30 seconds

```
player's Foundry tab (module = projector) ⇄ wss://evf-relay.evf-relay.workers.dev ⇄ phone (FoundryVTT G2 HUD) ⇄ BLE ⇄ G2
                    └──────────── AES-256-GCM sealed end to end: the relay only forwards ciphertext ────────────┘
```

1. The player opens **Connect G2 glasses** (IT: **Collega occhiali G2**) in their own
   Foundry. The window shows a QR and a 16-character code right away.
2. The player scans it with the **FoundryVTT G2 HUD** app. The phone never logs into
   Foundry: it joins a private relay room with a key only the two ends know.
3. From then on **that Foundry tab is the projector**: it reads the character, combat,
   chat log and scene, runs the actions chosen on the glasses, and streams the HUD through
   the relay. The glasses reconnect by themselves whenever that browser has Foundry open.

---

## 🥽 Prerequisites

| Component | Required | Notes |
|---|---|---|
| **FoundryVTT** | v13.347+ (v14 verified) | Self-hosted (HTTP or HTTPS, LAN or public) or **The Forge**. v12 is not supported (dnd5e Activity system). |
| **dnd5e system** | ≥ 5.3.3 | PHB 2014 and PHB 2024 both work (`core.modernRules`). |
| **midi-qol** | optional | Full attack → damage → save automation when active; vanilla `activity.use()` otherwise. |
| **Relay reachable from the Foundry tab** | required | The browser that shows the QR must open `wss://evf-relay.evf-relay.workers.dev`. The pairing window checks it for you. |
| **The player's Foundry tab open** | required during play | That tab is the projector. A GM tab can stand in for a player without a device (below). |
| **Even Realities G2 + R1** | current firmware | Paired to the phone with the standard Even setup. |
| **Even Realities App** | ≥ 2.2.10 | Floor stamped by SDK 0.0.16 ([firmware matrix](firmware-compatibility.md)). |

You **don't** need a public HTTPS address, a reverse proxy, port forwarding, socketlib or
any GM enablement: the phone never talks to Foundry, only to the relay.

---

## 📦 Install the module (GM, once)

1. **Foundry** → *Setup* → *Add-on Modules* → *Install Module* → Manifest URL:

   ```
   https://github.com/Aiacos/EvenFoundryVTT/releases/latest/download/module.json
   ```

   **The Forge:** *Bazaar* → *Install Module from a Manifest* → the same URL.
2. Launch the world and enable **EvenFoundryVTT** under *Manage Modules*.
3. Optional: install and enable **midi-qol** (the module lists it under `recommends`).

That's all the GM does. Nothing to enable per player.

## 📦 Install the glasses app (player, once)

On the phone, install **FoundryVTT G2 HUD** from Even Hub in the Even Realities App.
Until the app is listed in the store, the maintainer invites the table's players to the
**beta group**: accept the invite, then install it from Even Hub like any other app. The
installed app keeps running when the phone locks.

---

## 🕹️ Connect your glasses (player)

1. In **your own** Foundry, open **Connect G2 glasses** in the fewest clicks:
   - press **G2 glasses** under the *Players* list (its dot is green while glasses are
     connected), or
   - press **Alt+G** (rebindable in *Configure Controls*), or
   - right-click **your name** in the *Players* list › **Connect G2 glasses**, or
   - *Game Settings* › *Configure Settings* › *EvenFoundryVTT* › **Connect G2 glasses**.
2. The window opens ready: your character is preselected (the assigned one, else the first
   you own), the relay is checked and the **QR** plus a **16-character code**
   (e.g. `7QK3-MX9P-2HRA-C4TE`) are shown. Both expire after **5 minutes** and work once.
   Closing the window does not cancel them: the QR stays valid while the Foundry tab is open,
   and reopening the window shows the same one. Under the QR the window shows, live, **Relay
   connected** · **Waiting for the glasses…** / **Glasses in the room**, and why it refused the
   glasses' last message, if it did.
3. On the phone open **FoundryVTT G2 HUD** › **Scan QR** (IT: **Scansiona QR**) and take a
   photo with the QR filling most of the frame. No camera, or camera permission denied? Type
   the code (with or without dashes, any case) in the **Code** field — it also takes the whole
   pairing link, pasted.
4. The window switches to **Glasses connected · &lt;character&gt;** by itself, and the
   glasses show **Connecting** (S11), then the D&D-sheet HUD (S1): portrait, header (AC,
   HP, turn) and square map on top, ability page and context panel below.

   ![Glasses after pairing: exploration screen](design/img/sheet-explore.png)

**Keep that Foundry tab open while you play.** The pairing is stored in **this browser**:
next session, just open Foundry there and the glasses reconnect by themselves. On the first
connection the room and key rotate, so the QR you scanned stops working.

While Foundry has not answered the code yet, the phone shows **Waiting for Foundry…** (IT:
*In attesa di Foundry…*) with the time left on the code (when this phone sent it) and
**Cancel** (back to first setup). Then it shows the **Connection** page: first a summary —
**All set: you can put the phone away** when connected; when not, the cause and **Pair again**
(IT: *Collega di nuovo* — the same **Scan QR** button and **Code** field, open by itself) with
**Reconnect** next to it — then relay, Foundry, character, GM and latency (only the rows that
have a value), **Pause** / **Resume** (IT: *Pausa* / *Riprendi*: stops the link on this phone
only; it is not Foundry's **Disconnect**), **Preferences** (language, map, sheet; closed by
default) and **Diagnostics**. The code field groups the 16 characters as you type
(`7QK3-MX9P-…`) and takes the whole link, pasted. Under **Diagnostics** a boot line without
secrets —
`app <version> · secure yes/no · crypto webcrypto/fallback · link none/code/invalid/legacy/used · relay <host>`
— is what to screenshot when you ask for help.

Reopening a QR or link this phone has already used is harmless: the app ignores it (*Code
already used on this phone*) and keeps the pairing that works.

### Gestures

| Gesture (R1 or temple touchpad) | At the root | In lists |
|---|---|---|
| tap | opens **Actions** | confirms |
| swipe up / down | scrolls log / initiative | moves the `▶` cursor |
| double tap | **exits the app** (`shutDownPageContainer(1)`) | back one level |
| long press (extra) | shortcuts menu | shortcuts menu |

Long press is never the only way to reach a function. The gesture model is
[ADR-0012](architecture/0012-r1-gesture-model-overscroll-exit-lifecycle.md) (Amendment 2:
the menu opens on tap from the base view).

---

## 🕹️ Connect for a player without a device (GM)

For a player who has glasses but no computer at the table:

1. As GM, right-click **that player** in the *Players* list › **Connect G2 glasses** (their
   assigned character is preselected; the picker lists every character, so you can choose another).
2. The player scans the QR (or types the code) with **FoundryVTT G2 HUD**.
3. **Your** GM tab is now their projector: keep it open during play. The pairing lives in
   your browser, and actions still run only for that character.

---

## 🔐 Disconnect or reconnect

- **Disconnect:** open **Connect G2 glasses** in the browser that paired → list
  **Glasses connected to this browser** (status *online* / *waiting for the glasses* /
  *relay unreachable*) → **Disconnect** → confirm. The glasses receive a sealed `revoked`
  message and go back to the "not paired" screen (S10).
- **On the phone:** *Diagnostics* → **Forget pairing** → **Forget** (asked first) removes the
  local credentials. To
  pair again you don't need it: **Pair again** takes a new QR or code directly.
- **New browser, cleared browser data, other character, lost phone:** disconnect (if the old
  browser is still there) and connect again — a new QR, a new room and a new key.

---

## 🐞 Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Pairing window: **"This browser cannot reach the relay `wss://…`"** (IT: *Questo browser non raggiunge il relay*) with **How to fix** | A corporate/school firewall, proxy or browser extension blocks `evf-relay.evf-relay.workers.dev`, or a Content-Security-Policy on your Foundry host forbids outbound WebSockets | Try another network or browser, allow `https://evf-relay.evf-relay.workers.dev` and `wss://evf-relay.evf-relay.workers.dev`, then **Try again**. Advanced: run your own relay and set **Relay (advanced)** in the module settings ([runbook](runbook.md#-relay-and-pages); works only with the QR opened in developer mode, because the store app reaches only the default relay). |
| Glasses/phone: **"Player's Foundry closed"** (IT: *Foundry del giocatore chiuso*) | The Foundry tab that paired these glasses is not open (closed, logged out, other computer) | Open Foundry in that browser. The glasses reconnect by themselves, nothing to scan. |
| Phone: **"relay not reachable"** | The phone has no internet, or the relay is down | Check the phone's connection. The app retries with backoff (1 → 30 s). |
| QR hidden, **"The QR expired unused"** | 5 minutes passed, or the QR was already used | **New QR**. |
| Phone: *Invalid code: 16 characters, e.g. 7QK3-MX9P-2HRA-C4TE.* | The typed text is not a 16-character code | Copy the code under the QR (**Copy code**); dashes and case don't matter. Only this error says *Invalid code*: every other failure has its own message. |
| Phone: *Code already used on this phone* (… *make a new QR in Foundry* when unpaired, … *the current pairing is kept* when paired) | You reopened or re-scanned a QR / link this phone already used | If the glasses are connected, nothing to do: the working pairing was kept. For a new pairing: **New QR**. |
| Phone: *No answer to the code: QR expired, cancelled or already used — make a new QR in Foundry.* · glasses (S10): **NO ANSWER TO THE CODE** · *the QR expired or was used: make a new one (step 1)* | No Foundry tab answered the code within 5 minutes: QR expired or used by another phone, Foundry tab closed, or clocks apart (below) | **New QR** in Foundry, then **Scan QR** or the code on the phone. |
| Phone: *code waiting for an answer from Foundry…* · glasses: **Code waiting for Foundry** | The code is saved but no Foundry tab has answered yet | Keep the Foundry tab that shows the QR open until the window says **Glasses connected**; after 5 minutes without an answer the code is cleared. |
| Phone: *QR from an old version of the module: update EvenFoundryVTT in Foundry.* | The QR uses the `#evf=` format of module 0.3.0 | Update the module (GM, *Manage Modules*), then **New QR**. |
| Phone: *Pairing failed: <message>* / *The app failed to start: <message>* | An unexpected error (the message is the technical one) | Try **Pair again** / reopen the app; if it repeats, report the message with the boot line. |
| Phone stuck on **Offline** with an old pairing | A failed attempt, or a Foundry that is gone | Open **Pair again** (it opens by itself while offline) and scan a new QR. |
| Glasses: **Character unavailable** · phone: *Foundry cannot find your character…* | The projector refused the pairing: character deleted (`actor_missing`) or no longer yours (`forbidden_actor`) | Check ownership in Foundry, or pair a character you own; the app retries every 30 s. |
| Glasses: **Glasses used by another app** · phone: *another app took this pairing…* | Another copy of the app (another QR-loaded page, another phone with the same pairing) joined in its place (relay close 4000) | Tap **Reconnect** on the phone you want to use; the app does not retry by itself, so the two don't fight. |
| Under the QR: *Glasses message refused: phone and PC clocks are apart (over 2 minutes)* | Messages are valid for 2 minutes: the phone or PC date/time is wrong | Set automatic date and time on both, then **New QR**. |
| Under the QR: *Glasses message refused: different key* / *invalid format* | The phone uses an older or another window's code / app and module from different releases | **Pair again** with the QR shown now / update both to the same release. |
| Top of the window: *The QR opens a plain http:// page on the local network…* (or *The QR does not open the default glasses-app page*, *The relay is not the default one*) | **Glasses app page (advanced)** or **Relay (advanced)** is not the default — e.g. the LAN address the v0.3.0/0.3.1 `pnpm dev:glasses` wizard told you to set | **Restore default**: it puts the default back and shows a new QR. |
| **Scan QR**: *No QR found in the photo (4032×3024 · image/jpeg · …)* | The QR is too small or blurred in the photo: from 30 cm the normal-size QR fills ~13 % of a photo and decodes about 4 times in 10 | Press **Enlarge QR** in the pairing window (about twice as large), hold the phone 15–20 cm away so the QR fills about half of the photo, hold still — or type the 16-character code under the QR. |
| **Scan QR**: *This photo cannot be read (image/heic)* | The phone returned a photo format the page cannot decode | Type the code under the QR; report the format shown. |
| **Scan QR**: *camera not available* / *no photo received* | Camera permission refused, or a sideloaded page without camera access | Type the code under the QR (or paste the whole link) in the **Code** field, or allow the camera for the Even Realities App in the phone settings. |
| Two Foundry tabs open, only one updates the glasses | By design: one tab per browser projects a device (Web Lock); the others wait | Nothing to do. Closing the projecting tab hands over to the next one. |
| Glasses stop when the phone locks | You opened the app by scanning the Foundry QR in **developer mode** (a sideloaded page) | Install **FoundryVTT G2 HUD** from Even Hub (beta or store): the installed app survives the lock. |
| Even App says **"trial version expired"** | A portal *trial* upload expired | Install the beta/store build, or re-scan the QR in developer mode ([release/evenhub.md](release/evenhub.md)). |
| **The Forge** game | — | Works as is, private or public, User Manager on or off: nothing to configure. |
| Map frozen, or schematic map instead of the scene art | Weak BLE (the map is ≤ 1 fps with 100 ms image pacing), or the scene art could not be loaded in the projector tab | Move the phone closer to the glasses. The schematic map is the planned fallback; the projector console logs `[EVF] map picture skipped (…)`. |
| Action fails with `forbidden_actor` / `actor_missing` | The character was deleted or you no longer own it | Connect again and pick the right character. |

For deeper diagnosis see the [runbook](runbook.md).

---

## 🧪 Developer and tester setup

**Try the app without Even Hub (developer mode).** Sign in once at
`https://hub.evenrealities.com/login` with your Even account (that turns the account into a
developer account; there is no toggle), force-quit and reopen the Even Realities App, then
**Even Hub → Scan QR** and scan the QR of the Foundry pairing window. It opens the hosted app
page (`https://aiacos.github.io/EvenFoundryVTT/app/`) already paired; if it stays on
**First setup**, type the code in its **Code** field (on the *Connection* page of an older
pairing: **Pair again**). A sideloaded page **dies when the phone locks**: fine for
development, not for a session — players use the Even Hub app. For a verbose phone log, set
**Connection** to **Custom** and **Glasses app page (advanced)** to
`https://aiacos.github.io/EvenFoundryVTT/app/?debug=1` for one pairing, then **Restore default**.

**Connection (module settings, per browser).** One menu decides where the QR points; the two
address fields appear only for the choices that read them:

| Connection | App page | Relay | For |
|---|---|---|---|
| **Standard** (default) | hosted page | project relay | everyone |
| **Tailscale** | hosted page | **Relay (advanced)** if it is a tailnet address, else the hub on the machine Foundry is opened on (port 8787) | a table on one tailnet: a permanent link replaces the QR |
| **Local development** | `http://localhost:5173/` | project relay | `pnpm start --mode foundry` |
| **Custom** | **Glasses app page (advanced)** | **Relay (advanced)** | self-hosting |

**Try a pull request without building (preview channel).** Add the label `preview` to the pull
request (or run `gh workflow run preview.yml --ref <branch>`); when the *Preview* and *Pages*
workflows are green, install the module from
`https://github.com/Aiacos/EvenFoundryVTT/releases/download/preview/module.json`.
That module pairs with the app of the same commit (`…/preview/app/`) and updates from the same
channel. Go back by installing the normal manifest URL again. One preview exists at a time.

**Work on the code** (commands from the workspace `package.json` files):

```bash
pnpm install --frozen-lockfile
pnpm lint:ci && pnpm typecheck && pnpm test:coverage

pnpm start                                       # menu of everything below
EVF_FOUNDRY_MODULES="<FoundryData>/Data/modules" pnpm start --mode foundry   # build + copy the module, app on localhost
pnpm start --mode demo                           # demo HUD scenes on the LAN + QR, no Foundry needed
pnpm dev:glasses                                 # this checkout's app on the LAN against YOUR Foundry
pnpm start --mode hub                            # relay inside your tailnet (tailscale serve, port 8787)
RELAY_URL=wss://evf-relay.evf-relay.workers.dev pnpm --filter @evf/validation-harness validate:relay:skip-hardware
```

`pnpm start --mode foundry` builds the module, copies it into Foundry when
`EVF_FOUNDRY_MODULES` names its `Data/modules` folder (a local path or `user@host:/path`, via
rsync) and serves the app on `http://localhost:5173/`: set **Connection** to **Local
development** and open **Open the glasses view in the browser** from the pairing window — no
glasses needed.

`pnpm dev:glasses` (= `scripts/wizard.sh --mode live`) serves the app on the LAN, checks the
relay and prints its QR: scan it in developer mode, then type in the app the code that
**Connect G2 glasses** (Alt+G) shows — or pass it with `--code XXXX-XXXX-XXXX-XXXX` and one
scan pairs. Add
`--local-relay` to run the relay locally with `wrangler dev` (only with an `http://` Foundry:
an HTTPS page cannot open `ws://` on the LAN). `bash scripts/wizard.sh --help` lists every flag.

The LAN page is plain `http://`, so it is not a secure context and the browser hides WebCrypto
there: the channel then loads its audited software fallback (same algorithms, same bytes on the
wire), and the phone boot line reads `secure no · crypto fallback` — expected. The same fallback
covers a Foundry served over `http://192.168…`. For `pnpm dev:glasses` leave **Connection** on
**Standard**: the wizard prints its own QR for the LAN app.

---

## 📚 See also

- [Runbook](runbook.md) — diagnosis, relay and Pages operation, self-hosting a relay.
- [ADR-0019](architecture/0019-relay-pairing-player-projector.md) — why the phone never logs into Foundry.
- [Even Hub packaging](release/evenhub.md) — the `.ehpk`, beta group and store review.
- [Project wiki](wiki/Home.md) (Italian) — the same steps by audience.
- [G2 sheet UX](design/g2-sheet-ux.html) — glasses HUD design and screens.
- [Firmware compatibility](firmware-compatibility.md) — SDK / Even App versions.
- [Privacy](privacy.md) — what the relay and the app see.
