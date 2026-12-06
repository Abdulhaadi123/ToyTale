#!/bin/bash
# The website in LIVE mode (talking to the emulators) as a development server on :3399. Runs in the foreground.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
use_emulators
cd "$ROOT"
exec node node_modules/next/dist/bin/next dev -p 3399
