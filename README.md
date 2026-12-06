# Sitanshu Store

A responsive, framework-free storefront for **Sitanshu Store — Books · Ideas · Creativity**. It keeps the original three main pages (`index.html`, `about.html`, `contact.html`); product details and guest checkout use accessible dialogs, not extra pages.

## Run locally

No build step or package install is needed. Serve over HTTP so browser storage works:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Wishlist and cart are saved in localStorage for this browser.

## Manage products (beginner guide)

Edit `window.STORE_PRODUCTS` in `products.js`. Each object is a direct Sitanshu Store product. Keep `id` unique; use `price` as a number of **Indian rupees** (149 displays using INR formatting), not a string with a currency symbol. Change title, category, complete description, price and image path to your actual offering. Add categories to `STORE_CATEGORIES` if needed.

### Add a physical book

Copy an object and use `type: "physical"`. Set `format`, `availability`, and a clear image alt text. Physical checkout asks for shipping details, but no shipping fee is guessed in the browser.

```js
{ id: "book-001", title: "My Printed Book", category: "Books",
  description: "Write the full, accurate description here.", price: 299,
  image: "assets/books/book-cover.jpg", imageAlt: "My Printed Book cover",
  type: "physical", format: "Paperback", availability: "Available" }
```

### Add an ebook or digital product / template

Use `type: "digital"`, add `fileFormats` (for example `[`PDF`]` as ` ["PDF"]`) and the format. **Never place private file URLs or downloadable paid files in this public repository.** The server must issue access only after payment verification.

```js
{ id: "digital-001", title: "My Digital Book", category: "eBooks",
  description: "Book description.", price: 149,
  image: "assets/books/digital-cover.jpg", imageAlt: "My Digital Book cover",
  type: "digital", format: "eBook", fileFormats: ["PDF"] }
```

For templates, use a category such as `Templates & Planners`, the same digital type, and explain compatible formats in the description. For photographs, put authorized image files in `assets/` and use a relative path such as `assets/templates/planner.jpg`; provide descriptive `imageAlt`. Optional `galleryImages: ["assets/books/back-cover.jpg"]` adds image gallery thumbnails.

### Affiliate products / Amazon Picks

Affiliate items are managed separately in `STORE_AFFILIATE_PRODUCTS`; they do not appear in the direct catalogue, cart, or checkout. Amazon Picks remain disabled by default. Only enable `STORE_AFFILIATE_ENABLED` after an eligible account holder has an approved Associates relationship and adds approved links and authorized images/data. Do not invent IDs, links or product content or scrape Amazon. Affiliate destinations open in a new tab with sponsored/noopener/noreferrer attributes and the section displays a disclosure. Include Amazon's required Associate statement only after eligibility and approval are confirmed.

```js
{ id: "affiliate-001", title: "Approved product", category: "Amazon Picks",
  description: "Accurate short description.", type: "affiliate",
  affiliateUrl: "APPROVED_AFFILIATE_LINK", image: "assets/affiliate/product.jpg",
  imageAlt: "Authorized product image" }
```

Replace `APPROVED_AFFILIATE_LINK` with the actual authorized HTTPS URL only when ready; never put affiliate products in `STORE_PRODUCTS`.

## Checkout, INR and payment security

The storefront uses `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`. Frontend prices are display-only and untrusted. Checkout sends product IDs, quantities and customer/shipping details to `STORE_CHECKOUT_ENDPOINT`; it never marks an order paid or grants a download. If the endpoint is missing or fails, the UI clearly reports that no payment was taken. Do not put personal UPI details, payment secrets or privileged credentials into frontend code.

Before accepting orders, configure a secure backend that:

1. Re-reads product prices, types and stock from a trusted server catalogue and validates quantities and customer data.
2. Calculates shipping and applicable taxes server-side (none are invented or shown as charges by this UI) and creates a pending order.
3. Uses an authorized payment account and secrets held only server-side to create a hosted payment session.
4. Verifies the payment provider signature/status server-side and reconciles signed webhooks idempotently; redirects alone are not payment proof.
5. Marks orders paid and fulfills physical items or issues short-lived protected digital download links only after verification.
6. Uses HTTPS, validation, rate limiting, appropriate CSRF/origin protection, privacy/retention rules, refunds and fulfillment processes.

Keep payment integration disabled until the legally authorized account holder and production backend are configured and tested. No personal UPI ID belongs in this repository.

## Contact and launch checklist

`STORE_CONTACT` intentionally has no contact details configured. Add real controlled support channels before launch. Publish accurate shipping, refund, privacy, digital-delivery, support and tax policies; verify product pricing, stock, images and backend INR configuration. No customer ratings are fabricated.

## Accessibility and testing

Semantic labels, keyboard-operable controls, dialog focus handling, status announcements, responsive layouts and reduced-motion support are included. Manual testing should cover the home/about/contact pages, product detail/gallery, cart and persistence, wishlist, checkout validation/backend-unavailable state, affiliate-disabled state and narrow viewport layouts. The repository has no configured browser test runner/backend, so verify payment only in a backend/provider test environment; never infer successful payment from the frontend.
