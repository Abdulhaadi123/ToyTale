import "server-only";
import { FieldValue, type DocumentReference } from "firebase-admin/firestore";
import * as z from "zod";
import { docToSummary, type ProductDoc } from "@/data/catalog/doc";
import { isPkMobile, PROVINCES } from "@/data/locations";
import {
  FIRST_STOREFRONT_ORDER_NUMBER,
  formatOrderNumber,
  initialPaymentStatus,
  isCancellable,
  knownPaymentStatus,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/commerce/orders";
import { computeTotals, MAX_QTY, priceLine, type PricedLine } from "@/lib/commerce/pricing";
import type { Coupon } from "@/data/coupons";
import { revalidateCatalog } from "./catalog";
import { couponProblem, normaliseCode, publicCoupon, type CouponDoc } from "./coupons";
import { db } from "./firebase/admin";
import { ApiError } from "./http";
import { getSettings } from "./settings";

/** An order as it is stored in Firestore (`orders/{id}`): the order the customer sees, plus what the server needs to find and protect it. */
export interface OrderDoc extends Order {
  /** the signed-in customer who placed it (null for a guest) */
  uid: string | null;
  /** lower-case email, so a guest can find the order again with it */
  emailKey: string;
  numberValue: number;
  /** true once the stock has been put back (a cancelled order is only restocked once) */
  stockRestored: boolean;
  updatedAt: string;
}

const orders = () => db().collection("orders");

/* ---------------------------------------------------------------- validation */

const text = (min: number, max: number, message?: string) => z.string().trim().min(min, message).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

const addressSchema = z.object({
  fullName: text(2, 80, "Please enter a full name."),
  phone: z.string().trim().refine(isPkMobile, "Enter a Pakistani mobile number, like 0300 1234567."),
  line1: text(5, 160, "Please enter the house number and street."),
  line2: optionalText(160),
  city: text(2, 60, "Please enter your city."),
  province: z.enum(PROVINCES, "Please choose a province."),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{4,5}$/, "Postal codes are 5 digits.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const placeOrderSchema = z
  .object({
    /** a fresh random value per checkout attempt: sending the same order twice (a double click, a retry) places it once */
    requestId: z.string().regex(/^[A-Za-z0-9-]{16,64}$/).optional(),
    lines: z
      .array(z.object({ productId: z.string().min(1).max(80), variantId: z.string().max(40).optional(), quantity: z.number().int().min(1).max(MAX_QTY) }))
      .min(1, "Your cart is empty.")
      .max(30, "That is a lot of different toys for one order. Please split it in two."),
    couponCode: z.string().trim().max(40).nullish(),
    delivery: z.enum(["standard", "express"]),
    /** cash on delivery is the only way to pay */
    paymentMethod: z.literal("cod", "Cash on delivery is the only way to pay."),
    customer: z.object({
      name: text(2, 80, "Please enter your name."),
      email: z.string().trim().toLowerCase().max(160).pipe(z.email("Please enter a valid email.")),
      phone: z.string().trim().refine(isPkMobile, "Enter a Pakistani mobile number, like 0300 1234567."),
    }),
    shipping: addressSchema,
    billing: addressSchema.optional(),
    billingSameAsShipping: z.boolean(),
    giftNote: optionalText(300),
    notes: optionalText(500),
    /** the total the shopper saw; if prices moved in the meantime the order is not placed */
    expectedTotal: z.number().int().min(0).optional(),
  })
  .refine((v) => v.billingSameAsShipping || !!v.billing, { message: "Please enter the billing address.", path: ["billing"] });
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export const trackSchema = z.object({ number: text(3, 24), contact: text(3, 160) });

export const adminOrderPatchSchema = z
  .object({
    status: z.enum(["pending", "confirmed", "packed", "shipped", "out-for-delivery", "delivered", "cancelled"]),
    paymentStatus: z.enum(["unpaid", "paid", "refunded"]),
    note: text(1, 300),
  })
  .partial()
  .refine((v) => v.status !== undefined || v.paymentStatus !== undefined, "Nothing to change.");
export type AdminOrderPatch = z.infer<typeof adminOrderPatchSchema>;

/* ------------------------------------------------------------------- helpers */

/** What the browser is allowed to see: the order, without the server's own bookkeeping. */
export function toOrder(doc: OrderDoc): Order {
  const { uid: _uid, emailKey: _emailKey, numberValue: _numberValue, stockRestored: _stockRestored, updatedAt: _updatedAt, ...order } = doc;
  void _uid; void _emailKey; void _numberValue; void _stockRestored; void _updatedAt;
  return { ...order, paymentStatus: knownPaymentStatus(order.paymentStatus) };
}

const digitsOf = (s: string) => s.replace(/\D/g, "");

/** Does what the person typed (their email or mobile number) belong to this order? */
export function contactMatches(doc: OrderDoc, contact: string): boolean {
  const c = contact.trim().toLowerCase();
  if (c && c === doc.emailKey) return true;
  const typed = digitsOf(c);
  const phone = digitsOf(doc.customer.phone);
  return typed.length >= 7 && phone.length >= 7 && (phone.endsWith(typed.slice(-9)) || typed.endsWith(phone.slice(-9)));
}

const notFound = () => new ApiError(404, "not-found", "We could not find that order.");

export interface Viewer {
  uid: string;
  email: string;
  emailVerified: boolean;
}

/** The signed-in customer placed it, or it was placed as a guest with the email they have verified. */
function ownedBy(doc: OrderDoc, viewer: Viewer): boolean {
  return doc.uid === viewer.uid || (doc.uid === null && viewer.emailVerified && doc.emailKey === viewer.email.toLowerCase());
}

/* --------------------------------------------------------------- placing */

/**
 * Places an order. Everything that matters is decided here, never in the browser: prices come from the products in the
 * database, the coupon is checked against its stored rules, the delivery fee from the saved settings, and stock is taken
 * off the shelf in the same transaction that writes the order, so two people can never buy the last unit.
 */
export async function placeOrder(input: PlaceOrderInput, viewer: Viewer | null): Promise<{ order: Order; fresh: boolean }> {
  const settings = await getSettings();

  const firestore = db();
  const productIds = [...new Set(input.lines.map((l) => l.productId))];
  const productRefs = new Map<string, DocumentReference>(productIds.map((id) => [id, firestore.collection("products").doc(id)]));
  const couponCode = input.couponCode ? normaliseCode(input.couponCode) : null;
  const couponRef = couponCode && /^[A-Z0-9_-]{3,24}$/.test(couponCode) ? firestore.collection("coupons").doc(couponCode) : null;
  const counterRef = firestore.collection("counters").doc("orders");
  const orderRef = input.requestId ? orders().doc(`o${input.requestId.replace(/-/g, "")}`) : orders().doc();

  const placed = await firestore.runTransaction(async (tx) => {
    const [existingOrder, productSnaps, couponSnap, counterSnap] = await Promise.all([
      input.requestId ? tx.get(orderRef) : Promise.resolve(null),
      tx.getAll(...productRefs.values()),
      couponRef ? tx.get(couponRef) : Promise.resolve(null),
      tx.get(counterRef),
    ]);
    // the same checkout sent twice: hand back the order that is already there
    if (existingOrder?.exists) return { doc: existingOrder.data() as OrderDoc, fresh: false };

    const docs = new Map<string, ProductDoc>();
    for (const s of productSnaps) if (s.exists) docs.set(s.id, s.data() as ProductDoc);
    const now = Date.now();

    const priced: PricedLine[] = input.lines.map((l) => {
      const doc = docs.get(l.productId);
      if (!doc || !doc.published) throw new ApiError(409, "unavailable", "A toy in your cart isn't available any more. Please review your cart.");
      const summary = docToSummary(doc, now);
      if (summary.variants && !l.variantId) throw new ApiError(422, "invalid", `Please choose ${summary.variants.label.toLowerCase()} for ${doc.name}.`);
      if (l.variantId && !summary.variants?.options.some((o) => o.id === l.variantId)) throw new ApiError(409, "unavailable", `${doc.name} isn't available in that option any more. Please review your cart.`);
      return priceLine(summary, l.variantId, l.quantity);
    });

    // stock: a toy can appear on several lines (one per option), so add them up before comparing
    const perProduct = new Map<string, number>();
    const perOption = new Map<string, number>();
    for (const l of priced) {
      perProduct.set(l.product.id, (perProduct.get(l.product.id) ?? 0) + l.quantity);
      if (l.variantId) perOption.set(`${l.product.id}:${l.variantId}`, (perOption.get(`${l.product.id}:${l.variantId}`) ?? 0) + l.quantity);
    }
    for (const [id, qty] of perProduct) {
      const doc = docs.get(id)!;
      const left = doc.stock ?? 0;
      if (qty > left) throw new ApiError(409, "out-of-stock", left <= 0 ? `${doc.name} has just sold out. Please remove it from your cart.` : `${doc.name} only has ${left} left. Please update your cart.`);
    }
    for (const [key, qty] of perOption) {
      const [id, optionId] = key.split(":");
      const option = docs.get(id)!.variants?.options.find((o) => o.id === optionId);
      if (option?.stock !== undefined && qty > option.stock) throw new ApiError(409, "out-of-stock", `${docs.get(id)!.name} (${option.label}) only has ${option.stock} left. Please update your cart.`);
    }

    // coupon
    let coupons: Coupon[] = [];
    if (couponCode) {
      const cdoc = couponSnap?.exists ? (couponSnap.data() as CouponDoc) : null;
      const problem = !cdoc ? "That code is not valid." : couponProblem(cdoc);
      if (problem || !cdoc) throw new ApiError(422, "coupon-invalid", problem ?? "That code is not valid.", { couponCode: problem ?? "That code is not valid." });
      coupons = [publicCoupon(cdoc)];
    }

    const totals = computeTotals(priced, { couponCode, coupons, delivery: input.delivery, city: input.shipping.city, settings });
    if (totals.couponError) throw new ApiError(422, "coupon-invalid", totals.couponError, { couponCode: totals.couponError });
    if (input.delivery === "express" && !totals.expressAvailable) {
      throw new ApiError(422, "express-unavailable", `Express delivery isn't available in ${input.shipping.city}. Please choose standard delivery.`, { delivery: "Choose standard delivery." });
    }
    if (input.expectedTotal !== undefined && input.expectedTotal !== totals.total) {
      throw new ApiError(409, "price-changed", "Some prices or delivery charges changed while you were shopping. Your cart now shows the new total. Please check it and place the order again.");
    }

    const optionUsed = input.delivery === "express" ? "express" : "standard";
    const deliveryOption = settings.delivery.find((d) => d.id === optionUsed) ?? settings.delivery[0];

    // writes (all reads are done above)
    const nowIso = new Date(now).toISOString();
    for (const [id, qty] of perProduct) {
      const doc = docs.get(id)!;
      const options = doc.variants?.options.map((o) => {
        const used = perOption.get(`${id}:${o.id}`);
        return used && o.stock !== undefined ? { ...o, stock: o.stock - used } : o;
      });
      tx.update(productRefs.get(id)!, { stock: (doc.stock ?? 0) - qty, ...(options ? { "variants.options": options } : {}), updatedAt: nowIso });
    }
    if (couponRef && coupons.length) tx.update(couponRef, { usageCount: FieldValue.increment(1) });

    const numberValue = ((counterSnap.data()?.value as number | undefined) ?? FIRST_STOREFRONT_ORDER_NUMBER) + 1;
    tx.set(counterRef, { value: numberValue });

    const customer = { name: input.customer.name, email: input.customer.email, phone: input.customer.phone };
    const doc: OrderDoc = {
      id: orderRef.id,
      number: formatOrderNumber(numberValue),
      numberValue,
      createdAt: nowIso,
      updatedAt: nowIso,
      status: "pending",
      paymentMethod: input.paymentMethod,
      paymentStatus: initialPaymentStatus(),
      uid: viewer?.uid ?? null,
      emailKey: customer.email,
      customer,
      shipping: input.shipping,
      billing: input.billingSameAsShipping ? input.shipping : input.billing!,
      billingSameAsShipping: input.billingSameAsShipping,
      items: priced.map((l) => ({ productId: l.product.id, name: l.product.name, variantId: l.variantId, variantLabel: l.variantLabel, unitPrice: l.unit, quantity: l.quantity })),
      subtotal: totals.subtotal,
      discount: totals.couponDiscount,
      couponCode: totals.coupon?.code,
      shippingFee: totals.shipping,
      total: totals.total,
      delivery: { id: deliveryOption.id, label: deliveryOption.label, eta: deliveryOption.eta },
      giftNote: input.giftNote,
      notes: input.notes,
      timeline: [{ status: "pending", at: nowIso }],
      stockRestored: false,
      source: "storefront",
    };
    tx.create(orderRef, doc);
    return { doc, fresh: true };
  });

  if (placed.fresh) revalidateCatalog(); // stock changed, so the shop's product lists must too
  // `fresh` is false when this was the same checkout sent twice and the earlier order is handed back
  return { order: toOrder(placed.doc), fresh: placed.fresh };
}

/* --------------------------------------------------------- customer reads */

/** Orders placed while signed in, plus guest orders placed with the same (verified) email. Newest first. */
export async function listMyOrders(viewer: Viewer): Promise<Order[]> {
  const queries = [orders().where("uid", "==", viewer.uid).limit(200).get()];
  if (viewer.emailVerified) queries.push(orders().where("emailKey", "==", viewer.email.toLowerCase()).limit(200).get());
  const seen = new Map<string, OrderDoc>();
  for (const snap of await Promise.all(queries)) {
    for (const d of snap.docs) {
      const doc = d.data() as OrderDoc;
      if (doc.uid === null || doc.uid === viewer.uid) seen.set(doc.id, doc);
    }
  }
  return [...seen.values()].sort((a, b) => b.numberValue - a.numberValue).map(toOrder);
}

export async function getMyOrder(id: string, viewer: Viewer): Promise<Order> {
  const snap = await orders().doc(id).get();
  const doc = snap.exists ? (snap.data() as OrderDoc) : null;
  if (!doc || !ownedBy(doc, viewer)) throw notFound();
  return toOrder(doc);
}

/** Looks an order up by its number plus the email or mobile number used at checkout. Both mismatches look the same. */
export async function trackOrder(number: string, contact: string): Promise<Order | null> {
  const n = number.trim().toUpperCase().replace(/^#/, "");
  const full = n.startsWith("TT-") ? n : `TT-${n}`;
  const snap = await orders().where("number", "==", full).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0].data() as OrderDoc;
  return contactMatches(doc, contact) ? toOrder(doc) : null;
}

/* ------------------------------------------------------------ cancelling */

export type Canceller = { kind: "owner"; viewer: Viewer } | { kind: "guest"; contact: string } | { kind: "admin" };

/**
 * Cancels an order and puts its stock (and its coupon use) back. Customers can cancel until it is packed; the shop owner
 * any time. Cancelling twice does nothing the second time, so the stock is never put back twice.
 */
export async function cancelOrder(id: string, by: Canceller, reason?: string): Promise<Order> {
  return (await cancelOrderDetailed(id, by, reason)).order;
}

/** Like `cancelOrder`, and also says whether this call is the one that cancelled it (so the customer is emailed once). */
export async function cancelOrderDetailed(id: string, by: Canceller, reason?: string): Promise<{ order: Order; changed: boolean }> {
  const firestore = db();
  const orderRef = orders().doc(id);
  const result = await firestore.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    const doc = snap.exists ? (snap.data() as OrderDoc) : null;
    if (!doc) throw notFound();
    if (by.kind === "owner" && !ownedBy(doc, by.viewer)) throw notFound();
    if (by.kind === "guest" && !contactMatches(doc, by.contact)) throw notFound();
    if (doc.status === "cancelled") return { doc, changed: false };
    if (by.kind !== "admin" && !isCancellable(doc)) throw new ApiError(409, "not-cancellable", "This order has already been packed, so it can no longer be cancelled online. Please contact us if you need help.");

    // read everything first
    const productRefs = [...new Set(doc.items.map((i) => i.productId))].map((pid) => firestore.collection("products").doc(pid));
    const couponRef = doc.couponCode ? firestore.collection("coupons").doc(doc.couponCode) : null;
    const [productSnaps, couponSnap] = await Promise.all([productRefs.length ? tx.getAll(...productRefs) : Promise.resolve([]), couponRef ? tx.get(couponRef) : Promise.resolve(null)]);

    const nowIso = new Date().toISOString();
    if (!doc.stockRestored) {
      for (const ps of productSnaps) {
        if (!ps.exists) continue; // the product was deleted since: nothing to put back
        const product = ps.data() as ProductDoc;
        const items = doc.items.filter((i) => i.productId === ps.id);
        const qty = items.reduce((n, i) => n + i.quantity, 0);
        const options = product.variants?.options.map((o) => {
          const back = items.filter((i) => i.variantId === o.id).reduce((n, i) => n + i.quantity, 0);
          return back && o.stock !== undefined ? { ...o, stock: o.stock + back } : o;
        });
        tx.update(ps.ref, { stock: (product.stock ?? 0) + qty, ...(options ? { "variants.options": options } : {}), updatedAt: nowIso });
      }
      if (couponRef && couponSnap?.exists && ((couponSnap.data() as CouponDoc).usageCount ?? 0) > 0) tx.update(couponRef, { usageCount: FieldValue.increment(-1) });
    }

    const note = reason ?? (by.kind === "admin" ? "Cancelled by the shop" : "Cancelled at the customer's request");
    const next: OrderDoc = { ...doc, status: "cancelled", stockRestored: true, updatedAt: nowIso, timeline: [...doc.timeline, { status: "cancelled", at: nowIso, note }] };
    tx.update(orderRef, { status: next.status, stockRestored: true, updatedAt: nowIso, timeline: next.timeline });
    return { doc: next, changed: true };
  });
  if (result.changed) revalidateCatalog();
  return { order: toOrder(result.doc), changed: result.changed };
}

/* ----------------------------------------------------------------- admin */

/** The newest orders (up to 500), for the admin's screens, which filter and page them in the browser. */
export async function adminListOrders(limit = 500): Promise<Order[]> {
  const snap = await orders().orderBy("createdAt", "desc").limit(limit).get();
  return snap.docs.map((d) => toOrder(d.data() as OrderDoc));
}

export async function adminGetOrder(id: string): Promise<Order> {
  const snap = await orders().doc(id).get();
  if (!snap.exists) throw notFound();
  return toOrder(snap.data() as OrderDoc);
}

/** Move an order along, or change its payment status. Cancelling goes through `cancelOrder` so the stock comes back. */
export async function adminUpdateOrder(id: string, patch: AdminOrderPatch): Promise<Order> {
  return (await adminUpdateOrderDetailed(id, patch)).order;
}

/** Like `adminUpdateOrder`, and also says whether the order's status really changed (so the customer is emailed once). */
export async function adminUpdateOrderDetailed(id: string, patch: AdminOrderPatch): Promise<{ order: Order; statusChanged: boolean }> {
  if (patch.status === "cancelled") {
    const cancelled = await cancelOrderDetailed(id, { kind: "admin" }, patch.note);
    if (patch.paymentStatus) {
      const { order } = await adminUpdateOrderDetailed(id, { paymentStatus: patch.paymentStatus });
      return { order, statusChanged: cancelled.changed };
    }
    return { order: cancelled.order, statusChanged: cancelled.changed };
  }
  const ref = orders().doc(id);
  const { doc, statusChanged } = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw notFound();
    const current = snap.data() as OrderDoc;
    const nowIso = new Date().toISOString();
    let status: OrderStatus = current.status;
    let paymentStatus: PaymentStatus = patch.paymentStatus ?? knownPaymentStatus(current.paymentStatus);
    let timeline = current.timeline;
    const moves = !!patch.status && patch.status !== current.status;
    if (patch.status && moves) {
      if (current.status === "cancelled") throw new ApiError(409, "cancelled", "A cancelled order can't be reopened. Ask the customer to place a new order.");
      status = patch.status;
      timeline = [...timeline, { status, at: nowIso, ...(patch.note ? { note: patch.note } : {}) }];
      // cash on delivery is paid when the parcel is handed over
      if (status === "delivered" && paymentStatus === "unpaid" && !patch.paymentStatus) paymentStatus = "paid";
    }
    const next: OrderDoc = { ...current, status, paymentStatus, timeline, updatedAt: nowIso };
    tx.update(ref, { status, paymentStatus, timeline, updatedAt: nowIso });
    return { doc: next, statusChanged: moves };
  });
  return { order: toOrder(doc), statusChanged };
}
