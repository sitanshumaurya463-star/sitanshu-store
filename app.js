/* Sitanshu Store 2.0 interactions. Payments and downloads are never simulated client-side. */
(() => {
  "use strict";
  const products = Array.isArray(window.STORE_PRODUCTS) ? window.STORE_PRODUCTS : [];
  const affiliateProducts = Array.isArray(window.STORE_AFFILIATE_PRODUCTS) ? window.STORE_AFFILIATE_PRODUCTS : [];
  const allProducts = [...products.filter(p => p.type !== "affiliate"), ...affiliateProducts.filter(p => p.type === "affiliate")];
  const categories = Array.isArray(window.STORE_CATEGORIES) ? window.STORE_CATEGORIES : ["All"];
  const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const CART_KEY = "sitanshu-store-cart-v2", WISH_KEY = "sitanshu-store-wishlist-v1";
  let cart = readList(CART_KEY).filter(x => findProduct(x.id)?.type !== "affiliate");
  let wishlist = readList(WISH_KEY).map(x => typeof x === "string" ? x : x.id).filter(id => findProduct(id));
  let selectedProduct = null, quantity = 1, galleryIndex = 0, currentCategory = "All", searchTerm = "", lastFocus = null;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const findProduct = id => products.find(p => p.id === id);
  const currency = n => money.format(Number(n) || 0);
  function readList(key) { try { const x = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } }
  function persist(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  function status(el, text, error = false) { if (el) { el.textContent = text; el.classList.toggle("is-error", error); } }
  function createUI() {
    // Add controls inside existing pages; checkout and detail remain dialogs (no fourth page).
    const actions = $(".header-actions");
    if (actions && !$("[data-wishlist-open]")) actions.insertAdjacentHTML("beforeend", '<button class="wishlist-trigger" type="button" data-wishlist-open aria-label="Show wishlist">♡ <span data-wishlist-count>0</span></button>');
    const grid = $("[data-product-grid]");
    if (grid && !$("[data-wishlist-section]")) grid.closest(".shop-section")?.insertAdjacentHTML("beforeend", '<section class="wishlist-section" id="wishlist" data-wishlist-section aria-labelledby="wishlist-title"><div class="section-heading"><div><span class="eyebrow">Saved for later</span><h2 id="wishlist-title">Your <em>wishlist.</em></h2></div></div><div class="product-grid" data-wishlist-grid></div><p class="wishlist-empty" data-wishlist-empty>Your wishlist is waiting for something lovely.</p></section>');
    if (grid && !$("[data-amazon-picks]")) grid.closest(".shop-section")?.insertAdjacentHTML("beforeend", '<section class="amazon-section" id="amazon-picks" data-amazon-picks aria-labelledby="amazon-title"><div class="section-heading"><div><span class="eyebrow">Outside the collection</span><h2 id="amazon-title">Amazon <em>Picks.</em></h2></div><p>Curated finds, separate from products sold by Sitanshu Store.</p></div><div class="amazon-carousel" data-amazon-carousel tabindex="0" aria-label="Amazon Picks carousel"></div><p class="affiliate-disclosure" data-affiliate-disclosure></p></section>');
    if (!$('[data-detail-dialog]')) document.body.insertAdjacentHTML("beforeend", '<dialog class="site-dialog detail-dialog" data-detail-dialog aria-labelledby="detail-title"><button class="icon-button dialog-corner" data-dialog-close aria-label="Close product details">×</button><div data-detail-content></div></dialog>');
    if (!$('[data-cart-dialog]')) document.body.insertAdjacentHTML("beforeend", '<dialog class="site-dialog cart-dialog" data-cart-dialog aria-labelledby="cart-title"><div class="dialog-head"><div><span class="eyebrow">Your good finds</span><h2 id="cart-title">Shopping bag <span data-cart-title-count></span></h2></div><button class="icon-button" data-dialog-close aria-label="Close cart">×</button></div><div data-cart-content></div><div data-cart-footer></div></dialog>');
    if (!$('[data-checkout-dialog]')) document.body.insertAdjacentHTML("beforeend", '<dialog class="site-dialog checkout-dialog" data-checkout-dialog aria-labelledby="checkout-title"><div class="dialog-head"><div><span class="eyebrow">Secure checkout</span><h2 id="checkout-title">Your order</h2></div><button class="icon-button" data-dialog-close aria-label="Close checkout">×</button></div><form data-checkout-form><div class="checkout-fields"><label>Full name<input name="name" autocomplete="name" required></label><label>Email<input type="email" name="email" autocomplete="email" required></label><label>Phone<input type="tel" name="phone" autocomplete="tel" required></label><fieldset data-shipping-fields><legend>Shipping address (physical items)</legend><label>Address<input name="address" autocomplete="street-address"></label><label>City<input name="city" autocomplete="address-level2"></label><label>State<input name="state" autocomplete="address-level1"></label><label>PIN code<input name="postalCode" inputmode="numeric" autocomplete="postal-code"></label></fieldset></div><div class="order-summary"><h3>Order summary</h3><div data-order-items></div><div class="summary-line"><span>Subtotal</span><strong data-subtotal>₹0</strong></div><div class="summary-line"><span>Total</span><strong data-total>₹0</strong></div><p>Shipping and any applicable taxes are not estimated here; backend calculation is required.</p></div><p data-checkout-status role="status" aria-live="polite"></p><button class="button button-dark" type="submit" data-checkout-submit>Continue to secure payment</button></form></dialog>');
  }
  function showDialog(d) { if (!d) return; lastFocus = document.activeElement; if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  function hideDialog(d) { if (!d) return; if (d.close) d.close(); else d.removeAttribute("open"); if (lastFocus?.isConnected) lastFocus.focus(); }
  function count() { return cart.reduce((s, l) => s + l.quantity, 0); }
  function total() { return cart.reduce((s, l) => s + (findProduct(l.id)?.price || 0) * l.quantity, 0); }
  function sync() { persist(CART_KEY, cart); renderCart(); }
  function add(id, q = 1) { const p = findProduct(id); if (!p || p.type === "affiliate") return false; const line = cart.find(l => l.id === id); if (line) line.quantity = Math.min(99, line.quantity + q); else cart.push({ id, quantity: Math.min(99, Math.max(1, q)) }); sync(); return true; }
  function renderBadges() { $$('[data-cart-count]').forEach(n => n.textContent = count()); $$('[data-cart-title-count]').forEach(n => n.textContent = `(${count()})`); $$('[data-cart-open]').forEach(n => n.setAttribute("aria-label", `Open shopping bag, ${count()} items`)); $$('[data-wishlist-count]').forEach(n => n.textContent = wishlist.length); }
  function card(p, i = 0) {
    const saved = wishlist.includes(p.id), type = p.type === "digital" ? "Digital" : "Physical";
    return `<article class="product-card" style="animation-delay:${Math.min(i*30,240)}ms"><div class="product-image-wrap"><button class="product-image-button" data-detail-open="${esc(p.id)}" aria-label="View ${esc(p.title)}"><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}" loading="lazy"></button><button class="wish-heart${saved?' is-saved':''}" type="button" data-wishlist-toggle="${esc(p.id)}" aria-pressed="${saved}" aria-label="${saved?'Remove from':'Add to'} wishlist: ${esc(p.title)}">${saved?'♥':'♡'}</button></div><div class="product-card-copy"><span class="product-category">${esc(p.category)} · ${type}</span><h3><button class="product-title-button" data-detail-open="${esc(p.id)}">${esc(p.title)}</button></h3><p>${esc(p.description)}</p><div class="product-card-bottom"><strong>${currency(p.price)}</strong>${p.originalPrice > p.price ? `<del>${currency(p.originalPrice)}</del>`:''}<button type="button" class="text-button" data-detail-open="${esc(p.id)}">View details →</button></div></div></article>`;
  }
  function renderProducts() {
    const grid = $('[data-product-grid]'); if (!grid) return;
    let list = products.filter(p => (currentCategory === "All" || p.category === currentCategory) && `${p.title} ${p.category} ${p.description}`.toLowerCase().includes(searchTerm.toLowerCase()));
    const sort = $('[data-sort]')?.value || 'featured';
    if (sort === 'price-asc') list.sort((a,b)=>a.price-b.price); else if(sort==='price-desc') list.sort((a,b)=>b.price-a.price); else if(sort==='name') list.sort((a,b)=>a.title.localeCompare(b.title)); else list.sort((a,b)=>Number(!!b.featured)-Number(!!a.featured));
    grid.innerHTML = list.map(card).join(''); const empty = $('[data-empty]'); if(empty) empty.hidden = !!list.length; grid.hidden = !list.length;
    const result = $('[data-results-status]'); if(result) result.textContent = `${list.length} ${list.length===1?'item':'items'}${searchTerm?` matching “${searchTerm}”`:''}`;
  }
  function renderWishlist() { const root = $('[data-wishlist-grid]'); if (!root) return; const saved = wishlist.map(findProduct).filter(Boolean); root.innerHTML = saved.map(card).join(''); const empty = $('[data-wishlist-empty]'); if (empty) empty.hidden = saved.length > 0; renderBadges(); }
  function toggleWish(id) { if (!findProduct(id)) return; wishlist = wishlist.includes(id) ? wishlist.filter(x=>x!==id) : [...wishlist,id]; persist(WISH_KEY,wishlist); renderProducts(); renderWishlist(); }
  function gallery(p) { return [...new Set([p.image, ...(Array.isArray(p.galleryImages)?p.galleryImages:[])].filter(Boolean))]; }
  function renderDetail(id) {
    const p = findProduct(id); if (!p) return; selectedProduct = p; quantity = 1; galleryIndex = 0;
    const dlg = $('[data-detail-dialog]'), target = $('[data-detail-content]'); if (!target || !dlg) return;
    const images = gallery(p), related = products.filter(x=>x.id!==p.id && x.category===p.category).slice(0,3);
    target.innerHTML = `<div class="detail-layout"><div class="detail-gallery"><img data-gallery-main src="${esc(images[0])}" alt="${esc(p.imageAlt||p.title)}"><div class="gallery-thumbnails" role="group" aria-label="Product images">${images.map((src,i)=>`<button type="button" data-gallery-index="${i}" aria-label="Show image ${i+1}" aria-pressed="${i===0}"><img src="${esc(src)}" alt=""></button>`).join('')}</div></div><div class="detail-copy"><span class="product-category">${esc(p.category)} · ${p.type==='digital'?'Digital':'Physical'}</span><h2 id="detail-title">${esc(p.title)}</h2><p>${esc(p.description)}</p><p class="detail-price"><strong>${currency(p.price)}</strong>${p.originalPrice>p.price?` <del>${currency(p.originalPrice)}</del>`:''}</p><p><strong>Format:</strong> ${esc(p.format || (p.type==='digital'?'Digital download':'Physical product'))}</p><p><strong>Availability:</strong> ${esc(p.availability || 'Available')}</p>${p.type==='digital' && p.fileFormats?.length?`<p><strong>File formats:</strong> ${p.fileFormats.map(esc).join(', ')}. Delivery only after verified payment.</p>`:''}${p.type==='physical'?'<label class="quantity-picker">Quantity <input type="number" min="1" max="99" value="1" data-detail-quantity></label>':''}<div class="detail-actions"><button class="button button-dark" data-add="${esc(p.id)}" data-close-detail>Add to cart</button><button class="button button-outline" data-buy-now="${esc(p.id)}">Buy now</button></div>${related.length?`<div class="related-products"><h3>Related finds</h3>${related.map(x=>`<button data-detail-open="${esc(x.id)}">${esc(x.title)} · ${currency(x.price)}</button>`).join('')}</div>`:''}</div></div>`;
    showDialog(dlg);
  }
  function renderCart() {
    renderBadges(); const body = $('[data-cart-content]'), foot = $('[data-cart-footer]'); if (!body||!foot) return;
    cart = cart.filter(l => findProduct(l.id) && findProduct(l.id).type !== 'affiliate');
    if (!cart.length) { body.innerHTML='<div class="cart-empty"><span>✳</span><h3>Your bag is taking a breather.</h3><p>Find something thoughtful to bring home.</p></div>'; foot.innerHTML='<button class="button button-dark" data-dialog-close>Continue shopping</button>'; renderBadges(); return; }
    body.innerHTML=cart.map(l=>{const p=findProduct(l.id);return `<article class="cart-row"><img src="${esc(p.image)}" alt=""><div class="cart-row-copy"><span>${esc(p.category)}</span><h3>${esc(p.title)}</h3><strong>${currency(p.price*l.quantity)}</strong><div class="quantity-controls"><button data-cart-quantity="${esc(p.id)}" data-delta="-1" aria-label="Decrease ${esc(p.title)} quantity">−</button><span>${l.quantity}</span><button data-cart-quantity="${esc(p.id)}" data-delta="1" aria-label="Increase ${esc(p.title)} quantity">+</button></div></div><button class="remove-button" data-remove="${esc(p.id)}" aria-label="Remove ${esc(p.title)}">Remove</button></article>`}).join('');
    foot.innerHTML=`<div class="summary-line"><span>Subtotal (${count()} items)</span><strong>${currency(total())}</strong></div><p class="cart-footer-note">Shipping and taxes are not calculated here. Backend configuration required.</p><button class="button button-outline" data-dialog-close>Continue shopping</button><button class="button button-dark" data-checkout-open>Proceed to checkout</button>`;
  }
  function renderSummary() {
    const rows=$('[data-order-items]'); if(rows) rows.innerHTML=cart.map(l=>{const p=findProduct(l.id); return p?`<div class="order-item"><span>${esc(p.title)} × ${l.quantity}<small>${p.type==='digital'?'Digital':'Physical'} · ${currency(p.price)} each</small></span><strong>${currency(p.price*l.quantity)}</strong></div>`:''}).join('');
    $$('[data-subtotal],[data-total]').forEach(x=>x.textContent=currency(total())); const physical=cart.some(l=>findProduct(l.id)?.type==='physical'); const fs=$('[data-shipping-fields]'); if(fs){fs.hidden=!physical; $$('input',fs).forEach(i=>i.required=physical);}
  }
  function checkout() { if (!cart.length) return; hideDialog($('[data-cart-dialog]')); renderSummary(); status($('[data-checkout-status]'),''); showDialog($('[data-checkout-dialog]')); }
  function renderAffiliate() {
    const root=$('[data-amazon-carousel]'); if(!root) return;
    const enabled=window.STORE_AFFILIATE_ENABLED===true;
    const list=enabled?affiliateProducts.filter(p=>p.type==='affiliate' && /^https:\/\//.test(p.affiliateUrl||'') && p.affiliateUrl!=='APPROVED_AFFILIATE_LINK'):[];
    const disclosure=$('[data-affiliate-disclosure]'); if(disclosure) disclosure.textContent=enabled?String(window.STORE_AFFILIATE_DISCLOSURE||'Affiliate disclosure: some links may earn a commission.'): 'Amazon Picks are not enabled yet. Approved affiliate links and account eligibility must be configured first.';
    root.innerHTML=list.length?list.map(p=>`<article class="amazon-card"><img src="${esc(p.image)}" alt="${esc(p.imageAlt||p.title)}" loading="lazy"><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><a class="button button-outline" href="${esc(p.affiliateUrl)}" target="_blank" rel="sponsored noopener noreferrer">View on Amazon ↗</a></article>`).join(''):'<p class="amazon-empty">No approved picks are available yet.</p>';
  }
  function categoriesUI(){const root=$('[data-categories]'); if(root) root.innerHTML=categories.map(c=>`<button class="filter-chip${c===currentCategory?' active':''}" type="button" data-category="${esc(c)}" aria-pressed="${c===currentCategory}">${esc(c)}</button>`).join('');}
  function setupCheckout() {
    const form=$('[data-checkout-form]'); form?.addEventListener('submit',async e=>{e.preventDefault();const msg=$('[data-checkout-status]'), button=$('[data-checkout-submit]'); if(!cart.length){status(msg,'Your bag is empty.',true);return;} if(!form.reportValidity()) return;
      const payload={currency:'INR',customer:Object.fromEntries(new FormData(form).entries()),items:cart.map(l=>({productId:l.id,quantity:l.quantity}))}; button.disabled=true; status(msg,'Connecting to secure checkout…');
      try {const response=await fetch(window.STORE_CHECKOUT_ENDPOINT||'/api/checkout/session',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},credentials:'same-origin',body:JSON.stringify(payload)}); if(!response.ok) throw new Error(response.status===404?'Secure checkout is not configured. No payment has been taken.':'Checkout is unavailable. No payment has been taken.'); const result=await response.json(); if(typeof result.checkoutUrl!=='string') throw new Error('No secure payment URL was returned. No payment has been taken.'); const dest=new URL(result.checkoutUrl,location.origin); if(dest.protocol!=='https:' && dest.origin!==location.origin) throw new Error('Unsafe checkout URL. No payment has been taken.'); location.assign(dest.href);
      } catch(err){status(msg,err.message||'Checkout unavailable. No payment has been taken.',true);} finally{button.disabled=false;}
    });
  }
  function setupContact() {
    const email=String(window.STORE_CONTACT?.email||'').trim(), target=$('[data-contact-email]'); if(target) target.innerHTML=email?`<a href="mailto:${esc(email)}">${esc(email)}</a>`:'Not configured yet';
    const socials=$('[data-social-links]'); if(socials){const list=Array.isArray(window.STORE_CONTACT?.socials)?window.STORE_CONTACT.socials:[];socials.innerHTML=list.length?list.map(s=>`<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.name)} ↗</a>`).join(' · '):'Social profiles are not configured yet.';}
    $('[data-contact-form]')?.addEventListener('submit',e=>{e.preventDefault();status($('[data-contact-status]'),email?'Opening your email application. Your message is not sent until you send it there.':'The store support email is not configured yet.',!email);if(email){const d=new FormData(e.currentTarget);location.href=`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`[Sitanshu Store] ${d.get('topic')}`)}&body=${encodeURIComponent(`From: ${d.get('name')} (${d.get('email')})\n\n${d.get('message')}`)}`;}});
    $('[data-newsletter-form]')?.addEventListener('submit',e=>{e.preventDefault();status($('[data-newsletter-status]'),'Newsletter sign-up is not connected yet. Your address has not been saved.',true);});
  }
  function setupSearch(){ $$('[data-search-form]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();searchTerm=$('[data-search-input]',f)?.value.trim()||'';currentCategory='All';categoriesUI();renderProducts();if(document.body.dataset.page!=='home')location.href=`index.html?search=${encodeURIComponent(searchTerm)}#shop`;else $('#shop')?.scrollIntoView({behavior:'smooth'});})); const q=new URLSearchParams(location.search).get('search'); if(q!==null){searchTerm=q;const input=$('[data-search-input]');if(input)input.value=q;} $('[data-search-input]')?.addEventListener('input',e=>{searchTerm=e.target.value.trim();currentCategory='All';categoriesUI();renderProducts();}); }
  function setupMenu(){const btn=$('[data-menu-toggle]'),nav=$('[data-nav]');btn?.addEventListener('click',()=>{const open=nav.classList.toggle('open');btn.setAttribute('aria-expanded',String(open));btn.setAttribute('aria-label',open?'Close navigation':'Open navigation');});}
  function events(){document.addEventListener('click',e=>{const t=e.target.closest('button,a,[data-detail-open]');if(!t)return;
    if(t.dataset.wishlistToggle){toggleWish(t.dataset.wishlistToggle);return;}
    if(t.dataset.detailOpen){renderDetail(t.dataset.detailOpen);return;}
    if(t.dataset.galleryIndex!==undefined){galleryIndex=Number(t.dataset.galleryIndex);const imgs=gallery(selectedProduct);const main=$('[data-gallery-main]');if(main&&imgs[galleryIndex])main.src=imgs[galleryIndex];$$('[data-gallery-index]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.galleryIndex)===galleryIndex)));return;}
    if(t.dataset.add){const p=findProduct(t.dataset.add);if(p?.type==='affiliate')return; const q=Number($('[data-detail-quantity]')?.value)||1;add(t.dataset.add,q);if(t.hasAttribute('data-close-detail'))hideDialog($('[data-detail-dialog]'));return;}
    if(t.dataset.buyNow){if(add(t.dataset.buyNow,Number($('[data-detail-quantity]')?.value)||1)){hideDialog($('[data-detail-dialog]'));checkout();}return;}
    if(t.dataset.cartQuantity){const line=cart.find(x=>x.id===t.dataset.cartQuantity);if(line){line.quantity=Math.max(0,Math.min(99,line.quantity+Number(t.dataset.delta)));if(!line.quantity)cart=cart.filter(x=>x!==line);sync();}return;}
    if(t.dataset.remove){cart=cart.filter(x=>x.id!==t.dataset.remove);sync();return;}
    if(t.matches('[data-cart-open]')){renderCart();showDialog($('[data-cart-dialog]'));return;}
    if(t.matches('[data-wishlist-open]')){$('[data-wishlist-section]')?.scrollIntoView({behavior:'smooth'});return;}
    if(t.matches('[data-checkout-open]')){checkout();return;}
    if(t.matches('[data-dialog-close]')){hideDialog(t.closest('dialog'));return;}
    if(t.dataset.category){currentCategory=t.dataset.category;categoriesUI();renderProducts();return;}
    if(t.hasAttribute('data-reset-filters')){currentCategory='All';searchTerm='';const input=$('[data-search-input]');if(input)input.value='';categoriesUI();renderProducts();}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape') return;});
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)hideDialog(d);}));
  $('[data-sort]')?.addEventListener('change',renderProducts);
  }
  function init(){createUI();$$('[data-year]').forEach(n=>n.textContent=new Date().getFullYear());setupMenu();setupSearch();setupContact();setupCheckout();events();categoriesUI();renderProducts();renderWishlist();renderCart();renderAffiliate();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
