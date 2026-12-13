import { createClient } from "@supabase/supabase-js";
import { products } from "./data/products.js";
import logoUrl from "./assets/logo.jpeg";

const productById = new Map(products.map((product) => [product.id, product]));
const categories = ["All", ...new Set(products.map((product) => product.category))];
const productGrid = document.querySelector("#product-grid");
const categoryTabs = document.querySelector("#category-tabs");
const productSearch = document.querySelector("#product-search");
const priceFilter = document.querySelector("#price-filter");
const sortProducts = document.querySelector("#sort-products");
const resultsLabel = document.querySelector("#results-label");
const emptyState = document.querySelector("#empty-state");
const productDialog = document.querySelector("#product-dialog");
const cartDrawer = document.querySelector("#cart-drawer");
const accountDialog = document.querySelector("#account-dialog");
const cartItemsElement = document.querySelector("#cart-items");
const cartCount = document.querySelector("#cart-count");
const cartTitleCount = document.querySelector("#cart-title-count");
const cartSubtotal = document.querySelector("#cart-subtotal");
const cartEmpty = document.querySelector("#cart-empty");
const cartCheckout = document.querySelector("#cart-checkout");
const checkoutNote = document.querySelector("#checkout-status");
const checkoutForm = document.querySelector("#checkout-form");
const checkoutSubmit = document.querySelector("#checkout-submit");
const paymentSuccessPage = document.querySelector("#payment-success-page");
const paymentSuccessContent = document.querySelector("#payment-success-content");
const deliveryFollowupDialog = document.querySelector("#delivery-followup-dialog");
const deliveryFollowupOrder = document.querySelector("#delivery-followup-order");
const deliveryFollowupForm = document.querySelector("#delivery-followup-form");
const authView = document.querySelector("#auth-view");
const profileView = document.querySelector("#profile-view");
const passwordRecoveryView = document.querySelector("#password-recovery-view");
const authMessage = document.querySelector("#auth-message");
const passwordRecoveryMessage = document.querySelector("#password-recovery-message");
const profileMessage = document.querySelector("#profile-message");
const toast = document.querySelector("#toast");
const businessWhatsappNumber = "2348167983324";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
  })
  : null;
const prices = new Map(products.map((product) => [product.id, product.price]));
const stock = new Map(products.map((product) => [product.id, 999999]));
let activeCategory = "All";
let activeProductId = "";
let cart = loadCart();
let databasePricesLoaded = false;
let paymentBusy = false;
let authBusy = false;
let checkoutRequested = false;
let currentUser = null;
let customerProfile = null;
let passwordRecoveryActive = false;
let toastTimer = 0;
let deliveryFollowupTimer = 0;
let verifiedReceipt = null;
let isPaymentSuccessRoute = window.location.pathname.replace(/\/+$/, "") === "/payment-success";

const heroImage = document.querySelector("#hero-product-image");
heroImage.src = logoUrl;
document.body.classList.toggle("payment-success-route", isPaymentSuccessRoute);
paymentSuccessPage.classList.toggle("is-hidden", !isPaymentSuccessRoute);

