import { ArrowRight, Star } from "lucide-react";
import type { ProductSummary } from "@/data/catalog";
import { couponBadge, couponDetail } from "@/data/coupons";
import { getCatalog } from "@/server/catalog";
import { advertisedCoupons } from "@/server/coupons";
import { formatPKR } from "@/lib/format";
import { sortProducts } from "@/lib/commerce/filters";
import { cn } from "@/lib/cn";
import { ProductMedia } from "@/components/product/ProductMedia";
import { SectionEdge } from "@/components/ui/SectionEdge";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { TLink } from "@/components/shell/Transition";

function Tile({ href, label, className, children }: { href: string; label: string; className?: string; children: React.ReactNode }) {
  return (
    <TLink
      href={href}
      aria-label={label}
      className={cn("group relative isolate flex overflow-hidden rounded-[1.75rem] shadow-paper ring-1 ring-ink/5 transition-all duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-lift sm:rounded-[2rem]", className)}
    >
      {children}
    </TLink>
  );
}

/** A product picture cropped like a sticker in the corner of a tile. */
function Sticker({ product: p, className, sizes }: { product?: ProductSummary; className?: string; sizes: string }) {
  if (!p) return null;
  return (
    <span aria-hidden="true" className={cn("absolute block overflow-hidden rounded-[1.4rem] shadow-lift ring-4 ring-bone/70 transition-transform duration-500 ease-out-expo group-hover:scale-105", className)}>
      <ProductMedia product={p} sizes={sizes} plain />
    </span>
  );
}

