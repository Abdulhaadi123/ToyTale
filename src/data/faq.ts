import { DELIVERY_OPTIONS, EXPRESS_CITIES, STORE } from "./store";

export interface FaqItem {
  q: string;
  a: string;
}
export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
const standard = DELIVERY_OPTIONS[0];
const express = DELIVERY_OPTIONS[1];

/**
 * Answers describe how the store is set up today (prices and policies come from src/data/store.ts, so
 * they never drift apart). The shop owner should review the policy wording before real orders are taken.
 */
export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: "Ordering & payment",
    items: [
      {
        q: "How do I place an order?",
        a: "Add toys to your cart, open the cart and press “Go to checkout”. Fill in your contact and delivery details, choose a payment method and place the order. You can check out as a guest, or log in to use saved addresses.",
      },
      {
        q: "Which payment methods can I use?",
        a: "Cash on delivery and bank transfer. We do not take card payments or use an online payment gateway at the moment.",
      },
      {
        q: "How does bank transfer work?",
        a: "Choose “Bank transfer” at checkout. You will see our account details and your order number to use as the reference. We confirm and pack the order once the transfer is received.",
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
      {
        q: "Where do you deliver?",
        a: "Across Pakistan. Express delivery is available in " + EXPRESS_CITIES.join(", ") + ".",
      },
      {
        q: "How long does delivery take?",
        a: `${standard.label} takes ${standard.eta}. ${express.label} takes ${express.eta} in the cities listed above.`,
      },
      {
        q: "How much is delivery?",
        a: `${standard.label} is ${rs(standard.fee)}, and free on orders of ${rs(STORE.freeShippingThreshold)} or more. ${express.label} is ${rs(express.fee)}.`,
      },
    ],
  },
  {
    title: "Returns & refunds",
    items: [
      {
        q: "What is the returns policy?",
        a: `Unused toys in their original box can be returned within ${STORE.returnWindowDays} days of delivery. Contact us first and we will explain the next steps. Read the full returns policy for details.`,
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
  {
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