function formatMoney(amount) {
  return `₦${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(amount)}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 4500);
}

function renderCategoryTabs() {
  categoryTabs.innerHTML = categories.map((category) => `
    <button class="category-tab${category === activeCategory ? " is-active" : ""}" type="button" data-category="${escapeHtml(category)}">
      ${escapeHtml(category === "All" ? "Shop all" : category)}
      <span>${category === "All" ? products.length : products.filter((product) => product.category === category).length}</span>
    </button>`).join("");
  categoryTabs.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      renderCategoryTabs();
      renderProducts();
      document.querySelector("#shop").scrollIntoView({ behavior: "smooth" });
    });
  });
}

function productsForView() {
  const search = productSearch.value.trim().toLowerCase();
  const range = priceFilter.value;
  const filtered = products.filter((product) => {
    const matchesCategory = activeCategory === "All" || product.category === activeCategory;
    const price = prices.get(product.id);
    const searchable = `${product.name} ${product.category} ${product.description} ${product.assetFilename} ${price} ${formatMoney(price)}`.toLowerCase();
    const matchesSearch = !search || searchable.includes(search);
    const [minimum, maximum] = range === "all" ? [0, Infinity] : range.split("-").map(Number);
    const matchesPrice = range === "all" ||
      (price >= minimum && (Number.isNaN(maximum) || maximum === 0 || range.endsWith("-") || price <= maximum));
    return matchesCategory && matchesSearch && matchesPrice;
  });

  if (sortProducts.value === "featured" || sortProducts.value === "price-low") filtered.sort((a, b) => prices.get(a.id) - prices.get(b.id));
  if (sortProducts.value === "price-high") filtered.sort((a, b) => prices.get(b.id) - prices.get(a.id));
  if (sortProducts.value === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
  return filtered;
}

function renderProducts() {
  const visibleProducts = productsForView();
  productGrid.innerHTML = visibleProducts.map((product) => `
    <article class="product-card">
      <button class="product-image" type="button" data-preview-id="${product.id}" aria-label="View ${escapeHtml(product.name)} details">
        <img src="${product.imageUrl}" alt="${escapeHtml(product.name)}" loading="lazy" />
        <span class="zoom-label">View details</span>
      </button>
      <div class="product-card-info">
        <span class="category-pill">${escapeHtml(product.category)}</span>
        <h3>${escapeHtml(product.name)}</h3>
        <p class="product-description">${escapeHtml(product.description)}</p>
        <p class="product-price">${formatMoney(prices.get(product.id))}</p>
        <div class="card-actions">
          <button class="button button-primary" type="button" data-add-to-cart="${product.id}"
            ${stock.get(product.id) === 0 ? "disabled" : ""}>
            ${stock.get(product.id) === 0 ? "Unavailable" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>`).join("");
  resultsLabel.textContent = `${visibleProducts.length} ${visibleProducts.length === 1 ? "product" : "products"}`;
  emptyState.classList.toggle("is-hidden", visibleProducts.length > 0);

  productGrid.querySelectorAll("[data-preview-id]").forEach((button) => {
    button.addEventListener("click", () => openProductDetails(button.dataset.previewId));
  });
  productGrid.querySelectorAll("[data-add-to-cart]").forEach((button) => {
    button.addEventListener("click", () => addToCart(button.dataset.addToCart, 1));
  });
}

function openProductDetails(id) {
  const product = productById.get(id);
  if (!product) throw new Error(`Unknown product: ${id}`);
  activeProductId = id;
  document.querySelector("#detail-image").src = product.imageUrl;
  document.querySelector("#detail-image").alt = product.name;
  document.querySelector("#detail-category").textContent = product.category;
  document.querySelector("#detail-name").textContent = product.name;
  document.querySelector("#detail-price").textContent = formatMoney(prices.get(id));
  document.querySelector("#detail-description").textContent = product.description;
  document.querySelector("#detail-quantity").value = "1";
  const detailAdd = document.querySelector("#detail-add");
  const stockQuantity = stock.get(id);
  detailAdd.disabled = stockQuantity === 0;
  detailAdd.textContent = stockQuantity === 0
    ? "Unavailable"
    : "Add to cart";
  productDialog.showModal();
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("culture-cart") || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((entry) =>
      productById.has(entry.id) &&
      Number.isInteger(entry.quantity) &&
      entry.quantity > 0 &&
      entry.quantity <= 20,
    );
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem("culture-cart", JSON.stringify(cart));
}

function addToCart(id, quantity) {
  if (!productById.has(id)) throw new Error(`Unknown cart product: ${id}`);
  const available = stock.get(id);
  if (available === 0) {
    showToast("This product is currently unavailable.");
    return;
  }
  const maximum = Math.max(1, Math.min(20, available ?? 999999));
  const existing = cart.find((entry) => entry.id === id);
  if (existing) existing.quantity = Math.min(existing.quantity + quantity, maximum);
  else cart.push({ id, quantity: Math.min(quantity, maximum) });
  saveCart();
  renderCart();
  showToast("Added to your cart.");
}

function cartProducts() {
  return cart.map((entry) => ({ ...productById.get(entry.id), quantity: entry.quantity }));
}

function cartTotal() {
  return cart.reduce((total, entry) => total + prices.get(entry.id) * entry.quantity, 0);
}

function renderCart() {
  const totalQuantity = cart.reduce((total, entry) => total + entry.quantity, 0);
  cartCount.textContent = String(totalQuantity);
  cartTitleCount.textContent = totalQuantity ? `(${totalQuantity})` : "";
  cartEmpty.classList.toggle("is-hidden", cart.length > 0);
  cartItemsElement.innerHTML = cartProducts().map((product) => `
    <article class="cart-item">
      <img src="${product.imageUrl}" alt="" />
      <div>
        <h3>${escapeHtml(product.name)}</h3>
        <span class="cart-item-price">${formatMoney(prices.get(product.id))}</span>
        <div class="cart-quantity" aria-label="Quantity for ${escapeHtml(product.name)}">
          <button type="button" data-quantity-id="${product.id}" data-change="-1" aria-label="Decrease quantity">−</button>
          <span>${product.quantity}</span>
          <button type="button" data-quantity-id="${product.id}" data-change="1" aria-label="Increase quantity">+</button>
          <button class="remove-item" type="button" data-remove-id="${product.id}">Remove</button>
        </div>
      </div>
      <strong class="cart-line-total">${formatMoney(prices.get(product.id) * product.quantity)}</strong>
    </article>`).join("");
  cartSubtotal.textContent = formatMoney(cartTotal());
  cartItemsElement.querySelectorAll("[data-quantity-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const entry = cart.find((item) => item.id === button.dataset.quantityId);
      if (!entry) return;
      entry.quantity += Number(button.dataset.change);
      if (entry.quantity < 1) cart = cart.filter((item) => item.id !== entry.id);
      else entry.quantity = Math.min(entry.quantity, Math.max(1, Math.min(20, stock.get(entry.id) ?? 999999)));
      saveCart();
      renderCart();
    });
  });
  cartItemsElement.querySelectorAll("[data-remove-id]").forEach((button) => {
    button.addEventListener("click", () => {
      cart = cart.filter((entry) => entry.id !== button.dataset.removeId);
      saveCart();
      renderCart();
    });
  });

  const stockBlocked = cart.some((entry) => stock.get(entry.id) === 0);
  const canCheckout = cart.length > 0 && databasePricesLoaded && Boolean(supabase) && !paymentBusy &&
    !stockBlocked;
  cartCheckout.disabled = !canCheckout;
  const checkoutLabel = currentUser ? "Proceed to checkout" : "Sign in to checkout";
  cartCheckout.innerHTML = `${checkoutLabel} <span aria-hidden="true">→</span>`;
  checkoutSubmit.disabled = paymentBusy || !databasePricesLoaded || !supabase;
  if (!supabase) {
    checkoutNote.textContent = "Secure checkout requires the public Supabase URL and anon key to be configured.";
  } else if (!databasePricesLoaded) {
    checkoutNote.textContent = "Store prices are being checked before secure checkout.";
  } else if (!currentUser) {
    checkoutNote.textContent = "Sign in or create an account before checkout.";
  } else if (!currentUser.email_confirmed_at) {
    checkoutNote.textContent = "Confirm your account email before checkout.";
  } else if (stockBlocked) {
    checkoutNote.textContent = "One or more selected items are currently unavailable.";
  } else {
    checkoutNote.textContent = "Add delivery details, then continue directly to secure payment.";
  }
}

function setAuthMode(mode) {
  const isSignup = mode === "signup";
  const isForgotPassword = mode === "forgot";
  document.querySelector("#signup-form").classList.toggle("is-hidden", !isSignup);
  document.querySelector("#login-form").classList.toggle("is-hidden", isSignup || isForgotPassword);
  document.querySelector("#forgot-password-form").classList.toggle("is-hidden", !isForgotPassword);
  document.querySelector("#signup-mode").classList.toggle("is-active", isSignup);
  document.querySelector("#login-mode").classList.toggle("is-active", !isSignup);
  document.querySelector("#signup-mode").setAttribute("aria-selected", String(isSignup));
  document.querySelector("#login-mode").setAttribute("aria-selected", String(!isSignup));
  setAuthMessage("");
}

function setAuthMessage(message, isError = false) {
  const target = passwordRecoveryActive ? passwordRecoveryMessage : authMessage;
  target.textContent = message;
  target.classList.toggle("is-error", isError);
}

function clearAuthCallbackUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("auth");
  url.hash = "";
  window.history.replaceState({}, "", `${url.pathname}${url.search}`);
}

function showPasswordRecovery() {
  passwordRecoveryActive = true;
  renderAccountButton();
  if (!accountDialog.open) accountDialog.showModal();
  setAuthMessage("Choose a new password for your account.");
}

function renderAccountButton() {
  const button = document.querySelector("#account-trigger");
  button.textContent = currentUser ? "My account" : "Sign in";
  button.setAttribute("aria-label", currentUser ? "Open customer account" : "Sign in or create an account");
  authView.classList.toggle("is-hidden", Boolean(currentUser) || passwordRecoveryActive);
  profileView.classList.toggle("is-hidden", !currentUser || passwordRecoveryActive);
  passwordRecoveryView.classList.toggle("is-hidden", !passwordRecoveryActive);
  document.querySelector("#account-dialog-title").textContent = currentUser ? "Your account" : "Sign in or join";
  if (currentUser) {
    document.querySelector("#profile-email").textContent = currentUser.email || "";
    document.querySelector("#checkout-email").value = currentUser.email || "";
    document.querySelector("#checkout-account-email").textContent = currentUser.email || "";
  }
}

async function handleAuthSession(session) {
  currentUser = session?.user || null;
  customerProfile = null;
  renderAccountButton();
  renderCart();
  if (!currentUser) {
    document.querySelector("#account-history-list").innerHTML = "";
    return;
  }
  try {
    await loadProfile();
    await refreshAccountHistory();
    if (checkoutRequested) {
      checkoutRequested = false;
      accountDialog.close();
      await openCheckout();
    }
  } catch (error) {
    profileMessage.textContent = error instanceof Error ? error.message : "Could not load your account.";
    if (checkoutRequested) {
      checkoutRequested = false;
      accountDialog.close();
      await openCheckout();
    }
  }
}

function setCheckoutDetailsFromProfile() {
  const metadata = currentUser?.user_metadata || {};
  const profile = customerProfile || {};
  document.querySelector("#checkout-name").value = profile.full_name || metadata.full_name || "";
  document.querySelector("#checkout-email").value = currentUser?.email || "";
  document.querySelector("#checkout-account-email").textContent = currentUser?.email || "";
  document.querySelector("#checkout-phone").value = profile.phone || metadata.phone || "";
  document.querySelector("#checkout-city").value = profile.delivery_city || "";
  document.querySelector("#checkout-address").value = profile.delivery_address || "";
  document.querySelector("#checkout-delivery-note").value = profile.delivery_note || "";
}

async function loadProfile() {
  if (!supabase || !currentUser) return;
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name,phone,delivery_city,delivery_address,delivery_note")
    .eq("id", currentUser.id)
    .maybeSingle();
  if (error) throw new Error(`Could not load saved profile details: ${error.message}`);
  customerProfile = data || {};
  document.querySelector("#profile-name").value = customerProfile.full_name || currentUser.user_metadata?.full_name || "";
  document.querySelector("#profile-phone").value = customerProfile.phone || currentUser.user_metadata?.phone || "";
  document.querySelector("#profile-city").value = customerProfile.delivery_city || "";
  document.querySelector("#profile-address").value = customerProfile.delivery_address || "";
  document.querySelector("#profile-note").value = customerProfile.delivery_note || "";
  renderAccountButton();
  setCheckoutDetailsFromProfile();
}

function profileValues() {
  return {
    full_name: document.querySelector("#profile-name").value.trim(),
    phone: document.querySelector("#profile-phone").value.trim(),
    delivery_city: document.querySelector("#profile-city").value.trim(),
    delivery_address: document.querySelector("#profile-address").value.trim(),
    delivery_note: document.querySelector("#profile-note").value.trim(),
  };
}

async function saveProfile(values) {
  if (!supabase || !currentUser) throw new Error("Sign in to save profile details.");
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: currentUser.id, ...values, updated_at: new Date().toISOString() })
    .select("full_name,phone,delivery_city,delivery_address,delivery_note")
    .single();
  if (error) throw new Error(`Could not save your profile: ${error.message}`);
  customerProfile = data;
  return data;
}

function renderAccountHistory(orders, intents) {
  const entries = [
    ...orders.map((order) => ({
      reference: order.reference,
      status: order.status,
      amount: order.amount,
      created_at: order.created_at,
      label: "Order",
    })),
    ...intents.map((intent) => ({
      reference: intent.reference,
      status: intent.status,
      amount: intent.amount,
      created_at: intent.created_at,
      label: "Checkout",
    })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const target = document.querySelector("#account-history-list");
  if (!entries.length) {
    target.innerHTML = '<p class="history-empty">Your orders and checkout requests will appear here.</p>';
    return;
  }
  target.innerHTML = entries.slice(0, 12).map((entry) => `
    <article class="history-entry">
      <div><strong>${escapeHtml(entry.label)} ${escapeHtml(entry.reference)}</strong><small>${new Date(entry.created_at).toLocaleString()}</small></div>
      <div><strong>${formatMoney(Number(entry.amount))}</strong><small>${escapeHtml(entry.status.replaceAll("_", " "))}</small></div>
    </article>`).join("");
}

async function refreshAccountHistory() {
  if (!supabase || !currentUser) return;
  const target = document.querySelector("#account-history-list");
  target.innerHTML = '<p class="history-empty">Loading account history…</p>';
  const [ordersResult, intentsResult] = await Promise.all([
    supabase.from("orders").select("reference,status,amount,created_at").order("created_at", { ascending: false }).limit(12),
    supabase.from("checkout_intents").select("reference,status,amount,created_at").order("created_at", { ascending: false }).limit(12),
  ]);
  if (ordersResult.error || intentsResult.error) {
    const error = ordersResult.error || intentsResult.error;
    target.textContent = `Could not load order history: ${error.message}`;
    return;
  }
  renderAccountHistory(ordersResult.data || [], intentsResult.data || []);
}

async function invokeAuthenticatedFunction(name, body) {
  if (!supabase) throw new Error("Secure checkout is not configured.");
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(`Could not read the account session: ${sessionError.message}`);
  if (!session) throw new Error("Sign in to your account before continuing.");
  let response;
  try {
    response = await fetch(`${supabaseUrl}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.error(`Could not reach Supabase Edge Function "${name}".`, error);
    throw new Error(
      `Secure checkout could not reach Supabase. Confirm the "${name}" Edge Function is deployed and its CORS preflight is enabled.`,
    );
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`The checkout service returned an unreadable response (${response.status}).`);
  }
  if (!response.ok) throw new Error(result.error || `The checkout service returned ${response.status}.`);
  return result;
}

