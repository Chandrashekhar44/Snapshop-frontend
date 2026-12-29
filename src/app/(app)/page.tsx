"use client";

import { useAuthStore } from "@/store/authStore";
import axios from "@/lib/axios";
import { useRouter } from "next/navigation";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  Camera,
  Car,
  Check,
  Dumbbell,
  Gamepad2,
  Loader2,
  LogIn,
  MapPin,
  Menu,
  PackagePlus,
  Search,
  ShoppingBag,
  Smartphone,
  Shirt,
  Sofa,
  Sparkles,
  Store,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Image from "next/image";

const NAV_LINKS = ["Features", "How It Works", "Categories", "Notify"];

const TOOL_ROUTES = {
  shops: "/shops",
  search: "/productSearch",
  request: "/searchBar",
};

const CATEGORIES = [
  { icon: Smartphone, label: "Electronics", count: "Soon: gadgets galore" },
  { icon: Shirt, label: "Fashion", count: "Soon: closet cleanouts" },
  { icon: Sofa, label: "Home & Garden", count: "Soon: cozy upgrades" },
  { icon: Dumbbell, label: "Sports", count: "Soon: unused treadmills" },
  { icon: BookOpen, label: "Books", count: "Soon: dusty bookshelves" },
  { icon: Sparkles, label: "Beauty", count: "Soon: glow-up steals" },
  { icon: Gamepad2, label: "Toys", count: "Soon: nostalgic gems" },
  { icon: Car, label: "Automotive", count: "Soon: wheels & gear" },
];

const STEPS = [
  {
    step: "01",
    icon: Camera,
    title: "Snap a Photo",
    desc: "List any item in seconds. Our AI auto-fills details so you barely have to type.",
  },
  {
    step: "02",
    icon: Users,
    title: "Match & Connect",
    desc: "We instantly match buyers and sellers in your area and across India.",
  },
  {
    step: "03",
    icon: Wallet,
    title: "Get Paid Instantly",
    desc: "Secure payments, buyer protection, and same-day transfers to your account.",
  },
];

const STATS = [
  { to: 5, suffix: "M+", decimals: 0, prefix: "", label: "Future Happy Users", note: "starting with you" },
  { to: 200, suffix: "Cr+", decimals: 0, prefix: "₹", label: "Daydreamed Deals", note: "manifesting it hard" },
  { to: 4.9, suffix: "★", decimals: 1, prefix: "", label: "Target Rating", note: "please be nice" },
  { to: 0, suffix: "%", decimals: 0, prefix: "", label: "Listing Fees 😎", note: "this one's actually real" },
];

