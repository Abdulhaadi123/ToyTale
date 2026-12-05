import type { Metadata } from "next";
import { AdminSearches } from "@/components/admin/AdminSearches";

export const metadata: Metadata = { title: "Searches" };

export default function Page() {
  return <AdminSearches />;
}