async function signIn(email, password) {
  if (!supabase) throw new Error("Account sign-in is not configured. Contact the store.");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed" || /email not confirmed/i.test(error.message)) {
      throw new Error("Your email address is not confirmed yet. Open the confirmation link in your inbox, then sign in again.");
    }
    throw new Error(error.message);
  }
  if (!data.session) throw new Error("Sign-in did not create an authenticated session.");
  await handleAuthSession(data.session);
}

function isStrongPassword(password) {
  return password.length >= 10 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password);
}

async function signUp(email, password, fullName, phone) {
  if (!supabase) throw new Error("Account creation is not configured. Contact the store.");
  if (!isStrongPassword(password)) {
    throw new Error("Use at least 10 characters with an uppercase and lowercase letter, a number, and a symbol.");
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
    },
  });
  if (error) throw new Error(error.message);
  if (!data.session) {
    setAuthMessage("Check your email for the confirmation link. After confirming, sign in here to continue.");
    return;
  }
  await handleAuthSession(data.session);
  if (fullName || phone) {
    await saveProfile({
      full_name: fullName,
      phone,
      delivery_city: "",
      delivery_address: "",
      delivery_note: "",
    });
  }
}

async function requestPasswordReset(email) {
  if (!supabase) throw new Error("Password recovery is not configured. Contact the store.");
  const redirectUrl = new URL(window.location.pathname, window.location.origin);
  redirectUrl.searchParams.set("auth", "recovery");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectUrl.toString(),
  });
  if (error) throw new Error(error.message);
}

