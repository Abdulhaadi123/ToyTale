"use client";

import { useMemo } from "react";
import { Ban, Check, CircleDot, Landmark, MessageCircle } from "lucide-react";
import { STORE, whatsappLink } from "@/data/store";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatPKR } from "@/lib/format";
import {
  ORDER_STATUSES,
  paymentLabel,
  paymentMethodLabel,
  statusLabel,
  type Address,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/commerce/orders";
import { useLiveProducts } from "@/lib/commerce/live";
import { ProductThumb } from "@/components/product/ProductThumb";
import { TLink } from "@/components/shell/Transition";

const STATUS_TONE: Record<OrderStatus, string> = {
  pending: "bg-mustard/35 text-ink",
  confirmed: "bg-sky/40 text-ink",
  packed: "bg-sky/40 text-ink",
  shipped: "bg-sky-deep/20 text-ink",
  "out-for-delivery": "bg-sky-deep/25 text-ink",
  delivered: "bg-sage/45 text-ink",
  cancelled: "bg-clay/18 text-clay-deep",
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wider", STATUS_TONE[status], className)}>{statusLabel(status)}</span>;
}

const PAY_TONE: Record<PaymentStatus, string> = {
  unpaid: "bg-ink/8 text-ink",
  "awaiting-transfer": "bg-mustard/35 text-ink",
  paid: "bg-sage/45 text-ink",
  refunded: "bg-sky-deep/20 text-ink",
};
export function PaymentBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wider", PAY_TONE[status], className)}>{paymentLabel(status)}</span>;
}

/** Where the order is: each step with the time it happened, and what is still to come. */
export function OrderTimeline({ order }: { order: Pick<Order, "status" | "timeline"> }) {
  const cancelled = order.status === "cancelled";
  const reached = new Map(order.timeline.map((e) => [e.status, e]));
  const currentIndex = ORDER_STATUSES.findIndex((s) => s.id === order.status);
  return (
    <ol className="relative space-y-0" aria-label="Order progress">
      {ORDER_STATUSES.map((s, i) => {
        const event = reached.get(s.id);
        const done = !!event;
        const current = !cancelled && i === currentIndex;
        return (
          <li key={s.id} className="relative flex gap-4 pb-7 last:pb-0">
            {i < ORDER_STATUSES.length - 1 && <span aria-hidden="true" className={cn("absolute left-[0.9rem] top-8 h-[calc(100%-2rem)] w-0.5", done && (reached.has(ORDER_STATUSES[i + 1].id) || cancelled) ? "bg-sage-deep" : "bg-ink/12")} />}
            <span className={cn("relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ring-4 ring-paper", done ? "bg-sage-deep text-bone" : "bg-ink/10 text-ink/40", current && "bg-clay ring-clay/25")}>
              {done && !current ? <Check className="h-4 w-4" strokeWidth={3} /> : <CircleDot className="h-4 w-4" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn("font-display font-bold leading-tight", !done && "text-ink/45")}>{s.label}</p>
              <p className={cn("mt-0.5 text-sm", done ? "text-ink-soft" : "text-ink/40")}>{done ? formatDateTime(event.at) : s.description}</p>
              {current && <p className="mt-1.5 text-sm text-ink/80">{s.description}</p>}
            </div>
          </li>
        );
      })}
      {cancelled && (
        <li className="relative flex gap-4 pt-7">
          <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-clay-deep text-bone ring-4 ring-paper">
            <Ban className="h-4 w-4" />
          </span>
          <div className="min-w-0 pt-0.5">
            <p className="font-display font-bold leading-tight text-clay-deep">Cancelled</p>
            <p className="mt-0.5 text-sm text-ink-soft">{formatDateTime(reached.get("cancelled")?.at ?? order.timeline.at(-1)?.at ?? "")}</p>
            {reached.get("cancelled")?.note && <p className="mt-1.5 text-sm text-ink/80">{reached.get("cancelled")?.note}</p>}
          </div>
        </li>
      )}
    </ol>
  );
}

