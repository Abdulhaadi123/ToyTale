import type { Metadata } from "next";
import { isBackendConfigured } from "@/server/firebase/config";
import { policiesNeedReview } from "@/data/settings";
import { getSettings } from "@/server/settings";
import { PolicyPage } from "@/components/shop/PolicyPage";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Terms & conditions",
  description: "The terms that apply when you use ToyTale and place an order.",
  alternates: { canonical: "/terms" },
};

export default async function Page() {
  const settings = await getSettings();
  return (
    <PolicyPage
      sample={policiesNeedReview(settings, isBackendConfigured())}
      live={isBackendConfigured()}
      crumb="Terms & conditions"
      eyebrow="The small print"
      title="Terms & conditions"
      intro="The rules for using the site and buying from us, in plain words."
      sections={[
        {
          id: "orders",
          title: "Orders",
          body: <p>When you place an order we send you an order number. An order is accepted once we confirm it. We may decline or cancel an order, for example if an item is out of stock or the details look wrong, and we will tell you if we do.</p>,
        },
        {
          id: "prices",
          title: "Prices and payment",
          body: <p>All prices are in Pakistani rupees (PKR) and include applicable taxes unless stated. Delivery charges are shown before you place your order. You can pay by cash on delivery or bank transfer. We may correct pricing mistakes before confirming an order.</p>,
        },
        {
          id: "delivery",
          title: "Delivery",
          body: (
            <p>
              Delivery times are estimates. See <TLink href="/shipping">shipping &amp; delivery</TLink> for charges and times. Risk passes to you when the parcel is delivered.
            </p>
          ),
        },
        {
          id: "returns",
          title: "Returns",
          body: (
            <p>
              Our <TLink href="/returns">returns policy</TLink> allows returns of unused toys within {settings.returnWindowDays} days of delivery. It does not limit any rights you have under the law.
            </p>
          ),
        },
        {
          id: "safety",
          title: "Age guidance and safety",
          body: <p>The age shown on a toy is guidance. Adults must supervise play, especially with small parts, and decide what is suitable for their child.</p>,
        },
        {
          id: "content",
          title: "Product information and reviews",
          body: <p>We take care to describe products accurately, but pictures, colours and specifications can differ slightly from the toy you receive. Reviews reflect the views of their authors.</p>,
        },
        {
          id: "liability",
          title: "Liability",
          body: <p>Nothing in these terms excludes liability that cannot be excluded by law. Otherwise, our liability for an order is limited to the price you paid for it.</p>,
        },
        {
          id: "contact",
          title: "Contact",
          body: (
            <p>
              Questions about these terms? Write to <a href={`mailto:${settings.email}`}>{settings.email}</a> or use the <TLink href="/contact">contact page</TLink>.
            </p>
          ),
        },
      ]}
    />
  );
}
