#!/bin/bash
# The offline DEMO (no Firebase variables at all, which is what the site is until keys are added): a production build on :3100,
# then the demo regression flows: checkout and tracking, the demo admin, search and filters, the shop's "feel", story mode,
# drag-to-cart. Takes about 10 minutes. Needs Playwright (see scripts/browser/README.md). No emulators needed.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
cd "$ROOT"
stop_servers
CLEAN=(env -u FIREBASE_SERVICE_ACCOUNT -u FIREBASE_PROJECT_ID -u FIREBASE_API_KEY -u FIRESTORE_EMULATOR_HOST -u FIREBASE_AUTH_EMULATOR_HOST -u FIREBASE_STORAGE_EMULATOR_HOST -u GCLOUD_PROJECT)
echo "######## build (demo)"
"${CLEAN[@]}" npx next build > "$OUT/build-demo.log" 2>&1
echo "BUILD-EXIT:$?"
(setsid nohup "${CLEAN[@]}" npx next start -p 3100 > "$OUT/server-demo.log" 2>&1 &)
wait_for_url http://localhost:3100/ 40
for t in flow1 flow2 flow3 feel storymode drag; do
  echo "===== $t ====="
  (cd "$BROWSER" && BASE=http://localhost:3100 timeout 240 node "$t.cjs" 2>&1 | tail -25)
done
stop_servers
echo "===== ALL-DONE ====="
