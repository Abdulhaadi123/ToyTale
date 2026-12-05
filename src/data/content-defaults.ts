import type { FaqGroup, PolicyContent, PolicyId, SiteContent } from "./content";

/**
 * The wording that ships with the shop. It is what every page shows until the owner saves their own text in the admin
 * (Pages & text), and what "Reset to the original text" goes back to. Words in {{double curly brackets}} are filled in
 * from the store settings (see contentTokens in src/data/content.ts).
 *
 * `live` is true when the shop runs on Firebase (real accounts and orders); the demo explains that it is a demonstration.
 * The shop owner should review the policy wording before real orders are taken.
 */

function faqDefaults(live: boolean): FaqGroup[] {
  return [
    {
      title: "Ordering & payment",
      items: [
        {
          q: "How do I place an order?",
          a: "Add toys to your cart, open the cart and press “Go to checkout”. Fill in your contact and delivery details, choose a payment method and place the order. You can check out as a guest, or log in to use saved addresses.",
        },
        {
          q: "Which payment methods can I use?",
          a: "We accept {{paymentNames}}. We do not take card payments or use an online payment gateway at the moment.",
        },
        { q: "How does bank transfer work?", a: "{{bankTransferHow}}" },
        {
          q: "Can I use a coupon?",
          a: "Yes. Enter the code in your cart or at checkout. Each coupon has its own conditions, such as a minimum order, and the cart tells you straight away if a code cannot be used.",
        },
        {
          q: "Can I cancel or change an order?",
          a: "You can cancel an order online until it has been packed, from your account or the order tracking page. After that, please contact us and we will do our best to help.",
        },
        {
          q: "How do I track my order?",
          a: "Open Track order, then enter your order number with the email or mobile number you used at checkout. Logged-in customers can also see every order in their account.",
        },
      ],
    },
    {
      title: "Delivery",
      items: [
        { q: "Where do you deliver?", a: "Across Pakistan. {{expressAvailability}}" },
        { q: "How long does delivery take?", a: "{{deliveryTimes}}" },
        { q: "How much is delivery?", a: "{{deliveryPrices}}" },
      ],
    },
    {
      title: "Returns & refunds",
      items: [
        {
          q: "What is the returns policy?",
          a: "Unused toys in their original box can be returned within {{returnDays}} days of delivery. Contact us first and we will explain the next steps. Read the full [returns policy](/returns) for details.",
        },
        {
          q: "What if my toy arrives damaged or wrong?",
          a: "Please tell us as soon as possible, ideally with a photo of the parcel and the toy. We will replace it or refund it.",
        },
      ],
    },
    {
      title: "The toys",
      items: [
        {
          q: "What do the age ranges mean?",
          a: "Every toy shows the age range it is meant for. Ages are guidance, and you know your child best. Always supervise play, especially with small parts, and keep packaging away from babies.",
        },
        {
          q: "How do you talk about materials and safety?",
          a: "Each toy page lists its materials plainly. We do not print certifications, test results or safety marks unless we hold the paperwork. When we do, they will appear on that toy's page.",
        },
        {
          q: "What does “makes room for” mean on a toy page?",
          a: "It lists the skills a toy invites a child to practise, such as fine motor skills or problem solving. These are ideas about play, not promises about what any child will learn.",
        },
      ],
    },
    live
      ? {
          title: "Your account & privacy",
          items: [
            {
              q: "Do I need an account to order?",
              a: "No. You can check out as a guest and follow the order with its number and your phone number or email. An account saves your addresses, keeps your orders and wishlist in one place and makes the next order quicker.",
            },
            {
              q: "How do you keep my account safe?",
              a: "Your password is checked by Google's Firebase sign-in service, so we never see or store it. If you forget it, use “Forgot password” and we email you a reset link.",
            },
            {
              q: "Can I delete my account?",
              a: "Yes, in your account settings. Your profile and saved addresses are removed. Orders you have already placed are kept for our sales records.",
            },
          ],
        }
      : {
          title: "About this demo",
          items: [
            {
              q: "Is this a live store?",
              a: "This is a demonstration storefront. Products, prices, reviews and orders are sample data. Your cart, wishlist, account and orders are saved only in your browser, and nobody receives them. No payment is taken.",
            },
            {
              q: "Are the pictures real?",
              a: "A few toys are photographed. Most products in the demo catalogue use drawn illustrations as placeholders until real photographs are added.",
            },
            {
              q: "Are the reviews and testimonials real?",
              a: "No. They are sample reviews written to show how the layout works, and each one is labelled as a sample.",
            },
          ],
        },
  ];
}

