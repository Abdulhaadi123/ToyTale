import { formatPKR } from "@/lib/format";
import type { Order, OrderStatus } from "./orders";

/**
 * The emails a customer gets about an order. This file only writes them (subject, plain text, HTML); sending is
 * `src/server/mail.ts`. Everything a customer typed (name, address, notes, toy names) is escaped before it goes into
 * the HTML, and nothing the customer typed ends up in a subject line.
 *
 * The HTML is built the way email clients need it: tables, inline styles, system fonts and no pictures, so it looks the
 * same in Gmail, Outlook and phone apps, and nothing is blocked "until you load images".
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

/* The shop's own colours (see globals.css), so the email looks like the shop. */
export const INK = "#1b2742";
export const SOFT = "#46536f";
export const PAPER = "#f6eddb";
const PAPER_DEEP = "#ebdfc4";
export const BONE = "#fbf7ee";
export const CLAY = "#bc5039";
export const CLAY_DEEP = "#98382a";
export const MUSTARD = "#e3a53b";
export const SAGE = "#8aab94";
const SAGE_DEEP = "#3f6b57";
const SKY = "#a9cade";
export const SKY_DEEP = "#5a8cb3";
const BEECH = "#d8a96d";
const DASH = "#d9ccaa";

export const SERIF = "Georgia,'Times New Roman',serif";
export const SANS = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** The four steps a parcel goes through. A cancelled order shows none of them. */
const STEPS: { kind: OrderEmailKind; label: string }[] = [
  { kind: "placed", label: "Placed" },
  { kind: "shipped", label: "Shipped" },
  { kind: "out-for-delivery", label: "Out for delivery" },
  { kind: "delivered", label: "Delivered" },
];

/** A small label on top of the headline, in a colour of its own for each kind. */
const CHIP: Record<OrderEmailKind, { label: string; bg: string; fg: string }> = {
  placed: { label: "Order placed", bg: "#f7e3b5", fg: INK },
  shipped: { label: "Shipped", bg: "#d6e6f0", fg: "#28506e" },
  "out-for-delivery": { label: "Out for delivery", bg: "#f6d5c8", fg: CLAY_DEEP },
  delivered: { label: "Delivered", bg: "#d4e5d9", fg: SAGE_DEEP },
  cancelled: { label: "Cancelled", bg: "#e6e1d6", fg: SOFT },
};

/** The colours of the toy-block tiles that stand in for a picture of each toy. */
const TILES: { bg: string; fg: string }[] = [
  { bg: CLAY, fg: "#ffffff" },
  { bg: MUSTARD, fg: INK },
  { bg: SAGE_DEEP, fg: "#ffffff" },
  { bg: SKY, fg: INK },
  { bg: BEECH, fg: INK },
];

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
        lead: `We got your order ${n}. We will call or message you on ${order.customer.phone} to confirm it.`,
        more: ["We pack it with care, then a courier brings it to your door. You can check the parcel before you pay."],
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
        preheader: `Order ${n} has been delivered. Enjoy the playtime!`,
        headline: "Your toys have arrived",
        lead: `Order ${n} has been delivered. Thank you for shopping with ${ctx.shopName}, ${name}. Enjoy the playtime!`,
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

/** "8 Dec 2026", in Pakistan time, whatever the server's own time zone. */
function dayOf(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
}

function contactLine(ctx: OrderEmailContext): string {
  const ways = [ctx.email ? `reply to this email or write to ${ctx.email}` : "", ctx.whatsappNumber ? `WhatsApp us on +${ctx.whatsappNumber}` : ""].filter(Boolean);
  return ways.length ? `Questions? ${ways.join(", or ")}.` : "Questions? Reply to this email.";
}

