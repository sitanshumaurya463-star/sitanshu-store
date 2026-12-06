# Sitanshu Store

A responsive, framework-free storefront for **Sitanshu Store — Books · Ideas · Creativity**. The original three main pages (`index.html`, `about.html`, `contact.html`) remain; product details and checkout are dialogs.

## Run locally

Serve the folder over HTTP (localStorage does not work consistently from `file://`): `python3 -m http.server 8000`, then open `http://localhost:8000`.

## Manage products

Edit `window.STORE_PRODUCTS` in `products.js`. Keep IDs unique, use numeric INR prices, accurate descriptions and authorized images. Example physical books use `type: "physical"`; digital books, templates and files use `type: "digital"`. Put public product artwork under `assets/` and use descriptive `imageAlt`. Paid downloads must never be stored at public URLs in this repository. Failed images fall back to `assets/image-placeholder.svg`.

Affiliate products are separate in `STORE_AFFILIATE_PRODUCTS`, excluded from cart and checkout, and disabled by default. Only enable after account-holder eligibility and authorization. Links are restricted to HTTPS Amazon domains and the visible disclosure remains in the picks section. Do not invent links, tracking IDs or scraped content.

## Checkout / GitHub Pages

This site is static and `/api/checkout/session` is not a GitHub Pages API. Checkout preview remains available, but `STORE_CHECKOUT_ENABLED` must explicitly be `true` and `STORE_CHECKOUT_ENDPOINT` must be a configured HTTPS endpoint before any customer information is sent. Set these only after the legally authorized account holder has a production backend. The backend must use trusted server-side catalogue pricing, validate customer/order data, calculate tax/shipping, create hosted payment sessions and verify signed payment status/webhooks before marking orders paid or issuing downloads. No personal UPI ID, payment credential or secret belongs in frontend files.

Client-side INR prices are display-only. The checkout UI does not claim payment success or generate fake order confirmations. Digital delivery, fulfillment, taxes, shipping and refunds require backend implementation.

## Accessibility / storage

Cart and wishlist localStorage are sanitized against the direct catalogue on load. Valid v1 cart entries migrate to v2. Dialogs support Escape, focus restoration and live announcements. Product image galleries have buttons, thumbnail navigation and arrow-key support. Contact/social URLs allow only HTTPS, mailto or tel as appropriate.

## Checks

This repository has no configured automated browser test runner or payment backend. Use manual checks on home/about/contact at narrow/mobile and desktop widths; verify keyboard operation, localStorage migration/corruption, image fallback, checkout-disabled behavior and contact links before deployment. No payment behavior can be verified without a real configured backend.