async function updateRecoveredPassword(password) {
  if (!supabase) throw new Error("Password recovery is not configured. Contact the store.");
  if (!isStrongPassword(password)) {
    throw new Error("Use at least 10 characters with an uppercase and lowercase letter, a number, and a symbol.");
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
  passwordRecoveryActive = false;
  renderAccountButton();
  clearAuthCallbackUrl();
  document.querySelector("#profile-message").textContent = "Your password has been updated.";
}

async function openCheckout() {
  if (!currentUser) {
    checkoutRequested = true;
    setAuthMode("login");
    if (!accountDialog.open) accountDialog.showModal();
    setAuthMessage("Sign in or create an account before checkout.");
    return;
  }
  if (!currentUser.email_confirmed_at) {
    checkoutRequested = true;
    if (!accountDialog.open) accountDialog.showModal();
    profileMessage.textContent = "Confirm your account email before checkout.";
    return;
  }
  if (!cartDrawer.open) cartDrawer.showModal();
  checkoutForm.classList.remove("is-hidden");
  setCheckoutDetailsFromProfile();
  document.querySelector("#checkout-name").focus();
}

async function loadPrices() {
  if (!supabase) return;
  const { data, error } = await supabase
    .from("products")
    .select("id,price,stock_quantity")
    .eq("active", true);
  if (error) throw new Error(`Could not load catalogue prices: ${error.message}`);
  const databaseProductIds = new Set();
  for (const item of data || []) {
    if (item.price !== null && Number.isFinite(Number(item.price)) && Number(item.price) > 0) {
      prices.set(item.id, Number(item.price));
      if (Object.prototype.hasOwnProperty.call(item, "stock_quantity")) {
        const quantity = item.stock_quantity === null ? 999999 : Number(item.stock_quantity);
        stock.set(item.id, Number.isFinite(quantity) ? quantity : 999999);
      } else {
        stock.set(item.id, 999999);
      }
      databaseProductIds.add(item.id);
    }
  }
  const missingProducts = products.filter((product) => !databaseProductIds.has(product.id));
  // Supabase remains the source of truth for checkout prices. Static catalogue
  // entries not yet present in Supabase stay visible and use their published
  // site prices, while they must be added to Supabase before checkout.
  databasePricesLoaded = true;
  renderProducts();
  renderCart();
}

function renderReceipt(result) {
  const { customer, items } = result;
  const total = Number(result.amount);
  const paidDate = new Date(result.paidAt || Date.now());
  const receiptDate = Number.isNaN(paidDate.getTime()) ? new Date() : paidDate;
  verifiedReceipt = result;
  window.clearTimeout(deliveryFollowupTimer);
  isPaymentSuccessRoute = true;
  document.body.classList.add("payment-success-route");
  paymentSuccessPage.classList.remove("is-hidden");
  paymentSuccessContent.innerHTML = `
    <article class="order-receipt">
      <img class="receipt-brand" src="${logoUrl}" alt="Culture Gadgets and Accessories Limited" />
      <span class="receipt-status">PAID</span>
      <h1>Thank you, ${escapeHtml(customer.name)}.</h1>
      <p class="receipt-help">Your payment is confirmed by Flutterwave.</p>
      <dl class="receipt-metadata">
        <div><dt>Order reference</dt><dd>${escapeHtml(result.reference)}</dd></div>
        <div><dt>Transaction reference</dt><dd>${escapeHtml(result.transactionId)}</dd></div>
        <div><dt>Customer</dt><dd>${escapeHtml(customer.name)} · ${escapeHtml(customer.email)}</dd></div>
        <div><dt>Payment status</dt><dd>PAID</dd></div>
        <div><dt>Date and time</dt><dd>${escapeHtml(receiptDate.toLocaleString())}</dd></div>
      </dl>
      <div class="receipt-summary">
        <table class="receipt-items">
          <thead><tr><th>Product</th><th>Qty</th><th>Unit price</th><th>Subtotal</th></tr></thead>
          <tbody>${items.map((item) => `
            <tr>
              <td>${escapeHtml(item.name)}</td>
              <td>${escapeHtml(item.quantity)}</td>
              <td>${formatMoney(Number(item.unit_price))}</td>
              <td>${formatMoney(Number(item.unit_price) * Number(item.quantity))}</td>
            </tr>`).join("")}</tbody>
        </table>
        <div class="receipt-total"><span>Total paid</span><strong>${formatMoney(total)}</strong></div>
      </div>
      <div class="receipt-actions">
        <button class="button button-secondary" id="receipt-print" type="button">Print / Save PDF</button>
        <button class="button button-whatsapp" id="receipt-followup" type="button">Open WhatsApp with receipt ↗</button>
      </div>
      <p class="receipt-followup-countdown" id="receipt-followup-countdown">Opening WhatsApp with your receipt and delivery details…</p>
    </article>`;

  document.querySelector("#delivery-followup-name").value = customer.name || "";
  document.querySelector("#delivery-followup-email").value = customer.email || "";
  document.querySelector("#delivery-followup-phone").value = customer.phone || "";
  document.querySelector("#delivery-followup-city").value = customer.city || "";
  document.querySelector("#delivery-followup-address").value = customer.address || "";
  document.querySelector("#delivery-followup-note").value = customer.note || "";
  deliveryFollowupOrder.innerHTML = `
    <p><strong>Order ${escapeHtml(result.reference)}</strong> · Paid ${formatMoney(total)}</p>
    <ul>${items.map((item) => `<li>${escapeHtml(item.name)} — Qty ${escapeHtml(item.quantity)} × ${formatMoney(Number(item.unit_price))}</li>`).join("")}</ul>`;
  document.querySelector("#receipt-print").addEventListener("click", () => window.print());
  document.querySelector("#receipt-followup").addEventListener("click", () => openWhatsAppReceipt(result));
  let whatsappAlreadyOpened = false;
  try {
    whatsappAlreadyOpened = sessionStorage.getItem("culture-whatsapp-opened") === result.reference;
  } catch {
    whatsappAlreadyOpened = false;
  }
  if (!whatsappAlreadyOpened) {
    openWhatsAppReceipt(result);
  } else {
    const countdown = document.querySelector("#receipt-followup-countdown");
    countdown.textContent = "Your payment receipt is ready. Open it in WhatsApp at any time.";
  }
}

function openWhatsAppReceipt(result) {
  window.clearTimeout(deliveryFollowupTimer);
  if (!result) return;
  try {
    sessionStorage.setItem("culture-whatsapp-opened", result.reference);
  } catch {
    // Receipt redirection remains available even when browser storage is blocked.
  }
  const { customer, items, reference, transactionId, amount, paidAt } = result;
  const lines = [
    "Hi Culture Gadgets and Accessories Limited,",
    "I have completed payment. Please confirm the delivery arrangements and expected delivery date.",
    "",
    "PAYMENT RECEIPT",
    `Order reference: ${reference}`,
    `Transaction reference: ${transactionId}`,
    `Payment status: PAID`,
    `Paid at: ${new Date(paidAt || Date.now()).toLocaleString()}`,
    "",
    "Customer:",
    `Name: ${customer.name}`,
    `Email: ${customer.email}`,
    `Phone: ${customer.phone}`,
    `Delivery city: ${customer.city}`,
    `Delivery address: ${customer.address}`,
    ...(customer.note ? [`Delivery note: ${customer.note}`] : []),
    "",
    "Items:",
    ...items.map((item) =>
      `• ${item.name} — Qty ${item.quantity} × ${formatMoney(Number(item.unit_price))} = ${formatMoney(Number(item.unit_price) * Number(item.quantity))}`
    ),
    `Total paid: ${formatMoney(Number(amount))}`,
  ];
  window.location.assign(`https://wa.me/${businessWhatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`);
}

function openDeliveryFollowup() {
  window.clearTimeout(deliveryFollowupTimer);
  if (!verifiedReceipt || deliveryFollowupDialog.open) return;
  deliveryFollowupDialog.showModal();
  document.querySelector("#delivery-followup-name").focus();
}

document.querySelector("#delivery-followup-close").addEventListener("click", () => deliveryFollowupDialog.close());
deliveryFollowupDialog.addEventListener("click", (event) => {
  if (event.target === deliveryFollowupDialog) deliveryFollowupDialog.close();
});
deliveryFollowupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!verifiedReceipt || !deliveryFollowupForm.reportValidity()) return;

  const { customer, items, reference, transactionId, amount, paidAt } = verifiedReceipt;
  const name = document.querySelector("#delivery-followup-name").value.trim();
  const email = document.querySelector("#delivery-followup-email").value.trim();
  const phone = document.querySelector("#delivery-followup-phone").value.trim();
  const city = document.querySelector("#delivery-followup-city").value.trim();
  const address = document.querySelector("#delivery-followup-address").value.trim();
  const note = document.querySelector("#delivery-followup-note").value.trim();
  const lines = [
    "Hi Culture Gadgets and Accessories Limited,",
    "I have completed payment and would like to coordinate my delivery.",
    "Payment status: PAID via Flutterwave.",
    `Order reference: ${reference}`,
    `Transaction reference: ${transactionId}`,
    "",
    "Customer details:",
    `Full name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    `Delivery city: ${city}`,
    `Delivery address: ${address}`,
    ...(note ? [`Delivery note: ${note}`] : []),
    "",
    "Paid items:",
    ...items.map((item) => `• ${item.name} — Qty ${item.quantity} × ${formatMoney(Number(item.unit_price))} = ${formatMoney(Number(item.unit_price) * Number(item.quantity))}`),
    `Total paid: ${formatMoney(Number(amount))}`,
    `Paid at: ${new Date(paidAt || Date.now()).toLocaleString()}`,
    "",
    "Please confirm availability and let me know the delivery schedule. Thank you.",
  ];
  const whatsappUrl = `https://wa.me/${businessWhatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
  deliveryFollowupDialog.close();
  window.location.assign(whatsappUrl);
});