export function OrderItems({ order, className }: { order: Pick<Order, "items">; className?: string }) {
  const ids = useMemo(() => order.items.map((i) => i.productId), [order.items]);
  const products = useLiveProducts(ids);
  return (
    <ul className={cn("divide-y divide-ink/10", className)}>
      {order.items.map((item, i) => {
        const p = products.find((x) => x.id === item.productId);
        return (
          <li key={`${item.productId}-${i}`} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
            <span className="block w-16 shrink-0 overflow-hidden rounded-2xl bg-ink/5">{p ? <ProductThumb product={p} sizes="64px" /> : <span className="block aspect-square" />}</span>
            <div className="min-w-0 flex-1">
              {p ? (
                <TLink href={`/product/${p.slug}`} className="font-display text-[0.95rem] font-bold leading-snug hover:underline">
                  {item.name}
                </TLink>
              ) : (
                <p className="font-display text-[0.95rem] font-bold leading-snug">{item.name}</p>
              )}
              {item.variantLabel && <p className="text-sm text-ink-soft">{item.variantLabel}</p>}
              <p className="text-sm text-ink-soft">
                {item.quantity} × {formatPKR(item.unitPrice)}
              </p>
            </div>
            <p className="font-display font-extrabold">{formatPKR(item.unitPrice * item.quantity)}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function OrderTotals({ order, className }: { order: Pick<Order, "subtotal" | "discount" | "couponCode" | "shippingFee" | "total" | "delivery">; className?: string }) {
  return (
    <dl className={cn("space-y-2.5 text-[0.95rem]", className)}>
      <div className="flex justify-between text-ink-soft">
        <dt>Subtotal</dt>
        <dd className="text-ink">{formatPKR(order.subtotal)}</dd>
      </div>
      {order.discount > 0 && (
        <div className="flex justify-between font-semibold text-sage-deep">
          <dt>Coupon {order.couponCode}</dt>
          <dd>−{formatPKR(order.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between text-ink-soft">
        <dt>{order.delivery.label}</dt>
        <dd className="text-ink">{order.shippingFee === 0 ? "Free" : formatPKR(order.shippingFee)}</dd>
      </div>
      <div className="flex items-baseline justify-between border-t border-ink/10 pt-4 font-display text-[1.4rem] font-extrabold">
        <dt>Total</dt>
        <dd>{formatPKR(order.total)}</dd>
      </div>
    </dl>
  );
}

export function AddressBlock({ title, address, className }: { title: string; address: Address; className?: string }) {
  return (
    <div className={className}>
      <h3 className="eyebrow text-ink-soft">{title}</h3>
      <address className="mt-3 text-[0.95rem] not-italic leading-relaxed">
        <span className="block font-semibold">{address.fullName}</span>
        {address.line1}
        {address.line2 ? <>, {address.line2}</> : null}
        <br />
        {address.city}
        {address.postalCode ? ` ${address.postalCode}` : ""}, {address.province}
        <br />
        {address.phone}
      </address>
    </div>
  );
}

/** The sample bank details shown when someone chooses bank transfer. Replace them in src/data/store.ts. */
export function BankDetails({ reference, amount, className }: { reference?: string; amount?: number; className?: string }) {
  const b = STORE.bank;
  const rows: [string, string][] = [
    ["Bank", b.bankName],
    ["Account title", b.accountTitle],
    ["Account number", b.accountNumber],
    ["IBAN", b.iban],
  ];
  if (amount) rows.push(["Amount", formatPKR(amount)]);
  if (reference) rows.push(["Reference", reference]);
  return (
    <div className={cn("rounded-[1.5rem] bg-paper p-5 ring-1 ring-ink/10", className)}>
      <p className="flex items-center gap-2.5 font-display font-bold">
        <Landmark className="h-5 w-5 text-sage-deep" /> Bank transfer details
      </p>
      <dl className="mt-4 grid gap-x-6 gap-y-2.5 text-[0.93rem] sm:grid-cols-[auto_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-soft">{k}</dt>
            <dd className="font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 rounded-xl bg-mustard/25 px-4 py-3 text-sm leading-relaxed">
        These are sample details for the demo store. Replace them with the real account in <code className="rounded bg-ink/8 px-1.5 py-0.5 text-[0.82rem]">src/data/store.ts</code> before launch.
      </p>
    </div>
  );
}

export function WhatsAppReceiptLink({ orderNumber, className }: { orderNumber: string; className?: string }) {
  const href = whatsappLink(`Hello ToyTale, I have paid for order ${orderNumber}. Here is my transfer receipt.`);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex h-12 items-center gap-2.5 rounded-full bg-[#25d366] px-6 font-display font-bold text-white", className)}>
      <MessageCircle className="h-5 w-5" /> Send the receipt on WhatsApp
    </a>
  );
}

export function OrderMeta({ order }: { order: Pick<Order, "number" | "createdAt" | "paymentMethod" | "paymentStatus" | "status"> }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="font-display text-lg font-extrabold">{order.number}</span>
      <StatusBadge status={order.status} />
      <PaymentBadge status={order.paymentStatus} />
      <span className="text-sm text-ink-soft">
        Placed {formatDate(order.createdAt)} · {paymentMethodLabel(order.paymentMethod)}
      </span>
    </div>
  );
}
