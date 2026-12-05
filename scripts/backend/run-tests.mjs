#!/usr/bin/env node
/**
 * Runs the backend integration tests against the Firebase emulators.
 *
 *   npm run test:backend
 *
 * That command starts the emulators (Auth, Firestore, Storage) and runs this file inside them. Here we start the
 * website itself (next dev) pointed at the emulators, wait until it answers, run every file in ./tests with
 * Node's built-in test runner, and shut the website down again. Nothing touches a real Firebase project.
 * The first run downloads the emulators (needs Java 21+ and internet); later runs work offline.
 */
import { spawn } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const port = process.env.TEST_PORT || "3399";
const base = `http://localhost:${port}`;

for (const key of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"]) {
  if (!process.env[key]) {
    console.error(`${key} is not set. Run the tests with:  npm run test:backend`);
    process.exit(2);
  }
}

const env = {
  ...process.env,
  PORT: port,
  ADMIN_EMAILS: "admin@toytale.test",
  FIREBASE_API_KEY: "emulator-key",
  FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET || "demo-toytale.appspot.com",
  // the orders test listens here, to check that the shop owner is told about a new order
  ORDER_WEBHOOK_URL: process.env.ORDER_WEBHOOK_URL || "http://127.0.0.1:3398/order-hook",
  TEST_BASE_URL: base,
  NEXT_TELEMETRY_DISABLED: "1",
};

// Start every run with empty caches: the website's data cache (so products left over from an earlier run can never show
// up in this one) and Next's own dev build cache (which can be left half-written when a previous server was stopped
// in the middle of compiling, and then makes the dev server reload pages endlessly).
rmSync(join(root, ".next", "dev", "cache"), { recursive: true, force: true });

const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");
const server = spawn(process.execPath, [nextBin, "dev", "-p", port], { cwd: root, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let serverLog = "";
const collect = (d) => {
  serverLog += d;
  if (process.env.TEST_VERBOSE) process.stderr.write(d);
};
server.stdout.on("data", collect);
server.stderr.on("data", collect);
const stop = () => {
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    server.kill("SIGTERM");
  }
};
process.on("exit", stop);
process.on("SIGINT", () => process.exit(130));

async function waitForServer() {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/api/auth/me`, { signal: AbortSignal.timeout(20_000) });
      if (res.status < 500) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  console.error("The website did not start in time. Its log:\n" + serverLog);
  process.exit(1);
}

await waitForServer();

const files = readdirSync(join(here, "tests"))
  .filter((f) => f.endsWith(".test.mjs"))
  .map((f) => join(here, "tests", f));
const only = process.argv.slice(2);
const selected = only.length ? files.filter((f) => only.some((o) => f.includes(o))) : files;

const runner = spawn(process.execPath, ["--test", "--test-concurrency=1", ...selected], { cwd: root, env, stdio: "inherit" });
const code = await new Promise((resolve) => runner.on("exit", resolve));
if (code !== 0) console.error("\nWebsite log (last 40 lines):\n" + serverLog.split("\n").slice(-40).join("\n"));
stop();
process.exit(code ?? 1);
