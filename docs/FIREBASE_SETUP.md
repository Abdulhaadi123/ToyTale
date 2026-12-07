# Firebase setup guide

This guide switches ToyTale from the demo (everything saved in each visitor's browser) to a **real shop**: customer
accounts, orders, stock, coupons, reviews, messages and the admin panel, all stored in your own Firebase project.

You do **not** need to write any code. It takes about 30 minutes, and every step below is a click or a copy and paste.

> **Nothing here changes the site until you add the three variables in Part B.** Until then it keeps running as the demo.

---

## What you get

| Area | With Firebase on |
| --- | --- |
| Customers | Sign up and log in with email and password. Saved addresses, order history and wishlist follow the account to any device. Password-reset and "verify your email" emails are sent by Firebase. |
| Checkout | Guests can still check out without an account. Prices, delivery fees, coupons and stock are decided by the server, so nobody can change them from their browser. Stock can never be oversold. |
| Orders | Real order numbers (TT-100241, TT-100242 …), tracking by number plus email or phone, customer cancellation until the order is packed (stock goes back on the shelf). |
| Admin (`/admin`) | Only you can enter. Products (add, edit, hide, delete, photos), inventory, **categories** and **collections** (add your own, rename, pick the toys, reorder, switch off or delete), orders, customers, coupons, reviews, contact messages, newsletter list, **Searches** (what visitors typed into the search box, and which searches found nothing), **Pages & text** (the home page opening, FAQ, shipping/returns/privacy/terms pages, footer links and search suggestions) and store settings (including your social profile links). Every change is live straight away. |
| Reviews | Customers write reviews, you approve them, star ratings are worked out from the approved ones. |
| Contact form and newsletter | Saved for you in the admin (Messages, and the list under Customers). |
| Searches | The words visitors search for are counted (nothing about the visitor is kept) and shown in Admin → Searches, with the ones that found nothing, so you know which toys to add. |
| Page text | Admin → Pages & text. Words in double curly brackets, like `{{returnDays}}`, fill themselves in from your Settings. Each part can go back to the original text. |

### What the admin cannot change (yet)

Everything a shop owner changes day to day is in the admin. These parts are still written in the code, because they are
design and storytelling rather than shop content, and changing them needs a developer:

* The **About**, **Our story**, **The Cast**, **The Play Room** and **Picture Book** pages (their words, drawings and 3D scenes).
* The **play guides** under Stories (the articles).
* The layout, animations and 3D scenes of every page, and the drawn pictures used for categories and collections
  (you choose from the pictures that exist; new pictures need a developer).
* The wording of the cart, checkout, account and tracking screens.

**Payment:** cash on delivery and bank transfer only. There is no card or wallet payment yet: that needs a payment
provider account (for example JazzCash, Easypaisa, PayFast or Safepay in Pakistan) and a small integration.

## What you need

* A Google account (it will own the data).
* Your Vercel project (this site is already deployed there).
* About 30 minutes.
* Optional: a card for Google's pay-as-you-go plan, **only** if you want to upload product photos (Part D).

---

## Part A: Create the Firebase project

1. Open <https://console.firebase.google.com> and sign in.
2. Click **Create a project** (or **Add project**). Name it `toytale` (Firebase adds its own ending to make the id unique).
3. When it asks about **Google Analytics**, switch it **off** (you do not need it) and click **Create project**. Wait for it to finish and click **Continue**.

### A1. Turn on login

1. In the left menu open **Build → Authentication** and click **Get started**.
2. Open the **Sign-in method** tab, click **Email/Password**, switch on the **first** toggle (*Email/Password*, **not** "Email link") and click **Save**.

### A2. Create the database

1. Open **Build → Firestore Database** and click **Create database**.
2. **Location:** choose **asia-south1 (Mumbai)**. It is the closest to Pakistan. **You cannot change this later.**
3. Choose **Start in production mode** and click **Create**.
4. Open the **Rules** tab, delete everything in the box and paste the contents of the file `firestore.rules` from this project, then click **Publish**.
   These rules say "nobody's browser may read or write the database directly". Only your website's server can. This is what keeps orders, prices and customer data safe.

---

## Part B: Connect the website

You will copy three things from Firebase into Vercel.

### B1. The service-account key (the website's key to the database)

1. In Firebase, click the **gear icon** next to *Project Overview* and choose **Project settings**.
2. Open the **Service accounts** tab and click **Generate new private key**, then **Generate key**. A `.json` file downloads.
3. **Treat this file like a password.** Anyone who has it can read and change your whole shop. Never email it, never put it in the code, never paste it into a chat.
4. Turn the file into one line of text (this avoids copy and paste problems):
   * **Mac or Linux:** open Terminal and run `base64 -i path/to/the-file.json | tr -d '\n'` (on Linux you can also use `base64 -w0 path/to/the-file.json`). Copy what it prints.
   * **Windows (PowerShell):** run `[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\the-file.json"))` and copy what it prints.
   * Or, if you prefer, open the file and copy **all** of its text.

### B2. The Web API key

1. Still in **Project settings**, open the **General** tab.
2. Copy the **Web API Key** (under *Your project*). It is not a secret. The website needs it to check passwords.
3. If you cannot see one: scroll to *Your apps*, click the **`</>`** (web) icon, give the app any name, click **Register app**. The `apiKey` value shown is the one to copy. You can close the dialog afterwards.

### B3. Add the variables in Vercel

1. Open your project in Vercel, then **Settings → Environment Variables**.
2. Add these, ticking **Production** and **Preview** for each:

   | Name | Value |
   | --- | --- |
   | `FIREBASE_SERVICE_ACCOUNT` | The one line from B1 (or the whole JSON). |
   | `FIREBASE_API_KEY` | The Web API key from B2. |
   | `ADMIN_EMAILS` | Your email address. Several people: separate with commas, no spaces. |

3. Go to **Deployments**, open the **⋯** menu on the latest deployment and click **Redeploy**.
   (Vercel only reads new variables when a site is built again.)

---

## Part C: First run

1. Open your site and click **Register**. Use **the same email address you put in `ADMIN_EMAILS`**.
2. Firebase emails you a link: *"Verify your email"*. Check the spam folder too. Click it. (Only a **verified** address can open the admin.)
3. Log in. You will see an **Admin** link in your account menu, or go straight to `/admin`.
4. **Admin → Products → Import the starter toys.** This copies the 97 starter toys and the 4 starter coupons into your database, and saves the default store settings. It is safe to click again: it never undoes edits you made.
   Want a clean start with no sample toys? In the **Which toys?** box choose **A clean start: only the 6 story toys** first. That copies just the six toys the site's story pages need (they have to exist), no sample coupons and no made-up star ratings, and saves the default store settings. You then add your own toys under Admin → Products. You can still add the other 91 starter toys later by choosing **All 97 starter toys** and clicking again.
5. **Admin → Settings.** Replace the sample details with your own:
   * contact email, WhatsApp number (digits with country code, e.g. `923001234567`), opening hours,
   * delivery fees, the free-delivery limit, return window, express cities,
   * **bank account details.** Until you enter real ones, bank transfer is hidden at checkout so nobody is shown a made-up account.
6. Look through the toys: change prices and stock, hide what you do not sell, add your own.
7. **Place a test order** from the shop (cash on delivery), move it through the steps in **Admin → Orders**, then cancel it and watch the stock come back.
8. When you are ready to open to customers: **Admin → Settings → Remove the sample content.** That removes the made-up star ratings, sample reviews and sample testimonials. Real customer reviews are never touched.

### What was *not* copied over

* The demo's pretend orders and customers (38 of them). A real shop starts with none.
* Anything saved in visitors' own browsers (carts, wishlists, the old browser-only accounts). It stays on their device. People simply register again; their wishlist is merged into the new account the first time they log in.
* The 9 photographed toys keep their pictures from the site's `/images` folder. Other toys use illustrations until you upload photos (Part D).

---

## Part D: Optional extras

### Product photos (needs Google's pay-as-you-go plan)

Firebase asks you to move the project to the **Blaze (pay as you go)** plan before it lets you use **Cloud Storage**; the free Spark plan no longer includes it. Blaze has no separate monthly fee: you pay for usage above the no-cost amounts. Firebase's no-cost ("Always Free") Cloud Storage amounts apply only to buckets in **us-central1, us-east1 and us-west1**. A bucket in any other region, such as Mumbai (asia-south1), is billed from the first byte, so check Google's current Cloud Storage prices before you choose. Please add a **budget alert** (Google Cloud console → Billing → Budgets & alerts) so you are warned if the bill ever grows.

1. In Firebase open **Build → Storage → Get started**, accept the upgrade prompt, choose the bucket location if the wizard offers one (one of the three US regions above for the no-cost amounts, or the database's region to keep photos close to your shoppers), and finish the wizard.
2. Open the **Rules** tab and paste the contents of `storage.rules` from this project (it refuses all direct access; the website uploads through its own server). Publish.
3. Copy the **bucket name** shown at the top of the Storage page (for example `toytale-ab12c.firebasestorage.app`, **without** `gs://`).
4. In Vercel add `FIREBASE_STORAGE_BUCKET` with that name (Production and Preview) and **redeploy**.
5. In **Admin → Products**, open a toy and use **Upload a photo**. Pictures are shrunk in your browser before upload, so even big phone photos work.

Without a bucket the upload button is switched off and toys simply use illustrations. Nothing else depends on it.

### Be told about new orders

Set `ORDER_WEBHOOK_URL` in Vercel to the address of a webhook, and every new order is posted there as JSON, with a ready-made text line (`text`) that Slack-style tools show directly.
Zapier, Make, Pabbly, n8n, a Telegram or WhatsApp bot, or an email service can turn it into a message to you.
If you do nothing, new orders still appear in **Admin → Orders** and on the **Overview**.

### Contact form webhook

The contact form always saves messages in **Admin → Messages**. If you also want a copy sent elsewhere, set `CONTACT_WEBHOOK_URL` (it receives `{ name, email, topic, message }`).

### Let the database clean up after itself (recommended)

The site keeps short-lived counters (to stop people hammering the login or order forms). A one-time setting deletes old ones automatically:
open the **Time-to-live (TTL)** settings of Firestore (in the Firebase console under **Firestore Database**, or in the Google Cloud console under **Firestore → Time-to-live**), click **Create policy**, and enter collection group `rateLimits` and timestamp field `expiresAt`.

### Emails that Firebase sends

Verification and password-reset emails come from Firebase (`noreply@<your-project>.firebaseapp.com`). You can change the wording, sender name and language under **Authentication → Templates**. If a customer says they did not get one, ask them to check spam.

### A custom domain

Add the domain in Vercel (Settings → Domains) and set `NEXT_PUBLIC_SITE_URL` to it (for example `https://www.your-shop.pk`). Firebase itself needs no change.

---

## Reference

### All the variables

Everything is optional; with none set the site is the demo.

| Name | What it is |
| --- | --- |
| `FIREBASE_SERVICE_ACCOUNT` | The service-account key (JSON, or the same JSON base64-encoded). **Secret.** |
| `FIREBASE_API_KEY` | The project's Web API key. |
| `ADMIN_EMAILS` | Emails allowed into `/admin` (comma-separated, must be verified). |
| `FIREBASE_STORAGE_BUCKET` | Turns on photo upload. |
| `ORDER_WEBHOOK_URL` | Receives every new order (JSON). |
| `CONTACT_WEBHOOK_URL` | Receives every contact message (JSON). |
| `SESSION_DAYS` | How long a login lasts, 1 to 14 days (default 14). |
| `NEXT_PUBLIC_SITE_URL` | Your public address (sitemap, share links). |

Instead of `FIREBASE_SERVICE_ACCOUNT` you may set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` separately.

### Where things are stored

| Collection | Holds |
| --- | --- |
| `products` | The catalogue (stock and prices live here). |
| `orders` | Every order. Kept even if the customer deletes their account (you need your sales records). |
| `users` | Profiles, saved addresses and wishlist (one per login). |
| `coupons` | Discount codes with their rules and how often they were used. |
| `settings` | Your store settings (one document, `store`). |
| `reviews`, `messages`, `newsletter` | Customer reviews, contact messages and the mailing list. |
| `categories` | The categories you added or edited, and their order (`_order`). The 20 that come with the shop are not stored until you change one. |
| `collections` | The collections you added or edited (a name, a few words, a picture and the toys in it), their order, and which are switched off. The seven that come with the shop are not stored until you change one. |
| `searches` | What visitors search for: the words, how many times, how many found nothing, and a count per day. No visitor details. |
| `content` | The page text you changed in Admin → Pages & text (one document per part). Parts you never changed are not stored. |
| `counters` | The next order number and product code. |
| `rateLimits` | Short-lived anti-abuse counters (see the TTL tip above). |
| `meta` | A note about when the starter toys were imported. |

### How it is kept safe

* The browser never talks to the database. Every change goes through the website's own server routes, which check who is asking.
* The database and photo rules refuse all direct access (`firestore.rules`, `storage.rules`).
* Passwords are handled by Firebase's login service; the website never sees or stores them.
* Prices, delivery fees, coupons and stock are re-worked by the server on every order. Stock is taken in a database transaction, so two people can never buy the last unit.
* Forms are protected against other websites posting to them, and login, orders, reviews, contact and sign-ups are rate limited.
* Admin routes check on **every request** that the signed-in person is an admin (an allow-listed, verified email).
* To rotate the service-account key: generate a new one (B1), update the Vercel variable, redeploy, then delete the old key under **Project settings → Service accounts → Manage service account permissions → Keys**.

### Running everything on your own computer (for developers)

You do not need a real Firebase project to develop or to run the tests: Firebase's **emulators** run on your machine (they need Java 21 or newer).

```bash
npm run emulators        # starts the Auth, Firestore and Storage emulators
npm run test:backend     # starts them, runs the whole backend test suite, shuts them down
```

To open the site against the emulators while they run:

```bash
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \
FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 \
GCLOUD_PROJECT=demo-toytale ADMIN_EMAILS=you@example.com npm run dev
```

### Troubleshooting

| What you see | What to check |
| --- | --- |
| The site still looks like the demo after setup | The variables are missing, or you did not **redeploy** after adding them (B3). `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_API_KEY` must both be set. |
| Login says it "isn't set up yet" | Email/Password sign-in is not switched on (A1), or `FIREBASE_API_KEY` is wrong. |
| Admin says you do not have access | Your email is not in `ADMIN_EMAILS` (exactly, no spaces), or you have not clicked the verification link yet. Log out and in again after verifying. |
| "Import the starter toys" fails | The Firestore database has not been created (A2), or the key belongs to a different project than the database. |
| Orders or edits fail with a permission error | The service-account key is from another project, or it was deleted in Firebase. Generate a new one (B1). |
| The upload button is greyed out | `FIREBASE_STORAGE_BUCKET` is missing, or you did not redeploy after adding it (Part D). |
| A saved change is not visible on the shop | Admin saves refresh the shop immediately. If you edited the data by hand in the Firebase console, the shop picks it up within five minutes. |
| Verification or reset emails do not arrive | Check spam; check **Authentication → Templates**; sending is limited to a few per hour per person. |

If something else goes wrong, Vercel → your project → **Logs** shows the exact error (search for `[`).
