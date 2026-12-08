# Culture Gadgets and Accessories Limited

A mobile-first Vite storefront with customer accounts, product search, category
and price filters, a persistent cart, and verified
Flutterwave checkout.

## Run locally

This project uses plain JavaScript, HTML, CSS and Vite (no React), with
Supabase Auth and Edge Functions for customer accounts and secure checkout.
Use Node.js 22 or a supported Node.js 20 release.

```sh
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` to the
public API values for the linked Supabase project. These are browser-safe
settings; never put a service-role key or Flutterwave secret in a `VITE_`
variable. `.env*` files are ignored by Git, except the checked-in
`.env.example`.

Build and preview:

```sh
npm run build
npm run preview
```

## Catalogue and product images

`src/data/products.js` is the storefront catalogue. It maps all 49 uploaded
price-tag flyers in `src/assets/` to a product name, category, NGN price and
description. The matching `/public/products/uploaded-###.jpeg` files are
byte-for-byte copies with URL-safe names so Vite can serve flyers whose
original filenames contain `#`; the original uploaded filenames remain in
`src/assets/`. The preserved legacy product images remain in `src/assets/` but
are not part of this 49-item flyer catalogue.

Apply the Supabase migrations with `npx supabase db push --remote` to publish
the same 49 product IDs and prices used for payment validation. The server
verifies prices from Supabase instead of trusting cart totals from the browser.

## Flutterwave checkout and WhatsApp delivery confirmation

Customers can browse and build a cart without an account, but must create an
account or sign in with a confirmed email before checkout. New accounts use
Supabase Auth email/password; passwords must be at least 10 characters and
contain upper- and lowercase letters, a number, and a symbol. Confirmation and
password-reset emails return to the storefront; allow the storefront origin and
its `/?auth=recovery` URL in Supabase Auth redirect settings. Profile details and order history are scoped to the signed-in customer.

Checkout collects delivery details in the app, then immediately creates a
pending order and requests a hosted payment link. The Edge Function checks
every item and quantity against the active Supabase catalogue and calculates
the total itself; the amount from the browser is only compared, never trusted.
After Flutterwave redirects to `/payment-success`, the app verifies the
transaction before showing a printable receipt and a WhatsApp action to
confirm availability and delivery.

Payment uses Flutterwave Standard hosted checkout through authenticated
Supabase Edge Functions, offering card, bank transfer, OPay and USSD when
enabled for the Flutterwave account. Payment status is also reconciled by a
Flutterwave webhook, which verifies the transaction with Flutterwave before
updating the existing `orders` record. New orders do not require a
`checkout_intents` row; that table remains for historical checkout attempts.
A Flutterwave key is not needed in the browser: the
Flutterwave secret remains server-side in Supabase, and the app only receives
the hosted checkout URL. The callback and webhook both confirm the transaction
reference, NGN currency and exact order amount before updating payment status.

1. Apply the database schema and product catalogue:

   ```sh
   npx supabase db push --remote
   ```

2. In Supabase Edge Function secrets, set `FLW_SECRET_KEY`, `FLW_SECRET_HASH`
   (the Flutterwave webhook verification hash) and `SITE_URL`
   (the deployed storefront origin). Supabase supplies `SUPABASE_URL`,
   `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to the functions.
   Deploy the payment functions:

   ```sh
   npx supabase functions deploy create-flutterwave-link --remote
   npx supabase functions deploy verify-payment --remote
   npx supabase functions deploy flutterwave-webhook --remote
   ```

3. Configure the Flutterwave webhook to send `charge.completed` events to
   `https://<project-ref>.supabase.co/functions/v1/flutterwave-webhook`.
Enable Card, Bank Transfer, OPay and USSD in Flutterwave account payment
settings.
   Configure Supabase Auth email confirmation and the production Site URL /
   allowed redirect URLs to include the deployed storefront origin and
`/?auth=recovery`. Customers must confirm their email before paying.

4. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the local
   `.env.local` and in the Vercel project environment, then redeploy. Keep
   `FLW_SECRET_KEY` only in Supabase Function secrets. Do not add a Flutterwave
   secret or encryption key to `.env.local`, `.env.example`, or frontend code.

## Deploy to Vercel

Import the repository into Vercel. Use `npm run build` as the build command
and `dist` as the output directory.
