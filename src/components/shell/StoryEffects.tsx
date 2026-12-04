"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { isCalmRoute } from "@/data/nav";

/* The site's feel: smooth scrolling, the custom cursor and the scroll reveals. They are separate chunks that load
   after the page is interactive, so the first paint never waits on GSAP. The money pages (cart, checkout, account,
   sign-in, order tracking) are "calm" and skip all three. */
const SmoothScroll = dynamic(() => import("./SmoothScroll").then((m) => m.SmoothScroll), { ssr: false });
const Cursor = dynamic(() => import("./Cursor").then((m) => m.Cursor), { ssr: false });
const RevealManager = dynamic(() => import("./RevealManager").then((m) => m.RevealManager), { ssr: false });

export function StoryEffects() {
  const pathname = usePathname();
  if (isCalmRoute(pathname)) return null;
  return (
    <>
      <SmoothScroll />
      <Cursor />
      <RevealManager />
    </>
  );
}