const FOOTER_COLUMNS = [
  { title: "Marketplace", links: ["Browse All", "Featured Deals", "New Arrivals", "Flash Sales"] },
  { title: "Sellers", links: ["Start Selling", "Seller Dashboard", "Pricing", "Seller Stories"] },
  { title: "Support", links: ["Help Center", "Trust & Safety", "Contact Us", "Privacy Policy"] },
];

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
        shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function CountUp({
  to,
  prefix = "",
  suffix = "",
  decimals = 0,
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const run = () => {
      if (reduce) {
        setVal(to);
        return;
      }
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min((now - start) / 1400, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setVal(to * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          run();
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);

  return (
    <span ref={ref}>
      {prefix}
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
}

function BuyerTools({
  authChecked,
  isLoggedIn,
}: {
  authChecked: boolean;
  isLoggedIn: boolean;
}) {
  const router = useRouter();

  const open = (path: string) => {
    router.push(isLoggedIn ? path : `/sign-in?redirect=${encodeURIComponent(path)}`);
  };

  const focusRing =
    "focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40 disabled:opacity-60";

  const tools = [
    {
      icon: Store,
      title: "Nearby shops",
      desc: "See the local shops around you and what they sell, so you can pick one close to home.",
      action: "View nearby shops",
      path: TOOL_ROUTES.shops,
    },
    {
      icon: Search,
      title: "Search product",
      desc: "Type the name of what you need and find which shops have it listed.",
      action: "Search products",
      path: TOOL_ROUTES.search,
    },
  ];

  return (
    <section id="find-products" className="bg-slate-50 px-6 py-20 sm:py-24">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="max-w-xl text-4xl font-black tracking-[-0.03em] text-[#050B1F] sm:text-5xl">
          Find it close to home
        </h2>
        <p className="mt-3 max-w-lg text-[17px] text-slate-600">
          Browse shops, search for an item, or ask sellers for it.
        </p>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
            {tools.map(({ icon: Icon, title, desc, action, path }) => (
              <div key={title} className="flex gap-4 p-6 sm:p-8">
                <Icon className="mt-1 h-6 w-6 shrink-0 text-[#0F2A6B]" />
                <div>
                  <h3 className="text-xl font-extrabold text-[#050B1F]">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
                  <button
                    type="button"
                    disabled={!authChecked}
                    onClick={() => open(path)}
                    className={`mt-4 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-[#050B1F] transition hover:border-[#0F2A6B] hover:bg-blue-50 ${focusRing}`}
                  >
                    {action}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#050B1F] to-[#12306F] p-7 text-white sm:p-10">
            {/* Search radius rings */}
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24">
              <div className="flex h-80 w-80 items-center justify-center rounded-full border border-white/10">
                <div className="flex h-52 w-52 items-center justify-center rounded-full border border-white/20">
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border border-blue-300/50 bg-blue-400/10">
                    <MapPin className="h-7 w-7 text-blue-300" />
                  </div>
                </div>
              </div>
            </div>

            <div className="relative flex h-full flex-col items-start justify-end pt-32">
              <h3 className="text-3xl font-black tracking-tight">Request a product</h3>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-100/85 sm:text-base">
                We search local shops within <strong className="text-white">5 km</strong> first. If no
                one has it listed yet, we automatically send a notification to nearby sellers, and
                alert you the moment someone responds.
              </p>
              <button
                type="button"
                disabled={!authChecked}
                onClick={() => open(TOOL_ROUTES.request)}
                className={`mt-7 inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-base font-bold text-[#0A1A44] transition hover:bg-blue-50 ${focusRing}`}
              >
                <PackagePlus className="h-5 w-5" />
                Request a product
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function SnapShopLanding() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [checkingAction, setCheckingAction] = useState(false);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [authChecked, setAuthChecked] = useState(Boolean(user));

  const router = useRouter();

  useEffect(() => {
    if (user) {
      setAuthChecked(true);
      return;
    }

    let cancelled = false;
    const checkSession = async () => {
      try {
        const res = await axios.get("/api/auth/me", {
          withCredentials: true,
          skipAuthRedirect: true,
        });
        if (!cancelled && res.data?.data) {
          setUser(res.data.data);
        }
      } catch {
      } finally {
        if (!cancelled) {
          setAuthChecked(true);
        }
      }
    };

    checkSession();
    return () => {
      cancelled = true;
    };
  }, [user, setUser]);

  useEffect(() => {
    if (menuOpen || authModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [menuOpen, authModalOpen]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAuthModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen]);

  const handleBuyOrSellClick = async () => {
    setMenuOpen(false);

    if (user) {
      router.push("/sellOrBuy");
      return;
    }

    if (!authChecked) {
      try {
        setCheckingAction(true);
        const res = await axios.get("/api/auth/me", {
          withCredentials: true,
          skipAuthRedirect: true,
        });
        if (res.data?.data) {
          setUser(res.data.data);
          router.push("/sellOrBuy");
          return;
        }
      } catch {
        // Not logged in
      } finally {
        setAuthChecked(true);
        setCheckingAction(false);
      }
    }

    setAuthModalOpen(true);
  };

  const isBuyer = user?.role === "BUYER";
  const isSeller = user?.role === "SELLER";
  const primaryActionLabel = isBuyer ? "Buy" : isSeller ? "Sell" : "Buy or sell";
  const PrimaryActionIcon = isSeller ? Store : ShoppingBag;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (label: string) => {
    const id = label.toLowerCase().replace(/ /g, "-");
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const authButtonClass = `rounded-full px-5 py-2 text-sm font-semibold transition duration-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40 ${
    scrolled
      ? "bg-black text-white hover:bg-[#0F2A6B]"
      : "bg-white text-[#0A1A44] hover:bg-blue-50"
  }`;

  return (
    <div
      className="overflow-x-hidden bg-white text-[#050B1F]"
      style={{ fontFamily: "system-ui,sans-serif" }}
    >
      <style>{`
        @keyframes ss-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes ss-drift { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(30px,-24px) scale(1.12); } }
        @keyframes ss-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes ss-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes ss-shoe { 0%,2% { opacity: 0; transform: translateY(-26px) rotate(-24deg) scale(0.7); } 12% { opacity: 1; transform: translateY(0) rotate(-8deg) scale(1.06); } 18%,92% { opacity: 1; transform: translateY(0) rotate(-6deg) scale(1); } 98%,100% { opacity: 0; transform: translateY(-10px) rotate(-10deg) scale(0.9); } }
        @keyframes ss-corner { 0%,8% { opacity: 0; transform: scale(1.35); } 18%,90% { opacity: 1; transform: scale(1); } 98%,100% { opacity: 0; transform: scale(1.1); } }
        @keyframes ss-flash { 0%,19% { opacity: 0; } 21% { opacity: 0.95; } 33%,100% { opacity: 0; } }
        @keyframes ss-details { 0%,28% { opacity: 0; transform: translateY(14px); } 38%,92% { opacity: 1; transform: none; } 98%,100% { opacity: 0; transform: translateY(14px); } }
        @keyframes ss-press { 0%,56% { transform: scale(1); } 58% { transform: scale(0.94); } 62%,100% { transform: scale(1); } }
        @keyframes ss-btn-a { 0%,59% { opacity: 1; } 62%,92% { opacity: 0; } 98%,100% { opacity: 1; } }
        @keyframes ss-btn-b { 0%,59% { opacity: 0; transform: scale(0.8); } 64%,92% { opacity: 1; transform: scale(1); } 98%,100% { opacity: 0; transform: scale(0.8); } }
        @keyframes ss-chip-a { 0%,22% { opacity: 0; transform: translateY(10px) scale(0.9); } 30%,90% { opacity: 1; transform: none; } 97%,100% { opacity: 0; transform: translateY(10px) scale(0.9); } }
        @keyframes ss-chip-b { 0%,64% { opacity: 0; transform: translateY(10px) scale(0.9); } 72%,92% { opacity: 1; transform: none; } 98%,100% { opacity: 0; transform: translateY(10px) scale(0.9); } }
        .ss-rise { animation: ss-rise .8s cubic-bezier(.22,1,.36,1) both; }
        .ss-drift { animation: ss-drift 16s ease-in-out infinite; }
        .ss-drift-slow { animation: ss-drift 22s ease-in-out infinite reverse; }
        .ss-float { animation: ss-float 6s ease-in-out infinite; }
        .ss-float-late { animation: ss-float 7s ease-in-out 1.5s infinite; }
        .ss-marquee { animation: ss-marquee 34s linear infinite; }
        .ss-marquee-wrap:hover .ss-marquee { animation-play-state: paused; }
        .ss-loop { animation-duration: 8s; animation-iteration-count: infinite; animation-timing-function: ease-in-out; }
        .ss-shoe { animation-name: ss-shoe; }
        .ss-corner { animation-name: ss-corner; }
        .ss-flash { animation-name: ss-flash; animation-timing-function: ease-out; }
        .ss-details { animation-name: ss-details; }
        .ss-press { animation-name: ss-press; }
        .ss-btn-a { animation-name: ss-btn-a; }
        .ss-btn-b { animation-name: ss-btn-b; }
        .ss-chip-a { animation-name: ss-chip-a; }
        .ss-chip-b { animation-name: ss-chip-b; }
        * { box-sizing: border-box; }
        input::placeholder { color: #94a3b8; }
        @media (prefers-reduced-motion: reduce) {
          .ss-rise, .ss-drift, .ss-drift-slow, .ss-float, .ss-float-late, .ss-marquee, .ss-loop { animation: none !important; }
          .ss-btn-b, .ss-flash { display: none !important; }
        }
      `}</style>

      <nav
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="group flex items-center gap-2.5 focus:outline-none"
            aria-label="SnapShop home"
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] shadow-md transition duration-300 group-hover:-rotate-6 group-hover:scale-105 ${
                scrolled ? "shadow-blue-900/30" : "ring-1 ring-white/25"
              }`}
            >
              <div className="flex items-center">
                              <Image
                                src="/logo.png"
                                alt="SnapShop"
                                width={160}
                                height={55}
                                priority
                                className="h-10 w-auto object-contain"
                              />
                            </div>
            </span>
            <span
              className={`text-[22px] font-black tracking-[-0.04em] transition-colors duration-300 ${
                scrolled ? "text-[#050B1F]" : "text-white"
              }`}
            >
              Snap<span className={scrolled ? "text-[#1E3A8A]" : "text-blue-300"}>Shop</span>
            </span>
          </button>

          <div className="hidden gap-8 text-sm font-semibold md:flex">
            {NAV_LINKS.map((l) => (
              <button
                key={l}
                onClick={() => goTo(l)}
                className={`group relative py-1 transition-colors duration-300 ${
                  scrolled ? "text-slate-600 hover:text-[#050B1F]" : "text-white/75 hover:text-white"
                }`}
              >
                {l}
                <span
                  className={`absolute -bottom-0.5 left-0 h-0.5 w-full origin-left scale-x-0 rounded-full transition-transform duration-300 group-hover:scale-x-100 ${
                    scrolled ? "bg-[#1E3A8A]" : "bg-white"
                  }`}
                />
              </button>
            ))}
            
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <button onClick={() => router.replace("/dashboard")} className={authButtonClass}>
                Dashboard
              </button>
            ) : (
              <>
                <button
                  onClick={() => router.push("/sign-up")}
                  className={`hidden text-sm font-semibold transition-colors duration-300 sm:inline-flex ${
                    scrolled ? "text-slate-700 hover:text-[#050B1F]" : "text-white/85 hover:text-white"
                  }`}
                >
                  Sign Up
                </button>
                <button onClick={() => router.push("/sign-in")} className={authButtonClass}>
                  Log In
                </button>
              </>
            )}

            <button
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition md:hidden ${
                scrolled ? "text-[#050B1F] hover:bg-slate-100" : "text-white hover:bg-white/10"
              }`}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      <div
        className={`fixed inset-0 z-[60] md:hidden ${menuOpen ? "visible" : "invisible delay-300"}`}
        aria-hidden={!menuOpen}
      >
        <div
          className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setMenuOpen(false)}
        />

        <div
          className={`absolute left-1/2 top-20 w-[88%] max-w-[360px] -translate-x-1/2 rounded-3xl bg-white p-6 shadow-2xl transition duration-300 ${
            menuOpen ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"
          }`}
        >
          <div className="mb-5 flex items-center justify-between">
            <span className="text-lg font-black tracking-tight text-[#050B1F]">
              Snap<span className="text-[#1E3A8A]">Shop</span>
            </span>
            <button
              onClick={() => setMenuOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#050B1F] transition hover:bg-slate-100"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((l, i) => (
              <button
                key={l}
                onClick={() => {
                  goTo(l);
                  setMenuOpen(false);
                }}
                className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-left text-base font-semibold text-slate-800 transition duration-300 hover:bg-blue-50 hover:text-[#0F2A6B] ${
                  menuOpen ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
                }`}
                style={{ transitionDelay: menuOpen ? `${100 + i * 60}ms` : "0ms" }}
              >
                {l}
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
            <button
              onClick={handleBuyOrSellClick}
              className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-left text-base font-bold text-[#0F2A6B] transition duration-300 hover:bg-blue-50 ${
                menuOpen ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
              }`}
              style={{ transitionDelay: menuOpen ? `${100 + NAV_LINKS.length * 60}ms` : "0ms" }}
            >
              <span className="inline-flex items-center gap-2">
                <PrimaryActionIcon className="h-4 w-4" />
                {primaryActionLabel}
              </span>
              <ArrowRight className="h-4 w-4 text-[#0F2A6B]" />
            </button>
            {isBuyer && (
              <button
                onClick={() => {
                  setMenuOpen(false);
                  router.push("/shops");
                }}
                className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-left text-base font-bold text-[#0F2A6B] transition duration-300 hover:bg-blue-50 ${
                  menuOpen ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
                }`}
                style={{ transitionDelay: menuOpen ? `${160 + NAV_LINKS.length * 60}ms` : "0ms" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Store className="h-4 w-4" />
                  Nearby Shops
                </span>
                <ArrowRight className="h-4 w-4 text-[#0F2A6B]" />
              </button>
            )}
            {!user && (
              <button
                onClick={() => {
                  setMenuOpen(false);
                  router.push("/sign-up");
                }}
                className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-left text-base font-semibold text-slate-800 transition duration-300 hover:bg-blue-50 hover:text-[#0F2A6B] ${
                  menuOpen ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
                }`}
                style={{ transitionDelay: menuOpen ? `${160 + NAV_LINKS.length * 60}ms` : "0ms" }}
              >
                <span className="inline-flex items-center gap-2">
                  <UserPlus className="h-4 w-4" />
                  Sign Up
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            )}
          </div>
        </div>
      </div>

      {authModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div
            className="absolute inset-0 bg-[#050B1F]/70 backdrop-blur-sm"
            onClick={() => setAuthModalOpen(false)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] text-white shadow-lg shadow-blue-900/25">
              <div className="flex items-center">
                              <Image
                                src="/logo.png"
                                alt="SnapShop"
                                width={160}
                                height={55}
                                priority
                                className="h-10 w-auto object-contain"
                              />
                            </div>
            </div>

            <h2
              id="auth-modal-title"
              className="text-2xl font-black tracking-tight text-[#050B1F]"
            >
              Sign in to buy or sell
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Log in to your SnapShop account or create one to start buying as a
              buyer or listing products as a seller.
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  router.push("/sign-in?redirect=%2FsellOrBuy");
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F2A6B] to-[#050B1F] text-sm font-bold text-white shadow-lg shadow-blue-900/25 transition hover:opacity-95 active:scale-[0.99]"
              >
                <LogIn className="h-4 w-4" />
                Log in to my account
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  router.push("/sign-up?redirect=%2FsellOrBuy");
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#050B1F] transition hover:border-[#0F2A6B] hover:bg-blue-50 active:scale-[0.99]"
              >
                <UserPlus className="h-4 w-4" />
                Create a new account
              </button>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                Or jump straight to sign up as
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalOpen(false);
                    router.push("/sign-up?role=BUYER&redirect=%2FsellOrBuy");
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-semibold text-[#0F2A6B] transition hover:bg-blue-100"
                >
                  <div className="flex items-center">
                                  <Image
                                    src="/logo.png"
                                    alt="SnapShop"
                                    width={160}
                                    height={55}
                                    priority
                                    className="h-10 w-auto object-contain"
                                  />
                                </div>
                  Buyer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalOpen(false);
                    router.push("/sign-up?role=SELLER&redirect=%2FsellOrBuy");
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-200"
                >
                  <Store className="h-4 w-4" />
                  Seller
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <section
        id="features"
        className="relative flex min-h-screen items-center overflow-hidden bg-gradient-to-br from-[#050B1F] via-[#0A1A44] to-[#12306F] px-4 pb-20 pt-28 sm:px-8"
      >
        <div className="ss-drift pointer-events-none absolute -right-32 top-0 h-[560px] w-[560px] rounded-full bg-blue-500/25 blur-3xl" />
        <div className="ss-drift-slow pointer-events-none absolute -left-24 bottom-0 h-[420px] w-[420px] rounded-full bg-blue-300/15 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "26px 26px",
          }}
        />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-16 lg:grid-cols-2 lg:gap-8">
          <div className="text-center lg:text-left">
            <div
              className="ss-rise mb-7 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-blue-100 ring-1 ring-inset ring-white/20 backdrop-blur"
              style={{ animationDelay: "50ms" }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-300 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-300" />
              </span>
              Listings go live in seconds
            </div>

            <h1 className="text-5xl font-black leading-[1.05] tracking-[-0.035em] text-white sm:text-6xl lg:text-7xl">
              <span className="ss-rise block" style={{ animationDelay: "150ms" }}>
                Buy and sell
              </span>
              <span
                className="ss-rise block bg-gradient-to-r from-white via-blue-100 to-blue-300 bg-clip-text text-transparent"
                style={{ animationDelay: "300ms" }}
              >
                in a snap.
              </span>
            </h1>

            <p
              className="ss-rise mx-auto mt-6 max-w-md text-lg leading-relaxed text-blue-100/80 lg:mx-0"
              style={{ animationDelay: "450ms" }}
            >
              Take a photo, set your price, and your listing is live. Buyers get notified the
              moment something matches what they want.
            </p>

            <div
              className="ss-rise mt-9 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start"
              style={{ animationDelay: "600ms" }}
            >
              <button
                onClick={handleBuyOrSellClick}
                disabled={checkingAction}
                className="group inline-flex items-center gap-2.5 rounded-2xl bg-white px-7 py-4 text-base font-bold text-[#0A1A44] shadow-xl shadow-black/30 transition duration-300 hover:-translate-y-0.5 hover:bg-blue-50 active:translate-y-0 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 disabled:opacity-80"
              >
                {checkingAction ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <PrimaryActionIcon className="h-5 w-5" />
                )}
                {primaryActionLabel}
                <ArrowRight className="h-[18px] w-[18px] transition-transform duration-300 group-hover:translate-x-1" />
              </button>
              {isBuyer ?<button
                onClick={() => {
                  router.push("/shops");
                }}
                className="group inline-flex items-center gap-2.5 rounded-2xl bg-white/10 px-6 py-4 text-base font-bold text-white ring-1 ring-inset ring-white/25 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white/20 active:translate-y-0 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                <Store className="h-5 w-5" />
                Search shops
              </button>:<></>}
              <p className="w-full text-sm text-blue-100/60 lg:mt-1">Free to list. No hidden fees.</p>
            </div>
          </div>

          <div
            className="ss-rise relative mx-auto w-full max-w-[340px]"
            style={{ animationDelay: "400ms" }}
          >
            <div className="ss-float absolute -left-3 top-24 z-10 sm:-left-14">
              <div className="ss-loop ss-chip-a flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xl shadow-black/20">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#0F2A6B]">
                  <Camera className="h-4 w-4" />
                </span>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-900">Photo added</p>
                  <p className="text-[11px] text-slate-500">3 of 3 images</p>
                </div>
              </div>
            </div>

            <div className="ss-float-late absolute -right-3 bottom-20 z-10 sm:-right-12">
              <div className="ss-loop ss-chip-b flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xl shadow-black/20">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A1A44] text-white">
                  <BellRing className="h-4 w-4" />
                </span>
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-900">New buyer match</p>
                  <p className="text-[11px] text-slate-500">Asking for Air Max</p>
                </div>
              </div>
            </div>

            <div className="relative rounded-[2.75rem] bg-black p-2.5 shadow-2xl shadow-blue-950/60 ring-1 ring-white/15">
              <div className="absolute left-1/2 top-4 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
              <div className="overflow-hidden rounded-[2.25rem] bg-white">
                <div className="p-4 pt-12">
                  <div className="relative flex h-60 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-100 via-blue-100 to-slate-200">
                    <span className="ss-loop ss-shoe select-none text-8xl drop-shadow-lg">👟</span>

                    <span className="ss-loop ss-corner absolute left-3 top-3 h-6 w-6 rounded-tl-lg border-l-[3px] border-t-[3px] border-[#0A1A44]" />
                    <span className="ss-loop ss-corner absolute right-3 top-3 h-6 w-6 rounded-tr-lg border-r-[3px] border-t-[3px] border-[#0A1A44]" />
                    <span className="ss-loop ss-corner absolute bottom-3 left-3 h-6 w-6 rounded-bl-lg border-b-[3px] border-l-[3px] border-[#0A1A44]" />
                    <span className="ss-loop ss-corner absolute bottom-3 right-3 h-6 w-6 rounded-br-lg border-b-[3px] border-r-[3px] border-[#0A1A44]" />

                    <div className="ss-loop ss-flash pointer-events-none absolute inset-0 bg-white opacity-0" />
                  </div>

                  <div className="ss-loop ss-details">
                    <div className="mt-4 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-base font-bold text-slate-900">Nike Air Max</p>
                        <p className="mt-0.5 text-xs text-slate-500">Size 9, worn twice</p>
                      </div>
                      <p className="text-lg font-black text-[#0F2A6B]">₹4,500</p>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-900">
                        Like new
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                        Footwear
                      </span>
                    </div>
                  </div>

                  <div className="ss-loop ss-press relative mt-4 flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#0F2A6B] to-[#050B1F] text-sm font-bold text-white shadow-lg shadow-blue-900/30">
                    <span className="ss-loop ss-btn-a absolute">List my item</span>
                    <span className="ss-loop ss-btn-b absolute inline-flex items-center gap-1.5 opacity-0">
                      <Check className="h-4 w-4" /> Listed and live
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="ss-marquee-wrap overflow-hidden border-b border-slate-200 bg-white py-5">
        <div className="ss-marquee flex w-max gap-3 pr-3">
          {[...CATEGORIES, ...CATEGORIES].map(({ icon: Icon, label }, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              <Icon className="h-4 w-4 text-[#0F2A6B]" />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Buyer features: hidden for sellers */}
      {!isSeller && <BuyerTools authChecked={authChecked} isLoggedIn={Boolean(user)} />}

      <section
        id="how-it-works"
        className="relative overflow-hidden bg-[#050B1F] px-6 py-24"
      >
        <div className="ss-drift pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-blue-600/25 blur-3xl" />
        <div className="ss-drift-slow pointer-events-none absolute -bottom-20 -left-20 h-[320px] w-[320px] rounded-full bg-blue-400/15 blur-3xl" />

        <div className="relative mx-auto max-w-[1100px]">
          <Reveal className="mb-14 text-center">
            <h2 className="text-4xl font-black tracking-[-0.03em] text-white sm:text-5xl">
              How SnapShop Works
            </h2>
            <p className="mt-3 text-[17px] text-white/50">Three snaps and you're done.</p>
          </Reveal>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map(({ step, icon: Icon, title, desc }, i) => (
              <Reveal key={step} delay={i * 120}>
                <div className="group relative h-full overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-8 transition duration-300 hover:-translate-y-2 hover:border-blue-400/50 hover:bg-white/[0.07]">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-blue-500/20 opacity-0 blur-2xl transition duration-500 group-hover:opacity-100" />

                  <div className="select-none text-7xl font-black leading-none text-white/[0.08] transition duration-300 group-hover:text-blue-300/20">
                    {step}
                  </div>

                  <div className="mb-4 mt-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] text-white shadow-lg shadow-blue-950/50 ring-1 ring-white/15 transition duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    <Icon className="h-6 w-6" />
                  </div>

                  <div className="mb-2 text-xl font-extrabold text-white">{title}</div>
                  <p className="m-0 text-sm leading-7 text-white/55">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="categories" className="bg-white px-6 py-24">
        <div className="mx-auto max-w-[1100px]">
          <Reveal className="mb-14 text-center">
            <h2 className="text-4xl font-black tracking-[-0.03em] text-[#050B1F] sm:text-5xl">
              Shop by Category
            </h2>
            <p className="mt-3 text-[17px] text-slate-500">Everything we can&apos;t wait to fill our marketplace with.</p>
          </Reveal>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {CATEGORIES.map(({ icon: Icon, label, count }, i) => (
              <Reveal key={label} delay={(i % 4) * 90}>
                <div className="group relative flex h-full cursor-pointer flex-col items-center gap-3 overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 px-4 py-8 transition duration-300 hover:-translate-y-1.5 hover:border-[#0F2A6B] hover:shadow-[0_16px_36px_-14px_rgba(15,42,107,0.5)]">
                  <div className="absolute inset-0 origin-bottom scale-y-0 bg-gradient-to-t from-[#0A1A44] to-[#1E3A8A] transition duration-500 ease-out group-hover:scale-y-100" />

                  <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#0F2A6B] shadow-sm ring-1 ring-slate-200 transition duration-300 group-hover:scale-110 group-hover:bg-white/10 group-hover:text-white group-hover:ring-white/20">
                    <Icon className="h-6 w-6" />
                  </div>

                  <div className="relative text-center">
                    <div className="text-sm font-extrabold text-[#050B1F] transition-colors duration-300 group-hover:text-white">
                      {label}
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-[#0F2A6B] transition-colors duration-300 group-hover:text-blue-200">
                      {count}
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#050B1F] via-[#0A1A44] to-[#1E3A8A] px-6 py-20">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "26px 26px",
          }}
        />
        <div className="relative mx-auto max-w-[1000px]">
          <Reveal className="mb-10 text-center text-white">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-blue-100 ring-1 ring-inset ring-white/20">
              ✨ Our slightly ambitious vision board
            </span>
            <p className="mx-auto mt-3 max-w-lg text-sm text-white/65 sm:text-base">
              We haven&apos;t launched yet, so these are the numbers we&apos;re cheering for once you join.
            </p>
          </Reveal>

          <div className="grid grid-cols-2 gap-8 text-center text-white lg:grid-cols-4">
            {STATS.map(({ to, suffix, prefix, decimals, label, note }, i) => (
              <Reveal key={label} delay={i * 100}>
                <div className="text-4xl font-black tabular-nums sm:text-5xl">
                  <CountUp to={to} prefix={prefix} suffix={suffix} decimals={decimals} />
                </div>
                <div className="mt-1.5 text-sm font-bold text-white/90">{label}</div>
                <div className="mt-0.5 text-xs italic text-blue-200/70">({note})</div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="notify" className="bg-slate-50 px-6 py-24 text-center">
        <Reveal>
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] text-white shadow-lg shadow-blue-900/30">
            <BellRing className="h-6 w-6" />
          </div>
          <h2 className="text-4xl font-black tracking-[-0.03em] text-[#050B1F] sm:text-5xl">
            Get early access
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[17px] text-slate-500">
            Be the first to know when we launch in your city. No spam, just good deals.
          </p>

          <div className="mx-auto mt-8 flex max-w-[460px] flex-col gap-3 sm:flex-row">
            <input
              type="email"
              placeholder="Enter your email"
              className="w-full flex-1 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3.5 text-sm text-[#050B1F] outline-none transition duration-300 focus:border-[#0F2A6B] focus:shadow-[0_0_0_4px_rgba(15,42,107,0.12)]"
            />
            <button className="whitespace-nowrap rounded-2xl bg-gradient-to-r from-[#0F2A6B] to-[#050B1F] px-7 py-3.5 text-[15px] font-extrabold text-white shadow-lg shadow-blue-900/30 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-900/40 active:translate-y-0 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/40">
              Notify Me
            </button>
          </div>
        </Reveal>
      </section>

      <footer className="bg-black px-6 py-16 text-white/50">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12">
            <div>
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] ring-1 ring-white/15">
                  <div className="flex items-center">
                                  <Image
                                    src="/logo.png"
                                    alt="SnapShop"
                                    width={160}
                                    height={55}
                                    priority
                                    className="h-10 w-auto object-contain"
                                  />
                                </div>
                </span>
                <span className="text-[22px] font-black tracking-[-0.04em] text-white">
                  Snap<span className="text-blue-400">Shop</span>
                </span>
              </div>
              <p className="m-0 max-w-xs text-[13px] leading-7">
                Soon-to-be India&apos;s favourite marketplace for buying and selling everything.
              </p>
              <div className="mt-4 flex gap-2.5">
                {["𝕏", "in", "f", "▶"].map((ic, i) => (
                  <div
                    key={i}
                    className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[10px] bg-white/10 text-xs font-extrabold text-white/60 transition duration-300 hover:-translate-y-0.5 hover:bg-[#1E3A8A] hover:text-white"
                  >
                    {ic}
                  </div>
                ))}
              </div>
            </div>

            {FOOTER_COLUMNS.map(({ title, links }) => (
              <div key={title}>
                <div className="mb-3.5 text-[13px] font-extrabold text-white">{title}</div>
                {links.map((l) => (
                  <a
                    key={l}
                    href="#"
                    className="mb-2 block text-[13px] text-white/45 no-underline transition duration-300 hover:translate-x-1 hover:text-blue-300"
                  >
                    {l}
                  </a>
                ))}
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs sm:flex-row">
            <span>© {new Date().getFullYear()} SnapShop Technologies Pvt. Ltd. All rights reserved.</span>
            <span>
              Made with <span className="text-blue-400">♥</span> in India 🇮🇳
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}