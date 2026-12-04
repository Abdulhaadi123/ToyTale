import { ArrowRight, Banknote, RotateCcw, Truck } from "lucide-react";
import { PRODUCT_BY_ID } from "@/data/catalog";
import { STORE } from "@/data/store";
import { formatPKR } from "@/lib/format";
import { ProductMedia } from "@/components/product/ProductMedia";
import { TLink } from "@/components/shell/Transition";
import { cn } from "@/lib/cn";

const HERO_IDS = ["rainbow-stacker", "gear-builder-lab", "solar-puzzle"] as const;

/** The first thing a visitor sees: what we sell, a way in, and three real products to look at. */
export function HomeHero() {
  const [main, a, b] = HERO_IDS.map((id) => PRODUCT_BY_ID[id]).filter(Boolean);
  const card = (p: typeof main, className: string, sizes: string, eager = false) => (
    <TLink href={`/product/${p.slug}`} className={cn("group relative block overflow-hidden rounded-[2rem] shadow-lift ring-1 ring-ink/5", className)} aria-label={`${p.name}, ${formatPKR(p.salePrice ?? p.price)}`}>
      <ProductMedia product={p} sizes={sizes} eager={eager} hoverZoom />
      <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-full bg-bone/95 py-2 pl-4 pr-2 shadow-paper backdrop-blur-sm">
        <span className="min-w-0">
          <span className="block truncate font-display text-[0.82rem] font-bold leading-tight sm:text-sm">{p.name}</span>
          <span className="block font-display text-[0.82rem] font-extrabold sm:text-sm">{formatPKR(p.salePrice ?? p.price)}</span>
        </span>
        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-bone transition-transform group-hover:translate-x-0.5">
          <ArrowRight className="h-4 w-4" />
        </span>
      </span>
    </TLink>
  );

  return (
    <section className="relative overflow-hidden bg-paper-deep" aria-labelledby="home-title">
      <div className="page-container grid items-center gap-12 pb-14 pt-10 sm:pb-20 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:pb-24 lg:pt-16">
        <div className="min-w-0">
          <p className="eyebrow inline-flex items-center gap-2.5 rounded-full bg-bone px-4 py-2 text-ink shadow-paper">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-clay" />
            Educational · STEM · Montessori · Wooden
          </p>
          <h1 id="home-title" className="display-xl mt-7 max-w-[14ch]" style={{ ["--fs" as string]: "clamp(2.5rem, 5.4vw, 4.6rem)" }}>
            Toys that make children curious.
          </h1>
          <p className="lead mt-6 max-w-[46ch] text-ink/75">
            Thoughtfully chosen toys for ages 0 to 14, from a baby&rsquo;s first rattle to a young inventor&rsquo;s first robot. Delivered across Pakistan.
          </p>
          <div className="mt-9 flex flex-wrap gap-3.5">
            <TLink href="/shop" className="inline-flex h-14 items-center gap-2.5 rounded-full bg-clay px-8 font-display text-base font-bold text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] transition-all duration-200 hover:translate-y-[3px] hover:shadow-[0_3px_0_0_var(--color-clay-deep)] active:translate-y-[6px] active:shadow-none">
              Shop all toys <ArrowRight className="h-5 w-5" />
            </TLink>
            <TLink href="#shop-by-age" className="inline-flex h-14 items-center rounded-full px-8 font-display text-base font-bold ring-2 ring-ink/25 transition-colors hover:bg-ink hover:text-bone hover:ring-ink">
              Shop by age
            </TLink>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[0.93rem] font-semibold text-ink/80">
            <li className="flex items-center gap-2.5"><Banknote className="h-5 w-5 text-sage-deep" /> Cash on delivery</li>
            <li className="flex items-center gap-2.5"><Truck className="h-5 w-5 text-sage-deep" /> Free delivery over {formatPKR(STORE.freeShippingThreshold)}</li>
            <li className="flex items-center gap-2.5"><RotateCcw className="h-5 w-5 text-sage-deep" /> {STORE.returnWindowDays}-day returns</li>
          </ul>
        </div>

        <div className="relative mx-auto grid w-full max-w-[40rem] grid-cols-[1.45fr_1fr] items-center gap-4 sm:gap-5">
          {card(main, "", "(min-width: 1024px) 24rem, 56vw", true)}
          <div className="grid gap-4 sm:gap-5">
            {card(a, "", "(min-width: 1024px) 16rem, 36vw")}
            {card(b, "", "(min-width: 1024px) 16rem, 36vw")}
          </div>
        </div>
      </div>
    </section>
  );
}
