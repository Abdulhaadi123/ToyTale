"use client";

import dynamic from "next/dynamic";

/* The full-screen menu is closed on arrival and carries GSAP for its paper-layer animation, so it loads as its own
   chunk once the page is interactive instead of weighing down the first load. */
const MenuOverlay = dynamic(() => import("./MenuOverlay").then((m) => m.MenuOverlay), { ssr: false });

export function LazyMenuOverlay() {
  return <MenuOverlay />;
}