function renderPaymentMessage(title, message) {
  paymentSuccessPage.classList.remove("is-hidden");
  paymentSuccessContent.innerHTML = `
    <div class="payment-result-message">
      <p class="eyebrow">PAYMENT RECEIPT</p>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
      <a class="button button-primary" href="/">Return to the store</a>
    </div>`;
}

function readSavedReceipt() {
  try {
    const result = JSON.parse(sessionStorage.getItem("culture-payment-receipt") || "null");
    if (result?.paid === true && result.reference && result.transactionId && result.customer && Array.isArray(result.items)) {
      return result;
    }
  } catch {
    sessionStorage.removeItem("culture-payment-receipt");
  }
  return null;
}

let paymentVerificationRunning = false;
async function handlePaymentReturn() {
  if (!supabase || paymentVerificationRunning) return;
  const query = new URLSearchParams(window.location.search);
  const transactionId = query.get("transaction_id");
  const reference = query.get("tx_ref");
  const paymentStatus = query.get("status");
  if (!transactionId || !reference) {
    if (isPaymentSuccessRoute) {
      if (paymentStatus && paymentStatus !== "successful") {
        renderPaymentMessage("Payment not completed", "No successful payment was confirmed. Your cart is still available.");
      } else {
        const savedReceipt = readSavedReceipt();
        if (savedReceipt) renderReceipt(savedReceipt);
        else renderPaymentMessage("Receipt not found", "We could not find a verified receipt for this page. Return to the store and check your order history.");
      }
    } else if (paymentStatus && paymentStatus !== "successful") {
      showToast("Payment was not completed. Your cart is still available.");
    }
    return;
  }
  if (!currentUser) {
    setAuthMode("login");
    if (!accountDialog.open) accountDialog.showModal();
    setAuthMessage("Sign in to your account to verify and view your payment.");
    if (isPaymentSuccessRoute) {
      paymentSuccessContent.innerHTML = '<div class="payment-result-message"><p class="eyebrow">PAYMENT RECEIPT</p><h1>Sign in to verify your payment</h1><p>Your receipt will appear here after we confirm the transaction.</p></div>';
    }
    return;
  }
  const expectedReference = sessionStorage.getItem("culture-payment-reference");
  if (expectedReference && expectedReference !== reference) {
    const message = "The payment reference does not match this checkout. Contact us before retrying.";
    if (isPaymentSuccessRoute) renderPaymentMessage("Payment could not be verified", message);
    else showToast(message);
    return;
  }
  paymentVerificationRunning = true;
  try {
    const result = await invokeAuthenticatedFunction("verify-payment", { transactionId, reference });
    if (result.pending) {
      renderPaymentMessage(
        "Payment pending",
        "Your payment is not yet confirmed by Flutterwave. Refresh this page shortly or contact us if it remains pending.",
      );
      return;
    }
    if (!result.paid) throw new Error("Payment could not be verified.");
    try {
      sessionStorage.removeItem("culture-payment-reference");
      sessionStorage.setItem("culture-payment-receipt", JSON.stringify(result));
      window.history.replaceState({}, "", "/payment-success");
    } catch (error) {
      console.error("Could not persist the verified receipt.", error);
    }
    cart = [];
    try {
      saveCart();
    } catch (error) {
      console.error("Could not clear the saved cart after payment.", error);
    }
    renderCart();
    renderReceipt(result);
    await refreshAccountHistory();
  } catch (error) {
    const message = `${error instanceof Error ? error.message : "Payment could not be verified."} Contact us with reference ${reference}.`;
    if (isPaymentSuccessRoute) renderPaymentMessage("Payment could not be verified", message);
    else showToast(message);
  } finally {
    paymentVerificationRunning = false;
  }
}

