"use client";

import { use } from "react";
import { AccountOrderDetail } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AccountShell>{(p) => <AccountOrderDetail profile={p} id={id} />}</AccountShell>;
}
