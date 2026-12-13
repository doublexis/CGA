import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { products } from "../src/data/products.js";

const root = fileURLToPath(new URL("../", import.meta.url));

test("every uploaded product image has a filename-matched NGN price and safe build copy", () => {
  const catalogAssets = products.map((product) => product.assetFilename).sort();

  assert.equal(products.length, 67);
  assert.equal(new Set(catalogAssets).size, catalogAssets.length);
  assert.equal(new Set(products.map((product) => product.id)).size, products.length);
  assert.equal(new Set(products.map((product) => product.name)).size, products.length);

  for (const product of products) {
    const filenamePrice = product.assetFilename.match(/^#?([\d,]+)(?: \(\d+\))?(?: per (?:pieces|cable))?\.jpeg$/);
    assert.ok(filenamePrice, `No price in ${product.assetFilename}`);
    assert.equal(Number(filenamePrice[1].replaceAll(",", "")), product.price, product.assetFilename);
    assert.equal(product.description.split(". ").length, 2, product.id);

    const original = readFileSync(path.join(root, "src/assets", product.assetFilename));
    const publicCopy = readFileSync(path.join(root, "public/products", `${product.id}.jpeg`));
    assert.deepEqual(publicCopy, original, `${product.id} public image copy`);
  }
});

test("the Supabase catalogue matches the storefront IDs, names, categories and prices", () => {
  const migration = readFileSync(
    path.join(root, "supabase/migrations/20261208000000_seed_uploaded_catalog.sql"),
    "utf8",
  );
  const rows = [...migration.matchAll(
    /\('(uploaded-\d+)', '([^']+)', '([^']+)', (\d+), 'NGN', true\)/g,
  )].map((match) => ({
    id: match[1],
    name: match[2],
    category: match[3],
    price: Number(match[4]),
  }));

  assert.equal(rows.length, products.length);
  for (const [index, product] of products.entries()) {
    assert.deepEqual(rows[index], {
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
    });
  }
});

test("checkout requires an authenticated customer and protects inventory", () => {
  const checkout = readFileSync(
    path.join(root, "supabase/functions/create-flutterwave-link/index.ts"),
    "utf8",
  );
  const verification = readFileSync(
    path.join(root, "supabase/functions/verify-payment/index.ts"),
    "utf8",
  );
  const migration = readFileSync(
    path.join(root, "supabase/migrations/20261212000000_guest_checkout_inventory.sql"),
    "utf8",
  );
  const main = readFileSync(path.join(root, "src/main.js"), "utf8");

  assert.match(checkout, /authenticateRequest\(request\)/);
  assert.match(checkout, /user_id: user\.id/);
  assert.match(checkout, /customer_email: user\.email/);
  assert.match(checkout, /stock_quantity !== null/);
  assert.match(verification, /authenticateRequest\(request\)/);
  assert.match(verification, /\.eq\("user_id", user\.id\)/);
  assert.match(migration, /add column if not exists stock_quantity integer/);
  assert.match(migration, /orders_flutterwave_transaction_id_key/);
  assert.match(main, /if \(!currentUser\) \{\s*checkoutRequested = true;\s*setAuthMode\("login"\)/);
  assert.match(main, /Sign in or create an account before checkout/);
  assert.match(main, /Add to cart/);
  assert.match(main, /openWhatsAppReceipt/);
  assert.match(main, /if \(!whatsappAlreadyOpened\) \{\s*openWhatsAppReceipt\(result\);/);
  assert.match(main, /Please confirm the delivery arrangements and expected delivery date/);
  assert.doesNotMatch(main, /Guest checkout - no account required/);
});