document.querySelector("#clear-search").addEventListener("click", () => {
  productSearch.value = "";
  renderProducts();
  productSearch.focus();
});
productSearch.addEventListener("input", renderProducts);
priceFilter.addEventListener("change", renderProducts);
sortProducts.addEventListener("change", renderProducts);
document.querySelector("#reset-filters").addEventListener("click", () => {
  productSearch.value = "";
  priceFilter.value = "all";
  sortProducts.value = "featured";
  activeCategory = "All";
  renderCategoryTabs();
  renderProducts();
});

document.querySelector("#product-close").addEventListener("click", () => productDialog.close());
productDialog.addEventListener("click", (event) => {
  if (event.target === productDialog) productDialog.close();
});
document.querySelector("#detail-quantity-down").addEventListener("click", () => {
  const field = document.querySelector("#detail-quantity");
  field.value = String(Math.max(1, Number(field.value) - 1));
});
document.querySelector("#detail-quantity-up").addEventListener("click", () => {
  const field = document.querySelector("#detail-quantity");
  const available = stock.get(activeProductId);
  field.value = String(Math.min(20, available ?? 999999, Number(field.value) + 1));
});
document.querySelector("#detail-add").addEventListener("click", () => {
  const field = document.querySelector("#detail-quantity");
  const quantity = Number(field.value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    field.reportValidity();
    return;
  }
  productDialog.close();
  addToCart(activeProductId, quantity);
  cartDrawer.showModal();
});
document.querySelector("#cart-trigger").addEventListener("click", () => cartDrawer.showModal());
document.querySelector("#cart-close").addEventListener("click", () => cartDrawer.close());
cartDrawer.addEventListener("click", (event) => {
  if (event.target === cartDrawer) cartDrawer.close();
});
cartCheckout.addEventListener("click", openCheckout);
document.querySelector("#checkout-back").addEventListener("click", () => {
  checkoutForm.classList.add("is-hidden");
});
checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!checkoutForm.reportValidity() || !cart.length || paymentBusy || !databasePricesLoaded) return;
  if (!currentUser || !currentUser.email_confirmed_at) {
    checkoutForm.classList.add("is-hidden");
    await openCheckout();
    return;
  }
  paymentBusy = true;
  checkoutSubmit.disabled = true;
  checkoutSubmit.textContent = "Preparing secure payment…";
  try {
    const customer = {
      name: document.querySelector("#checkout-name").value.trim(),
      email: document.querySelector("#checkout-email").value.trim(),
      phone: document.querySelector("#checkout-phone").value.trim(),
      city: document.querySelector("#checkout-city").value.trim(),
      address: document.querySelector("#checkout-address").value.trim(),
      note: document.querySelector("#checkout-delivery-note").value.trim(),
    };
    if (currentUser) {
      await saveProfile({
        full_name: customer.name,
        phone: customer.phone,
        delivery_city: customer.city,
        delivery_address: customer.address,
        delivery_note: customer.note,
      });
    }
    const result = await invokeAuthenticatedFunction("create-flutterwave-link", {
      items: cart.map(({ id, quantity }) => ({ id, quantity })),
      amount: cartTotal(),
      customer,
    });
    try {
      sessionStorage.setItem("culture-payment-reference", result.reference);
    } catch (error) {
      console.error("Could not persist the payment reference.", error);
    }
    window.location.href = result.link;
  } catch (error) {
    showToast(error instanceof Error ? error.message : "Could not save your checkout request.");
  } finally {
    paymentBusy = false;
    checkoutSubmit.disabled = !databasePricesLoaded || !supabase;
    checkoutSubmit.textContent = "Pay securely with Flutterwave →";
    renderCart();
  }
});

