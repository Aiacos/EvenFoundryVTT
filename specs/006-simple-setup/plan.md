# 006 — Plan

1. `foundry-module/src/direct/connection.ts`: presets, resolution, legacy mapping, preview
   detection (pure, tested first).
2. `settings.ts`: `connection` + hidden `setupDone`; `pairingEndpoints()` through the preset;
   reset follows the URLs; `firstRun()` before the projector starts.
3. `settings-form.ts`: show / hide the URL fields; `players-button.ts`: the button and its state.
4. `PairG2App`: defaults of this build for the notices; «Usa Tailscale».
5. `scripts/wizard.sh`: menu, `foundry` and `hub` modes; `package.json` `start`.
6. `scripts/stamp-module.mjs` shared by release and preview; `preview.yml`; `pages.yml`
   `/preview/app/`.
7. README in three steps, guides, wiki, runbook, tracking files.
