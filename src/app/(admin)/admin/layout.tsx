import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminNoAccess } from "@/components/admin/AdminNoAccess";
import { AdminShell } from "@/components/admin/AdminShell";
import { isBackendConfigured } from "@/server/firebase/config";
import { currentUser } from "@/server/session";

// The sign-in check below must run on every request, never be baked into a prerendered page.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · ToyTale admin" },
  robots: { index: false, follow: false },
};

/**
 * With Firebase on, only a signed-in admin gets in (an allow-listed, verified email). Everyone else is sent to log in
 * or told this area is not for them. Without Firebase it stays the open demo.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (isBackendConfigured()) {
    const user = await currentUser({ checkRevoked: true });
    if (!user) redirect("/login?next=/admin");
    if (user.role !== "admin") return <AdminNoAccess email={user.email} verified={user.emailVerified} />;
  }
  return <AdminShell>{children}</AdminShell>;
}
