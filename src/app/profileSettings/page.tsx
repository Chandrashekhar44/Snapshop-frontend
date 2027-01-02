"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  X,
  ChevronRight,
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Tag,
  Image as ImageIcon,
  Store,
  Package,
  ClipboardList,
  MessageCircle,
  Search,
  KeyRound,
  Trash2,
  LogOut,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  type LucideIcon,
  Loader2,
} from "lucide-react";

import Drawer from "../../components/profile-settings/drawer";
import EditPersonalInfo, {
  type ProfileUser,
} from "../../components/profile-settings/panels/personal-info";
import EditShopDetails, {
  type SellerShop,
} from "../../components/profile-settings/panels/shop-details";
import { EditPassword } from "../../components/profile-settings/panels/security";
import DeleteAccount from "../../components/profile-settings/panels/delete-account";
import { useAuthStore } from "@/store/authStore";
import { useProfile } from "@/store/profileStore";
import axios from "../../lib/axios";
import { disconnectSocket } from "@/lib/socket";

type PanelKeys =
  | "editUsername"
  | "editEmail"
  | "editPhone"
  | "editAddress"
  | "editCategory"
  | "shopDetails"
  | "changePassword"
  | "deleteAccount";

interface PanelConfig {
  title: string;
  content: ReactNode;
}

type ToastState = { type: "success" | "error"; message: string } | null;

type Tone = "sky" | "violet" | "amber" | "emerald" | "red";

const TONES: Record<
  Tone,
  { tile: string; hover: string; badge: string; title: string; bar: string }
> = {
  sky: {
    tile: "bg-sky-100 text-sky-600 group-hover:bg-sky-500 group-hover:text-white",
    hover: "hover:bg-sky-50/70",
    badge: "bg-sky-100 text-sky-700",
    title: "text-sky-700",
    bar: "bg-sky-400",
  },
  violet: {
    tile: "bg-violet-100 text-violet-600 group-hover:bg-violet-500 group-hover:text-white",
    hover: "hover:bg-violet-50/70",
    badge: "bg-violet-100 text-violet-700",
    title: "text-violet-700",
    bar: "bg-violet-400",
  },
  amber: {
    tile: "bg-amber-100 text-amber-600 group-hover:bg-amber-500 group-hover:text-white",
    hover: "hover:bg-amber-50/70",
    badge: "bg-amber-100 text-amber-700",
    title: "text-amber-700",
    bar: "bg-amber-400",
  },
  emerald: {
    tile: "bg-emerald-100 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white",
    hover: "hover:bg-emerald-50/70",
    badge: "bg-emerald-100 text-emerald-700",
    title: "text-emerald-700",
    bar: "bg-emerald-400",
  },
  red: {
    tile: "bg-red-100 text-red-600 group-hover:bg-red-500 group-hover:text-white",
    hover: "hover:bg-red-50/80",
    badge: "bg-red-100 text-red-700",
    title: "text-red-700",
    bar: "bg-red-400",
  },
};

const css = `
@keyframes ps-float-a { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(36px,16px,0) scale(1.1); } }
@keyframes ps-float-b { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(-40px,10px,0) scale(1.08); } }
@keyframes ps-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ps-pop { from { opacity: 0; transform: translateY(12px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes ps-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ps-zoom { from { opacity: 0; transform: scale(.7); } to { opacity: 1; transform: none; } }
@keyframes ps-shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

.ps-blob-a { animation: ps-float-a 16s ease-in-out infinite; }
.ps-blob-b { animation: ps-float-b 20s ease-in-out infinite; }
.ps-fade   { animation: ps-fade .25s ease-out both; }
.ps-zoom   { animation: ps-zoom .35s cubic-bezier(.2,.8,.2,1) both; }
.ps-rise   { opacity: 0; animation: ps-rise .6s cubic-bezier(.2,.7,.2,1) forwards; }
.ps-pop    { animation: ps-pop .35s cubic-bezier(.2,.8,.2,1) both; }
.ps-skel   { background: linear-gradient(90deg, #e8ebf3 25%, #f4f6fb 50%, #e8ebf3 75%); background-size: 200% 100%; animation: ps-shimmer 1.4s linear infinite; }

@media (prefers-reduced-motion: reduce) {
  .ps-blob-a, .ps-blob-b, .ps-skel { animation: none; }
  .ps-rise, .ps-pop, .ps-fade, .ps-zoom { animation: none; opacity: 1; }
}
`;

