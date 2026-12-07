# ToyTale — premium educational toys, with a storybook of their own

An online toy store for educational, STEM, Montessori, wooden and creative toys (ages 0–14),
priced in **PKR** and delivered across Pakistan with **cash on delivery** or **bank transfer**.
It is a real shop (catalogue, cart, checkout, accounts) that keeps the feel of the original ToyTale storybook:
a floating header, smooth scrolling, a custom cursor, page-turn transitions, a 3D "ToyTale" hero, 3D toy
characters, a play room, and drag-a-toy-onto-the-cart-chest. The story itself lives on `/story` and `/about`
(with a tap-through story mode) and never takes over the home page.

> **This is a complete, polished *frontend*.** There is no backend, database, authentication
> service or payment gateway behind it yet. Everything you can click (cart, checkout, orders,
> accounts, the admin) works on realistic mock data and browser storage, and is structured so a
> real API can replace it later. See [Demo vs. connected](#demo-vs-connected).

> Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Zustand · Framer Motion ·
> GSAP + Lenis + React Three Fiber (all loaded after first paint)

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
| **Admin demo** | `/admin` · `/admin/orders` (+ detail) · `/admin/products` · `/admin/inventory` · `/admin/categories` · `/admin/customers` · `/admin/coupons` · `/admin/reviews` |

Shop features: powerful filtering (category, age group, price range, brand, learning goal, skill,
availability, rating, on sale), 7 sort orders, load-more pagination with the filters kept in the URL,
search with autocomplete, Quick Look, product comparison (up to 4), a wishlist, recently viewed,
related products, product variants (colour or pack size), stock levels, reviews with a rating
breakdown, free-delivery progress, coupons, express/standard delivery, gift notes, and drag-a-toy-onto-the-cart-chest.

Old addresses keep working: `/toys` → `/shop`, `/toys/[slug]` → `/product/[slug]`, `/our-story` → `/about`.

## Demo vs. connected

**Everything below is a frontend demonstration. Nothing is connected to a backend service.**

| Feature | Status |
| --- | --- |
| Product catalogue, categories, collections, filters, sorting, search | **Frontend demo.** 97 sample products in `src/data/catalog`. 9 are photographed; the rest use drawn illustrations as placeholders. |
| Cart, wishlist, comparison, recently viewed | **Frontend demo.** Saved in the browser (`localStorage`). |
| Coupons (`WELCOME10`, `FREESHIP`, `SAVE500`, `STEM15`) | **Frontend demo.** Validated in the browser against sample coupons. |
| Checkout, cash on delivery, bank transfer | **Frontend demo.** Orders are created in the browser. **No payment is taken and no gateway exists.** Bank details are placeholders. |
| Orders, order history, tracking, cancellation | **Frontend demo.** Stored in the browser; the admin sees the same data because it is the same browser. |
| Customer accounts (register, login, forgot password, addresses, settings) | **Frontend demo.** Profiles live in the browser. **Passwords are not stored or checked.** No email is sent. |
| Admin dashboard (products, inventory, orders, customers, coupons, reviews, categories) | **Frontend demo.** Open (no login), `noindex`, and saves to the browser only. |
| Reviews and testimonials | **Sample content**, clearly labelled. Reviews written in the store wait for approval in the admin demo. |
| Newsletter sign-up | **Frontend demo.** The address is kept in the browser; nothing is sent. |
| WhatsApp button | **Optional.** Appears only when `NEXT_PUBLIC_WHATSAPP_NUMBER` is set. |
| Contact form → `/api/contact` | **The only server code.** It validates input and, if `CONTACT_WEBHOOK_URL` is set, forwards it. Without that variable it honestly says it is not delivered. It was not changed in this phase. |
| Payment gateways (cards, JazzCash, Easypaisa…) | **Not integrated.** Intentionally absent: no credentials exist, and fake gateways are not pretended. |

## Connecting a real backend later

The UI never talks to storage directly for writes; it goes through a small service layer, so the
swap is mostly mechanical:

1. **`src/lib/services/index.ts`** — `orderService` (place, cancel, track, set status/payment),
   `reviewService`, `newsletterService`. Today they update Zustand stores after a short delay.
   Keep the signatures and replace the bodies with `fetch()` calls.
2. **`src/store/*`** — the browser-saved state: cart, orders, account, admin changes, wishlist.
   Replace the orders/account/admin stores with server data (React Query, server components or
   route handlers). The cart can stay local until you want carts to follow a user between devices.
3. **`src/data/catalog`** — the product data. `build.ts` turns definitions into the `ProductSummary`
   (lists, cards, cart) and `ProductDetail` (product page) shapes; point those at your catalogue API.
4. **`src/lib/commerce/pricing.ts`** — the pure pricing, coupon and delivery rules. Re-run the same
   rules on the server when you take real orders; never trust totals sent by the browser.
5. **`src/data/store.ts`** — store settings: free-delivery threshold, return window, delivery options,
   payment methods, contact email, bank details.

## Configuration

Set these in your host (Vercel: Settings → Environment Variables). All are optional.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your custom domain (with protocol, no trailing slash). Until then leave it unset: the sitemap, canonical links and share image use Vercel's own URLs. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Digits only with country code, e.g. `923001234567`. Shows the WhatsApp chat button and the "send your receipt" link for bank transfers. |
| `CONTACT_WEBHOOK_URL` | Makes the contact form deliver somewhere (Slack, Zapier, Formspree, your own relay). |

**Before you take real orders you must provide or replace:**

- the **bank account details** and **contact email** in `src/data/store.ts` (currently placeholders);
- the **shipping, returns, privacy and terms** text (pages are marked as sample policies);
- **real product photographs** and descriptions, and real **certifications** only where you hold the paperwork;
- a real **backend, database and authentication**, and your chosen **payment providers**;
- social profile URLs in `src/data/brand.ts` (empty on purpose, so nothing points at a wrong account).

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
    (admin)/admin/     the demo admin (its own shell, noindex)
    api/contact/       the one server route
  components/
    shell/  storefront chrome: header, search, mega menu, footer, toasts, story transitions
    product/ cards, gallery, buy box, reviews, Quick Look, procedural product art (art/)
    shop/   filters, listing, wishlist, compare, page intros, policy pages
    cart/ checkout/ orders/ account/ storefront/ (home sections) story/ admin/
    home/   the seven story chapters (used by /story)
    three/ experiences/ pages/ ui/
  data/     catalog (products, categories, collections, taxonomy), store settings, coupons, reviews, FAQ, brand copy
  lib/      commerce (pricing, filters, search, orders), services (mock API), admin stats, format (PKR)
  store/    Zustand stores (cart, orders, account, admin, wishlist/compare/recent, UI)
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
