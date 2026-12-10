/* Sitanshu Store 2.1: resilient, accessible storefront. Payment is disabled unless a real HTTPS backend is explicitly configured. */
(() => {
  "use strict";
  const products = Array.isArray(window.STORE_PRODUCTS) ? window.STORE_PRODUCTS.filter(p => p && p.type !== "affiliate") : [];
  const affiliates = Array.isArray(window.STORE_AFFILIATE_PRODUCTS) ? window.STORE_AFFILIATE_PRODUCTS : [];
  const categories = Array.isArray(window.STORE_CATEGORIES) ? window.STORE_CATEGORIES : ["All"];
  const currencyFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const CART_KEY = "sitanshu-store-cart-v2", OLD_CART_KEY = "sitanshu-store-cart-v1", WISH_KEY = "sitanshu-store-wishlist-v1";
  const AMAZON_HOSTS = new Set(["amazon.in", "amazon.com", "amazon.co.uk", "amazon.ca", "amazon.de", "amazon.fr", "amazon.it", "amazon.es", "amazon.co.jp", "amazon.com.au", "amazon.com.br", "amazon.com.mx", "amazon.nl", "amazon.se", "amazon.sg", "amazon.ae", "amazon.sa", "amazon.com.tr"]);
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const directProduct = id => products.find(product => product.id === id);
  const formatMoney = amount => currencyFormat.format(Number.isFinite(Number(amount)) ? Number(amount) : 0);
  const validQuantity = value => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 99;
  let cart = [], wishlist = [], currentCategory = "All", searchTerm = "", selectedProduct = null, galleryIndex = 0;
  let activeDialog = null, focusOrigin = null, switchingDialogs = false;

  function readJSON(key) {
    try { const raw = localStorage.getItem(key); return raw === null ? null : JSON.parse(raw); }
    catch { return null; }
  }
  function writeJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
  function sanitizeCart(value) {
    if (!Array.isArray(value)) return [];
    const clean = new Map();
    value.forEach(line => {
      if (!line || typeof line.id !== "string" || !directProduct(line.id) || !validQuantity(line.quantity)) return;
      const current = clean.get(line.id) || 0;
      clean.set(line.id, Math.min(99, current + line.quantity));
    });
    return [...clean].map(([id, quantity]) => ({ id, quantity }));
  }
  function initializeStorage() {
    const saved = readJSON(CART_KEY);
    // Migrate old cart only when no v2 value exists; sanitize both before trusting them.
    const legacy = saved === null ? readJSON(OLD_CART_KEY) : null;
    cart = sanitizeCart(saved === null ? legacy : saved);
    writeJSON(CART_KEY, cart); // Persist the normalized form immediately, including recovery from corrupt JSON.
    if (legacy !== null) { try { localStorage.removeItem(OLD_CART_KEY); } catch { /* Storage may be read-only. */ } }
    const rawWish = readJSON(WISH_KEY);
    const seen = new Set();
    wishlist = (Array.isArray(rawWish) ? rawWish : []).map(item => typeof item === "string" ? item : item?.id)
      .filter(id => typeof id === "string" && directProduct(id) && !seen.has(id) && seen.add(id));
    writeJSON(WISH_KEY, wishlist);
  }
  function announce(message) { const live = $("[data-store-live]"); if (live) live.textContent = ""; window.setTimeout(() => { const region = $("[data-store-live]"); if (region) region.textContent = message; }, 25); }
  function setStatus(element, message, isError = false) { if (!element) return; element.textContent = message; element.classList.toggle("is-error", isError); if (isError) element.setAttribute("role", "alert"); else element.setAttribute("role", "status"); }
  function addStylesheet() { if (!$('link[data-store-v21-style]')) { const link = document.createElement("link"); link.rel = "stylesheet"; link.href = "store-v21.css"; link.dataset.storeV21Style = ""; document.head.append(link); } }
  function ensureUI() {
    addStylesheet();
    const live = document.createElement("div"); live.className = "sr-only"; live.dataset.storeLive = ""; live.setAttribute("aria-live", "polite"); live.setAttribute("aria-atomic", "true"); document.body.append(live);
    const header = $(".header-actions");
    if (header && !$("[data-wishlist-open]")) header.insertAdjacentHTML("beforeend", '<button class="wishlist-trigger" type="button" data-wishlist-open aria-label="Go to wishlist">♡ <span data-wishlist-count>0</span></button>');
    const grid = $("[data-product-grid]");
    if (grid && !$("[data-wishlist-section]")) grid.closest(".shop-section")?.insertAdjacentHTML("beforeend", '<section class="wishlist-section" id="wishlist" data-wishlist-section aria-labelledby="wishlist-title"><div class="section-heading"><div><span class="eyebrow">Saved for later</span><h2 id="wishlist-title">Your <em>wishlist.</em></h2></div></div><div class="product-grid" data-wishlist-grid></div><p class="wishlist-empty" data-wishlist-empty>Your wishlist is waiting for something lovely.</p></section>');
    if (grid && !$("[data-amazon-picks]")) grid.closest(".shop-section")?.insertAdjacentHTML("beforeend", '<section class="amazon-section" id="amazon-picks" data-amazon-picks aria-labelledby="amazon-title"><div class="section-heading"><div><span class="eyebrow">Outside the collection</span><h2 id="amazon-title">Amazon <em>Picks.</em></h2></div><p>Curated finds, separate from products sold by Sitanshu Store.</p></div><div class="amazon-carousel" data-amazon-carousel tabindex="0" aria-label="Amazon Picks carousel"></div><p class="affiliate-disclosure" data-affiliate-disclosure></p></section>');
    [
      ['[data-detail-dialog]', '<dialog class="site-dialog detail-dialog" data-detail-dialog aria-labelledby="detail-title" aria-modal="true"><button class="icon-button dialog-corner" type="button" data-dialog-close aria-label="Close product details">×</button><div data-detail-content></div></dialog>'],
      ['[data-cart-dialog]', '<dialog class="site-dialog cart-dialog" data-cart-dialog aria-labelledby="cart-title" aria-modal="true"><div class="dialog-head"><div><span class="eyebrow">Your good finds</span><h2 id="cart-title">Shopping bag <span data-cart-title-count></span></h2></div><button class="icon-button" type="button" data-dialog-close aria-label="Close shopping bag">×</button></div><div data-cart-content></div><div data-cart-footer></div></dialog>'],
      ['[data-checkout-dialog]', '<dialog class="site-dialog checkout-dialog" data-checkout-dialog aria-labelledby="checkout-title" aria-modal="true"><div class="dialog-head"><div><span class="eyebrow">Secure checkout</span><h2 id="checkout-title">Your order</h2></div><button class="icon-button" type="button" data-dialog-close aria-label="Close checkout">×</button></div><form data-checkout-form><div class="checkout-fields"><label>Full name<input name="name" autocomplete="name" required></label><label>Email<input type="email" name="email" autocomplete="email" required></label><label>Mobile number<input type="tel" name="phone" inputmode="numeric" autocomplete="tel" required></label><fieldset data-shipping-fields><legend>Shipping address (physical items)</legend><label>Address<input name="address" autocomplete="street-address"></label><label>City<input name="city" autocomplete="address-level2"></label><label>State<input name="state" autocomplete="address-level1"></label><label>PIN code<input name="postalCode" inputmode="numeric" autocomplete="postal-code"></label></fieldset></div><div class="order-summary"><h3>Order summary</h3><div data-order-items></div><div class="summary-line"><span>Subtotal</span><strong data-subtotal>₹0</strong></div><div class="summary-line"><span>Total</span><strong data-total>₹0</strong></div><p>Shipping and any applicable taxes are not estimated here; backend calculation is required.</p></div><p data-checkout-status aria-live="polite"></p><button class="button button-dark" type="submit" data-checkout-submit>Continue to secure payment</button></form></dialog>']
    ].forEach(([selector, html]) => { if (!$(selector)) document.body.insertAdjacentHTML("beforeend", html); });
  }
  function openDialog(dialog) {
    if (!dialog) return;
    if (!focusOrigin) focusOrigin = document.activeElement;
    if (activeDialog && activeDialog !== dialog && activeDialog.open) { switchingDialogs = true; activeDialog.close(); }
    activeDialog = dialog; dialog.setAttribute("aria-modal", "true");
    if (!dialog.open) { if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", ""); }
    window.requestAnimationFrame(() => { const preferred = $("[data-dialog-close]", dialog) || $("input,button,[href]", dialog); preferred?.focus(); });
  }
  function closeDialog(dialog) {
    if (!dialog) return;
    if (dialog.open && typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open");
    if (activeDialog === dialog) activeDialog = null;
    // Native close event restores focus once no dialog is active; fallback browsers restore here.
    if (!dialog.close && !$$('dialog[open]').length) restoreFocus();
  }
  function restoreFocus() { if (focusOrigin?.isConnected) focusOrigin.focus(); focusOrigin = null; switchingDialogs = false; }
  function onDialogClose(event) { if (!$$('dialog[open]').length && !activeDialog) restoreFocus(); switchingDialogs = false; }
  function count() { return cart.reduce((sum, line) => sum + line.quantity, 0); }
  function subtotal() { return cart.reduce((sum, line) => sum + (directProduct(line.id)?.price || 0) * line.quantity, 0); }
  function renderBadges() {
    const n = count();
    $$('[data-cart-count]').forEach(node => node.textContent = String(n));
    $$('[data-cart-title-count]').forEach(node => node.textContent = `(${n})`);
    $$('[data-cart-open]').forEach(node => node.setAttribute("aria-label", `Open shopping bag, ${n} ${n === 1 ? "item" : "items"}`));
    $$('[data-wishlist-count]').forEach(node => node.textContent = String(wishlist.length));
  }
  function saveCart(message) { cart = sanitizeCart(cart); writeJSON(CART_KEY, cart); renderCart(); renderBadges(); if (message) announce(message); }
  function addToCart(id, quantity) {
    const product = directProduct(id);
    if (!product || !validQuantity(quantity)) return false;
    const line = cart.find(item => item.id === id);
    if (line) line.quantity = Math.min(99, line.quantity + quantity);
    else cart.push({ id, quantity });
    saveCart(`${product.title} added to cart. Cart has ${count()} ${count() === 1 ? "item" : "items"}.`); return true;
  }
  function quantityFromDetail() {
    const field = $("[data-detail-quantity]");
    if (!field) return 1;
    const raw = field.value;
    const value = Number(raw);
    const message = $("[data-quantity-error]");
    if (raw.trim() === "" || !/^\d+$/.test(raw) || !validQuantity(value)) {
      setStatus(message, "Enter a whole-number quantity from 1 to 99.", true); field.setAttribute("aria-invalid", "true"); field.focus(); return null;
    }
    field.removeAttribute("aria-invalid"); setStatus(message, ""); return value;
  }
  function renderCategories() {
    const root = $("[data-categories]");
    if (root) root.innerHTML = categories.map(category => `<button class="filter-chip${category === currentCategory ? " active" : ""}" type="button" data-category="${escape(category)}" aria-pressed="${category === currentCategory}">${escape(category)}</button>`).join("");
  }
  function imageMarkup(src, alt, cls = "") { return `<img class="${cls}" src="${escape(src || "assets/image-placeholder.svg")}" data-fallback-image alt="${escape(alt || "Product image")}" loading="lazy">`; }
  function card(product, index = 0, wishlistCard = false) {
    const saved = wishlist.includes(product.id);
    const html = `<article class="product-card" style="animation-delay:${Math.min(index * 30, 240)}ms"><div class="product-image-wrap"><button class="product-image-button" type="button" data-detail-open="${escape(product.id)}" aria-label="View ${escape(product.title)}">${imageMarkup(product.image, product.imageAlt || product.title)}</button><button class="wish-heart${saved ? " is-saved" : ""}" type="button" data-wishlist-toggle="${escape(product.id)}" aria-pressed="${saved}" aria-label="${saved ? "Remove from" : "Add to"} wishlist: ${escape(product.title)}">${saved ? "♥" : "♡"}</button></div><div class="product-card-copy"><span class="product-category">${escape(product.category)} · ${product.type === "digital" ? "Digital" : "Physical"}</span><h3><button class="product-title-button" type="button" data-detail-open="${escape(product.id)}">${escape(product.title)}</button></h3><p>${escape(product.description)}</p><div class="product-card-bottom"><strong>${formatMoney(product.price)}</strong>${product.originalPrice > product.price ? `<del>${formatMoney(product.originalPrice)}</del>` : ""}<button type="button" class="text-button" data-detail-open="${escape(product.id)}">View details →</button></div></div></article>`;
    return wishlistCard ? html.replace("</article>", `<button type="button" class="button button-dark wishlist-move" data-wishlist-move="${escape(product.id)}">Move to cart</button></article>`) : html;
  }
  function renderProducts() {
    const root = $("[data-product-grid]"); if (!root) return;
    const sort = $("[data-sort]")?.value || "featured";
    const list = products.filter(p => (currentCategory === "All" || p.category === currentCategory) && `${p.title} ${p.category} ${p.description}`.toLowerCase().includes(searchTerm.toLowerCase()));
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price); else if (sort === "price-desc") list.sort((a, b) => b.price - a.price); else if (sort === "name") list.sort((a, b) => a.title.localeCompare(b.title)); else list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    root.innerHTML = list.map((p, i) => card(p, i)).join("");
    const empty = $("[data-empty]"); if (empty) empty.hidden = list.length > 0; root.hidden = list.length === 0;
    const result = $("[data-results-status]"); if (result) result.textContent = `${list.length} ${list.length === 1 ? "item" : "items"}${searchTerm ? ` matching “${searchTerm}”` : ""}`;
  }
  function renderWishlist() {
    const root = $("[data-wishlist-grid]"); if (!root) { renderBadges(); return; }
    const saved = wishlist.map(directProduct).filter(Boolean); root.innerHTML = saved.map((p, i) => card(p, i, true)).join("");
    const empty = $("[data-wishlist-empty]"); if (empty) empty.hidden = saved.length > 0;
    renderBadges();
  }
  function changeWishlist(id) {
    const product = directProduct(id); if (!product) return;
    const removing = wishlist.includes(id);
    wishlist = removing ? wishlist.filter(value => value !== id) : [...wishlist, id];
    writeJSON(WISH_KEY, wishlist); renderProducts(); renderWishlist(); announce(removing ? `${product.title} removed from wishlist.` : `${product.title} added to wishlist.`);
  }
  function moveWishlistToCart(id) {
    const product = directProduct(id); if (!product || !addToCart(id, 1)) return;
    wishlist = wishlist.filter(value => value !== id); writeJSON(WISH_KEY, wishlist); renderWishlist(); renderProducts(); announce(`${product.title} moved from wishlist to cart.`);
  }
  function galleryImages(product) { return [...new Set([product.image, ...(Array.isArray(product.galleryImages) ? product.galleryImages : [])].filter(value => typeof value === "string" && value.trim()))]; }
  function renderDetail(id) {
    const product = directProduct(id); if (!product) return;
    selectedProduct = product; galleryIndex = 0;
    const dialog = $("[data-detail-dialog]"), target = $("[data-detail-content]"); if (!dialog || !target) return;
    const images = galleryImages(product), related = products.filter(p => p.id !== product.id && p.category === product.category).slice(0, 3);
    target.innerHTML = `<div class="detail-layout"><div class="detail-gallery"><div class="gallery-stage"><button type="button" data-gallery-prev aria-label="Previous product image">‹</button>${imageMarkup(images[0], product.imageAlt || product.title, "detail-main-image")}<button type="button" data-gallery-next aria-label="Next product image">›</button></div><div class="gallery-thumbnails" role="group" aria-label="Choose product image">${images.map((src, i) => `<button type="button" data-gallery-index="${i}" aria-label="Show image ${i + 1}" aria-pressed="${i === 0}">${imageMarkup(src, `${product.imageAlt || product.title}, image ${i + 1}`)}</button>`).join("")}</div></div><div class="detail-copy"><span class="product-category">${escape(product.category)} · ${product.type === "digital" ? "Digital" : "Physical"}</span><h2 id="detail-title">${escape(product.title)}</h2><p>${escape(product.description)}</p><p class="detail-price"><strong>${formatMoney(product.price)}</strong>${product.originalPrice > product.price ? ` <del>${formatMoney(product.originalPrice)}</del>` : ""}</p><p><strong>Format:</strong> ${escape(product.format || (product.type === "digital" ? "Digital download" : "Physical product"))}</p><p><strong>Availability:</strong> ${escape(product.availability || "Available")}</p>${product.type === "digital" && product.fileFormats?.length ? `<p><strong>File formats:</strong> ${product.fileFormats.map(escape).join(", ")}. Delivery only after verified payment.</p>` : ""}${product.type === "physical" ? `<label class="quantity-picker">Quantity <input type="number" min="1" max="99" step="1" value="1" inputmode="numeric" data-detail-quantity aria-describedby="quantity-error"></label><p class="inline-error" data-quantity-error aria-live="polite"></p>` : ""}<div class="detail-actions"><button class="button button-dark" type="button" data-add="${escape(product.id)}" data-close-detail>Add to cart</button><button class="button button-outline" type="button" data-buy-now="${escape(product.id)}">Buy now</button></div>${related.length ? `<div class="related-products"><h3>Related finds</h3>${related.map(p => `<button type="button" data-detail-open="${escape(p.id)}">${escape(p.title)} · ${formatMoney(p.price)}</button>`).join("")}</div>` : ""}</div></div>`;
    openDialog(dialog);
  }
  function renderCart() {
    cart = sanitizeCart(cart);
    const body = $("[data-cart-content]"), footer = $("[data-cart-footer]"); renderBadges(); if (!body || !footer) return;
    if (!cart.length) { body.innerHTML = '<div class="cart-empty"><span aria-hidden="true">✳</span><h3>Your bag is taking a breather.</h3><p>Find something thoughtful to bring home.</p></div>'; footer.innerHTML = '<button class="button button-dark" type="button" data-dialog-close>Continue shopping</button>'; return; }
    body.innerHTML = cart.map(line => { const product = directProduct(line.id); return `<article class="cart-row">${imageMarkup(product.image, "", "cart-thumb")}<div class="cart-row-copy"><span>${escape(product.category)}</span><h3>${escape(product.title)}</h3><strong>${formatMoney(product.price * line.quantity)}</strong><div class="quantity-controls"><button type="button" data-cart-quantity="${escape(product.id)}" data-delta="-1" aria-label="Decrease ${escape(product.title)} quantity">−</button><span aria-live="polite">${line.quantity}</span><button type="button" data-cart-quantity="${escape(product.id)}" data-delta="1" aria-label="Increase ${escape(product.title)} quantity">+</button></div></div><button class="remove-button" type="button" data-remove="${escape(product.id)}" aria-label="Remove ${escape(product.title)} from cart">Remove</button></article>`; }).join("");
    footer.innerHTML = `<div class="summary-line"><span>Subtotal (${count()} items)</span><strong>${formatMoney(subtotal())}</strong></div><p class="cart-footer-note">Shipping and taxes are not calculated here. Backend configuration is required.</p><button class="button button-outline" type="button" data-dialog-close>Continue shopping</button><button class="button button-dark" type="button" data-checkout-open>Proceed to checkout</button>`;
  }
  function renderCheckoutSummary() {
    const rows = $("[data-order-items]");
    if (rows) rows.innerHTML = cart.map(line => { const p = directProduct(line.id); return p ? `<div class="order-item"><span>${escape(p.title)} × ${line.quantity}<small>${p.type === "digital" ? "Digital" : "Physical"} · ${formatMoney(p.price)} each</small></span><strong>${formatMoney(p.price * line.quantity)}</strong></div>` : ""; }).join("");
    $$('[data-subtotal], [data-total]').forEach(node => node.textContent = formatMoney(subtotal()));
    const physical = cart.some(line => directProduct(line.id)?.type === "physical"), fields = $("[data-shipping-fields]");
    if (fields) { fields.hidden = !physical; $$('input', fields).forEach(input => { input.required = physical; }); }
  }
  function openCheckout() {
    if (!cart.length) return;
    const checkoutDialog = $("[data-checkout-dialog]");
    if (!checkoutDialog) return;
    renderCheckoutSummary(); setStatus($("[data-checkout-status]"), ""); openDialog(checkoutDialog);
  }
  function approvedAmazonURL(value) {
    try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password && (AMAZON_HOSTS.has(url.hostname.toLowerCase()) || (url.hostname.toLowerCase().startsWith("www.") && AMAZON_HOSTS.has(url.hostname.slice(4).toLowerCase()))) ? url.href : null; }
    catch { return null; }
  }
  function renderAffiliate() {
    const root = $("[data-amazon-carousel]"); if (!root) return;
    const enabled = window.STORE_AFFILIATE_ENABLED === true;
    const list = enabled ? affiliates.map(p => ({ product: p, url: p?.type === "affiliate" ? approvedAmazonURL(p.affiliateUrl) : null })).filter(row => row.url) : [];
    const disclosure = $("[data-affiliate-disclosure]"); if (disclosure) disclosure.textContent = enabled ? String(window.STORE_AFFILIATE_DISCLOSURE || "Affiliate disclosure: some links may earn a commission.") : "Amazon Picks are not enabled yet. Approved links and account-holder eligibility must be confirmed first.";
    root.innerHTML = list.length ? list.map(({ product: p, url }) => `<article class="amazon-card">${imageMarkup(p.image, p.imageAlt || p.title)}<h3>${escape(p.title)}</h3><p>${escape(p.description)}</p><a class="button button-outline" href="${escape(url)}" target="_blank" rel="sponsored noopener noreferrer">View on Amazon ↗</a></article>`).join("") : '<p class="amazon-empty">No approved picks are available yet.</p>';
  }
  function validateIndiaFields(form) {
    let valid = true;
    const phone = $("[name*=phone i], [name*=mobile i]", form);
    const pin = $("[name*=postal i], [name*=pin i]", form);
    const physical = cart.some(line => directProduct(line.id)?.type === "physical");
    const setError = (field, message) => {
      if (!field || field.closest("[hidden]")) return;
      valid = false; field.setAttribute("aria-invalid", "true");
      let error = field.parentElement.querySelector("[data-field-error]");
      if (!error) { error = document.createElement("span"); error.dataset.fieldError = ""; error.className = "inline-error"; error.id = `error-${field.name || "field"}`; field.parentElement.append(error); }
      error.textContent = message; field.setAttribute("aria-describedby", error.id);
    };
    const clearError = field => { if (!field) return; field.removeAttribute("aria-invalid"); field.removeAttribute("aria-describedby"); field.parentElement.querySelector("[data-field-error]")?.remove(); };
    [phone, pin].forEach(clearError);
    if (phone && !/^[6-9]\d{9}$/.test(phone.value.replace(/[\s-]/g, ""))) setError(phone, "Enter a valid 10-digit Indian mobile number.");
    if (physical && pin && !/^\d{6}$/.test(pin.value.trim())) setError(pin, "Enter a valid 6-digit PIN code.");
    if (!valid) { const bad = form.querySelector('[aria-invalid="true"]'); bad?.focus(); announce("Please correct the highlighted checkout fields."); }
    return valid;
  }
  function checkoutEndpoint() {
    if (window.STORE_CHECKOUT_ENABLED !== true) return null;
    const configured = String(window.STORE_CHECKOUT_ENDPOINT || "").trim();
    try { const url = new URL(configured); if (url.protocol !== "https:" || url.origin === location.origin) return null; return url.href; }
    catch { return null; }
  }
  function setupCheckout() {
    const form = $("[data-checkout-form]"); if (!form) return;
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const message = $("[data-checkout-status]"), button = $("[data-checkout-submit]");
      if (!cart.length) { setStatus(message, "Your bag is empty. Add a product before checkout.", true); announce("Checkout unavailable because your cart is empty."); return; }
      if (!form.reportValidity() || !validateIndiaFields(form)) { setStatus(message, "Please correct the highlighted information.", true); return; }
      const endpoint = checkoutEndpoint();
      if (!endpoint) { setStatus(message, "Secure checkout is currently being configured. No customer information was sent and no payment was attempted.", true); announce("Secure checkout is not available yet. No personal information was sent."); return; }
      const payload = { currency: "INR", customer: Object.fromEntries(new FormData(form).entries()), items: cart.map(line => ({ productId: line.id, quantity: line.quantity })) };
      button.disabled = true; setStatus(message, "Connecting to the configured secure checkout…");
      try {
        const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, credentials: "omit", body: JSON.stringify(payload) });
        if (!response.ok) throw new Error("Secure checkout could not create a session. No payment has been taken.");
        const result = await response.json();
        if (typeof result.checkoutUrl !== "string") throw new Error("No secure payment URL was returned. No payment has been taken.");
        const destination = new URL(result.checkoutUrl);
        if (destination.protocol !== "https:") throw new Error("The payment URL is not secure. No payment has been taken.");
        location.assign(destination.href);
      } catch (error) { setStatus(message, error.message || "Secure checkout is unavailable. No payment has been taken.", true); }
      finally { button.disabled = false; }
    });
  }
  function safeExternalURL(value, kind) {
    try {
      const url = new URL(String(value));
      const protocol = url.protocol.toLowerCase();
      if (kind === "email") return protocol === "mailto:" ? url.href : null;
      if (kind === "phone") return protocol === "tel:" ? url.href : null;
      return protocol === "https:" ? url.href : null;
    } catch { return null; }
  }
  function setupContact() {
    const email = safeExternalURL(String(window.STORE_CONTACT?.email || ""), "email"), emailNode = $("[data-contact-email]");
    if (emailNode) emailNode.innerHTML = email ? `<a href="${escape(email)}">${escape(String(window.STORE_CONTACT.email))}</a>` : "Not configured yet";
    const socialRoot = $("[data-social-links]");
    if (socialRoot) {
      const links = Array.isArray(window.STORE_CONTACT?.socials) ? window.STORE_CONTACT.socials : [];
      socialRoot.innerHTML = links.map(item => { const url = safeExternalURL(item?.url, "web"); return url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(item.name)} ↗</a>` : ""; }).filter(Boolean).join(" · ") || "Social profiles are not configured yet.";
    }
    $("[data-contact-form]")?.addEventListener("submit", event => {
      event.preventDefault(); const status = $("[data-contact-status]");
      if (!email) { setStatus(status, "The store support email is not configured yet.", true); return; }
      const data = new FormData(event.currentTarget); setStatus(status, "Opening your email application. Your message is not sent until you send it there.");
      location.href = `${email}?subject=${encodeURIComponent(`[Sitanshu Store] ${data.get("topic") || "Message"}`)}&body=${encodeURIComponent(`From: ${data.get("name")} (${data.get("email")})\n\n${data.get("message")}`)}`;
    });
    $("[data-newsletter-form]")?.addEventListener("submit", event => { event.preventDefault(); setStatus($("[data-newsletter-status]"), "Newsletter sign-up is not connected yet. Your address has not been saved.", true); });
  }
  function setupSearch() {
    $$('[data-search-form]').forEach(form => form.addEventListener("submit", event => {
      event.preventDefault(); searchTerm = $("[data-search-input]", form)?.value.trim() || ""; currentCategory = "All"; renderCategories(); renderProducts();
      if (document.body.dataset.page !== "home") location.href = `index.html?search=${encodeURIComponent(searchTerm)}#shop`; else $("#shop")?.scrollIntoView({ behavior: "smooth" });
    }));
    const params = new URLSearchParams(location.search); if (params.has("search")) { searchTerm = params.get("search") || ""; const input = $("[data-search-input]"); if (input) input.value = searchTerm; }
    $("[data-search-input]")?.addEventListener("input", event => { searchTerm = event.target.value.trim(); currentCategory = "All"; renderCategories(); renderProducts(); });
  }
  function setGallery(index) {
    if (!selectedProduct) return;
    const images = galleryImages(selectedProduct); if (!images.length) return;
    galleryIndex = (index + images.length) % images.length;
    const main = $("[data-gallery-main]"); if (main) { main.src = images[galleryIndex]; main.alt = selectedProduct.galleryAlt?.[galleryIndex] || selectedProduct.imageAlt || selectedProduct.title; }
    $$('[data-gallery-index]').forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.galleryIndex) === galleryIndex)));
  }
  function setUpEvents() {
    document.addEventListener("click", event => {
      const target = event.target instanceof Element ? event.target.closest("button,a,[data-detail-open]") : null;
      if (!target) return;
      if (target.dataset.wishlistToggle) { changeWishlist(target.dataset.wishlistToggle); return; }
      if (target.dataset.wishlistMove) { moveWishlistToCart(target.dataset.wishlistMove); return; }
      if (target.dataset.detailOpen) { renderDetail(target.dataset.detailOpen); return; }
      if (target.hasAttribute("data-gallery-prev")) { setGallery(galleryIndex - 1); return; }
      if (target.hasAttribute("data-gallery-next")) { setGallery(galleryIndex + 1); return; }
      if (target.dataset.galleryIndex !== undefined) { setGallery(Number(target.dataset.galleryIndex)); return; }
      if (target.dataset.add) {
        const amount = quantityFromDetail(); if (amount === null) return;
        if (addToCart(target.dataset.add, amount) && target.hasAttribute("data-close-detail")) closeDialog($("[data-detail-dialog]")); return;
      }
      if (target.dataset.buyNow) { const amount = quantityFromDetail(); if (amount !== null && addToCart(target.dataset.buyNow, amount)) openCheckout(); return; }
      if (target.dataset.cartQuantity) {
        const line = cart.find(item => item.id === target.dataset.cartQuantity); if (!line) return;
        const next = line.quantity + Number(target.dataset.delta);
        if (next < 1) { cart = cart.filter(item => item !== line); saveCart(`${directProduct(line.id).title} removed from cart.`); }
        else if (validQuantity(next)) { line.quantity = next; saveCart(`${directProduct(line.id).title} quantity changed to ${next}.`); }
        return;
      }
      if (target.dataset.remove) { const p = directProduct(target.dataset.remove); cart = cart.filter(item => item.id !== target.dataset.remove); saveCart(`${p?.title || "Product"} removed from cart.`); return; }
      if (target.matches("[data-cart-open]")) { renderCart(); openDialog($("[data-cart-dialog]")); return; }
      if (target.matches("[data-wishlist-open]")) { $("[data-wishlist-section]")?.scrollIntoView({ behavior: "smooth" }); $("#wishlist-title")?.focus?.(); return; }
      if (target.matches("[data-checkout-open]")) { openCheckout(); return; }
      if (target.matches("[data-dialog-close]")) { closeDialog(target.closest("dialog")); return; }
      if (target.dataset.category) { currentCategory = target.dataset.category; renderCategories(); renderProducts(); return; }
      if (target.hasAttribute("data-reset-filters")) { currentCategory = "All"; searchTerm = ""; const input = $("[data-search-input]"); if (input) input.value = ""; renderCategories(); renderProducts(); }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && activeDialog) { event.preventDefault(); closeDialog(activeDialog); return; }
      const element = event.target instanceof Element ? event.target : null;
      if (activeDialog === $("[data-detail-dialog]") && element && !element.matches("input,textarea,select,[contenteditable=true]")) {
        if (event.key === "ArrowLeft") { event.preventDefault(); setGallery(galleryIndex - 1); }
        if (event.key === "ArrowRight") { event.preventDefault(); setGallery(galleryIndex + 1); }
      }
    });
    $$('dialog').forEach(dialog => {
      dialog.addEventListener("close", onDialogClose);
      dialog.addEventListener("click", event => { if (event.target === dialog) closeDialog(dialog); });
      dialog.addEventListener("cancel", event => { event.preventDefault(); closeDialog(dialog); });
    });
    document.addEventListener("error", event => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement) || !image.hasAttribute("data-fallback-image") || image.dataset.fallbackApplied) return;
      image.dataset.fallbackApplied = "true"; image.src = "assets/image-placeholder.svg";
    }, true);
    $("[data-sort]")?.addEventListener("change", renderProducts);
    window.addEventListener("storage", event => {
      if (event.key === CART_KEY) { cart = sanitizeCart(readJSON(CART_KEY)); writeJSON(CART_KEY, cart); renderCart(); announce(`Cart updated in another tab. ${count()} items.`); }
      if (event.key === WISH_KEY) { const raw = readJSON(WISH_KEY); wishlist = (Array.isArray(raw) ? raw : []).map(x => typeof x === "string" ? x : x?.id).filter(id => typeof id === "string'" && directProduct(id)); renderWishlist(); renderProducts(); }
    });
  }
  function initialize() {
    initializeStorage(); ensureUI(); $$('[data-year]').forEach(node => node.textContent = String(new Date().getFullYear()));
    setupSearch(); setupContact(); setupCheckout(); setUpEvents(); renderCategories(); renderProducts(); renderWishlist(); renderCart(); renderAffiliate();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true }); else initialize();
})();
