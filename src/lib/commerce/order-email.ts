import { formatPKR } from "@/lib/format";
import type { Order, OrderStatus } from "./orders";

/**
 * The emails a customer gets about an order. This file only writes them (subject, plain text, HTML); sending is
 * `src/server/mail.ts`. Everything a customer typed (name, address, notes, toy names) is escaped before it goes into
 * the HTML, and nothing the customer typed ends up in a subject line.
 */
export type OrderEmailKind = "placed" | "out-for-delivery" | "shipped" | "delivered" | "cancelled";

/**
 * Which status changes send an email. "Confirmed" and "packed" do not (the tracking page shows them, and one email per
 * step would be too many); "pending" is the placed email, which is sent when the order is saved.
 */
export function emailKindForStatus(status: OrderStatus): OrderEmailKind | null {
  return status === "shipped" || status === "out-for-delivery" || status === "delivered" || status === "cancelled" ? status : null;
}

export interface OrderEmailContext {
  shopName: string;
  /** the public address of the shop, with no slash at the end */
  siteUrl: string;
  /** the shop's real contact email, or "" while it is only the placeholder */
  email: string;
  /** digits with country code, or "" */
  whatsappNumber: string;
  returnWindowDays: number;
}

export interface BuiltEmail {
  subject: string;
  text: string;
  html: string;
}

const INK = "#1b2742";
const SOFT = "#46536f";
const PAPER = "#f6eddb";
const BONE = "#fbf7ee";
const CLAY = "#bc5039";
const LINE = "#e4d8bd";

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

interface Copy {
  subject: string;
  preheader: string;
  headline: string;
  lead: string;
  /** short extra lines under the lead */
  more: string[];
}

function copyFor(kind: OrderEmailKind, order: Order, ctx: OrderEmailContext): Copy {
  const n = order.number;
  const name = firstName(order.customer.name);
  const due = formatPKR(order.total);
  switch (kind) {
    case "placed":
      return {
        subject: `We got your order ${n}`,
        preheader: `Order ${n} is placed. You pay ${due} in cash when it arrives.`,
        headline: `Thank you, ${name}!`,
        lead: `Your order ${n} is placed. We will call or message you on ${order.customer.phone} to confirm it.`,
        more: ["We pack it with care, then the courier brings it to your door.", "You can check the parcel before you pay."],
      };
    case "shipped":
      return {
        subject: `Your order ${n} is on its way`,
        preheader: `Order ${n} has shipped.`,
        headline: "Your parcel is on its way",
        lead: `Good news, ${name}: order ${n} has shipped. ${order.delivery.eta ? `Expected delivery: ${order.delivery.eta}.` : ""}`.trim(),
        more: [],
      };
    case "out-for-delivery":
      return {
        subject: `Out for delivery: order ${n}`,
        preheader: `Please keep ${due} in cash ready.`,
        headline: "Arriving today",
        lead: `The courier is on the way to you with order ${n}. Please keep ${due} in cash ready.`,
        more: ["You can check the parcel before you pay."],
      };
    case "delivered":
      return {
        subject: `Delivered: order ${n}`,
        preheader: `Order ${n} has been delivered. Thank you!`,
        headline: "Your toys have arrived",
        lead: `Order ${n} has been delivered. Thank you for shopping with ${ctx.shopName}, ${name}.`,
        more: [`Unused toys in their box can be returned within ${ctx.returnWindowDays} days.`],
      };
    case "cancelled":
      return {
        subject: `Order ${n} is cancelled`,
        preheader: order.paymentStatus === "paid" ? "We will refund your payment." : "Nothing is due.",
        headline: "Your order is cancelled",
        lead: `Order ${n} has been cancelled. ${order.paymentStatus === "paid" ? "We have your payment and will refund it." : "Nothing is due."}`,
        more: ["If this was not what you wanted, you are welcome to place a new order any time."],
      };
  }
}

/** The payment line: what is still to pay, or that nothing is. Every order is cash on delivery. */
function paymentLine(order: Order): string {
  if (order.status === "cancelled") return order.paymentStatus === "paid" ? "We will refund your payment." : "Nothing is due.";
  if (order.paymentStatus === "paid") return "Paid in cash.";
  if (order.paymentStatus === "refunded") return "Refunded.";
  return `Cash on delivery: please pay ${formatPKR(order.total)} in cash when it arrives.`;
}

const addressLines = (a: Order["shipping"]): string[] =>
  [a.fullName, a.line1, a.line2 ?? "", [a.city, a.province].filter(Boolean).join(", ") + (a.postalCode ? ` ${a.postalCode}` : "")].filter((l) => l.trim());

const itemName = (i: Order["items"][number]) => (i.variantLabel ? `${i.name} (${i.variantLabel})` : i.name);

