#!/bin/bash
# The LIVE shop as it really runs: a production build with the emulator settings on :3101, then every live-mode browser
# suite and the accessibility audit (desktop and mobile) against it. Takes about 25 minutes. Prints one line per check.
# Needs the emulators (emulators.sh), Playwright and axe-core (see scripts/browser/README.md).
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
use_emulators
cd "$ROOT"
stop_servers
echo "######## build"
npx next build > "$OUT/build-live.log" 2>&1
echo "BUILD-EXIT:$?"
start() {
  stop_servers
  rm -rf "$ROOT/.next/cache/fetch-cache"   # next start keeps its data cache on disk between runs: stale data would fail the "before the import" checks
  (setsid nohup npx next start -p 3101 > "$OUT/server-live.log" 2>&1 &)
  wait_for_url http://localhost:3101/api/auth/me 40
}
for suite in fb-ui-auth fb-ui-admin fb-ui-shop fb-ui-community fb-ui-search fb-ui-content fb-ui-categories fb-ui-collections; do
  echo "######## $suite (production build)"
  start
  (cd "$BROWSER" && BASE=http://localhost:3101 timeout 900 node "$suite.cjs" 2>&1 | cut -c1-300)
done
echo "######## axe (desktop)"; start
(cd "$BROWSER" && BASE=http://localhost:3101 timeout 900 node axe-live.cjs 2>&1 | cut -c1-260)
echo "######## axe (mobile)"; start
(cd "$BROWSER" && BASE=http://localhost:3101 timeout 900 node axe-live.cjs --mobile 2>&1 | cut -c1-260)
stop_servers
echo "ALL-PROD-LIVE-DONE"
