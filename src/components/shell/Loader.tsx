"use client";

import { useEffect, useRef } from "react";
import { useUIStore } from "@/store/useUIStore";
import { LogoMark } from "@/components/ui/Logo";
import { SectionEdge } from "@/components/ui/SectionEdge";

/**
 * "Opening the box" — the first-visit intro. It is part of the server HTML (so
 * there is never a flash of the page underneath) and the boot script hides it
 * for returning visitors and reduced-motion users.
 */
export function Loader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const setIntroDone = useUIStore((s) => s.setIntroDone);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (document.documentElement.getAttribute("data-intro") !== "play") {
      setIntroDone(true);
      return;
    }

    let cancelled = false;
    let revert: (() => void) | null = null;

    // GSAP only loads for the one visit that plays the intro (the first time /story is opened)
    import("@/lib/gsap").then(({ gsap }) => {
      if (cancelled) return;
      const progress = { value: 0 };
      const shapes = markRef.current?.querySelectorAll("[data-shape]") ?? [];

      const ctx = gsap.context(() => {
        const tl = gsap.timeline();
        tl.fromTo(
          shapes,
          { y: -380, rotate: (i: number) => [-35, 28, -18][i] ?? 0, opacity: 0 },
          {
            y: 0,
            rotate: 0,
            opacity: 1,
            duration: 0.95,
            ease: "bounce.out",
            stagger: 0.26,
            transformOrigin: "50% 100%",
          },
          0.1
        )
          .fromTo(
            noteRef.current,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" },
            0.7
          )
          .to(
            progress,
            {
              value: 100,
              duration: 1.9,
              ease: "power2.inOut",
              onUpdate: () => {
                if (countRef.current) {
                  countRef.current.textContent = String(Math.round(progress.value));
                }
              },
            },
            0
          )
          .to(barRef.current, { width: "100%", duration: 1.9, ease: "power2.inOut" }, 0);

        const fontsReady = document.fonts?.ready ?? Promise.resolve();
        Promise.all([tl.then(), fontsReady]).then(() => {
          if (cancelled) return;
          gsap
            .timeline({
              onComplete: () => {
                root.style.display = "none";
                try {
                  sessionStorage.setItem("tt-intro", "1");
                } catch {
                  /* private mode: fine, the intro just replays next visit */
                }
              },
            })
            .to(noteRef.current, { opacity: 0, duration: 0.25 })
            .to(root, { yPercent: -108, duration: 1, ease: "power4.inOut" }, "-=0.05")
            .add(() => setIntroDone(true), "-=0.55");
        });
      }, root);
      revert = () => ctx.revert();
    });

    return () => {
      cancelled = true;
      revert?.();
    };
  }, [setIntroDone]);

  return (
    <div
      ref={rootRef}
      className="intro-loader fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink text-bone"
      role="status"
      aria-label="Loading ToyTale"
    >
      <div ref={markRef}>
        <LogoMark className="h-40 sm:h-52" />
      </div>
      <p ref={noteRef} className="hand mt-6 text-3xl sm:text-4xl">
        Opening the box…
      </p>
      <div className="absolute bottom-7 left-6 flex items-end gap-1.5 sm:left-10">
        <span
          ref={countRef}
          className="display-xl leading-none tabular-nums"
          style={{ fontSize: "clamp(3.5rem, 11vw, 8rem)" }}
        >
          0
        </span>
        <span className="eyebrow mb-3 sm:mb-5">%</span>
      </div>
      <div
        ref={barRef}
        className="absolute bottom-0 left-0 h-2 bg-mustard"
        style={{ width: "0%" }}
      />
      <SectionEdge color="var(--color-ink)" position="bottom" />
    </div>
  );
}
