import { Banknote, RotateCcw, Truck } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { getSettings } from "@/server/settings";

export async function TrustBar() {
  const settings = await getSettings();
  const ITEMS = [
    { icon: Truck, title: "Delivery across Pakistan", text: settings.freeShippingThreshold > 0 ? `Free over ${formatPKR(settings.freeShippingThreshold)}` : "Right to your door" },
    { icon: Banknote, title: "Cash on delivery", text: "Pay when the parcel arrives" },
    { icon: RotateCcw, title: `${settings.returnWindowDays}-day returns`, text: "On unused toys in their box" },
  ];
  return (
    <section className="bg-ink text-bone" aria-label="Why shop with us">
      <ul className="page-container grid grid-cols-2 gap-x-6 gap-y-7 py-8 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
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
