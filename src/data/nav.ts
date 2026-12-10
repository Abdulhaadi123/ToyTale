/** Where things are. Used by the header, menu overlay, footer and sitemap. */

export const MENU_LINKS = [
  { href: "/shop", label: "Shop all", blurb: "Every toy, filtered your way.", num: "01" },
  { href: "/shop?sort=newest", label: "New arrivals", blurb: "Fresh on the shelf this season.", num: "02" },
  { href: "/shop?sale=1", label: "Offers", blurb: "Sale prices on favourites.", num: "03" },
  { href: "/collections", label: "Collections", blurb: "Curated by age and idea.", num: "04" },
  { href: "/about", label: "About us", blurb: "Who we are and why we do this.", num: "05" },
] as const;

export const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/track-order", label: "Track an order" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/account", label: "My account" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;

export const POPULAR_SEARCHES = ["Montessori", "STEM kits", "Building blocks", "Puzzles", "Baby toys", "Gift sets", "Remote control"];

/** The About page (and the footer's story variant). */
export const STORY_ROUTES = ["/about"];
export const isStoryRoute = (path: string) => STORY_ROUTES.some((r) => path === r || path.startsWith(`${r}/`));

/**
 * Pages where people fill in forms and manage orders. They stay calm and instant: no page-turn, no smooth
 * scrolling, no custom cursor. Everywhere else the full ToyTale feel (3D, scroll scenes, cursor, page turns) is on.
 */
export const CALM_ROUTES = ["/cart", "/checkout", "/order-confirmation", "/track-order", "/account", "/login", "/register", "/forgot-password"];
export const isCalmRoute = (path: string) => CALM_ROUTES.some((r) => path === r || path.startsWith(`${r}/`));

/** Pages that open with a full-bleed scene that slides under the floating header; every other page gets a spacer. */
export const FULL_BLEED_ROUTES = ["/", "/about"];
export const isFullBleedRoute = (path: string) => path === "/" || FULL_BLEED_ROUTES.slice(1).some((r) => path === r || path.startsWith(`${r}/`));

export const PAGE_LABELS: Record<string, string> = {
  "/": "ToyTale",
  "/shop": "The Shop",
  "/collections": "Collections",
  "/about": "About Us",
};
