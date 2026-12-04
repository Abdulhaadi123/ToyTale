"use client";

import { AccountAddresses } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export default function Page() {
  return <AccountShell>{(p) => <AccountAddresses profile={p} />}</AccountShell>;
}
