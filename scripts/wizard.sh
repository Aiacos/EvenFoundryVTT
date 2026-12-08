#!/usr/bin/env bash
# EvenFoundryVTT — start wizard (`pnpm start`).
#
# One entry point for everything a developer or tester starts by hand (ADR-0022). Without
# `--mode`, in a terminal, it asks which one. The glasses modes prepare the app for real
# Even Realities G2 hardware and print the QR to scan with the Even Realities App
# (Developer Mode → Even Hub tab → "Scan QR", per hub.evenrealities.com/docs/test/local-testing).
#
# Modes
#   foundry  try this checkout with YOUR Foundry, no glasses needed: builds the module,
#            copies it into Foundry when EVF_FOUNDRY_MODULES is set (the `Data/modules`
#            folder: a local path or an rsync target `user@host:/path`), and serves the app
#            on http://localhost:5173/. In Foundry choose Connection = «Sviluppo locale»
#            (module settings), then Alt+G → «Apri la vista occhiali nel browser».
#   hub      the relay inside your tailnet (ADR-0020 Amendment 1): runs the relay of this
#            checkout on 127.0.0.1 and publishes it with `tailscale serve` on its own
#            HTTPS port, https://<this machine>.<tailnet>.ts.net:8787 (whatever the machine
#            already serves on 443 is left alone). In Foundry choose Connection =
#            «Tailscale»: the pairing window shows a permanent link instead of the QR.
#   demo     (default outside a terminal) local Vite dev server on the LAN with scripted HUD scenes
#            (?demo=…) — no Foundry needed. Checks the real-host page geometry,
#            fonts, map and gestures.
#   build    production bundle (vite build → packages/g2-app/dist) served on the LAN with
#            `vite preview` — same demo scenes, but the exact bytes that ship.
#   live     the real pairing flow against YOUR Foundry (ADR-0019), with the app from
#            this checkout: serves it on the LAN, checks the relay and prints the QR of
#            the dev app. Scan it with the Even Realities App, then type on the phone the
#            code Foundry shows in «Collega occhiali G2» (Alt+G) — or pass that code with
#            `--code XXXX-XXXX-XXXX-XXXX` and the QR pairs in one scan. The LAN page is
#            plain http (not a secure context, no WebCrypto): pairing works through the
#            built-in crypto fallback. Leave Foundry's Connection on «Standard»: only
#            this terminal QR opens the LAN app.
#            `--local-relay` also runs the relay here (`wrangler dev`) — only for an
#            http:// Foundry (an https page cannot open ws:// on the LAN).
#            `pnpm dev:glasses` = this mode.
#
# Usage
#   scripts/wizard.sh [--mode foundry|hub|demo|build|live] [--scene tour|explore|combat-my-turn|…]
#                     [--dwell MS] [--port N] [--local-relay] [--code CODE] [--ip ADDR] [--no-firewall]
#                     [--debug] [--yes] [--help]
#
# Needs: bash, Node 24 + pnpm (repo toolchain), curl. The QR is drawn by the official
# @evenrealities/evenhub-cli (fetched with npx). Stop with Ctrl-C: the dev server is
# stopped and a firewall port opened by the wizard is closed again.

set -euo pipefail

# ─── defaults ────────────────────────────────────────────────────────────────
MODE=""
SCENE="tour"
DWELL=""
PORT="5173"
PORT_EXPLICIT=0
LOCAL_RELAY=0
PAIR_CODE=""
RELAY_PORT="8787"
DEV_RELAY=""
LAN_IP=""
FIREWALL=1
DEBUG=0
ASSUME_YES=0
EVENHUB_CLI="@evenrealities/evenhub-cli@0.1.14"
SCENES="tour explore combat-my-turn actions target spells result reaction saves dying unpaired connecting offline code-pending code-unanswered actor replaced"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="${ROOT}/packages/g2-app/.wizard"
SERVER_PID=""
RELAY_PID=""
SERVE_PID=""
RELAY_BIND="0.0.0.0"
FIREWALL_PORTS=()

