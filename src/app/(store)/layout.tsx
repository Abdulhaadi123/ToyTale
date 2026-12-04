import type { ReactNode } from "react";
import { Shell } from "@/components/shell/Shell";

/** Everything the shopper sees: header, footer, cart and the story pages share this shell. */
export default function StoreLayout({ children }: { children: ReactNode }) {
  return <Shell>{children}</Shell>;
}
