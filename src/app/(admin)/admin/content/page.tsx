import type { Metadata } from "next";
import { AdminContent } from "@/components/admin/AdminContent";

export const metadata: Metadata = { title: "Pages & text" };

export default function Page() {
  return <AdminContent />;
}