function Group({
  title,
  tone,
  delay,
  children,
}: {
  title: string;
  tone: Tone;
  delay: number;
  children: ReactNode;
}) {
  return (
    <section className="ps-rise mb-7" style={{ animationDelay: `${delay}ms` }}>
      <h3
        className={`mb-2.5 flex items-center gap-2 px-1 text-[13px] font-semibold ${TONES[tone].title}`}
      >
        <span className={`h-3.5 w-1 rounded-full ${TONES[tone].bar}`} />
        {title}
      </h3>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_2px_24px_-8px_rgba(30,41,90,0.12)]">
        {children}
      </div>
    </section>
  );
}

function Row({
  icon: Icon,
  label,
  sub,
  badge,
  tone,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  sub?: string;
  badge?: string | number;
  tone: Tone;
  onClick: () => void;
}) {
  const t = TONES[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-all duration-300 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400 ${t.hover}`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-all duration-300 group-hover:scale-105 group-hover:shadow-md ${t.tile}`}
      >
        <Icon size={19} strokeWidth={2} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-tight text-slate-900">
          {label}
        </span>
        {sub && (
          <span className="mt-0.5 block truncate text-[13px] text-slate-500">
            {sub}
          </span>
        )}
      </span>

      {badge !== undefined && (
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${t.badge}`}
        >
          {badge}
        </span>
      )}

      <ChevronRight
        size={18}
        className="shrink-0 text-slate-300 transition-all duration-300 group-hover:translate-x-1 group-hover:text-slate-600"
      />
    </button>
  );
}

const formatCategory = (value?: string | null) => {
  if (!value) return "Not set";
  return value.charAt(0).toUpperCase() + value.slice(1);
};


import { setLoggingOut } from "@/lib/axios";


export default function ProfileSettings() {
  const [active, setActive] = useState<PanelKeys | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [removingBanner, setRemovingBanner] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  

  const { setUser: setStoreUser, clearUser } = useAuthStore();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
  }, []);

  const loadFailed = useCallback(
    () => showToast("error", "Couldn't load your profile."),
    [showToast]
  );
  const { user, shop, buyerStats, setUser, setShop, loading } = useProfile(loadFailed);
  const avatar = user?.profileImage ?? null;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!confirmLogout) return;
    const t = setTimeout(() => setConfirmLogout(false), 4000);
    return () => clearTimeout(t);
  }, [confirmLogout]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPreviewOpen(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [previewOpen]);

  const open = useCallback((id: PanelKeys) => setActive(id), []);
  const close = useCallback(() => setActive(null), []);

  const isSeller = user?.role === "SELLER";
  const hasGps = user?.latitude != null && user?.longitude != null;

  const initials =
    user?.username
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  const shopPath = isSeller && shop?.id ? `/shop/${shop.id}` : "";

  const copyShopLink = async () => {
    if (!shopPath) return;
    try {
      const fullUrl = `${window.location.origin}${shopPath}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("error", "Couldn't copy the link.");
    }
  };

const logoutHandler = async () => {
  if (loggingOut) return;

  if (!confirmLogout) {
    setConfirmLogout(true);
    return;
  }

  setLoggingOut(true);

  try {
    await axios.post(
      "/api/auth/logout",
      {},
      { withCredentials: true }
    );

    disconnectSocket();
    clearUser();
    localStorage.removeItem("userId");

    router.replace("/");
  } catch (error) {
    console.error("Logout failed:", error);
    showToast("error", "Couldn't sign you out. Try again.");
    setConfirmLogout(false);
    setLoggingOut(false);
  }
};
  const handleAccountDeleted = () => {
    clearUser();
    localStorage.removeItem("userId");
    router.replace("/");
  };

  const uploadAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("error", "Choose a JPG, PNG or WebP image.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("error", "Image must be under 5 MB.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("profile_picture", file);

    try {
      setUploadingAvatar(true);
      const res = await axios.post("/api/products/uploadProfileImage", formData);
      setUser((prev) => (prev ? { ...prev, profileImage: res.data.imageUrl } : prev));
      showToast("success", "Profile photo updated.");
    } catch (error: any) {
      console.error("Avatar upload failed:", error?.response?.status, error?.response?.data);
      showToast("error", error?.response?.data?.message ?? "Couldn't upload your photo.");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const removeAvatar = async () => {
    if (!avatar || removingAvatar) return;
    try {
      setRemovingAvatar(true);
      await axios.delete("/api/auth/profile-image", { withCredentials: true });
      setUser((prev) => (prev ? { ...prev, profileImage: null } : prev));
      showToast("success", "Profile photo removed.");
    } catch (error: any) {
      showToast("error", error?.response?.data?.message ?? "Couldn't remove your photo.");
    } finally {
      setRemovingAvatar(false);
    }
  };

  const uploadBanner = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("error", "Choose a JPG, PNG or WebP image.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("error", "Image must be under 5 MB.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("banner", file);

    try {
      setUploadingBanner(true);
      const res = await axios.post("/api/products/uploadShopBanner", formData, {
        withCredentials: true,
      });
      const url = res.data?.data?.bannerImage ?? null;
      setShop((prev) => (prev ? { ...prev, bannerImage: url } : prev));
      showToast("success", "Shop banner updated.");
    } catch (error: any) {
      showToast("error", error?.response?.data?.message ?? "Couldn't upload shop banner.");
    } finally {
      setUploadingBanner(false);
      e.target.value = "";
    }
  };

  const removeBanner = async () => {
    if (!shop?.bannerImage || removingBanner) return;
    try {
      setRemovingBanner(true);
      await axios.delete("/api/products/shop/banner", { withCredentials: true });
      setShop((prev) => (prev ? { ...prev, bannerImage: null } : prev));
      showToast("success", "Shop banner removed.");
    } catch (error: any) {
      showToast("error", error?.response?.data?.message ?? "Couldn't remove shop banner.");
    } finally {
      setRemovingBanner(false);
    }
  };

  const handleUserUpdated = (updated: ProfileUser, message: string) => {
    setUser(updated);
    setStoreUser({
      id: updated.id,
      username: updated.username,
      email: updated.email,
      role: updated.role,
      category:updated.category!
    });
    if (updated.role === "SELLER") {
      setShop((prev) =>
        prev
          ? {
              ...prev,
              shopAddress: updated.address ?? prev.shopAddress,
              shopCategory: updated.category ?? prev.shopCategory,
            }
          : prev
      );
    }
    showToast("success", message);
  };

  const handleShopUpdated = (updated: SellerShop, message: string) => {
    setShop(updated);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            address: updated.shopAddress ?? prev.address,
            category: updated.shopCategory ?? prev.category,
          }
        : prev
    );
    showToast("success", message);
  };

  const panels: Record<PanelKeys, PanelConfig> = {
    editUsername: {
      title: "Edit username",
      content: (
        <EditPersonalInfo
          user={user}
          focusField="username"
          onUpdated={handleUserUpdated}
          onClose={close}
        />
      ),
    },
    editEmail: {
      title: "Edit email address",
      content: (
        <EditPersonalInfo
          user={user}
          focusField="email"
          onUpdated={handleUserUpdated}
          onClose={close}
        />
      ),
    },
    editPhone: {
      title: "Mobile number",
      content: (
        <EditPersonalInfo
          user={user}
          focusField="phone"
          onUpdated={handleUserUpdated}
          onClose={close}
        />
      ),
    },
    editAddress: {
      title: "GPS location",
      content: (
        <EditPersonalInfo
          user={user}
          focusField="address"
          onUpdated={handleUserUpdated}
          onClose={close}
        />
      ),
    },
    editCategory: {
      title: "Preferred category",
      content: (
        <EditPersonalInfo
          user={user}
          focusField="category"
          onUpdated={handleUserUpdated}
          onClose={close}
        />
      ),
    },
    shopDetails: {
      title: "Shop details & contact",
      content: (
        <EditShopDetails
          shop={shop}
          onUpdated={handleShopUpdated}
          onClose={close}
        />
      ),
    },
    changePassword: {
      title: "Change password",
      content: (
        <EditPassword
          onSuccess={(msg) => showToast("success", msg)}
          onClose={close}
        />
      ),
    },
    deleteAccount: {
      title: "Delete account",
      content: (
        <DeleteAccount
          username={user?.username}
          email={user?.email}
          onDeleted={handleAccountDeleted}
          onClose={close}
        />
      ),
    },
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#f5f6fb] font-sans text-slate-900 antialiased">
      <style>{css}</style>

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[400px] overflow-hidden">
        <div className="ps-blob-a absolute -left-16 -top-20 h-72 w-72 rounded-full bg-sky-200/70 blur-[80px]" />
        <div className="ps-blob-b absolute -right-16 -top-4 h-72 w-72 rounded-full bg-fuchsia-200/60 blur-[90px]" />
        <div className="ps-blob-a absolute left-1/3 top-20 h-52 w-52 rounded-full bg-indigo-200/60 blur-[80px]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#f5f6fb]" />
      </div>

      <div className="relative z-20 px-4 pt-6 sm:px-6 lg:fixed lg:left-8 lg:top-8 lg:p-0">
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:border-slate-300 hover:bg-white hover:shadow-md active:scale-95"
        >
          <ArrowLeft size={14} />
          Back to dashboard
        </button>
      </div>

      <main className="relative mx-auto max-w-md px-4 pb-28 pt-8 lg:pt-14">

        <header className="ps-rise mb-8 flex flex-col items-center text-center">
          {isSeller && !loading && (
            <div className="mb-5 w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
              <div className="relative h-32 w-full bg-gradient-to-br from-[#0A1A44] via-[#0F2A6B] to-[#1E3A8A]">
                {shop?.bannerImage ? (
                  <img
                    src={shop.bannerImage}
                    alt={`${shop.shopName || "Shop"} banner`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-white/80">
                    <ImageIcon size={22} />
                    <span className="text-xs font-medium">Add a shop banner photo</span>
                  </div>
                )}

                <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
                  {shop?.bannerImage && (
                    <button
                      type="button"
                      onClick={removeBanner}
                      disabled={removingBanner}
                      className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-red-600 shadow transition hover:bg-white disabled:opacity-60"
                    >
                      {removingBanner ? "Removing…" : "Remove"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => bannerRef.current?.click()}
                    disabled={uploadingBanner}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-800 shadow transition hover:bg-white disabled:opacity-60"
                  >
                    <Camera size={12} />
                    {uploadingBanner
                      ? "Uploading…"
                      : shop?.bannerImage
                        ? "Change banner"
                        : "Upload banner"}
                  </button>
                </div>
                <input
                  ref={bannerRef}
                  hidden
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadBanner}
                  disabled={uploadingBanner}
                />
              </div>
            </div>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => avatar && setPreviewOpen(true)}
              disabled={loading || !avatar}
              aria-label={avatar ? "View profile photo" : undefined}
              className={`relative flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-[5px] border-white bg-gradient-to-br from-sky-100 to-violet-100 text-4xl font-bold text-indigo-600 shadow-[0_8px_30px_-8px_rgba(30,41,90,0.35)] transition-transform duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 ${
                avatar ? "cursor-zoom-in hover:scale-[1.03] active:scale-[0.98]" : "cursor-default"
              }`}
            >
              {loading ? (
                <span className="ps-skel h-full w-full" />
              ) : avatar ? (
                <img
                  src={avatar}
                  alt={`${user?.username ?? "Your"} profile photo`}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingAvatar}
              aria-label="Change profile photo"
              className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/30 transition-all duration-300 hover:scale-110 hover:rotate-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploadingAvatar ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <Camera size={17} />
              )}
            </button>

            <input
              ref={fileRef}
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={uploadAvatar}
              disabled={uploadingAvatar}
            />
          </div>

          {avatar && !loading && (
            <button
              type="button"
              onClick={removeAvatar}
              disabled={removingAvatar}
              className="mt-3 text-xs font-medium text-slate-500 transition hover:text-red-600 disabled:opacity-50"
            >
              {removingAvatar ? "Removing photo..." : "Remove photo"}
            </button>
          )}

          {loading ? (
            <div className="mt-5 space-y-2.5">
              <div className="ps-skel mx-auto h-6 w-40 rounded-lg" />
              <div className="ps-skel mx-auto h-4 w-52 rounded-lg" />
            </div>
          ) : (
            <>
              <div className="mt-4 flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {user?.username}
                </h1>
                {user?.role && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                      isSeller
                        ? "bg-violet-100 text-violet-700"
                        : "bg-sky-100 text-sky-700"
                    }`}
                  >
                    {isSeller ? "Seller" : "Buyer"}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-slate-500">{user?.email}</p>

              {shopPath && (
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copyShopLink}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-4 pr-3 text-[13px] font-medium text-slate-700 shadow-sm transition-all duration-300 hover:border-indigo-300 hover:shadow-md active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  >
                    {shopPath}
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full transition-colors duration-300 ${
                        copied ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {copied ? <Check size={12} /> : <Copy size={12} />}
                    </span>
                    <span className="sr-only">Copy shop link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push(shopPath)}
                    aria-label="Open your shop page"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600"
                  >
                    <ExternalLink size={14} />
                  </button>
                </div>
              )}
            </>
          )}
        </header>

        <Group title="Account" tone="sky" delay={140}>
          <Row
            tone="sky"
            icon={UserIcon}
            label="Username"
            sub={user?.username || "Set your display name"}
            onClick={() => open("editUsername")}
          />
          <Row
            tone="sky"
            icon={Mail}
            label="Email address"
            sub={user?.email || "Add your email"}
            onClick={() => open("editEmail")}
          />
          <Row
            tone="sky"
            icon={Phone}
            label="Mobile number"
            sub={user?.phone || "Add your mobile number"}
            onClick={() => open("editPhone")}
          />
          <Row
            tone="sky"
            icon={MapPin}
            label="GPS location"
            sub={hasGps ? "Location saved for nearby matching" : "Tap to enable your location"}
            badge={hasGps ? "GPS" : undefined}
            onClick={() => open("editAddress")}
          />
          <Row
            tone="sky"
            icon={Tag}
            label="Preferred category"
            sub={formatCategory(user?.category)}
            onClick={() => open("editCategory")}
          />
        </Group>

        {!user?.role ? null : isSeller ? (
            <Group title="Your shop & orders" tone="violet" delay={210}>
            <Row
              tone="violet"
              icon={Store}
              label="Shop details & contact"
              sub={shop?.shopName || "Name, bio, hours, phone & Instagram"}
              onClick={() => open("shopDetails")}
            />
            <Row
              tone="violet"
              icon={Package}
              label="Product catalogue"
              sub="Add, view or remove listings"
              badge={shop?.productCount}
              onClick={() => router.push("/sellerListingDashboard")}
            />
            <Row
              tone="violet"
              icon={ClipboardList}
              label="Order management"
              sub="Track and fulfill incoming orders"
              badge={shop?.activeOrderCount}
              onClick={() => router.push("/dashboard")}
            />
            <Row
              tone="violet"
              icon={MessageCircle}
              label="Messages & inbox"
              sub="Chat with buyers about orders"
              onClick={() => router.push("/inbox")}
            />
          </Group>
        ) : (
          <Group title="Orders & activity" tone="amber" delay={210}>
            <Row
              tone="amber"
              icon={ClipboardList}
              label="My orders"
              sub={
                buyerStats
                  ? `${buyerStats.total} total order${buyerStats.total === 1 ? "" : "s"}`
                  : "Track your purchases"
              }
              badge={buyerStats && buyerStats.active > 0 ? buyerStats.active : undefined}
              onClick={() => router.push("/dashboard")}
            />
            <Row
              tone="amber"
              icon={Search}
              label="Request a product"
              sub="Alert nearby sellers for items you need"
              onClick={() => router.push("/searchBar")}
            />
            <Row
              tone="amber"
              icon={Store}
              label="Nearby shops"
              sub="Browse local stores around your location"
              onClick={() => router.push("/shops")}
            />
            <Row
              tone="amber"
              icon={MessageCircle}
              label="Messages & inbox"
              sub="Chat with sellers about your orders"
              onClick={() => router.push("/inbox")}
            />
          </Group>
        )}

        <Group title="Security" tone="emerald" delay={280}>
          <Row
            tone="emerald"
            icon={KeyRound}
            label="Change password"
            sub="Update your account password"
            onClick={() => open("changePassword")}
          />
        </Group>

        <Group title="Danger zone" tone="red" delay={350}>
          <Row
            tone="red"
            icon={Trash2}
            label="Delete account"
            sub="Permanently remove your account and data"
            onClick={() => open("deleteAccount")}
          />
        </Group>

                  <button
            type="button"
            onClick={logoutHandler}
            disabled={loggingOut}
            style={{ animationDelay: "420ms" }}
            className={`ps-rise flex w-full items-center justify-center gap-2 rounded-2xl border py-3.5 text-[15px] font-semibold transition-all duration-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-70 ${
              confirmLogout
                ? "border-red-300 bg-red-50 text-red-600 shadow-md shadow-red-500/10"
                : "border-slate-200 bg-white text-slate-700 shadow-sm hover:border-slate-300 hover:shadow-md"
            }`}
          >
            {loggingOut ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Signing out...
              </>
            ) : (
              <>
                <LogOut size={17} />
                {confirmLogout ? "Tap again to sign out" : "Sign out"}
              </>
            )}
          </button>
      </main>

      {previewOpen && avatar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Profile photo"
          onClick={() => setPreviewOpen(false)}
          className="ps-fade fixed inset-0 z-[70] flex cursor-zoom-out items-center justify-center bg-slate-900/60 p-6 backdrop-blur-md"
        >
          <img
            src={avatar}
            alt={`${user?.username ?? "Your"} profile photo`}
            onClick={(e) => e.stopPropagation()}
            className="ps-zoom aspect-square w-[min(85vw,26rem)] cursor-default rounded-full border-[6px] border-white object-cover shadow-2xl"
          />
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            aria-label="Close photo"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-lg transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <X size={20} />
          </button>
        </div>
      )}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
        {toast && (
          <div
            key={toast.message}
            role="status"
            className={`ps-pop pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl ${
              toast.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 shadow-emerald-500/10"
                : "border-red-200 bg-red-50 text-red-800 shadow-red-500/10"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={18} className="shrink-0" />
            ) : (
              <AlertCircle size={18} className="shrink-0" />
            )}
            {toast.message}
          </div>
        )}
      </div>

      {Object.entries(panels).map(([id, { title, content }]) => (
        <Drawer key={id} title={title} open={active === id} onClose={close}>
          {content}
        </Drawer>
      ))}
    </div>
  );
}