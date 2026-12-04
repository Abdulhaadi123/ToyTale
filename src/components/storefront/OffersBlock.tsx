import { ArrowRight, Gift, Percent, Truck } from "lucide-react";
import { getCatalog } from "@/server/catalog";
import { getSettings } from "@/server/settings";
import { formatPKR } from "@/lib/format";
import { sortProducts } from "@/lib/commerce/filters";
import { ProductRail } from "@/components/product/ProductRail";
import { TLink } from "@/components/shell/Transition";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CopyCode } from "./CopyCode";

/** Special offers: three promotions you can act on, then everything that is on sale. */
export async function OffersBlock() {
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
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
        <ul className="mt-12 grid gap-5 lg:grid-cols-3">
          <li className="flex flex-col rounded-[2rem] bg-mustard p-7 sm:p-8">
            <Percent className="h-8 w-8" />
            <h3 className="display-sm mt-5">10% off your first order</h3>
            <p className="mt-2 flex-1 text-[0.95rem] text-ink/80">Orders over {formatPKR(3000)}, up to {formatPKR(2000)} off.</p>
            <CopyCode code="WELCOME10" className="mt-6 self-start" />
          </li>
          <li className="flex flex-col rounded-[2rem] bg-sage/45 p-7 sm:p-8">
            <Truck className="h-8 w-8" />
            <h3 className="display-sm mt-5">{settings.freeShippingThreshold > 0 ? `Free delivery over ${formatPKR(settings.freeShippingThreshold)}` : "Delivery across Pakistan"}</h3>
            <p className="mt-2 flex-1 text-[0.95rem] text-ink/80">Standard delivery across Pakistan, automatically applied in your cart.</p>
            <TLink href="/shop" className="mt-6 inline-flex h-12 items-center gap-2 self-start rounded-full bg-ink px-6 font-display font-bold text-bone transition-transform hover:scale-105">
              Start shopping <ArrowRight className="h-4 w-4" />
            </TLink>
          </li>
          <li className="flex flex-col rounded-[2rem] bg-sky/55 p-7 sm:p-8">
            <Gift className="h-8 w-8" />
            <h3 className="display-sm mt-5">15% off STEM &amp; science</h3>
            <p className="mt-2 flex-1 text-[0.95rem] text-ink/80">For STEM toys and science kits. Great for curious 6 to 12 year olds.</p>
            <CopyCode code="STEM15" className="mt-6 self-start" />
          </li>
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
