import "server-only";
import { formatPKR } from "@/lib/format";
import { paymentMethodLabel, type Order } from "@/lib/commerce/orders";
import { getSiteUrl } from "@/lib/site";

/**
 * Tells the shop owner about a new order. If ORDER_WEBHOOK_URL is set, the order is posted there as JSON, so it can be
 * pointed at Slack, Zapier, Make, Pabbly, a Telegram or WhatsApp bot, or an email service. The message also carries a
 * ready-written `text` line, which is what Slack-style webhooks display. Nothing is sent when it is not set, and a
 * failing webhook never affects the customer's order.
 */
export async function notifyNewOrder(order: Order): Promise<void> {
  const url = process.env.ORDER_WEBHOOK_URL?.trim();
  if (!url) return;
  const adminUrl = `${getSiteUrl()}/admin/orders/${order.id}`;
  const items = order.items.map((i) => `${i.quantity} × ${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ""}`).join(", ");
  const text = `New order ${order.number}: ${formatPKR(order.total)}, ${paymentMethodLabel(order.paymentMethod)}. ${order.customer.name} (${order.customer.phone}), ${order.shipping.city}. ${items}. ${adminUrl}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "order.placed",
        text,
        adminUrl,
        order: {
          number: order.number,
          createdAt: order.createdAt,
          total: order.total,
          subtotal: order.subtotal,
          discount: order.discount,
          shippingFee: order.shippingFee,
          couponCode: order.couponCode ?? null,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          delivery: order.delivery,
          customer: order.customer,
          shipping: order.shipping,
          items: order.items,
          notes: order.notes ?? null,
          giftNote: order.giftNote ?? null,
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error(`[orders] the order webhook answered ${res.status} for ${order.number}`);
  } catch (e) {
    console.error(`[orders] could not reach the order webhook for ${order.number}:`, e);
  }
}
