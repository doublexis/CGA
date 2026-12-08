import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { products } from "../src/data/products.js";

const root = fileURLToPath(new URL("../", import.meta.url));

test("every uploaded product image has a filename-matched NGN price and safe build copy", () => {
  const productAssets = readdirSync(path.join(root, "src/assets"))
    .filter((name) => /^#?[\d,]+(?: \(\d+\))?(?: per pieces)?\.jpeg$/.test(name))
    .sort();
  const catalogAssets = products.map((product) => product.assetFilename).sort();

  assert.equal(products.length, 49);
  assert.deepEqual(catalogAssets, productAssets);
  assert.equal(new Set(products.map((product) => product.id)).size, products.length);

  for (const product of products) {
    const filenamePrice = product.assetFilename.match(/^#?([\d,]+)(?: \(\d+\))?(?: per pieces)?\.jpeg$/);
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
