/* Zeekaboo – SITE CONFIG: the easiest place to change what appears where, without touching the layout code.
   Store content that changes often (products, categories, banners, page text, phone, address…) is edited in the
   admin panel instead. After editing this file just reload the page (no build step). */
window.ZK_SITE = {
  // Home page sections, top to bottom. Reorder, remove or add names here.
  // Each name is a file in assets/js/store/sections/home/ (see README → "Home page sections").
  homeSections: ['hero', 'trust', 'shopByAge', 'shopByCategory', 'topPicks', 'specialOffers', 'newArrivals', 'bestSellers', 'stats', 'reviews', 'visitStore'],

  // Header: placeholder text in the search box
  searchPlaceholder: 'Search toys, gifts, games...',

  // Header: round buttons next to the search box (the cart button is always added last).
  // icon: pin | box | user | bag | search | wa   colour: any CSS colour or var(--pink|--gold|--teal)
  // Order: Menu · logo · search · location · account · cart. "Track your order" is in the Menu panel and the footer;
  // to show its round button in the header again, add: { href: '/track', label: 'Track your order', icon: 'box', color: '#9B7BE0' }
  headerButtons: [
    { href: '/page/contact', label: 'Visit our store', icon: 'pin', color: 'var(--gold)' },
    { href: '/account', label: 'My account', icon: 'user', color: 'var(--pink)' },
  ],

  // Category menu under the header: the first link (before the categories from the admin panel)
  allToysLink: { name: 'All toys', color: 'ink', art: 'gift' },

  // WhatsApp updates link under the newsletter form in the footer ("text" + bold "button")
  whatsappBand: {
    title: 'Be first to see new toys',
    text: 'Prefer WhatsApp? Get new toys and offers there too.',
    button: 'Join on WhatsApp',
    message: 'Hi Zeekaboo! Please add me to your new toys and offers list.',
  },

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

  // Floating WhatsApp button (bottom corner) – for questions; orders are placed through the website checkout
  floatingWhatsappMessage: 'Hi Zeekaboo! I have a question.',
};