# ─── output helpers ──────────────────────────────────────────────────────────
if [[ -t 1 ]]; then
  B=$'\e[1m'; G=$'\e[32m'; Y=$'\e[33m'; R=$'\e[31m'; C=$'\e[36m'; N=$'\e[0m'
else
  B=""; G=""; Y=""; R=""; C=""; N=""
fi
step() { printf '\n%s▸ %s%s\n' "$B$C" "$*" "$N"; }
ok()   { printf '  %s✓%s %s\n' "$G" "$N" "$*"; }
warn() { printf '  %s!%s %s\n' "$Y" "$N" "$*"; }
die()  { printf '  %s✗ %s%s\n' "$R" "$*" "$N" >&2; exit 1; }

usage() { # the comment block at the top of this file, up to the first code line
  awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "${BASH_SOURCE[0]}"
}

confirm() { # confirm "question" → 0 yes / 1 no (default no; --yes answers yes)
  [[ $ASSUME_YES -eq 1 ]] && return 0
  [[ -t 0 ]] || return 1
  local answer
  read -r -p "  $1 [s/N] " answer
  [[ "$answer" =~ ^[sSyY]$ ]]
}

# ─── arguments ───────────────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="${2:-}"; shift 2 ;;
    --scene) SCENE="${2:-}"; shift 2 ;;
    --dwell) DWELL="${2:-}"; shift 2 ;;
    --port) PORT="${2:-}"; PORT_EXPLICIT=1; shift 2 ;;
    --local-relay) LOCAL_RELAY=1; shift ;;
    --code) PAIR_CODE="${2:-}"; shift 2 ;;
    --ip) LAN_IP="${2:-}"; shift 2 ;;
    --no-firewall) FIREWALL=0; shift ;;
    --debug) DEBUG=1; shift ;;
    --yes|-y) ASSUME_YES=1; shift ;;
    --help|-h) usage; exit 0 ;;
    *) usage; die "unknown option: $1" ;;
  esac
done

choose_mode() { # no --mode: ask in a terminal, keep the old default (demo) elsewhere
  if [[ ! -t 0 || ! -t 1 ]]; then MODE="demo"; return 0; fi
  cat <<MENU
${B}EvenFoundryVTT · start${N}

  1) Try with my Foundry, in the browser   (module build + app on this PC)
  2) Demo scenes on the glasses            (no Foundry)
  3) Real pairing on the glasses           (app of this checkout on the LAN)
  4) Tailscale hub                         (relay inside my tailnet)
  5) Demo scenes, production bundle        (the exact bytes that ship)

MENU
  local answer
  read -r -p "  Choice [1-5]: " answer
  case "$answer" in
    1) MODE="foundry" ;; 2) MODE="demo" ;; 3) MODE="live" ;; 4) MODE="hub" ;; 5) MODE="build" ;;
    *) die "choose a number from 1 to 5" ;;
  esac
}
[[ -n "$MODE" ]] || choose_mode

case "$MODE" in
  demo|build|live|foundry|hub) ;;
  *) die "--mode must be foundry, hub, demo, build or live" ;;
esac
[[ "$PORT" =~ ^[0-9]+$ ]] || die "--port must be a number"
if [[ "$MODE" == "demo" || "$MODE" == "build" ]] && ! grep -qw -- "$SCENE" <<<"$SCENES"; then
  die "unknown --scene '$SCENE' (one of: $SCENES)"
fi
[[ -z "$DWELL" || "$DWELL" =~ ^[0-9]+$ ]] || die "--dwell must be milliseconds"
if [[ -n "$PAIR_CODE" ]]; then
  # Same normalisation as the app: uppercase, no separators, O→0, I/L→1; 16 chars.
  PAIR_CODE="$(tr '[:lower:]' '[:upper:]' <<<"$PAIR_CODE" | tr -d ' -' | tr 'O' '0' | tr 'IL' '11')"
  [[ "$PAIR_CODE" =~ ^[0-9A-HJKMNP-TV-Z]{16}$ ]] || die "--code must be the 16-character code shown in Foundry"
