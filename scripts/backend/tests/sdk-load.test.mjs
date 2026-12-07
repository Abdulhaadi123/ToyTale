import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/**
 * Vercel's Node cannot `require()` a package that only ships ES modules (`--no-experimental-require-module` switches the
 * same thing off here). firebase-admin 14 loads `jwks-rsa` 4, which does `require("jose")`, and jose 6 is ES-modules only:
 * on Vercel every route that touched `firebase-admin/auth` then answered with an empty HTTP 500. `package.json` pins the
 * jose that jwks-rsa uses to 4.15.9 (it has a CommonJS build). If someone removes that "overrides" entry, this test fails.
 */
for (const part of ["app", "auth", "firestore", "storage"]) {
  test(`firebase-admin/${part} loads where require() of ES modules is off (Vercel)`, () => {
    const run = spawnSync(process.execPath, ["--no-experimental-require-module", "-e", `require("firebase-admin/${part}")`], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, 0, `firebase-admin/${part} did not load:\n${run.stderr}`);
  });
}
