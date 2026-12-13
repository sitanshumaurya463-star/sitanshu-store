# Sitanshu Store

A responsive, framework-free storefront for **Sitanshu Store — Books · Ideas · Creativity**. The home, about and contact pages, navigation, responsive layout, and local-cart functionality remain separate from external Amazon listings.

## Run locally

Serve the folder over HTTP (localStorage does not work consistently from `file://`): `python3 -m http.server 8000`, then open `http://localhost:8000`.

## Manage products

Edit `window.STORE_PRODUCTS` in `products.js` for genuine first-party store products. The Amazon Picks list is separately maintained in `window.STORE_AFFILIATE_PRODUCTS` and never enters the local cart, wishlist, product details, or checkout. Use verified product information and authorized images only; omit unknown prices, categories, descriptions, ratings, reviews, and images rather than guessing.

The prior illustrative catalogue was removed: The Creative Habit, Slow Mornings, The Idea Garden, Color Studies No. 01, A Little Drawing Course, Everyday Notes, The Focus Kit, The Weekly Pages, Little Landscapes, For a Curious Mind, The Desk Companion, and The Learning Map. No first-party listings remain configured until genuine product details are supplied.

## Amazon Picks and affiliate setup

Eight Amazon URLs are stored verbatim in `products.js`. The product titles, images, descriptions, categories, prices, ratings, reviews, and availability have not been verified, so cards use neutral numbered titles and identify missing listing details. No prices or product-specific claims are displayed.

Amazon links are enabled (`window.STORE_AFFILIATE_ENABLED = true`) for the affiliate URLs supplied for this integration. The two external buttons on each card use the exact corresponding URL, open in a new tab, and carry `rel="sponsored noopener noreferrer"`. The Amazon Picks cards remain outside the local store cart and checkout. Review the URLs and current Associates account/policy requirements before publishing.

The disclosure is displayed near the Amazon Picks section:

> As an Amazon Associate I earn from qualifying purchases.

## External Written.app book

A separate book card links to the supplied Written.app book page. Its listing details, including a product title, image, and price, have not been verified; the card uses a neutral label and makes no product claims.

Do not add credentials, tokens, UPI IDs, or secrets. Do not add unverified prices or availability; update product details only after checking the relevant Amazon listings and using authorized imagery.

## Checkout / GitHub Pages

This site is static and `/api/checkout/session` is not a GitHub Pages API. Checkout preview remains available, but `STORE_CHECKOUT_ENABLED` must explicitly be `true` and `STORE_CHECKOUT_ENDPOINT` must point to a real trusted HTTPS backend before checkout can be used.

Client-side INR prices are display-only. The checkout UI does not claim payment success or generate fake order confirmations. Digital delivery, fulfillment, taxes, shipping and refunds require backend implementation.

## Accessibility / storage

Cart and wishlist localStorage are sanitized against the first-party catalogue on load. Valid v1 cart entries migrate to v2. Dialogs support Escape, focus restoration and live announcements. Product images have a local fallback for first-party listings.

## Checks

This repository has no configured automated browser test runner or payment backend. Use manual checks on home/about/contact at narrow/mobile and desktop widths; verify keyboard operation, localStorage behavior, and genuine product information before launch. No browser or automated tests are claimed for this change.
