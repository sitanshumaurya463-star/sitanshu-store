/* Sitanshu Store catalogue: own products and external recommendations stay separate. */
window.STORE_CATEGORIES = ["All"];

// No verified first-party products are currently configured. Keep Amazon listings out of
// STORE_PRODUCTS so they cannot enter the local cart, wishlist, detail view, or checkout.
window.STORE_PRODUCTS = [];

// Affiliate links are enabled for the URLs supplied for this integration. Unknown listing
// details are omitted; supplied URLs are preserved verbatim.
window.STORE_AFFILIATE_ENABLED = true;
window.STORE_AFFILIATE_DISCLOSURE = "As an Amazon Associate I earn from qualifying purchases.";
window.STORE_AFFILIATE_PRODUCTS = [
  { id: "amazon-product-1", title: "Amazon Product 1", type: "affiliate", affiliateUrl: "https://link.amazon/B0bTr6d3i" },
  { id: "amazon-product-2", title: "Amazon Product 2", type: "affiliate", affiliateUrl: "https://link.amazon/B0eIyQlo5" },
  { id: "amazon-product-3", title: "Amazon Product 3", type: "affiliate", affiliateUrl: "https://link.amazon/B015CdAnE" },
  { id: "amazon-product-4", title: "Amazon Product 4", type: "affiliate", affiliateUrl: "https://link.amazon/B0318qLGP" },
  { id: "amazon-product-5", title: "Amazon Product 5", type: "affiliate", affiliateUrl: "https://link.amazon/B0dy1vcOD" },
  { id: "amazon-product-6", title: "Amazon Product 6", type: "affiliate", affiliateUrl: "https://link.amazon/B052Wcy3A" },
  { id: "amazon-product-7", title: "Amazon Product 7", type: "affiliate", affiliateUrl: "https://amzn.to/3UIuB4y" },
  { id: "amazon-product-8", title: "Amazon Product 8", type: "affiliate", affiliateUrl: "https://link.amazon/B08Gom8c8" }
];

// This external book is not an Amazon listing and remains outside the store cart.
window.STORE_EXTERNAL_BOOKS = [
  { id: "written-book-1", title: "Book on Written.app", url: "https://written.app/book/776d694e-5763-492e-9916-b1976f92819d" }
];

// Add an independent, responsive Amazon Picks section on the home page. It deliberately does
// not use the store's product-card/cart system, keeping external purchases outside local checkout.
document.addEventListener("DOMContentLoaded", () => {
  const shop = document.querySelector(".shop-section");
  if (!shop || document.querySelector("[data-amazon-picks]")) return;

  const section = document.createElement("section");
  section.className = "amazon-picks-section wrap";
  section.dataset.amazonPicks = "";
  section.setAttribute("aria-labelledby", "amazon-picks-title");
  section.innerHTML = `
    <style>
      .amazon-picks-section{margin-block:clamp(3rem,7vw,6rem);padding:clamp(1.25rem,4vw,3rem);border:1px solid rgba(201,170,126,.28);border-radius:24px;background:radial-gradient(ellipse at 90% 0%,rgba(124,92,173,.14),transparent 42%),linear-gradient(145deg,#17172a,#10111d);color:#f8f5f0}
      .amazon-picks-section .section-heading{align-items:end;gap:1rem}
      .amazon-picks-section h2{color:inherit}
      .amazon-picks-intro{max-width:38rem;color:rgba(248,245,240,.72);line-height:1.65}
      .amazon-picks-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:1rem;margin-top:1.75rem}
      .amazon-pick-card{display:flex;min-width:0;flex-direction:column;padding:1rem;border:1px solid rgba(248,245,240,.13);border-radius:17px;background:rgba(255,255,255,.045)}
      .amazon-pick-unavailable{display:grid;min-height:145px;place-items:center;padding:1rem;border-radius:12px;background:linear-gradient(135deg,rgba(248,245,240,.08),rgba(124,92,173,.11));color:rgba(248,245,240,.62);text-align:center;font-size:.88rem}
      .amazon-pick-card h3{margin:1rem 0 .4rem;color:#fff;font-size:1.05rem;overflow-wrap:anywhere}
      .amazon-pick-note{margin:0 0 1rem;color:rgba(248,245,240,.68);font-size:.88rem;line-height:1.5}
      .amazon-pick-actions{display:grid;gap:.55rem;margin-top:auto}
      .amazon-pick-link{display:block;padding:.72rem .8rem;border:1px solid rgba(220,190,145,.65);border-radius:999px;color:#fff;text-align:center;text-decoration:none;font-weight:600;transition:background .2s ease,transform .2s ease}
      .amazon-pick-link[data-amazon-disabled="true"]{opacity:.55;cursor:not-allowed}
      .amazon-pick-link:not([data-amazon-disabled="true"]):hover{background:rgba(220,190,145,.16);transform:translateY(-1px)}
      .amazon-picks-status{margin:1.25rem 0 0;color:rgba(248,245,240,.72);font-size:.88rem;line-height:1.6}
      .amazon-picks-disclosure{margin:1rem 0 0;color:#f8f5f0;font-size:.88rem}
      @media(max-width:520px){.amazon-picks-section{border-radius:18px}.amazon-picks-grid{grid-template-columns:1fr 1fr;gap:.65rem}.amazon-pick-card{padding:.7rem}.amazon-pick-unavailable{min-height:110px;padding:.6rem;font-size:.78rem}.amazon-pick-card h3{font-size:.95rem}.amazon-pick-link{padding:.65rem .45rem;font-size:.82rem}}
      @media(max-width:350px){.amazon-picks-grid{grid-template-columns:1fr}}
      @media(prefers-reduced-motion:reduce){.amazon-pick-link{transition:none}}
    </style>
    <div class="section-heading"><div><span class="eyebrow">A few finds beyond our own shop</span><h2 id="amazon-picks-title">Amazon <em>Picks.</em></h2></div><p class="amazon-picks-intro">Browse these external Amazon listings. Product information is shown only when verified.</p></div>
    <div class="amazon-picks-grid" data-amazon-picks-grid></div>
    <p class="amazon-picks-status" data-amazon-picks-status></p>
    <p class="amazon-picks-disclosure" data-amazon-picks-disclosure hidden></p>`;

  const cards = window.STORE_AFFILIATE_PRODUCTS.map(product => {
    const url = String(product.affiliateUrl);
    const disabled = window.STORE_AFFILIATE_ENABLED !== true;
    const disabledAttribute = disabled ? ' data-amazon-disabled="true" aria-disabled="true" tabindex="-1"' : "";
    return `<article class="amazon-pick-card"><div class="amazon-pick-unavailable" role="img" aria-label="Product image not verified">Product image not verified</div><h3>${product.title}</h3><p class="amazon-pick-note">Listing details have not been verified.</p><div class="amazon-pick-actions"><a class="amazon-pick-link" href="${url}" target="_blank" rel="sponsored noopener noreferrer"${disabledAttribute}>View on Amazon</a><a class="amazon-pick-link" href="${url}" target="_blank" rel="sponsored noopener noreferrer"${disabledAttribute}>Buy on Amazon</a></div></article>`;
  }).join("");
  section.querySelector("[data-amazon-picks-grid]").innerHTML = cards;
  const enabled = window.STORE_AFFILIATE_ENABLED === true;
  section.querySelector("[data-amazon-picks-status]").textContent = enabled
    ? "Amazon links open the corresponding external product listing. Prices and availability are not displayed because they have not been verified."
    : "Amazon links are disabled pending confirmation of account-holder authorization and compliance. Product titles, images, descriptions, categories, prices, ratings and availability have not been verified.";
  if (enabled) {
    const disclosure = section.querySelector("[data-amazon-picks-disclosure]");
    disclosure.textContent = window.STORE_AFFILIATE_DISCLOSURE;
    disclosure.hidden = false;
  }
  shop.insertAdjacentElement("afterend", section);
});

