const product = (image, category, name, detail = "", badge = "") => ({
  id: image,
  image: `${image}.jpeg`,
  category,
  name,
  detail,
  badge,
});

const products = [
  product("phone-01", "Accessories", "iPhone 14 Pro / Pro Max camera lens protector", "Camera protection for iPhone 14 Pro and Pro Max"),
  product("phone-02", "Smartphones", "Samsung Galaxy smartphones", "Ask us to confirm the exact model and colour"),
  product("phone-03", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-04", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-05", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-06", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-07", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-08", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-09", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-10", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-11", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-12", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("phone-13", "Smartphones", "iPhone 11", "iPhone 11"),
  product("phone-14", "Smartphones", "", "Model name not clear in the photo. Message us and we’ll help identify it."),
  product("smartwatch-01", "Smartwatches", "GAGA SW10 smartwatch", "GAGA SW10"),
  product("smartwatch-02", "Smartwatches", "Infinix XWATCH 3", "Infinix XWATCH 3"),
  product("smartwatch-03", "Smartwatches", "Infinix XWATCH H5 Pro", "Infinix XWATCH H5 Pro", "EVERYDAY TECH"),
  product("smartwatch-04", "Smartwatches", "itel Smart Watch Fit O20", "itel Smart Watch Fit O20"),
  product("smartwatch-05", "Smartwatches", "Infinix XWATCH N5 Pro", "Infinix XWATCH N5 Pro"),
  product("smartwatch-06", "Smartwatches", "itel Smart Watch Storm Ultra", "itel Smart Watch Storm Ultra"),
  product("smartwatch-07", "Smartwatches", "Infinix XWATCH N4", "Infinix XWATCH N4"),
  product("smartwatch-08", "Smartwatches", "oraimo Watch 2R", "oraimo Watch 2R"),
  product("smartwatch-09", "Smartwatches", "oraimo Watch 2R", "oraimo Watch 2R"),
  product("audio-01", "Audio", "GAGA Rock & Roll wired earphones", "GAGA EB01"),
  product("audio-02", "Audio", "GAGA Bluetooth earphones", "GAGA TWB02"),
  product("audio-03", "Audio", "itel BudsFit 5", "itel BudsFit 5", "SOUND GOOD"),
  product("audio-04", "Audio", "itel BudsNeo 3", "itel BudsNeo 3"),
  product("audio-05", "Audio", "oraimo Strong Bass earphones", "oraimo Conch OEP-E10"),
  product("audio-06", "Audio", "JBL Vibe Beam", "JBL Vibe Beam"),
  product("audio-07", "Audio", "oraimo OpenSnap", "oraimo OpenSnap OPN-3731"),
  product("audio-08", "Audio", "oraimo FreePods Lite", "oraimo FreePods Lite OWT-301"),
  product("audio-09", "Audio", "JBL Tune 770NC", "JBL Tune 770NC"),
  product("power-bank-01", "Power banks", "GAGA PBA10 power bank", "11,000 mAh · 15 W", "STAY CHARGED"),
  product("power-bank-02", "Power banks", "GAGA PBA30 power bank", "33,000 mAh · 15 W"),
  product("power-bank-03", "Power banks", "GAGA PBB30-QL power bank", "30,000 mAh · 27 W"),
  product("power-bank-04", "Power banks", "GAGA PBA20 power bank", "22,000 mAh · 15 W"),
  product("power-bank-05", "Power banks", "Infinix GT POWER power bank", "Infinix GT POWER"),
  product("power-bank-06", "Charging", "oraimo Cannon 3 mini charger", "oraimo Cannon 3 mini · OCW-U37SP"),
  product("charging-01", "Accessories", "itel BL-5C battery", "1,000 mAh rechargeable battery"),
  product("charging-02", "Charging", "Samsung 45 W PD power adapter", "USB-C adapter with cable"),
  product("charging-03", "Charging", "Samsung 45 W PD power adapter", "Model EP-T4510 · USB-C"),
  product("charging-04", "Charging", "oraimo charging cables", "USB-C to USB-C and USB-A to USB-C"),
  product("accessory-01", "Audio", "", "Product name not visible in the photo. Message us for details."),
  product("accessory-02", "Accessories", "", "Product name not visible in the photo. Message us for details."),
  product("accessory-03", "Audio", "", "Product name not visible in the photo. Message us for details."),
];

const productImageUrls = import.meta.glob("./assets/*.jpeg", {
  eager: true,
  query: "?url",
  import: "default",
});

const grid = document.querySelector("#product-grid");
const resultsLabel = document.querySelector("#results-label");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const categoryCounts = new Map(
  [...document.querySelectorAll("[data-count]")].map((element) => [
    element.dataset.count,
    element,
  ]),
);

function renderProducts(category = "All") {
  const visibleProducts =
    category === "All"
      ? products
      : products.filter((product) => product.category === category);

  grid.innerHTML = visibleProducts
    .map(
      (product, index) => {
        const imageUrl = productImageUrls[`./assets/${product.image}`];
        if (!imageUrl) throw new Error(`Missing product image: ${product.image}`);
        return `
        <article class="product-card" style="--card-index: ${index}">
          <button class="product-image" type="button" data-preview-id="${product.id}" aria-label="Preview ${product.name || product.category}">
            <img src="${imageUrl}" alt="${[product.name, product.detail].filter(Boolean).join(", ") || product.category}" loading="lazy" />
            ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}
            <span class="image-arrow" aria-hidden="true">⤢</span>
          </button>
          <div class="product-info">
            <div>
              <span class="product-category">${product.category}</span>
              <h3>${product.name || `Ask us to identify this ${product.category.toLowerCase()}`}</h3>
              ${product.detail ? `<p>${product.detail}</p>` : ""}
              <span class="product-price" data-price-for="${product.id}">Ask for price</span>
            </div>
            <button class="product-ask" type="button" data-add-to-cart="${product.id}" aria-label="Add ${product.name || product.category} to cart">+</button>
          </div>
        </article>`;
      },
    )
    .join("");

  resultsLabel.textContent =
    category === "All"
      ? `${products.length} finds to explore`
      : `${visibleProducts.length} ${category.toLowerCase()} finds to explore`;

  grid.querySelectorAll("[data-preview-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const selectedProduct = products.find((item) => item.id === button.dataset.previewId);
      if (!selectedProduct) throw new Error(`Unknown product preview: ${button.dataset.previewId}`);
      const imageUrl = productImageUrls[`./assets/${selectedProduct.image}`];
      if (!imageUrl) throw new Error(`Missing product image: ${selectedProduct.image}`);
      previewImage.src = imageUrl;
      previewImage.alt = [selectedProduct.name, selectedProduct.detail].filter(Boolean).join(", ") || selectedProduct.category;
      previewTitle.textContent = selectedProduct.name || `Ask us to identify this ${selectedProduct.category.toLowerCase()}`;
      previewCategory.textContent = selectedProduct.category;
      previewDetail.textContent = selectedProduct.detail;
      previewDialog.showModal();
      previewClose.focus();
    });
  });

  grid.querySelectorAll("[data-add-to-cart]").forEach((button) => {
    button.addEventListener("click", () => addToCart(button.dataset.addToCart));
  });
  updateDisplayedPrices();
}

