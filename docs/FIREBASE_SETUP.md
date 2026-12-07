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
* Optional: a free Cloudinary account, only if you want to upload product photos (Part D). No card is needed anywhere.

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

> **No key allowed?** Some organizations block service-account keys (Google then says *"Key creation is not allowed on this service account"* or names the policy `iam.disableServiceAccountKeyCreation`). You do not need one: skip B1 and use **Part E** (keyless), which is also the safer way.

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

### Product photos (free, with Cloudinary)

Pictures you upload in the admin are stored on [Cloudinary](https://cloudinary.com), which has a free plan that needs no card, and are then served from its fast worldwide network. (Firebase's own Cloud Storage would need Google's paid Blaze plan, so the shop does not use it by default.)

1. Create a free Cloudinary account (or sign in) and open the **Console**.
2. Go to **Settings → API Keys**. Next to the **API environment variable** (it looks like `cloudinary://123456789012345:••••••••@your-cloud-name`) click the **copy** button. Do not copy it from the screen: the secret is hidden there.
3. In Vercel add `CLOUDINARY_URL` with that value (Production and Preview) and **redeploy**. Redeploying matters: the site learns which Cloudinary account to trust when it is built.
4. In **Admin → Products**, open a toy and use **Upload a photo**. Pictures are shrunk in your browser before upload, so even big phone photos work.

The API secret stays on the server: the browser only ever sends the picture to this website, and the website signs the upload to Cloudinary. Only pictures from your own Cloudinary account can be used on a product.

Without `CLOUDINARY_URL` the upload button is switched off and toys simply use illustrations. Nothing else depends on it.

<details>
<summary>Optional: use Firebase Storage instead (needs the paid Blaze plan)</summary>

Firebase asks you to move the project to the **Blaze (pay as you go)** plan before it lets you use **Cloud Storage**. Firebase's no-cost amounts apply only to buckets in **us-central1, us-east1 and us-west1**; a bucket anywhere else is billed from the first byte. Add a **budget alert** if you go this way.

1. In Firebase open **Build → Storage → Get started** and finish the wizard.
2. Open the **Rules** tab and paste the contents of `storage.rules` (it refuses all direct access; the website uploads through its own server). Publish.
3. Copy the **bucket name** (for example `toytale-ab12c.firebasestorage.app`, **without** `gs://`).
4. In Vercel add `FIREBASE_STORAGE_BUCKET` with that name (Production and Preview) and **redeploy**.

If both `CLOUDINARY_URL` and `FIREBASE_STORAGE_BUCKET` are set, Cloudinary is used.
</details>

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

## Part E: Connect without a key (keyless)

Instead of a key file, Vercel can vouch for the website with a short-lived token (valid for one hour) that it signs for this one project. Google trusts that token, swaps it for the Firebase service account's own one-hour access, and the shop works exactly as with a key. Nothing is stored that could leak, nothing expires or needs rotating, and it works even when your organization forbids keys. Logins, customers and passwords are not touched: this only changes how the website's *server* proves itself to Google.

It is free and needs no billing. Everything below is done once. Use **Owner** access on the Google Cloud project.

### E1. Check that Vercel hands out tokens

Vercel → your project → **Settings → Security → Secure Backend Access with OIDC Federation**. It should be on, with **Issuer Mode: Team**. Note the issuer (`https://oidc.vercel.com/YOUR-TEAM`) and the example subject (`owner:YOUR-TEAM:project:YOUR-PROJECT:environment:production`).

### E2. Let Google trust Vercel

Open the [Google Cloud console](https://console.cloud.google.com) with the Firebase project selected.

1. **IAM & Admin → Workload Identity Federation → Get started** (Google switches on the few APIs it needs, free).
2. **Create a pool:** name `Vercel` (its ID becomes `vercel`) → Continue.
3. **Add a provider:** type **OpenID Connect (OIDC)**, name `Vercel` (ID `vercel`), **Issuer URL** `https://oidc.vercel.com/YOUR-TEAM`, **Audiences → Allowed audiences** `https://vercel.com/YOUR-TEAM` → Continue.
4. **Provider attributes:** map `google.subject` to `assertion.sub`. Under **Attribute conditions** add (this limits the trust to your project):
   `assertion.sub.startsWith('owner:YOUR-TEAM:project:YOUR-PROJECT:environment:')`
   Save.
5. Open the pool → **Grant access → Grant access using service account impersonation**. Choose the service account whose name starts with `firebase-adminsdk`, attribute name `subject`, and as the value `owner:YOUR-TEAM:project:YOUR-PROJECT:environment:production`. Save. Repeat once more with `...:environment:preview` so test deployments can reach the database too.
6. In **IAM & Admin → IAM**, that `firebase-adminsdk` account should show the roles *Firebase Admin SDK Administrator Service Agent*, *Firebase Authentication Admin* and *Service Account Token Creator* (Firebase adds them itself).

### E3. Tell the website in Vercel

Add these (none is a secret), ticking **Production** and **Preview**, plus `FIREBASE_API_KEY` and `ADMIN_EMAILS` from B2 and B3. Then **redeploy**.

| Name | Value |
| --- | --- |
| `FIREBASE_WIF_SERVICE_ACCOUNT` | The service account's email, e.g. `firebase-adminsdk-abc12@your-project.iam.gserviceaccount.com`. |
| `FIREBASE_WIF_PROJECT_NUMBER` | The Google Cloud **project number** (digits; Project settings in Firebase, or the dashboard in Google Cloud). |
| `FIREBASE_PROJECT_ID` | Optional. Read from the service account's email when left out. |
| `FIREBASE_WIF_POOL_ID`, `FIREBASE_WIF_PROVIDER_ID` | Optional. Both default to `vercel`. |

Do **not** set `FIREBASE_SERVICE_ACCOUNT` as well: a key, when present, takes priority.

### E4. Check it

Open `https://YOUR-SITE/api/health`. You want `"status":"ok"`, `"credentials":"vercel-oidc"`, `"database":"ok"` and `"auth":"ok"`. If not, the Vercel log (search for `[health]` or `[firebase]`) says why; the usual causes are a typo in the subject or issuer, the Security setting in E1 being off, or a missing redeploy. Add `?timing=1` to the address to also see how long each step took.

---

## Reference

### All the variables

Everything is optional; with none set the site is the demo.

| Name | What it is |
| --- | --- |
| `FIREBASE_SERVICE_ACCOUNT` | The service-account key (JSON, or the same JSON base64-encoded). **Secret.** Not needed with the keyless setup (Part E). |
| `FIREBASE_WIF_SERVICE_ACCOUNT`, `FIREBASE_WIF_PROJECT_NUMBER` | The keyless setup (Part E): the service account's email and the Google Cloud project number. Not secret. |
| `FIREBASE_WIF_POOL_ID`, `FIREBASE_WIF_PROVIDER_ID` | Optional, both `vercel` unless you named them differently in Part E. |
| `FIREBASE_API_KEY` | The project's Web API key. |
| `ADMIN_EMAILS` | Emails allowed into `/admin` (comma-separated, must be verified). |
| `CLOUDINARY_URL` | Turns on photo upload (Part D): `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`. **Secret.** Or set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` instead. |
| `FIREBASE_STORAGE_BUCKET` | Optional alternative for photo upload (Firebase Storage, paid plan). |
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
* To rotate the service-account key: generate a new one (B1), update the Vercel variable, redeploy, then delete the old key under **Project settings → Service accounts → Manage service account permissions → Keys**. With the keyless setup (Part E) there is no key to rotate.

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
| The site still looks like the demo after setup | The variables are missing, or you did not **redeploy** after adding them (B3). `FIREBASE_API_KEY` and either `FIREBASE_SERVICE_ACCOUNT` or both `FIREBASE_WIF_*` values must be set. |
| `/api/health` says `degraded` | It names the part that failed. `database` or `auth` showing `error (7)` means Google refused the service account: check E2 steps 5 and 6. `error (16)` or a log line saying no Vercel token was found: check E1 and redeploy. |
| Login says it "isn't set up yet" | Email/Password sign-in is not switched on (A1), or `FIREBASE_API_KEY` is wrong. |
| Admin says you do not have access | Your email is not in `ADMIN_EMAILS` (exactly, no spaces), or you have not clicked the verification link yet. Log out and in again after verifying. |
| The admin email has no mailbox, so the verification link can never be clicked | Mark it verified yourself. Open Cloud Shell (the `>_` button in the Google Cloud console, signed in as a project **Owner**) and run the command below, then log out and in again. It changes only the one account named in it. |
| Sign-in or the first page after a quiet period feels slow | Open `/api/health?timing=1`. It lists how many milliseconds the database read and the Firebase sign-in call took. Anything over a second or two on the second try is worth a look in Vercel -> Logs. |
| "Import the starter toys" fails | The Firestore database has not been created (A2), or the key belongs to a different project than the database. |
| Orders or edits fail with a permission error | The service-account key is from another project, or it was deleted in Firebase. Generate a new one (B1). |
| The upload button is greyed out | `CLOUDINARY_URL` is missing, or you did not redeploy after adding it (Part D). |
| Upload says Cloudinary refused it | `CLOUDINARY_URL` is wrong: copy it again with the copy button (a secret shown as `••••` is not the real one). |
| An uploaded photo shows as broken | You added `CLOUDINARY_URL` but did not redeploy, so the site does not yet trust that account's pictures. |
| A saved change is not visible on the shop | Admin saves refresh the shop immediately. If you edited the data by hand in the Firebase console, the shop picks it up within five minutes. |
| Verification or reset emails do not arrive | Check spam; check **Authentication → Templates**; sending is limited to a few per hour per person. |

**Marking an admin email verified without a mailbox** (replace the two email/project values if yours differ):

```bash
T=$(gcloud auth print-access-token); B=https://identitytoolkit.googleapis.com/v1/projects/YOUR-PROJECT-ID; H="x-goog-user-project: YOUR-PROJECT-ID"
U=$(curl -s -X POST "$B/accounts:lookup" -H "Authorization: Bearer $T" -H "$H" -H "Content-Type: application/json" -d '{"email":["admin@your-shop.example"]}' | jq -r '.users[0].localId'); echo uid=$U
curl -s -X POST "$B/accounts:update" -H "Authorization: Bearer $T" -H "$H" -H "Content-Type: application/json" -d "{\"localId\":\"$U\",\"emailVerified\":true}" | jq '{email,emailVerified}'
```

It should print `"emailVerified": true`. The person must register first (the account has to exist) and log in again afterwards.

If something else goes wrong, Vercel → your project → **Logs** shows the exact error (search for `[`).
