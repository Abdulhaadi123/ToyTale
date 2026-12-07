# ToyTale — premium educational toys, with a storybook of their own

An online toy store for educational, STEM, Montessori, wooden and creative toys (ages 0–14),
priced in **PKR** and delivered across Pakistan with **cash on delivery** or **bank transfer**.
It is a real shop (catalogue, cart, checkout, accounts) that keeps the feel of the original ToyTale storybook:
a floating header, smooth scrolling, a custom cursor, page-turn transitions, a 3D "ToyTale" hero, 3D toy
characters, a play room, and drag-a-toy-onto-the-cart-chest. The story itself lives on `/story` and `/about`
(with a tap-through story mode) and never takes over the home page.

> **Two modes, one codebase.** With no setup the site is a complete, polished *frontend demo*: everything you can
> click (cart, checkout, orders, accounts, the admin) works on realistic mock data saved in the browser. Add three
> variables (see [`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md)) and it becomes a **real shop** on Firebase: customer
> accounts, orders with server-side pricing and stock, coupons, reviews, a real admin panel and photo uploads. See
> [Demo vs. connected](#demo-vs-connected).

> Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Zustand · Framer Motion ·
> GSAP + Lenis + React Three Fiber (all loaded after first paint)

> **Taking over this project?** Read [`HANDOFF.md`](HANDOFF.md) first. It has the full history, the architecture, every
> branch and the git rules, what is finished, what is pending (online payment, customer emails, play guides, the owner's own
> shop details and photos) and the next steps. The shop has run on a real Firebase project since 2026-12-07 (results in section 12.2).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint
npm run typecheck
```

Requires Node 22 (see `engines` in `package.json`). No environment variables are needed to run
or deploy; see [Configuration](#configuration) for the optional ones.

## What's in it

| Area | Routes |
| --- | --- |
| **Shop** | `/` (home) · `/shop` · `/category/[slug]` (20 categories) · `/collections`, `/collections/[slug]` · `/product/[slug]` (97 products) · `/search` |
| **Buying** | `/cart` · `/checkout` · `/order-confirmation` · `/track-order` · `/wishlist` · `/compare` |
| **Account** | `/login` · `/register` · `/forgot-password` · `/account` (+ `/orders`, `/orders/[id]`, `/addresses`, `/settings`) |
| **Information** | `/faq` · `/contact` · `/shipping` · `/returns` · `/privacy` · `/terms` |
| **Brand & story** | `/about` · `/story` (the 7-chapter storybook) · `/characters` · `/world` · `/gallery` · `/stories` |
| **Admin** | `/admin` · `/admin/orders` (+ detail) · `/admin/products` · `/admin/inventory` · `/admin/categories` · `/admin/collections` · `/admin/customers` · `/admin/coupons` · `/admin/reviews` · `/admin/messages` · `/admin/searches` · `/admin/content` (pages and text) · `/admin/settings` (an open demo until Firebase is connected) |

Shop features: powerful filtering (category, age group, price range, brand, learning goal, skill,
availability, rating, on sale), 7 sort orders, load-more pagination with the filters kept in the URL,
search with autocomplete, Quick Look, product comparison (up to 4), a wishlist, recently viewed,
related products, product variants (colour or pack size), stock levels, reviews with a rating
breakdown, free-delivery progress, coupons, express/standard delivery, gift notes, and drag-a-toy-onto-the-cart-chest.

Old addresses keep working: `/toys` → `/shop`, `/toys/[slug]` → `/product/[slug]`, `/our-story` → `/about`.

## Demo vs. connected

The site decides which mode it is in by itself: if the Firebase variables are set it uses Firebase, otherwise it is the demo.

| Feature | Demo (no setup) | Connected (Firebase) |
| --- | --- | --- |
| Product catalogue, categories, filters, search | 97 sample products in `src/data/catalog` (9 photographed, the rest drawn). | Products live in Firestore; the admin adds, edits, hides, deletes and uploads photos, live without a redeploy. The 97 starter toys are imported with one click. |
| Store settings (contact, bank details, delivery fees, free-delivery limit, returns) | Sample values in `src/data/store.ts`. | Saved in Firestore, edited in **Admin → Settings**, applied across the whole site. |
| Cart, wishlist, comparison, recently viewed | Browser storage. | Same, and a signed-in wishlist follows the account to any device. |
| Coupons | Sample codes checked in the browser. | Stored in Firestore with limits and end dates, checked by the server on every order. |
| Checkout, cash on delivery, bank transfer | Orders are made in the browser. **No payment is taken.** | The server re-prices every order, takes stock in a transaction (no overselling), numbers it and stores it. Guests can still check out. **No payment gateway** (cash on delivery and bank transfer only). |
| Orders, history, tracking, cancellation | Browser storage. | Stored in Firestore; tracking by order number plus email or phone; customers cancel until it is packed and the stock comes back. |
| Customer accounts | Browser-only profile, no password check. | Firebase Authentication (email and password): verification and password-reset emails, saved addresses, order history, change password, delete account. |
| Admin (`/admin`) | Open demo that saves to the browser. | Only allow-listed, verified admin emails get in. Products, inventory, categories and collections (add, rename, pick toys, reorder, switch off, delete), orders, customers, coupons, reviews, messages, newsletter list, what visitors search for, the words on the home page, FAQ and policy pages, footer links, settings (including social profiles). |
| Reviews | Sample reviews, clearly labelled. | Customers write reviews, the owner approves them, ratings are calculated from the approved ones. Sample content is removed in one click. |
| Newsletter, contact form | Newsletter kept in the browser; contact form only forwards to `CONTACT_WEBHOOK_URL`. | Saved in Firestore (Admin → Messages and the list under Customers). |
| New-order alerts | n/a | Optional `ORDER_WEBHOOK_URL` (Slack, Zapier, Make …). |
| Payment gateways (cards, JazzCash, Easypaisa …) | Not integrated. | Not integrated. Intentionally absent: no credentials exist, and fake gateways are not pretended. |

## How the Firebase backend is built

* **Server only.** The browser never talks to Firebase. Every action goes through route handlers under `src/app/api`
  that use the Firebase Admin SDK (`src/server`), check who is asking, validate with zod and refuse requests from other
  websites. The Firestore and Storage rules refuse all direct access.
* **Sessions** are Firebase session cookies (HttpOnly). Admin access needs an email in `ADMIN_EMAILS` that is verified.
* **Catalogue and settings** are read once on the server (cached, refreshed the moment the admin saves) and handed to the
  client by `ShopDataProvider`, so no catalogue is bundled into the browser.
* **Pure rules** (`src/lib/commerce/pricing.ts`) are shared: the cart uses them for instant feedback and the server re-runs
  them on every order.
* **Tests:** `npm run test:backend` starts the Firebase emulators and runs the 156 API tests (auth, catalogue, orders,
  community, categories, collections, page text, searches, security rules). No real Firebase project is needed.
  `scripts/browser/` has the real-browser suites (Playwright) and the accessibility audit; see its README.

## Configuration

Set these in your host (Vercel: Settings → Environment Variables). All are optional.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your custom domain (with protocol, no trailing slash). Until then leave it unset: the sitemap, canonical links and share image use Vercel's own URLs. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Digits only with country code, e.g. `923001234567`. Shows the WhatsApp chat button and the "send your receipt" link for bank transfers. |
| `CONTACT_WEBHOOK_URL` | Also forwards every contact message somewhere (Slack, Zapier, Formspree, your own relay). With Firebase on, messages are saved in the admin anyway. |
| `FIREBASE_SERVICE_ACCOUNT` | **Secret.** The Firebase service-account key (JSON or base64). Switches the backend on. |
| `FIREBASE_API_KEY` | The Firebase project's Web API key (not secret; needed to check passwords). |
| `ADMIN_EMAILS` | Comma-separated emails allowed into `/admin` (they must also be verified). |
| `FIREBASE_STORAGE_BUCKET` | Optional. Turns on product photo upload (needs Firebase's pay-as-you-go plan). |
| `ORDER_WEBHOOK_URL` | Optional. Receives every new order as JSON (Slack, Zapier, Make …). |
| `SESSION_DAYS` | Optional. How long a login lasts (1 to 14 days, default 14). |

The full, click-by-click setup (creating the project, the variables, the first run, optional extras and
troubleshooting) is in **[`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md)**.

**Before you take real orders:**

- complete **Admin → Settings** (contact email, WhatsApp number, **bank account** (bank transfer stays hidden until you do), delivery fees);
- review the **shipping, returns, privacy and terms** text (they are written from your settings but marked as sample policies);
- add **real product photographs** and descriptions, and real **certifications** only where you hold the paperwork;
- use **Admin → Settings → Remove the sample content** to drop the made-up ratings, reviews and testimonials;
- choose your **payment providers** (none are integrated: only cash on delivery and bank transfer work today) and add your social profile links in **Admin → Settings** (empty on purpose, so nothing points at a wrong account).

## Deploy to Vercel

1. In Vercel choose **Add New → Project**, import this GitHub repository and accept the defaults
   (framework **Next.js**, Node **22.x**).
2. Make sure **Settings → Git → Production Branch** is `main`. Other branches get preview URLs.
3. Deploy. Nothing else is required.

## Where things live

```
src/
  app/
    (store)/           storefront routes (header, footer, cart drawer, transitions)
    (admin)/admin/     the admin (its own shell, noindex; needs an admin login when Firebase is on)
    api/               server routes: auth, account, orders, coupons, reviews, contact, newsletter, catalog, admin/*
  components/
    shell/  storefront chrome: header, search, mega menu, footer, toasts, story transitions
    product/ cards, gallery, buy box, reviews, Quick Look, procedural product art (art/)
    shop/   filters, listing, wishlist, compare, page intros, policy pages
    cart/ checkout/ orders/ account/ storefront/ (home sections) story/ admin/
    home/   the seven story chapters (used by /story)
    three/ experiences/ pages/ ui/
  data/     catalog (starter products, categories, collections, taxonomy), store defaults, coupons, reviews, the default page text (content-defaults), brand copy
  lib/      commerce (pricing, filters, search, orders), services (demo + live order calls), admin (API client, stats), format (PKR)
  server/   everything that only runs on the server: Firebase Admin, sessions, catalogue, orders, coupons, reviews, settings
  store/    Zustand stores (cart, orders, account, admin, wishlist/compare/recent, UI)
scripts/backend/   the API tests (they run against the Firebase emulators)
scripts/browser/   Playwright browser suites, accessibility audits and runner scripts (see its README)
docs/              FIREBASE_SETUP.md: the click-by-click setup guide
HANDOFF.md         the full project handoff: history, architecture, branches, what is done and pending, next steps
firestore.rules, storage.rules, firebase.json   security rules (deny all direct access) and emulator setup
```

### Layout system

One container, one gutter and one vertical rhythm live in `src/app/globals.css`: the tokens
`--gutter`, `--content-max`, `--section-y`, the utilities `page-container` / `section-y`, and the type scale
(`.display-xxl … .display-sm`, `.lead`, `.body`, `.eyebrow`). Use them instead of per-component spacing.
Shopping sections use the plain `SectionTitle`; only the story pages use the animated `SectionHeader`.

### Performance notes

Measured on the production build (desktop, no throttling). Home LCP went from about 3.5 s to under 0.3 s and the
shop/product pages ship about 70 KB less JavaScript than before.

- **The headline paints with the first frame.** The home hero's words use a plain CSS entrance (`.rise`), not the GSAP
  reveals, so they never wait for JavaScript. Page intros do the same.
- **GSAP, Lenis, the custom cursor and the scroll reveals are separate chunks** (`StoryEffects`) that load after the
  page is interactive. The full-screen menu and the buttons' magnetic pull fetch GSAP only when used. Cart, checkout,
  account, sign-in and order tracking ("calm" pages, `CALM_ROUTES` in `src/data/nav.ts`) skip all of it.
- **3D loads late and only where it pays off.** three.js (about 270 KB gzipped) is requested once the browser is idle,
  only on pages with 3D, and the characters' viewer starts only when scrolled near. It is skipped entirely (flat
  pictures instead) on data-saver, 2G, or very low-memory / low-core devices (`src/hooks/useWebGL.ts`).
- **Links are fetched when someone is about to use them** (hover, focus, touch), not all at once when they scroll into
  view. The shop page used to prefetch about 260 KB of page data on load.
- **Light markup.** Star ratings are one CSS-masked element instead of five inline SVGs (about 190 KB less HTML and
  about 1,300 fewer DOM nodes on the home page). Below-the-fold images are lazy; only above-the-fold ones are eager.
- Catalog pages are statically generated. Filtering runs on small `ProductSummary` objects in the browser;
  long copy (`ProductDetail`) is loaded only by product pages.
- Product art is procedural SVG, so 88 products add no image weight. Photos use `next/image` (AVIF/WebP).
- Product cards ease in as they scroll into view with a CSS scroll-driven animation (no JavaScript, and ignored where
  unsupported or when reduced motion is on).

## Accessibility & motion

Skip link, visible focus, focus traps in the menu, cart and dialogs, labelled forms with inline errors,
keyboard alternatives for every drag interaction, `aria-live` for cart and toast updates, and
`prefers-reduced-motion` support (no smooth scrolling, page turns or scroll animation).

## A note on honesty

Names, prices, stock, ratings, reviews and testimonials are **sample data**. Brands in the catalogue are
fictional. No certification, safety standard or company history is claimed anywhere. Structured data (JSON-LD)
for products leaves out ratings and reviews on purpose, because sample reviews must not be presented to search
engines as real ones.
