"use client";

import { AccountOrders } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export default function Page() {
  return <AccountShell>{(p) => <AccountOrders profile={p} />}</AccountShell>;
}