fi
if [[ "$SCENE" == "tour" && -z "$DWELL" ]]; then DWELL=6000; fi

# ─── cleanup on exit ─────────────────────────────────────────────────────────
cleanup() {
  local pid port
  for pid in "$SERVER_PID" "$RELAY_PID" "$SERVE_PID"; do
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || true
    fi
  done
  if [[ -n "$SERVER_PID$RELAY_PID" ]]; then printf '\n  dev servers stopped\n'; fi
  for port in "${FIREWALL_PORTS[@]}"; do
    if sudo firewall-cmd --remove-port="${port}/tcp" >/dev/null 2>&1; then
      printf '  firewall port %s/tcp closed again\n' "$port"
    fi
  done
}
trap cleanup EXIT
trap 'exit 130' INT TERM

# ─── steps ───────────────────────────────────────────────────────────────────
check_toolchain() {
  step "Toolchain"
  command -v node >/dev/null || die "Node.js not found (repo uses Node $(cat "$ROOT/.nvmrc"))"
  command -v pnpm >/dev/null || die "pnpm not found (corepack enable)"
  command -v curl >/dev/null || die "curl not found"
  ok "node $(node --version) · pnpm $(pnpm --version)"
  if [[ ! -d "$ROOT/node_modules" ]]; then
    warn "dependencies missing — installing"
    (cd "$ROOT" && pnpm install --frozen-lockfile)
  fi
  ok "dependencies installed"
}

detect_ip() {
  step "LAN address"
  if [[ -z "$LAN_IP" ]]; then
    LAN_IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i=1;i<NF;i++) if ($i=="src") {print $(i+1); exit}}')"
    [[ -n "$LAN_IP" ]] || LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
  fi
  [[ -n "$LAN_IP" ]] || die "cannot detect the LAN IP — pass --ip 192.168.x.y"
  ok "$LAN_IP (phone and PC must be on this network; client-isolated Wi-Fi won't work)"
}

open_firewall() { # open_firewall PORT
  local port="$1"
  [[ $FIREWALL -eq 1 ]] || return 0
  command -v firewall-cmd >/dev/null || return 0
  sudo -n true 2>/dev/null || [[ -t 0 ]] || { warn "firewalld present; run with a TTY or --no-firewall"; return 0; }
  if ! firewall-cmd --state >/dev/null 2>&1; then return 0; fi
  if firewall-cmd --query-port="${port}/tcp" >/dev/null 2>&1; then
    ok "firewall already allows ${port}/tcp"
    return 0
  fi
  step "Firewall"
  if confirm "Open ${port}/tcp in firewalld until this wizard exits (sudo)?"; then
    if sudo firewall-cmd --add-port="${port}/tcp" >/dev/null; then
      FIREWALL_PORTS+=("$port")
      ok "${port}/tcp open (runtime only — closed on exit)"
    fi
  else
    warn "port left closed — the phone may not reach ${LAN_IP}:${port}"
  fi
}

port_busy() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

pick_port() { # keep --port as given; otherwise take the first free port from 5173 up
  if port_busy "$PORT"; then
    [[ $PORT_EXPLICIT -eq 1 ]] && die "port ${PORT} is already in use — choose another --port"
    local p
    for p in $(seq "$PORT" $((PORT + 20))); do
      if ! port_busy "$p"; then
        warn "port ${PORT} busy (another dev server?) — using ${p}"
        PORT="$p"
        return 0
      fi
    done
    die "no free port in ${PORT}–$((PORT + 20)) — pass --port N"
  fi
}

