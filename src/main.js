const product = (image, category, name, detail = "", badge = "") => ({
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
          <button class="product-image" type="button" data-order-item="${product.name || `Help me identify this ${product.category.toLowerCase()}`}" data-order-category="${product.category}" aria-label="Ask about ${product.name || product.category}">
            <img src="${imageUrl}" alt="${[product.name, product.detail].filter(Boolean).join(", ") || product.category}" loading="lazy" />
            ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}
            <span class="image-arrow" aria-hidden="true">↗</span>
          </button>
          <div class="product-info">
            <div>
              <span class="product-category">${product.category}</span>
              ${product.name ? `<h3>${product.name}</h3>` : ""}
              ${product.detail ? `<p>${product.detail}</p>` : ""}
            </div>
            <button class="product-ask" type="button" data-order-item="${product.name || `Help me identify this ${product.category.toLowerCase()}`}" data-order-category="${product.category}" aria-label="Ask about ${product.name || product.category}">↗</button>
          </div>
        </article>`;
      },
    )
    .join("");

  resultsLabel.textContent =
    category === "All"
      ? `${products.length} finds to explore`
      : `${visibleProducts.length} ${category.toLowerCase()} finds to explore`;

  grid.querySelectorAll("[data-order-item]").forEach((button) => {
    button.addEventListener("click", () => {
      const categorySelect = document.querySelector("#order-category");
      categorySelect.value = button.dataset.orderCategory;
      categorySelect.dispatchEvent(new Event("change"));
      document.querySelector('[name="item"]').value = button.dataset.orderItem;
      document.querySelector("#order").scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => document.querySelector('[name="name"]').focus(), 450);
    });
  });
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

renderProducts();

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
