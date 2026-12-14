# ⚡ Glasses performance audit — 2026-12-07

Code review of the path Foundry → relay → phone → G2, plus measurements on a desktop
(Node 24, one run each, median of 200 where noted). **Nothing here was measured on a real G2**:
BLE throughput, host latency and phone CPU are hardware gates (TODO.md › Performance).

## 📊 Measured (desktop)

| What | Result |
|---|---|
| Tile PNG size (288×144, 4-bit) | ≈ 1.4–2.9 kB each; full repaint (3 image tiles) ≈ 6.6 kB |
| One HP change | 2 tiles re-sent, 5 189 B (the HP box crosses the split at x = 288) |
| Sheet render (all zones) | 2.13 ms median |
| `encodePng` per tile | 2.9–4.1 ms |
| Seal a 3 kB envelope (WebCrypto) | ≈ 0.2–0.3 ms |
| `g2-app` main bundle | 500.2 kB (158 kB gzip) |

At the documented 10–30 kB/s of BLE a full repaint is ≈ 0.2–0.7 s and an HP change
≈ 0.2–0.5 s (estimate from the sizes above, not measured).

## ✅ Budgets respected (read in code, covered by tests)

- Map ≤ 1 fps and only when its hash changes; one image at a time, ≥ 100 ms apart, measured from
  the end of the previous send; per-tile hash skip; a newer tile replaces a queued one.

## 🐞 Findings

| # | Finding | State |
|---|---|---|
| P1 | Art cache (64) smaller than the pictures a scene may carry (128): every render evicted what it needed, so pictures were decoded again on each frame | **fixed** — 192, regression test in `image.test.ts` |
| P2 | Spell slots, resources, items and effects never pushed a character update (stale sheet until the next HP change) | **fixed** — `hook-subscribers.ts`, one snapshot per actor per 100 ms |
| P3 | Text updates are not coalesced latest-wins (a burst sends every intermediate text) | open |
| P4 | HP box straddles two tiles: the commonest change costs two images | open (layout change, INV-1) |
| P5 | A tile whose send timed out is sent again unchanged | open |
| P6 | Every reconnect re-sends all map pictures | open (needs an asset digest in `hello`) |
| P7 | Duplicate snapshot `get` loop at welcome; `combat.targets` refreshes the map | open |
| P8 | Background decoded at up to 2048 px, then pixelated to 144 px | open (cap 768) |
| P9 | Two renders per delta (`lastSyncAt` changes the store again); no memo of unchanged zones | open |
| P10 | Character / combat pushes are not coalesced on the projector | partly (embedded documents only) |
| P11 | Offline dim costs 2.6× a normal render | open (lookup table) |
| P12 | Pixel primitives write pixel by pixel | open (span fills) |

No benchmark files exist yet and CI has no bundle-size gate: both are in `TODO.md`.
