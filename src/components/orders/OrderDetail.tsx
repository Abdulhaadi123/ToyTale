"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { Ban, Package } from "lucide-react";
import { useSettings } from "@/components/backend/CatalogProvider";
import { publicEmail } from "@/data/settings";
import { formatDate, formatPKR } from "@/lib/format";
import { isCancellable, paymentMethodLabel, type Order } from "@/lib/commerce/orders";
import { orderService } from "@/lib/services";
import { Notice } from "@/components/ui/Form";
import { AddressBlock, BankDetails, OrderItems, OrderMeta, OrderTimeline, OrderTotals, WhatsAppReceiptLink } from "./OrderParts";

/** Everything about one order: progress, items, totals, addresses, payment and (while allowed) cancellation. */
/** `titleAsHeading` makes the order number the page's top-level heading, for pages that have no title of their own. */
export function OrderDetail({ order, allowCancel = true, contact, onChange, titleAsHeading = false }: { order: Order; allowCancel?: boolean; contact?: string; onChange?: (order: Order) => void; titleAsHeading?: boolean }) {
  const settings = useSettings();
  const router = useRouter();
  const live = useBackendLive();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const cancel = async () => {
    setBusy(true);
    setError("");
    try {
      const updated = await orderService.cancel(order.id, undefined, contact);
      onChange?.(updated);
      setConfirming(false);
      if (live) router.refresh(); // the stock is back on the shelf
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not cancel this order.");
    } finally {
      setBusy(false);
    }
  };

  const canCancel = allowCancel && isCancellable(order);

  return (
    <div className="space-y-8">
      <div className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8">
        <OrderMeta order={order} asHeading={titleAsHeading} />
        <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div>
            <h2 className="mb-6 flex items-center gap-2.5 font-display text-lg font-extrabold">
              <Package className="h-5 w-5 text-clay" /> Progress
            </h2>
            <OrderTimeline order={order} />
          </div>
          <div>
            <h2 className="mb-6 font-display text-lg font-extrabold">Items</h2>
            <OrderItems order={order} />
            <OrderTotals order={order} className="mt-6 border-t border-ink/10 pt-6" />
          </div>
        </div>
      </div>

      <div className="grid gap-8 rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
        <AddressBlock title="Shipping to" address={order.shipping} />
        <AddressBlock title="Billing address" address={order.billing} />
        <div>
          <h3 className="eyebrow text-ink-soft">Delivery & payment</h3>
          <p className="mt-3 text-[0.95rem] leading-relaxed">
            <span className="block font-semibold">{order.delivery.label}</span>
            {order.delivery.eta}
            <span className="mt-2 block font-semibold">{paymentMethodLabel(order.paymentMethod)}</span>
            {order.paymentMethod === "cod" ? `Pay ${formatPKR(order.total)} in cash on delivery.` : order.paymentStatus === "paid" ? "Payment received." : "Waiting for your transfer."}
          </p>
          {order.giftNote && <p className="mt-3 rounded-xl bg-mustard/25 px-4 py-3 text-sm">Gift note: “{order.giftNote}”</p>}
          {order.notes && <p className="mt-3 text-sm text-ink-soft">Your note: {order.notes}</p>}
        </div>
      </div>

      {order.paymentMethod === "bank-transfer" && order.paymentStatus === "awaiting-transfer" && order.status !== "cancelled" && (
        <div className="space-y-4">
          <BankDetails reference={order.number} amount={order.total} />
          <WhatsAppReceiptLink orderNumber={order.number} />
        </div>
      )}

      {order.status === "cancelled" ? (
        <Notice tone="info">This order was cancelled. {order.paymentStatus === "refunded" ? "The payment has been marked as refunded." : order.paymentStatus === "paid" ? "We have your payment and will refund it. Please contact us if you have any questions." : "Nothing is due."}</Notice>
      ) : canCancel ? (
        <div className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8">
          <h2 className="font-display text-lg font-extrabold">Changed your mind?</h2>
          <p className="mt-2 max-w-[56ch] text-[0.95rem] text-ink-soft">You can cancel until the order is packed. Items go back on the shelf straight away.</p>
          {confirming ? (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <p className="font-display font-bold">Cancel order {order.number}?</p>
              <button type="button" onClick={cancel} disabled={busy} className="inline-flex h-12 items-center gap-2 rounded-full bg-clay-deep px-6 font-display font-bold text-bone disabled:opacity-60">
                {busy ? "Cancelling…" : "Yes, cancel it"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="inline-flex h-12 items-center rounded-full px-6 font-display font-bold ring-2 ring-ink/20 hover:ring-ink">
                Keep my order
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="mt-5 inline-flex h-12 items-center gap-2 rounded-full px-6 font-display font-bold ring-2 ring-clay-deep/50 text-clay-deep transition-colors hover:bg-clay-deep hover:text-bone">
              <Ban className="h-4 w-4" /> Cancel this order
            </button>
          )}
          {error && <p className="mt-3 text-sm font-semibold text-clay-deep" role="alert">{error}</p>}
        </div>
      ) : allowCancel && order.status !== "delivered" ? (
        <Notice tone="info">This order has been packed, so it can no longer be cancelled online. Please <a href={publicEmail(settings, live) ? `mailto:${publicEmail(settings, live)}` : "/contact"} className="font-bold underline underline-offset-4">contact us</a> if you need help.</Notice>
      ) : order.status === "delivered" ? (
        <Notice tone="success">Delivered on {formatDate(order.timeline.at(-1)?.at ?? order.createdAt)}. Unused toys in their box can be returned within {settings.returnWindowDays} days.</Notice>
      ) : null}
    </div>
  );
}
