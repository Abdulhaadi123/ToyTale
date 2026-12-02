"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { pageNameFor } from "@/data/brand";
import { useUIStore } from "@/store/useUIStore";

interface TransitionApi {
  go: (href: string) => void;
}

const TransitionContext = createContext<TransitionApi | null>(null);

const LAYERS = ["bg-mustard", "bg-clay", "bg-ink"] as const;

/**
 * "Page turn" route transitions. Paper layers rise over the screen, the router
 * navigates underneath, then the layers lift away to reveal the new page.
 * Falls back to a plain push for reduced-motion visitors.
 */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const failsafeRef = useRef<number | null>(null);
  const setMenuOpen = useUIStore((s) => s.setMenuOpen);

  const reveal = useCallback(() => {
    const root = rootRef.current;
    if (!root || !busyRef.current) return;
    if (failsafeRef.current) window.clearTimeout(failsafeRef.current);
    const layers = root.querySelectorAll("[data-layer]");
    gsap
      .timeline({
        onComplete: () => {
          gsap.set(root, { display: "none" });
          busyRef.current = false;
        },
      })
      .to(labelRef.current, { opacity: 0, y: -24, duration: 0.3, ease: "power2.in" })
      .to(
        layers,
        {
          yPercent: -100,
          duration: 0.75,
          ease: "power4.inOut",
          stagger: { each: 0.07, from: "end" },
        },
        "-=0.05"
      );
  }, []);

  const go = useCallback(
    (href: string) => {
      const target = href.split("#")[0].split("?")[0] || "/";
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (busyRef.current) return;
      if (reduce || target === pathname || !rootRef.current) {
        router.push(href);
        return;
      }
      busyRef.current = true;
      const root = rootRef.current;
      const layers = root.querySelectorAll("[data-layer]");
      if (labelRef.current) {
        labelRef.current.textContent = pageNameFor(target);
      }
      gsap.set(root, { display: "block" });
      gsap.set(layers, { yPercent: 100 });
      gsap.set(labelRef.current, { opacity: 0, y: 30 });
      gsap
        .timeline({
          onComplete: () => {
            setMenuOpen(false);
            router.push(href);
            // If the navigation never lands, don't leave the visitor stranded.
            failsafeRef.current = window.setTimeout(reveal, 3200);
          },
        })
        .to(layers, {
          yPercent: 0,
          duration: 0.7,
          ease: "power4.inOut",
          stagger: 0.07,
        })
        .to(
          labelRef.current,
          { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" },
          "-=0.3"
        );
    },
    [pathname, reveal, router, setMenuOpen]
  );

  // The new route has committed: lift the curtain.
  useEffect(() => {
    if (!busyRef.current) return;
    const t = window.setTimeout(reveal, 160);
    return () => window.clearTimeout(t);
  }, [pathname, reveal]);

  const api = useMemo(() => ({ go }), [go]);

  return (
    <TransitionContext.Provider value={api}>
      {children}
      <div
        ref={rootRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[95] overflow-hidden"
        style={{ display: "none" }}
      >
        {LAYERS.map((bg) => (
          <div key={bg} data-layer className={`curtain-layer ${bg}`} />
        ))}
        <div className="absolute inset-0 grid place-items-center">
          <div
            ref={labelRef}
            className="display-xl text-bone"
            style={{ opacity: 0 }}
          />
        </div>
      </div>
    </TransitionContext.Provider>
  );
}

export function useTransition(): TransitionApi {
  const ctx = useContext(TransitionContext);
  if (!ctx) throw new Error("useTransition must be used inside TransitionProvider");
  return ctx;
}

/** Drop-in replacement for next/link that plays the page-turn transition. */
export function TLink({ href, onClick, children, ...rest }: ComponentProps<typeof Link>) {
  const { go } = useTransition();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const url = typeof href === "string" ? href : (href.pathname ?? "/");
    if (
      /^(https?:)?\/\//.test(url) ||
      url.startsWith("mailto:") ||
      url.startsWith("tel:") ||
      url.startsWith("#") ||
      rest.target === "_blank"
    ) {
      return;
    }
    e.preventDefault();
    go(url);
  };

  return (
    <Link href={href} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
