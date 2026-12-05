import { adminHandle } from "@/server/admin-route";
import { ok } from "@/server/http";
import { adminListOrders } from "@/server/orders";

/** The newest orders for the admin's screens. */
export const GET = adminHandle(async () => ok({ orders: await adminListOrders() }));
