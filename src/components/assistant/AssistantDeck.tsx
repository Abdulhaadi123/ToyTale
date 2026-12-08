"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { AddButton } from "@/components/cart/AddButton";
import { PriceBlock } from "@/components/product/PriceBlock";
import { ProductMedia } from "@/components/product/ProductMedia";
import { useQuickLook } from "@/components/product/QuickLook";
import { TLink } from "@/components/shell/Transition";
import { RatingStars } from "@/components/ui/RatingStars";
import { useCartStore } from "@/store/useCartStore";

/** How far a finger or the mouse has to travel sideways before it counts as "next toy". */
const SWIPE_PX = 44;

/** The distance between two cards in the row, in card widths (the stylesheet lays the row out with it: `--gap`). */
const CARD_GAP = 0.62;

/**
 * One toy in the carousel. `offset` is how far it is from the toy in front (0 = in front, 1 = next one on the right):
 * the stylesheet turns that into its place, size and tilt (`.tally-slide` in globals.css). Only the toy in front can
 * be used; the others are pictures to point at, so they are `inert` and a click on them brings them to the front.
 */
function Slide({
  product,
  offset,
  index,
  count,
  pick,
  list,
  instant,
  onSelect,
  onNavigate,
}: {
  product: ProductSummary;
  offset: number;
  index: number;
  count: number;
  pick: boolean;
  list: string[];
  instant: boolean;
  onSelect: (index: number) => void;
  onNavigate: () => void;
}) {
  const imageRef = useRef<HTMLDivElement>(null);
  const { open } = useQuickLook();
  const inCart = useCartStore((s) => s.lines.reduce((n, l) => (l.productId === product.id ? n + l.quantity : n), 0));
  const active = offset === 0;
  const onSale = !!product.salePrice;

  return (
    <div
      className="tally-slide"
      data-active={active}
      data-far={Math.abs(offset) > 1}
      data-enter={!instant}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}`}
      aria-hidden={!active || undefined}
      style={{ ["--d"]: offset, ["--ad"]: Math.abs(offset), ["--i"]: index } as CSSProperties}
    >
      <article className="tally-slide-card" inert={!active}>
        <div ref={imageRef} className="tally-slide-pic" style={{ backgroundColor: product.tint }}>
          {/* the picture is a big target for the mouse; keyboard and screen readers use the "Look closer" button */}
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => open(product.id, list)} className="tally-slide-art group/media cursor-pointer">
            <ProductMedia product={product} sizes="260px" hoverZoom />
          </button>
          {pick && <span className="tally-slide-sticker">Tally&rsquo;s pick</span>}
          {onSale && <span className="tally-slide-sale">Sale</span>}
          <button type="button" onClick={() => open(product.id, list)} aria-label={`Look closer at ${product.name}`} className="tally-slide-look">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Look closer</span>
          </button>
          {inCart > 0 && <span className="tally-slide-incart">In your cart · {inCart}</span>}
        </div>
        <div className="tally-slide-info">
          <h3 className="tally-slide-name">
            <TLink href={`/product/${product.slug}`} onClick={onNavigate} className="underline-offset-4 hover:underline">
              {product.name}
            </TLink>
          </h3>
          <div className="tally-slide-meta">
            <RatingStars value={product.rating} count={product.reviewCount} size={12} className="text-[0.78rem]" />
            <span>Ages {product.ageLabel}</span>
          </div>
          <div className="tally-slide-buy">
            <PriceBlock product={product} size="md" />
            <AddButton product={product} variant="pill" tone="accent" label="Add" className="shrink-0 whitespace-nowrap" from={() => imageRef.current} />
          </div>
        </div>
      </article>
      {!active && <button type="button" tabIndex={-1} aria-hidden="true" className="tally-slide-hit" onClick={() => onSelect(index)} />}
    </div>
  );
}

/** Grey stand-ins while she looks for toys, so the carousel is already there when the answer arrives. */
function Ghosts() {
  return (
    <div aria-hidden="true">
      {[-1, 0, 1].map((offset) => (
        <div key={offset} className="tally-slide tally-ghost" data-active={offset === 0} style={{ ["--d"]: offset, ["--ad"]: Math.abs(offset), ["--i"]: offset + 1 } as CSSProperties}>
          <div className="tally-slide-card">
            <div className="tally-slide-pic" />
            <div className="tally-slide-info">
              <i style={{ width: "78%" }} />
              <i style={{ width: "46%" }} />
              <i style={{ width: "62%", height: "1.8rem" }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * The toys Tally found, as a row of cards with the one she is talking about in front and its neighbours peeking in
 * from the sides. It follows her: when she starts on the next toy the row slides along. The shopper can take over at
 * any time (swipe or drag, the arrows, the dots or the arrow keys), which also stops her talking.
 */
export function AssistantDeck({
  items,
  pickId,
  step,
  loading,
  instant,
  onStep,
  onNavigate,
}: {
  /** the toys, in the order she goes through them */
  items: ProductSummary[];
  pickId?: string;
  /** the toy in front */
  step: number;
  /** she is still looking: show stand-ins */
  loading: boolean;
  /** no entrance animation (an answer that was already shown) */
  instant: boolean;
  onStep: (index: number) => void;
  onNavigate: () => void;
}) {
  const deck = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; id: number; moved: boolean; unit: number } | null>(null);
  const justDragged = useRef(false);
  const lean = useRef(0);
  const reduced = useReducedMotion();
  const ids = items.map((p) => p.id);
  const last = items.length - 1;
  const go = (to: number) => {
    const clamped = Math.max(0, Math.min(last, to));
    if (clamped !== step) onStep(clamped);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowRight") go(step + 1);
    else if (e.key === "ArrowLeft") go(step - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(last);
    else return;
    e.preventDefault();
  };

  // With a mouse over the deck the front card leans towards it, its picture shifting against the card and a patch of
  // light following (--tx and --ty are where the mouse is on the card, -1 to 1; the styles are in globals.css).
  // Touch has no hover, so there the card just sways a little on its own.
  const leanTo = (e: PointerEvent<HTMLDivElement>) => {
    const el = deck.current;
    if (!el || reduced || e.pointerType !== "mouse") return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(lean.current);
    lean.current = requestAnimationFrame(() => {
      const front = el.querySelector<HTMLElement>('.tally-slide[data-active="true"] .tally-slide-card');
      if (!front) return;
      const box = el.getBoundingClientRect();
      const aim = (n: number) => Math.max(-1, Math.min(1, n)).toFixed(3);
      el.style.setProperty("--tx", aim((clientX - box.left - box.width / 2) / (front.offsetWidth / 2)));
      el.style.setProperty("--ty", aim((clientY - box.top - box.height / 2) / (front.offsetHeight / 2)));
      el.dataset.tilt = "";
    });
  };
  const levelOut = () => {
    cancelAnimationFrame(lean.current);
    const el = deck.current;
    if (!el) return;
    delete el.dataset.tilt;
    el.style.removeProperty("--tx");
    el.style.removeProperty("--ty");
  };
  useEffect(() => () => cancelAnimationFrame(lean.current), []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const card = deck.current?.querySelector<HTMLElement>(".tally-slide");
    drag.current = { x: e.clientX, id: e.pointerId, moved: false, unit: (card?.offsetWidth ?? 264) * CARD_GAP };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = deck.current;
    if (!d) {
      leanTo(e);
      return;
    }
    if (!el || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 8) {
      d.moved = true;
      el.setPointerCapture(e.pointerId);
      el.dataset.dragging = "";
      levelOut();
    }
    // the row follows the finger, but not further than one toy, and with some give at the ends
    if (d.moved) {
      const atEdge = (dx > 0 && step === 0) || (dx < 0 && step === last);
      const shift = atEdge ? dx * 0.25 : dx;
      el.style.setProperty("--drag", `${shift}px`);
      // the same distance in cards: each card turns and sinks as it travels, so the row rolls like a drum under the finger
      el.style.setProperty("--dn", (shift / d.unit).toFixed(3));
    }
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = deck.current;
    drag.current = null;
    if (!d || !el || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (d.moved) {
      justDragged.current = true;
      window.setTimeout(() => (justDragged.current = false), 0);
      delete el.dataset.dragging;
      el.style.removeProperty("--drag");
      el.style.removeProperty("--dn");
      if (e.type === "pointerup" && Math.abs(dx) > SWIPE_PX) go(step + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <div className="tally-deck-wrap">
      <div
        ref={deck}
        className="tally-deck"
        role="group"
        aria-roledescription="carousel"
        aria-label="Toys Tally found"
        tabIndex={loading ? -1 : 0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={levelOut}
        style={{ ["--gap"]: CARD_GAP } as CSSProperties}
        // a drag that ends on a button must not press it
        onClickCapture={(e) => {
          if (justDragged.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {loading ? (
          <Ghosts />
        ) : (
          items.map((p, i) => (
            <Slide
              key={p.id}
              product={p}
              offset={i - step}
              index={i}
              count={items.length}
              pick={p.id === pickId}
              list={ids}
              instant={instant}
              onSelect={go}
              onNavigate={onNavigate}
            />
          ))
        )}
      </div>

      {/* its place is kept even when there is nothing to page through, so the toys do not jump when the answer arrives */}
      <div className="tally-pager">
        {!loading && items.length > 1 && (
          <>
            <button type="button" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Previous toy" className="tally-pager-arrow">
              <ChevronLeft className="h-4 w-4" strokeWidth={2.6} />
            </button>
            <div className="tally-pager-dots">
              {items.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Show toy ${i + 1} of ${items.length}: ${p.name}`}
                  aria-current={i === step ? "true" : undefined}
                  className={cn("tally-pager-dot", i === step && "is-on")}
                />
              ))}
            </div>
            <button type="button" onClick={() => go(step + 1)} disabled={step === last} aria-label="Next toy" className="tally-pager-arrow">
              <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
