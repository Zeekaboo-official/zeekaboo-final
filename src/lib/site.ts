// SITE CONFIG – what appears where on the storefront, without touching the layout code.
// (The same settings as the old public/assets/js/site-config.js.) Store content that changes often – products,
// categories, slides, page text, phone, address, delivery fees – is edited in the admin panel instead.
export const SITE = {
  // Home page sections, top to bottom. Reorder or remove names; each name is a component in src/components/home/.
  // Rows that have no toys to show (e.g. "Best sellers" before the first order) are left out automatically.
  homeSections: ["hero", "trust", "shopByCategory", "newArrivals", "shopByAge", "topPicks", "bestSellers", "promoDelivery",
    "learning", "trending", "promoPair", "shopByBrand", "allToys", "reviews", "videos", "recentlyViewed", "brandPromo",
    "stats", "visitStore"] as const,

  // Designed slides at the start of the home page slider ('coming' = new toys on the way, 'delivery' = free delivery
  // across Pakistan, shown only when Admin → Settings → Delivery offers it), followed by this many slides from
  // Admin → Settings → Home page slides.
  heroSlides: ["coming", "delivery"] as ("coming" | "delivery")[],
  heroAdminSlides: 1,

  // While no real review is published, show 10 clearly marked SAMPLE reviews. false = never show samples.
  sampleReviews: true,

  // "Watch & discover" clips used while no video is added in Admin → Settings → Videos ([] hides the section).
  defaultVideos: [
    { title: "Building blocks: stack it up", src: "/assets/videos/blocks.mp4", poster: "/assets/videos/blocks.jpg" },
    { title: "Toy cars: ready, set, go", src: "/assets/videos/car.mp4", poster: "/assets/videos/car.jpg" },
    { title: "Learning: ABC and 123", src: "/assets/videos/abc.mp4", poster: "/assets/videos/abc.jpg" },
    { title: "Soft toys: hello, teddy", src: "/assets/videos/teddy.mp4", poster: "/assets/videos/teddy.jpg" },
    { title: "Puzzles: piece by piece", src: "/assets/videos/puzzle.mp4", poster: "/assets/videos/puzzle.jpg" },
    { title: "Arts & crafts: draw a rainbow", src: "/assets/videos/crayons.mp4", poster: "/assets/videos/crayons.jpg" },
    { title: "Toy train: all aboard", src: "/assets/videos/train.mp4", poster: "/assets/videos/train.jpg" },
    { title: "Dolls & pretend play: tea party", src: "/assets/videos/teaparty.mp4", poster: "/assets/videos/teaparty.jpg" },
  ],

  searchPlaceholder: "Search toys, gifts, games...",
  allToysLink: { name: "All toys", art: "gift" },

  // Footer: column 2, column 3 (categories up to footerShopCount, then Sale), column 4 ("#cart" opens the cart)
  footerShopCount: 12,
  footerSupportLinks: [
    { href: "/contact", label: "Contact us" },
    { href: "/about", label: "About us" },
    { href: "/shipping-delivery", label: "Shipping & delivery" },
    { href: "/returns-refunds", label: "Returns & exchange" },
    { href: "/track-order", label: "Track your order" },
  ],
  footerUsefulLinks: [
    { href: "/account", label: "My account" },
    { href: "/account?tab=orders", label: "My orders" },
    { href: "#cart", label: "Shopping cart" },
    { href: "/privacy-policy", label: "Privacy policy" },
    { href: "/terms-and-conditions", label: "Terms & conditions" },
  ],
  newsletter: {
    title: "Stay in the Loop!",
    text: "Get updates about new toys, special offers, exciting deals, and the latest arrivals.",
    button: "Subscribe",
  },
};
