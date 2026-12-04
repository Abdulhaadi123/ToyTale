"use client";

import { AccountOverview } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export default function Page() {
  return <AccountShell>{(p) => <AccountOverview profile={p} />}</AccountShell>;
}
