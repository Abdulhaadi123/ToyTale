import type { Metadata } from "next";
import { AdminProducts } from "@/components/admin/AdminProducts";

export const metadata: Metadata = { title: "Products" };

export default function Page() {
  return <AdminProducts />;
}
