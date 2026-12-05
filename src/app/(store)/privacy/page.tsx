import type { Metadata } from "next";
import { isBackendConfigured } from "@/server/firebase/config";
import { policiesNeedReview } from "@/data/settings";
import { getSettings } from "@/server/settings";
import { PolicyPage } from "@/components/shop/PolicyPage";
import { TLink } from "@/components/shell/Transition";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What information ToyTale handles, why, and the choices you have.",
  alternates: { canonical: "/privacy" },
};

export default async function Page() {
  const settings = await getSettings();
  const live = isBackendConfigured();
  return (
    <PolicyPage
      sample={policiesNeedReview(settings, isBackendConfigured())}
      live={isBackendConfigured()}
      crumb="Privacy policy"
      eyebrow="Your information"
      title="Privacy policy"
      intro="What we collect, why we collect it and what you can do about it."
      sections={[
        {
          id: "collect",
          title: "What we collect",
          body: (
            <ul>
              <li>
                <strong>Order details:</strong> your name, email, mobile number, delivery and billing addresses and what you ordered, so we can deliver and support your order.
              </li>
              <li>
                <strong>Account details:</strong> your name, email, phone and saved addresses, if you create an account.
              </li>
              <li>
                <strong>Messages:</strong> what you write in the contact form.
              </li>
              <li>
                <strong>Newsletter:</strong> your email address, if you sign up.
              </li>
              {live && (
                <li>
                  <strong>Searches:</strong> the words typed into the search box, counted together with everyone else&rsquo;s so we can see which toys people look for. Nothing about who searched is kept.
                </li>
              )}
            </ul>
          ),
        },
        {
          id: "browser",
          title: "What is kept in your browser",
          body: (
            <p>
              {live
                ? "This site remembers your cart, wishlist, comparison list and recently viewed toys in your browser’s local storage, so they are still there when you come back. If you are signed in, your wishlist is also saved with your account. We use one login cookie to keep you signed in, and no other cookies. You can clear your browser data at any time from your browser settings. We do not run advertising or analytics trackers at the moment."
                : "This site remembers your cart, wishlist, comparison list, recently viewed toys and, in the demo, your account and orders, using your browser’s local storage. It never leaves your device unless a connected service is added later. You can clear it at any time from your browser settings. We do not run advertising or analytics trackers at the moment."}
            </p>
          ),
        },
        {
          id: "use",
          title: "How we use it",
          body: (
            <ul>
              <li>To process, deliver and support orders.</li>
              <li>To answer your messages.</li>
              <li>To send newsletters, only if you asked for them. You can unsubscribe at any time.</li>
            </ul>
          ),
        },
        {
          id: "sharing",
          title: "Who we share it with",
          body: (
            <p>
              {live
                ? "We keep account and order information in a database run by Google (Firebase), which stores it on our behalf. We share only what is needed with the courier delivering your order and, if payment services are connected later, with those providers. We do not sell your information."
                : "We share only what is needed with the courier delivering your order and, once bank or payment services are connected, with those providers. We do not sell your information."}
            </p>
          ),
        },
        {
          id: "choices",
          title: "Your choices",
          body: (
            <p>
              You can ask to see, correct or delete your information, or leave the newsletter, by writing to <a href={`mailto:${settings.email}`}>{settings.email}</a> or through the <TLink href="/contact">contact page</TLink>. Logged-in customers can edit or delete their account in settings.
            </p>
          ),
        },
        {
          id: "children",
          title: "Children",
          body: <p>ToyTale is for parents and carers. We do not knowingly collect information from children.</p>,
        },
      ]}
    />
  );
}
