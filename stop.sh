#!/usr/bin/env bash
# Stops exactly the processes recorded in .pids (and their children).
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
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

if [ ! -f "$PIDS_FILE" ]; then
  echo "Nothing to stop (.pids not found)."
  exit 0
fi
while read -r pid; do
  [ -n "$pid" ] && kill_tree "$pid"
done <"$PIDS_FILE"
rm -f "$PIDS_FILE"
echo "Stopped."
