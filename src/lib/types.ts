// Shapes of the data the Express API sends (backend/controllers/store.controller.js, backend/services/catalog.js).
export type Color = "pink" | "gold" | "teal" | "ink" | "sky" | "mint" | "lav" | string;
export type AgeId = "0-2" | "3-5" | "6-8" | "9+";

export interface ProductImage { id: number; small: string; large: string }

export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  ages: AgeId[];
  price: number;
  compare_at: number | null;
  stock: number;
  badge: string;
  featured: boolean;
  art: string;
  color: Color;
  images: ProductImage[];
  created_at: string;
  category: { slug: string; name: string } | null;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  art: string;
  color: Color;
  extra: [string, Color][];
  image: string;
  count: number;
  ages: AgeId[];
}

export interface Slide {
  id: number; theme: string; tag: string; title: string; highlight: string; text: string;
  button: string; link: string; sticker: string; art: string; image: string;
}

export interface Video { title: string; kind: "youtube" | "file"; src: string; poster?: string }

export interface Review {
  id?: number; name: string; place?: string; text: string; rating?: number | null; title?: string;
  verified?: boolean; review_date?: string; product_slug?: string; product_name?: string; product_image?: string; sample?: boolean;
}

export interface Delivery { karachiFee: number; otherFee: number; freeOver: number; karachiDays: string; otherDays: string }

export interface Settings {
  storeName: string; tagline: string; whatsapp: string; phone: string; email: string; address: string;
  mapsQuery: string; hours: string; announcements: string[];
  social: Partial<Record<"facebook" | "instagram" | "tiktok" | "youtube", string>>;
  delivery: Delivery; cities: string[]; slides: Slide[]; lowStockAlert: number;
  seo?: { title?: string; description?: string }; videos: Video[];
  stats: { title: string; items: { value: string; label: string }[] } | null; statsHidden: boolean;
}

export type PayMethod = "cod" | "payfast" | "bank";
export interface PaymentOption { id: "online" | "cod" | "bank"; method: PayMethod; available: boolean }

export interface Boot {
  settings: Settings;
  paymentMethods: PayMethod[];
  paymentOptions: PaymentOption[];
  hasSales: boolean;
  otp: boolean;
  counts: { products: number; categories: number };
  reviews: Review[];
  reviewSummary: { count: number; average: number } | null;
  bankAccounts: string;
  provinces: string[];
  categories: Category[];
}

export interface HomeData {
  featured: Product[]; offers: Product[]; fresh: Product[]; best: Product[]; trending: Product[];
  recent: Product[]; all: Product[]; allCount: number;
  ages: Record<string, Product[]>; categories: Record<string, Product[]>;
  promo: { saleCount: number; maxOff: number; newCount: number };
}

export interface ProductList { items: Product[]; total: number; page: number; limit: number }

export interface PageContent { slug: string; title: string; body: string; updated_at?: string }

export interface SeoMeta {
  status?: number; title: string; description: string; canonical?: string; robots?: string;
  image?: string; type?: string; data?: Record<string, unknown>[];
}

export interface OrderItem { name: string; price: number; qty: number; image?: string }
export interface OrderEvent { message: string; created_at: string }
export interface Order {
  number: string; status: string; statusLabel: string; payment_method: PayMethod; paymentLabel: string;
  payment_status: string; payment_ref?: string; proofUploaded: boolean;
  customer_name: string; phone: string; email?: string; city: string; address: string; notes?: string;
  province?: string; area?: string; postal_code?: string; shipping_method?: string;
  subtotal: number; discount: number; delivery_fee: number; total: number; coupon_code?: string;
  created_at: string; items: OrderItem[]; events: OrderEvent[];
}

export interface CustomerAddress { id: number; label: string; name: string; phone: string; city: string; address: string; is_default: boolean }
export interface Customer { id: number; email: string; name: string; phone: string }
