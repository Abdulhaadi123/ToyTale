/**
 * SERVICE LAYER (frontend demo implementation).
 *
 * Every write the storefront makes goes through one of these functions. Today they act on
 * Zustand stores that are saved in this browser, and they pretend to be slow so the loading
 * states can be seen. To connect a real backend, keep these signatures and replace the bodies
 * with fetch() calls to your API. Nothing else in the UI needs to change.
 */
import { DELIVERY_OPTIONS, type DeliveryId, type PaymentMethodId } from "@/data/store";
import { PRODUCT_BY_ID } from "@/data/catalog";
import type { Review } from "@/data/reviews";
import { computeTotals, priceLine } from "@/lib/commerce/pricing";
import { isCancellable, type Address, type Order, type OrderStatus, type PaymentStatus } from "@/lib/commerce/orders";
import { useAdminStore } from "@/store/useAdminStore";
import { useCartStore } from "@/store/useCartStore";
import { useNewsletterStore } from "@/store/useShopperStore";
import { useOrdersStore } from "@/store/useOrdersStore";

const wait = (ms = 700) => new Promise<void>((r) => window.setTimeout(r, ms));

export interface PlaceOrderInput {
  customer: { name: string; email: string; phone: string };
  shipping: Address;
  billing: Address;
  billingSameAsShipping: boolean;
  paymentMethod: PaymentMethodId;
  delivery: DeliveryId;
  notes?: string;
}

export const orderService = {
  /** Creates an order from the current cart, reduces stock and empties the cart. */
  async place(input: PlaceOrderInput): Promise<Order> {
    await wait(900);
    const cart = useCartStore.getState();
    const admin = useAdminStore.getState();
    const lines = cart.lines.flatMap((l) => {
      const product = PRODUCT_BY_ID[l.productId] ?? admin.created.find((p) => p.id === l.productId);
      return product ? [priceLine(product, l.variantId, l.quantity, admin.stock)] : [];
    });
    if (!lines.length) throw new Error("Your cart is empty.");
    const short = lines.find((l) => l.quantity > l.available);
    if (short) throw new Error(`${short.product.name} only has ${short.available} left. Please update your cart.`);

    const totals = computeTotals(lines, {
      couponCode: cart.couponCode,
      coupons: admin.coupons,
      delivery: input.delivery,
      city: input.shipping.city,
    });
    const option = DELIVERY_OPTIONS.find((d) => d.id === (totals.expressAvailable ? input.delivery : "standard")) ?? DELIVERY_OPTIONS[0];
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
  async cancel(id: string, reason = "Cancelled at the customer's request"): Promise<Order> {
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
    await wait(300);
    useOrdersStore.getState().setPayment(id, status);
  },

  /** Order tracking by number plus the phone or email used at checkout. */
  async track(number: string, contact: string): Promise<Order | null> {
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
  /** Sign-ups are stored in this browser only; no email is sent anywhere. */
  async subscribe(email: string): Promise<void> {
    await wait(600);
    useNewsletterStore.getState().subscribe(email.trim().toLowerCase());
  },
};
