/**
 * SERVICE LAYER (frontend demo implementation).
 *
 * Every write the storefront makes goes through one of these functions. Today they act on
 * Zustand stores that are saved in this browser, and they pretend to be slow so the loading
 * states can be seen. To connect a real backend, keep these signatures and replace the bodies
 * with fetch() calls to your API. Nothing else in the UI needs to change.
 */
import { standardDelivery } from "@/data/settings";
import type { DeliveryId, PaymentMethodId } from "@/data/store";
import { api } from "@/lib/api";
import { clientCatalog, clientIsLive, clientSettings } from "@/lib/commerce/registry";
import type { Review } from "@/data/reviews";
import { computeTotals, priceLine } from "@/lib/commerce/pricing";
import { isCancellable, type Address, type Order, type OrderStatus, type PaymentStatus } from "@/lib/commerce/orders";
import { useAdminStore } from "@/store/useAdminStore";
import { useCartStore } from "@/store/useCartStore";
import { useNewsletterStore } from "@/store/useShopperStore";
import { useLiveOrdersStore } from "@/store/useLiveOrdersStore";
import { useOrdersStore } from "@/store/useOrdersStore";

const wait = (ms = 700) => new Promise<void>((r) => window.setTimeout(r, ms));

/** Something went wrong with an order; the message is safe to show. `status` and `code` say what kind of problem it was. */
export class OrderError extends Error {
  constructor(
    message: string,
    public status = 0,
    public code?: string,
    public fields?: Record<string, string>
  ) {
    super(message);
    this.name = "OrderError";
  }
}

export interface PlaceOrderInput {
  /** sent with the order so that sending the same checkout twice (a double click, a retry) places it once */
  requestId?: string;
  /** the total the shopper saw; the server refuses the order if prices have moved since */
  expectedTotal?: number;
  customer: { name: string; email: string; phone: string };
  shipping: Address;
  billing: Address;
  billingSameAsShipping: boolean;
  paymentMethod: PaymentMethodId;
  delivery: DeliveryId;
  notes?: string;
}

/** After the server changes an order, bring this browser's copies of it up to date. */
function remember(order: Order): void {
  useOrdersStore.setState((s) => ({ orders: s.orders.map((o) => (o.id === order.id ? order : o)) }));
  useLiveOrdersStore.getState().upsert(order);
}

/** Places the order on the server (Firebase on). Prices, stock, the coupon and delivery are all decided there. */
async function placeLive(input: PlaceOrderInput): Promise<Order> {
  const cart = useCartStore.getState();
  if (!cart.lines.length) throw new OrderError("Your cart is empty.");
  const res = await api<{ order: Order }>("POST", "/api/orders", {
    requestId: input.requestId,
    lines: cart.lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity })),
    // only a coupon the server has accepted is sent along (it checks it again anyway)
    couponCode: cart.couponDef ? cart.couponCode : null,
    delivery: input.delivery,
    paymentMethod: input.paymentMethod,
    customer: input.customer,
    shipping: input.shipping,
    billing: input.billingSameAsShipping ? undefined : input.billing,
    billingSameAsShipping: input.billingSameAsShipping,
    giftNote: cart.giftNote || undefined,
    notes: input.notes || undefined,
    expectedTotal: input.expectedTotal,
  });
  if (!res.ok) throw new OrderError(res.error, res.status, res.code, res.fields);
  const order = res.data.order;
  // keep a copy here so the confirmation page works (and survives a reload), and make the account's list reload
  useOrdersStore.getState().upsert(order);
  useLiveOrdersStore.getState().clear();
  cart.clear();
  return order;
}

