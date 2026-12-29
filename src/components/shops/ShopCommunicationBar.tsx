"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Share2,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import axios from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import { useMessageStore } from "@/store/messageStore";
import {
  buildGoogleMapsUrl,
  buildInstagramUrl,
  buildWhatsAppUrl,
} from "@/types/shop";

type CommunicationShop = {
  id: number;
  userId: number;
  shopName: string;
  shopAddress: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  owner: {
    email: string;
    username: string;
  };
};

type Props = {
  shop: CommunicationShop;
  variant?: "full" | "compact" | "sticky";
};

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <path d="M9.5 9.5c.3 1.3 1.2 2.8 2.5 3.7 1.1.8 2 .9 2.6.8l.7-.9-1.6-1-1 .6c-.7-.3-1.6-1.2-2-2l.6-1-1-1.6-.8.7z" />
    </svg>
  );
}

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function ShopCommunicationBar({ shop, variant = "full" }: Props) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const setActiveConversationId = useMessageStore((s) => s.setActiveConversationId);

  const [chatLoading, setChatLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const mapsUrl = buildGoogleMapsUrl(shop.latitude, shop.longitude, shop.shopAddress);

  const resolveCurrentUserId = async (): Promise<number | null> => {
    if (user?.id) return user.id;

    const storedId =
      typeof window !== "undefined" ? Number(localStorage.getItem("userId")) : NaN;
    if (Number.isInteger(storedId) && storedId > 0) return storedId;

    try {
      const meRes = await axios.get("/api/auth/me", { withCredentials: true });
      const me = meRes.data?.data;
      if (me?.id) {
        setUser(me);
        if (typeof window !== "undefined") {
          localStorage.setItem("userId", String(me.id));
        }
        return me.id;
      }
    } catch {
      return null;
    }

    return null;
  };

  const handleStartChat = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (chatLoading) return;

    setChatLoading(true);
    try {
      const buyerId = await resolveCurrentUserId();
      if (!buyerId) {
        toast({
          title: "Sign in required",
          description: "Please sign in to chat with this shop.",
          variant: "destructive",
        });
        router.push("/sign-in");
        return;
      }

      if (buyerId === shop.userId) {
        toast({ title: "This is your own shop!" });
        router.push("/inbox");
        return;
      }

      const res = await axios.get("/api/messages/conversations/find", {
        params: {
          buyerId,
          sellerId: shop.userId,
        },
        withCredentials: true,
      });

      const conversationId = res.data?.id;
      if (conversationId) {
        setActiveConversationId(conversationId);
        router.push(`/inbox?conversationId=${conversationId}`);
      } else {
        router.push("/inbox");
      }
    } catch (error) {
      console.error("Failed to open shop chat:", error);
      toast({
        title: "Could not start chat",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setChatLoading(false);
    }
  };

  const handleShare = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/shop/${shop.id}`
        : `/shop/${shop.id}`;

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: shop.shopName,
          text: `Check out ${shop.shopName} on SnapShop`,
          url,
        });
        return;
      }
    } catch {
      // User dismissed share sheet — fall through cleanly without error
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({ title: "Link copied", description: "Shop link copied to clipboard." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Copy failed",
        description: "Could not copy shop link.",
        variant: "destructive",
      });
    }
  };

  const stopProp = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  if (variant === "compact") {
    return (
      <div className="flex items-center gap-1.5" onClick={stopProp}>
        <button
          type="button"
          onClick={handleStartChat}
          disabled={chatLoading}
          title={`Chat with ${shop.shopName}`}
          aria-label={`Chat with ${shop.shopName}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A1A44] text-white transition hover:bg-[#1E3A8A] active:scale-95 disabled:opacity-60"
        >
          {chatLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <MessageCircle className="h-3.5 w-3.5" />
          )}
        </button>

        {shop.phone && (
          <a
            href={`tel:${shop.phone}`}
            title={`Call ${shop.shopName}`}
            aria-label={`Call ${shop.shopName}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <Phone className="h-3.5 w-3.5" />
          </a>
        )}

        {shop.whatsapp && (
          <a
            href={buildWhatsAppUrl(shop.whatsapp, shop.shopName)}
            target="_blank"
            rel="noopener noreferrer"
            title={`WhatsApp ${shop.shopName}`}
            aria-label={`WhatsApp ${shop.shopName}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700"
          >
            <WhatsAppIcon className="h-3.5 w-3.5" />
          </a>
        )}

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Directions to ${shop.shopName}`}
          aria-label={`Directions to ${shop.shopName}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#1E3A8A]"
        >
          <MapPin className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  if (variant === "sticky") {
    return (
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(10,26,68,0.2)] backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <button
            type="button"
            onClick={handleStartChat}
            disabled={chatLoading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1A44] to-[#1E3A8A] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/25 active:scale-[0.98] disabled:opacity-60"
          >
            {chatLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MessageCircle className="h-4 w-4" />
            )}
            Chat
          </button>

          {shop.phone && (
            <a
              href={`tel:${shop.phone}`}
              aria-label="Call shop"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700"
            >
              <Phone className="h-4 w-4" />
            </a>
          )}

          {shop.whatsapp && (
            <a
              href={buildWhatsAppUrl(shop.whatsapp, shop.shopName)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp shop"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-green-200 bg-green-50 text-green-700"
            >
              <WhatsAppIcon className="h-4 w-4" />
            </a>
          )}

          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Directions"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700"
          >
            <Navigation className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share shop"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleStartChat}
        disabled={chatLoading}
        className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1A44] to-[#1E3A8A] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-950/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-blue-950/35 active:translate-y-0 active:scale-[0.98] disabled:opacity-60"
      >
        {chatLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <MessageCircle className="h-4 w-4 transition group-hover:scale-110" />
        )}
        Chat with shop
      </button>

      {shop.phone && (
        <a
          href={`tel:${shop.phone}`}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:-translate-y-0.5 hover:bg-emerald-100"
        >
          <Phone className="h-4 w-4" />
          Call
        </a>
      )}

      {shop.whatsapp && (
        <a
          href={buildWhatsAppUrl(shop.whatsapp, shop.shopName)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-800 transition hover:-translate-y-0.5 hover:bg-green-100"
        >
          <WhatsAppIcon className="h-4 w-4" />
          WhatsApp
        </a>
      )}

      {shop.owner.email && (
        <a
          href={`mailto:${shop.owner.email}?subject=${encodeURIComponent(
            `Inquiry about ${shop.shopName} on SnapShop`
          )}`}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0F2A6B]"
        >
          <Mail className="h-4 w-4" />
          Email
        </a>
      )}

      {shop.instagram && (
        <a
          href={buildInstagramUrl(shop.instagram)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-sm font-semibold text-pink-700 transition hover:-translate-y-0.5 hover:bg-pink-100"
        >
          <InstagramIcon className="h-4 w-4" />
          Instagram
        </a>
      )}

      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0F2A6B]"
      >
        <Navigation className="h-4 w-4" />
        Directions
      </a>

      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 text-emerald-600" />
            Copied
          </>
        ) : (
          <>
            <Share2 className="h-4 w-4" />
            Share
          </>
        )}
      </button>
    </div>
  );
}