document.addEventListener("click", event => {
  const link = event.target.closest?.("[data-amazon-disabled='true']");
  if (link) event.preventDefault();
});

// Keep non-Amazon book listings separate from affiliate product cards and checkout.
document.addEventListener("DOMContentLoaded", () => {
  const shop = document.querySelector(".shop-section");
  if (!shop || document.querySelector("[data-written-book]")) return;

  const book = window.STORE_EXTERNAL_BOOKS[0];
  if (!book) return;

  const section = document.createElement("section");
  section.className = "written-book-section wrap";
  section.dataset.writtenBook = "";
  section.setAttribute("aria-labelledby", "written-book-title");
  section.innerHTML = `
    <style>
      .written-book-section{margin-block:clamp(2rem,5vw,4rem);padding:clamp(1.25rem,4vw,2.25rem);border:1px solid rgba(201,170,126,.28);border-radius:22px;background:linear-gradient(135deg,#17172a,#10111d);color:#f8f5f0}
      .written-book-card{display:flex;align-items:center;justify-content:space-between;gap:1.5rem}
      .written-book-copy{max-width:42rem}
      .written-book-section .eyebrow{display:block;margin:0 0 .75rem;color:#d9bd94;font-size:.75rem;letter-spacing:.12em;text-transform:uppercase}
      .written-book-section h2{margin:0 0 .65rem;color:inherit;font-size:clamp(1.35rem,3vw,2rem)}
      .written-book-section p{margin:0;color:rgba(248,245,240,.72);line-height:1.6}
      .written-book-link{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:.7rem 1.15rem;border:1px solid rgba(220,190,145,.7);border-radius:999px;color:#fff;text-decoration:none;font-weight:600;transition:background .2s ease,transform .2s ease}
      .written-book-link:hover{background:rgba(220,190,145,.16);transform:translateY(-1px)}
      @media(max-width:600px){.written-book-card{align-items:stretch;flex-direction:column;gap:1rem}.written-book-link{width:100%}}
      @media(prefers-reduced-motion:reduce){.written-book-link{transition:none}}
    </style>
    <article class="written-book-card">
      <div class="written-book-copy">
        <span class="eyebrow">External book</span>
        <h2 id="written-book-title"></h2>
        <p>Open the supplied book page on Written.app.</p>
      </div>
      <a class="written-book-link" target="_blank" rel="noopener noreferrer"></a>
    </article>`;

  const title = section.querySelector("#written-book-title");
  title.textContent = book.title;
  const link = section.querySelector(".written-book-link");
  link.href = book.url;
  link.textContent = "View book on Written.app ↗";

  const amazonPicks = document.querySelector("[data-amazon-picks]");
  (amazonPicks || shop).insertAdjacentElement("afterend", section);
});

window.STORE_CONTACT = { email: "", socials: [] };
window.STORE_CURRENCY = "INR";
window.STORE_CHECKOUT_ENDPOINT = "/api/checkout/session";
