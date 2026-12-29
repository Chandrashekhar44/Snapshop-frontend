export type ShopOwner = {
  id: number;
  username: string;
  email: string;
  profileImage: string | null;
};

export type ShopPreviewProduct = {
  id: number;
  name: string;
  price: number;
  image: string | null;
};

export type ShopContactFields = {
  bio: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  openingHours: string | null;
  bannerImage: string | null;
};

export type ShopSummary = {
  id: number;
  userId: number;
  shopName: string;
  shopAddress: string;
  shopCategory: string;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  distance_meters: number;
  productCount: number;
  orderCount: number;
  owner: ShopOwner;
  previewProducts: ShopPreviewProduct[];
} & ShopContactFields;

export type ShopProduct = {
  id: number;
  name: string;
  price: number;
  category: string;
  images: string[];
  createdAt: string;
};

export type ShopDetail = {
  id: number;
  userId: number;
  shopName: string;
  shopAddress: string;
  shopCategory: string;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  distance_meters: number | null;
  owner: ShopOwner;
} & ShopContactFields;

export type ShopStats = {
  productCount: number;
  orderCount: number;
  completedOrderCount: number;
  categories: string[];
};

export type NearbyShopsMeta = {
  latitude: number;
  longitude: number;
  radiusKm: number;
  total: number;
  locationSource: "gps" | "profile";
};

export type NearbyShopsResponse = {
  shops: ShopSummary[];
  meta: NearbyShopsMeta;
};

export type ShopDetailResponse = {
  shop: ShopDetail;
  stats: ShopStats;
  products: ShopProduct[];
};

export const RADIUS_PRESETS = [1, 2, 5, 10, 25, 50];

export function formatDistance(meters?: number | null): string | null {
  if (meters == null || !Number.isFinite(meters)) return null;
  if (meters < 1000) return `${Math.max(10, Math.round(meters))} m away`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km away`;
}

export function formatPrice(price: number): string {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

export function formatMemberSince(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently joined";
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "S";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function sizedImage(url: string, width = 800): string {
  if (!url) return "";
  return url.includes("res.cloudinary.com")
    ? url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`)
    : url;
}

export function buildGoogleMapsUrl(
  lat?: number | null,
  lng?: number | null,
  address?: string | null
): string {
  if (lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  const q = encodeURIComponent(address || "");
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function buildOsmEmbedUrl(lat: number, lng: number): string {
  const delta = 0.008;
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
    bbox
  )}&layer=mapnik&marker=${lat},${lng}`;
}

export function buildWhatsAppUrl(rawPhone: string, shopName: string): string {
  const digits = rawPhone.replace(/[^\d]/g, "");
  const message = encodeURIComponent(`Hi ${shopName}, I found your shop on SnapShop!`);
  return `https://wa.me/${digits}?text=${message}`;
}

export function buildInstagramUrl(handleOrUrl: string): string {
  const trimmed = handleOrUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://instagram.com/${trimmed.replace(/^@/, "")}`;
}

export function getCategoryGradient(category: string): string {
  const key = (category || "").toLowerCase();
  if (key.includes("electr") || key.includes("mobile") || key.includes("comput")) {
    return "from-[#050B1F] via-[#0A1A44] to-[#1D4ED8]";
  }
  if (key.includes("fash") || key.includes("beauty") || key.includes("jewel")) {
    return "from-[#1E1B4B] via-[#312E81] to-[#4F46E5]";
  }
  if (key.includes("food") || key.includes("groc") || key.includes("cafe")) {
    return "from-[#064E3B] via-[#065F46] to-[#0D9488]";
  }
  if (key.includes("sport") || key.includes("fit")) {
    return "from-[#0C4A6E] via-[#0369A1] to-[#0284C7]";
  }
  if (key.includes("book") || key.includes("home") || key.includes("furn")) {
    return "from-[#1E293B] via-[#0F172A] to-[#1E3A8A]";
  }
  return "from-[#050B1F] via-[#0A1A44] to-[#1E3A8A]";
}
