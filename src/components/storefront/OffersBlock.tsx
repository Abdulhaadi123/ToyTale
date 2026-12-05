import { ArrowRight, Gift, Percent, Truck } from "lucide-react";
import { CATEGORY_BY_ID } from "@/data/catalog";
import { couponBadge, couponDetail } from "@/data/coupons";
import { getCatalog } from "@/server/catalog";
import { advertisedCoupons } from "@/server/coupons";
import { getSettings } from "@/server/settings";
import { formatPKR } from "@/lib/format";
import { sortProducts } from "@/lib/commerce/filters";
import { ProductRail } from "@/components/product/ProductRail";
import { TLink } from "@/components/shell/Transition";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CopyCode } from "./CopyCode";

/** Special offers: three promotions you can act on, then everything that is on sale. */
export async function OffersBlock() {
  const [catalog, settings, offers] = await Promise.all([getCatalog(), getSettings(), advertisedCoupons()]);
  const welcome = offers.WELCOME10;
  const stem = offers.STEM15;
  const stemFor = stem?.categories?.map((id) => CATEGORY_BY_ID[id]?.name).filter(Boolean).join(" & ");
  const onSale = sortProducts(catalog.products.filter((p) => p.salePrice && p.stock > 0), "discount").slice(0, 10);
  return (
    <section className="bg-paper section-y-sm" aria-labelledby="offers-title">
      <div className="page-container">
        <SectionTitle
          eyebrow="Special offers"
          id="offers-title" title="Good toys, better prices"
         
          actions={
            <TLink href="/shop?sale=1" className="group inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
              See everything on sale <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </TLink>
          }
        />
        <ul className="mt-12 grid gap-5 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
          {welcome && (
            <li className="flex flex-col rounded-[2rem] bg-mustard p-7 sm:p-8">
              <Percent className="h-8 w-8" />
              <h3 className="display-sm mt-5">{couponBadge(welcome).big} {couponBadge(welcome).small} your order</h3>
              <p className="mt-2 flex-1 text-[0.95rem] text-ink/80">{couponDetail(welcome)}</p>
              <CopyCode code={welcome.code} className="mt-6 self-start" />
            </li>
          )}
          <li className="flex flex-col rounded-[2rem] bg-sage/45 p-7 sm:p-8">
            <Truck className="h-8 w-8" />
            <h3 className="display-sm mt-5">{settings.freeShippingThreshold > 0 ? `Free delivery over ${formatPKR(settings.freeShippingThreshold)}` : "Delivery across Pakistan"}</h3>
            <p className="mt-2 flex-1 text-[0.95rem] text-ink/80">Standard delivery across Pakistan, automatically applied in your cart.</p>
            <TLink href="/shop" className="mt-6 inline-flex h-12 items-center gap-2 self-start rounded-full bg-ink px-6 font-display font-bold text-bone transition-transform hover:scale-105">
              Start shopping <ArrowRight className="h-4 w-4" />
            </TLink>
          </li>
          {stem && (
            <li className="flex flex-col rounded-[2rem] bg-sky/55 p-7 sm:p-8">
              <Gift className="h-8 w-8" />
              <h3 className="display-sm mt-5">{couponBadge(stem).big} {couponBadge(stem).small}{stemFor ? ` ${stemFor}` : ""}</h3>
              <p className="mt-2 flex-1 text-[0.95rem] text-ink/80">{stemFor ? `For ${stemFor.toLowerCase()}. ` : ""}{couponDetail(stem)}</p>
              <CopyCode code={stem.code} className="mt-6 self-start" />
            </li>
          )}
        </ul>
        {onSale.length > 0 && (
          <div className="mt-[var(--section-y-sm)]">
            <h3 className="display-sm">On sale now</h3>
            <ProductRail products={onSale} label="Products on sale" className="mt-8" />
          </div>
        )}
      </div>
    </section>
  );
}
