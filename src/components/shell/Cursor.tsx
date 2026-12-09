"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { usePathname } from "next/navigation";
import { isCalmRoute } from "@/data/nav";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";

/**
 * A soft bead that trails the pointer, swells over links and shows a label
 * (data-cursor="Drag") over anything that opts in. Desktop / fine pointers only;
 * the native cursor stays for text fields and for everyone else.
 */
export function Cursor() {
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const enabled = fine && !reduce && !isCalmRoute(pathname);
  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    const inner = innerRef.current;
    const label = labelRef.current;
    if (!root || !inner || !label) return;

    const html = document.documentElement;
    html.classList.add("has-cursor");
    gsap.set(root, { xPercent: -50, yPercent: -50, x: -200, y: -200 });
    // a short follow (0.09 s): the native arrow is hidden over links, so a long trail feels like a laggy mouse
    const qx = gsap.quickTo(root, "x", { duration: 0.09, ease: "power2.out" });
    const qy = gsap.quickTo(root, "y", { duration: 0.09, ease: "power2.out" });

    let shown = false;
    const setState = (state: string, text = "") => {
      inner.dataset.state = state;
      label.textContent = text;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      qx(e.clientX);
      qy(e.clientY);
      if (!shown) {
        shown = true;
        gsap.to(root, { opacity: 1, duration: 0.3 });
      }
    };

    const onOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || !target.closest) return;
      if (target.closest("input, textarea, select")) {
        setState("hidden");
        return;
      }
      const labelled = target.closest<HTMLElement>("[data-cursor]");
      if (labelled && labelled.dataset.cursor) {
        const value = labelled.dataset.cursor;
        if (value === "hide") setState("hidden");
        else setState("label", value);
        return;
      }
      if (target.closest("a, button, [role='button'], summary, label")) {
        setState("link");
        return;
      }
      setState("idle");
    };

    const onDown = () => (inner.dataset.pressed = "true");
    const onUp = () => delete inner.dataset.pressed;
    const onLeaveDoc = () => gsap.to(root, { opacity: 0, duration: 0.2 });
    const onEnterDoc = () => {
      if (shown) gsap.to(root, { opacity: 1, duration: 0.2 });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeaveDoc);
    document.documentElement.addEventListener("mouseenter", onEnterDoc);

    return () => {
      html.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeaveDoc);
      document.documentElement.removeEventListener("mouseenter", onEnterDoc);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[110] opacity-0"
    >
      <div ref={innerRef} className="cursor-bead" data-state="idle">
        <span ref={labelRef} className="cursor-label" />
      </div>
    </div>
  );
}