export const orderService = {
  /** Creates an order from the current cart, reduces stock and empties the cart. */
  async place(input: PlaceOrderInput): Promise<Order> {
    if (clientIsLive()) return placeLive(input);
    await wait(900);
    const cart = useCartStore.getState();
    const admin = useAdminStore.getState();
    const lines = cart.lines.flatMap((l) => {
      const product = clientCatalog().byId[l.productId] ?? admin.created.find((p) => p.id === l.productId);
      return product ? [priceLine(product, l.variantId, l.quantity, admin.stock)] : [];
    });
    if (!lines.length) throw new Error("Your cart is empty.");
    const short = lines.find((l) => l.quantity > l.available);
    if (short) throw new Error(`${short.product.name} only has ${short.available} left. Please update your cart.`);

    const settings = clientSettings();
    const totals = computeTotals(lines, {
      couponCode: cart.couponCode,
      coupons: admin.coupons,
      delivery: input.delivery,
      city: input.shipping.city,
      settings,
    });
    const option = settings.delivery.find((d) => d.id === (totals.expressAvailable ? input.delivery : "standard")) ?? standardDelivery(settings);
    const order = useOrdersStore.getState().place({
      paymentMethod: input.paymentMethod,
      customer: input.customer,
      shipping: input.shipping,
      billing: input.billingSameAsShipping ? input.shipping : input.billing,
      billingSameAsShipping: input.billingSameAsShipping,
      items: lines.map((l) => ({
        productId: l.product.id,
        name: l.product.name,
        variantLabel: l.variantLabel,
        unitPrice: l.unit,
        quantity: l.quantity,
      })),
      subtotal: totals.subtotal,
      discount: totals.couponDiscount,
      couponCode: totals.coupon?.code,
      shippingFee: totals.shipping,
      total: totals.total,
      delivery: { id: option.id, label: option.label, eta: option.eta },
      giftNote: cart.giftNote || undefined,
      notes: input.notes || undefined,
    });
    for (const l of lines) admin.adjustStock(l.product.id, -l.quantity);
    cart.clear();
    return order;
  },

  /** Customers can cancel until the order is packed. */
  async cancel(id: string, reason = "Cancelled at the customer's request", contact?: string): Promise<Order> {
    if (clientIsLive()) {
      // the server checks who is asking: the signed-in owner, or a guest who types the email or mobile number used at checkout
      const res = await api<{ order: Order }>("POST", `/api/orders/${encodeURIComponent(id)}/cancel`, { contact });
      if (!res.ok) throw new OrderError(res.error, res.status, res.code);
      remember(res.data.order);
      return res.data.order;
    }
    await wait(600);
    const orders = useOrdersStore.getState();
    const order = orders.orders.find((o) => o.id === id);
    if (!order) throw new Error("We could not find that order.");
    if (!isCancellable(order)) throw new Error("This order has already been packed, so it can no longer be cancelled online.");
    orders.setStatus(id, "cancelled", reason);
    for (const item of order.items) useAdminStore.getState().adjustStock(item.productId, item.quantity);
    return useOrdersStore.getState().orders.find((o) => o.id === id)!;
  },

  /** Admin: move an order along. Cancelling from the admin puts the stock back too. */
  async setStatus(id: string, status: OrderStatus, note?: string): Promise<void> {
    if (clientIsLive()) {
      const res = await api<{ order: Order }>("PATCH", `/api/admin/orders/${encodeURIComponent(id)}`, { status, ...(note ? { note } : {}) });
      if (!res.ok) throw new OrderError(res.error, res.status, res.code);
      remember(res.data.order);
      return;
    }
    await wait(350);
    const orders = useOrdersStore.getState();
    const order = orders.orders.find((o) => o.id === id);
    if (!order) return;
    if (status === "cancelled" && order.status !== "cancelled") {
      for (const item of order.items) useAdminStore.getState().adjustStock(item.productId, item.quantity);
    }
    orders.setStatus(id, status, note);
  },

  async setPayment(id: string, status: PaymentStatus): Promise<void> {
    if (clientIsLive()) {
      const res = await api<{ order: Order }>("PATCH", `/api/admin/orders/${encodeURIComponent(id)}`, { paymentStatus: status });
      if (!res.ok) throw new OrderError(res.error, res.status, res.code);
      remember(res.data.order);
      return;
    }
    await wait(300);
    useOrdersStore.getState().setPayment(id, status);
  },

  /** Order tracking by number plus the phone or email used at checkout. */
  async track(number: string, contact: string): Promise<Order | null> {
    if (clientIsLive()) {
      const res = await api<{ order: Order | null }>("POST", "/api/orders/track", { number, contact });
      if (!res.ok) throw new OrderError(res.error, res.status, res.code);
      return res.data.order;
    }
    await wait(700);
    const n = number.trim().toUpperCase().replace(/^#/, "");
    const c = contact.trim().toLowerCase();
    const digits = c.replace(/\D/g, "");
    return (
      useOrdersStore.getState().orders.find((o) => {
        if (o.number.toUpperCase() !== n && o.number.toUpperCase() !== `TT-${n}`) return false;
        if (o.customer.email.toLowerCase() === c) return true;
        const phone = o.customer.phone.replace(/\D/g, "");
        return digits.length >= 7 && (phone.endsWith(digits.slice(-9)) || digits.endsWith(phone.slice(-9)));
      }) ?? null
    );
  },
};

export const reviewService = {
  async submit(review: Omit<Review, "id" | "status" | "helpful" | "date" | "local">): Promise<Review> {
    if (clientIsLive()) {
      // with Firebase on, the review goes to the shop owner for approval before anyone sees it
      const res = await api("POST", "/api/reviews", { productId: review.productId, rating: review.rating, name: review.author, city: review.city || undefined, title: review.title, body: review.body });
      if (!res.ok) throw new OrderError(res.error, res.status, res.code, res.fields);
      return { ...review, id: "pending", status: "pending", helpful: 0, date: new Date().toISOString().slice(0, 10) };
    }
    await wait(700);
    const full: Review = {
      ...review,
      id: `local-${Date.now().toString(36)}`,
      status: "pending",
      helpful: 0,
      date: new Date().toISOString().slice(0, 10),
      local: true,
    };
    useAdminStore.getState().addReview(full);
    return full;
  },
};

export const newsletterService = {
  /** Demo: sign-ups are stored in this browser only. With Firebase on they join the shop's mailing list. */
  async subscribe(email: string, website = ""): Promise<void> {
    if (clientIsLive()) {
      const res = await api("POST", "/api/newsletter", { email: email.trim(), website });
      if (!res.ok) throw new OrderError(res.error, res.status, res.code, res.fields);
      return;
    }
    await wait(600);
    useNewsletterStore.getState().subscribe(email.trim().toLowerCase());
  },
};