for (const [category, element] of categoryCounts) {
  const count = category === "All"
    ? products.length
    : products.filter((product) => product.category === category).length;
  element.textContent = `(${count})`;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((filter) => filter.classList.remove("is-active"));
    button.classList.add("is-active");
    renderProducts(button.dataset.filter);
  });
});

document.querySelectorAll("[data-nav-category]").forEach((link) => {
  link.addEventListener("click", () => {
    const categoryButton = filterButtons.find(
      (button) => button.dataset.filter === link.dataset.navCategory,
    );
    categoryButton?.click();
  });
});

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const cartDialog = document.querySelector("#cart-dialog");
const cartContent = document.querySelector("#cart-content");
const cartCount = document.querySelector("#cart-count");
const checkoutFields = document.querySelector("#checkout-fields");
const checkoutNote = document.querySelector("#checkout-note");
const checkoutButton = document.querySelector("#cart-checkout");
const checkoutSubmit = document.querySelector("#checkout-submit");
const cartActions = document.querySelector("#cart-actions");
const checkoutActions = document.querySelector("#checkout-actions");
const previewDialog = document.querySelector("#product-preview");
const previewImage = document.querySelector("#preview-image");
const previewTitle = document.querySelector("#preview-title");
const previewCategory = document.querySelector("#preview-category");
const previewDetail = document.querySelector("#preview-detail");
const previewClose = document.querySelector("#preview-close");
const prices = new Map();
let cart = loadCart();
let receipt = null;
let paymentBusy = false;

