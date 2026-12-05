import type { Metadata } from "next";
import { AdminCollections } from "@/components/admin/AdminCollections";

export const metadata: Metadata = { title: "Collections" };

export default function Page() {
  return <AdminCollections />;
}