export function buildOrderEmail(kind: OrderEmailKind, order: Order, ctx: OrderEmailContext): BuiltEmail {
  const copy = copyFor(kind, order, ctx);
  const base = ctx.siteUrl.replace(/\/+$/, "");
  // the button: follow the parcel while it is on its way, look at it once delivered, and go back to the shop after a cancel
  const button =
    kind === "cancelled"
      ? { label: "Shop again", url: base }
      : { label: kind === "delivered" ? "View your order" : "Follow your order", url: `${base}/track-order?order=${encodeURIComponent(order.number)}` };
  const whatsappDigits = ctx.whatsappNumber.replace(/\D/g, "");
  const pay = paymentLine(order);
  const ship = addressLines(order.shipping);
  const lines = order.items.map((i) => ({ item: i, name: itemName(i), qty: i.quantity, total: i.unitPrice * i.quantity }));
  const totals: [string, string][] = [["Subtotal", formatPKR(order.subtotal)]];
  if (order.discount > 0) totals.push([order.couponCode ? `Discount (${order.couponCode})` : "Discount", `-${formatPKR(order.discount)}`]);
  totals.push([order.delivery.label || "Delivery", order.shippingFee > 0 ? formatPKR(order.shippingFee) : "Free"]);
  totals.push(["Total", formatPKR(order.total)]);
  const when = dayOf(order.createdAt);

  /* ------------------------------------------------------------ plain text */
  const text = [
    copy.headline,
    "",
    copy.lead,
    ...copy.more,
    "",
    `Order ${order.number}${when ? `, placed ${when}` : ""}`,
    ...lines.map((l) => `${l.qty} x ${l.name}  ${formatPKR(l.total)}`),
    "",
    ...totals.map(([k, v]) => `${k}: ${v}`),
    pay,
    "",
    "Delivering to:",
    ...ship,
    "",
    `${button.label}: ${button.url}`,
    "",
    contactLine(ctx),
    ctx.shopName,
  ].join("\n");

  /* ------------------------------------------------------------------ html */
  const e = escapeHtml;
  const chip = CHIP[kind];

  // four coloured blocks across the top, like a row of toy bricks
  const bricks = [CLAY, MUSTARD, SAGE, SKY_DEEP]
    .map((c) => `<td width="25%" height="6" style="height:6px;line-height:6px;font-size:0;background:${c}">&nbsp;</td>`)
    .join("");

  // where the parcel is: four bars, filled up to the current step (none for a cancelled order)
  const at = STEPS.findIndex((s) => s.kind === kind);
  const tracker =
    at < 0
      ? ""
      : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr>${STEPS.map((s, i) => {
          const fill = kind === "delivered" ? SAGE_DEEP : CLAY;
          return `<td width="25%" style="padding:0 3px" valign="top"><div style="height:8px;line-height:8px;font-size:0;border-radius:4px;background:${i <= at ? fill : PAPER_DEEP}">&nbsp;</div><div style="padding-top:7px;font-family:${SANS};font-size:12px;line-height:1.3;font-weight:${i === at ? "700" : "400"};color:${i === at ? INK : SOFT}">${e(s.label)}</div></td>`;
        }).join("")}</tr></table>`;

  const rows = lines
    .map((l, i) => {
      const tile = TILES[i % TILES.length];
      const initial = (Array.from(l.item.name.trim())[0] ?? "•").toUpperCase();
      const sub = [l.item.variantLabel, `${l.qty} × ${formatPKR(l.item.unitPrice)}`].filter(Boolean).join(", ");
      return `<tr>
<td width="52" valign="top" style="padding:12px 0;border-bottom:1px dashed ${DASH}"><div style="width:40px;height:40px;line-height:40px;border-radius:12px;background:${tile.bg};color:${tile.fg};text-align:center;font-family:${SERIF};font-size:19px;font-weight:700">${e(initial)}</div></td>
<td valign="top" style="padding:12px 8px 12px 0;border-bottom:1px dashed ${DASH};font-family:${SANS}"><div style="font-size:15px;line-height:1.35;font-weight:700;color:${INK}">${e(l.item.name)}</div><div style="padding-top:2px;font-size:13px;line-height:1.35;color:${SOFT}">${e(sub)}</div></td>
<td align="right" valign="top" style="padding:12px 0;border-bottom:1px dashed ${DASH};font-family:${SANS};font-size:15px;font-weight:700;color:${INK};white-space:nowrap">${e(formatPKR(l.total))}</td>
</tr>`;
    })
    .join("");

  const totalRows = totals
    .map(([k, v], i) => {
      const last = i === totals.length - 1;
      const size = last ? "18px" : "14px";
      const weight = last ? "700" : "400";
      const colour = last ? INK : SOFT;
      const pad = last ? "12px 0 0" : "6px 0 0";
      return `<tr><td style="padding:${pad};font-family:${SANS};font-size:${size};font-weight:${weight};color:${colour}">${e(k)}</td><td align="right" style="padding:${pad};font-family:${last ? SERIF : SANS};font-size:${size};font-weight:${weight};color:${colour};white-space:nowrap">${e(v)}</td></tr>`;
    })
    .join("");

  // what is still to pay, in a box that is hard to miss
  let payBox: string;
  if (order.status === "cancelled" || order.paymentStatus !== "unpaid") {
    const good = order.status !== "cancelled" && order.paymentStatus === "paid";
    payBox = `<div style="margin-top:18px;padding:13px 16px;border-radius:12px;background:${good ? "#dcebe1" : PAPER};font-family:${SANS};font-size:15px;font-weight:700;color:${good ? SAGE_DEEP : INK}">${e(pay)}</div>`;
  } else {
    payBox = `<div style="margin-top:18px;padding:14px 16px;border-radius:12px;background:#fbe9c4;border:2px dashed ${MUSTARD};font-family:${SANS}"><div style="font-size:13px;color:${SOFT}">Pay when it arrives (cash on delivery)</div><div style="padding:2px 0;font-family:${SERIF};font-size:26px;font-weight:700;color:${INK}">${e(formatPKR(order.total))}</div><div style="font-size:13px;color:${SOFT}">Please keep the exact amount ready.</div></div>`;
  }

  const more = copy.more.map((m) => `<p style="margin:0 0 8px;font-family:${SANS};font-size:15px;line-height:1.55;color:${SOFT}">${e(m)}</p>`).join("");
  const arrives = kind === "placed" || kind === "shipped" ? [order.delivery.label, order.delivery.eta].filter(Boolean).join(", ") : "";
  const whatsappLink = whatsappDigits
    ? `<p style="margin:14px 0 0;font-family:${SANS};font-size:14px;color:${SOFT}">Or <a href="https://wa.me/${e(whatsappDigits)}" style="color:${CLAY_DEEP};font-weight:700">message us on WhatsApp</a>.</p>`
    : "";

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${e(copy.subject)}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${PAPER}">${e(copy.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="border-radius:20px;overflow:hidden;background:${BONE}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${bricks}</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${INK}"><tr><td style="padding:18px 28px;font-family:${SERIF};font-size:26px;font-weight:700;letter-spacing:.01em;color:${BONE}">${e(ctx.shopName)}</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 28px 30px">
<span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${chip.bg};font-family:${SANS};font-size:13px;font-weight:700;color:${chip.fg}">${e(chip.label)}</span>
<h1 style="margin:14px 0 10px;font-family:${SERIF};font-size:30px;line-height:1.15;font-weight:700;color:${INK}">${e(copy.headline)}</h1>
<p style="margin:0 0 10px;font-family:${SANS};font-size:16px;line-height:1.55;color:${INK}">${e(copy.lead)}</p>
${more}
${tracker}
<p style="margin:26px 0 0;font-family:${SANS};font-size:13px;color:${SOFT}"><span style="font-weight:700;color:${INK}">Order ${e(order.number)}</span>${when ? `, placed ${e(when)}` : ""}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:4px">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${totalRows}</table>
${payBox}
<p style="margin:26px 0 4px;font-family:${SANS};font-size:13px;font-weight:700;color:${SOFT}">Delivering to</p>
<p style="margin:0;font-family:${SANS};font-size:15px;line-height:1.55;color:${INK}">${ship.map(e).join("<br>")}</p>
${arrives ? `<p style="margin:8px 0 0;font-family:${SANS};font-size:14px;color:${SOFT}">${e(arrives)}</p>` : ""}
<p style="margin:28px 0 0"><a href="${e(button.url)}" style="display:inline-block;background:${CLAY};color:#ffffff;text-decoration:none;font-family:${SANS};font-weight:700;font-size:16px;padding:14px 30px;border-radius:999px">${e(button.label)}</a></p>
${whatsappLink}
</td></tr></table>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="padding:16px 8px 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${SOFT}">${e(contactLine(ctx))}<br>You are getting this email because you placed order ${e(order.number)} at ${e(ctx.shopName)}.</td></tr></table>
</td></tr></table></body></html>`;

  return { subject: copy.subject, text, html };
}