previewClose.addEventListener("click", () => previewDialog.close());
previewDialog.addEventListener("click", (event) => {
  if (event.target === previewDialog) previewDialog.close();
});

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("culture-cart") || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((entry) =>
      products.some((item) => item.id === entry.id) &&
      Number.isInteger(entry.quantity) &&
      entry.quantity > 0 &&
      entry.quantity <= 20,
    );
  } catch {
    return [];
  }
}

function persistCart() {
  localStorage.setItem("culture-cart", JSON.stringify(cart));
}

function addToCart(id) {
  const existing = cart.find((entry) => entry.id === id);
  if (existing) existing.quantity = Math.min(existing.quantity + 1, 20);
  else cart.push({ id, quantity: 1 });
  persistCart();
  renderCart();
  showToast("Added to your cart.");
}

function updateDisplayedPrices() {
  document.querySelectorAll("[data-price-for]").forEach((element) => {
    const amount = prices.get(element.dataset.priceFor);
    element.textContent = amount === undefined ? "Ask for price" : formatMoney(amount);
  });
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(amount);
}

function cartItems() {
  return cart.map((entry) => ({
    ...products.find((item) => item.id === entry.id),
    quantity: entry.quantity,
  }));
}

function renderCart() {
  cartCount.textContent = String(cart.reduce((sum, item) => sum + item.quantity, 0));
  if (receipt) {
    cartContent.innerHTML = `<div class="cart-empty"><strong>Payment confirmed</strong><p>Order reference: <code>${escapeHtml(receipt.reference)}</code></p><p>Keep this reference if you contact us about your order.</p></div>`;
    document.querySelector("#cart-whatsapp").textContent = "Continue on WhatsApp";
    document.querySelector("#cart-whatsapp").dataset.receipt = "true";
    document.querySelector("#cart-checkout").classList.add("is-hidden");
    checkoutNote.textContent = "";
    return;
  }
  document.querySelector("#cart-whatsapp").textContent = "Ask about this cart on WhatsApp ↗";
  delete document.querySelector("#cart-whatsapp").dataset.receipt;
  document.querySelector("#cart-checkout").classList.remove("is-hidden");
  if (!cart.length) {
    cartContent.innerHTML = '<div class="cart-empty">Your cart is empty. Add a few items from the collection.</div>';
    checkoutButton.disabled = true;
    checkoutSubmit.disabled = true;
    checkoutNote.textContent = "Add items first. You can ask about their availability and prices on WhatsApp.";
    return;
  }
  cartContent.innerHTML = `<ul class="cart-items">${cartItems().map((item) => `
    <li class="cart-item">
      <img src="${productImageUrls[`./assets/${item.image}`]}" alt="" />
      <div class="cart-item-info">
        <strong>${escapeHtml(item.name || `Unidentified ${item.category.toLowerCase()} item`)}</strong>
        <span>${prices.has(item.id) ? formatMoney(prices.get(item.id)) : "Ask for price"}</span>
        <div class="quantity-control" aria-label="Quantity for ${escapeHtml(item.name || item.category)}">
          <button type="button" data-quantity-id="${item.id}" data-change="-1" aria-label="Decrease quantity">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-quantity-id="${item.id}" data-change="1" aria-label="Increase quantity">+</button>
          <button type="button" class="remove-item" data-remove-id="${item.id}">Remove</button>
        </div>
      </div>
    </li>`).join("")}</ul>`;
  cartContent.querySelectorAll("[data-quantity-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = cart.find((entry) => entry.id === button.dataset.quantityId);
      if (!item) return;
      item.quantity += Number(button.dataset.change);
      if (item.quantity <= 0) cart = cart.filter((entry) => entry.id !== item.id);
      else item.quantity = Math.min(item.quantity, 20);
      persistCart();
      renderCart();
    });
  });
  cartContent.querySelectorAll("[data-remove-id]").forEach((button) => {
    button.addEventListener("click", () => {
      cart = cart.filter((entry) => entry.id !== button.dataset.removeId);
      persistCart();
      renderCart();
    });
  });
  const priced = cart.every((item) => prices.has(item.id));
  const total = cart.reduce((sum, item) => sum + (prices.get(item.id) || 0) * item.quantity, 0);
  cartContent.insertAdjacentHTML("beforeend", priced
    ? `<div class="cart-total"><span>Total</span><strong>${formatMoney(total)}</strong></div>`
    : '<div class="cart-total"><span>Total</span><strong>Price on request</strong></div>');
  checkoutButton.disabled = !priced || !supabaseUrl || !supabaseAnonKey || paymentBusy;
  checkoutSubmit.disabled = !priced || !supabaseUrl || !supabaseAnonKey || paymentBusy;
  checkoutNote.textContent = !supabaseUrl || !supabaseAnonKey
    ? "Online checkout will be available once the Supabase public URL and anon key are configured."
    : !priced
      ? "Online checkout is unavailable until every selected item has a price."
      : "Prices are confirmed from the store catalogue before payment.";
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 4000);
}

