#!/bin/bash
# The API tests, against emulators that are ALREADY running (start them with emulators.sh).
# Usage:  backend-tests.sh [part-of-a-test-file-name ...]     e.g.  backend-tests.sh orders content
# `npm run test:backend` does the same but starts and stops the emulators itself.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
use_emulators
cd "$ROOT"
stop_servers
node scripts/backend/run-tests.mjs "$@"
echo "BACKEND-EXIT:$?"