/** "Start here": a shop-window grid with a featured toy, the welcome offer and the best ways in. */
export async function HomeBento() {
  const [catalog, offers] = await Promise.all([getCatalog(), advertisedCoupons()]);
  const welcome = offers.WELCOME10;
  const badge = welcome ? couponBadge(welcome) : null;
  // the featured tile and the little pictures come from the real shelf: the best-loved toys that are in stock
  const popular = sortProducts(catalog.products, "popular").filter((p) => p.stock > 0);
  const featured = popular.find((p) => p.isBestseller) ?? popular[0];
  const [stickerA, stickerB, stickerC] = popular.filter((p) => p.id !== featured?.id).slice(0, 3);
  if (!featured) return null;
  const price = featured.salePrice ?? featured.price;
  return (
    <section aria-labelledby="start-title" className="relative section-y-sm">
      <SectionEdge color="var(--color-bone)" />
      <div className="absolute inset-0 -z-10 bg-bone" />
      <div className="page-container">
        <SectionTitle eyebrow="Start here" id="start-title" title="Pick your way in" className="mb-10" />
        {/* ------------------------------------------------------------ the toy grid */}
        <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-6 lg:grid-rows-[repeat(4,minmax(0,8.4rem))] xl:grid-rows-[repeat(4,minmax(0,9.6rem))]">
          {/* the featured toy */}
          <Tile href={`/product/${featured.slug}`} label={`${featured.name}, ${formatPKR(price)}. Bestseller.`} className="col-span-2 aspect-[1/0.9] lg:col-span-4 lg:row-span-3 lg:aspect-auto">
            <span className="absolute inset-0">
              <ProductMedia product={featured} sizes="(min-width: 1024px) 52rem, 92vw" className="!aspect-auto h-full w-full" />
            </span>
            <span className="absolute left-4 top-4 rounded-full bg-bone px-3.5 py-1.5 font-display text-[0.72rem] font-extrabold tracking-wide text-ink shadow-paper">Bestseller</span>
            <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-[1.4rem] bg-bone/95 py-3 pl-5 pr-3 shadow-lift backdrop-blur-sm">
              <span className="min-w-0">
                <span className="block truncate font-display text-[1.02rem] font-extrabold leading-tight">{featured.name}</span>
                <span className="mt-1 flex items-center gap-2 text-sm">
                  <span className="font-display font-extrabold">{formatPKR(price)}</span>
                  {/* a toy nobody has reviewed yet shows no rating, rather than a 0.0 */}
                  {featured.reviewCount > 0 && <span className="flex items-center gap-1 text-ink-soft"><Star className="h-3.5 w-3.5 fill-mustard text-mustard" strokeWidth={0} /> {featured.rating.toFixed(1)}</span>}
                </span>
              </span>
              <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-bone transition-transform duration-300 group-hover:translate-x-1">
                <ArrowRight className="h-5 w-5" />
              </span>
            </span>
          </Tile>

          {/* new arrivals */}
          <Tile href="/shop?sort=newest" label="New arrivals" className="min-h-[11rem] bg-sage/60 lg:col-span-2 lg:row-span-2 lg:min-h-0">
            <span className="relative z-10 flex flex-col p-5">
              <span className="eyebrow text-ink/85">Just in</span>
              <span className="display-sm mt-1.5" style={{ ["--fs" as string]: "clamp(1.2rem, 1.7vw, 1.55rem)" }}>New arrivals</span>
            </span>
            <span aria-hidden="true" className="absolute bottom-4 left-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-ink text-bone transition-transform duration-300 group-hover:translate-x-0.5"><ArrowRight className="h-4 w-4" /></span>
            <Sticker product={stickerA} sizes="(min-width: 1024px) 9rem, 40vw" className="-bottom-6 -right-6 w-[66%] rotate-6 lg:w-[78%]" />
          </Tile>

          {/* the offer */}
          <Tile href="/shop?sale=1" label={welcome && badge ? `Offers: ${badge.big} ${badge.small} with code ${welcome.code}` : "Toys on sale"} className="min-h-[11rem] bg-mustard lg:col-span-2 lg:row-span-2 lg:min-h-0">
            <span className="relative z-10 flex w-full flex-col p-5">
              <span className="eyebrow text-ink">{welcome ? "Welcome offer" : "Offers"}</span>
              <span className="mt-2 flex items-baseline gap-1.5">
                <span className="font-display text-[clamp(2.8rem,4.4vw,3.9rem)] font-extrabold leading-none tracking-tight">{badge ? badge.big : "Sale"}</span>
                {badge && <span className="font-display text-xl font-extrabold">{badge.small}</span>}
              </span>
              <span className="mt-2 text-[0.9rem] leading-snug text-ink/80">{welcome ? couponDetail(welcome) : "Savings on family favourites"}</span>
              <span className="mt-auto flex items-center justify-between gap-2 pt-3">
                {welcome ? (
                  <span className="rounded-full border-2 border-dashed border-ink/50 px-3 py-1 font-display text-[0.8rem] font-extrabold tracking-wider">{welcome.code}</span>
                ) : (
                  <span className="font-display text-[0.9rem] font-extrabold">Shop the sale</span>
                )}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </span>
            </span>
          </Tile>

          {/* two ways in */}
          <Tile href="/category/educational-toys" label={catalog.categoryById("educational-toys")?.name ?? "Educational toys"} className="min-h-[7.2rem] bg-sky/70 lg:col-span-2 lg:min-h-0">
            <span className="relative z-10 flex flex-col justify-center p-4 pr-[34%] sm:p-5 sm:pr-[34%]">
              <span className="display-sm leading-tight" style={{ ["--fs" as string]: "clamp(1rem, 1.35vw, 1.2rem)" }}>Educational toys</span>
              <span className="mt-1.5 inline-flex items-center gap-1 text-[0.82rem] font-bold">Shop <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
            </span>
            <Sticker product={stickerB} sizes="6rem" className="-right-3 top-1/2 w-[34%] -translate-y-1/2 -rotate-6" />
          </Tile>
          <Tile href="/category/stem-toys" label={catalog.categoryById("stem-toys")?.name ?? "STEM toys"} className="min-h-[7.2rem] bg-blush lg:col-span-2 lg:min-h-0">
            <span className="relative z-10 flex flex-col justify-center p-4 pr-[34%] sm:p-5 sm:pr-[34%]">
              <span className="display-sm leading-tight" style={{ ["--fs" as string]: "clamp(1rem, 1.35vw, 1.2rem)" }}>STEM &amp; science</span>
              <span className="mt-1.5 inline-flex items-center gap-1 text-[0.82rem] font-bold">Shop <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
            </span>
            <Sticker product={stickerC} sizes="6rem" className="-right-3 top-1/2 w-[34%] -translate-y-1/2 rotate-6" />
          </Tile>
        </div>
      </div>
    </section>
  );
}