async function loadPrices() {
  if (!supabaseUrl || !supabaseAnonKey) return;
  const response = await fetch(
    `${supabaseUrl}/rest/v1/products?select=id,price&active=eq.true`,
    { headers: { apikey: supabaseAnonKey } },
  );
  if (!response.ok) throw new Error(`Could not load catalogue prices (${response.status}).`);
  const catalogue = await response.json();
  for (const product of catalogue) {
    if (Number.isFinite(Number(product.price)) && product.price !== null && Number(product.price) > 0) {
      prices.set(product.id, Number(product.price));
    }
  }
  updateDisplayedPrices();
  renderCart();
}

document.querySelector("#cart-trigger").addEventListener("click", () => {
  renderCart();
  cartDialog.showModal();
});
document.querySelector("#cart-close").addEventListener("click", () => cartDialog.close());
cartDialog.addEventListener("click", (event) => {
  if (event.target === cartDialog) cartDialog.close();
});
document.querySelector("#cart-whatsapp").addEventListener("click", () => {
  const lines = receipt
    ? [
        `Hi Culture Gadgets & Accessories! I have paid for order ${receipt.reference}.`,
        "",
        ...receipt.items.map((item) => `• ${item.name} — quantity ${item.quantity}`),
        "",
        "Please help me with the next steps.",
      ]
    : [
        "Hi Culture Gadgets & Accessories! Please help me with the items in my cart:",
        "",
        ...cartItems().map((item) => `• ${item.name || `Unidentified ${item.category.toLowerCase()} item`} — quantity ${item.quantity}`),
        "",
        "Please confirm availability and current prices. Thank you!",
      ];
  window.open(`https://wa.me/2348167983324?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
});
checkoutButton.addEventListener("click", () => {
  checkoutFields.classList.remove("is-hidden");
  cartActions.classList.add("is-hidden");
  checkoutActions.classList.remove("is-hidden");
  document.querySelector("#checkout-name").focus();
});
document.querySelector("#checkout-back").addEventListener("click", () => {
  checkoutFields.classList.add("is-hidden");
  checkoutActions.classList.add("is-hidden");
  cartActions.classList.remove("is-hidden");
});
checkoutSubmit.addEventListener("click", async () => {
  const fields = ["checkout-name", "checkout-email", "checkout-phone"].map((id) => document.querySelector(`#${id}`));
  if (!fields.every((field) => field.reportValidity()) || !cart.length || paymentBusy) return;
  paymentBusy = true;
  checkoutSubmit.disabled = true;
  checkoutSubmit.textContent = "Preparing secure checkout…";
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/create-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseAnonKey,
      },
      body: JSON.stringify({
        items: cart.map(({ id, quantity }) => ({ id, quantity })),
        customer: { name: fields[0].value.trim(), email: fields[1].value.trim(), phone: fields[2].value.trim() },
      }),
    });
    const result = await response.json();
    if (!response.ok || !result.checkoutUrl) throw new Error(result.error || "Unable to start checkout.");
    window.location.assign(result.checkoutUrl);
  } catch (error) {
    showToast(error.message || "Unable to start checkout. Please try again.");
    paymentBusy = false;
    renderCart();
  }
});

