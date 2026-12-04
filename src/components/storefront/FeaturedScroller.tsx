"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { useLiveProducts } from "@/lib/commerce/live";
import { useMediaQuery, useReducedMotion } from "@/hooks/useMediaQuery";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductRail } from "@/components/product/ProductRail";
import { TLink } from "@/components/shell/Transition";
import { SectionEdge } from "@/components/ui/SectionEdge";
import { SectionTitle } from "@/components/ui/SectionTitle";

/**
 * "This week's favourites". On wide screens the section pins to the screen and your scrolling slides the toys
 * sideways, one card after another; on phones (or with reduced motion) it is a plain swipeable row. Every card
 * keeps its drag-to-cart, Quick Look and wishlist.
 */
export function FeaturedScroller({ products, eyebrow, title, href, hrefLabel }: { products: ProductSummary[]; eyebrow: string; title: string; href: string; hrefLabel: string }) {
  const wide = useMediaQuery("(min-width: 1024px) and (min-height: 620px)", false);
  const reduce = useReducedMotion();
  const live = useLiveProducts(products.map((p) => p.id));

  if (!wide || reduce) {
    return (
      <section className="relative bg-sky/35 section-y-sm" aria-label={title}>
        <SectionEdge color="rgb(169 202 222 / 0.35)" />
        <div className="page-container">
          <SectionTitle eyebrow={eyebrow} title={title} actions={<TLink href={href} className="font-display font-bold underline underline-offset-4">{hrefLabel}</TLink>} />
          <ProductRail products={live} label={title} className="mt-12" />
        </div>
      </section>
    );
  }
  return <Pinned products={live} eyebrow={eyebrow} title={title} href={href} hrefLabel={hrefLabel} />;
}

function Pinned({ products, eyebrow, title, href, hrefLabel }: { products: ProductSummary[]; eyebrow: string; title: string; href: string; hrefLabel: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    let raf = 0;
    let max = 0;
    const measure = () => {
      max = Math.max(0, track.scrollWidth - window.innerWidth);
      setShift(max);
    };
    const update = () => {
      const r = section.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      track.style.transform = `translate3d(${-p * max}px, 0, 0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    const onResize = () => {
      measure();
      onScroll();
    };
    window.addEventListener("resize", onResize);
    const t = window.setTimeout(onResize, 600); // images and fonts settle
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [products.length]);

  return (
    <section ref={sectionRef} aria-label={title} className="relative" style={{ height: `calc(100svh + ${shift}px)`, backgroundColor: "rgb(169 202 222 / 0.35)" }}>
      <SectionEdge color="rgb(169 202 222 / 0.35)" />
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden pt-[calc(var(--safe-top)-1.5rem)]">
        <div className="page-container">
          <SectionTitle
            eyebrow={eyebrow}
            title={title}
            actions={
              <TLink href={href} className="group inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline" data-cursor="Shop">
                {hrefLabel} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </TLink>
            }
          />
          <div className="mt-6 h-1 w-full max-w-md overflow-hidden rounded-full bg-ink/12" aria-hidden="true">
            <span ref={barRef} className="block h-full origin-left rounded-full bg-clay" style={{ transform: "scaleX(0)" }} />
          </div>
        </div>
        <ul ref={trackRef} aria-label={title} className="mt-8 flex w-max gap-8 will-change-transform xl:gap-10" style={{ paddingLeft: "max(var(--gutter), calc((100vw - var(--content-max)) / 2))", paddingRight: "max(var(--gutter), calc((100vw - var(--content-max)) / 2))" }}>
          {products.map((p, i) => (
            <li key={p.id} className="w-[19rem] shrink-0 xl:w-[21rem]" style={{ marginTop: i % 2 ? "2.5rem" : 0 }}>
              <ProductCard product={p} list={products.map((x) => x.id)} sizes="21rem" />
            </li>
          ))}
          <li className="flex w-[17rem] shrink-0 items-center">
            <TLink href={href} data-cursor="Shop" className="group grid aspect-square w-full place-items-center rounded-[2rem] bg-ink p-8 text-center text-bone shadow-lift transition-transform duration-500 hover:-translate-y-1">
              <span>
                <span className="display-md block">All the toys</span>
                <span className="mx-auto mt-5 grid h-14 w-14 place-items-center rounded-full bg-mustard text-ink transition-transform group-hover:translate-x-1">
                  <ArrowRight className="h-6 w-6" />
                </span>
              </span>
            </TLink>
          </li>
        </ul>
      </div>
    </section>
  );
}
