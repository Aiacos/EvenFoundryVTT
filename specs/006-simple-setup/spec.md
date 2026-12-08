# 006 — Simple setup

**Status: implemented (2026-12-08); live checks open.** Decision: [ADR-0022](../../docs/architecture/0022-simple-setup.md).

## Goal

Installing and starting take as few steps and choices as possible, for players and for whoever
tests a new version.

## Requirements

- R1 A player installs in three steps and sets nothing.
- R2 The pairing window is one visible click away; the button shows whether glasses are connected.
- R3 One setting (Connection) replaces typing URLs; the URL fields show only when read.
- R4 URLs set before this version keep working (preset chosen on first load).
- R5 On a `*.ts.net` Foundry the window offers the Tailscale link by itself.
- R6 `pnpm start` starts every developer flow from one menu; it never touches a service that
  Tailscale already serves on 443.
- R7 A labelled pull request can be installed in Foundry from a manifest URL, with its own app.
- R8 IT + EN strings for everything new.

## Known limitations

- The settings form and the Players-list button were tested against a DOM built from Foundry's
  documented structure and one look at a live 14.371 Players list, not inside a running module.
- Hub mode needs `sudo tailscale set --operator=$USER` once; WebSocket through `tailscale serve`
  is still unverified (gate T1).
- One preview at a time; the preview workflows have not run yet.
