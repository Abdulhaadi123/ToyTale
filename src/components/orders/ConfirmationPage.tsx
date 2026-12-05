"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useSettings } from "@/components/backend/CatalogProvider";
import { standardDelivery } from "@/data/settings";
import { ArrowRight, CheckCircle2, PackageSearch } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { paymentMethodLabel } from "@/lib/commerce/orders";
import { useHydrated } from "@/hooks/useHydrated";
import { useOrdersStore } from "@/store/useOrdersStore";
import { TLink } from "@/components/shell/Transition";
import { Notice } from "@/components/ui/Form";
import { EmptyState, ghostButton, linkButton } from "@/components/ui/EmptyState";
import { AddressBlock, BankDetails, OrderItems, OrderTotals, WhatsAppReceiptLink } from "./OrderParts";

export function ConfirmationPage() {
  const live = useBackendLive();
  const settings = useSettings();
  const nextSteps = [
    ["We confirm your order", "You will get a call or message on the mobile number you gave."],
    ["We pack it with care", "Every toy is checked and wrapped before it leaves."],
    ["The courier brings it", `${standardDelivery(settings).label} takes ${standardDelivery(settings).eta}.`],
  ];
  const hydrated = useHydrated();
  const router = useRouter();
  // the order took stock off the shelf: fetch the shop's numbers again so every page shows the new stock
  useEffect(() => {
    if (live) router.refresh();
  }, [live, router]);
  const id = useSearchParams().get("order");
  const order = useOrdersStore((s) => s.orders.find((o) => o.id === id));

  if (!hydrated) return <div className="h-96 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />;
  if (!order) {
    return (
      <EmptyState headingAs="h1" icon={<PackageSearch />} title="We can't find that order" text={live ? "This page only works in the browser that placed the order. You can look any order up with its number and the email or mobile number you used." : "Orders in this demo are kept in the browser that placed them. If you placed one here, you can look it up with its number."}>
        <TLink href="/track-order" className={linkButton}>
          Track an order
        </TLink>
        <TLink href="/shop" className={ghostButton}>
          Keep shopping
        </TLink>
      </EmptyState>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="rounded-[2.4rem] bg-sage/35 p-8 text-center sm:p-12" role="status">
        <CheckCircle2 className="mx-auto h-14 w-14 text-sage-deep" strokeWidth={1.8} />
        <h1 className="display-lg mt-6" style={{ ["--fs" as string]: "clamp(2rem, 4vw, 3.2rem)" }}>
          Thank you, {order.customer.name.split(" ")[0]}!
        </h1>
        <p className="lead-sm mx-auto mt-4 max-w-[48ch] text-ink/80">
          Your order <strong className="font-display font-extrabold">{order.number}</strong> is placed. We have saved it under {order.customer.email}.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <TLink href={`/track-order?order=${encodeURIComponent(order.number)}`} className={linkButton}>
            Track this order <ArrowRight className="h-4 w-4" />
          </TLink>
          <TLink href="/shop" className={ghostButton}>
            Keep shopping
          </TLink>
        </div>
      </div>

      {live ? (
        <Notice tone="success" className="mt-6">
          Keep your order number <strong>{order.number}</strong>. With it and your {order.customer.email} or mobile number you can follow this order any time on the Track order page.
        </Notice>
      ) : (
        <Notice tone="warning" className="mt-6">
          <strong>This is a demo store.</strong> Your order lives in this browser only: nobody received it and no payment was taken. It will show up in the admin demo and in your account.
        </Notice>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <section className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8" aria-labelledby="pay-title">
            <h2 id="pay-title" className="font-display text-xl font-extrabold">
              {order.paymentMethod === "cod" ? "Pay when it arrives" : "Complete your bank transfer"}
            </h2>
            {order.paymentMethod === "cod" ? (
              <p className="mt-3 leading-relaxed text-ink/80">
                Please keep <strong>{formatPKR(order.total)}</strong> in cash ready for the courier. You can check the parcel before you pay.
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                <p className="leading-relaxed text-ink/80">
                  Transfer <strong>{formatPKR(order.total)}</strong> and use <strong>{order.number}</strong> as the reference. We confirm and pack the order once the payment is received.
                </p>
                <BankDetails reference={order.number} amount={order.total} />
                <WhatsAppReceiptLink orderNumber={order.number} />
              </div>
            )}
          </section>

          <section className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8" aria-labelledby="what-next">
            <h2 id="what-next" className="font-display text-xl font-extrabold">
              What happens next
            </h2>
            <ol className="mt-6 space-y-5">
              {nextSteps.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-extrabold text-bone">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-display font-bold">{t}</p>
                    <p className="text-[0.95rem] text-ink-soft">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8" aria-label="Order summary">
            <h2 className="font-display text-xl font-extrabold">Order summary</h2>
            <OrderItems order={order} className="mt-5" />
            <OrderTotals order={order} className="mt-6 border-t border-ink/10 pt-6" />
            <p className="mt-4 text-sm text-ink-soft">
              {paymentMethodLabel(order.paymentMethod)} · {order.delivery.label} ({order.delivery.eta})
            </p>
          </section>
          <section className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8">
            <AddressBlock title="Shipping to" address={order.shipping} />
          </section>
        </aside>
      </div>
    </div>
  );
}
