#!/usr/bin/env bash
# Local launcher: backend (Spring), BFF (Apollo), frontend (Vite). Runs under Git Bash, Linux, macOS.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
PIDS_FILE="$ROOT/.pids"

children_of() {
  if command -v pgrep >/dev/null 2>&1; then
    pgrep -P "$1" 2>/dev/null || true
  elif [ -d /proc/self ]; then
    local f
    for f in /proc/[0-9]*/stat; do
      awk -v p="$1" '{ sub(/^[0-9]+ \(.*\) /, ""); if ($2 == p) print "x" }' "$f" 2>/dev/null | grep -q x && basename "$(dirname "$f")"
    done
  fi
  return 0
}

kill_tree() {
  local pid="$1" child
  for child in $(children_of "$pid"); do kill_tree "$child"; done
  kill "$pid" 2>/dev/null || true
  if command -v taskkill >/dev/null 2>&1; then taskkill //F //T //PID "$pid" >/dev/null 2>&1 || true; fi
}

stop_recorded() {
  if [ -f "$PIDS_FILE" ]; then
    while read -r pid || [ -n "$pid" ]; do
      if [ -n "$pid" ]; then kill_tree "$pid"; fi
    done <"$PIDS_FILE" || true
    rm -f "$PIDS_FILE"
    sleep 1
  fi
}

fail() { echo "ERROR: $*" >&2; stop_recorded; exit 1; }

stop_recorded

# ---- prerequisites ----
command -v java >/dev/null 2>&1 || { echo "ERROR: JDK 21 not found (java missing)." >&2; exit 1; }
JAVA_MAJOR="$(java -version 2>&1 | head -1 | sed -E 's/.*version "([0-9]+).*/\1/')"
[ "${JAVA_MAJOR:-0}" -ge 21 ] 2>/dev/null || { echo "ERROR: JDK 21+ required, found ${JAVA_MAJOR:-unknown}." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "ERROR: Node.js not found." >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "ERROR: npm not found." >&2; exit 1; }
REQ_NODE="$(node -p "require('./bff/package.json').engines.node")"
node -e '
const need = process.argv[1].replace(/[^0-9.]/g, "").split(".").map(Number);
const have = process.versions.node.split(".").map(Number);
for (let i = 0; i < 3; i++) { if ((have[i]||0) > (need[i]||0)) process.exit(0); if ((have[i]||0) < (need[i]||0)) process.exit(1); }
' "$REQ_NODE" || { echo "ERROR: Node.js $REQ_NODE required, found $(node -v)." >&2; exit 1; }

# ---- ports (picked first) ----
pick_port() {
  node -e '
const net = require("net");
const taken = new Set(process.argv.slice(1).map(Number));
let port = taken.values().next().value;
taken.delete(port);
const tryPort = () => {
  if (taken.has(port)) { port++; return tryPort(); }
  const s = net.createServer();
  s.once("error", () => { port++; tryPort(); });
  s.listen(port, () => s.close(() => console.log(port)));
};
tryPort();
' "$@"
}
BACKEND_PORT="$(pick_port 8080)"
BFF_PORT="$(pick_port 4000 "$BACKEND_PORT")"
FRONTEND_PORT="$(pick_port 5173 "$BACKEND_PORT" "$BFF_PORT")"
export BACKEND_PORT SERVER_PORT="$BACKEND_PORT" E2E_BACKEND_PORT="$BACKEND_PORT"
export BFF_PORT PORT="$BFF_PORT"
export FRONTEND_PORT
BFF_BACKEND_URL="http://localhost:$BACKEND_PORT"
echo "Ports: backend=$BACKEND_PORT bff=$BFF_PORT frontend=$FRONTEND_PORT"

