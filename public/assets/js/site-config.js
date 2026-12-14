/* Zeekaboo – SITE CONFIG: the easiest place to change what appears where, without touching the layout code.
   Store content that changes often (products, categories, banners, page text, phone, address…) is edited in the
   admin panel instead. After editing this file just reload the page (no build step). */
window.ZK_SITE = {
  // Home page sections, top to bottom. Reorder, remove or add names here.
  // Each name is a file in assets/js/store/sections/home/ (see README → "Home page sections").
  homeSections: ['hero', 'trust', 'shopByAge', 'shopByCategory', 'topPicks', 'newArrivals', 'visitStore'],

  // Header: placeholder text in the search box
  searchPlaceholder: 'Search toys, gifts, games...',

  // Header: round buttons next to the search box (the cart button is always added last).
  // icon: pin | box | user | bag | search | wa   colour: any CSS colour or var(--pink|--gold|--teal)
  headerButtons: [
    { href: '/page/contact', label: 'Visit our store', icon: 'pin', color: 'var(--gold)' },
    { href: '/track', label: 'Track your order', icon: 'box', color: '#9B7BE0' },
    { href: '/account', label: 'My account', icon: 'user', color: 'var(--pink)' },
  ],

  // Category menu under the header: the first link (before the categories from the admin panel)
  allToysLink: { name: 'All toys', color: 'ink', art: 'gift' },

  // Green band above the footer
  whatsappBand: {
    title: 'Be first to see new toys',
    text: 'Get offers and new arrivals on WhatsApp.',
    button: 'Join on WhatsApp',
    message: 'Hi Zeekaboo! Please add me to your new toys and offers list.',
  },

  // Footer columns. Links starting with "/" are store pages (/shop, /c/<category>, /page/<page>, /track, /account…).
  footerShopCount: 6, // how many categories the "Shop" column lists (then "Sale")
  footerHelpLinks: [
    { href: '/account', label: 'My account' },
    { href: '/track', label: 'Track your order' },
    { href: '/page/shipping', label: 'Shipping & delivery' },
    { href: '/page/returns', label: 'Returns & exchange' },
    { href: '/page/contact', label: 'Contact us' },
    { href: '/page/privacy', label: 'Privacy policy' },
    { href: '/page/terms', label: 'Terms & conditions' },
  ],
  // "Follow us" column: Instagram / Facebook / TikTok come from Admin → Settings; these are added after them
  footerFollowExtraLinks: [{ href: '/page/about', label: 'About us' }],

  // Floating WhatsApp button (bottom corner)
  floatingWhatsappMessage: 'Hi Zeekaboo! I would like to order.',
};
