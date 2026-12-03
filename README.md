# ToyTale — toys that start the story

An interactive storybook shop for wooden, tactile, screen-free toys (ages 0–14).
The site is built as a **pop-up storybook that lives on your floor**: scroll through
seven story chapters, meet each toy as a character, play with little experiments,
and drag your favourites into the Toy Box.

> Next.js (App Router) · TypeScript · Tailwind CSS v4 · GSAP + ScrollTrigger + SplitText ·
> Lenis · React Three Fiber / three.js · Framer Motion · Zustand

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint
npm run typecheck
```

Requires Node 22 (see `engines` in `package.json`). No environment variables are
needed to run or deploy; see `.env.example` for the two optional ones.

## Deploy to Vercel

1. In Vercel choose **Add New → Project**, import this GitHub repository and accept the
   defaults. Everything is auto-detected: framework **Next.js**, build command
   `next build`, Node **22.x** (pinned in `package.json`).
2. Under **Settings → Git**, make sure the **Production Branch** is `main`. Pushes to `main`
   deploy to production; every other branch and pull request gets its own preview URL.
3. Deploy. There is nothing else to configure.

**Optional environment variables** (Settings → Environment Variables):

| Variable | When to set it |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Once you attach a custom domain, e.g. `https://www.your-domain.com` (with protocol, no trailing slash). Until then leave it **unset**: the sitemap, canonical links and share image automatically use Vercel's own domain for production and each preview's own URL for previews. |
| `CONTACT_WEBHOOK_URL` | To make the contact form deliver somewhere (Slack, Zapier, Formspree, your own relay). Without it the form still works but honestly tells visitors it isn't delivered yet. |

What gets deployed: every page statically generated, one serverless route (`/api/contact`),
optimised AVIF/WebP images (Vercel's image optimiser), and a conservative set of security
headers (`next.config.ts`). A Content-Security-Policy is intentionally left for when you add
a payment provider.

## What's in it

| Route | What it is |
| --- | --- |
| `/` | The story: 7 chapters (hero with 3D letter blocks → pinned pop-up-book panorama → 3D character stepper → the Showroom (one toy at a time, with Quick Look) → horizontal play stations → the world behind the toys → finale with a big drop-in Toy Box) |
| `/toys` | The Shelf: filter by age chapter, sort, Quick Look on every card, drag any toy into the box |
| `/toys/[slug]` | One page per toy: a gallery of the photo, close-ups and a 3D sketch you can pull apart, character sheet, "look closer" photo hotspots, play ideas, plain facts |
| `/characters` | The Cast: hover index, collections, a "which character are you?" quiz |
| `/world` | The Play Room: a 3D diorama plus five experiments (xylophone, rocket countdown, circuit, code-the-bot, story dice) |
| `/gallery` | The Picture Book: photo spreads, close-ups, lightbox, and an Instagram-style **story mode** (tap to step, hold to pause, swipe, Space to pause) |
| `/stories`, `/stories/[slug]` | Six play guides and essays |
| `/our-story`, `/faq`, `/contact` | Brand story, honest FAQ, contact form (`/api/contact`) |

Also: page-turn route transitions, intro loader (first visit only), custom cursor,
smooth scrolling, `sitemap.xml`, `robots.txt`, share image, custom 404.

### The Toy Box

Drag a toy's photo onto the chest (mouse/pen: drag; touch: press-and-hold, then drag so
page scrolling still works), or press the **+** button, which flies the toy in. It is also
the keyboard/screen-reader path. State is persisted in `localStorage` (`toytale-toybox-v2`).
PKR/USD is switchable in the header. Checkout is a **demo** — nothing is charged or sent.

## Where things live

```
src/
  app/                 routes, metadata, sitemap, robots, OG image, API route
  components/
    shell/             header, menu, footer, loader, cursor, smooth scroll, transitions, reveal system
    cart/              drag-and-drop provider, dock, drawer (the Toy Box), add button
    product/           the product system: ProductMedia (the one photo frame), ProductCard, ProductGallery, QuickLook, PriceAndAdd
    three/             procedural toys, hero scene, viewer, diorama, canvas shell
    home/              the seven story chapters
    experiences/       the interactive experiments
    pages/             page-specific client components
    ui/                shared primitives (Button, Marquee, SectionHeader, SectionEdge, Accordion, …)
  data/                catalog + characters, brand copy, stories, FAQ
  lib/, hooks/, store/ GSAP setup, audio, scroll, media queries, Zustand stores
```

### Layout system

One container, one gutter and one vertical rhythm live in `src/app/globals.css`: the tokens
`--gutter`, `--content-max`, `--section-y`, the utilities `page-container` / `section-y`, the type scale
(`.display-xxl … .display-sm`, `.lead`, `.body`, `.eyebrow`) and a `split:` variant (two columns on wide or
landscape screens). Use them instead of per-component spacing so sections keep the same breathing room.

Reveal animations are declarative: add `data-reveal="up | fade | scale | clip | lines | words | chars | stagger"`
(and optionally `data-reveal-delay`) to any element in a page.

## Content you should check before launch

I deliberately did **not** invent facts about the business or its products.

- **Catalog data** (`src/data/toys.ts`): names, ages, prices, materials and piece
  descriptions were carried over from the original prototype. I removed claims with no
  source (FSC certification, "non-toxic finishes", "enclosed magnets", exact piece counts
  the photos can't show). Please confirm what is left.
- **Certifications / safety**: each toy has `verified: { certifications: [] }`. Add real,
  documented certifications there and they appear on the toy's page. Until then the site
  says plainly that none are listed.
- **Prices & the "pack three, save 10%" offer** are prototype/demo values.
- **Shipping, returns, payments**: the FAQ says these aren't live yet. Update
  `src/data/faq.ts` when they are.
- **Social links** (`src/data/brand.ts → SOCIALS`): currently empty, so nothing is shown
  (no placeholder pills). Paste real profile URLs and they appear in the footer and the menu.
- **Characters and stories** are creative storytelling. The 3D models are procedural
  *sketches* (labelled as such), never presented as the real products — the photographs are.

## Accessibility, motion & performance

- Skip link, focus-visible rings, focus traps in the menu/drawer/lightbox, `aria-live` for
  Toy Box updates, keyboard alternatives for every drag interaction.
- `prefers-reduced-motion`: no loader, no smooth scrolling, no transitions or scroll-driven
  animation; pinned sections collapse into plain, readable layouts.
- 3D is lazy-loaded (`next/dynamic`, `ssr: false`), pauses off-screen, and falls back to
  photographs/CSS if WebGL is unavailable. No external HDRs, fonts or textures are fetched
  at runtime — materials are drawn procedurally on canvases.
- Images go through `next/image` (AVIF/WebP, responsive sizes).
