import { after } from "next/server";
import { handle, ok, readBody } from "@/server/http";
import { emailCustomer } from "@/server/mail";
import { notifyNewOrder } from "@/server/notify";
import { listMyOrders, placeOrder, placeOrderSchema } from "@/server/orders";
import { enforceLimit } from "@/server/rate-limit";
import { currentUser, requireUser } from "@/server/session";

/** Place an order (guests too). Prices, stock, coupon and delivery are all decided here, never trusted from the browser. */
export const POST = handle(async (req) => {
  // generous on purpose: many customers share one mobile-carrier address in Pakistan
  await enforceLimit(req, "order", 25, 3600, "You've placed a lot of orders in a short time. Please try again in a while, or contact us.");
  const input = await readBody(req, placeOrderSchema);
  const user = await currentUser();
  const { order, fresh } = await placeOrder(input, user ? { uid: user.uid, email: user.email, emailVerified: user.emailVerified } : null);
  // once the customer already has their answer: tell the shop owner (if an order webhook is set) and email the customer
  if (fresh) {
    after(() => notifyNewOrder(order));
    after(() => emailCustomer("placed", order));
  }
  return ok({ order }, { status: 201 });
});

/** The signed-in customer's own orders. */
export const GET = handle(async () => {
  const user = await requireUser();
  return ok({ orders: await listMyOrders({ uid: user.uid, email: user.email, emailVerified: user.emailVerified }) });
});