const POLICY_DEFAULTS = (live: boolean): Record<PolicyId, PolicyContent> => ({
  shipping: {
    intro: "What delivery costs, how long it takes and how you pay.",
    sections: [
      {
        id: "options",
        title: "Delivery options",
        body: "We deliver across Pakistan with a courier. Choose an option at checkout.\n\n{{deliveryList}}",
      },
      {
        id: "times",
        title: "Processing and delivery times",
        body: "We confirm and pack orders during working days ({{hours}}). Delivery times start once your order is packed. Remote areas can take a little longer, and public holidays and weather can delay couriers. You can follow your parcel on the [track order page](/track-order).",
      },
      { id: "payment", title: "Paying for your order", body: "{{paymentList}}" },
      {
        id: "receiving",
        title: "When your parcel arrives",
        body: "Please check the parcel before accepting it. If the box is badly damaged, tell the courier and [contact us](/contact) straight away, with photos if you can. Our [returns policy](/returns) explains the rest.",
      },
    ],
  },
  returns: {
    intro: "If a toy is not right, here is what happens.",
    sections: [
      {
        id: "window",
        title: "{{returnDays}}-day returns",
        body: "You can return a toy within {{returnDays}} days of delivery if it is unused and in its original box with all its parts. Please [contact us](/contact) first so we can confirm the return and tell you where to send it.",
      },
      {
        id: "not-returnable",
        title: "What we cannot take back",
        body: "- Toys that have been used, damaged by the customer or are missing parts.\n- Items without their original packaging.\n- Consumables from science and art kits once opened.\n- Gift cards or personalised items, if we sell them.",
      },
      {
        id: "damaged",
        title: "Damaged, faulty or wrong items",
        body: "If your toy arrives damaged, faulty or not what you ordered, tell us within {{returnDays}} days with a photo. We will replace it or refund it, and we cover the return delivery.",
      },
      {
        id: "refunds",
        title: "Refunds",
        body: "Once we have received and checked the returned toy we will confirm your refund. Cash on delivery orders are refunded by bank transfer to an account you give us. Bank transfer orders are refunded to the account the payment came from.\n\nDelivery charges are refunded only if the item was faulty, damaged or wrong.",
      },
      {
        id: "cancel",
        title: "Cancelling before delivery",
        body: "You can cancel an order online until it has been packed, from your account or the [track order](/track-order) page. After that, please contact us.",
      },
    ],
  },
  privacy: {
    intro: "What we collect, why we collect it and what you can do about it.",
    sections: [
      {
        id: "collect",
        title: "What we collect",
        body: [
          "- **Order details:** your name, email, mobile number, delivery and billing addresses and what you ordered, so we can deliver and support your order.",
          "- **Account details:** your name, email, phone and saved addresses, if you create an account.",
          "- **Messages:** what you write in the contact form.",
          "- **Newsletter:** your email address, if you sign up.",
          ...(live ? ["- **Searches:** the words typed into the search box, counted together with everyone else’s so we can see which toys people look for. Nothing about who searched is kept."] : []),
        ].join("\n"),
      },
      {
        id: "browser",
        title: "What is kept in your browser",
        body: live
          ? "This site remembers your cart, wishlist, comparison list and recently viewed toys in your browser’s local storage, so they are still there when you come back. If you are signed in, your wishlist is also saved with your account. We use one login cookie to keep you signed in, and no other cookies. You can clear your browser data at any time from your browser settings. We do not run advertising or analytics trackers at the moment."
          : "This site remembers your cart, wishlist, comparison list, recently viewed toys and, in the demo, your account and orders, using your browser’s local storage. It never leaves your device unless a connected service is added later. You can clear it at any time from your browser settings. We do not run advertising or analytics trackers at the moment.",
      },
      {
        id: "use",
        title: "How we use it",
        body: "- To process, deliver and support orders.\n- To answer your messages.\n- To send newsletters, only if you asked for them. You can unsubscribe at any time.",
      },
      {
        id: "sharing",
        title: "Who we share it with",
        body: live
          ? "We keep account and order information in a database run by Google (Firebase), which stores it on our behalf. We share only what is needed with the courier delivering your order and, if payment services are connected later, with those providers. We do not sell your information."
          : "We share only what is needed with the courier delivering your order and, once bank or payment services are connected, with those providers. We do not sell your information.",
      },
      {
        id: "choices",
        title: "Your choices",
        body: "You can ask to see, correct or delete your information, or leave the newsletter, by writing to [{{email}}](mailto:{{email}}) or through the [contact page](/contact). Logged-in customers can edit or delete their account in settings.",
      },
      {
        id: "children",
        title: "Children",
        body: "{{storeName}} is for parents and carers. We do not knowingly collect information from children.",
      },
    ],
  },
  terms: {
    intro: "The rules for using the site and buying from us, in plain words.",
    sections: [
      {
        id: "orders",
        title: "Orders",
        body: "When you place an order we send you an order number. An order is accepted once we confirm it. We may decline or cancel an order, for example if an item is out of stock or the details look wrong, and we will tell you if we do.",
      },
      {
        id: "prices",
        title: "Prices and payment",
        body: "All prices are in Pakistani rupees (PKR) and include applicable taxes unless stated. Delivery charges are shown before you place your order. You can pay by {{paymentNamesOr}}. We may correct pricing mistakes before confirming an order.",
      },
      {
        id: "delivery",
        title: "Delivery",
        body: "Delivery times are estimates. See [shipping & delivery](/shipping) for charges and times. Risk passes to you when the parcel is delivered.",
      },
      {
        id: "returns",
        title: "Returns",
        body: "Our [returns policy](/returns) allows returns of unused toys within {{returnDays}} days of delivery. It does not limit any rights you have under the law.",
      },
      {
        id: "safety",
        title: "Age guidance and safety",
        body: "The age shown on a toy is guidance. Adults must supervise play, especially with small parts, and decide what is suitable for their child.",
      },
      {
        id: "content",
        title: "Product information and reviews",
        body: "We take care to describe products accurately, but pictures, colours and specifications can differ slightly from the toy you receive. Reviews reflect the views of their authors.",
      },
      {
        id: "liability",
        title: "Liability",
        body: "Nothing in these terms excludes liability that cannot be excluded by law. Otherwise, our liability for an order is limited to the price you paid for it.",
      },
      {
        id: "contact",
        title: "Contact",
        body: "Questions about these terms? Write to [{{email}}](mailto:{{email}}) or use the [contact page](/contact).",
      },
    ],
  },
});

