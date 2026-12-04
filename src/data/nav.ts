/** Where things are. Used by the header, menu overlay, footer and sitemap. */

export const MENU_LINKS = [
  { href: "/shop", label: "Shop all", blurb: "Every toy, filtered your way.", num: "01", previewId: "rainbow-stacker" },
  { href: "/shop?sort=newest", label: "New arrivals", blurb: "Fresh on the shelf this season.", num: "02", previewId: "pop-fidget-panel" },
  { href: "/shop?sale=1", label: "Offers", blurb: "Sale prices on favourites.", num: "03", previewId: "gear-builder-lab" },
  { href: "/collections", label: "Collections", blurb: "Curated by age and idea.", num: "04", previewId: "alphabet-blocks" },
  { href: "/story", label: "Our story", blurb: "The storybook behind the toys.", num: "05", previewId: "wooden-rocket" },
  { href: "/about", label: "About us", blurb: "Who we are and why we do this.", num: "06", previewId: "sensory-cube" },
] as const;

export const QUICK_LINKS = [
  { href: "/track-order", label: "Track an order" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/account", label: "My account" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;

export const POPULAR_SEARCHES = ["Montessori", "STEM kits", "Building blocks", "Puzzles", "Baby toys", "Gift sets", "Remote control"];

/** Routes that keep the storytelling look: page-turn transitions, custom cursor, smooth scroll, intro. */
export const STORY_ROUTES = ["/story", "/about", "/characters", "/world", "/gallery", "/stories"];
export const isStoryRoute = (path: string) => STORY_ROUTES.some((r) => path === r || path.startsWith(`${r}/`));

export const PAGE_LABELS: Record<string, string> = {
  "/": "ToyTale",
  "/shop": "The Shop",
  "/collections": "Collections",
  "/story": "Our Story",
  "/about": "About Us",
  "/characters": "The Cast",
  "/world": "Play Room",
  "/gallery": "Picture Book",
  "/stories": "Stories",
};
