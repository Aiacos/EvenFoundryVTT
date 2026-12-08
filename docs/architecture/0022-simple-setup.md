---
status: accepted
date: 2026-12-08
deciders: maintainer
consulted: —
informed: foundry-module, g2-app, CI
---

# ADR-0022: Simple setup — one connection choice, one visible button, one start command, a preview channel

## Status

Accepted and implemented 2026-12-08 (`specs/006-simple-setup/`). Unit-tested; `pnpm start`
tried on Linux (Foundry mode end to end, hub mode up to Tailscale's permission check). Not yet
seen in a live Foundry: the settings form, the Players-list button, the preview workflows.

## Context and Problem Statement

The maintainer asked to make installing and starting simpler. The architecture already needs
no server, no login and no HTTPS (ADR-0019); what was hard was around it:

- the README offered three ways to load the app before saying which one a player wants;
- the pairing window was reachable only by right-click, `Alt+G` or the settings — all need to
  be known beforehand;
- a developer or a Tailscale table had to type two URLs per browser, and the same tester had
  to run a build, a copy, a dev server and sometimes a relay and `tailscale serve` by hand;
- trying a branch meant building it locally.

## Decision Drivers

- A player follows three steps and sets nothing (Core Value: no fiddling at the table).
- No protocol, relay or pairing change; nothing new for the store app.
- One implementation per concern: extend the wizard and the settings, add no second tool (P8).

## Decision Outcome

1. **Connection preset** (client setting `connection`,
   [`connection.ts`](../../packages/foundry-module/src/direct/connection.ts)): *Standard* ·
   *Tailscale* · *Sviluppo locale* · *Personalizzato*. The two URL settings stay but are read
   only by *Personalizzato* (and the relay by *Tailscale*); the settings form shows them only
   then. Browsers that had set a URL before get the matching preset on their first load.
   «Ripristina predefinito» returns to *Standard* once both URLs are the defaults.
2. **Tailscale without typing:** with Foundry opened on a `*.ts.net` name the pairing window
   offers «Usa Tailscale»; the preset's relay defaults to the hub on that machine, port 8787.
3. **Visible entry:** an «Occhiali G2» button under the Players list
   ([`players-button.ts`](../../packages/foundry-module/src/direct/players-button.ts)) with a
   dot for the connection state, and one notification the first time a browser without paired
   glasses loads the module. A notification, not a dialog: most players at a table have no
   glasses.
4. **`pnpm start`** = the existing wizard with a menu and two new modes: `foundry` (module
   build, optional copy into Foundry via `EVF_FOUNDRY_MODULES`, app on `localhost:5173` for the
   browser view) and `hub` (relay on loopback + `tailscale serve --https=8787`, in the
   foreground so it is unpublished on exit; its own port so a service already on 443 stays).
5. **Preview channel** ([`preview.yml`](../../.github/workflows/preview.yml)): a pull request
   labelled `preview` is published as the rolling pre-release `preview` (never `latest`), and
   `pages.yml` publishes the app of that tag under `/preview/app/`. A module installed from the
   preview manifest pairs with that app page by itself (detected from its `manifest` URL).
   Version `<package version>-preview.<run number>`: Foundry 14.371's `isNewerVersion` orders
   these by run number (checked 2026-12-08).
6. **Docs:** README install = three steps; everything else under «Try it without the store».

### Consequences

- **Good:** nothing to configure for players; one command and one menu for testers; a branch
  can be tried from a URL.
- **Bad:** one more setting key and a hidden first-run flag; `pages.yml` now builds code from
  the `preview` tag (only maintainers can move it — SECURITY.md); one preview at a time.
- **Neutral:** the URL settings keep their names, so existing guides and stored values hold.

### Rejected

- Auto-detecting everything (no setting at all): a relay inside a tailnet cannot be found
  without asking, and a wrong guess leaves the window on «Relay ✗».
- A welcome dialog: intrusive for the players without glasses.
- A second script beside the wizard, or a Node CLI: two tools for one job.
- Serving the preview app from the relay Worker or a third-party CDN: new infrastructure and a
  new trusted party for a test build.

## Confirmation

`connection.test.ts` CN-01…08, `settings-form.test.ts` SF-01…04, `players-button.test.ts`
PB-01…05, `module.test.ts` MOD-02…02i, `PairG2App.test.ts` PA-13c…e; `actionlint` on the
workflows; `scripts/stamp-module.mjs` compared byte for byte with the release workflow's
former inline code.