document.querySelector("#account-trigger").addEventListener("click", () => {
  if (currentUser) {
    accountDialog.showModal();
    refreshAccountHistory().catch((error) => {
      document.querySelector("#account-history-list").textContent = error.message;
    });
  } else {
    setAuthMode("login");
    accountDialog.showModal();
  }
});
document.querySelector("#account-close").addEventListener("click", () => accountDialog.close());
accountDialog.addEventListener("click", (event) => {
  if (event.target === accountDialog) accountDialog.close();
});
document.querySelector("#login-mode").addEventListener("click", () => setAuthMode("login"));
document.querySelector("#signup-mode").addEventListener("click", () => setAuthMode("signup"));
document.querySelectorAll("[data-switch-auth]").forEach((button) => {
  button.addEventListener("click", () => setAuthMode(button.dataset.switchAuth));
});

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (authBusy) return;
  authBusy = true;
  const button = document.querySelector("#login-submit");
  button.disabled = true;
  button.textContent = "Signing in…";
  setAuthMessage("");
  try {
    await signIn(
      document.querySelector("#login-email").value.trim(),
      document.querySelector("#login-password").value,
    );
    accountDialog.close();
    setAuthMessage("");
    if (checkoutRequested) {
      checkoutRequested = false;
      await openCheckout();
    } else if (new URLSearchParams(window.location.search).has("transaction_id")) {
      await handlePaymentReturn();
    }
  } catch (error) {
    setAuthMessage(error instanceof Error ? error.message : "Could not sign in.", true);
  } finally {
    authBusy = false;
    button.disabled = false;
    button.textContent = "Sign in securely";
  }
});

