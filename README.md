# Culture Gadgets & Accessories

## Run locally

Install Node.js 22 or a supported Node.js 20 release, then run:

```sh
npm install
npm run dev
```

Create and preview a production build with:

```sh
npm run build
npm run preview
```

## Deploy to Vercel

Push this project to GitHub and import the repository in Vercel. Vercel
detects Vite automatically. Use `npm run build` as the build command and
`dist` as the output directory.

## Cart, WhatsApp and online payments

The storefront cart is saved in the visitor's browser. A shopper can send the
cart as a WhatsApp enquiry at any time. Online checkout stays disabled until
every selected product has a price and the public Supabase settings are
configured; no placeholder prices are charged.

1. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` from the linked Supabase project's API settings.
   The anon/publishable key is intended for the browser; never put a service
   role key or Flutterwave secret in a `VITE_` variable.
2. Apply the schema and catalogue with `supabase db push`.
3. Set the Supabase Edge Function secrets `FLW_SECRET_KEY` and `SITE_URL`
   (the deployed storefront origin, such as `https://your-domain.example`).
   Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge
   Functions. Rotate any Flutterwave credentials disclosed in chat before
   configuring a new secret. Deploy `create-payment` and `verify-payment`.
4. When prices are ready, update `products.price` in Supabase for each product
   in NGN. A null price intentionally prevents online checkout.
5. Add the same two public Vite variables to Vercel's project environment and
   redeploy. Keep the Flutterwave secret only in Supabase Function secrets.

The payment initialization and verification happen server-side. The order is
marked paid only after Flutterwave's transaction verification confirms the
reference, NGN currency and exact order amount. After a successful return, the
shopper can open WhatsApp with the order reference and purchased items.
