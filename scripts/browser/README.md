# Browser tests and audits

These are the real-browser checks that were used to verify the site while it was built. They drive Chromium with
Playwright, so they test what a person would see and click. They are plain Node scripts (`.cjs`): no test framework.
They are **not** part of `npm run lint` or the build, and nothing in `src/` imports them.

The API tests live in `scripts/backend/` (see `HANDOFF.md`, section 12). This folder is for the browser.

## What you need

| Need | How |
| --- | --- |
| Node 22 | the same as the site |
| Playwright with Chromium | `npm i -D playwright && npx playwright install chromium` (the Claude Code cloud container already has it at `/opt/node-tools`, which `playwright.cjs` finds by itself) |
| axe-core (accessibility audit only) | `npm i -D axe-core` (it is already in `node_modules` as a dependency of the lint tools, and `axe-path.cjs` finds it) |
| Java + network (live suites only) | the Firebase emulators run on Java; `npx firebase-tools@15` downloads them the first time |

Every script reads the address of the site from the environment variable `BASE` (each has a sensible default).
Screenshots go to `scripts/browser/shots/` (ignored by git).

## Two modes, two sets of suites

The site has two modes (see `HANDOFF.md`): the **offline demo** (no Firebase variables) and **live** (Firebase). The suites
are split the same way.

### Live-mode suites (need the Firebase emulators and the site started with the emulator settings)

Each of these starts by **wiping the emulators' Auth and Firestore data** and building its own admin account
(`admin@toytale.test`, password `owner password 2026`) and the starter shop, so **never run two of them at the same time**.

| Script | What it checks | Checks |
| --- | --- | --- |
| `fb-ui-auth.cjs` | register, log in, log out, forgot password, account pages, the admin gate | 21 |
| `fb-ui-admin.cjs` | the owner imports the starter toys, adds/edits/hides/deletes products, uploads a photo, inventory, categories toggles, settings, sample-content removal | 24 |
| `fb-ui-shop.cjs` | a guest checks out with a coupon, tracks and cancels; a signed-in customer's orders; the owner's order and coupon screens, price-changed guard | 23 |
| `fb-ui-community.cjs` | reviews (write, approve, show), newsletter, contact form, wishlist that follows the account, removing the sample content | 12 |
| `fb-ui-search.cjs` | visitors' searches are counted (header search, picking a suggestion), no double count, personal details not saved, the Searches screen | 11 |
| `fb-ui-content.cjs` | the owner edits the home opening, FAQ, a policy page, footer links and social links, and the shop shows them | 15 |
| `fb-ui-categories.cjs` | add, edit, put back, reorder, hide, delete categories; the product form offers the new one | 11 |
| `fb-ui-collections.cjs` | add a collection and pick its toys, edit, reorder, switch off, delete | 9 |
| `axe-live.cjs` | accessibility (axe-core, WCAG 2 A/AA + best practice) of every admin screen and dialog, the customer's pages and public pages; add `--mobile` for a phone | ~40 pages each |

### Demo-mode suites (no emulators; site started with no Firebase variables)

| Script | What it checks |
| --- | --- |
| `flow1.cjs` | product → cart → coupon → checkout (cash on delivery) → track → register → orders → cancel → wishlist |
| `flow2.cjs` | the demo admin: overview, orders, add/edit products, inventory, coupons, reviews, hide a category, reset |
| `flow3.cjs` | search autocomplete, filters and sorting via the URL, load more, compare, Quick Look, cart drawer, mobile filter sheet, mobile menu, sticky buy bar |
| `feel.cjs` | smooth scroll, custom cursor, header hide/show, menu overlay, page-turn curtain |
| `storymode.cjs` | the tap-through story mode (About, Picture Book) |
| `drag.cjs` | drag a product card onto the cart chest; drag a 3D character's real toy |
| `zoom.cjs` | zoom a product picture: the buttons, ctrl + wheel, double click, drag to move, the keyboard, the full-screen view, Quick Look; on a phone double tap, pinch and swipe (real touch events); reduced motion (`BASE=... node zoom.cjs [slug]`) |
| `axe.cjs` | accessibility of the demo pages (`node axe.cjs [routes,comma] [--mobile]`) |

### Old audit helpers (used while the design was built)

`crawl.cjs` (visit every route on desktop and mobile and report console errors, overflow and 404s), `audit.cjs` (layout
overlaps and clipped text on one route), `clipaudit.cjs` (glyphs cut by `overflow:hidden`), `cls.cjs` (layout shift).

## Runner scripts (`run/`)

All of them find the repository and write logs to `$OUT` (default `/tmp/toytale-tests`).

| Script | Does |
| --- | --- |
| `run/emulators.sh` | starts the Firebase emulators in the background and waits for them (the first start downloads about 150 MB and takes a few minutes) |
| `run/backend-tests.sh [filter]` | the API tests against running emulators (`npm run test:backend` does it with its own emulators) |
| `run/live-dev.sh` | the site in live mode as a dev server on `:3399` (foreground) |
| `run/prod-live.sh` | production build with the emulator settings on `:3101`, then every live suite and the accessibility audit, desktop and mobile (about 25 minutes) |
| `run/demo-regression.sh` | production build **without** Firebase on `:3100`, then `flow1`, `flow2`, `flow3`, `feel`, `storymode`, `drag` (about 10 minutes) |

Typical session:

```bash
bash scripts/browser/run/emulators.sh                       # once
bash scripts/browser/run/backend-tests.sh                   # 156 API tests
bash scripts/browser/run/prod-live.sh   > /tmp/live.log     # live suites on a production build
bash scripts/browser/run/demo-regression.sh > /tmp/demo.log # the offline demo
```

Or one suite by hand: start `run/live-dev.sh` in one terminal, then
`cd scripts/browser && BASE=http://localhost:3399 node fb-ui-categories.cjs`.

## Things that cost time before, so you do not repeat them

* **Run one live suite at a time.** They all wipe the same emulator data.
* **`next start` keeps its data cache on disk** (`.next/cache/fetch-cache`) across restarts. Delete it between production runs
  (`prod-live.sh` does) or "before the import" checks see the previous run's products.
* **A corrupted dev cache** (`.next/dev/cache`) can make `next dev` reload forever. Delete that folder and start again.
* **A screenshot touches form fields** (it adds `caret-color: transparent`), which makes React report a hydration mismatch if
  it is taken before the page finished loading. Wait about two seconds before screenshots.
* **A controlled switch does not change state the moment it is clicked** (the state follows after the server answers), so use
  `click({ force: true })` and then wait for the new label; `check()`/`uncheck()` report "did not change its state".
* `getByLabel("Search 8")` also matches buttons whose `aria-label` contains the text; use `{ exact: true }`.
* `waitForURL("**/admin")` also matches `/login?next=/admin`; use a function that tests `pathname`.
* A fixed pause is a flake on a busy machine. Wait for the thing itself (the repository's community suite waits until the
  wishlist has really reached the database before it logs in on the second device).
* In dev mode React logs "Encountered a script tag while rendering React component" on a client-rendered 404. It is
  harmless and dev-only; the scripts filter it out.
