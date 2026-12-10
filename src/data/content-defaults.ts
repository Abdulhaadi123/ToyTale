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
          a: "Add toys to your cart, open the cart and press “Go to checkout”. Fill in your contact and delivery details and place the order. You pay in cash when it arrives. You can check out as a guest, or log in to use saved addresses.",
        },
        {
          q: "How can I pay?",
          a: "We accept {{paymentNames}}: you pay the courier in cash when your order arrives, and you can check the parcel before paying. We do not take card or online payments at the moment.",
        },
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
        body: "We confirm and pack orders on working days. Delivery times start once your order is packed. Remote areas can take a little longer, and public holidays and weather can delay couriers. You can follow your parcel on the [track order page](/track-order).",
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
        body: "Once we have received and checked the returned toy we will confirm your refund. Cash on delivery orders are refunded to a bank account you give us.\n\nDelivery charges are refunded only if the item was faulty, damaged or wrong.",
      },
      {
        id: "cancel",
        title: "Cancelling before delivery",
        body: "You can cancel an order online until it has been packed, from your account or the [track order](/track-order) page. After that, please contact us.",
      },
    ],
  },
  privacy: {
    intro: "What we collect, why we collect it, who sees it and the choices you have. Last updated 10 December 2026.",
    sections: [
      {
        id: "who",
        title: "Who we are",
        body: "{{storeName}} is an online toy shop that delivers across Pakistan. This policy explains what personal information we handle when you visit this website, create an account or place an order. By using the site or placing an order you agree to it. If you do not agree, please do not use the site.",
      },
      {
        id: "collect",
        title: "What we collect",
        body: [
          "- **Order details:** your name, email, mobile number, delivery address, city, any note you add, and what you ordered. We need these to confirm, pack and deliver your order and to reach you about it.",
          "- **Account details:** your name, email, phone number and saved addresses, if you create an account. Your password is handled by our sign-in service and is stored in a protected form. We cannot read it.",
          "- **Messages:** the name, email and message you send us through the contact form or by email.",
          "- **Newsletter:** your email address, if you sign up.",
          "- **Reviews:** the rating, text and name you choose to show, if you write a review.",
          ...(live ? ["- **Searches:** the words typed into the search box, counted together with everyone else’s so we can see which toys people look for. We do not keep who searched."] : []),
          "- **Technical data:** like most websites, our hosting provider records basic technical information, such as your IP address, browser type and the pages requested. We use it to keep the site secure and working, not to build a profile of you.",
          "We do not ask for, and never store, a card number or bank account details. We take cash on delivery only.",
        ].join("\n"),
      },
      {
        id: "browser",
        title: "What is kept in your browser",
        body: live
          ? "This site remembers your cart, wishlist, comparison list and recently viewed toys in your browser’s local storage, so they are still there when you come back. If you are signed in, your wishlist is also saved with your account. We use one login cookie to keep you signed in and no other cookies. We do not run advertising or analytics trackers. You can clear your browser data at any time from your browser settings; your cart and lists will then be empty."
          : "This site remembers your cart, wishlist, comparison list, recently viewed toys and, in the demo, your account and orders, using your browser’s local storage. It never leaves your device unless a connected service is added later. You can clear it at any time from your browser settings. We do not run advertising or analytics trackers.",
      },
      {
        id: "tally",
        title: "Our voice assistant, Tally",
        body: "Tally runs in your browser and helps you find toys. What you type or say to Tally is not sent to our servers and we do not store it. If you speak to Tally, your browser’s own speech service turns your voice into text. Depending on your browser (for example Chrome), your device may send the audio to that browser’s provider to do this. We do not receive or record your voice. You can type to Tally instead, or turn the microphone off in your browser at any time.",
      },
      {
        id: "use",
        title: "How we use it",
        body: [
          "- To confirm, pack, deliver and support your orders, including calling or messaging you if the address or phone number needs checking.",
          "- To send order confirmations and updates by email.",
          "- To keep your account and sign you in.",
          "- To answer your messages and requests.",
          "- To send newsletters, only if you asked for them. Every newsletter has a way to unsubscribe.",
          "- To keep the site secure, prevent fake orders and misuse, and meet our legal duties.",
          "- To improve the shop, using combined figures such as which searches and toys are popular.",
        ].join("\n"),
      },
      {
        id: "sharing",
        title: "Who we share it with",
        body: live
          ? "We do not sell your information. We share only what is needed with companies that help us run the shop:\n\n- **Couriers:** your name, phone number and delivery address, so they can deliver your parcel.\n- **Google (Firebase):** keeps our database and sign-in for accounts and orders. Our data is stored on Google’s servers in Mumbai, India.\n- **Vercel:** hosts the website.\n- **Resend:** sends our emails, such as order confirmations. It receives your name, email address and the order summary.\n- **Cloudinary:** stores our product pictures. No customer information is sent to it.\n\nWe may also share information if the law requires it, or to protect our rights, our customers or the site against fraud or abuse."
          : "We do not sell your information. We share only what is needed with the courier delivering your order and, once other services are connected, with the companies that provide them. We may also share information if the law requires it.",
      },
      {
        id: "transfers",
        title: "Where your information is kept",
        body: "Some of the companies above run their servers outside Pakistan, for example in India and other countries. When your information is handled there it is protected by their security measures and their agreements with us. By using the site you accept this.",
      },
      {
        id: "keep",
        title: "How long we keep it",
        body: "We keep order records for as long as we need them to deliver, handle returns and complaints, and meet accounting and legal requirements. We keep your account until you delete it. We keep newsletter emails until you unsubscribe, and messages for as long as it takes to answer them and a reasonable time afterwards.",
      },
      {
        id: "security",
        title: "How we protect it",
        body: "The site uses an encrypted (HTTPS) connection. Only the people who run the shop can open the admin area, and access to the database is limited. No website can promise perfect security, so please choose a strong password and do not share it. If you think your account has been misused, [contact us](/contact) straight away.",
      },
      {
        id: "choices",
        title: "Your choices",
        body: "You can ask to see, correct or delete the information we hold about you, or leave the newsletter, by writing to {{contactWays}}. If you have an account, you can edit or delete it in your account settings. We may need to keep some order records after you delete your account, because the law or our accounts require it.",
      },
      {
        id: "children",
        title: "Children",
        body: "{{storeName}} is for parents and carers. We do not knowingly collect information from children. If you think a child has given us information, please [contact us](/contact) and we will delete it.",
      },
      {
        id: "links",
        title: "Other websites",
        body: "Our pages may link to other websites, such as our social media pages. We are not responsible for their privacy practices, so please read their policies.",
      },
      {
        id: "changes",
        title: "Changes to this policy",
        body: "We may update this policy from time to time. The latest version is always on this page, with the date at the top. If we make an important change, we will say so on the site.",
      },
      {
        id: "contact",
        title: "Contact",
        body: "Questions about your information? Write to {{contactWays}}.",
      },
    ],
  },
  terms: {
    intro: "The rules for using the site and buying from us, in plain words. Last updated 10 December 2026.",
    sections: [
      {
        id: "about",
        title: "About these terms",
        body: "These terms apply when you visit {{storeName}}, create an account or place an order. By using the site or ordering, you agree to them, together with our [privacy policy](/privacy), [shipping & delivery](/shipping) and [returns](/returns) pages. If you do not agree, please do not use the site. You must be at least 18 years old, or use the site with a parent or carer, to place an order.",
      },
      {
        id: "using",
        title: "Using the site",
        body: "Please use the site only for lawful purposes. You agree not to:\n\n- give false details, or use someone else’s name or phone number to place an order;\n- try to break, overload or get into parts of the site that are not meant for you;\n- copy product information or pictures in bulk, or use automated tools to collect them;\n- post anything abusive, misleading or unlawful.\n\nIf you have an account, keep your password private. You are responsible for what happens under your account. We may suspend or close an account, or refuse an order, if these rules are broken.",
      },
      {
        id: "orders",
        title: "Orders",
        body: "When you place an order we send you an order number. That is not yet acceptance. An order is accepted when we confirm it, which may include a call or message to check your address and phone number, so please give accurate details and answer when we contact you. We may decline or cancel an order, for example if an item is out of stock, a price or description is wrong, the details look incorrect, or we cannot reach you. If we do, we will tell you.",
      },
      {
        id: "prices",
        title: "Prices and payment",
        body: "All prices are in Pakistani rupees (PKR) and include applicable taxes unless stated. Delivery charges are shown before you place your order. You pay by {{paymentNamesOr}}: you pay the courier when your parcel arrives, so please keep the exact amount ready if you can. We may correct a pricing mistake before confirming an order. If the correct price is higher, we will ask whether you still want the toy.",
      },
      {
        id: "coupons",
        title: "Discount codes and offers",
        body: "A discount code works only as described when it is shown, and may have a minimum order, an end date or a limit on how often it can be used. A code has no cash value and cannot be added to an order after it is placed. We may withdraw an offer at any time, but not for an order that has already been confirmed with it.",
      },
      {
        id: "delivery",
        title: "Delivery",
        body: "Delivery times are estimates, not promises. See [shipping & delivery](/shipping) for charges and times. Please check the parcel before you accept it, as explained there. If a parcel cannot be delivered because the address is wrong or nobody answers, it is returned to us and we will try to reach you. Risk of loss passes to you when the parcel is delivered.",
      },
      {
        id: "returns",
        title: "Returns and cancellations",
        body: "Our [returns policy](/returns) allows returns of unused toys within {{returnDays}} days of delivery, in the conditions described there. You can cancel an order online until it has been packed. This does not limit any rights you have under the law.",
      },
      {
        id: "safety",
        title: "Age guidance and safety",
        body: "The age shown on a toy is guidance only. Adults must supervise play, especially with small parts, and decide what is suitable for their child. Keep packaging, plastic bags and small parts away from babies and young children.",
      },
      {
        id: "content",
        title: "Product information and reviews",
        body: "We take care to describe products accurately, but pictures, colours and specifications can differ slightly from the toy you receive, and product pictures may show the product only as an example. Reviews reflect the views of their authors, not ours. By posting a review you confirm that it is honest and your own, and you allow us to show it on the site. We may remove reviews that are abusive, unlawful or not about the product.",
      },
      {
        id: "ip",
        title: "Our content",
        body: "The site, its design, text and logo belong to {{storeName}} or are used with permission. Product names, brands and pictures belong to their owners. You may view and print pages for your own personal use, but you may not copy, sell or reuse them without our written permission.",
      },
      {
        id: "tally",
        title: "Tally, our voice assistant",
        body: "Tally is a helper that suggests toys and pages. It can make mistakes, so please check the price, age and details on the product page before you order.",
      },
      {
        id: "liability",
        title: "Liability",
        body: "Nothing in these terms excludes or limits liability that cannot be excluded or limited by law. Otherwise, our liability for an order is limited to the price you paid for it. We are not responsible for delays or failures caused by things outside our control, such as courier delays, strikes, floods, power or internet outages. We try to keep the site running, but we do not promise that it will always be available or free of errors.",
      },
      {
        id: "changes",
        title: "Changes to these terms",
        body: "We may update these terms from time to time. The version on this page when you place an order is the one that applies to that order.",
      },
      {
        id: "law",
        title: "Governing law",
        body: "These terms are governed by the laws of Pakistan. Any dispute that we cannot settle by talking to each other will be decided by the competent courts of Pakistan.",
      },
      {
        id: "contact",
        title: "Contact",
        body: "Questions about these terms? Write to {{contactWays}}.",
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
        { label: "My account", href: "/account" },
      ],
      popularSearches: ["Montessori", "STEM kits", "Building blocks", "Puzzles", "Baby toys", "Gift sets", "Remote control"],
      footerBlurb: "Educational, STEM, Montessori and wooden toys for ages 0 to 14, delivered across Pakistan. Pay by {{paymentNamesOr}}.",
    },
    faq: faqDefaults(live),
    policies: POLICY_DEFAULTS(live),
  };
}