/** The shop's own wording, before the owner changes anything. */
export function defaultContent(live: boolean): SiteContent {
  return {
    hero: {
      eyebrow: "Educational toys · delivered across Pakistan",
      title: "Toys that make children curious.",
      subtitle: "Educational, STEM, Montessori and wooden toys for ages 0 to 14. Cash on delivery{{freeOverClause}}.",
      primaryLabel: "Shop all toys",
      primaryHref: "/shop",
      secondaryLabel: "Shop by age",
      chips: ["Cash on delivery", "Delivery across Pakistan", "{{returnDays}}-day returns"],
      picks: ["rainbow-stacker", "gear-builder-lab", "solar-puzzle"],
    },
    featured: {
      eyebrow: "Staff favourites",
      title: "Toys worth the scroll",
      buttonLabel: "Shop everything",
      productIds: ["coding-floor-robot", "wooden-train-set", "magnetic-tiles-60", "first-microscope-set", "little-chef-kitchen", "rainbow-xylophone"],
    },
    links: {
      shop: [
        { label: "Shop all toys", href: "/shop" },
        { label: "New arrivals", href: "/shop?sort=newest" },
        { label: "Offers", href: "/shop?sale=1" },
        { label: "Collections", href: "/collections" },
        { label: "Gift sets", href: "/category/gifts-collections" },
      ],
      care: [
        { label: "Track your order", href: "/track-order" },
        { label: "Shipping & delivery", href: "/shipping" },
        { label: "Returns & refunds", href: "/returns" },
        { label: "FAQ", href: "/faq" },
        { label: "Contact us", href: "/contact" },
      ],
      company: [
        { label: "About us", href: "/about" },
        { label: "Our story", href: "/story" },
        { label: "The Play Room", href: "/world" },
        { label: "The Cast", href: "/characters" },
        { label: "Picture Book", href: "/gallery" },
        { label: "Play guides", href: "/stories" },
        { label: "My account", href: "/account" },
      ],
      popularSearches: ["Montessori", "STEM kits", "Building blocks", "Puzzles", "Baby toys", "Gift sets", "Remote control"],
      footerBlurb: "Educational, STEM, Montessori and wooden toys for ages 0 to 14, delivered across Pakistan. Pay by {{paymentNamesOr}}.",
    },
    faq: faqDefaults(live),
    policies: POLICY_DEFAULTS(live),
  };
}