function contactLine(ctx: OrderEmailContext): string {
  const ways = [ctx.email ? `reply to this email or write to ${ctx.email}` : "", ctx.whatsappNumber ? `WhatsApp us on +${ctx.whatsappNumber}` : ""].filter(Boolean);
  return ways.length ? `Questions? ${ways.join(", or ")}.` : "Questions? Reply to this email.";
}

export function buildOrderEmail(kind: OrderEmailKind, order: Order, ctx: OrderEmailContext): BuiltEmail {
  const copy = copyFor(kind, order, ctx);
  const trackUrl = `${ctx.siteUrl.replace(/\/+$/, "")}/track-order?order=${encodeURIComponent(order.number)}`;
  const pay = paymentLine(order);
  const ship = addressLines(order.shipping);
  const lines = order.items.map((i) => ({ name: itemName(i), qty: i.quantity, unit: i.unitPrice, total: i.unitPrice * i.quantity }));
  const totals: [string, string][] = [["Subtotal", formatPKR(order.subtotal)]];
  if (order.discount > 0) totals.push([order.couponCode ? `Discount (${order.couponCode})` : "Discount", `-${formatPKR(order.discount)}`]);
  totals.push([order.delivery.label || "Delivery", order.shippingFee > 0 ? formatPKR(order.shippingFee) : "Free"]);
  totals.push(["Total", formatPKR(order.total)]);

  /* ------------------------------------------------------------ plain text */
  const text = [
    copy.headline,
    "",
    copy.lead,
    ...copy.more,
    "",
    `Order ${order.number}`,
    ...lines.map((l) => `${l.qty} x ${l.name}  ${formatPKR(l.total)}`),
    "",
    ...totals.map(([k, v]) => `${k}: ${v}`),
    pay,
    "",
    "Delivering to:",
    ...ship,
    "",
    `Follow your order: ${trackUrl}`,
    "",
    contactLine(ctx),
    ctx.shopName,
  ].join("\n");

  /* ------------------------------------------------------------------ html */
  const e = escapeHtml;
  const rows = lines
    .map(
      (l) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid ${LINE};font-size:15px;color:${INK}">${l.qty} &times; ${e(l.name)}</td><td align="right" style="padding:8px 0 8px 12px;border-bottom:1px solid ${LINE};font-size:15px;color:${INK};white-space:nowrap">${e(formatPKR(l.total))}</td></tr>`
    )
    .join("");
  const totalRows = totals
    .map(([k, v], i) => {
      const last = i === totals.length - 1;
      return `<tr><td style="padding:${last ? "10px" : "4px"} 0 0;font-size:${last ? "17px" : "14px"};font-weight:${last ? "700" : "400"};color:${last ? INK : SOFT}">${e(k)}</td><td align="right" style="padding:${last ? "10px" : "4px"} 0 0 12px;font-size:${last ? "17px" : "14px"};font-weight:${last ? "700" : "400"};color:${last ? INK : SOFT};white-space:nowrap">${e(v)}</td></tr>`;
    })
    .join("");
  const more = copy.more.map((m) => `<p style="margin:0 0 8px;font-size:15px;line-height:1.5;color:${SOFT}">${e(m)}</p>`).join("");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(copy.subject)}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${PAPER}">${e(copy.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<tr><td style="padding:0 4px 14px;font-size:20px;font-weight:800;color:${INK}">${e(ctx.shopName)}</td></tr>
<tr><td style="background:${BONE};border-radius:18px;padding:28px 26px">
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.2;color:${INK}">${e(copy.headline)}</h1>
<p style="margin:0 0 12px;font-size:16px;line-height:1.5;color:${INK}">${e(copy.lead)}</p>
${more}
<p style="margin:18px 0 6px;font-size:13px;font-weight:700;letter-spacing:.02em;color:${SOFT}">Order ${e(order.number)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${totalRows}</table>
<p style="margin:14px 0 0;font-size:15px;font-weight:700;color:${INK}">${e(pay)}</p>
<p style="margin:18px 0 4px;font-size:13px;font-weight:700;letter-spacing:.02em;color:${SOFT}">Delivering to</p>
<p style="margin:0;font-size:15px;line-height:1.5;color:${INK}">${ship.map(e).join("<br>")}</p>
<p style="margin:24px 0 0"><a href="${e(trackUrl)}" style="display:inline-block;background:${CLAY};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 24px;border-radius:999px">Follow your order</a></p>
</td></tr>
<tr><td style="padding:16px 4px 0;font-size:13px;line-height:1.5;color:${SOFT}">${e(contactLine(ctx))}<br>You are getting this because you placed an order at ${e(ctx.shopName)}.</td></tr>
</table></td></tr></table></body></html>`;

  return { subject: copy.subject, text, html };
}
