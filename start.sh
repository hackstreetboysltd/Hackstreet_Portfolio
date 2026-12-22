#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
PORT=5173
URL="http://127.0.0.1:$PORT/"
SERVER_PID=""
ROOT="$(pwd)"

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required to start Hackstreet Portfolio." >&2
  exit 1
fi

if [ ! -f package.json ]; then
  echo "Missing package.json — run this from the Hackstreet_Portfolio repo root." >&2
  exit 1
fi

port_pids() {
  local port="${1:-$PORT}"
  local pids=""

  if command -v lsof >/dev/null 2>&1; then
    pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  fi

  if [ -z "$pids" ] && command -v ss >/dev/null 2>&1; then
    pids="$(ss -ltnpH "sport = :$port" 2>/dev/null | sed -n 's/.*pid=\([0-9][0-9]*\).*/\1/p' | sort -u || true)"
  fi

  if [ -z "$pids" ] && command -v fuser >/dev/null 2>&1; then
    pids="$(fuser "${port}/tcp" 2>/dev/null | tr ' ' '\n' || true)"
  fi

  printf '%s\n' "$pids" | awk 'NF && $1 != "'"$$"'"' | sort -u
}

# Vite command-lock can block a second `vite` for the same project even on another port.
project_vite_pids() {
  local pids=""
  local pid cmd
  for pid in $(pgrep -f "node .*vite" 2>/dev/null || true); do
    [ "$pid" = "$$" ] && continue
    cmd="$(ps -p "$pid" -o args= 2>/dev/null || true)"
    case "$cmd" in
      *"$ROOT"*) pids="$pids$pid"$'\n' ;;
    esac
  done
  if command -v pwdx >/dev/null 2>&1; then
    for pid in $(pgrep -f "[n]ode .*[v]ite|[v]ite" 2>/dev/null || true); do
      [ "$pid" = "$$" ] && continue
      case "$(pwdx "$pid" 2>/dev/null || true)" in
        *": $ROOT"*) pids="$pids$pid"$'\n' ;;
      esac
    done
  fi
  printf '%s' "$pids" | awk 'NF' | sort -u
}

pid_belongs_to_project() {
  local pid="$1"
  local cmd cwd
  cmd="$(ps -p "$pid" -o args= 2>/dev/null || true)"
  case "$cmd" in
    *"$ROOT"*) return 0 ;;
  esac
  if command -v pwdx >/dev/null 2>&1; then
    cwd="$(pwdx "$pid" 2>/dev/null || true)"
    case "$cwd" in
      *": $ROOT"*) return 0 ;;
    esac
  fi
  return 1
}

project_port_pids() {
  local port="$1"
  local pids pid kept=""
  pids="$(port_pids "$port")"
  for pid in $pids; do
    if pid_belongs_to_project "$pid"; then
      kept="$kept$pid"$'\n'
    fi
  done
  printf '%s' "$kept" | awk 'NF' | sort -u
}

foreign_port_pids() {
  local port="$1"
  local pids pid kept=""
  pids="$(port_pids "$port")"
  for pid in $pids; do
    if ! pid_belongs_to_project "$pid"; then
      kept="$kept$pid"$'\n'
    fi
  done
  printf '%s' "$kept" | awk 'NF' | sort -u
}

kill_pids() {
  local pids="$1"
  local label="$2"
  [ -n "$pids" ] || return 0

  echo "$label: $(echo "$pids" | tr '\n' ' '). Stopping them first."
  # shellcheck disable=SC2086
  kill $pids 2>/dev/null || true

  local _attempt
  for _attempt in 1 2 3 4 5 6 7 8 9 10; do
    local still=""
    local pid
    for pid in $pids; do
      if kill -0 "$pid" 2>/dev/null; then
        still="$still$pid"$'\n'
      fi
    done
    if [ -z "$(echo "$still" | awk 'NF')" ]; then
      return 0
    fi
    sleep 0.2
  done

  echo "Still running — forcing stop."
  # shellcheck disable=SC2086
  kill -9 $pids 2>/dev/null || true
  sleep 0.2
}

choose_port() {
  local port="$PORT"
  local foreign
  while [ "$port" -le 5199 ]; do
    foreign="$(foreign_port_pids "$port")"
    if [ -z "$foreign" ]; then
      PORT="$port"
      URL="http://127.0.0.1:$PORT/"
      return 0
    fi
    echo "Port $port is in use by another app (PID(s): $(echo "$foreign" | tr '\n' ' ')). Trying $((port + 1))."
    port=$((port + 1))
  done
  echo "Could not find a free port for Hackstreet Portfolio." >&2
  exit 1
}

free_project() {
  local pids
  pids="$(project_vite_pids)"
  if [ -n "$pids" ]; then
    kill_pids "$pids" "Existing Vite for this project (PID(s))"
  fi

  local port
  for port in "$PORT" 5174 5175; do
    pids="$(project_port_pids "$port")"
    if [ -n "$pids" ]; then
      kill_pids "$pids" "Port $port in use by this project PID(s)"
    fi
  done

  pids="$(project_vite_pids)"
  if [ -n "$pids" ]; then
    echo "Could not stop existing Vite process(es): $(echo "$pids" | tr '\n' ' ')" >&2
    exit 1
  fi
}

stop_server() {
  if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
}

open_browser() {
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 &
  elif command -v gio >/dev/null 2>&1; then
    gio open "$URL" >/dev/null 2>&1 &
  else
    echo "Open $URL in your browser."
    return 0
  fi
  echo "Opened $URL in the browser."
}

wait_until_ready() {
  local _attempt
  for _attempt in $(seq 1 50); do
    if ! kill -0 "$SERVER_PID" 2>/dev/null; then
      echo "Hackstreet Portfolio stopped before it was ready." >&2
      return 1
    fi
    if command -v curl >/dev/null 2>&1; then
      if curl -fsS -o /dev/null "$URL" 2>/dev/null; then
        return 0
      fi
    elif [ -n "$(port_pids "$PORT")" ]; then
      return 0
    fi
    sleep 0.2
  done

  echo "Hackstreet Portfolio did not become ready at $URL." >&2
  return 1
}

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm install
fi

free_project
choose_port

echo "Starting Hackstreet Portfolio at $URL"
npm run dev -- --host 127.0.0.1 --port "$PORT" &
SERVER_PID=$!
trap stop_server EXIT INT TERM

wait_until_ready
open_browser

wait "$SERVER_PID"