start_server() {
  mkdir -p "$LOG_DIR"
  local log="$LOG_DIR/server.log" cmd
  if [[ "$MODE" == "build" ]]; then
    step "Production build"
    (cd "$ROOT" && pnpm --filter @evf/g2-app build >"$LOG_DIR/build.log" 2>&1) \
      || die "build failed — see $LOG_DIR/build.log"
    ok "bundle in packages/g2-app/dist"
    cmd="preview"
  else
    cmd="dev"
  fi
  step "Starting the app on the LAN (vite ${cmd})"
  (cd "$ROOT/packages/g2-app" && VITE_RELAY_URL="$DEV_RELAY" \
    exec pnpm exec vite "$cmd" --host 0.0.0.0 --port "$PORT" --strictPort) \
    >"$log" 2>&1 &
  SERVER_PID=$!
  for _ in $(seq 1 60); do
    if curl -fs -o /dev/null "http://127.0.0.1:${PORT}/" 2>/dev/null; then
      ok "serving http://${LAN_IP}:${PORT}/ (log: packages/g2-app/.wizard/server.log)"
      return 0
    fi
    kill -0 "$SERVER_PID" 2>/dev/null || die "server exited — see $log"
    sleep 0.5
  done
  die "server did not answer within 30 s — see $log"
}

start_relay() { # the relay of this checkout (wrangler dev): on the LAN, or loopback for the hub
  step "Starting the relay (wrangler dev ${RELAY_BIND}:${RELAY_PORT})"
  mkdir -p "$LOG_DIR"
  (cd "$ROOT/packages/relay" && exec npx wrangler dev --ip "$RELAY_BIND" --port "$RELAY_PORT") \
    >"$LOG_DIR/relay.log" 2>&1 &
  RELAY_PID=$!
  for _ in $(seq 1 90); do
    if curl -fs -o /dev/null "http://127.0.0.1:${RELAY_PORT}/health" 2>/dev/null; then
      DEV_RELAY="ws://${LAN_IP}:${RELAY_PORT}"
      ok "relay on ${DEV_RELAY} (log: packages/g2-app/.wizard/relay.log)"
      return 0
    fi
    kill -0 "$RELAY_PID" 2>/dev/null || die "relay exited — see $LOG_DIR/relay.log"
    sleep 0.5
  done
  die "relay did not answer within 45 s — see $LOG_DIR/relay.log"
}

check_relay() { # the production relay must answer before a live test
  local url
  url="$(sed -n "s/.*DEFAULT_RELAY_URL = 'wss:\/\/\([^']*\)'.*/https:\/\/\1/p" \
    "$ROOT/packages/shared-protocol/src/direct/relay.ts")"
  step "Relay (${url})"
  if curl -fsS --max-time 10 "${url}/health" >/dev/null 2>&1; then
    ok "production relay answers"
  else
    warn "production relay not reachable — deploy it (docs/runbook.md) or use --local-relay"
  fi
}

show_qr() {
  local url="$1" debug_note=""
  [[ $DEBUG -eq 1 ]] && debug_note=" (debug channel on: window.__evf, captured warnings)"
  step "Scan this QR with the Even Realities App"
  npx -y "$EVENHUB_CLI" qr --url "$url" 2>/dev/null \
    || { warn "could not draw the QR with $EVENHUB_CLI — open the URL above as a QR generator input"; }
  cat <<EOF

  ${B}On the phone${N} (first time only: steps 1–2)
    1. Have an Even Realities account (created in the Even Realities App)
    2. Sign in once at ${B}https://hub.evenrealities.com/login${N} — that makes the account a
       developer account — then force-quit and reopen the Even Realities App
    3. Tab ${B}Even Hub${N} → ${B}Scan QR${N} → aim at the code above
    4. The glasses render the app within a second
       Logs: Developer Mode screen → developer console${debug_note}
    Note: a QR-loaded app stops when the phone backgrounds it — re-scan after a lock.

EOF
}

