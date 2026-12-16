/* Zeekaboo – SITE CONFIG: the easiest place to change what appears where, without touching the layout code.
   Store content that changes often (products, categories, banners, page text, phone, address…) is edited in the
   admin panel instead. After editing this file just reload the page (no build step). */
window.ZK_SITE = {
  // Home page sections, top to bottom. Reorder, remove or add names here.
  // Each name is a file in assets/js/store/sections/home/ (see README → "Home page sections").
  // (removed from the home page on 15 Dec, part 6: shopByCategory, topPicks, categoryRows, specialOffers, popularByAge –
  //  their code is kept, so a name can be added back here if ever wanted)
  homeSections: ['hero', 'trust', 'shopByAge', 'bestSellers', 'newArrivals', 'allToys', 'promoDelivery',
    'promoPair', 'reviews', 'videos', 'recentlyAdded', 'brandPromo', 'stats', 'visitStore'],

  // Designed slides at the start of the home page slider, in this order (remove a name to hide that slide; 'toys' and
  // 'offers' also exist but are switched off).
  // 'coming' = Coming soon / new toys on the way · 'delivery' = Free delivery across Pakistan (only when Admin → Settings →
  // Delivery offers free delivery) · 'toys' = categories · 'offers' = Up to X% off (only when products have a real lower price)
  heroSlides: ['coming', 'delivery'],
  // How many slides from Admin → Settings → Home page slides follow them (the first ones in the admin order).
  // 1 = only the first admin slide ("Everything kids love!") → 3 slides in total. Admin slides are drawn in the same
  // dark style as the designed slides (deep teal).
  heroAdminSlides: 1,

  // Home page reviews: while no real review is published yet, show 10 clearly marked SAMPLE reviews to preview the
  // section (each card says "Sample review"). Real published reviews always replace them. false = never show samples.
  sampleReviews: true,

  // Home page "Watch & discover" videos used while no video is added in Admin → Settings → Videos: short animated
  // toy clips made for Zeekaboo (assets/videos/). Your own videos from Admin → Settings → Videos replace them.
  // [] = no default videos (the section is hidden until you add videos).
  defaultVideos: [
    { title: 'Building blocks: stack it up', src: '/assets/videos/blocks.mp4', poster: '/assets/videos/blocks.jpg' },
    { title: 'Toy cars: ready, set, go', src: '/assets/videos/car.mp4', poster: '/assets/videos/car.jpg' },
    { title: 'Learning: ABC and 123', src: '/assets/videos/abc.mp4', poster: '/assets/videos/abc.jpg' },
    { title: 'Soft toys: hello, teddy', src: '/assets/videos/teddy.mp4', poster: '/assets/videos/teddy.jpg' },
    { title: 'Puzzles: piece by piece', src: '/assets/videos/puzzle.mp4', poster: '/assets/videos/puzzle.jpg' },
    { title: 'Arts & crafts: draw a rainbow', src: '/assets/videos/crayons.mp4', poster: '/assets/videos/crayons.jpg' },
    { title: 'Toy train: all aboard', src: '/assets/videos/train.mp4', poster: '/assets/videos/train.jpg' },
    { title: 'Dolls & pretend play: tea party', src: '/assets/videos/teaparty.mp4', poster: '/assets/videos/teaparty.jpg' },
  ],

  // Category rows on the home page (category web names from Admin → Categories). A row is shown when the category
  // has toys; toys not already shown higher up on the page come first.
  homeCategoryRows: ['learning-stem', 'dolls-pretend-play', 'cars-rc', 'outdoor-ride-ons', 'games-puzzles'],

  // Header: placeholder text in the search box
  searchPlaceholder: 'Search toys, gifts, games...',

  // Header: round buttons next to the search box (the cart button is always added last).
  // icon: pin | box | user | bag | search | wa   colour: any CSS colour or var(--pink|--gold|--teal)
  // Order: Menu · logo · search · location · account · cart. "Track your order" is in the Menu panel and the footer;
  // to show its round button in the header again, add: { href: '/track', label: 'Track your order', icon: 'box', color: '#9B7BE0' }
  headerButtons: [
    { href: '/account', label: 'My account', icon: 'user', color: 'var(--pink)' },
  ],

  // Category menu under the header: the first link (before the categories from the admin panel)
  allToysLink: { name: 'All toys', color: 'ink', art: 'gift' },


  // Footer. Links starting with "/" are store pages (/shop, /c/<category>, /page/<page>, /track, /account…).
  // Column 1 (logo, description, address, phone, email, social icons) comes from Admin → Settings.
  // Column 3 "Shop" lists the categories from the admin panel (up to footerShopCount), then "Sale".
  footerShopCount: 12,
  footerSupportLinks: [ // column 2
    { href: '/page/contact', label: 'Contact us' },
    { href: '/page/about', label: 'About us' },
    { href: '/page/shipping', label: 'Shipping & delivery' },
    { href: '/page/returns', label: 'Returns & exchange' },
    { href: '/track', label: 'Track your order' },
  ],
  footerUsefulLinks: [ // column 4 ("#cart" opens the cart panel)
    { href: '/account', label: 'My account' },
    { href: '/account?tab=orders', label: 'My orders' },
    { href: '#cart', label: 'Shopping cart' },
    { href: '/page/privacy', label: 'Privacy policy' },
    { href: '/page/terms', label: 'Terms & conditions' },
  ],
  // Newsletter form at the top of the footer (emails are saved by the server: Admin → Customers → Newsletter subscribers)
  newsletter: {
    title: 'Stay in the Loop!',
    text: 'Get updates about new toys, special offers, exciting deals, and the latest arrivals.',
    button: 'Subscribe',
  },

};
