# Sitanshu Store

A small, responsive, framework-free storefront for **Sitanshu Store — Books · Ideas · Creativity**. The project is intentionally plain HTML, CSS and JavaScript so it is straightforward to maintain.

## Run locally

There is no build step or package install. Serve this folder over HTTP (rather than opening individual files with `file://`, which may restrict browser storage and checkout requests):

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. The home, about and contact pages are `index.html`, `about.html` and `contact.html`. Checkout is an accessible dialog, not a fourth page.

## Add or edit products

Edit `window.STORE_PRODUCTS` in `products.js`. Each entry has an `id`, `title`, `category`, `description`, `price`, `image`, `imageAlt` and `type` (`physical` or `digital`). Optional fields include `originalPrice`, `featured`, `fileFormats` for digital products, and `rating` / `reviewCount` only when genuine review data exists. The catalogue currently contains illustrative starter content and sample prices: replace it with real product listings before launch. Product images currently use remote Unsplash image URLs; replace them with licensed store-owned assets for production.

Categories are configured in `window.STORE_CATEGORIES`. No rating is shown when the product has no supplied rating data; the sample products do not claim customer reviews.

## Checkout and Razorpay: backend required

The storefront does **not** collect card details, load a Razorpay secret, claim that payment succeeded, or grant downloads. On checkout submit it sends product IDs, quantities and customer/shipping details to the same-origin endpoint configured by `window.STORE_CHECKOUT_ENDPOINT` in `products.js` (default: `/api/checkout/session`). With the current static repository this endpoint does not exist, so the page clearly reports that secure checkout is unavailable and that no payment was taken.

A production backend should:

1. Re-read product IDs and prices from a trusted server-side catalogue; never trust browser prices or totals.
2. Validate stock, product type, quantity and shipping destinations, then create a pending order.
3. Create a Razorpay order using server-side credentials stored only in environment variables / a secrets manager. Return a short-lived hosted checkout URL as `{ "checkoutUrl": "https://…" }` to the browser. Do not expose the Razorpay key secret.
4. Verify the Razorpay signature and payment status on the server (and reconcile signed webhooks idempotently) before marking an order paid. Browser redirects are not proof of payment.
5. Only after verified payment, issue a short-lived, authorized download link for digital files stored privately (PDF, ZIP, EPUB, etc.). Never put protected files or permanent download URLs in this static catalogue.
6. For physical items, persist the validated shipping address, calculate shipping/tax server-side and provide fulfillment and delivery updates.

Keep test and live credentials separate. Configure HTTPS, rate limiting, input validation, CSRF/origin protections as appropriate, privacy/retention rules, order emails, cancellation/refund handling and operational monitoring before accepting live orders. No backend credentials were provided, so Razorpay and verified digital delivery remain pending.

## Contact, newsletter and launch checklist

`STORE_CONTACT` in `products.js` intentionally has a blank email and no social profiles. Set these to real, controlled store channels before launch. The contact form does not pretend to send: once a support email is configured it prepares a message in the visitor's email application; otherwise it explains support is not configured. Newsletter signup is an interface only and explicitly does not save addresses until a mailing provider is connected.

Before launch, also add the real store address/social profiles, product photos and prices, shipping/refund/privacy/digital-product policies, support hours, currency/tax/shipping rules, and a production HTTPS host. The current storefront uses USD as its display currency; update the formatter and server-side currency consistently if the store sells in another currency.

## Accessibility and performance

The pages use semantic landmarks, labels, keyboard-operable controls, dialog labels, live status regions, responsive layouts, lazy-loaded product images and reduced-motion preferences. Fonts and sample photos are externally hosted; self-host licensed assets if you need to avoid third-party requests.