build_module() { # foundry mode: dist/module.js, copied into Foundry when a folder is given
  step "Foundry module"
  mkdir -p "$LOG_DIR"
  (cd "$ROOT" && pnpm --filter @evf/foundry-module build >"$LOG_DIR/module-build.log" 2>&1) \
    || die "module build failed — see $LOG_DIR/module-build.log"
  ok "built packages/foundry-module/dist"
  if [[ -z "${EVF_FOUNDRY_MODULES:-}" ]]; then
    warn "not copied into Foundry: set EVF_FOUNDRY_MODULES to its Data/modules folder"
    warn "(a local path or user@host:/path), or install the preview manifest (docs/setup-guide.md)"
    return 0
  fi
  command -v rsync >/dev/null || die "rsync not found (needed to copy the module into Foundry)"
  local dest="${EVF_FOUNDRY_MODULES%/}/evenfoundryvtt/"
  (cd "$ROOT/packages/foundry-module" \
    && rsync -a --delete --exclude '*.map' module.json dist lang templates styles "$dest") \
    || die "could not copy the module to $dest"
  ok "copied to $dest — reload the Foundry tab (F5)"
}

tailnet_name() { # MagicDNS name of this machine, without the trailing dot
  tailscale status --json 2>/dev/null \
    | node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{try{process.stdout.write((JSON.parse(s).Self.DNSName||"").replace(/\.$/,""))}catch{}})'
}

start_hub() { # hub mode: `tailscale serve` in the foreground of a child, stopped on exit
  local name="$1" log="$LOG_DIR/tailscale-serve.log"
  step "Publishing the relay inside the tailnet (tailscale serve, HTTPS port ${RELAY_PORT})"
  # Own HTTPS port: a foreground serve on 443 would take over what the machine serves there.
  tailscale serve --https="$RELAY_PORT" "$RELAY_PORT" >"$log" 2>&1 &
  SERVE_PID=$!
  for _ in $(seq 1 40); do
    if curl -fs --max-time 5 -o /dev/null "https://${name}:${RELAY_PORT}/health" 2>/dev/null; then
      ok "https://${name}:${RELAY_PORT}/health answers"
      return 0
    fi
    kill -0 "$SERVE_PID" 2>/dev/null \
      || die "tailscale serve exited — see $log (first time: sudo tailscale set --operator=\$USER, and HTTPS enabled for the tailnet)"
    sleep 0.5
  done
  die "https://${name}:${RELAY_PORT}/health did not answer within 20 s — see $log"
}

# ─── main ────────────────────────────────────────────────────────────────────
printf '%sEvenFoundryVTT · start wizard%s  (mode: %s)\n' "$B" "$N" "$MODE"

if [[ "$MODE" == "foundry" ]]; then
  check_toolchain
  # The «Sviluppo locale» preset opens exactly this address.
  if [[ "$PORT" != "5173" ]] || port_busy 5173; then
    die "«Sviluppo locale» opens http://localhost:5173/ — free port 5173 (another dev server?) and do not pass --port"
  fi
  build_module
  LAN_IP="localhost"
  start_server
  cat <<NEXT

  ${B}In Foundry${N}
    1. Configure Settings → EvenFoundryVTT → ${B}Connection${N} = ${B}Local development${N}
       (IT: Collegamento = Sviluppo locale), save and reload
    2. ${B}Alt+G${N} (or «G2 glasses» under the Players list) → ${B}Open the glasses view in the browser${N}
    3. The new tab shows sheet and map; ↑ ↓ Enter Esc are the ring gestures
  Without Foundry: http://localhost:${PORT}/?demo=combat-my-turn&view=1
  Back to normal: Connection = Standard (or «Restore default» in the pairing window).

  Edits to the app hot-reload; after editing the module run this again.
  Press ${B}Ctrl-C${N} to stop.
NEXT
  wait "$SERVER_PID"
  exit 0
fi

