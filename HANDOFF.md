# ToyTale: project handoff

> **For the next engineer or AI assistant.** First written on 2026-12-06 by the assistant that built most of this project, and
> brought up to date on 2026-12-07 after the first run against the real Firebase project and the merge into `main`.
> It says what the project is, every step that was taken, what is finished, what is still open, what to do next, and everything
> about the git branches. Read it all before you change anything. Where something was **not verified**, it says so.

## Contents

0. [How to use this file](#0-how-to-use-this-file)
1. [Status at a glance](#1-status-at-a-glance)
2. [Golden rules](#2-golden-rules)
3. [Branches and git](#3-branches-and-git-everything)
4. [What the project is](#4-what-the-project-is)
5. [How we got here (history and the owner's instructions)](#5-how-we-got-here)
6. [Architecture](#6-architecture)
7. [Data model (Firestore)](#7-data-model-firestore)
8. [API catalogue](#8-api-catalogue)
9. [Repository map and "where do I change X?"](#9-repository-map-and-where-do-i-change-x)
10. [Environment variables](#10-environment-variables)
11. [Running things locally](#11-running-things-locally)
12. [Testing: what exists, last results, how to run](#12-testing)
13. [Environment and tooling gotchas](#13-environment-and-tooling-gotchas)
14. [Done / pending board](#14-done--pending-board)
15. [Pending work in detail, and next steps](#15-pending-work-in-detail-and-next-steps)
16. [Known limitations and risks](#16-known-limitations-and-risks)
17. [Decisions log](#17-decisions-log)
18. [Open questions for the owner](#18-open-questions-for-the-owner)
19. [Things that look like bugs but are not](#19-things-that-look-like-bugs-but-are-not)
20. [Checklists](#20-checklists)
21. [Glossary](#21-glossary)

---

## 0. How to use this file

**Reading order.** Section 1 (status), 2 (rules), 3 (branches), then whatever you need. Sections 6 to 9 are the reference for the code.
Sections 14 and 15 say what is left. `README.md` (what the site is), `docs/FIREBASE_SETUP.md` (the owner's click-by-click guide)
and `scripts/browser/README.md` (the browser tests) are the other documents; this file links to them instead of repeating them.

**A prompt the owner can paste to another assistant together with this file:**

```text
You are taking over the ToyTale online toy shop (Next.js 16, Firebase). Before doing anything:
1. Read HANDOFF.md in the repository root completely, then AGENTS.md and docs/FIREBASE_SETUP.md.
2. Work only on the git branch claude/firebase-backend-179645964320645. Never push to main, never merge into main,
   never force-push, and do not open a pull request unless I ask.
3. Never ask me to paste Firebase keys into chat and never write keys into files. Keys go into Vercel environment variables.
4. Keep sample data honestly labelled, and report test results exactly as they came out.
5. First tell me in a few plain sentences what you understood and what you will do first. Ask me only the questions in
   section 18 of HANDOFF.md that actually block your work.
```

**Who "the owner" is.** The person who runs the shop and gives the instructions. They write informal English. They are not a developer:
explain things in plain words, say what you are doing, and avoid long silent waits. Their name and email are deliberately **not**
written in this repository; keep it that way.

---

## 1. Status at a glance

> **Security incident, found 2026-12-11. Read this first.** Commit `a045389` (2026-12-08, the commit titled "Handoff: customer emails and their new design are on main ...")
> also added **hidden, obfuscated JavaScript** to the project: about 33 KB appended to `eslint.config.mjs` (behind a long run of tabs on the line after
> `export default eslintConfig;`), and a root file `init` that `package.json` ran in `dev`, `build` and `start` (`node init && next ...`), so it ran on every local
> start **and on every Vercel build** (production and Preview) from that commit on. The same commit also removed the `.env*` rule from `.gitignore` (secret files would
> no longer have been ignored) and added `config.bat`. These files were switched to Windows line endings in that commit while the rest of the project uses Unix ones, which
> suggests they were edited on another computer and swept into the handoff commit; that is an inference, not proof. The commit author field says nothing (all commits carry the same one).
>
> **What was done (2026-12-11, `799f84f`, on `main` with the owner's go-ahead):** `package.json` scripts, `eslint.config.mjs` and `.gitignore` restored from the commit before it,
> `init` deleted. **What was and was not checked:** the payload was **never run or decoded** by the assistant (only parsed with `node --check`, searched and diffed), so what it
> does, and whether anything left the machine or Vercel, is **unknown**. No `.env*` or key file was ever committed; no other obfuscated file, hook or odd dependency was found
> (618 locked packages, all from `registry.npmjs.org`).
>
> **Still open, owner's side:** (1) assume anything that was available to a build or a dev run since 2026-12-08 17:19 (+05:00) may have been read: rotate `CLOUDINARY_API_SECRET`,
> `RESEND_API_KEY`, the Firebase/Google setup (check the audit logs of the project and consider re-creating the workload identity trust), the `ADMIN_EMAILS` admin password,
> `ORDER_WEBHOOK_URL` / `CONTACT_WEBHOOK_URL`, and any Vercel or GitHub token; (2) scan any computer (especially a Windows one) that ran `npm run dev`, `build`, `start` or `lint`
> from that commit on, and change the passwords saved in its browsers; (3) the branch `claude/firebase-backend-179645964320645` **still contains the hidden code** (it is one commit behind
> `main`): fast-forward it to `main` (`799f84f`) before anyone builds from it. Anyone with an older clone must not run `npm run dev/build/start` before updating.

ToyTale is an online toy shop for Pakistan (prices in PKR; cash on delivery is the only way to pay). The website is finished and tested for everything agreed so far **except** customer emails and the
optional play-guide editor (online card or wallet payment is set aside: on 2026-12-08 the owner chose cash on delivery only). Those need decisions or accounts only the owner can provide.

Two facts matter more than any others:

1. **The backend has run against the real Firebase project** (2026-12-07): Spark (free) plan, Firestore in Mumbai, Firebase Auth
   Email/Password, **keyless** access from Vercel (workload identity federation, because the organization forbids service-account
   keys) and product photos on Cloudinary's free plan. The starter data (97 toys, coupons, settings) is imported with the sample
   content switched off. Section 12.2 says exactly what was checked there and what was not.
2. **`main` now contains the Firebase work.** The owner authorised the merge once the real-project tests passed, and it was done as a
   fast-forward on 2026-12-07, and the speed fixes of 2026-12-08 (`0eae92e`, `6a5c522`, then the notes) followed the same way (Preview first, then a fast-forward), on the owner's standing request to make the production shop fast. The 3D cards under Tally (`f4f8349`, `7f4304b`, 2026-12-08) were fast-forwarded after the owner answered "yes" to merging that one branch: the Preview built (so it type-checks) but was not opened, and the real code was then checked on production (see the commit table). The work of the afternoon of 2026-12-08 (admin panel kept apart from the customer account, Home tab, cash on delivery only, steadier admin sidebar: `c6d4646`, `2101726`, `fa6f68b`) and the big Tally voice stage on computers (`aba4e39`) went into `main` together as one fast-forward to `aba4e39`, after the owner wrote: test the Tally stage, then merge it and the earlier work into `main`. Production was then checked as a guest (section 12.2); the admin-only parts need the owner's login. Anything else goes to `main` only when the owner says so (section 2, rule 1).

| Area | State | Verified how |
| --- | --- | --- |
| Storefront: shop, filters, search, product pages, cart, checkout, accounts, wishlist, compare | **Done** (demo and live) | browser flows, axe, production build |
| Immersive layer: 3D hero, story mode, About, custom cursor, smooth scroll, page turns, drag-to-cart | **Done** | browser scripts, demo regression |
| Zoom on product pictures: buttons (+, -, 100%), mouse wheel with ctrl (trackpad pinch), double click or double tap, drag to move, pinch on a phone, keyboard, and a full-screen view | **Done 2026-12-11** (section 6.15). On the product page and in Quick Look; the 3D sketch view has none. | 22 unit tests of the zoom maths, `scripts/browser/zoom.cjs` (55 checks, desktop, reduced motion and a phone with real touch events, on a dev server and on the production build), axe on the product page and on the full-screen view, `drag.cjs`, `flow3.cjs`, `tsc`, `eslint` (no new error), production build |
| Firebase login, sessions, admin gate | **Done** | API tests + browser, on emulators |
| Products, stock, store settings in Firestore | **Done** | same |
| Orders (server-side pricing, stock transaction, coupons, tracking, cancel) | **Done** | same |
| Reviews, wishlist, newsletter, contact form | **Done** | same |
| Admin: 13 screens (overview, orders, products, inventory, categories, collections, customers, coupons, reviews, messages, searches, pages and text, settings) | **Done** | same |
| What visitors search for, saved and shown in the admin | **Done** | same |
| Page text editor (home opening, featured toys, footer links, FAQ, 4 policy pages, social links) | **Done** | same |
| Categories and collections editable (add, rename, reorder, hide, delete, pick toys) | **Done** | same |
| Tally, the voice toy guide (floating avatar, speak or type, toys from the real catalogue appear under her answer) | **Frontend done with a small rule-based stand-in for the AI.** The real AI is not connected (section 6.14, 15.G, `docs/TALLY.md`) | 49 unit tests (brain, walk-through, lips, voice); the panel, the lips and the production build checked in a browser with a mocked microphone and voice; a real microphone and real speech are **not** tested by the assistant |
| Real Firebase project and keys | **Done (2026-12-07).** Spark plan, keyless access from Vercel, Cloudinary photos (section 12.2, 17) | browser run on a Preview and on production |
| Speed and caching on Vercel production | **Done (2026-12-08).** PageSpeed home: mobile 94 on a good run (some runs show "NO_LCP" and no score, see 12.2), desktop 97 to 100; every public page is served from the edge cache after the first request; an admin save shows at once (sections 6.4, 12.2) | PageSpeed Insights on production, header and cache tests in a browser |
| Admin panel kept apart from the customer account, Home tab in the header, cash on delivery as the only payment method, steadier admin sidebar | **Done and on `main` (2026-12-08, `c6d4646` to `aba4e39`).** Checked on production as a guest: header at every width, checkout, a real test order, 155 public pages. **The admin-only parts (login redirect, header "Admin panel", `/account` for an admin, the sidebar, Settings, admin order pages) were not opened** because the assistant has no admin login and does not type passwords: the owner should look (12.2, section 18 item 12) | 74 unit tests, a type-check compared with the old code, the Vercel build, production browser checks as a guest (12.2) |
| Tally voice view as a big stage in the middle of the screen on a computer (640 px and wider): avatar about half the stage height, speech balloon beside her, bigger 3D cards under her, microphone at the bottom, page dimmed behind it | **Done and on `main` (2026-12-08, `aba4e39`).** Phones keep the full-screen layout. | Built with the stage CSS injected into the old production build first, then the real build on production after the merge: size, centring, cards, backdrop, scroll lock, Quick Look and cart above it, "Type instead", Escape, focus, the avatar following the mouse. **Not tested by the assistant:** real speech (microphone and voice) on the new stage, a real phone |
| Online payment (cards, JazzCash, Easypaisa...) | **Set aside.** The owner chose cash on delivery only (2026-12-08). A gateway is a future decision (15.B). | n/a |
| Emails to customers (order placed, shipped, out for delivery, delivered, cancelled) | **Built 2026-12-08 on the branch, not on `main` yet, never sent for real.** Resend by a plain HTTPS call (`src/lib/resend.ts`, `src/server/mail.ts`, `src/lib/commerce/order-email.ts`); the key and the verified domain `sparkixtech.com` come from the owner's company (sir). Off until `RESEND_API_KEY` and `EMAIL_FROM` are set in Vercel; `/api/health` shows `email: "resend"` or `"off"`. Real delivery is the one thing still untested (15.C). | unit tests only |
| Admin editor for the play guides (the `/stories` articles) | **Not built** (optional, offered, not requested) | n/a |
| About, Story, Cast, Play Room, Picture Book words and 3D scenes | Stay in code on purpose | n/a |
| Merging the Firebase work into `main` / going live | **Done (2026-12-07)**, fast-forward, with the owner's go-ahead once the real-project tests passed | production `/api/health`, public pages, no-login API checks |

**Only the owner can unblock:** (1) log in as the admin and look at the admin changes of 2026-12-08 (section 18 item 12), and later, if you ever want online payment, choose a provider, (2) fill the shop (section 15.A3: real email, WhatsApp,
opening hours, review the policies, photos), (3) try customer sign-up, the verification and reset emails, and Tally's microphone and real speech on the new stage,
(4) say when to merge anything further into `main`.

---

## 2. Golden rules

1. **Branches.** All work and pushes go to `claude/firebase-backend-179645964320645`. `main` is the live shop (production): never push or merge
   into it unless the owner says so in plain words (they did for the go-live on 2026-12-07, after the tests). Never force-push. Do not open a
   pull request unless asked. Details in section 3.
2. **Secrets.** Firebase keys, service-account JSON, provider keys: never in chat, never committed. `.env*` is git-ignored except
   `.env.example`. They go into Vercel (Settings, Environment Variables, Production and Preview). Server-only variables must not start
   with `NEXT_PUBLIC_`.
3. **Privacy.** Do not put the owner's name, email, passwords or other personal details into this repository, commit messages, or requests to outside services. The admin
   login is whatever `ADMIN_EMAILS` says in Vercel; its password is the owner's business (it was shared in a chat once and should have been changed since).
4. **Honesty.** Prices, stock, ratings, reviews, testimonials and brands in the starter catalogue are **sample data** and are labelled so
   in the UI. No certification or safety standard is claimed anywhere. Do not present emulator tests as proof the real project works.
   Do not invent facts about payment providers or Firebase pricing; check the current documentation.
5. **This is not the Next.js you know.** `AGENTS.md` says it: this is Next 16.4.6 with breaking changes. Read the relevant guide in
   `node_modules/next/dist/docs/` before writing Next code. The project uses `unstable_cache` with tags,
   `revalidateTag(tag, { expire: 0 })`, async `cookies()` and `after()`. Do not edit the managed block inside `AGENTS.md`
   (`<!-- BEGIN:nextjs-agent-rules -->`); `next dev` rewrites it.
6. **Server only.** The browser never talks to Firebase. There is no Firebase client SDK in the project. Every write goes through a route
   handler wrapped by `handle` or `adminHandle` (section 6.3). Firestore and Storage rules deny all direct access, so adding a client SDK would not work.
7. **Demo mode must keep working.** With no Firebase variables the whole site must still run as the browser-only demo. Run the demo regression (section 12) after changes to shared code.
8. **Talking to the owner.** Short, plain answers. Say what you are doing. Recommend one option instead of surveying five. Ask only what only
   they can answer (provider choice, keys, billing, wording of policies). If a command will take minutes, run it in the background and tell them.
9. **Commit style.** Plain English, one summary line plus a short paragraph. Earlier sessions added two trailer lines because their tooling
   required it (`Co-Authored-By: ...` and a session link). Follow the attribution rules of whatever tool you use. Do not name an AI model inside code, comments or docs.

---

## 3. Branches and git (everything)

### 3.1 The three branches on `origin` (the GitHub repository shown by `git remote -v`)

| Branch | Tip when this file was written | What it is | Rule |
| --- | --- | --- | --- |
| `main` | `799f84f` (2026-12-11, removes the hidden code, see the start of section 1; one commit on top of `7420433`, a fast-forward on the owner's "merge in main"). Earlier `4251c13` (2026-12-08, customer emails through Resend with the lively design, fast-forwarded on the owner's "merge" twice: `cb26318`, then `4251c13`). Before that `2016cc5` (notes on top of `aba4e39`, the Tally voice stage and the admin/Home/cash-on-delivery work). It was `7f4304b` for the Tally 3D cards, `34669ae` right after the go-live on 2026-12-07, `5eae415` "Fix accessibility issues found by an automated audit" until then, and the Tally commits went in at `97a7bf8` | **Vercel's production branch** (the live shop). Since 2026-12-07 it holds the whole Firebase work: it was fast-forwarded to the branch of record after the real-project tests passed, with the owner's go-ahead. | Push or merge only when the owner says so in plain words. |
| `claude/brave-goldberg-l1smio` | `16905c8` "Move the product catalogue and store settings to Firestore" | An earlier working branch. **Stale.** It stops at the catalogue move. | Leave untouched. |
| `claude/firebase-backend-179645964320645` | `7420433` on 2026-12-11: one commit behind `main`, and **it still contains the hidden code** (fast-forward it to `main`, section 1). Earlier `4251c13` (the same commit as `main` since the 2026-12-08 merge; the docs commit on the branch only, `ac36d42`, came before it). It was `7f4304b` when the 3D cards went live, and `34669ae` at the go-live | **The branch of record.** All work is done and tested here first (Vercel builds it as a Preview), then fast-forwarded into `main` when the owner agrees. | All work and pushes go here (but see the next row, and fast-forward it to `main` first). |
| `claude/upbeat-thompson-jmglea` | `799f84f` plus the picture zoom (2026-12-11) | The branch a Claude Code cloud session was told to use on 2026-12-11. It holds the security fix (also on `main`) and the picture zoom (6.15). | Merge into `main` only when the owner says so; or fast-forward the branch of record to it. |

Find the exact current tips with `git ls-remote --heads origin`. The table above and the history below were written first on 2026-12-06 and brought up to date on 2026-12-07.

### 3.2 How they relate

History is one straight line. There are no forks and no diverged commits:

```text
main (5eae415) --- a6c3777 --- aaac185 --- 16905c8 --- 8b16bff --- 6c7baa9 --- a5cf4bc --- 44191b0 --- 80dc786 --- f3c272b --- (handoff)
                                              ^
                                claude/brave-goldberg-l1smio (remote stops here)
```

* `origin/main` was an ancestor of the new branch (**0 commits only on `main`**), so the merge on 2026-12-07 was a plain fast-forward (`97a7bf8` to `251d397`: 295 files, +19,279 and -1,290 lines), and one more fast-forward followed for `34669ae`.
* `8b16bff` ("Run orders, coupons, reviews, community and the admin screens on Firebase") exists on the **local** `claude/brave-goldberg-l1smio` of the first container, one commit ahead of its remote. It was never pushed there on purpose. It is contained in the new branch, so nothing is lost. A fresh clone will not have that local branch.

### 3.3 Why the new branch exists (the instruction sequence)

The environment that ran the first sessions named `claude/brave-goldberg-l1smio` as the development branch. During the Firebase work the owner changed course three times:

1. *"just dont push changes except do everything u r doing"*: keep working, push nothing.
2. *"go ahead of what u r doing just don tpush"*: same.
3. *"like psuh al changes to new branch not merge with main"*: push everything to **a new branch**, do **not** merge with `main`.

So `claude/firebase-backend-179645964320645` was created, all the unpushed work went there, and it has been the only branch pushed since.
The harness of a Claude Code session may still print "commit and push" reminders or name the old branch. **The owner's instruction wins.** The rule changed on 2026-12-07: the owner said to finish the real Firebase project, test it thoroughly, and then merge into `main` and go live (*"bs tum krdo merge live krlege"*, and later *"sb kch main branch me test k bad"*). That was done once the tests passed. If the owner changes the rule again, their latest plain instruction wins; if you are unsure, ask.

### 3.4 Commit history (oldest first)

| Commit | Date | Summary | What it contains |
| --- | --- | --- | --- |
| `f81a054` | 12-02 | Complete ToyTale website redesign | The owner's own starting commit (the only one not made by the assistant). |
| `dd4686d` | 12-02 | Rebuild ToyTale as an immersive pop-up storybook | The 7-chapter 3D scroll storybook, Toy Box (drag a toy into a chest), story pages. |
| `82f21f3` | 12-02 | Make the site Vercel-ready | Site-URL resolution, security headers, Node pin, env docs, README. |
| `43757f1` | 12-03 | Redesign products, story mode and the Toy Box; add a spacing system | Design tokens, product cards and pages, Instagram-style story viewer. |
| `21f0188` | 12-03 | Finish the chapter polish: story caption card, spacing tokens everywhere | Polish. |
| `974a27c` | 12-03 | Polish the last two home chapters and the footer; fix clipped text | Polish. |
| `08cfb74` | 12-04 | Turn ToyTale into a product-first e-commerce frontend | **The big pivot:** PKR, 20 categories, 97 products, filters, search, cart, checkout (COD and bank transfer), accounts (browser only), order tracking, a demo admin, SEO. |
| `9db5274` | 12-04 | Keep the mobile add-to-cart label on one line | Fix. |
| `4023d42` | 12-04 | Bring the storybook feel back into the shop | Floating header, 3D scroll home, cursor, smooth scroll, page turns, play room. |
| `2bd0111` | 12-04 | Speed up the immersive shop | Performance (lazy 3D/GSAP/Lenis, lighter markup). |
| `5eae415` | 12-04 | Fix accessibility issues found by an automated audit | **End of `main`.** |
| `a6c3777` | 12-04 | Add Firebase login: server foundation, accounts and a real admin gate | Admin SDK wiring, sessions, register/login/logout/forgot/verify, `/admin` gate, rules, setup guide. |
| `aaac185` | 12-04 | Add npm scripts for the Firebase emulators and backend tests | `npm run emulators`, `npm run test:backend`. |
| `16905c8` | 12-04 | Move the product catalogue and store settings to Firestore | Products and settings from Firestore, import of the starter toys, caching with tags. |
| `8b16bff` | 12-05 | Run orders, coupons, reviews, community and the admin screens on Firebase | Orders transaction, coupons, reviews, wishlist, newsletter, contact, all admin screens live. |
| `6c7baa9` | 12-05 | Save what visitors search for and show it to the shop owner | `searches` collection, Admin → Searches, CSV export. |
| `a5cf4bc` | 12-05 | Let the shop owner edit the words on the pages, and set social profiles | Content system, Admin → Pages and text, footer links, social profiles. |
| `44191b0` | 12-05 | Make categories editable: add, rename, reorder, hide and delete | Categories CMS. |
| `80dc786` | 12-05 | Make collections editable: add, pick toys, reorder, switch off, delete | Collections CMS. |
| `f3c272b` | 12-05 | Setup guide: say plainly what the admin cannot change yet, and how payment works | Docs. |
| (next) | 12-06 | Add the project handoff and keep the browser test scripts in the repo | This file, `scripts/browser/`, README fixes. |
| `1ae69c3` | 12-07 | Add Tally, a voice toy guide (frontend only); on `main` it was then redesigned (voice view, chat view, walk-through, lips, filler-word fix, microphone allowed in `Permissions-Policy`) and **merged into this branch** | `src/components/assistant/`, `src/lib/assistant/`, `src/store/useAssistantStore.ts`, `scripts/assistant/`, `docs/TALLY.md`, section 6.14 of this file. |
| `4b95ade` to `34669ae` | 12-07 | **The real-project session**: fix API routes that answered an empty 500 on Vercel; keyless Firebase access from Vercel and Cloudinary photo upload (`9d47385`); `/api/health` with `?timing=1`; strict live mode (a failed read is thrown, never replaced by sample data; `ccc492d`); the project id given to Google's libraries so the first Auth call no longer waits about 16 s (`aaff1e2`); a sitemap that is built per request (`8faa74f`); no placeholder email, no "0.0" rating and payment wording that follows what the shop really offers (`8faa74f`, `4149564`); product cards keep the price on one line (`1e8d5c1`); the wishlist is no longer saved again on every page load and says where it is kept (`edaea23`, `251d397`); the returns policy drops the bank-transfer sentence while bank transfer is off (`34669ae`) | See sections 6, 12.2 and 17. `251d397` and `34669ae` are the two commits that went to `main`. |
| `a4a33d5`, `9899085`, `3609874` | 12-07 | Handoff notes (`a4a33d5`, `9899085`), then the product JSON-LD no longer puts the site address in front of a Cloudinary photo (`3609874`, found while the nine starter pictures were moved to Cloudinary) | `src/lib/site.ts` (`absoluteUrl`), `src/app/(store)/product/[slug]/page.tsx`, `scripts/backend/unit/absolute-url.test.mjs`. All three went to `main`. |
| `0eae92e` | 12-08 | Speed: no 3D on a software WebGL driver, and the home 3D starts after the page has loaded | `src/lib/webgl-renderer.ts`, `useWebGL.ts`, `HomeHero.tsx`, a unit test. PageSpeed mobile on the home page went from 60 to 94 (section 12.2). |
| `f4f8349`, `7f4304b` | 12-08 | Tally voice view: the toy cards are a 3D carousel (the owner asked for the cards under Tally to look 3D). **Both are on `main`** (fast-forward to `7f4304b`, with the owner's OK for this one merge) | `src/app/globals.css` (`.tally-deck`, `.tally-slide*`, `tally-card-sway`, `tally-slide-in`), `src/components/assistant/AssistantDeck.tsx` (mouse lean `--tx/--ty`, drag roll `--dn`, `--gap`). Looked at on production with the same CSS injected (desktop card, phone-width frame, mid-drag states); the real build was **not** opened on the Preview (it is behind Vercel's login and the test browser is not signed in to Vercel), so the first look at the real code was on production after the merge. **Checked on production (12-08, `main` = `7f4304b`)** with a real mouse and a stand-in microphone (the browser's speech recognition was replaced by a small script, so no real voice was used): hovering the front card sets `data-tilt` and `--tx/--ty`, the card gets a `matrix3d` tilt and its picture sits 22 px in front of it; a real swipe moved to the next toy and removed the temporary `--drag` and `--dn`; a new answer dealt the new cards in; no console messages (watched from after the page had loaded); the stylesheet is the same size as before (about 30 KB sent, 181 KB unpacked). **Not checked:** PageSpeed after this change (it is CSS inside a panel that opens on demand, so no change is expected), `prefers-reduced-motion` on the real build (read from the code only: no sway, no lean), a real phone, and Tally with a real microphone. |
| `6a5c522` | 12-08 | Shop: give the server placeholder the live toolbar's height | `ShopFallback.tsx`: the product grid no longer jumps 44 px when the live list replaces the placeholder (shop, category and collection pages). |
| `c6d4646` | 12-08 | Admin sees only the admin panel, Home tab, cash on delivery only, steadier admin sidebar. **On `main` since `aba4e39`.** | An admin who logs in goes to `/admin`, `/account` sends an admin to `/admin`, and for an admin the header account icon and the menu link say "Admin panel" (`AuthForms.tsx`, `AccountShell.tsx`, `SiteHeader.tsx`, `MenuOverlay.tsx`). **Home** is the first header tab (`nav.ts`, `SiteHeader.tsx`). **Bank transfer is gone everywhere:** the types, `placeOrderSchema` (`z.literal("cod")`), settings (a saved `bank` is dropped on load and disappears on the next save), the FAQ and policy wording, checkout, cart, product page, trust bar, footer, order pages, admin order detail and overview, the demo seed and the browser key (`toytale-orders-v2`); `bank-wording.test.mjs` became `cod-only.test.mjs`. **Admin sidebar:** a fixed panel, only the menu list scrolls, "Log out" is pinned at the bottom (the old sidebar needed 870 px in an 832 px window), and the global grain overlay is hidden inside the admin (`AdminShell.tsx`, `globals.css`). |
| `2101726` | 12-08 | Header: the inline tabs only from 1280 px wide; notes | `SiteHeader.tsx` (`xl:flex`, it was `lg:flex`). With Home added the tabs need about 1190 px of header; at 1024 px they overflowed by 72 px (and on the old header "Shop all", "Play room" and "Our story" already wrapped onto two lines between 1024 and about 1170 px). Below 1280 px the Menu button carries them, as on a phone. This file. |
| `fa6f68b` | 12-08 | Old orders: a payment status that no longer exists reads as unpaid | `src/lib/commerce/orders.ts` (`knownPaymentStatus`, plain labels), `src/server/orders.ts`, `scripts/backend/unit/cod-only.test.mjs`. An order saved before the shop became cash on delivery only (the six test orders in the real database may) can still say "bank-transfer" or "awaiting-transfer". `knownPaymentStatus()` reads a status that no longer exists as unpaid (`toOrder` and `adminUpdateOrder` use it, so the admin's payment select always has a matching option and such an order can be saved), and `paymentLabel` / `paymentMethodLabel` show an unknown value under its own name ("Bank transfer") instead of pretending it was cash on delivery. Two unit tests (74 in all). |
| `aba4e39` | 12-08 | **Tally: the voice view is a big stage in the middle of the screen on a computer. On `main` and on the branch.** The owner asked for the voice view to come to the centre in a big layout, with the avatar about half the screen, 3D and eye-catching, and the 3D cards under her. | `globals.css` (a block headed "The voice stage" at the very end of the Tally CSS; unlayered on purpose so it wins over the older max-height rules), `AssistantPanel.tsx` (`stage = voice && !phone`, backdrop, scroll lock, focus trap, `aria-modal`), `AssistantScene.tsx` (7 toys with wide-window positions, `compact`, pointer depth `--px/--py`, name pill), `AssistantVoiceView.tsx`, `QuickLook.tsx` and `CartDrawer.tsx` (`z-[92]`, so they open above the stage), `docs/TALLY.md`, this file. **Looked at before the merge** with the same CSS and markup injected by script into the old production build (the Preview is behind Vercel's login). **Checked on production after the merge** (build `aba4e39`, owner's 1600 x 832 window): stage 1183 x 799 centred, hero scene 399 px (half the stage), 263 px with toys, deck 1103 x 294 with the front card 494 x 276 and the neighbours angled in 3D, dimmed backdrop, page scroll locked, Quick Look and the cart drawer above the stage and closable on their own with Escape, "Type instead" back to the corner card (backdrop fades, scroll unlocks), Escape closes with focus back on the launcher, no console messages. The avatar follows the real mouse: `--px/--py` change sign with the pointer, the head, the avatar tilt and the toys move (checked with real mouse moves on production). **Not checked:** real speech on the stage (the speaking state with sound on, the microphone), a real phone and a real tablet (390 x 844, 844 x 390 and 768 x 1024 frames were looked at in the injected test only), PageSpeed after the change. |
| `cb26318` | 12-08 | **Customer emails through Resend** (placed, shipped, out for delivery, delivered, cancelled). On `main` and the branch. | `src/lib/resend.ts`, `src/server/mail.ts`, `src/lib/commerce/order-email.ts`, hooks in the order, cancel and admin-status routes, `email` in `/api/health`, `.env.example`, `scripts/backend/unit/order-email.test.mjs`. Real delivery checked on production with orders TT-100248 and TT-100249 (15.C). |
| `4251c13` | 12-08 | **A livelier email design** (brick strip, progress bar, toy tiles, pay box, step-specific button), after the owner called the first look "basic and boring". On `main` and the branch. | `src/lib/commerce/order-email.ts`, its tests, HANDOFF (spam diagnosis, 15.C). |

### 3.5 Git procedure on this project

```bash
git fetch origin claude/firebase-backend-179645964320645     # fetch branches by name
git checkout claude/firebase-backend-179645964320645
# ...work, commit...
git push -u origin claude/firebase-backend-179645964320645   # retry network errors up to 4 times with backoff
```

* If a push is rejected because the remote has commits you lack: **do not force-push or rebase.** `git fetch origin <branch> && git merge --no-edit FETCH_HEAD`, push again, and tell the owner.
* After a push, check that the remote SHA equals your local SHA (`git ls-remote --heads origin`). `main` moves only when the owner agrees.
* Do not open a pull request, and do not comment on GitHub, unless the owner asks. If they ask for a PR later: base `main`, head `claude/firebase-backend-179645964320645`.

### 3.6 How the branch reached production (done on 2026-12-07) and how later changes follow

What happened: the Firebase project was created, the variables were set in Vercel for **Production and Preview**, the branch was built as a Preview, the shop
was tested there against the real project (checklist 20.1, results in 12.2), and then `main` was fast-forwarded to the branch. Vercel built production from `main`;
`/api/health?timing=1` on the production address answered `ok` straight away.

How later changes should go: work on the branch of record, let Vercel build the Preview, check the changed pages there (it needs the Vercel login: previews are
behind Vercel Authentication, so a request without the owner's Vercel session gets 401 "Protected deployment"), and only then fast-forward `main` (with the owner's
agreement). **Safety property worth knowing:** if the Firebase variables are ever missing, `isBackendConfigured()` is false and the site falls back to the browser-only
demo (a half-set variable group is logged and also means demo). Check `/api/health` after every deployment.

---

## 4. What the project is

**ToyTale** sells educational, STEM, Montessori, wooden and creative toys (ages 0 to 14) in Pakistan, priced in **PKR**, paid by **cash on delivery** (the only way to pay). It is a real shop (catalogue, cart, checkout, accounts, admin) that keeps the feel of the original ToyTale "pop-up storybook": a floating header, smooth scrolling, a custom cursor, page-turn transitions, a 3D hero, 3D toy characters, a play room, and drag-a-toy-onto-the-cart-chest. The story lives on `/story` and `/about` and never takes over the home page.

**Stack:** Next.js 16.4.6 (App Router, Turbopack) · React 19.3 · TypeScript (strict) · Tailwind CSS v4 · Zustand 5 · Framer Motion 14 · GSAP, Lenis, React Three Fiber / three.js (all loaded after first paint) · zod 4 · firebase-admin 14 · Node 22 · deployed on Vercel (production branch `main`).

**Two modes, one codebase:**

| | Demo (no Firebase variables) | Live (Firebase variables set) |
| --- | --- | --- |
| Data | 97 starter toys from `src/data/catalog`; everything else in the visitor's browser (`localStorage` through Zustand persist) | Firestore, through server routes |
| Accounts | A browser-only profile, no password check | Firebase Authentication, email and password |
| Orders | Made in the browser; **no payment is taken** | Server re-prices, takes stock in a transaction, numbers and stores them |
| Admin `/admin` | Open demo that saves to the browser ("Reset demo data" button) | Only allow-listed, verified admin emails |

The switch is automatic: `isBackendConfigured()` in `src/server/firebase/config.ts`.

**Routes.** Shop: `/`, `/shop`, `/category/[slug]`, `/collections`, `/collections/[slug]`, `/product/[slug]`, `/search`. Buying: `/cart`, `/checkout`, `/order-confirmation`, `/track-order`, `/wishlist`, `/compare`. Account: `/login`, `/register`, `/forgot-password`, `/account` (+ `/orders`, `/orders/[id]`, `/addresses`, `/settings`). Information: `/faq`, `/contact`, `/shipping`, `/returns`, `/privacy`, `/terms`. Brand: `/about`. (`/story`, `/characters`, `/world`, `/gallery`, `/stories` were removed on 2026-12-10 and redirect, section 15.I.) Admin: `/admin` and 12 screens under it. Old addresses redirect: `/toys` → `/shop`, `/toys/[slug]` → `/product/[slug]`, `/our-story` and `/story` → `/about`, `/characters`, `/world`, `/gallery`, `/stories` → `/`.

**Business decisions already made by the owner** (do not re-ask):

* PKR only. Cash on delivery only (no bank transfer, no gateway). Pakistan only.
* Login: **email and password only** (no Google or phone login). **Guest checkout stays.**
* Products live in **Firestore** and are managed from the admin.
* **Data migration:** only the starter data goes to Firestore: the 97 products, the 4 live coupons (`WELCOME10`, `FREESHIP`, `SAVE500`, `STEM15`), the default store settings and the sample reviews (flagged as sample). The demo's pretend orders (38) and customers, and everything in visitors' browsers, are **not** migrated. The 9 photographed toys were first served from `/public/images`; on 2026-12-07 their pictures were moved to Cloudinary (see 12.2). The files stay in `/public/images` because the six story toys (`src/data/toys.ts`) show them on the story pages.
* Photo upload to Firebase Storage is optional and gated on `FIREBASE_STORAGE_BUCKET`. It needs Google's pay-as-you-go plan (Blaze). The owner answered the paid-plan question with *"i prvoide u ss for this"* and it was never followed up, so whether they will enable it is **still unknown**.

**Honesty rules in the product itself:** the catalogue's brands are fictional; ratings, reviews and testimonials are sample until the owner clicks "Remove the sample content"; product JSON-LD omits ratings and reviews on purpose; policy pages show a "sample policy" notice until the owner confirms they reviewed them; cash on delivery is the only way to pay, so no bank account is ever shown.

---

## 5. How we got here

### 5.1 Phases

1. **Redesign and storybook (12-02).** The owner's own redesign commit was the starting point. The assistant rebuilt it as an immersive pop-up storybook (7 chapters, 3D, Toy Box), then made it Vercel-ready (site URL from Vercel system variables, security headers, Node pin, clean-checkout build test). It was pushed to a dev branch and `main` was fast-forwarded (no force).
2. **Design system and polish (12-03).** Spacing and type tokens, product redesign, Instagram-style story mode, height-aware chapter layouts, QA at 8 viewports.
3. **E-commerce pivot (12-04).** The owner gave a large **frontend-only** brief: turn the storybook into a real, product-first shop. Done in 14 steps: architecture audit, catalogue (PKR, 20 categories, 97 products, procedural product art), commerce logic and stores, store shell, shop/category/collection/search with filters, product page, home, cart and checkout, accounts, story as its own experience, info pages, admin UI, SEO and QA. Then: a more professional home hero, About as a deep story mode, a performance audit (LCP from about 3.5 s to under 0.3 s), restoring the immersive feel inside the shop, and an automated accessibility fix pass. This is what `main` contains.
4. **Firebase decision (12-04).** The owner asked whether to use Firebase for authentication, storage and the database, then asked for Firebase "through all the website". The assistant asked questions; the owner answered: email and password; guest checkout stays; products in Firestore; the paid-plan question for photo storage is still open. The owner then asked for the **entire implementation done professionally, integrated, tested and working**, and asked to confirm what happens to existing data (section 4). They will provide keys after the code side is complete. They also asked: *"did u complete al fucntly or step by step u r doing then test then next? first tel me this then u can contune"*; the answer was step by step, each step tested.
5. **Firebase implementation (12-04 to 12-05).** In order: foundation and login → catalogue and settings → orders, stock, coupons → reviews, wishlist, newsletter, contact and the admin screens → final verification → pushed to the new branch (section 3.3).
6. **"Is the whole website dynamic?" (12-05).** The owner asked whether everything is handled by the admin, whether what visitors search is stored and shown to the admin, whether anything is still static, and about payment. The assistant answered honestly and built what was missing: **Searches**, **Pages and text**, **Categories**, **Collections** (sections 6.7 to 6.9). It explained what stays in code and that payment needs a provider (section 15).
7. **Final verification and this handoff (12-05 to 12-06).** 156 API tests, browser suites on a production build, axe on 80 pages, the demo regression, and the browser test scripts were copied into the repo (`scripts/browser/`) so the next person can rerun them.

### 5.2 Owner messages that shaped the work (verbatim, informal English)

* The big brief (12-04): a **frontend-only** e-commerce build (no backend then).
* *"So, should we use Firebase for authentication, storage, and the database as well? ..."* and *"i want firebase to be implemented through al website do u have any question about it then telll?"*
* *"Please handle the entire implementation professionally, including all required functionality, not just the code. Make sure everything is properly integrated, tested, and working as expected. Also, please confirm whether you will migrate the existing data to Firebase as part of this process. i will provide keys or any thing of firebase once the code sidde is complete"*
* *"just dont push changes except do everything u r doing"* → *"go ahead of what u r doing just don tpush"* → *"like psuh al changes to new branch not merge with main"*
* *"did whole website becomd dynamic and now evrything is handled by admin also what user search does that also store in db and admin? if these are not then do also al things ahve to ebocme dynamic and evrything whch is website all fucntly should be wokring not a single static i juust or what about payment"*
* *"now read deeply what u did in overal project and what is pending what nextsteps so when i give to another llm he will knew everystep we did in this project and whats pending al put it in one file ... al about branches knowlwedg in it in that file also"* → **this file**.

---

## 6. Architecture

### 6.1 The picture

```text
Browser (React, Zustand)                         Server (Next route handlers, Node 22 on Vercel)              Firebase
-------------------------                        ------------------------------------------------              --------
pages (server components) --- getCatalog() ----> src/server/catalog.ts  (unstable_cache, tag "catalog") -----> Firestore
root layout --> ShopDataProvider                 src/server/settings.ts / categories.ts / collections.ts /
  (products, categories, settings, links)          content.ts / reviews.ts   (each cached with its own tag)
useAccount(), service layer, liveApi ----fetch--> src/app/api/**/route.ts                                      Auth (Identity Toolkit
  (cookie tt_session is HttpOnly)                   handle()/adminHandle(): backend on? same origin?            REST for passwords,
                                                    rate limit -> zod body -> requireUser/requireAdmin           Admin SDK for the rest)
                                                    -> src/server/*.ts (the only code that touches Firebase)    Storage (photos, optional)
```

### 6.2 Mode switch and the client side

* `isBackendConfigured()` (server) decides the mode. The root layout renders `BackendProvider live={...}`; client code reads it with `useBackendLive()`.
* `src/lib/commerce/registry.ts` holds what the client needs outside React: `clientIsLive()`, `clientCatalog()`, `clientSettings()`.
* `ShopDataProvider` (file `src/components/backend/CatalogProvider.tsx`) receives products, categories, settings and the footer/link content from the server layout and exposes `useCatalog()`, `useSettings()`, `useSiteLinks()`. In live mode the whole catalogue (small `ProductSummary` objects) ships with each hard page load (about +15 KB gzipped for 97 toys). Long copy (`ProductDetail`) is only on product pages.
* `useAccount()` (`src/lib/account/useAccount.ts`) is the one facade for the signed-in person: demo store or live session. `SessionBootstrap` asks `/api/auth/me` **only when the hint cookie `tt_auth=1` exists**, so anonymous visitors cause no request.
* `src/lib/services/index.ts` is the **service layer**. Every write the storefront makes (place order, cancel, review, newsletter, track...) goes through it. Demo: acts on Zustand stores with simulated delays. Live: `fetch` to `/api/...`. Its header comment still says "frontend demo implementation": the live bodies were added later, same signatures.
* `src/lib/admin/liveApi.ts` is the admin screens' API client; `src/components/admin/live/*` are the live-mode admin screens (`LiveXxx`), `src/components/admin/AdminXxx.tsx` choose between demo and live.
* `WishlistSync` merges a visitor's browser wishlist into their account on login and keeps it in `users/{uid}.wishlist`. `DemoDataBootstrap` seeds demo orders and customers in demo mode only.
* Persisted browser keys (demo mode and some live conveniences): `toytale-account-v1`, `toytale-admin-v1`, `toytale-cart-v3`, `toytale-orders-v2` (v2 since 2026-12-08, so an old demo order with a bank method cannot linger in a browser), `toytale-wishlist-v1`, `toytale-compare-v1`, `toytale-recent-v1`, `toytale-newsletter-v1`.

### 6.3 Server building blocks (`src/server`)

| File | Job |
| --- | --- |
| `firebase/config.ts` | Reads the variables, says whether the backend is on, finds the emulators. |
| `firebase/admin.ts` | Lazy Admin SDK handles: `db()`, `adminAuth()`, `storageBucket()`. |
| `firebase/identity.ts` | The Identity Toolkit REST calls that need the Web API key (`FIREBASE_API_KEY`): sign in with a password or custom token, send password-reset and verification emails, apply or check those codes. Everything else about accounts goes through the Admin SDK. |
| `http.ts` | `ApiError`, `ok()` (always `Cache-Control: no-store`), `readBody(req, zodSchema)`, `assertSameOrigin`, `clientIp`, `handle()`, `errorResponse()`. |
| `admin-route.ts` | `adminHandle()` = `handle()` + `requireAdmin()`. |
| `session.ts` | Session cookie `tt_session` (HttpOnly, Lax, up to `SESSION_DAYS`, max 14) and hint cookie `tt_auth=1`; `currentUser`, `requireUser`, `requireAdmin`; `roleFor`. |
| `rate-limit.ts` | Firestore-backed counters (`rateLimits`), `enforceLimit(req, action, limit, windowSeconds, message, extraKey?)`. **Fails open** if the counter store is down. |
| `cache.ts` | `CACHE_SECONDS = 300` for all `unstable_cache` reads. |
| `catalog.ts`, `product-admin.ts` | Products: read (cached) and admin writes, SKU counter, slug uniqueness, picture rules. |
| `categories.ts` | Categories, Firestore only (seeded once from the starter list, 6.8). |
| `collections.ts`, `content.ts`, `settings.ts` | Firestore only, each seeded once from its starter list (6.8). |
| `orders.ts`, `coupons.ts` | Orders and coupons. |
| `reviews.ts`, `community.ts`, `users.ts` | Reviews and ratings; newsletter and messages; profiles and wishlist. |
| `searches.ts`, `csv.ts` | Search tracking; CSV export with spreadsheet-formula protection. |
| `seed.ts` | The import of the starter data (safe to repeat). |
| `storage.ts` | Product photos in Firebase Storage (checks the real file type from its first bytes). |
| `notify.ts` | The optional new-order webhook. |
| `mail.ts` | Customer emails: `emailCustomer(kind, order)`, `mailMode()` (uses `src/lib/resend.ts` and `src/lib/commerce/order-email.ts`). |

**Request contract.** Success: the route's JSON, `Cache-Control: no-store`. Failure: `{ "error": { "code", "message", "fields?" } }` with an HTTP status; `fields` maps a form field (or `form`) to a message so forms can show errors beside inputs. `retryAfter` becomes a `Retry-After` header. Unexpected errors are logged in full (Vercel, Logs) and only a friendly line reaches the browser. gRPC codes 5/7/16 and some auth setup errors become a friendly 503 that tells the owner to check that Firestore was created in the same project as the key.

**Same-origin protection.** Any request other than GET/HEAD must have `Sec-Fetch-Site: same-origin|none` or an `Origin` whose host equals the request host, otherwise 403 `cross-site`.

**Roles.** `roleFor(email, emailVerified, claims)`: admin if the custom claim `admin: true` is set **or** the email is verified **and** in `ADMIN_EMAILS`. There is no UI to set the claim. `requireUser`/`requireAdmin` call `verifySessionCookie(..., checkRevoked = true)`, so a password change or "sign out everywhere" ends sessions immediately.

**Rate limits** (the key is `action:client IP`, plus the account or user where marked): login 20/10 min, and 8/10 min per account · register 8/h · forgot 6/h · verify-email 4/h per user · change-password 8/h per user · delete-account 5/h per user · order 25/h · track 15/10 min · coupon check 40/10 min · review 8/h · newsletter 10/h · contact 8/h · cancel 20/h · upload 120/h per admin · search-log 60/10 min. Optional: a Firestore TTL policy on `rateLimits.expiresAt` deletes old counters.

### 6.4 Caching

All reads use `unstable_cache` with a tag and `revalidate: 300` (a safety net for edits made by hand in the Firebase console). Admin writes call `revalidateTag(tag, { expire: 0 })`, so the shop changes at once.

| Tag | Module | Holds | Refreshed when |
| --- | --- | --- | --- |
| `catalog` | `catalog.ts` | product docs, merged with categories and collections by `getCatalog()` | `revalidateCatalog()`: product changes, import, an order placed or cancelled (stock), review moderation and sample-content removal (ratings), a store-settings save, coupon changes |
| `coupons` | `catalog.ts` (`revalidateCatalog()` refreshes it together with `catalog`) | public coupon list | same moments as `catalog` |
| `settings` | `settings.ts` | `settings/store` | settings save, sample-content removal, import |
| `reviews` | `reviews.ts` | approved reviews per product | approve, hide, delete |
| `content` | `content.ts` | saved page-text docs | save, reset |
| `categories` | `categories.ts` | saved categories and their order | any category change |
| `collections` | `collections.ts` | saved collections and their order | any collection change |

**What the visitor's browser and the Vercel edge do with each kind of address** (measured on production on 2026-12-08, by fetching each address twice from a browser):

| Address | `Cache-Control` the browser sees | `x-vercel-cache` |
| --- | --- | --- |
| Public pages: home, shop, product, category, collection, stories, policies, and the empty shells of cart, checkout, login, register, wishlist, account, track-order | `public, max-age=0, must-revalidate` (the edge keeps its own copy and answers; the browser asks again every time) | `PRERENDER` for the first request after a deployment (0.4 to 0.8 s from Pakistan), then `HIT` (0.1 to 0.2 s); `REVALIDATED` for the first request after an admin save (the page is rebuilt on the spot, 1.2 to 1.4 s); `STALE` once when a copy is older than five minutes and is rebuilt in the background |
| `/_next/static/*` (scripts, styles, fonts) | `public,max-age=31536000,immutable` | `HIT` |
| `/_next/image` (product photos through the optimiser) | `public, max-age=2592000, must-revalidate` (30 days) | `HIT` (AVIF, 7 KB for a 640 px photo) |
| `/images/*` (files in `public/images`) | `public, max-age=86400, stale-while-revalidate=604800` (set in `next.config.ts`) | not measured |
| `/api/catalog` | `public, max-age=0, s-maxage=30, must-revalidate`: the edge may keep a copy for 30 s, so this one call can lag an admin save by up to 30 s (no page uses it) | `HIT` / `MISS` |
| `/api/health`, `/api/account*`, `/api/orders*`, `/api/admin*`, `/api/auth/*`, `/api/coupons/*` | `no-store` (without a login the account, order and admin calls answer 401) | `MISS` |
| `/admin` | `private, no-cache, no-store` (always rendered fresh; 1.5 s when measured once) | `MISS` |
| `/sitemap.xml` | `force-dynamic`: rebuilt on each request from the cached data | `MISS` |

The cart, checkout, login, account and similar pages are the same HTML for everyone (a static shell); the personal data comes afterwards from the `no-store` calls above, so caching the shell at the edge is safe.
**An admin save shows at once.** Test on production: a quick edit (a sale price on one toy) through `PATCH /api/admin/products/<id>`, then the very next request to the product page, `/shop` and `/` each answered `REVALIDATED` with the new price (1.2 to 1.4 s), and putting the price back showed at once the same way; `/api/catalog` showed the change on the next request once its 30 s copy had expired. Every Firestore read goes through `unstable_cache` (300 s safety net plus tag), so a normal page view reads no Firestore at all.
**The first visitor after a deployment, or after five quiet minutes, pays the 0.4 to 0.8 s `PRERENDER`/`STALE` answer.** The edge keeps a copy per region, so a visitor in a region nobody has used yet is also the first one. That is how ISR on the free plan works; the only fix would be paid features.

`next start` also keeps its data cache on disk (`.next/cache/fetch-cache`); delete it between test runs (section 13).

### 6.5 Orders (the most important flow)

* **Placing.** `POST /api/orders` (guests and signed-in people) → rate limit → zod `placeOrderSchema` (`lines` of productId, optional variantId and quantity, at most 30 lines; `couponCode`; `delivery` standard or express; `paymentMethod` the literal `cod`; `customer` name, email and Pakistani mobile; `shipping` with a Pakistani province, optional `billing`; `giftNote`; `notes`; `requestId`; `expectedTotal`) → `placeOrder()` runs **one Firestore transaction** that: reads every product doc, re-prices each line with the shared pure functions in `src/lib/commerce/pricing.ts`, checks stock (per product **and** per option/variant), validates the coupon (active, minimum, categories, expiry, `usageCount < usageLimit`) and increments its count, compares the total with `expectedTotal` (**409 `price-changed`** if the shop's price moved since the cart was priced), takes the stock, takes the next number from `counters/orders`, and writes the order.
* **Idempotent.** The order document id is `o<requestId without dashes>`, so a double click or retry places one order.
* **Numbers.** `FIRST_STOREFRONT_ORDER_NUMBER = 100240`, so the first live order is `TT-100241`.
* **Payment method.** Only `cod`. On 2026-12-08 the owner asked for cash on delivery only, so the bank-transfer option, the bank account settings, `bankTransferEnabled`, `BankDetails`, the receipt link and the `awaiting-transfer` status were all removed; the server refuses any other `paymentMethod` with a 422. A COD order starts `unpaid`. An older order that still says `bank-transfer` or `awaiting-transfer` (the six test orders in the real database may) does not break anything: its method shows under its own name ("Bank transfer"), and its payment status is read as unpaid (`knownPaymentStatus` in `toOrder` and in `adminUpdateOrder`), so the admin can save it.
* **Statuses.** `pending → confirmed → packed → shipped → out-for-delivery → delivered`, or `cancelled`. Payment statuses: `unpaid`, `paid`, `refunded`. The admin moves the status (`PATCH /api/admin/orders/[id]`); when a COD order is marked delivered it becomes `paid`.
* **Cancelling.** Allowed only while `pending` or `confirmed` (`isCancellable`). The transaction puts the stock back **once** (`stockRestored`) and adds a timeline entry. The signed-in owner can cancel; a guest proves it with the email or mobile used at checkout. The admin can cancel too.
* **Reading.** The owner (by `uid`, or by verified email) sees their orders; a guest tracks by number plus email or mobile (a wrong number and a wrong contact look the same). The admin lists the newest 500.
* **Alerts.** If `ORDER_WEBHOOK_URL` is set, each new order is posted as JSON (with a ready-written `text` line for Slack-style hooks) through `after()`, so a failing webhook never affects the customer.
* **Not here:** online payment, customer emails, invoices, courier integration, partial cancellation, refunds.

### 6.6 Search tracking

* The shop search (header box, `/search`, shop page) logs **committed** searches only: Enter, picking a suggestion, or landing with `?q=`. Not every keystroke. `src/lib/commerce/trackSearch.ts` sends `POST /api/search/log` and dedupes per browser session.
* `normaliseTerm` refuses anything that looks personal: emails, links, numbers with 6+ digits, too short, longer than 60 characters.
* Stored as `searches/{sha256 of the term, first 24 chars}`: `term`, `count`, `noResults` (how many found nothing), `lastResults`, `lastAt`, and a daily map `{ "YYYY-MM-DD": { n, none } }`. **No visitor data is kept.**
* Admin → Searches shows top searches, "Found nothing" (the toys to add), a date range, per-word delete, clear all (asks first), and a **CSV export** (formula-injection safe, `src/server/csv.ts`).

### 6.7 Page text ("content") system

* Keys (`CONTENT_KEYS` in `src/data/content.ts`): `hero`, `featured`, `links`, `faq`, `policy-shipping`, `policy-returns`, `policy-privacy`, `policy-terms`.
* **Defaults live in code** (`src/data/content-defaults.ts`). The owner's edits are saved in `content/{key}` and override them. Nothing is stored until the owner changes something; **Reset** deletes the document. A damaged saved document is ignored with a log line, never breaks a page.
* **Tokens.** Text may contain `{{placeholders}}` filled from the settings: `storeName`, `email`, `hours`, `whatsapp`, `returnDays`, `freeOver`, `freeOverClause`, `standardName`, `standardFee`, `standardDays`, `expressName`, `expressFee`, `expressDays`, `expressCities`, `expressAvailability`, `deliveryTimes`, `deliveryPrices`, `deliveryList`, `paymentNames`, `paymentNamesOr`, `paymentList` (`contentTokens(settings, live)`; the old `bankTransferHow` and `bankRefundNote` are gone, and a placeholder that does not exist fills in as nothing, so an old saved text that still uses them just loses that sentence, or that FAQ question). A FAQ answer that is empty after filling is hidden.
* **Rich text** (`src/lib/richtext.ts`, `src/components/ui/RichText.tsx`) is a deliberately small subset: paragraphs, `- ` bullets, `**bold**`, `[text](link)`. Links may only be `http(s)`, `mailto`, `tel`, `/...` or `#...`. **Never raw HTML.**
* Policy pages are 12-line wrappers around `PolicyFromContent`. The footer text, links and payment chips come from the same system plus `socialLinks(settings)`.
* Editors: `src/components/admin/live/LiveContent.tsx` and `live/content/*`. `src/data/faq.ts` was deleted (moved into the defaults).

### 6.8 Categories and collections ("code defaults plus saved overrides")

* **Categories (changed 2026-12-21): with Firebase on they come only from Firestore** (`categories/{id}`; the document `_order` holds `ids` and `seeded: true`). The 20 starter categories in `src/data/catalog/categories.ts` are copied into Firestore **once** (`seedStarterCategories()` in `src/server/categories.ts`, run on the first read or on the import): a category that already exists is kept, missing ones are added after it, and the `seeded` mark stops it from ever running again, so a deleted category stays deleted. The code list is now used only as that seed and by the browser-only demo. Every category is editable and deletable (when no toy is in it); there is no "shipped" or "custom" any more. A damaged saved category is ignored and logged (nothing falls back to code).
* **Collections (changed 2026-12-21): same as categories.** With Firebase on they come only from Firestore (`collections/{id}`, `_order` with `ids` and `seeded: true`); the 7 starter collections in `src/data/catalog/collections.ts` are copied in once (`seedStarterCollections()`), kept if already edited, and never copied again. A collection can be edited, switched off (`hidden`) or deleted; there is no "shipped"/"custom"/"put back to normal" any more. Demo mode still shows the code list.
* **Page text (changed 2026-12-21):** the 8 parts (`hero`, `featured`, `links`, `faq`, 4 policies) are copied once from `content-defaults.ts` into `content/{key}` (`seedStarterContent()`, mark in `content/_meta`). Pages read the database. "Reset" now writes the starter wording back into a part the owner changed; the admin's "changed" list means "different from the starter wording". A damaged saved part is logged and shown with the starter wording so a page is never empty.
* **Store settings (changed 2026-12-21):** `settings/store` is read from Firestore; if it is missing or lacks a field (or still has the old `bank`), the full set is written back once so every value is stored. `mergeSettings` stays only as that normaliser and for the demo.
* Hiding: a hidden **category** id is listed in `settings.hiddenCategories`; a hidden **collection** has `hidden: true` in its document. Hidden things disappear from menus and the shop; toys stay on sale.
* Deleting: a custom collection is deleted; a shipped collection cannot be deleted, only hidden or "put back to normal" (its saved doc is removed). A category (all of them now) cannot be deleted while toys use it; the six **story toys** (Characters, Play Room, Picture Book) can be edited but never hidden or deleted.
* IDs are web addresses: `^[a-z0-9]+(?:-[a-z0-9]+)*$`. Pictures are chosen from the drawn art kinds that exist (`ART_KINDS`) and palettes (`PAL`); new pictures need a developer.
* `getCatalog()` loads products, categories and collections together and attaches each product's `collections`. `CategoryId` is now a `string`, not a union; use `categoryById` / `collectionById`.
* A circular import (catalog ↔ categories ↔ settings) was broken with `src/server/cache.ts`; the categories module counts toys by reading `products` directly.

### 6.9 Settings

`settings/store` (`StoreSettings` in `src/data/settings.ts`): `name`, `email`, `whatsappNumber`, `hours`, `freeShippingThreshold`, `returnWindowDays`, `delivery[]` (standard and express: label, eta, fee, `freeOver`), `expressCities[]`, `social {instagram, facebook, tiktok, youtube, pinterest}` (https only), `hiddenCategories[]`, `sampleContent` (true until "Remove the sample content"), `policiesReviewed`. `mergeSettings` puts saved values over defaults so a missing field never breaks a page, and drops a `bank` field that an older version stored (it disappears from the document on the next save). Defaults are the sample values in `src/data/store.ts`.

### 6.10 Reviews and ratings

Customers post reviews (`POST /api/reviews`, rate limited); they start `pending` and only show after the admin approves them. A review from a signed-in buyer with a **delivered** order for that toy gets the "verified" label. Approved reviews drive the toy's star rating and count (`ratingReal` marks products whose numbers are real, not the starter sample). "Remove the sample content" clears the made-up ratings, sample reviews and testimonials; real reviews are never touched.

### 6.11 Coupons

`coupons/{CODE}` (upper case): `type` (`percent`, `fixed`, `free-shipping`), `value`, `minSubtotal`, `maxDiscount`, `categories[]`, `active`, `usageLimit`, `usageCount`, `expiresAt`. The shop checks them on `GET /api/coupons/[code]` (rate limited) and the order transaction re-checks and increments the count.

### 6.12 Photos

`POST /api/admin/upload` (admin only, rate limited) stores a product picture on Cloudinary's free plan (`src/server/cloudinary.ts`, a signed upload made by the server) and returns its address (`https://res.cloudinary.com/<cloud>/image/upload/...`). With no Cloudinary variables it falls back to the project's Firebase Storage bucket, which needs the paid plan. JPEG, PNG or WebP only (**no SVG**), at most 4 MB (Vercel's request limit is 4.5 MB), and the first bytes must really match the type. `next.config.ts` lets Next's image service optimise only that Cloudinary account (the name is read at build time), the Firebase bucket and, while developing, the local emulator. A product picture may only be the site's own `/images/...`, that Cloudinary account or that bucket (`isAllowedImage`). Disabled in the UI until one of them is set.

A toy with a `photo` shows it. A toy without one shows its drawn illustration (`art` and `pal`; the colour options of a toy recolour only the illustration, never a photo). Where a full address is needed (the JSON-LD of a product page), use `absoluteUrl(site, src)` from `src/lib/site.ts`: a Cloudinary photo already is a full address, a `/images/...` picture is a path.

### 6.13 Security summary

Rules deny all direct access; every write passes `handle`; same-origin check; zod validation everywhere; rate limits; admin re-checked on every request; sessions revocable; passwords never touch the server's storage (Identity Toolkit); security headers in `next.config.ts` (`nosniff`, referrer policy, `X-Frame-Options: SAMEORIGIN`, a restrictive `Permissions-Policy`). **No Content-Security-Policy yet** (on purpose; add one with nonces when a payment provider is connected).

### 6.14 Tally, the voice toy guide (frontend only)

**Source of truth: [`docs/TALLY.md`](docs/TALLY.md)** (what the shopper sees, the two views, the walk-through, her lips, the stand-in brain, the voice, how to plug in a real AI). This section is the short version and the things that matter to the backend.

**What the shopper sees.** A round button with a cartoon face sits above the cart chest (bottom right; hidden on `/admin`, `/checkout`, `/order-confirmation`). It opens a card on a computer and the whole screen on a phone; the voice view on a computer (640 px and wider) is a big stage in the middle of the screen with the page dimmed behind it (see `docs/TALLY.md`, "The voice stage on a computer"). Tally is an **original** cartoon character (a toy-pilot kid with a helmet and a headset; the owner asked for a "cartoon type" guide, not an animal, and not a copy of any existing mascot), drawn in SVG, with states `idle`, `listening`, `thinking`, `speaking` and moods `happy`, `oops`, `calm`. There are **two views of one conversation** and the shopper loses nothing by switching: a **voice view** (Tally in a toy room with a speech balloon, the toys she found as a **3D carousel** that follows what she says: the cards beside the front one turn 38 degrees towards it and sink back, the front card is a thick card whose picture floats above it and leans with the mouse (a patch of light follows), it sways a little by itself on touch screens, and a swipe rolls the row like a drum; CSS 3D only, in `globals.css` `.tally-slide*` and `AssistantDeck.tsx`, no extra script; with reduced motion there is no sway and no lean; one big microphone) and a **chat view** (bubbles and a text box). While she speaks her **lips** move (`lips.ts` makes mouth shapes from the words, `voice.ts` plays them from the real start of the sound). After she has answered aloud the microphone opens again by itself ("hands-free") until the shopper taps stop, types, closes the panel or something goes wrong.

**What it is not (yet).** It is **frontend only**. There is no server route, no AI model and no database or file storage behind it. The answers come from `demoBrain` in `src/lib/assistant/brain.ts`: a small rule-based reader of age, budget, toy type (matched to the shop's categories, purposes and skills), "cheaper", "show more", "on sale", "newest"; filler words such as "ones", "things", "stuff", "items" are ignored. It works on the shop's real, live catalogue (`useLiveCatalog()`: the demo data or Firestore, with real prices and stock). It is honest about not knowing: unknown words get an "oops" reply with suggestions. **Nothing about Tally needs Firebase**, and Tally works the same in demo mode.

**The one hand-off point for the real AI** (the owner has an AI developer who will do this):

```text
src/lib/assistant/index.ts   exports `assistantBrain: Brain`. Change this one line.
src/lib/assistant/brain.ts   the types:  type Brain = (input: BrainInput) => BrainReply | Promise<BrainReply>
  BrainInput  { text, session, products (the live catalogue), categories }
  BrainReply  { text, speech, productIds, pickId?, hasMore, understood[], suggestions[], mood, session }
```

A real brain should call a **server route** (a new `src/app/api/assistant/route.ts` wrapped in `handle`, with a zod body, `enforceLimit` and a size cap, like every other route; the AI key lives in Vercel, never in the browser), then return a `BrainReply` whose `productIds` are **filtered against the live catalogue** (never show an id that does not exist; prices, stock and names always come from the shop, never from the AI's text). When words start going to a server, **change the privacy line** (in `AssistantVoiceView.tsx` and `AssistantChatView.tsx`, currently "Your voice goes to your browser's own speech service, not to ToyTale. The chat is kept in this tab only.") and mention it in the privacy policy text.

**Voice.** Only the browser's own Web Speech API is used (`src/lib/assistant/voice.ts`): `SpeechRecognition` for listening (interim words shown live) and `speechSynthesis` for speaking. In Chrome and Edge the audio goes to the browser vendor's speech service; ToyTale's code only receives text. Browsers without it get a plain note and the typed box keeps working. **The page must be allowed to use the microphone:** `next.config.ts` sends `Permissions-Policy: ... microphone=(self) ...` (it used to be `microphone=()`, which blocked the microphone on the live site; fixed in `172ecad`). A phone with "Remove animations / Reduce motion" turned on keeps one steady open mouth while she speaks, by design.

**State.** `src/store/useAssistantStore.ts` (Zustand): the chat lives in memory (it survives closing the panel and moving between pages, and is gone when the tab is closed or reloaded); only the "muted" choice and the last view are kept in the browser.

**Files.**

| File | Job |
| --- | --- |
| `src/components/assistant/AssistantLauncher.tsx` | the round button, the once-per-visit hello, lazy-loads the panel (own chunk); mounted in `Shell.tsx` right after `CartDock` |
| `AssistantPanel.tsx`, `AssistantScene.tsx`, `AssistantVoiceView.tsx`, `AssistantChatView.tsx` | the card, the full screen or the big voice stage, and the two views; the stage's dimmed backdrop, focus handling, Escape, scroll lock (phone and stage); the room with her pointer-following depth |
| `AssistantDeck.tsx`, `AssistantStatus.tsx`, `AssistantDock.tsx`, `AssistantTools.tsx` | the toy carousel, the strip under it, the microphone dock, the small buttons |
| `AssistantStage.tsx`, `AssistantMessages.tsx`, `ProductPickCard.tsx`, `AssistantComposer.tsx`, `MicIcon.tsx` | the chat view's stage, bubbles, toy cards (they reuse `AddButton`, `PriceBlock`, `RatingStars`, Quick Look) and bottom bar |
| `useAssistantController.ts` | the conversation logic: microphone, speech, "thinking", hands-free reopening, errors, stale-answer protection (tokens) |
| `TallyAvatar.tsx` | the character (SVG, unique ids per instance, eyes follow the pointer, `data-mouth` drives the lips, `crop="head"` for small faces) |
| `src/lib/assistant/` | `brain.ts` (stand-in brain and types), `tour.ts` (walk-through stops), `lips.ts` (mouth shapes), `voice.ts` (Web Speech API), `index.ts` (the hand-off point) |
| `globals.css` (search `tally-`) | all the avatar, stage, carousel and lip animation; the global reduced-motion rule switches them off |
| `scripts/assistant/` | 49 unit tests (`brain`, `tour`, `lips`, `voice`) and the loader they need |

**Gotchas.** The panel is `z-[90]` (the voice stage's backdrop is 89, and Quick Look and the cart drawer are `z-[92]` so they open above the stage), the button `z-[54]` (the cart chest is `z-[55]`). Answers that arrive after the panel was closed are shown but not spoken. The brain may be async; a newer question makes an older answer be dropped. Tally's face is used four ways (launcher, header, message and stage), so any change to `TallyAvatar.tsx` must be looked at small (32 px) and large. **Production minifier:** Lightning CSS drops an `animation:` shorthand that has no keyframes name, so always give the name or use the longhands (this once made her mouth disappear on the live site only).

**Manual test still needed (only a person can do it):** Chrome or Edge on a computer and on an Android phone (microphone allowed, denied, and no speech), Safari on an iPhone (microphone and Siri/dictation settings), a Bluetooth headset, and a quiet-room hands-free conversation of five or six turns. The cloud sessions that built this have no microphone or speakers.

### 6.15 Zoom on product pictures (2026-12-11)

The owner's request: customers had no way to zoom a product picture in and out. Before this, the gallery's "Up close" and "Another angle" views were only fixed crops
of the one photo (`closeUpTransform(x, y, 1.85)`), with nothing the customer controls.

**What a customer can do.** Zoom buttons sit on the picture (bottom left): `-`, the zoom now (`100%`; press it to go back to the whole picture), `+`, and "open full screen". Steps are 100, 150, 200, 300 and 400 %.
Also: **ctrl or cmd + mouse wheel** (and a trackpad pinch, which browsers send as ctrl + wheel) zooms around the pointer, **double click** (or **double tap**) zooms to 250 % on that spot and back, **dragging** moves a zoomed picture
(it can never show an empty edge), **two fingers** pinch and move on a phone, and from the keyboard `+`, `-`, `0` and the arrow keys (arrows move a zoomed picture, and step through the views again at 100 %) work while focus is on the gallery.
The plain wheel still scrolls the page. A **full-screen view** (a dialog on the page body, `z-[94]`) shows the whole uncropped photo or drawing on the shop colour; there the plain wheel zooms too, Esc and a click on the dark part close it,
focus goes back to the button, the page cannot scroll, and Quick Look behind it does not react to Esc, arrows or clicks. Changing view (thumbnail, arrows, swipe) resets the zoom with a short animation. The 3D "sketch" view has no zoom buttons. `prefers-reduced-motion` turns the animation off.

**Files.**

| File | What it is |
| --- | --- |
| `src/lib/zoom.ts` | The maths, no browser and no React: `clampView` (no empty edge), `zoomAbout` (the point under the pointer stays put), `pinch`, `panBy`, `stepUp`/`stepDown`, `wheelFactor`, `viewTransform` (an empty string at 100 %, so a picture that is not zoomed is exactly as before) |
| `src/hooks/useZoomPan.ts` | `createZoomEngine` keeps the zoom **outside React** (a pinch changes it dozens of times a second; it writes one `transform` on the layer and renders nothing). `useZoomPan({ wheel, onSwipe })` attaches native listeners (wheel and touchmove must be non-passive to be allowed to `preventDefault`), `useZoomValue(engine, pick)` lets a component re-render only when one value changes (`zoomed`, `bucket`, the rounded level, the spoken message). It also holds the swipe between views (single touch, only at 100 %, not while the toy is being carried to the cart) that used to be React handlers in the gallery, and double tap |
| `src/components/product/ZoomControls.tsx` | The buttons. `data-zoom-ui` keeps them out of the picture's own gestures; `data-cursor=""` keeps the normal link cursor on them; a `role="status"` line tells a screen reader the new zoom |
| `src/components/product/ProductLightbox.tsx` | The full-screen view, loaded with `next/dynamic` only when opened, drawn with `createPortal(document.body)` (Quick Look's panel is transformed, which would turn `fixed` into "fixed to the panel"). It takes all keyboard input in a capture-phase window listener and stops it there |
| `src/components/product/ProductGallery.tsx` | Uses the engine. The zoom layer is **inside** the `mix-blend-multiply` wrapper, around the `<Image>` (a transformed layer outside it would stop the multiply blend with the stage colour). `sizes` grows with the zoom (1x, 2x, 3x) so a closer look asks for a sharper picture; the drag-to-cart wrapper is disabled while zoomed |
| `src/app/globals.css` | `.gallery-stage` has `touch-action: pan-y` (a finger still scrolls the page at 100 %), `none` once zoomed and always in the full-screen frame (`.zoom-frame`); grab and grabbing cursors |
| `scripts/backend/unit/zoom.test.mjs` | 22 tests of the maths |
| `scripts/browser/zoom.cjs` | The browser check (`BASE=... node scripts/browser/zoom.cjs [slug]`) |

**Limits and things to know.** Safari's own `gesture*` pinch events are not handled (a trackpad pinch in desktop Safari zooms the page, as before). The sharpness is limited by the photo the owner uploads (Cloudinary photos are at most 1600 px, the optimizer never enlarges); a drawn illustration stays crisp at any zoom.
In demo mode every "photo" is an SVG or a drawing, so the sharpness part (`sizes` per zoom step, real JPEG) was checked once by pointing one demo toy at `public/images/coding-bot.jpg` temporarily (reverted): the browser asked for 1280, then 1920 wide, and the picture was visibly larger and still sharp for its size. **Not tested:** a real phone and a real trackpad (touch was driven with Chrome's touch events, a pinch with `ctrl + wheel`), desktop Safari, iOS Safari, and screen-reader speech (the live region and focus return were checked by script and axe only).

---

## 7. Data model (Firestore)

| Collection | Doc id | Main fields | Written by | Notes |
| --- | --- | --- | --- | --- |
| `products` | product id | `ProductDoc` (`src/data/catalog/doc.ts`): all product fields plus `slug`, `published`, `createdAt`, `sku` (`TT-1001...`), `stock`, `rating`, `reviews`, `pop`, `ratingReal`, `updatedAt` | import, admin CRUD, orders (stock), reviews (rating) | Hidden = `published: false`. |
| `orders` | `o<requestId>` | `OrderDoc` (`server/orders.ts`): `number`, `numberValue`, `uid` or null, `emailKey`, items (with `variantId`), totals, address, `status`, `paymentStatus`, timeline, `stockRestored`, `updatedAt` | place, cancel, admin | Never deleted with an account. |
| `users` | Firebase uid | `name`, `email`, `phone`, `newsletter`, `addresses[]`, `wishlist[]`, timestamps | register, account routes | Deleting an account deletes this doc, not the orders. |
| `coupons` | `CODE` | see 6.11 | import, admin, orders | |
| `settings` | `store` | `StoreSettings` | import, admin | One document. |
| `reviews` | auto | `productId`, `uid?`, name, rating, text, `status` (`pending`, `approved` or `hidden`), `verified`, `createdAt` | reviews route, admin | |
| `messages` | auto | the contact form | contact route | |
| `newsletter` | sha256(email)[:32] | `email`, `subscribedAt`, `source` (`footer`/`account`) | newsletter, register | Doc id makes duplicates impossible. |
| `categories` | id, plus `_order` | `CategoryDef` + `custom`, `updatedAt`; `_order = { ids[] }` | admin | Only saved when changed. |
| `collections` | id, plus `_order` | `CollectionDef` + `custom`, `hidden`, `updatedAt`; `_order = { ids[] }` | admin | Only saved when changed. |
| `content` | a content key | one document per part (shape per key in `src/data/content.ts`) | admin | Only saved when changed. |
| `searches` | sha256(term)[:24] | `term`, `count`, `noResults`, `lastResults`, `lastAt`, `daily` | search log | No visitor data. |
| `counters` | `orders`, `sku` | next numbers | orders, product admin | |
| `rateLimits` | sha256(key)[:40] | `count`, `resetAt`, `expiresAt` (Timestamp) | rate limiter | Enable TTL on `expiresAt`. |
| `meta` | `import` | `importedAt`, `by`, `samples`, `overwrite`, counts | import | |

`firestore.rules` and `storage.rules` are `allow read, write: if false` (the Admin SDK ignores rules). `firestore.indexes.json` is empty: by reading, no query needs a composite index (they are equality filters or a range on the same field that is ordered). **The emulator does not enforce indexes, so this was not proven**; if Firestore ever reports a missing index, add it there.

---

## 8. API catalogue

Guard legend: **public** = anyone (still same-origin and rate limited where noted); **user** = signed in; **admin** = `adminHandle`. When the backend is off every route answers 501 `backend-off` except where noted.

| Route | Methods | Guard | Purpose |
| --- | --- | --- | --- |
| `/api/auth/register` | POST | public (8/h) | Create account, session, send verification email. |
| `/api/auth/login` | POST | public (20/10 min, 8/10 min per account) | Sign in, set cookies. |
| `/api/auth/logout` | POST | public | Clear cookies. |
| `/api/auth/me` | GET | public | Current session or null. |
| `/api/auth/forgot` | POST | public (6/h) | Password-reset email. |
| `/api/auth/verify` | POST | user (4/h) | Resend verification email. |
| `/api/account` | GET, PATCH, DELETE | user | Profile; update; delete account (orders kept). |
| `/api/account/addresses` | PUT | user | Replace saved addresses. |
| `/api/account/password` | POST | user (8/h) | Change password. |
| `/api/account/wishlist` | GET, PUT | user | Read or replace the wishlist. |
| `/api/catalog` | GET | public (works even when backend off) | Published products (CDN cache 30 s). |
| `/api/coupons/[code]` | GET | public (40/10 min) | Check a code. |
| `/api/orders` | POST, GET | POST public (25/h); GET user | Place an order; list my orders. |
| `/api/orders/[id]` | GET | user | One of my orders. |
| `/api/orders/[id]/cancel` | POST | owner or guest with contact (20/h) | Cancel while pending/confirmed. |
| `/api/orders/track` | POST | public (15/10 min) | Find an order by number plus email or mobile. |
| `/api/reviews` | POST | public/user (8/h) | Write a review (pending). |
| `/api/newsletter` | POST | public (10/h) | Join the list. |
| `/api/contact` | POST | public (8/h, honeypot) | Contact form; works in both modes (saved when live, forwarded to `CONTACT_WEBHOOK_URL` if set). |
| `/api/search/log` | POST | public (60/10 min) | Count a committed search. |
| `/api/admin/products`, `/[id]` | GET, POST / PUT, PATCH, DELETE | admin | Product CRUD, publish/unpublish, stock. |
| `/api/admin/orders`, `/[id]` | GET / GET, PATCH | admin | List, read, move status and payment. |
| `/api/admin/customers` | GET | admin | Accounts (newest 2000). |
| `/api/admin/coupons`, `/[code]` | GET, POST / PATCH, DELETE | admin | Coupon CRUD. |
| `/api/admin/reviews`, `/[id]` | GET / PATCH, DELETE | admin | Approve, hide, delete. |
| `/api/admin/messages`, `/[id]` | GET / PATCH, DELETE | admin | Contact messages. |
| `/api/admin/subscribers`, `/[id]` | GET / DELETE | admin | Mailing list. |
| `/api/admin/searches`, `/[id]` | GET, DELETE / DELETE | admin | Search stats (or CSV), clear, remove a word. |
| `/api/admin/categories`, `/[id]`, `/api/admin/category-order` | GET, POST / PUT, DELETE / PUT | admin | Categories. |
| `/api/admin/collections`, `/[id]`, `/api/admin/collection-order` | GET, POST / PUT, DELETE / PUT | admin | Collections. |
| `/api/admin/content`, `/[key]` | GET / PUT, DELETE | admin | Page text (save or reset a part). |
| `/api/admin/settings` | GET, PUT | admin | Store settings. |
| `/api/admin/import` | POST | admin | Import the starter toys, coupons and settings (safe to repeat). Body: `samples`, `overwrite`, and `toys` (`"all"` default, or `"story"` = a clean start with only the six story toys, no sample coupons, no made-up ratings). |
| `/api/admin/sample-content` | POST | admin | Remove the made-up ratings, reviews and testimonials. |
| `/api/admin/upload` | POST | admin (120/h) | Upload a product photo. |

---

## 9. Repository map and "where do I change X?"

```text
AGENTS.md                      Next.js 16 warning (managed block) + a pointer to this file
HANDOFF.md                     this file
README.md                      what the site is, demo vs connected, configuration, performance notes
docs/FIREBASE_SETUP.md         the owner's click-by-click setup guide (A: project, B: variables, C: first run, D: extras)
firebase.json, firestore.rules, firestore.indexes.json, storage.rules   emulator ports + deny-all rules
next.config.ts                 security headers, image rules (incl. the Storage bucket), redirects
scripts/backend/               run-tests.mjs + tests/*.test.mjs (156 API tests)
scripts/browser/               Playwright suites, axe audits, runner scripts (see its README)
public/images/                 the 9 starter product pictures (the shop serves them from Cloudinary now; the story pages still use these files)
src/app/(store)/               storefront routes     src/app/(admin)/admin/   admin routes (noindex)
src/app/api/                   route handlers (section 8)
src/app/sitemap.ts, robots.ts, opengraph-image.tsx, layout.tsx
src/components/                shell, product, shop, storefront (home sections), cart, checkout, orders, account, admin (+ admin/live), home (story chapters), three, experiences, pages, ui, backend (providers), assistant (Tally, 6.14)
src/data/                      catalog (products, categories, collections, taxonomy), content (+ defaults), settings, store defaults, coupons, reviews, brand, nav, locations, stories
src/lib/                       commerce (pricing, filters, search, orders, registry, trackSearch), services (service layer), admin (API client, stats), account, richtext, format (PKR), site, assistant (Tally's brain and voice helpers)
src/server/                    everything that only runs on the server (6.3)
src/store/                     Zustand stores (account, admin, assistant, cart, orders, live orders, session, shopper, UI)
scripts/assistant/             unit tests for Tally: brain, walk-through, lips, voice (`npm run test:assistant`, 49 tests)
```

**Cookbook:**

| I want to... | Edit |
| --- | --- |
| Add a product field | `src/data/catalog/types.ts` (`ProductDef`), `doc.ts`, the zod schema in `server/product-admin.ts`, `components/admin/live/LiveProductDialog.tsx`, then `scripts/backend/tests/catalog.test.mjs` |
| Add an admin-editable text | `CONTENT_KEYS` and types in `src/data/content.ts`, defaults in `content-defaults.ts`, schema in `server/content.ts`, an editor in `components/admin/live/content/`, and a page wrapper; add a test in `content.test.mjs` |
| Add a store setting | `src/data/settings.ts` (type, default, `mergeSettings`), the schema in `server/settings.ts`, `LiveSettings.tsx`, and a test |
| Add an API route | Wrap with `handle`/`adminHandle`, validate with `readBody(req, zod)`, add `enforceLimit` if public, add the route to a test file |
| Add an order status or a payment method | `src/lib/commerce/orders.ts`, `PAYMENT_METHODS` in `src/data/store.ts`, `server/orders.ts`, `AdminOrderDetail.tsx`, `OrderParts.tsx`, tests (see 15.B) |
| Change delivery or fee rules | `src/lib/commerce/pricing.ts` (shared by cart and server), then `orders.test.mjs` |
| Change footer/policy wording defaults | `src/data/content-defaults.ts` |
| Change the drawn art or 3D | `src/components/product/art`, `src/components/three` (code only) |
| Change how the picture zoom works or looks | `src/lib/zoom.ts` (steps, limits, maths, with `zoom.test.mjs`), `src/hooks/useZoomPan.ts` (gestures), `ZoomControls.tsx`, `ProductLightbox.tsx`, `ProductGallery.tsx` (6.15) |
| Connect a real AI to Tally | write a `Brain` (types in `src/lib/assistant/brain.ts`), export it as `assistantBrain` in `src/lib/assistant/index.ts`, add a server route, update the privacy line in `AssistantPanel.tsx` (6.14, 15.G) |
| Change how Tally looks or moves | `src/components/assistant/TallyAvatar.tsx` (shapes and colours), `globals.css` (animations: search `tally-`); check it at 32 px and large |

---

## 10. Environment variables

All optional. With none set the site is the demo. Full explanation: `.env.example` and `docs/FIREBASE_SETUP.md` (Reference).

| Variable | Needed for | Secret? |
| --- | --- | --- |
| `FIREBASE_SERVICE_ACCOUNT` | Turns the backend on **with a key**. The whole service-account JSON (or base64 of it). Alternative: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`. Not usable when the organization forbids keys (the real project's does): use the keyless variables below. | **Yes** |
| `FIREBASE_WIF_SERVICE_ACCOUNT`, `FIREBASE_WIF_PROJECT_NUMBER`, `FIREBASE_PROJECT_ID` (+ optional `FIREBASE_WIF_POOL_ID`, `FIREBASE_WIF_PROVIDER_ID`, default `vercel`) | Turns the backend on **without a key** ("workload identity federation": Vercel's one-hour OIDC token is swapped for the service account's access). `docs/FIREBASE_SETUP.md` Part E. `src/server/firebase/federation.ts`. | No |
| `FIREBASE_API_KEY` | Checking passwords (the project's Web API key). Needed in addition to a key or the keyless variables; without it the backend is off and `/api/health` says `demo`. | No, but server-only |
| `ADMIN_EMAILS` | Comma-separated emails allowed into `/admin` (must also be verified). | No |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or the single `CLOUDINARY_URL`) | Product photo upload on Cloudinary's free plan (signed server upload; `next.config.ts` allows `res.cloudinary.com/<cloud>/image/upload/**` at **build** time, so redeploy after adding them). `src/server/cloudinary.ts`. | The secret: **Yes** |
| `FIREBASE_STORAGE_BUCKET` | Photo upload to Firebase Storage instead. Needs Blaze. | No |
| `ORDER_WEBHOOK_URL` | Posts each new order as JSON. | Treat as secret |
| `RESEND_API_KEY` | Customer emails through Resend. Without it (or without `EMAIL_FROM`) no email is sent. | **Secret**, server only, Vercel only (never typed by the assistant) |
| `EMAIL_FROM` | Sender of customer emails, on a domain verified in Resend, e.g. `ToyTale <orders@sparkixtech.com>`. | No |
| `EMAIL_REPLY_TO` | Optional. Where a customer's reply goes (default: the shop's saved contact email). | No |
| `CONTACT_WEBHOOK_URL` | Forwards contact messages. | Treat as secret |
| `SESSION_DAYS` | Login length, 1 to 14 (default 14). | No |
| `NEXT_PUBLIC_SITE_URL` | The public address (sitemap, canonical, share image). Leave unset on Vercel until a custom domain exists. | No |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | The starting WhatsApp number (digits with country code, the default in `src/data/store.ts`) until the owner saves their own in Settings. | No |
| Emulators: `FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST`, `FIREBASE_STORAGE_EMULATOR_HOST`, `GCLOUD_PROJECT` | Local testing only. Never set on Vercel. | n/a |

---

## 11. Running things locally

```bash
npm install
npm run dev                  # the demo on http://localhost:3000 (no variables)
npm run build && npm start
npm run typecheck            # tsc --noEmit
npm run lint                 # eslint (scripts/browser/** is ignored)
npm run emulators            # Auth 9099, Firestore 8080, Storage 9199, project demo-toytale (needs Java 21+)
npm run test:backend         # starts the emulators, runs the 156 API tests, stops them
```

The live site against the emulators (the emulators must be running):

```bash
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \
FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 GCLOUD_PROJECT=demo-toytale \
FIREBASE_API_KEY=emulator-key ADMIN_EMAILS=admin@toytale.test \
FIREBASE_STORAGE_BUCKET=demo-toytale.appspot.com npm run dev
```

Shortcuts for the assistant's tooling: `scripts/browser/run/*.sh` (`emulators.sh`, `backend-tests.sh`, `live-dev.sh`, `prod-live.sh`, `demo-regression.sh`). See `scripts/browser/README.md`.

---

## 12. Testing

### 12.1 What exists

| Layer | Where | How to run | Size |
| --- | --- | --- | --- |
| **API tests** (Node's built-in runner, real HTTP against `next dev` on `:3399` + emulators) | `scripts/backend/tests/*.test.mjs`, started by `scripts/backend/run-tests.mjs` (concurrency 1, wipes `.next/dev/cache` first) | `npm run test:backend` | **156 tests**: auth 24, catalog 27, categories 14, collections 17, community 14, content 20, orders 25, rules 6, searches 9 |
| **Live browser suites** (Playwright, Chromium) | `scripts/browser/fb-ui-*.cjs` | `scripts/browser/run/prod-live.sh` (production build, about 25 min) or one by hand | auth 21, admin 24, shop 23, community 12, search 11, content 15, categories 11, collections 9 (each also checks "no console errors") |
| **Accessibility** (axe-core, WCAG 2 A/AA + best practice) | `axe-live.cjs` (live), `axe.cjs` (demo) | `node axe-live.cjs [--mobile]` | about 40 pages per run: every admin screen and dialog, customer pages, public pages |
| **Demo-mode flows** | `flow1/2/3.cjs`, `feel.cjs`, `storymode.cjs`, `drag.cjs` | `scripts/browser/run/demo-regression.sh` (production build without Firebase, about 10 min) | purchase flow, demo admin, search/filters/compare/quick look, motion, story mode, drag-to-cart |
| Old audit helpers | `crawl.cjs`, `audit.cjs`, `clipaudit.cjs`, `cls.cjs` | by hand | routes, overlaps, clipped text, layout shift |
| **Tally** (Node runner, no browser, no network) | `scripts/assistant/{brain,tour,lips,voice}.test.mjs` (+ a small loader that resolves the `@/` imports) | `npm run test:assistant` | **49 tests**: the brain (age, budget, toy type, "cheaper", "show more", filler words, unknown words, the session is never changed in place), the walk-through, the lip timeline, the voice (lips follow word marks, late "finished" reports, pacing) |
| **Unit tests of plain logic** (Node's built-in runner, no network, no emulators) | `scripts/backend/unit/*.test.mjs` (`absolute-url`, `cloudinary`, `cod-only`, `config`, `contact-details`, `federation`, `order-email`, `webgl-renderer`, `wishlist-merge`, `zoom`; they use the same `@/` loader as Tally) | `npm run test:unit` | **119 tests** on 2026-12-11 (74 when this row was first written; the rest came with the emails, the catalogue and the picture zoom, 22 tests in `zoom.test.mjs`), including `cod-only.test.mjs`: one payment method, the payment statuses, settings drop a legacy `bank`, no wording (live or demo) mentions a bank transfer, the FAQ "How can I pay?", the seed orders are all cash on delivery |

`rules.test.mjs` checks that the deny-all rules really refuse direct reads and writes to Firestore and Storage (a stranger and a signed-in customer alike), and that a photo can be viewed only through its own link. `orders.test.mjs` includes concurrency (the last unit cannot be bought twice), price-changed 409, idempotent retries, stock restore, coupon limits, and the order webhook (it listens on `:3398`).

### 12.2 Last results (and what they do and do not prove)

* **API tests: 156/156 passed** on the emulators (last full run on 2026-12-05, after collections).
* **Live browser suites on a production build: 104 of 105 checks passed** (the seven suites other than `fb-ui-auth`: admin, shop, community, search, content, categories, collections). `fb-ui-auth` passed on a production build in the first Firebase pass and 21/21 on a dev server on 2026-12-06; `run/prod-live.sh` now runs it first, but that exact combined run has **not** been repeated. The one failure was a timing flake (a fixed 1.2 s pause too short on a busy machine) in `fb-ui-search`; the script now waits for the row to disappear and passed **11/11** again on 2026-12-06. A separate flake in the community suite (wishlist on a second device) passed 4/4 on repeat and the script now waits until the wishlist is really saved in Firestore.
* **Accessibility:** axe on about 80 pages (desktop and mobile), clean after the fixes in section 5.
* **Demo regression:** passed on a production build with no Firebase variables.
* **Repo copies of the browser scripts** were smoke-run on 2026-12-06 from `scripts/browser/` against a dev server: `fb-ui-search` 11/11, `fb-ui-collections` 9/9, `fb-ui-auth` 21/21, no console errors.
* **Typecheck and lint** (2026-12-06, just before the handoff commit): `tsc --noEmit -p .` and `eslint src scripts` both finished with exit code 0 and no messages.
* **Admin panel by role, Home tab, cash on delivery only, admin sidebar (2026-12-08; commits `c6d4646`, `2101726`, `fa6f68b`; on `main` since `aba4e39`).**
  * `npm run test:unit`: **74/74**. A TypeScript compiler (tsc 7.0.2) was found in the assistant's sandbox (section 13); the errors of the old commit and of the working tree were compared by kind (without React or Next types the list is noisy): **no new** error of the kinds that matter (TS2367, TS2322, TS2353, TS2339).
  * **Vercel built the commit** (status `success`), which is the first real compile of the React parts. The Preview was **not opened**: it needs a Vercel login that the test browser does not have.
  * **Sidebar:** measured in the owner's 1600 x 832 window, the old one needed 870 px of height, so "Log out" was cut off. The scroll "jerk" was **not reproduced** (a replica ran at a steady 60 fps with the old sticky sidebar and with the grain), so the fixed panel and the hidden grain are a likely cure, not a proven one: watch the real admin after the merge.
  * **Header width,** measured on production by narrowing the header and adding a Home tab by script: the tabs fit from about 1240 px; at 1024 px they overflowed by 72 px, so they now start at `xl` (1280 px).
  * **Checked on production after the merge (2026-12-08, build `aba4e39`, as a guest in the owner's Chrome, 1600 x 832):**
    * **Header,** measured in same-origin frames of each width: from 1280 px the inline tabs show with **Home first**, all seven on one line (40 px high each), the last one 29 px clear of the search button, no overflow; at 1279, 1100 and 390 px there are no inline tabs and no overflow, and the Menu button opens a list that has Home (on a phone it sits in the row after the categories, next to Track an order, Wishlist, My account, Picture Book, Stories, FAQ and Contact).
    * **Checkout:** step 4 "Payment" is one fixed "Cash on delivery" card (no radio buttons, "Cash on delivery is the only way to pay. No card is charged here."), and nothing on the page mentions a bank. The product page says "Pay on delivery. Cash when your parcel arrives."
    * **A real guest order, through the screens:** Mega Bubble Wand Set, Rs 1,200 + Rs 250 standard delivery = Rs 1,450, placed as **TT-100247**; the confirmation page says "Pay when it arrives: please keep Rs 1,450 in cash ready"; the track-order page (order number and email) shows ORDER PLACED and UNPAID, the six steps, "Cash on delivery, pay Rs 1,450 in cash on delivery"; "Cancel this order" then "Yes, cancel it" gave CANCELLED and "Nothing is due", and the stock went 80, 79, 80. **TT-100247 is a seventh cancelled test order in the real database** (name "Claude Test", claude-test@example.com).
    * **155 public pages** (the sitemap plus cart, checkout, login, register, forgot-password, wishlist, compare, search, track-order and order-confirmation) answered 200; none shows a `{{placeholder}}`, "undefined", "NaN" or "[object"; **none mentions bank transfer, IBAN, JazzCash or Easypaisa**. The one match for "bank" is the default returns policy: "Cash on delivery orders are refunded to a bank account you give us" (`src/data/content-defaults.ts`). That is about refunds, not payment at checkout; whether to keep it is the owner's call (section 18 item 11).
    * **Console:** no message of any kind while going product page, checkout, confirmation, track order (the watcher only records from its first call, which was made before this walk).
  * **Still not tested (the assistant has no admin login and never types a password):** the admin login redirect to `/admin`, the header "Admin panel" icon and menu link, `/account` for an admin, the admin sidebar on the real pages (steady scrolling, "Log out" visible), Settings without the bank card, Overview "Cash to collect", the admin order page for TT-100247. The demo (no Firebase variables) after these changes was not run in a browser. Customer sign-up and its emails still need the owner.
  * **Unit tests re-run on the merged code:** `npm run test:unit` 74/74 and `npm run test:assistant` 49/49.

* **Added later, not yet run (no emulators in that session):** `scripts/backend/tests/import-scope.test.mjs` (2 tests for the clean-start import).
* **Tally voice stage (2026-12-08, `aba4e39`).** CSS and layout only (no logic of the brain, voice or lips changed), so the 49 assistant tests are unaffected. Method: the stage CSS and markup were injected by script into the old production build and looked at in the owner's 1600 x 832 window and in same-origin frames (1100 x 500, 844 x 390, 768 x 1024, 390 x 844), then the **real build was opened on production after the merge** (the Preview is behind Vercel's login). The numbers and what was and was not checked are in the commit table row for `aba4e39`. In short: size, centring, hero and compact scene heights, the wide 3D cards, backdrop, scroll lock, focus and Escape, Quick Look and the cart above the stage, the switch to the corner chat card and back, and the avatar following a real mouse all behave on the real build. **Not tested:** real speech on the stage (sound was muted during the tests, so the speaking state was not seen on the real build), a real microphone, a real phone or tablet.
* **Tally (2026-12-07):** `npm run test:assistant` 49/49. The panel, the lips and the production build were looked at in headless Chrome with a **mocked** microphone and voice (the same on the Vercel Preview and on production: the mouth shapes change while she speaks, the microphone is allowed by `Permissions-Policy`). **Not run by the assistant:** the real microphone and real speech (the owner was asked to test on Chrome/Edge), the browser suites with the launcher in place.

* **Real Firebase project (2026-12-07), driven in a browser on a Vercel Preview (logged in as the admin) and then on production after the merge.**
  Project: Spark (free) plan, Firestore in Mumbai, Email/Password sign-in, keyless access from Vercel, photos on Cloudinary's free plan.
  * `/api/health?timing=1` on the Preview and on production: status `ok`, credentials `vercel-oidc`, database `ok`, auth `ok`, photos `cloudinary`. A cold first Firestore read takes about 1 s, the next about 50 ms.
  * **Admin, against the real database:** all screens load real data; import of 97 toys, 4 coupons and the settings (samples off); product create, full edit, quick edit (stock, price, sale), hide, show and delete; a Cloudinary photo upload; categories and collections (hide, show, reorder); coupons; reviews (approve recalculates the rating, "verified" comes from a delivered order); messages; subscribers; searches; settings; the page text editors (home headline, featured toys, FAQ, footer links, a policy) each saved, seen on the public page at once, then put back to normal; orders through every status (a cash-on-delivery order becomes paid when delivered), admin cancel.
  * **Shop, against the real database:** the whole customer flow in the UI (cart, coupon, form errors, order, confirmation, tracking, customer cancel with stock and coupon restored), a product with variants, wishlist (heart, saved to the account, clear), account addresses, profile and newsletter, contact form, search logging, Tally's typed chat with live prices.
  * **Order rules, by API:** sold out, quantity cap, unknown toy, any payment method but cash on delivery refused (422), express-only city, stale total (409), coupon rules, and the rate limit (429 after 25 orders per hour per IP, rejected attempts count too).
  * **Public pages:** 156 public pages (the sitemap plus the cart, checkout, login and similar pages) answered 200 with no placeholder text; cached pages answer in 0.1 to 0.5 s, the first render of a page nobody has asked for yet in 0.5 to 2 s. No 5xx in the function logs for the last 30 minutes (the free Vercel plan shows no more than that).
  * **Production, without a login (a guest on the public address):** every admin and account API answers 401 with `no-store`, `/admin` redirects to the login page, the public pages are 200 and fast, checkout offers cash on delivery only, and a real guest order went all the way: placed (TT-100246, cash on delivery, Rs 1,550), shown on the confirmation page, tracked with the order number and email, cancelled by the customer, stock back (76 to 75 to 76). Robots, sitemap and canonical links use the production address; the product JSON-LD has `offers` and no `aggregateRating` (no real reviews yet).
  * **Pictures moved to Cloudinary (late on 2026-12-07).** The owner asked that everything live comes from the database. The nine toys that had a picture file in `/public/images` (6 JPG, 3 SVG) were uploaded to Cloudinary through the admin upload API and saved with a Cloudinary `photo.src` through the admin product `PUT`, all driven from a browser on the Preview (the admin session is per domain). The upload takes no SVG, so the three SVG files were drawn to a canvas and uploaded as 1600 px PNG. Each save keeps `tint`, `shape`, `hasStory`, rating and popularity (they are in the document); `art` and `pal` were added with their defaults. Checked: the product pages look the same, `/_next/image` serves all nine on the Preview and on production (5 to 11 KB at 640 px), the catalog API shows the Cloudinary addresses. **Found and fixed on the way:** the JSON-LD of a product page put the site address in front of a Cloudinary photo (`absoluteUrl`, `3609874`). To put one toy back: Admin → Products → Edit → "Picture address (advanced)" → `/images/<file>`. The files stay in `/public/images` because the six story toys (`src/data/toys.ts`) show them on the home page chapters, the Cast, Stories, the quiz, the Play Room and About: **those pages, and their pictures, are still code, not database** (section 15.E). The other 88 toys have no photo and show their drawn illustration until one is uploaded.
  * **Speed and cache (2026-12-08), measured on production with Google PageSpeed Insights** (the web page `pagespeed.web.dev`; Lighthouse 13, "mobile" = an emulated mid-range phone on slow 4G, "desktop" = a desktop on a fast line; the free API key-less quota was exhausted, so the web page was used). Scores move by several points between runs because the first request to a cold edge is slower.
    * **Home, mobile: 60 → 94** (accessibility, best practices and SEO stay at 100). Total blocking time 14,240 ms → 60 ms, Speed Index 19.3 s → 6.2 s, first and largest paint 1.4 s, layout shift 0. **Desktop: 97** (first and largest paint 0.3 s, blocking time 20 ms, layout shift 0.009; blocking time was 10.1 s before). Page weight on the phone run: 569 KB (two fonts 203 KB, the page 74 KB, scripts about 280 KB, styles 32 KB).
    * **What was wrong:** PageSpeed's Chrome draws WebGL in software (SwiftShader), so the 3D hero and the three.js code froze the page for 14 s. A real phone or PC with no graphics driver behaves the same way, only less severely. **Fix (`0eae92e`):** `useWebGLSupport` (`src/hooks/useWebGL.ts`, with `src/lib/webgl-renderer.ts`) now treats a software renderer (SwiftShader, llvmpipe, softpipe, "Basic Render Driver", Mesa offscreen) like a data-saver device: flat pictures, and the 3D code is never downloaded. On a real graphics card the home 3D now starts only after the page has loaded and the browser is idle (`requestIdleCallback`); checked on an Intel Iris Xe: the 3D hero is unchanged. Unit tests: `scripts/backend/unit/webgl-renderer.test.mjs`.
    * **What is left on the mobile home score:** the Speed Index of 6.2 s is the first-visit intro ("Opening the box", about 3 s, plays once per browser session on `/` only) covering the page: the filmstrip shows the dark intro screen for the first 3 s. That is a design choice of the owner; shortening it or switching it off (`Loader.tsx`, `BOOT_SCRIPT` in `layout.tsx`) would lift the score further. Also flagged: 32 KB of render-blocking CSS (about 0.5 s on slow 4G; Next's `experimental.inlineCss` would inline it, but Next marks it experimental and it duplicates the styles in the page data, so it was not used), 74 KB of unused script in the shared chunks, 15 KB of legacy-browser script inside Next itself.
    * **Later runs the same day (production, after `6a5c522`):** the product page of a toy **with a real photo** (rover kit) scored **100 on mobile and 100 on desktop**; the shop **90 on mobile** (largest paint 3.5 s, the picture of the first card; nothing else flagged) and **100 on desktop**; About **97 mobile, 96 desktop**; Home desktop **100** (largest paint 0.4 s, the headline). **Home mobile gave "NO_LCP" (no score) in 2 of 3 runs and 94 in the third.** The mobile filmstrip of the failed runs shows the first-visit intro screen the whole time. In a real Chrome the headline is a valid largest-paint candidate (952 ms in a 412 px frame test with the intro playing, the element still in the page), and the page is not slow (first paint 1.4 s, Speed Index 2.3 s, layout shift 0), so this looks like the same measurement gap as on the product pages below. **The cause was not found and nothing was changed for it.** Options, none done: shorten or switch off the intro (the owner's design choice; `Loader.tsx`, `BOOT_SCRIPT` in `layout.tsx`), or accept the gap. A real visitor is not affected.
    * **Shop:** mobile 89 and 78 in two runs (first paint 1.2 and 2.6 s, largest paint 3.6 and 4.1 s, blocking time 80 and 120 ms, layout shift 0); desktop first run had a **layout shift of 0.42**, second run 0 (largest paint 0.4 s). The first run was a cold edge: the page moved when the web font arrived after the first paint. While looking for it, one real shift was found and fixed (`6a5c522`): the server's placeholder list (`ShopFallback`) was 44 px shorter at the top than the live list that replaces it, so the whole grid jumped down at the swap. The placeholder now has the same toolbar height; measured on the Preview: the grid and the first card start at the same place (820 and 873 px) with scripts blocked and after hydration. Used by `/shop`, `/category/*` and `/collections/*`.
    * **Product pages:** desktop 0.3 s largest paint, no layout shift. **Mobile: Lighthouse reports "NO_LCP" (no score) on two different toys.** The first phone screen is the drawn illustration (an inline SVG, which is not a "largest paint" candidate) with only small text above the fold (the title is just below it), and the title starts at y 817 on an 823 px high screen, so it is not counted. Lighthouse raises NO_LCP when the last "largest paint" event of the page load is an "invalidate" or when there is none, and then the total-blocking-time metric errors too, because it depends on LCP; the same error appears at random on other sites (Lighthouse issue 15965, a Chrome-side bug). It is a measurement gap, not a slow page (first paint 1.2 s, Speed Index 1.5 to 2.2 s, layout shift 0), and a real visitor's Chrome does find a candidate on the same page (the small text at first paint). **Ruled out: the fixed `.grain` noise overlay.** In a 412 px wide frame inside a page it shows up as a largest-paint candidate (0.7 to 1.5 s), but Chrome ignores an element that covers the whole viewport, so in a real window, and in PageSpeed's phone emulation, it does not count. A toy with a real photo has a real candidate (in the same frame test the rover kit's picture was the largest paint at 0.9 s). Expect the error to disappear as real photos are uploaded; if it must go sooner, put the title higher on the phone layout or draw the illustration as an `<img>`. Not changed.
    * **Cache behaviour:** see section 6.4 (headers per address, the admin-save test, the cold-first-request note).
    * **Logged-in calls:** an account or admin API call takes about 0.5 s on the free plan, roughly 0.3 s of it the `checkRevoked` round trip to Google (see "Roles" above). It is kept on purpose, so a password change or "sign out everywhere" ends sessions at once; public pages never check a session and are not affected. If it ever matters, a 30 to 60 s per-cookie cache would remove it at the price of noticing a revoked session that much later.
  * **Not verified:** customer registration, verification and password-reset emails (the assistant does not create accounts or type passwords: the owner should try them); Tally with a real microphone and real speech; the demo (no variables) after these changes (unit tests only, no browser build); `npm run test:backend` (the emulator suite) and `eslint` (not runnable in that session: 59 unit tests and a syntax check ran instead; `tsc` did run, as part of every Vercel build, and passed); the story-toy lock and the import "overwrite" mode against the real database; the sample-content switch on the real database (left off on purpose); load under real traffic.

**What this does NOT prove:** the emulators do not enforce indexes, quotas or real email delivery, and the real-project run above was one person-session, not a load test; human screen-reader testing was never done (only axe).

---

## 13. Environment and tooling gotchas

The assistant's container is ephemeral and restarts: emulators and dev servers die (restart them; `npx firebase-tools@15` re-download can take more than 2 minutes), and tool calls time out at 120 s, so run long things in the background and watch them. Other lessons:

* `ss` is not installed; use `lsof` or `(echo > /dev/tcp/127.0.0.1/PORT)` to test a port.
* `next start` keeps its data cache in `.next/cache/fetch-cache`; delete it between production runs or "before the import" checks see the previous run's products. A corrupted `.next/dev/cache` makes `next dev` reload forever; delete the folder.
* A Playwright screenshot adds `caret-color: transparent` to fields, which causes a React hydration mismatch if taken before the page has hydrated; wait about 2 s first.
* A controlled switch does not change state the instant it is clicked; use `click({ force: true })` and wait for the new label (`check()`/`uncheck()` fail).
* `getByLabel("Search 8")` also matches buttons whose `aria-label` contains the text; use `{ exact: true }`.
* `waitForURL("**/admin")` matches `/login?next=/admin`; test `pathname` in a function instead.
* **A fixed pause is a flake.** Wait for the thing itself.
* In dev, React logs "Encountered a script tag while rendering React component" on a client-rendered 404. Harmless; the scripts filter it.
* Each live suite **wipes the emulators' Auth and Firestore data** and builds its own admin (`admin@toytale.test`, password `owner password 2026`). Never run two at the same time.
* `.next/dev/cache` is wiped by `run-tests.mjs` on purpose.

**Real project and Vercel (learned on 2026-12-07):**

* **Previews are behind Vercel Authentication.** A request without the owner's Vercel session gets 401 "Protected deployment", so cookie-less checks (a guest checkout, the no-login API checks) must be run on the production address. Only a browser that is logged in to Vercel can open a Preview.
* **The Redeploy button asks for an emailed code.** To rebuild, push a commit instead. Set environment variables **before** the push: `next.config.ts` reads the Cloudinary name at build time, and pages are prerendered at build time.
* **Pages are cached twice**: Next's data cache (`unstable_cache`, 300 s plus tags) and Vercel's CDN. A brand-new deployment serves its build-time pages (`x-vercel-cache: PRERENDER`) until they are 5 minutes old; `/api/catalog` is cached by the CDN for 30 s (`s-maxage`), so a hide/show in the admin can take up to 30 s to reach that one endpoint (pages refresh at once through the tags).
* **The sitemap is built per request** (`force-dynamic`). When it was prerendered it froze at the 6 toys that existed at build time.
* **The free Vercel plan shows only 30 minutes of function logs**; longer ranges are the paid "Observability Plus". Do not click through its trial.
* **Rate limits are real on the real database and shared by every deployment** (the Preview and production use the same Firestore): orders 25/hour per IP (rejected attempts count), cancel 20/h, reviews 8/h, contact 8/h, newsletter 10/h, track 15 per 10 min, coupon 40 per 10 min, login 20 per 10 min, register 8/h, forgot-password 6/h, search log 60 per 10 min. A `429` carries `Retry-After`. The window starts at the first attempt (`rateLimits` documents hold `resetAt`).
* **Org policy**: the Google Cloud organization forbids service-account keys, hence the keyless setup (section 10, `docs/FIREBASE_SETUP.md` Part E). If a new Vercel project or team is created, the workload identity pool needs new subjects (`owner:<team>:project:<project>:environment:production|preview`).
* **Test data in the real database.** Six cancelled test orders (TT-100241 to TT-100246, names "ZZ Buyer", "Admin Tester", "ZZ Prod Test") were left because deleting data needs the owner's approval; delete them in the Firebase console (Firestore, `orders`) and delete the `counters/orders` document so the first real order is TT-100241 again. The product code counter is `counters/sku` (it ran up to 1201 during a product test; harmless).
* **A TypeScript compiler exists in the assistant's sandbox** (found 2026-12-08): `/home/claude/.npm-global/bin/tsc`, version 7.0.2. There is still no `node_modules` and no network, so React, Next and zod have no types and a full `tsc` run is noisy. What works: check out the old commit in a `git worktree`, run `tsc --noEmit` there and in the working tree, and compare the error lists **ignoring line numbers**; new TS2367, TS2322, TS2353 or TS2339 errors are real. Unit tests: `npm run test:unit` (the same loader as `test:assistant`).
* **Measuring a layout without resizing the owner's window:** a fixed header can be narrowed from the page (`header.style.right = (documentWidth - W + 10) + "px"`) while the media queries stay at the real width; that is how the header was measured at 1024 to 1280 px.

---

## 14. Done / pending board

| # | Item | State |
| --- | --- | --- |
| 1-17 | Storybook redesign, Toy Box, 3D, home journey, inner pages, QA, Vercel readiness, design system | Done |
| 18-31 | E-commerce frontend (catalogue, commerce logic, shell, shop, product, home, cart/checkout, accounts, info pages, admin UI, SEO, QA) | Done |
| 32-36 | Hero redesign, About story mode, performance audit, final QA, immersive shop | Done |
| 37-42 | Firebase 1 to 6: foundation, login, catalogue, orders/stock/coupons, reviews/wishlist/newsletter/contact/admin, final checks, new branch | Done |
| 43-45 | Catalogue refactor, settings everywhere, admin live UI | Done |
| 46 | Search tracking and Admin → Searches | Done |
| 47 | Admin-editable page text and social links | Done |
| 48 | Admin-managed categories | Done |
| 50 | Admin-managed collections | Done |
| 52 | Final verification (156 API tests, browser suites, axe, demo regression) | Done |
| 53 | This handoff file, browser scripts in the repo, README fixes | Done in the handoff commit |
| **49** | **Online payment** | **Pending: needs the owner to choose a provider** |
| **51** | **Admin-written play guides** | **Pending: optional, offered, not requested** |
| new | Tally, the voice toy guide: avatar, panel, voice, toy cards (frontend, rule-based stand-in) | Done (6.14); needs a manual voice test on real devices |
| new | Connect a real AI to Tally | Pending: the owner's AI developer (15.G) |
| new | Real Firebase project, variables in Vercel, first real run | Done 2026-12-07 (12.2) |
| new | Customer emails (placed, shipped, out for delivery, delivered, cancelled) | Built on the branch (Resend), waiting for the owner to set `RESEND_API_KEY` and `EMAIL_FROM` in Vercel and to say "merge", then one real delivery test (15.C) |
| new | Owner's content work: real contact email and WhatsApp, policy review, real photos for the 88 toys that only have drawings | Pending: owner (15.A3) |
| new | Merge into `main` and production go-live | Done 2026-12-07 |
| new | Speed: PageSpeed, cache test, 3D off on software WebGL, shop placeholder shift | Done 2026-12-08 (12.2, 6.4) |
| new | Admin panel apart from the customer account; Home tab; cash on delivery only; admin sidebar | Done and on `main` 2026-12-08 (12.2). Guest side checked on production; **the admin-only parts wait for the owner's look** (section 18 item 12) |
| new | Security: hidden code removed from `main` (`799f84f`) | Done 2026-12-11. **Open for the owner:** rotate secrets, scan the computers that ran it, fast-forward the branch of record (start of section 1) |
| new | Zoom on product pictures (buttons, wheel, double click or tap, drag, pinch, keyboard, full screen) | Done 2026-12-11 (6.15); a real phone, desktop Safari and iOS Safari are still to be tried by a person |
| new | Tally voice view as a big centred stage on a computer, bigger 3D cards, avatar that follows the mouse | Done and on `main` 2026-12-08 (`aba4e39`, 12.2); needs a manual test with real speech |

---

## 15. Pending work in detail, and next steps

Order of work I recommend. Items marked **(owner)** need the owner first.

### A. Go live with Firebase (done on 2026-12-07; the owner's part is A3)

**A1. Firebase project: done.** Project on the Spark (free) plan, Firestore in Mumbai (`asia-south1`), Email/Password sign-in, a web app for the Web API key, a service
account reached **without a key** through workload identity federation (the organization forbids keys), Cloudinary on its free plan for photos. In Vercel (Production and
Preview): `FIREBASE_WIF_SERVICE_ACCOUNT`, `FIREBASE_WIF_PROJECT_NUMBER`, `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `ADMIN_EMAILS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET`. Firebase Storage is **not** used (it needs the paid plan).

**A2. First real-project verification: done** (results and gaps in 12.2). What turned up and was fixed: API routes answering an empty 500 on Vercel, the first Firebase Auth call
waiting about 16 s for a project id, a sitemap frozen at build time, the placeholder contact email, "0.0" ratings and bank-transfer wording shown by a shop that offers none, a
price wrapping on narrow phones, and a wishlist saved on every page load. Still worth watching: Firestore "missing index" errors (none seen so far), `after()` webhook delivery
once `ORDER_WEBHOOK_URL` is set, and real verification/reset emails (the owner has to try them).

**A3. (owner) Fill the shop.** Admin → Settings: the real contact email (until then the starter placeholder is hidden from customers and the pages point to the contact form), the
WhatsApp number, the opening hours (the starter text is "Mon – Sat, 10am – 6pm PKT"), delivery fees, free-delivery limit, return window, social links. Admin → Pages and text: read the four policies, then tick "policies reviewed" in Settings (that removes the "Sample policy" notice).
Admin → Coupons: `WELCOME10`, `STEM15`, `SAVE500` and `FREESHIP` are **live and usable** now; keep, change or delete them. Admin → Products → Edit: upload real photos (Cloudinary) for
the 88 toys that only have drawings (9 already have photos) and check descriptions; the six story toys cannot be hidden or deleted. **Change the admin password** (it was typed in a
chat). Try customer sign-up, the verification email, "forgot password" and Tally's microphone on a real phone or computer.

**A4. Ops hardening (suggestions, not yet requested):** enable a Firestore TTL policy on `rateLimits.expiresAt` (otherwise old counters stay); schedule Firestore backups
(export); watch Vercel Logs (search for `[`); set `NEXT_PUBLIC_SITE_URL` when a custom domain exists (it also changes the sitemap and canonical links; the WIF subjects stay the same);
optionally set `ORDER_WEBHOOK_URL`; mark the Cloudinary and WIF variables as "Sensitive" in Vercel if you prefer (Vercel flags them "Needs Attention").

### B. Online payment (blocked on the owner's choice)

Today: cash on delivery only; no gateway is pretended. On 2026-12-08 the owner said to keep cash on delivery only, so treat this section as a future option, not a to-do. The owner has **not** said which provider. Names that appear in vendor guides for Pakistan (not verified by us, and these are vendor blogs): Safepay, PayFast, JazzCash, Easypaisa. Sources read: `https://www.payoneer.com/resources/business/guide-to-payment-gateways-in-pakistan/` and `https://www.xstak.com/blog/payment-gateways-in-pakistan`. Check the provider's own current documentation before building.

What the owner must do: choose a provider, open a **merchant account**, get **sandbox keys first**, and put keys into Vercel (never chat).

Suggested design (adapt to the provider's API):

1. Add a payment method id (for example `card`) to `PAYMENT_METHODS` in `src/data/store.ts` and to `placeOrderSchema`; hide it unless the provider keys exist.
2. `POST /api/orders` creates the order as `pending` with payment `unpaid`, takes stock (as today), then creates the provider's checkout session and returns its URL; the customer is redirected.
3. A provider **webhook route** (for example `POST /api/payments/<provider>/webhook`) that **verifies the signature**, is **idempotent**, and sets `paymentStatus = paid` (and the order `confirmed`). Never trust the browser's return page for payment truth.
4. **Unpaid expiry:** online orders that are never paid must be cancelled and their stock restored after a time limit (Vercel Cron or a scheduled job calling an authenticated route). Cancel flow must also handle refunds (`paymentStatus: refunded` already exists).
5. Add a `Content-Security-Policy` (with nonces) in `next.config.ts` when the provider's script or iframe is allowed (a comment there says so).
6. Tests: signature rejection, replayed webhook, double webhook, expired payment, stock restore, price-changed; add a browser test against the provider's sandbox if it has one. Update `docs/FIREBASE_SETUP.md`, README, and `contentTokens` (`paymentNames`, `paymentList`) so the policy text mentions the new method.

### C. Customer emails (needs an email provider)

Firebase sends only the sign-up verification and password-reset emails. Order confirmation, "shipped" and "cancelled" emails to customers do **not** exist. `src/server/notify.ts` already posts new orders to `ORDER_WEBHOOK_URL`, which can drive the **owner's** alerts through Zapier/Make/Slack. For customer emails, pick a provider (the owner's choice), send from the server after the order is placed (inside `after()`), and never let a mail failure affect the order.

**Decision of 2026-12-08: Resend, with the owner's company domain.** The owner first chose SendGrid (no permanent free plan, 60-day trial), then the person who holds the company's accounts ("sir") sent a **Resend** API key and said the domain `sparkixtech.com` is verified in it (a sample mail from "Sparkix HR <hr@sparkixtech.com>" showed mailed-by `rsend.sparkixtech.com`, signed-by `sparkixtech.com`, so any address on that domain may be the sender). The key was shown once in a chat screenshot: **it is never copied into the code, the repository, HANDOFF or any message by the assistant, and the assistant never types it anywhere**; the owner pastes it into Vercel. Free Resend plan: 100 emails a day and 3,000 a month, shared with whatever else the company sends with that key.

**What was built (branch `claude/firebase-backend-179645964320645`, 2026-12-08):**
- `src/lib/commerce/order-email.ts`: pure; `emailKindForStatus(status)` (shipped, out-for-delivery, delivered, cancelled; confirmed and packed send nothing) and `buildOrderEmail(kind, order, ctx)` returning `{subject, text, html}`. Kinds: `placed`, `shipped`, `out-for-delivery`, `delivered`, `cancelled`. Every customer-typed string is HTML-escaped; the subject holds only the order number; the body says cash on delivery, lists items and totals, the address, a "Follow your order" button to `/track-order?order=TT-...`, and the shop's real contact email/WhatsApp when set.
- `src/lib/resend.ts`: pure; `mailConfigFrom(env)` (null = off) and `sendViaResend(cfg, mail, fetch)`: one `POST https://api.resend.com/emails`, `Authorization: Bearer`, a `User-Agent` (Resend refuses requests without one), an `Idempotency-Key` of `order/<order id>/<kind>` (a retry within 24 hours is sent once), an 8 s timeout; never throws, logs only the status and Resend's error name and message, never the key.
- `src/server/mail.ts` (`server-only`): `mailConfig()`, `mailMode()`, `emailCustomer(kind, order)` (loads the saved settings for the shop name, contact details and return window; sends to `order.customer.email`; `Reply-To` is `EMAIL_REPLY_TO` or the shop's saved contact email).
- Hooks, all inside `after()` so the customer's answer never waits: `POST /api/orders` (`placed`, only for a fresh order, not a replayed one); `POST /api/orders/[id]/cancel` (`cancelled`, only when this call really cancelled it, via the new `cancelOrderDetailed`); `PATCH /api/admin/orders/[id]` (the kind of the new status, only when the status really changed, via the new `adminUpdateOrderDetailed`). `cancelOrder` and `adminUpdateOrder` stay as thin wrappers.
- `/api/health` has a new `email` field (`"resend"` or `"off"`). `.env.example` documents the three variables.
- **Look (redesigned the same day after the owner called the first version "basic and boring"):** table-and-inline-style HTML with no pictures (nothing is blocked "until you load images"): a four-colour brick strip, the shop name on ink, a coloured chip per kind, a serif headline, a four-bar progress tracker (Placed, Shipped, Out for delivery, Delivered; none for a cancelled order; all green once delivered), a coloured first-letter tile per toy instead of a photo (order items carry no image), a dashed mustard "pay when it arrives" box (green "Paid in cash." or a neutral line otherwise), the address, one button (Follow your order / View your order after delivery / Shop again after a cancel) and a WhatsApp link when a number is saved. Colours are the shop's own (`globals.css`). Rendered with Playwright and checked at 680 px and 375 px; Gmail, Outlook and a phone app were not tried.
- **Spam:** the first two real emails (order TT-100248, 2026-12-08) arrived in the owner's Gmail **spam** folder. DNS of `sparkixtech.com` checked the same day: DMARC exists (`p=none`), SPF on `rsend.sparkixtech.com` includes Amazon SES (Resend's), two DKIM records exist, the root SPF is Zoho's. So the setup looks right; a brand-new sending stream on a domain used for Zoho mail, plus a test order, is the likely cause. The owner is asked to press "Not spam" and to open "Show original" in Gmail to read the SPF/DKIM/DMARC results and Gmail's own reason; judge again after a few real emails.
- Tests: `scripts/backend/unit/order-email.test.mjs` (19 tests: wording per kind, escaping, subject safety, which statuses send, on/off rules, the exact Resend request with a pretend fetch, failures never throw and never print the key). `npm run test:unit` 93/93, `npm run test:assistant` 49/49.

**Account emails through Resend too (2026-12-09, branch first, then `main` only when the owner says so):** the sign-up "confirm your email" and the "reset your password" emails used to be Firebase's own plain ones. `sendAuthEmail(kind, email, name?)` in `src/server/mail.ts` now asks the Admin SDK for the one-time link (`generateEmailVerificationLink` / `generatePasswordResetLink`; the link still opens Firebase's hosted action page `<project>.firebaseapp.com/__/auth/action`), wraps it in `buildAuthEmail` (`src/lib/account/auth-email.ts`, same look as the order emails, https links only, the plain link printed under the button) and sends it with Resend. It returns false when Resend is off or anything fails, and then `register`, `verify` and `forgot` fall back to Firebase's own email, so nobody is left without a link. An unknown address on "forgot" still answers the same and sends nothing. Tests: `scripts/backend/unit/auth-email.test.mjs`. **Not tested for real:** the assistant never creates accounts or types passwords. The owner should register with an address they can read, check the confirm email (look, spam folder, that the button works and the page says verified), then use "Forgot password" and check the reset email and that a new password works. If the Admin SDK cannot make links (a missing permission of the service account), the fallback keeps the old behaviour and the Vercel log shows `[mail] the verify email could not be prepared`.

**Owner's part (the assistant must not do it):** in Vercel, Production and Preview, add `RESEND_API_KEY` (secret) and `EMAIL_FROM`, e.g. `ToyTale <orders@sparkixtech.com>` (not the HR mailbox), optionally `EMAIL_REPLY_TO`; redeploy. Advice given: ask sir for a sending-only key restricted to `sparkixtech.com` and revoke the one pasted in the chat.

**Tested for real on production (2026-12-08; code `cb26318`, then the new design `4251c13`):** order TT-100248 (Pop Fidget Panel, customer email the owner's Gmail) sent the placed email, and cancelling it from the guest cancel call (twice) sent exactly one cancelled email; the owner received both (in spam, see above). `/api/health` showed `email: "resend"`. A second test order, TT-100249 (two toys), was placed and cancelled after the redesign went live, to see the new look in the owner's inbox; the owner's verdict on it was still pending when this was written. All test orders so far: TT-100241 to TT-100249 (all cancelled, stock restored). **Still untested:** the shipped, out-for-delivery and delivered emails (they need an admin login to move an order; the assistant has none) and the new design in a real inbox. After the variables are set and the code is on `main`: place one test order with an inbox the tester can read, check the "placed" email, cancel it from the track page and check the "cancelled" email, then (admin login needed) move an order to shipped, out for delivery and delivered and check each. Check the sender, that the mail is not in spam, the link, and `/api/health` (`email: "resend"`). Preview deployments are behind Vercel login, so the real test runs on production.

### D. Admin-written play guides (optional; the owner has not asked to build it)

**Update 2026-12-10: the play guides pages and `src/data/stories.ts` were removed (section 15.I), so this idea would start from scratch.** The old plan was: a `guides` collection with the same "code defaults plus saved overrides" pattern as categories, an editor reusing the rich-text subset and the block types, a new admin screen, tests, and sitemap entries. Offer it; do not start without a yes.

### E. Things deliberately left in code (tell the owner what they are)

The About page (words, drawings, story mode; the Story, Cast, Play Room, Picture Book and play-guide pages were removed on 2026-12-10); the layout and animation of every page; the drawn category and collection pictures; the wording of the cart, checkout, account and tracking screens. A developer changes them. If the owner wants any of them editable, treat each as a separate small project.

### G. Connect a real AI to Tally (the owner's AI developer; the screen is ready)

Read 6.14 first. In short: write a `Brain` and export it as `assistantBrain` in `src/lib/assistant/index.ts`. Suggested route: `POST /api/assistant` wrapped in `handle`, body `{ text, session }` (zod, short limits), `enforceLimit` (public and costs money, so keep the limit low), the AI key in a Vercel variable that does **not** start with `NEXT_PUBLIC_`. Give the model a compact version of the catalogue (id, name, price, age range, category, short tagline, in-stock flag; **not** the whole database), ask for ids and a short reply, then **filter the ids against the live catalogue on the server** and send back the same `BrainReply` shape (including a `speech` text without symbols and with prices written the way people say them). Keep `demoBrain` as the fallback when the AI call fails or no key is set, so demo mode and outages still work. Tests: the filter (an invented id is dropped), the rate limit, the fallback, a huge body. After connecting, update the privacy line (6.14) and the privacy policy wording, and decide whether chats should be kept (today nothing is stored).

If the owner also wants Tally to remember people, keep chat history, or use a database or file storage for it, that is a new design (privacy, consent, retention, admin screen); do not start it unasked.

### H. The real catalogue from the owner's sheet (merged into `main` and imported on 2026-12-09)

The owner shared a Google Sheet and asked first for the best sellers with the pictures "from the sheet", then to replace **all the dummy content** (names, prices, pictures) with it so the shop feels real. What the sheet really is: a **competitor price-research workbook** with three tabs, **Websites** (about 67 shops, traffic estimates), **Products** (49,660 listings: shop, category, name, brand, price, was-price, stock, link to the product page on that shop) and **Price comparison** (1,032 toys matched across shops, with "link keys" that are row numbers in the Products tab). It has **no sales numbers and no pictures**; the only way to a picture is the product-page link. The tab is public to anyone with the link (`.../gviz/tq?tqx=out:csv&gid=<gid>` works without a login; gids: Websites 1615872888, Products 777001, Price comparison 909640933).

What was done:
* **Ranking (a proxy, said so to the owner):** a toy is a "best seller" when the same product is listed by the most shops. 108 toys were chosen from 14 shops' catalogues; pictures with another shop's banner or watermark were skipped (looked at on contact sheets).
* **Pictures:** the main photo from each product page was downloaded, resized to at most 1600 px (JPEG) and uploaded to the shop's Cloudinary with a fixed name, `toytale/products/<slug>` (signed upload; re-running overwrites instead of duplicating).
* **Prices:** the lower median of the shops' in-stock prices, rounded to Rs 10. **Stock** is set by the script (10) and must be set to the real figure.
* **New brand `other` ("Other brands")** in `src/data/catalog/taxonomy.ts`, because the product form only accepts the ten made-up brands and real makers must not be labelled as ToyTale's own. The About page's "brands" count leaves it out. **The live site needs this commit before the import works.**
* **`scripts/catalog/`:** `best-sellers.json` (108 products with notes on the shop, page and picture each came from), `import-in-admin.js` (paste it in the browser console on `/admin/products` while logged in as admin), `README.md`. **`public/catalog/real-catalog.json`** is the public copy the script reads (products, the 7 collections' toys, the home page's hero and featured toys, the starter ids to remove).
* **What the script does:** adds the 108 toys (published, stock 10), fills the 7 collections, sets the hero and featured toys, deletes the 91 starter toys that are not story toys, and switches off the categories left empty. The 6 story toys (`rainbow-stacker`, `sensory-cube`, `wooden-rocket`, `solar-puzzle`, `circuit-lab`, `coding-bot`) are locked by the shop and stay: they are still made-up toys.
* **Checks:** all 108 bodies pass the real `productInputSchema` (and a negative control rejects a wrong brand, a non-Cloudinary picture and an unknown category); the script was run twice against a fake admin API (everything done, then nothing changed). `tsc` passes and the 97 unit tests pass. **Nothing was written to the real database**: the assistant has no admin login, and the Firestore login of the live site works only from Vercel.

What is **placeholder**: stock; age range (an age printed on the shop's page, otherwise a category default); material ("See the pack for details") and a one-sentence description; the top 12 carry the "Best seller" badge because the owner asked for the best sellers (the shop has sold none).

**Result on production (read-only check on 2026-12-09, after the owner ran the script in the admin console):** `/api/health` ok; `/api/catalog` returns 114 products, all with a Cloudinary photo and none drawn (the 108 real toys plus the 6 locked story toys); brands are `other` and `toytale` only; no zero prices; home, shop, collections, a category, a product page and the sitemap answer 200 with no placeholder text. The script printed: 108 added, 7 collections, hero and featured set, 91 made-up toys deleted, no category left empty (the story toys keep them populated). Stock is still the placeholder 10 for every new toy.

Open points for the owner: (1) **the pictures belong to other shops or brands**; they should have permission or replace them with their own or the supplier's photos (`notes.source_page` and `source_image` say where each came from); (2) the 6 story toys remain (made-up, ToyTale brand): removing them needs a code change to the Characters, Play Room and Picture Book pages; (3) real stock and prices; (4) real orders will be taken at these prices: check them first.

Things learned: the assistant's cloud container only reaches hosts on its environment's allowed list. A new environment named "ToyTale" was created for this session (allowed: `docs.google.com`, `api.cloudinary.com`, `res.cloudinary.com`, the 14 shop sites and `cdn.shopify.com`). Pictures are linked as `http://`, but only HTTPS goes through the proxy, so rewrite them to `https://`. The Cloudinary API secret was shared in a chat and a screenshot: the owner should create a new one in Cloudinary and update Vercel (`CLOUDINARY_API_SECRET`) when this is done.

### I. Made-up toys, storybook pages, opening hours and the policies (done on 2026-12-10)

The owner said the six made-up toys ("those rockets and stuff") were still on the site, and asked for the Privacy Policy and Terms & Conditions to be written and put on the site, for the "Mon – Sat, 10am – 6pm PKT" text to go, and for all of it to be merged into `main`. For the toys the owner chose: **remove them and the storybook pages built around them, and remove the "Our story" page too**.

* **The six story toys** (`rainbow-stacker`, `sensory-cube`, `wooden-rocket`, `solar-puzzle`, `circuit-lab`, `coding-bot`; code in `src/data/toys.ts` and `src/data/catalog/defs-hero.ts`) are **never shown, found or sold any more**: `src/server/catalog.ts` (`isMadeUp`) leaves them out of `getCatalog` and `getProductPage` in both the live shop and the demo, whatever is stored in Firestore. Their documents may stay in the database (the admin list marks them "Not in the shop · made-up sample, safe to delete"). **The lock is gone**: they can now be hidden or deleted in the admin (`src/server/product-admin.ts`). The code that re-added them when missing is gone. The import tool and `toys: "story"` clean start are unchanged (they still copy the six into the database, which the shop ignores); the data files stay because `ToyProduct`/`CardShape` types and the seed use them.
* **Pages removed:** `/story`, `/characters` (The Cast), `/world` (Play Room), `/gallery` (Picture Book), `/stories` and `/stories/[slug]` (play guides). Their addresses are 308 redirects in `next.config.ts` (`/story` to `/about`, the others to `/`). Removed from the header, menu overlay, footer defaults, quick links, sitemap and route helpers (`src/data/nav.ts`). `src/data/stories.ts` and the components used only by those pages (Cast, quiz, Picture Book, Play Room stage, story viewer, the experiments, 3D Diorama, the home Characters, Play Stations and Showroom chapters) were deleted. **A footer saved in the admin before this date may still list the old links; they redirect, and the owner can delete them in Admin → Pages and text.**
* **Home page:** the "Meet the toys in 3D" and "The play room" chapters are gone. The "Pick your way in" tiles and the "Fill the toy box" chest use the shop's best-loved in-stock toys (sorted by popularity) instead of fixed story toys. The menu overlay pictures do the same. The chest can still be fed by dragging (the big box takes over from the dock while it is on screen) or by the plus button.
* **About page** stays, without its "Three chapters of childhood" section (it showed the story toys). Its chapters were renumbered 1 to 6 and its story mode shows the three best-loved toys on the first and last frames. The ToyTale "story" wording in the hero, the sky and the story mode is kept.
* **Opening hours are not shown anywhere** (footer, contact page, the shipping sentence). `hours` is no longer asked for in Admin → Settings and the field is optional in the API; older saved values stay in the database, unused.
* **Privacy policy and Terms & Conditions** are fully written in `src/data/content-defaults.ts` (the shop's default wording, which the owner can still change in Admin → Pages and text; a saved version wins). Privacy: who we are, what we collect, browser storage, Tally, use, sharing (couriers, Google Firebase in Mumbai, Vercel, Resend, Cloudinary), transfers outside Pakistan, retention, security, choices, children, links, changes, contact. Terms: about, using the site, orders, prices and cash on delivery, discount codes, delivery, returns and cancellations, safety, product information and reviews, content, Tally, liability, changes, governing law (Pakistan), contact. Both are dated 10 December 2026. **They are starter text written from how the shop works, not legal advice: a Pakistani lawyer should read them. The "Sample policy" notice stays until the owner ticks "policies reviewed" in Admin → Settings.** Facts they rely on: Tally runs in the browser with no server calls (checked: no `fetch` in `src/lib/assistant` or `src/components/assistant`); the only cookie is the login cookie; Firestore is in Mumbai; the shop takes cash on delivery only. If any of those change, change the policies.
* **Tests:** the backend suite was updated (the shop shows 0 toys before an import and 91 after the sample import; the lock test now proves the six are hidden and deletable; fixtures moved to `soft-stack-rings` and `wooden-shape-sorter`; a test checks the two policies and that no page shows opening hours; the policy test now sets a real email first because a live shop hides the placeholder one). Result: **163 tests, 162 pass**; the one failure, `sdk-load` ("firebase-admin/auth loads where require() of ES modules is off"), is about `jose` and this sandbox's Node version, not about this change. `npm run test:unit` 97/97, `tsc` clean, `npm run build` passes. Browser scripts (`crawl`, `axe`, `axe-live`, `fb-ui-*`, `flow1/2`, `drag`) now use the real fixtures and no longer list the removed pages.

### F. Ideas not yet requested (do not build unasked)

Courier integration and tracking numbers; invoices or packing slips; a returns and refund workflow beyond "cancel before packed"; admin roles and an audit log; product CSV import; order export; per-city delivery fees; customer-facing back-in-stock alerts; CAPTCHA on the public forms; Firebase App Check; paging or a search index when the catalogue grows past a few hundred toys.

---

## 16. Known limitations and risks

* **Run on the real project once, by hand, not load-tested.** See 12.2 for what was and was not checked. The free Vercel plan keeps only 30 minutes of logs, so an overnight problem leaves no trace: watch the shop yourself after launch.
* **No online payment** and **no customer emails** (above).
* **The catalogue ships to the browser** on each hard page load (about +15 KB gzipped for 97 toys). Fine for hundreds of toys; for thousands it needs paging or a search service.
* **Admin lists are capped** (orders 500, customers 2000, subscribers 5000, messages 500, reviews 500, searches by count 1000 and by recency 5000) and filtered in the browser. A very busy shop will outgrow them.
* **One admin role.** No audit log; admin access comes from `ADMIN_EMAILS` (the `admin` custom claim also works but has no UI).
* **Rate limiting fails open** if the counter store is unavailable (so customers are not blocked), and counters are per IP (shared networks share a budget).
* **No CSP and no CAPTCHA** (the contact form has a honeypot only).
* **Accessibility** was checked with automated tools and keyboard-friendly patterns, not with real assistive-technology testing.
* **Stock model:** reserved at order time and restored on cancel; abandoned carts do not reserve stock.
* **Delivery pricing** is a flat fee per delivery option plus a free-over threshold; no per-city or weight rules.
* **Sample content:** the live shop was imported with the samples off (no made-up ratings or reviews, "No reviews yet" until real ones arrive). The toys' names, descriptions and prices are still the starter text and must be reviewed by the owner.
* **Heavy pages:** the 3D pages are skipped on data-saver, 2G and low-memory devices (flat pictures instead); this is intended (`src/hooks/useWebGL.ts`).

---

## 17. Decisions log

| Decision | Why | Where |
| --- | --- | --- |
| Firebase Admin SDK only, no client SDK, rules deny all | One trust boundary: every write is validated and rate limited on the server; prices and stock cannot be tampered with from a browser | `src/server/*`, `firestore.rules` |
| Same code for demo and live, switched by environment variables | The owner can deploy before Firebase exists; the demo keeps working for design review | `isBackendConfigured()`, service layer |
| Email + password only; guest checkout stays | The owner's choice (fewer steps for buyers in Pakistan) | `server/session.ts`, orders |
| Session cookie (HttpOnly) plus a harmless hint cookie | No token in JavaScript; anonymous visitors cause no `/me` request | `session.ts` |
| Admin = verified email in `ADMIN_EMAILS` (or custom claim) | No signup-as-owner takeover; simple for a non-developer | `roleFor` |
| Orders priced and stocked in a Firestore transaction with `expectedTotal` and `requestId` | No overselling, no tampering, no double orders | `server/orders.ts` |
| Code defaults plus saved overrides for categories, collections, page text | Nothing breaks if the database is empty or a document is damaged; "put back to normal" is trivial; the shop works before anything is saved | `server/categories.ts` etc. |
| `unstable_cache` with tags and a 300 s safety net | Fast pages, instant refresh on admin saves, self-heal for console edits | `server/cache.ts` |
| Rich text is a tiny safe subset, never HTML | Owner-edited text cannot inject scripts | `src/lib/richtext.ts` |
| Search tracking stores only committed, non-personal terms | Useful for the owner, no privacy cost | `server/searches.ts` |
| Cash on delivery is the only payment method | The owner asked for it (2026-12-08); nothing pretends to take money, and there is no bank account to keep right | `PAYMENT_METHODS`, `placeOrderSchema` |
| An admin sees only the admin panel; the customer account is for customers | The owner asked for two separate panels by role: an admin who logs in lands on `/admin`, `/account` sends an admin there, and the header icon and menu say "Admin panel" | `AuthForms.tsx`, `AccountShell.tsx`, `SiteHeader.tsx`, `MenuOverlay.tsx` |
| The admin sidebar is a fixed panel and only its menu list scrolls | The old sticky sidebar was taller than a laptop window, hid "Log out" and may have jittered on scroll | `AdminShell.tsx`, `globals.css` |
| The header's inline tabs start at 1280 px | With Home they need about 1190 px; below that they overflowed or wrapped, so the Menu button carries them | `SiteHeader.tsx` |
| Tally's voice view is a stage in the middle of the screen from 640 px wide; phones keep the full-screen layout | The owner asked for the avatar to sit near the centre, about half the screen, with the 3D cards under her. Below 640 px (phones held upright) the screen is already full. A phone held sideways (440 px high or less) gets a compact stage | `globals.css` ("The voice stage"), `AssistantPanel.tsx` |
| The stage's dimmed backdrop has **no blur**, and a click on it does nothing | Blur over the whole page is costly to draw and the stage is animated; a stray click must not stop her mid-answer (Escape and the X close it) | `.tally-backdrop` |
| On a wide stage the toy cards lie down (picture left, text right) in a row whose height follows the stage, with tiers for short windows; the hero scene is about half the stage and shrinks to about a third while toys are showing | Taller cards would push the carousel off the screen on a laptop; the owner wanted the avatar big when she talks and the cards readable when they appear | `.tally-deck`, `.tally-slide*`, `.tally-scene[data-compact]` |
| Quick Look and the cart drawer are `z-[92]` | They must open above Tally's stage (`z-[90]`) | `QuickLook.tsx`, `CartDrawer.tsx` |
| Customer emails go through Resend, by a plain HTTPS call, and stay off until `RESEND_API_KEY` and `EMAIL_FROM` are both set | The company's Resend account and verified domain `sparkixtech.com` were offered (the owner first chose SendGrid, 2026-12-08); no new package; a failed send is logged and never touches the order; one email per real change thanks to the idempotency key and the changed-state checks | `src/lib/resend.ts`, `src/server/mail.ts` |
| Starter data imported on demand, never automatically | The owner decides when; re-import never undoes their edits | `server/seed.ts` |
| Import has a "clean start" choice (`toys: "story"`): only the six story toys | A real shop does not want 91 made-up toys; the six story toys must exist because the Characters, Play Room and Picture Book pages are built around them. The code fallback that shows all 97 toys before any import stays (a backend test relies on it) | `server/seed.ts`, `ImportCard.tsx`, `import-scope.test.mjs` |
| Photos optional | Needs the paid Firebase plan; 9 photographed toys already ship in `/public/images` | `FIREBASE_STORAGE_BUCKET` |
| No payment gateway pretended | No credentials exist; fake gateways would mislead customers | README, setup guide |
| All Firebase work on a separate branch | Owner's instruction: do not touch `main` | section 3 |
| Browser scripts copied into the repo | So the next person can rerun the 105 checks and the axe audit | `scripts/browser/` |
| Tally is an original cartoon kid, not an animal and not a copy of a reference mascot | The owner shared a reference picture and asked for something cartoon-like and "more good"; a toy bell, a human portrait and a bear were each rejected; copying another site's character would be wrong | `TallyAvatar.tsx` |
| Tally uses the browser's own speech (Web Speech API), no audio service of our own | Frontend-only brief; nothing to pay for or store; the panel says where the voice goes | `src/lib/assistant/voice.ts` |
| The AI plugs in at one function (`assistantBrain`); the screen never knows which brain it has | The owner's AI developer can work without touching the design | `src/lib/assistant/index.ts` |
| The chat is not stored (memory only, "muted" is the one saved choice) | No personal data kept for a feature that has no server yet | `useAssistantStore.ts` |
| Keyless Firebase access from Vercel (workload identity federation: Vercel's one-hour OIDC token is swapped for the service account's access) | The organization forbids service-account keys; nothing secret is stored in Vercel for Firebase | `src/server/firebase/federation.ts`, `docs/FIREBASE_SETUP.md` Part E |
| Photos on Cloudinary's free plan, not Firebase Storage | Storage needs the paid plan and the owner wants only free plans; uploads are signed on the server | `src/server/cloudinary.ts`, `ImportCard`/product dialog |
| Strict live mode: a failed Firestore read is thrown, never replaced by sample data | After an outage a customer must never see made-up prices or stock; only the demo (no variables) uses the built-in data | `src/server/*` |
| Functions run in `bom1` (Mumbai), next to the database | Latency of every Firestore call | `vercel.json` / project setting |
| The starter import is run once with the samples off and nothing overwritten | No made-up ratings or reviews on a real shop; "No reviews yet" is honest; a star rating appears only when a real review exists | `server/seed.ts`, `HomeBento`, `ProductCard` |
| A live shop hides the placeholder contact email | Never show customers an address that does not exist; the pages point to the contact form until the owner saves a real one | `isSampleEmail`, `publicEmail`, `{{contactWays}}` |
| The sitemap is built per request | It froze at build time with 6 toys; it must follow the database | `src/app/sitemap.ts` |
| Picture zoom keeps its state outside React and moves one layer with `transform` | A pinch or wheel changes the zoom dozens of times a second; nothing should re-render. The layer sits inside the blend wrapper so the multiply blend with the stage colour keeps working | `useZoomPan.ts`, `ProductGallery.tsx` (6.15) |
| The plain mouse wheel does not zoom the product page picture (ctrl + wheel does); it does in full screen | A visitor scrolling down the page must never get stuck zooming a picture; full screen has nothing else to scroll | `ZoomOptions.wheel` |
| The wishlist is saved only when it changes, and `GET /api/catalog` is cached by the CDN for 30 s | Free database quota and low load times | `WishlistSync.tsx`, `wishlist-merge.ts`, `api/catalog` |

---

## 18. Open questions for the owner

1. **Which payment provider** will you use (if any), and are you ready to open a merchant account and get sandbox keys? Until then the shop is cash on delivery only.
2. **Photos:** upload works on Cloudinary's free plan (Admin → Products → Edit). 88 toys still use drawn art until you add photos.
3. **Firebase project:** created and running (15.A1). Never paste keys or passwords into chat; change the admin password that was shared there.
4. **Go-live:** `main` is live at the Vercel address. Which domain should it have? (Set `NEXT_PUBLIC_SITE_URL` and add the domain in Vercel when you have one.)
5. **Customer emails:** built with Resend (2026-12-08). The owner (or sir) must add `RESEND_API_KEY` and `EMAIL_FROM` in Vercel (Production and Preview) and say "merge" so the real delivery test can run on production (15.C). Also: use a sending-only key limited to `sparkixtech.com`, revoke the key that was pasted in chat, and remember the free quota (100 a day) is shared with the company's other mail.
6. **Play guides editor:** do you want the `/stories` articles editable from the admin, or leave them in code?
7. **Policies:** shipping, returns, privacy and terms are written from your settings but are sample texts; someone responsible must review them before real orders. Tick "policies reviewed" in Settings afterwards.
8. **Test orders:** seven cancelled test orders (TT-100241 to TT-100247) are still in the real database. May the assistant delete them and the order counter, so the first real order is TT-100241? (Deleting needs the owner's yes.)
9. **Courier name and tracking number:** do you want a field for them on the admin order page, so the customer's tracking page can show them?
10. ~~**Merge**~~ **Answered and done (2026-12-08):** the owner asked for the Tally stage to be tested and merged together with the earlier work; `main` was at `aba4e39` plus the notes then; it is at `4251c13` since the email work (2026-12-08).
11. **Refund wording:** the default returns policy says "Cash on delivery orders are refunded to a bank account you give us". That is about refunds, not checkout, so it was left. Keep it, or change it in Admin → Pages and text (Returns policy)?
12. **Please look at the admin yourself** (the assistant has no admin login): log in and check that you land on the admin panel, the header icon says "Admin panel", `/account` sends you to `/admin`, the sidebar stays still while the page scrolls and "Log out" is visible at the bottom, Settings has no bank card, and the order TT-100247 shows as cancelled with cash on delivery. Tell the assistant what looks wrong.

---

## 19. Things that look like bugs but are not

(2026-12-09) **"The ToyTale tiles sit on top of the headline until I hard-refresh."** Those flat tiles are `TileFallback` (the no-3D version of the hero), not the 3D blocks. It showed when the browser refused a WebGL context once (too many contexts in other tabs, a busy graphics chip): `useWebGLSupport()` cached "no" for the whole page visit, and `Boundary3D` kept the fallback after any scene error; only a hard refresh made a new try. Fixed: a refused context is now asked for again (after 1.5, 4 and 9 s, `src/hooks/useWebGL.ts`), `Boundary3D` retries a failed scene twice, and on wide screens the fallback tiles stay in the right-hand half instead of lying over the copy. Reasoned from the screenshot (a single flat row of 7 tiles in the middle); the glitch itself could not be reproduced, so ask the owner whether it still happens. A slow connection, data saver, a device with 1 GB of memory or less and processor-drawn renderers still get the flat tiles on purpose.

(2026-12-09, later) **The owner then said the flat tiles stayed on every refresh and in other browsers on the same computer**, so it was not a one-off: the page decided by itself that this computer should not run 3D. Likely causes: the old rule "2 processor cores or fewer" (now removed; it was a poor guess), or a software renderer (Chrome with hardware acceleration off, no graphics driver, a remote desktop: `chrome://gpu` shows it). Added a way out: `?3d=1` in the address, or the "Try the 3D version" button under the flat tiles (shown when the reason is a device guess or a software renderer; `forceWebGL()` in `src/hooks/useWebGL.ts` saves `tt-force-3d` in localStorage and reloads), skips those guesses and only needs a working WebGL context. To go back to the flat tiles, remove the `tt-force-3d` key in the browser's local storage. `useFlatReason()` tells why the flat tiles are used. A forced 3D scene on a software renderer can make the page slow: that is the owner's choice.

(2026-12-09) The custom cursor bead (`src/components/shell/Cursor.tsx`, `.cursor-bead` in `globals.css`) now follows the mouse in 0.09 s and uses an ink fill with a white edge instead of `mix-blend-mode: difference`. The owner found the old 0.38 s trail slow; the blend mode also made the browser re-blend the page on every move. Not measured with a profiler, only reasoned and type-safe; ask the owner how it feels.


* **Policy pages show a "sample policy" notice** until "policiesReviewed" is ticked in Settings.
* The first live order is **TT-100241**, not TT-1. (If test orders were placed and the counter was not reset, it is higher; the counter is `counters/orders`. Right now seven cancelled test orders exist, TT-100241 to TT-100247, so the first real order would be **TT-100248** until the owner agrees to clear them: section 18 item 8.)
* Every toy says **"No reviews yet"** and no star number shows until a real review is approved: the live shop starts without made-up ratings.
* **Only cash on delivery** is offered at checkout, and the checkout shows it as a fixed card, not a choice: that is intended (the owner asked for it on 2026-12-08), and the policy pages mention no bank transfer.
* **An admin who opens `/account` lands on `/admin`**, and the header icon says "Admin panel": that is intended (two panels by role). Customers see the account as before.
* **Below 1280 px the header shows no inline tabs** (Home, Categories, Shop all...); they are in the Menu button, as on a phone. That is intended (section 17).
* **On a computer, Tally's voice view covers the middle of the screen and dims the page behind it, and the page does not scroll while it is open.** Intended (the owner asked for a big centred stage; section 17). A click on the dimmed part does nothing on purpose; Escape or the X closes it. "Type instead" returns to the small chat card in the corner. Quick Look and the cart open above the stage. Phones are unchanged.
* **The returns policy still says cash-on-delivery refunds go "to a bank account you give us".** It is about refunds, not about paying at checkout (section 18 item 11).
* **The contact email is missing** from the footer and policies until the owner saves a real one; they point to the contact form instead.
* Right after a deployment the pages answer with `x-vercel-cache: PRERENDER` (the build-time copy); they refresh from the database after 5 minutes or on the next admin save.
* A **429** on orders or login is the rate limiter (section 13), not an outage; it carries `Retry-After`.
* A category or collection **you never changed is not in Firestore** (it lives in code). That is intended.
* Hidden categories are stored in `settings.hiddenCategories`; hidden collections have `hidden: true` in their own document.
* The six made-up **story toys are never shown in the shop** (section 15.I). If you see one in the admin list it is only a leftover document; it can be deleted.
* **88 toys show a drawn illustration, not a photo.** That is the fallback until a photo is uploaded (Admin → Products → Edit), and it is what lets a toy's colour options recolour the picture. Only 9 toys have a photo, and those are on Cloudinary now. Do not "convert" the drawings into uploaded pictures: a photo cannot be recoloured.
* **The page data (view-source) of every page carries the public settings, including the placeholder email.** The screen hides it while it is a placeholder (`publicEmail`); it only travels with the page so it can decide. Once real values are saved, they are shown.
* The **About page** still reads `src/data/about.ts` (words in code, not the database). The storybook pages that read `src/data/toys.ts` were removed on 2026-12-10.
* The footer, FAQ and policy pages contain **`{{placeholders}}`** in the saved text; they are filled at render time.
* `firestore.indexes.json` is empty on purpose (section 7).
* `src/lib/services/index.ts` still says "frontend demo implementation" in its header; the live branches exist further down.
* In dev mode a **404 page logs a React "script tag" warning**; it is dev-only.
* README's performance notes (static generation, the LCP numbers) were measured on the **demo** build. In live mode the same pages read tagged cached data and admin saves refresh them (tested on a production build with `next start` and, on 2026-12-08, on Vercel production: section 6.4 for the cache, section 12.2 for the PageSpeed numbers).
* **No 3D on some computers and in PageSpeed.** A browser that draws WebGL in software (SwiftShader, llvmpipe, "Basic Render Driver", a PC with no graphics driver) is treated like a data-saver device and gets flat pictures. That is intended (`src/lib/webgl-renderer.ts`); it is also why PageSpeed shows a good score now.
* **PageSpeed's Speed Index of about 6 s on the mobile home page is the first-visit intro** ("Opening the box", about 3 s, once per browser session on `/` only). The real loading is fast (largest paint 1.4 s, blocking time 60 ms).
* **Product pages (toys without a photo) and, in some runs, the home page show "NO_LCP" and no score on the mobile PageSpeed run**: on the product pages the first screen is a drawing (an SVG is not a candidate); on the home page the cause is not known (the intro screen covers the page; desktop is fine). See 12.2; the pages themselves are fast. Uploading real photos fixes the product pages.
* **A Vercel Preview address answers "Authentication required"** to anyone who is not logged in to the owner's Vercel account, and so does PageSpeed. Measure speed on production (after the fast-forward), and check the Preview with a browser that is logged in to Vercel.
* An edit made **by hand in the Firebase console** (not through the admin) shows on the shop within five minutes, not instantly (the 300 s safety net).

---

## 20. Checklists

### 20.1 First real-project acceptance test (Preview deployment)

1. Register with the owner's email, click the verification link, log in, open `/admin` (a customer account must see "no access").
2. Admin → Products → **Import the starter toys**; confirm 97 toys, 4 coupons and settings appear; click import again and confirm nothing is undone.
3. Settings: enter the real contact email, WhatsApp number and hours; confirm they show in the footer and on the contact page, and that checkout offers cash on delivery only.
4. As a guest: add toys, apply `WELCOME10`, choose delivery, place a **cash-on-delivery** order; see the confirmation; track it by number plus email; cancel it; confirm stock is back.
5. As a customer: register, place an order, see it under My orders, write a review, add a wishlist item and see it on a second device.
6. Admin: move an order through every status (COD becomes paid at delivered), approve the review, see the rating change on the toy.
7. Edit a toy's price in the admin while a cart holds it, then check out: expect the "price changed" message.
8. Contact form and newsletter: confirm entries in Admin → Messages and Customers.
9. Search some words (and one nonsense word): confirm Admin → Searches counts them and lists the nonsense under "Found nothing".
10. Edit a policy sentence, a footer link, a category name and a collection; confirm the shop changes at once; use "put back to normal".
11. If photos are on: upload a photo; confirm it shows on the shop at the right size.
12. Check Vercel Logs for `[api]`, `[firebase]`, `[auth]` errors.

### 20.2 Before every commit

```bash
npm run typecheck
npm run lint
npm run test:backend                       # 156 tests; needs Java + the emulator download once
# if shared code or the browser changed: scripts/browser/run/demo-regression.sh and prod-live.sh
git status                                 # nothing secret, no .env files
git push -u origin claude/firebase-backend-179645964320645
git ls-remote --heads origin               # your SHA is there; main is still 5eae415
```

### 20.3 Before merging into `main` (only when the owner says so)

Checklist 20.1 passed on a Preview deployment · `npm run test:backend` green · a production build succeeds · the demo regression passes with no Firebase variables · the owner has completed 15.A3 · the owner has said "merge" in plain words · merge as a fast-forward (the history is linear) or a normal merge, **never force-push**.

---

## 21. Glossary

* **Demo mode / live mode:** no Firebase variables / Firebase variables set.
* **Emulators:** Firebase's local fake Auth, Firestore and Storage (project id `demo-toytale`), used for every test so far.
* **Service layer:** `src/lib/services/index.ts`, the one place the storefront's writes go through.
* **`handle` / `adminHandle`:** the wrappers every API route uses.
* **Seeded once, then database only (2026-12-21, section 6.8):** categories, collections, page text and store settings; the starter lists stay in code only as the seed and for the browser-only demo; the owner's changes live in Firestore and win.
* **Story toys:** the six made-up toys of the original storybook (rocket, circuit console, orbit board, coder, cube, rainbow). Hidden from the shop since 2026-12-10.
* **Sample content:** the starter shop's made-up ratings, reviews and testimonials, removable in one click.
* **Branch of record:** `claude/firebase-backend-179645964320645`.
