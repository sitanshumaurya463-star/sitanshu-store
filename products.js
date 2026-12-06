/*
 * Sitanshu Store catalogue — beginner-friendly source of truth.
 * Prices are numeric INR amounts (e.g. 149 means ₹149). Replace sample data with
 * real product details/prices before launch. Put authorized image files in assets/.
 * Add a product image path such as assets/books/my-book.jpg; galleryImages is optional.
 *
 * Product types: physical, digital, affiliate. Never expose protected download URLs.
 * Affiliate stays disabled until approved links/account eligibility are configured.
 */
window.STORE_CATEGORIES = ["All", "Books", "eBooks", "Digital Products", "Templates & Planners", "Creative Designs", "Educational Resources", "Other Products"];

window.STORE_PRODUCTS = [
  // PHYSICAL BOOK example: update title, description, INR price and local image path.
  { id: "creative-habits", title: "The Creative Habit", category: "Books", description: "A gentle guide to building a creative practice that lasts. Make space for curiosity, small rituals and the work you want to make.", price: 149, originalPrice: 199, image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=900&q=85", imageAlt: "A thoughtfully arranged book", type: "physical", format: "Paperback", availability: "Available", featured: true },
  // DIGITAL BOOK example. Files are provided only after verified server-side payment.
  { id: "slow-mornings", title: "Slow Mornings", category: "eBooks", description: "A small digital read on making a little space for yourself and beginning the day with intention.", price: 99, image: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=900&q=85", imageAlt: "Open book in soft morning light", type: "digital", format: "eBook", fileFormats: ["PDF"], availability: "Instant digital delivery after verified payment" },
  // TEMPLATE / PLANNER example (digital).
  { id: "idea-garden", title: "The Idea Garden", category: "Templates & Planners", description: "A considered planner for collecting, tending and growing your ideas.", price: 129, originalPrice: 179, image: "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=900&q=85", imageAlt: "A notebook ready for ideas", type: "digital", format: "Digital planner", fileFormats: ["PDF"], featured: true },
  { id: "color-studies", title: "Color Studies No. 01", category: "Creative Designs", description: "A set of warm, ready-to-use abstract creative assets for personal projects.", price: 199, image: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=900&q=85", imageAlt: "Colorful abstract artwork", type: "digital", format: "Digital download", fileFormats: ["PNG", "PDF"] },
  { id: "learn-to-draw", title: "A Little Drawing Course", category: "Educational Resources", description: "Friendly lessons and prompts for finding your drawing rhythm.", price: 299, image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=85", imageAlt: "Drawing materials on a desk", type: "digital", format: "Digital course", fileFormats: ["PDF"] },
  { id: "everyday-notes", title: "Everyday Notes", category: "Books", description: "A pocket-sized collection of prompts for a more observant day.", price: 179, image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=85", imageAlt: "A stack of books", type: "physical", format: "Paperback", availability: "Available" },
  { id: "focus-kit", title: "The Focus Kit", category: "Digital Products", description: "Simple worksheets to help turn a long list into a clear next step.", price: 149, image: "https://images.unsplash.com/photo-1455390582262-044cserve?auto=format&fit=crop&w=900&q=85", imageAlt: "A writing desk", type: "digital", format: "Digital toolkit", fileFormats: ["PDF"] },
  { id: "weekly-pages", title: "The Weekly Pages", category: "Templates & Planners", description: "An uncluttered weekly layout for work, rest and everything between.", price: 99, image: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=900&q=85", imageAlt: "Weekly planner pages", type: "digital", format: "Digital planner", fileFormats: ["PDF"] },
  { id: "little-landscapes", title: "Little Landscapes", category: "Creative Designs", description: "A small collection of printable art inspired by quiet places.", price: 149, image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85", imageAlt: "A quiet mountain landscape", type: "digital", format: "Digital prints", fileFormats: ["JPG", "PDF"] },
  { id: "curious-mind", title: "For a Curious Mind", category: "eBooks", description: "Short essays and questions for a little more everyday wonder.", price: 79, image: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=900&q=85", imageAlt: "Books on a shelf", type: "digital", format: "eBook", fileFormats: ["PDF"] },
  { id: "desk-companion", title: "The Desk Companion", category: "Other Products", description: "A useful printed notepad for capturing the important bits.", price: 199, image: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=900&q=85", imageAlt: "Notebook and stationery", type: "physical", format: "Printed notepad", availability: "Available" },
  { id: "learning-map", title: "The Learning Map", category: "Educational Resources", description: "A flexible workbook for planning a learning project of your own.", price: 149, image: "https://images.unsplash.com/photo-1453738773917-9c3eff1db985?auto=format&fit=crop&w=900&q=85", imageAlt: "Study notes and books", type: "physical", format: "Paperback workbook", availability: "Available" }
];

// Add only genuine approved affiliate links and authorized product data here.
// Leave disabled until the account holder has confirmed eligibility and approval.
window.STORE_AFFILIATE_ENABLED = false;
window.STORE_AFFILIATE_DISCLOSURE = "Some links may be affiliate links. We may earn a commission if you purchase through them, at no extra cost to you.";
window.STORE_AFFILIATE_PRODUCTS = [
  // Example only — do not activate or add a destination until approved:
  // { id: "affiliate-001", title: "Example", category: "Amazon Picks", description: "Short summary.", image: "assets/affiliate/product.jpg", imageAlt: "Product image", type: "affiliate", affiliateUrl: "APPROVED_AFFILIATE_LINK" }
];
window.STORE_CONTACT = { email: "", socials: [] };
window.STORE_CURRENCY = "INR";
// Backend must price items from its trusted catalogue and verify payment before fulfillment.
window.STORE_CHECKOUT_ENDPOINT = "/api/checkout/session";
