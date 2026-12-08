# 📊 Status

The project at a glance. Every bar is counted from the file it links; refresh it in the commit
that changes the count ([CLAUDE.md P12](CLAUDE.md)). Checked by `scripts/check-tracking-files.mjs`.

Spec **v0.13.0** · constitution **v1.4.1** · updated 2026-12-07.

## 🗺️ Milestones

`███████████████░░░░░` 75% (6/8) — milestones shipped ([Specs.md §10](Specs.md), [CHANGELOG.md](CHANGELOG.md))

```mermaid
flowchart LR
  A[v0.9.11–0.9.13<br>bridge MVP]:::done --> B[v0.9.14–0.11.0<br>raster HUD]:::done
  B --> C[v0.12.0<br>direct streaming]:::done --> D[v0.13.0<br>relay pairing]:::done
  D --> E[Tailnet link + browser view<br>ADR-0020 Amd 1 · ADR-0021]:::now --> F[Hardware UAT<br>G2 + R1]:::next --> G[Even Hub store]:::next
  classDef done fill:#14532d,stroke:#22c55e,color:#fff
  classDef now fill:#713f12,stroke:#eab308,color:#fff
  classDef next fill:#1f2937,stroke:#6b7280,color:#fff
```

## ✅ Current feature — relay pairing (specs/004)

`██████████████████░░` 90% (26/29) — tasks done ([tasks.md](specs/004-relay-pairing/tasks.md))

## ✅ Browser view (specs/005)

`██████████████████░░` 88% (7/8) — tasks done ([tasks.md](specs/005-browser-view/tasks.md))

## ✅ Simple setup (specs/006)

`███████████████░░░░░` 73% (8/11) — tasks done ([tasks.md](specs/006-simple-setup/tasks.md))

## 📝 Next release

`████████████████████` 100% (47/47) — unreleased lines ready ([CHANGELOG.md](CHANGELOG.md))

## 🔐 Security controls

`███████████████████░` 93% (25/27) — controls verified ([SECURITY.md](SECURITY.md))

## 🏗️ Architecture decisions

`██████████████████░░` 90% (19/21) — ADRs decided, 2 proposed ([index](docs/architecture/README.md))

## ⚡ Performance findings

`███░░░░░░░░░░░░░░░░░` 17% (2/12) — audit findings fixed ([audit 2026-12-07](docs/perf/glasses-audit-2026-12-07.md))

## 🧹 Open work by area

55 open items in [TODO.md](TODO.md).

```mermaid
pie showData
    "Maintainer" : 3
    "CI/CD" : 3
    "Hardware UAT" : 8
    "Pairing hardening" : 13
    "Project tailnet" : 3
    "Tailnet link" : 3
    "Review 2026-12-07" : 6
    "Performance" : 6
    "Simple setup" : 4
    "Plugins and web surfaces" : 4
    "Next features" : 2
```

## 🧪 Quality gates

| Gate | Where |
|---|---|
| Lint · typecheck · coverage ≥ 80 % | [`ci.yml`](.github/workflows/ci.yml) |
| Write path, socketlib, relay origin (Gates 8–10) | [`ci.yml`](.github/workflows/ci.yml) |
| Relay end-to-end (real relay + Chromium) | [`packages/e2e`](packages/e2e) |
| Tracking files format (this file's bars) | [`check-tracking-files.mjs`](scripts/check-tracking-files.mjs) |
| Hardware GO/NO-GO (deferred) | [`validation-harness`](packages/validation-harness) |
