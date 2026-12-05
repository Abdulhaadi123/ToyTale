import { adminHandle } from "@/server/admin-route";
import { ok } from "@/server/http";
import { listUsers } from "@/server/users";

/** Every account (name, contact details, when they joined). Orders are read from the orders list. */
export const GET = adminHandle(async () => ok({ customers: await listUsers() }));
