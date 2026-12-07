import type { Metadata } from "next";
import { DELIVERY_OPTIONS, EXPRESS_CITIES, PAYMENT_METHODS, STORE } from "@/data/store";
import { formatPKR } from "@/lib/format";
import { PolicyPage } from "@/components/shop/PolicyPage";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Shipping & delivery",
  description: "Delivery options, charges and times across Pakistan, and how cash on delivery and bank transfer work.",
  alternates: { canonical: "/shipping" },
};

export default function Page() {
  const [standard, express] = DELIVERY_OPTIONS;
  return (
    <PolicyPage
      crumb="Shipping & delivery"
      eyebrow="Delivery"
      title="Shipping & delivery"
      intro="What delivery costs, how long it takes and how you pay."
      sections={[
        {
          id: "options",
          title: "Delivery options",
          body: (
            <>
              <p>We deliver across Pakistan with a courier. Choose an option at checkout.</p>
              <ul>
                <li>
                  <strong>{standard.label}:</strong> {standard.eta}. {formatPKR(standard.fee)}, or free on orders of {formatPKR(STORE.freeShippingThreshold)} or more.
                </li>
                <li>
                  <strong>{express.label}:</strong> {express.eta}. {formatPKR(express.fee)}. Available in {EXPRESS_CITIES.join(", ")}.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "times",
          title: "Processing and delivery times",
          body: (
            <p>
              We confirm and pack orders during working days ({STORE.hours}). Delivery times start once your order is packed. Remote areas can take a little longer, and public holidays and weather can delay couriers. You can follow your parcel on the{" "}
              <TLink href="/track-order">track order page</TLink>.
            </p>
          ),
        },
        {
          id: "payment",
          title: "Paying for your order",
          body: (
            <ul>
              {PAYMENT_METHODS.map((m) => (
                <li key={m.id}>
                  <strong>{m.label}:</strong> {m.blurb} {m.detail}
                </li>
              ))}
            </ul>
          ),
        },
        {
          id: "receiving",
          title: "When your parcel arrives",
          body: (
            <p>
              Please check the parcel before accepting it. If the box is badly damaged, tell the courier and <TLink href="/contact">contact us</TLink> straight away, with photos if you can. Our <TLink href="/returns">returns policy</TLink> explains the rest.
            </p>
          ),
        },
      ]}
    />
  );
}
