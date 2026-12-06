/* Sitanshu Store storefront interactions. No payment or form success is simulated here. */
(() => {
  "use strict";
  const products = Array.isArray(window.STORE_PRODUCTS) ? window.STORE_PRODUCTS : [];
  const categories = Array.isArray(window.STORE_CATEGORIES) ? window.STORE_CATEGORIES : ["All"];
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const storageKey = "sitanshu-store-cart-v1";
  let cart = readCart();
  let currentCategory = "All";
  let searchTerm = "";
  let lastFocus = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const findProduct = id => products.find(product => product.id === id);
  const currency = amount => money.format(amount);

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter(line => findProduct(line.id) && Number.isInteger(line.quantity) && line.quantity > 0)
        .map(line => ({ id: line.id, quantity: Math.min(line.quantity, 99) }));
    } catch { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch { /* Storage may be unavailable in private browsing. */ }
    renderCart();
  }
  function cartCount() { return cart.reduce((sum, line) => sum + line.quantity, 0); }
  function subtotal() { return cart.reduce((sum, line) => sum + (findProduct(line.id)?.price || 0) * line.quantity, 0); }
  function setStatus(element, message, error = false) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("is-error", error);
  }
  function openDialog(dialog) {
    if (!dialog) return;
    lastFocus = document.activeElement;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    if (lastFocus?.isConnected) lastFocus.focus();
  }
  function addToCart(id, quantity = 1) {
    if (!findProduct(id)) return;
    const line = cart.find(item => item.id === id);
    if (line) line.quantity = Math.min(99, line.quantity + quantity);
    else cart.push({ id, quantity: Math.min(99, quantity) });
    saveCart();
  }
  function updateQuantity(id, amount) {
    const line = cart.find(item => item.id === id);
    if (!line) return;
    line.quantity = Math.max(0, Math.min(99, line.quantity + amount));
    if (!line.quantity) cart = cart.filter(item => item.id !== id);
    saveCart();
  }
  function renderBadges() {
    const count = cartCount();
    $$('[data-cart-count]').forEach(node => node.textContent = count);
    $$('[data-cart-title-count]').forEach(node => node.textContent = `(${count})`);
    $$('[data-cart-open]').forEach(node => node.setAttribute("aria-label", `Open shopping bag, ${count} item${count === 1 ? "" : "s"}`));
  }

  function renderCategories() {
    const root = $("[data-categories]");
    if (!root) return;
    root.innerHTML = categories.map(category => `<button class="filter-chip${category === currentCategory ? " active" : ""}" type="button" data-category="${escapeHTML(category)}" aria-pressed="${category === currentCategory}">${escapeHTML(category)}</button>`).join("");
  }
  function productCard(product, index) {
    const price = currency(product.price);
    const original = product.originalPrice && product.originalPrice > product.price ? `<span class="original-price">${currency(product.originalPrice)}</span>` : "";
    const label = product.type === "digital" ? "Digital" : "Physical";
    const rating = Number.isFinite(product.rating) && product.rating > 0 ? `<span class="product-rating" aria-label="Rated ${product.rating} out of 5">★ ${escapeHTML(product.rating)}${product.reviewCount ? ` (${escapeHTML(product.reviewCount)})` : ""}</span>` : "";
    return `<article class="product-card" style="animation-delay:${Math.min(index * 35, 280)}ms"><div class="product-image-wrap" data-detail-open="${escapeHTML(product.id)}" tabindex="0" role="button" aria-label="View details for ${escapeHTML(product.title)}"><img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.imageAlt || product.title)}" loading="lazy" decoding="async"><span class="product-label">${label}</span><button class="quick-add" type="button" data-add="${escapeHTML(product.id)}" aria-label="Add ${escapeHTML(product.title)} to bag">+</button></div><div class="product-info"><span class="product-category">${escapeHTML(product.category)}</span><h3 class="product-title"><button type="button" data-detail-open="${escapeHTML(product.id)}">${escapeHTML(product.title)}</button></h3><p class="product-description">${escapeHTML(product.description)}</p><div class="product-price-row"><span class="product-price">${price}</span>${original}${rating}</div></div></article>`;
  }
  function renderProducts() {
    const grid = $("[data-product-grid]");
    if (!grid) return;
    const sort = $("[data-sort]")?.value || "featured";
    let visible = products.filter(product => {
      const matchesCategory = currentCategory === "All" || product.category === currentCategory;
      const haystack = `${product.title} ${product.category} ${product.description}`.toLowerCase();
      return matchesCategory && haystack.includes(searchTerm.toLowerCase());
    });
    if (sort === "price-asc") visible.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") visible.sort((a, b) => b.price - a.price);
    else if (sort === "name") visible.sort((a, b) => a.title.localeCompare(b.title));
    else visible.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    grid.innerHTML = visible.map(productCard).join("");
    const status = $("[data-results-status]");
    if (status) status.textContent = `${visible.length} ${visible.length === 1 ? "item" : "items"}${searchTerm ? ` matching “${searchTerm}”` : ""}`;
    const empty = $("[data-empty]");
    if (empty) empty.hidden = visible.length > 0;
    grid.hidden = visible.length === 0;
  }
  function renderProductDetail(id) {
    const product = findProduct(id);
    const target = $("[data-detail-content]");
    const dialog = $("[data-detail-dialog]");
    if (!product || !target || !dialog) return;
    const formats = product.type === "digital" && product.fileFormats?.length ? `<p><strong>File formats:</strong> ${product.fileFormats.map(escapeHTML).join(", ")}. Files are released only after verified payment.</p>` : `<p><strong>Delivery:</strong> Physical item. Shipping availability and final delivery options are confirmed at secure checkout.</p>`;
    const rating = Number.isFinite(product.rating) && product.rating > 0 ? `<p class="product-rating">★ ${escapeHTML(product.rating)}${product.reviewCount ? ` · ${escapeHTML(product.reviewCount)} reviews` : ""}</p>` : "";
    target.innerHTML = `<div class="detail-layout"><img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.imageAlt || product.title)}"><div class="detail-copy"><span class="product-category">${escapeHTML(product.category)}</span><h2 id="detail-title">${escapeHTML(product.title)}</h2>${rating}<p>${escapeHTML(product.description)}</p>${formats}<p class="detail-price">${currency(product.price)}${product.originalPrice && product.originalPrice > product.price ? ` <span class="original-price">${currency(product.originalPrice)}</span>` : ""}</p><div class="detail-actions"><button class="button button-dark" type="button" data-add="${escapeHTML(product.id)}" data-close-detail>Add to bag <span>＋</span></button><button class="button button-light" type="button" data-buy-now="${escapeHTML(product.id)}">Buy now <span>↗</span></button></div></div></div>`;
    openDialog(dialog);
  }

  function renderCart() {
    renderBadges();
    const content = $("[data-cart-content]");
    const footer = $("[data-cart-footer]");
    if (!content || !footer) return;
    if (!cart.length) {
      content.innerHTML = `<div class="cart-empty"><span>✳</span><h3>Your bag is taking a breather.</h3><p>Find something thoughtful to bring home.</p></div>`;
      footer.innerHTML = `<a class="button button-dark" href="index.html#shop" data-dialog-close>Explore the collection <span>↗</span></a>`;
      return;
    }
    content.innerHTML = cart.map(line => {
      const product = findProduct(line.id);
      if (!product) return "";
      return `<article class="cart-row"><img src="${escapeHTML(product.image)}" alt="" loading="lazy"><div><span class="cart-row-category">${escapeHTML(product.category)}</span><h3 class="cart-row-title">${escapeHTML(product.title)}</h3><span class="cart-row-price">${currency(product.price * line.quantity)}</span><div class="quantity-controls" aria-label="Quantity for ${escapeHTML(product.title)}"><button type="button" data-quantity="${escapeHTML(product.id)}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${line.quantity}</span><button type="button" data-quantity="${escapeHTML(product.id)}" data-delta="1" aria-label="Increase quantity">+</button></div></div><button class="remove-item" type="button" data-remove="${escapeHTML(product.id)}">Remove</button></article>`;
    }).join("");
    footer.innerHTML = `<div class="summary-line"><span>Subtotal (${cartCount()} items)</span><strong>${currency(subtotal())}</strong></div><p class="cart-footer-note">Shipping and taxes are calculated by secure checkout.</p><button class="button button-dark" type="button" data-checkout-open>Continue to checkout <span>↗</span></button>`;
  }
  function renderCheckoutSummary() {
    const items = $("[data-order-items]");
    const total = currency(subtotal());
    if (items) items.innerHTML = cart.map(line => {
      const product = findProduct(line.id);
      return product ? `<div class="order-item"><span>${escapeHTML(product.title)} × ${line.quantity}</span><strong>${currency(product.price * line.quantity)}</strong></div>` : "";
    }).join("");
    $$('[data-subtotal], [data-total]').forEach(node => node.textContent = total);
    const hasPhysical = cart.some(line => findProduct(line.id)?.type !== "digital");
    const shipping = $("[data-shipping-fields]");
    if (shipping) {
      shipping.hidden = !hasPhysical;
      $$('input', shipping).forEach(input => { input.required = hasPhysical; });
    }
  }
  function showCheckout() {
    if (!cart.length) return;
    closeDialog($("[data-cart-dialog]"));
    renderCheckoutSummary();
    setStatus($("[data-checkout-status]"), "");
    openDialog($("[data-checkout-dialog]"));
  }

  function setupSearch() {
    $$('[data-search-form]').forEach(form => form.addEventListener("submit", event => {
      event.preventDefault();
      const input = $("[data-search-input]", form);
      searchTerm = input?.value.trim() || "";
      currentCategory = "All";
      renderCategories();
      renderProducts();
      if (document.body.dataset.page !== "home") window.location.href = `index.html?search=${encodeURIComponent(searchTerm)}#shop`;
      else $("#shop")?.scrollIntoView({ behavior: "smooth" });
    }));
    const params = new URLSearchParams(location.search);
    if (params.has("search")) {
      searchTerm = params.get("search") || "";
      const input = $("[data-search-input]");
      if (input) input.value = searchTerm;
    }
    const input = $("[data-search-input]");
    input?.addEventListener("input", () => {
      searchTerm = input.value.trim();
      currentCategory = "All";
      renderCategories();
      renderProducts();
    });
  }
  function setupMenu() {
    const toggle = $("[data-menu-toggle]");
    const nav = $("[data-nav]");
    toggle?.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });
  }
  function setupConfigurableContact() {
    const email = String(window.STORE_CONTACT?.email || "").trim();
    const emailNode = $("[data-contact-email]");
    if (emailNode) {
      emailNode.textContent = email || "Not configured yet";
      if (email) { emailNode.innerHTML = `<a href="mailto:${escapeHTML(email)}">${escapeHTML(email)}</a>`; }
    }
    const socialRoot = $("[data-social-links]");
    if (socialRoot) {
      const socials = Array.isArray(window.STORE_CONTACT?.socials) ? window.STORE_CONTACT.socials : [];
      socialRoot.innerHTML = socials.length ? socials.map(item => `<a href="${escapeHTML(item.url)}" rel="noopener noreferrer" target="_blank">${escapeHTML(item.name)} ↗</a>`).join(" · ") : "Social links coming soon";
    }
    const contactForm = $("[data-contact-form]");
    contactForm?.addEventListener("submit", event => {
      event.preventDefault();
      const status = $("[data-contact-status]");
      if (!email) {
        setStatus(status, "Your message is ready, but the store has no support email configured yet. Please check back after support is set up.", true);
        return;
      }
      const data = new FormData(contactForm);
      const subject = encodeURIComponent(`[Sitanshu Store] ${data.get("topic")}`);
      const body = encodeURIComponent(`From: ${data.get("name")} (${data.get("email")})\n\n${data.get("message")}`);
      setStatus(status, "Opening your email application. Your message has not been sent until you send it there.");
      window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
    });
    $("[data-newsletter-form]")?.addEventListener("submit", event => {
      event.preventDefault();
      setStatus($("[data-newsletter-status]"), "Newsletter sign-up is not connected yet. Your address has not been saved.", true);
    });
  }
  function setupCheckout() {
    const form = $("[data-checkout-form]");
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      const status = $("[data-checkout-status]");
      const submit = $("[data-checkout-submit]");
      if (!cart.length) { setStatus(status, "Your bag is empty. Add an item before continuing.", true); return; }
      if (!form.reportValidity()) return;
      const payload = {
        customer: Object.fromEntries(new FormData(form).entries()),
        items: cart.map(line => ({ productId: line.id, quantity: line.quantity }))
      };
      submit.disabled = true;
      setStatus(status, "Connecting to secure checkout…");
      try {
        const response = await fetch(window.STORE_CHECKOUT_ENDPOINT || "/api/checkout/session", {
          method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(payload), credentials: "same-origin"
        });
        if (!response.ok) throw new Error(response.status === 404 ? "The secure checkout service is not configured yet. No payment has been taken." : "Secure checkout could not create an order. No payment has been taken.");
        const result = await response.json();
        if (typeof result.checkoutUrl !== "string") throw new Error("The checkout service returned no secure payment URL. No payment has been taken.");
        const destination = new URL(result.checkoutUrl, window.location.origin);
        if (destination.protocol !== "https:" && destination.origin !== window.location.origin) throw new Error("The checkout service returned an unsafe URL. Please contact store support.");
        window.location.assign(destination.href);
      } catch (error) {
        setStatus(status, error.message || "Secure checkout is unavailable. No payment has been taken.", true);
      } finally { submit.disabled = false; }
    });
  }
  function setupEvents() {
    document.addEventListener("click", event => {
      const add = event.target.closest("[data-add]");
      if (add) {
        addToCart(add.dataset.add);
        if (add.hasAttribute("data-close-detail")) closeDialog($("[data-detail-dialog]"));
        return;
      }
      const buy = event.target.closest("[data-buy-now]");
      if (buy) { addToCart(buy.dataset.buyNow); closeDialog($("[data-detail-dialog]")); showCheckout(); return; }
      const detail = event.target.closest("[data-detail-open]");
      if (detail) { renderProductDetail(detail.dataset.detailOpen); return; }
      const category = event.target.closest("[data-category]");
      if (category) { currentCategory = category.dataset.category; renderCategories(); renderProducts(); return; }
      const quantity = event.target.closest("[data-quantity]");
      if (quantity) { updateQuantity(quantity.dataset.quantity, Number(quantity.dataset.delta)); return; }
      const remove = event.target.closest("[data-remove]");
      if (remove) { cart = cart.filter(line => line.id !== remove.dataset.remove); saveCart(); return; }
      if (event.target.closest("[data-cart-open]")) { renderCart(); openDialog($("[data-cart-dialog]")); return; }
      if (event.target.closest("[data-checkout-open]")) { showCheckout(); return; }
      const close = event.target.closest("[data-dialog-close]");
      if (close) { closeDialog(close.closest("dialog")); return; }
      const reset = event.target.closest("[data-reset-filters]");
      if (reset) { currentCategory = "All"; searchTerm = ""; const input = $("[data-search-input]"); if (input) input.value = ""; renderCategories(); renderProducts(); }
    });
    document.addEventListener("keydown", event => {
      const detail = event.target.closest?.("[data-detail-open]");
      if (detail && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); renderProductDetail(detail.dataset.detailOpen); }
    });
    $$('dialog').forEach(dialog => dialog.addEventListener("click", event => {
      if (event.target === dialog) closeDialog(dialog);
    }));
    $("[data-sort]")?.addEventListener("change", renderProducts);
  }

  function init() {
    $$('[data-year]').forEach(node => node.textContent = new Date().getFullYear());
    setupMenu(); setupSearch(); setupConfigurableContact(); setupCheckout(); setupEvents();
    renderCategories(); renderProducts(); renderCart();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true }); else init();
})();
