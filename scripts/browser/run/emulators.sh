#!/bin/bash
# Starts the Firebase emulators (Auth 9099, Firestore 8080, Storage 9199) in the background and waits until they answer.
# They are needed by the backend tests and by every live-mode browser suite. Needs Java and network access to npm.
# Stop them with:  pkill -f firebase-tools   (or pkill -f emulators:start)
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
mkdir -p "$OUT/emu"
# run from a scratch folder so the emulators' debug logs do not land inside the repository
cp "$ROOT"/firebase.json "$ROOT"/firestore.rules "$ROOT"/firestore.indexes.json "$ROOT"/storage.rules "$OUT/emu/"
(cd "$OUT/emu" && setsid nohup npx --yes firebase-tools@15 emulators:start --only auth,firestore,storage --project demo-toytale > "$OUT/emulators.log" 2>&1 &)
for _ in $(seq 1 90); do
  sleep 2
  if (echo > /dev/tcp/127.0.0.1/9099) 2>/dev/null && (echo > /dev/tcp/127.0.0.1/8080) 2>/dev/null && (echo > /dev/tcp/127.0.0.1/9199) 2>/dev/null; then
    echo "emulators are up (log: $OUT/emulators.log)"; exit 0
  fi
done
echo "the emulators did not start; see $OUT/emulators.log"; exit 1
