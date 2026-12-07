import type { OrderStatus, PaymentStatus } from "@/lib/commerce/orders";

export const statusTone = (s: OrderStatus) =>
  s === "delivered" ? "good" : s === "cancelled" ? "bad" : s === "pending" ? "warn" : "info";

export const payTone = (s: PaymentStatus) => (s === "paid" ? "good" : s === "awaiting-transfer" ? "warn" : s === "refunded" ? "info" : "neutral");