async function handlePaymentReturn() {
  const query = new URLSearchParams(window.location.search);
  const transactionId = query.get("transaction_id");
  const reference = query.get("tx_ref");
  if (!transactionId || !reference) return;
  window.history.replaceState({}, "", window.location.pathname);
  if (!supabaseUrl || !supabaseAnonKey) {
    showToast("We could not verify the payment. Please contact us with your payment reference.");
    return;
  }
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/verify-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseAnonKey,
      },
      body: JSON.stringify({ transactionId, reference }),
    });
    const result = await response.json();
    if (!response.ok || !result.paid) throw new Error(result.error || "Payment could not be verified.");
    receipt = { reference: result.reference, items: result.items };
    cart = [];
    persistCart();
    renderCart();
    cartDialog.showModal();
  } catch (error) {
    showToast(`${error.message} Contact us with reference ${reference}.`);
  }
}

renderProducts();
renderCart();
loadPrices().catch((error) => {
  console.error(error);
  checkoutNote.textContent = "We could not load prices. Please try again later or ask us on WhatsApp.";
});
handlePaymentReturn();

const phoneModels = [
  "iPhone X", "iPhone XR", "iPhone XS", "iPhone XS Max", "iPhone 11", "iPhone 11 Pro",
  "iPhone 11 Pro Max", "iPhone SE (2nd generation)", "iPhone 12 mini",
  "iPhone 12", "iPhone 12 Pro", "iPhone 12 Pro Max", "iPhone 13 mini",
  "iPhone 13", "iPhone 13 Pro", "iPhone 13 Pro Max", "iPhone 14",
  "iPhone 14 Plus", "iPhone 14 Pro", "iPhone 14 Pro Max", "iPhone 15",
  "iPhone 15 Plus", "iPhone 15 Pro", "iPhone 15 Pro Max", "iPhone 16e",
  "iPhone 16", "iPhone 16 Plus", "iPhone 16 Pro", "iPhone 16 Pro Max",
  "iPhone 17", "iPhone 17 Pro", "iPhone 17 Pro Max", "iPhone 17 Air",
  "Samsung Galaxy (please specify in the message)",
  "Other phone (please specify in the message)",
];

const modelSelect = document.querySelector("#phone-model");
phoneModels.forEach((model) => {
  const option = document.createElement("option");
  option.value = model;
  option.textContent = model;
  modelSelect.append(option);
});

const phoneModelField = document.querySelector("#phone-model-field");
const orderForm = document.querySelector("#order-form");
const orderCategory = document.querySelector("#order-category");
const toast = document.querySelector("#toast");
let toastTimer;

orderCategory.addEventListener("change", () => {
  const isPhone = orderCategory.value === "Smartphones";
  phoneModelField.classList.toggle("is-hidden", !isPhone);
  modelSelect.required = isPhone;
  if (!isPhone) modelSelect.value = "";
});

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!orderForm.reportValidity()) return;

  const formData = new FormData(orderForm);
  const model = formData.get("phoneModel");
  const item = formData.get("item").trim();
  const notes = formData.get("notes").trim();
  const message = [
    "Hi Culture Gadgets & Accessories! I'd like to make an enquiry.",
    "",
    `Name: ${formData.get("name").trim()}`,
    `Category: ${formData.get("category")}`,
    ...(model ? [`Phone model: ${model}`] : []),
    `Item: ${item}`,
    `Quantity: ${formData.get("quantity")}`,
    ...(notes ? [`More details: ${notes}`] : []),
    "",
    "Please let me know the availability and current price. Thank you!",
  ].join("\n");
  const whatsappUrl = `https://wa.me/2348167983324?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  toast.textContent = "Your enquiry is ready in WhatsApp. Review it there and tap send.";
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 5000);
});

document.querySelector("#year").textContent = new Date().getFullYear();

const menuToggle = document.querySelector(".menu-toggle");
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  document.querySelector(".desktop-nav").classList.toggle("is-open", !isOpen);
});

document.querySelectorAll(".desktop-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelector(".desktop-nav").classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});
