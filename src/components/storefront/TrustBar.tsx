import { Banknote, Landmark, RotateCcw, Truck } from "lucide-react";
import { STORE } from "@/data/store";
import { formatPKR } from "@/lib/format";

const ITEMS = [
  { icon: Truck, title: "Delivery across Pakistan", text: `Free over ${formatPKR(STORE.freeShippingThreshold)}` },
  { icon: Banknote, title: "Cash on delivery", text: "Pay when the parcel arrives" },
  { icon: Landmark, title: "Bank transfer", text: "Easy and clearly explained" },
  { icon: RotateCcw, title: `${STORE.returnWindowDays}-day returns`, text: "On unused toys in their box" },
] as const;

export function TrustBar() {
  return (
    <section className="bg-ink text-bone" aria-label="Why shop with us">
      <ul className="page-container grid grid-cols-2 gap-x-6 gap-y-7 py-8 lg:grid-cols-4">
        {ITEMS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-bone/12">
              <Icon className="h-6 w-6 text-mustard" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[0.95rem] font-bold leading-tight">{title}</span>
              <span className="mt-0.5 block text-sm text-bone/70">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