if [[ "$MODE" == "hub" ]]; then
  check_toolchain
  command -v tailscale >/dev/null || die "tailscale not found — https://tailscale.com/download"
  HUB_NAME="$(tailnet_name)"
  [[ -n "$HUB_NAME" ]] || die "this machine is not connected to a tailnet (tailscale up)"
  RELAY_BIND="127.0.0.1"
  LAN_IP="127.0.0.1"
  start_relay
  start_hub "$HUB_NAME"
  cat <<NEXT

  ${B}Hub${N}  wss://${HUB_NAME}:${RELAY_PORT}

  ${B}In Foundry${N} (each player's browser, once)
    • Foundry opened on this machine's tailnet name: ${B}Alt+G${N} → ${B}Use Tailscale${N}
    • Foundry elsewhere: Configure Settings → EvenFoundryVTT → ${B}Connection${N} = ${B}Tailscale${N}
      and ${B}Relay (advanced)${N} = ${B}wss://${HUB_NAME}:${RELAY_PORT}${N}
    The pairing window then shows a permanent link (and its QR) instead of the 5-minute QR.
  Phones and browsers must be in the same tailnet. Leave this terminal open while playing.

  Press ${B}Ctrl-C${N} to stop (the relay is unpublished).
NEXT
  wait "$RELAY_PID"
  exit 0
fi

if [[ "$MODE" == "live" ]]; then
  check_toolchain
  detect_ip
  pick_port
  open_firewall "$PORT"
  if [[ $LOCAL_RELAY -eq 1 ]]; then
    open_firewall "$RELAY_PORT"
    start_relay
  else
    check_relay
  fi
  start_server
  app_url="http://${LAN_IP}:${PORT}/"
  fragment=""
  if [[ -n "$PAIR_CODE" ]]; then
    fragment="#c=${PAIR_CODE}"
    [[ -n "$DEV_RELAY" ]] && fragment="${fragment}&relay=${DEV_RELAY}"
  fi
  show_qr "${app_url}${fragment}"
  if [[ -n "$PAIR_CODE" ]]; then
    printf '  This QR carries the code: one scan pairs the glasses with the Foundry tab that showed it.\n'
    printf '  Keep that Foundry tab open: the code works once, for 5 min (closing the window does not cancel it).\n'
    printf '  After a phone lock re-scan this same QR: the spent code is ignored and the app resumes its pairing.\n'
  else
    printf '  %sThen%s: in Foundry press %sAlt+G%s («Collega occhiali G2») and type the code it shows\n' "$B" "$N" "$B" "$N"
    printf '  in the app on the phone («Inserisci codice») — or re-run with %s--code XXXX-XXXX-XXXX-XXXX%s.\n' "$B" "$N"
  fi
  if [[ -n "$DEV_RELAY" ]]; then
    printf '  In Foundry set Connection = Custom and %sRelay (advanced)%s = %s%s%s (http:// Foundry only);\n' "$B" "$N" "$B" "$DEV_RELAY" "$N"
    printf '  put it back afterwards with %sRestore default%s in the pairing window.\n' "$B" "$N"
  fi
  printf '  This page is plain http (not a secure context): the phone boot line reads\n'
  printf '  %ssecure no · crypto fallback%s — expected here, pairing still works.\n' "$B" "$N"
  printf '\n  Edits hot-reload on the glasses.\n'
  printf '\n  Press %sCtrl-C%s to stop.\n' "$B" "$N"
  wait "$SERVER_PID"
  exit 0
fi

check_toolchain
detect_ip
pick_port
open_firewall "$PORT"
start_server

query="demo=${SCENE}"
[[ -n "$DWELL" ]] && query="${query}&dwell=${DWELL}"
[[ $DEBUG -eq 1 ]] && query="${query}&debug=1"
show_qr "http://${LAN_IP}:${PORT}/?${query}"

cat <<EOF
  ${B}What to check${N}
    • the D&D-sheet page appears (portrait · AC shield · HP · square map top-right);
      a full-screen layout instead means the host rejected the sheet grid
    • the two top-band tiles meet cleanly at the centre (x = 288)
    • legibility of numbers, pixelated map and portrait brightness
    • gestures: tap = actions · swipe = cursor · double-tap = back
      (single scene: --scene explore | combat-my-turn | actions | target | …)

  Press ${B}Ctrl-C${N} to stop.
EOF
wait "$SERVER_PID"
