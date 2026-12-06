# Shared by the other scripts here (sourced, not run). Finds the repo, and a folder for logs and temporary files.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
BROWSER="$ROOT/scripts/browser"
OUT="${OUT:-/tmp/toytale-tests}"
mkdir -p "$OUT"

# Settings that make the website talk to the local Firebase emulators (no real Firebase project is needed).
use_emulators() {
  export FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 GCLOUD_PROJECT=demo-toytale
  export ADMIN_EMAILS=admin@toytale.test FIREBASE_API_KEY=emulator-key FIREBASE_STORAGE_BUCKET=demo-toytale.appspot.com NEXT_TELEMETRY_DISABLED=1
}

# Waits until a URL answers 200 (up to $2 seconds).
wait_for_url() {
  for _ in $(seq 1 "${2:-40}"); do
    sleep 1
    curl -s -o /dev/null -w "%{http_code}" "$1" 2>/dev/null | grep -q 200 && return 0
  done
  return 1
}

stop_servers() {
  pkill -f "next-server" 2>/dev/null; pkill -f "next start" 2>/dev/null; pkill -f "next dev" 2>/dev/null
  sleep 2
}
