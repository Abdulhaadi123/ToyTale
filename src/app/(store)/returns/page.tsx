import type { Metadata } from "next";
import { isBackendConfigured } from "@/server/firebase/config";
import { policiesNeedReview } from "@/data/settings";
import { getSettings } from "@/server/settings";
import { PolicyPage } from "@/components/shop/PolicyPage";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Returns & refunds",
  description: "How to return a toy or ask for a refund, and what we can and cannot take back.",
  alternates: { canonical: "/returns" },
};

export default async function Page() {
  const settings = await getSettings();
  return (
    <PolicyPage
      sample={policiesNeedReview(settings, isBackendConfigured())}
      live={isBackendConfigured()}
      crumb="Returns & refunds"
      eyebrow="Returns"
      title="Returns & refunds"
      intro="If a toy is not right, here is what happens."
      sections={[
        {
          id: "window",
          title: `${settings.returnWindowDays}-day returns`,
          body: (
            <p>
              You can return a toy within {settings.returnWindowDays} days of delivery if it is unused and in its original box with all its parts. Please <TLink href="/contact">contact us</TLink> first so we can confirm the return and tell you where to send it.
            </p>
          ),
        },
        {
          id: "not-returnable",
          title: "What we cannot take back",
          body: (
            <ul>
              <li>Toys that have been used, damaged by the customer or are missing parts.</li>
              <li>Items without their original packaging.</li>
              <li>Consumables from science and art kits once opened.</li>
              <li>Gift cards or personalised items, if we sell them.</li>
            </ul>
          ),
        },
        {
          id: "damaged",
          title: "Damaged, faulty or wrong items",
          body: <p>If your toy arrives damaged, faulty or not what you ordered, tell us within {settings.returnWindowDays} days with a photo. We will replace it or refund it, and we cover the return delivery.</p>,
        },
        {
          id: "refunds",
          title: "Refunds",
          body: (
            <>
              <p>Once we have received and checked the returned toy we will confirm your refund. Cash on delivery orders are refunded by bank transfer to an account you give us. Bank transfer orders are refunded to the account the payment came from.</p>
              <p>Delivery charges are refunded only if the item was faulty, damaged or wrong.</p>
            </>
          ),
        },
        {
          id: "cancel",
          title: "Cancelling before delivery",
          body: <p>You can cancel an order online until it has been packed, from your account or the <TLink href="/track-order">track order</TLink> page. After that, please contact us.</p>,
        },
      ]}
    />
  );
}