document.querySelector("#signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (authBusy) return;
  authBusy = true;
  const button = document.querySelector("#signup-submit");
  button.disabled = true;
  button.textContent = "Creating account…";
  setAuthMessage("");
  try {
    await signUp(
      document.querySelector("#signup-email").value.trim(),
      document.querySelector("#signup-password").value,
      document.querySelector("#signup-name").value.trim(),
      document.querySelector("#signup-phone").value.trim(),
    );
    if (currentUser) {
      accountDialog.close();
      if (checkoutRequested) {
        checkoutRequested = false;
        await openCheckout();
      }
    }
  } catch (error) {
    setAuthMessage(error instanceof Error ? error.message : "Could not create your account.", true);
  } finally {
    authBusy = false;
    button.disabled = false;
    button.textContent = "Create account";
  }
});

document.querySelector("#forgot-password").addEventListener("click", () => {
  document.querySelector("#recovery-email").value = document.querySelector("#login-email").value.trim();
  setAuthMode("forgot");
  document.querySelector("#recovery-email").focus();
});
document.querySelector("#forgot-password-back").addEventListener("click", () => setAuthMode("login"));

document.querySelector("#forgot-password-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (authBusy) return;
  authBusy = true;
  const button = document.querySelector("#recovery-submit");
  button.disabled = true;
  button.textContent = "Sending…";
  setAuthMessage("");
  try {
    await requestPasswordReset(document.querySelector("#recovery-email").value.trim());
    setAuthMessage("If an account exists for that email, a password reset link is on its way.");
  } catch (error) {
    setAuthMessage(error instanceof Error ? error.message : "Could not send the password reset email.", true);
  } finally {
    authBusy = false;
    button.disabled = false;
    button.textContent = "Send reset link";
  }
});

document.querySelector("#password-recovery-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (authBusy) return;
  authBusy = true;
  const button = document.querySelector("#password-recovery-submit");
  button.disabled = true;
  button.textContent = "Updating password…";
  setAuthMessage("");
  try {
    await updateRecoveredPassword(document.querySelector("#recovery-new-password").value);
    accountDialog.close();
  } catch (error) {
    setAuthMessage(error instanceof Error ? error.message : "Could not update your password.", true);
  } finally {
    authBusy = false;
    button.disabled = false;
    button.textContent = "Update password";
  }
});

document.querySelector("#profile-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  profileMessage.textContent = "";
  const button = document.querySelector("#profile-save");
  button.disabled = true;
  try {
    await saveProfile(profileValues());
    profileMessage.textContent = "Your profile details have been saved.";
    setCheckoutDetailsFromProfile();
  } catch (error) {
    profileMessage.textContent = error instanceof Error ? error.message : "Could not save your profile.";
  } finally {
    button.disabled = false;
  }
});
document.querySelector("#history-refresh").addEventListener("click", () => {
  refreshAccountHistory().catch((error) => {
    document.querySelector("#account-history-list").textContent = error.message;
  });
});
document.querySelector("#signout-button").addEventListener("click", async () => {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) profileMessage.textContent = `Could not sign out: ${error.message}`;
  else accountDialog.close();
});

document.querySelector("#year").textContent = new Date().getFullYear();
renderCategoryTabs();
renderProducts();
renderCart();
document.querySelector("#profile-email").textContent = "";

if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    window.setTimeout(() => {
      if (event === "PASSWORD_RECOVERY") {
        showPasswordRecovery();
        clearAuthCallbackUrl();
      }
      handleAuthSession(session).catch((error) => {
        profileMessage.textContent = error instanceof Error ? error.message : "Could not load account data.";
      });
    }, 0);
  });
  supabase.auth.getSession().then(async ({ data, error }) => {
    if (error) throw new Error(`Could not restore account session: ${error.message}`);
    await handleAuthSession(data.session);
    await handlePaymentReturn();
    if (new URLSearchParams(window.location.search).get("auth") === "recovery" && data.session) {
      showPasswordRecovery();
    }
    try {
      await loadPrices();
    } catch (error) {
      if (!isPaymentSuccessRoute) throw error;
      console.error("Could not refresh catalogue prices while displaying the receipt.", error);
    }
  }).catch((error) => {
    console.error(error);
    if (isPaymentSuccessRoute) {
      renderPaymentMessage("Could not verify payment", error instanceof Error ? error.message : "Could not initialize payment verification.");
    } else {
      showToast(error instanceof Error ? error.message : "Could not initialize the secure storefront.");
    }
  });
} else {
  checkoutNote.textContent = "Secure checkout requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.";
  if (isPaymentSuccessRoute) {
    renderPaymentMessage("Receipt unavailable", "Secure payment verification is not configured for this storefront.");
  }
}
