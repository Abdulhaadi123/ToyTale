import type { Metadata } from "next";
import { AdminReviews } from "@/components/admin/AdminReviews";

export const metadata: Metadata = { title: "Reviews" };

export default function Page() {
  return <AdminReviews />;
}