wait_for() { # name url pid
  local name="$1" url="$2" pid="$3" i
  # No process id means nothing was launched, so there is nothing to wait for.
  if [ -z "$pid" ]; then echo "$name was not started; skipping readiness wait." >&2; return 0; fi
  for i in $(seq 1 120); do
    if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then fail "$name process exited before becoming ready (see $ROOT/.logs/)."; fi
    if curl -fs -o /dev/null "$url" 2>/dev/null; then echo "$name ready: $url"; return 0; fi
    sleep 2
  done
  fail "$name did not become ready at $url within 240 seconds."
}

mkdir -p "$ROOT/.logs"

# ---- backend ----
cd "$ROOT/backend"
[ -f .env ] || cp dev.env .env
if ! grep -Eq '^JWT_SECRET_KEY=.+' .env; then
  node -e '
const fs = require("fs");
const key = require("crypto").randomBytes(48).toString("hex");
let text = fs.readFileSync(".env", "utf8");
text = /^JWT_SECRET_KEY=.*$/m.test(text) ? text.replace(/^JWT_SECRET_KEY=.*$/m, "JWT_SECRET_KEY=" + key) : text.replace(/\n?$/, "\n") + "JWT_SECRET_KEY=" + key + "\n";
fs.writeFileSync(".env", text);
'
fi
echo "Building backend..."
./mvnw -q -B -ntp -DskipTests package || fail "Backend build failed."
JAR="$(ls target/*.jar | grep -v '\.original$' | head -1)"
BACKEND_PID=""
java -jar "$JAR" >"$ROOT/.logs/backend.log" 2>&1 & BACKEND_PID="${!:-}"
[ -z "$BACKEND_PID" ] || echo "$BACKEND_PID" >>"$PIDS_FILE"
wait_for "Backend" "http://localhost:$BACKEND_PORT/actuator/health/readiness" "$BACKEND_PID"

# ---- BFF ----
cd "$ROOT/bff"
npm ci --no-audit --no-fund >"$ROOT/.logs/bff-install.log" 2>&1 || fail "BFF npm ci failed (see .logs/bff-install.log)."
BFF_PID=""
BACKEND_URL="$BFF_BACKEND_URL" npm run dev >"$ROOT/.logs/bff.log" 2>&1 & BFF_PID="${!:-}"
[ -z "$BFF_PID" ] || echo "$BFF_PID" >>"$PIDS_FILE"
wait_for "BFF" "http://localhost:$BFF_PORT/health/ready" "$BFF_PID"

# ---- frontend ----
cd "$ROOT/frontend"
npm ci --no-audit --no-fund >"$ROOT/.logs/frontend-install.log" 2>&1 || fail "Frontend npm ci failed (see .logs/frontend-install.log)."
FRONTEND_PID=""
npm run dev -- --port "$FRONTEND_PORT" --strictPort >"$ROOT/.logs/frontend.log" 2>&1 & FRONTEND_PID="${!:-}"
[ -z "$FRONTEND_PID" ] || echo "$FRONTEND_PID" >>"$PIDS_FILE"
wait_for "Frontend" "http://localhost:$FRONTEND_PORT/" "$FRONTEND_PID"

cd "$ROOT"
SEED_EMAIL="$(grep -E '^APP_SEED_EMAIL=' backend/dev.env | cut -d= -f2-)"
SEED_PASSWORD="$(grep -E '^APP_SEED_PASSWORD=' backend/dev.env | cut -d= -f2-)"
SEED_EMAIL_2="$(grep -E '^APP_SEED_EMAIL_2=' backend/dev.env | cut -d= -f2-)"
SEED_PASSWORD_2="$(grep -E '^APP_SEED_PASSWORD_2=' backend/dev.env | cut -d= -f2-)"
echo
echo "Frontend:        http://localhost:$FRONTEND_PORT/"
echo "GraphQL (BFF):   http://localhost:$BFF_PORT/graphql"
echo "Backend Swagger: http://localhost:$BACKEND_PORT/swagger-ui/index.html"
echo "Sign in:         $SEED_EMAIL / $SEED_PASSWORD"
echo "                 $SEED_EMAIL_2 / $SEED_PASSWORD_2"
echo "Logs: $ROOT/.logs/   Stop with ./stop.sh"

wait
