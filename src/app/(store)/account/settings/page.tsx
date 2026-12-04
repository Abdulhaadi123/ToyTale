"use client";

import { AccountSettings } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export default function Page() {
  return <AccountShell>{(p) => <AccountSettings profile={p} />}</AccountShell>;
}
