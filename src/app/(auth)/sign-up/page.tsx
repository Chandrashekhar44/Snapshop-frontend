'use client'
import { useRouter, useSearchParams } from "next/navigation";
import z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";
import { Suspense, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  ShoppingBag,
  Store,
} from "lucide-react";
import axios from "@/lib/axios";
import { signupSchema } from "../../../schemas/signupSchema";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Image from "next/image";

type FormValues = z.infer<typeof signupSchema>;

const ROLES = [
  {
    value: "BUYER",
    label: "Buyer",
    hint: "Find products from stores near you",
    icon: ShoppingBag,
  },
  {
    value: "SELLER",
    label: "Seller",
    hint: "List products and manage orders",
    icon: Store,
  },
];

function SignUpFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const safeRedirect =
    redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
      ? redirectParam
      : null;
  const signInHref = safeRedirect
    ? `/sign-in?redirect=${encodeURIComponent(safeRedirect)}`
    : "/sign-in";
  const roleParam = searchParams.get("role")?.toUpperCase();
  const initialRole = roleParam === "BUYER" || roleParam === "SELLER" ? roleParam : "";
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: "",
      email: "",
      phone: "",
      address: "",
      password: "",
      category: "",
      role: initialRole,
    },
  });

  const [location, setLocation] = useState({
    latitude: null as number | null,
    longitude: null as number | null,
  });

  const hasLocation = location.latitude !== null && location.longitude !== null;

  // Clear server-side errors as soon as the person edits the form
  useEffect(() => {
    const subscription = form.watch((_, { name }) => {
      setErrorMessage("");
      if (name && form.formState.errors[name]?.type === "server") {
        form.clearErrors(name);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const geoLocation = () => {
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError("Your browser doesn't support location access.");
      return;
    }

    setLoadingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLoadingLocation(false);
      },
      (error) => {
        setLoadingLocation(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError(
            "Location access is blocked. Allow it in your browser settings, then try again."
          );
        } else if (error.code === error.TIMEOUT) {
          setLocationError("Finding your location took too long. Try again.");
        } else {
          setLocationError(
            "We couldn't find your location. Check your GPS or connection and try again."
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 0,
      }
    );
  };

  const handleRegisterError = (error: any) => {
    const status: number | undefined = error.response?.status;
    const serverMessage: string = error.response?.data?.message ?? "";
    const lower = serverMessage.toLowerCase();

    if (!error.response) {
      setErrorMessage(
        "Can't reach SnapShop. Check your internet connection and try again."
      );
      return;
    }

    if (status === 429) {
      setErrorMessage("Too many attempts. Wait a few minutes, then try again.");
      return;
    }

    // Duplicate / invalid values -> show under the matching field
    if (lower.includes("email")) {
      form.setError("email", {
        type: "server",
        message: serverMessage.includes("exist") || lower.includes("already")
          ? "An account with this email already exists."
          : serverMessage,
      });
      form.setFocus("email");
      return;
    }

    if (lower.includes("username")) {
      form.setError("username", {
        type: "server",
        message: lower.includes("already") || lower.includes("exist") || lower.includes("taken")
          ? "This username is taken. Try another one."
          : serverMessage,
      });
      form.setFocus("username");
      return;
    }

    if (status && status >= 500) {
      setErrorMessage(
        "SnapShop is having trouble right now. Please try again in a moment."
      );
      return;
    }

    setErrorMessage(serverMessage || "Something went wrong. Please try again.");
  };

  const onSubmit = async (data: FormValues) => {
    setErrorMessage("");

    if (!hasLocation) {
      setLocationError("Enable your location so we can show stores near you.");
      return;
    }

    try {
      setIsSubmitting(true);

      await axios.post("/api/auth/register", {
        ...data,
        latitude: location.latitude,
        longitude: location.longitude,
      });

      toast({
        title: "Account created",
        description: "Sign in to start using SnapShop.",
      });
      router.push(signInHref);
    } catch (error: any) {
      console.error(error);
      handleRegisterError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "h-11 rounded-lg border-slate-300 bg-white px-3.5 text-[15px] placeholder:text-slate-400 focus-visible:border-[#0F2A6B] focus-visible:ring-4 focus-visible:ring-[#0F2A6B]/15";
  const errorInputClass =
    "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/15";
  const messageClass = "text-[13px] font-medium text-red-600";
  const labelClass = "text-sm font-medium text-slate-700";

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden bg-gradient-to-br from-[#050B1F] via-[#0A1A44] to-[#1E3A8A] text-blue-50 lg:block">
        <div className="sticky top-0 flex h-screen flex-col justify-between p-12">
          <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#0A1A44]">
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
            SnapShop
          </div>

          <div className="max-w-md">
            <h2 className="text-4xl font-bold leading-tight tracking-tight text-white">
              Shop local. Sell local.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-blue-100/90">
              Buyers search once and nearby sellers respond. Sellers get orders
              straight to their dashboard.
            </p>

            <ul className="mt-10 space-y-4 text-sm text-blue-50">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white/15">
                  <MapPin className="h-3.5 w-3.5" />
                </span>
                <span>
                  We use your location to show stores within a few kilometres.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span>Free to join. Pick buyer or seller and start in minutes.</span>
              </li>
            </ul>
          </div>

          <p className="text-sm text-blue-100/70">
            Already part of your neighbourhood on SnapShop?{" "}
            <Link href={signInHref} className="font-semibold text-white underline-offset-2 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </aside>

      <main className="flex items-start justify-center px-5 py-10 sm:px-10 lg:items-center">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 text-lg font-bold text-slate-900 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2A6B] text-white">
              <Store className="h-4 w-4" />
            </span>
            SnapShop
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Tell us a bit about you to get started.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <p className="leading-snug">{errorMessage}</p>
            </div>
          )}

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="mt-6 space-y-5"
              noValidate
            >
              {/* Role picker */}
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>I want to</FormLabel>
                    <div className="grid grid-cols-2 gap-3" role="radiogroup">
                      {ROLES.map(({ value, label, hint, icon: Icon }) => {
                        const selected = field.value === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => field.onChange(value)}
                            className={`rounded-xl border p-3.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0F2A6B]/20 ${
                              selected
                                ? "border-[#0F2A6B] bg-blue-50 ring-1 ring-[#0F2A6B]"
                                : "border-slate-300 bg-white hover:border-slate-400"
                            }`}
                          >
                            <span
                              className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${
                                selected
                                  ? "bg-[#0F2A6B] text-white"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="block text-sm font-semibold text-slate-900">
                              {label}
                            </span>
                            <span className="mt-0.5 block text-xs leading-snug text-slate-500">
                              {hint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <FormMessage className={messageClass} />
                  </FormItem>
                )}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  name="username"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>Username</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          autoComplete="username"
                          placeholder="e.g. rahul_k"
                          aria-invalid={!!fieldState.error}
                          className={`${inputClass} ${fieldState.error ? errorInputClass : ""}`}
                        />
                      </FormControl>
                      <FormMessage className={messageClass} />
                    </FormItem>
                  )}
                />

                <FormField
                  name="email"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className={labelClass}>Email</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          aria-invalid={!!fieldState.error}
                          className={`${inputClass} ${fieldState.error ? errorInputClass : ""}`}
                        />
                      </FormControl>
                      <FormMessage className={messageClass} />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                name="phone"
                control={form.control}
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>
                      Mobile number{" "}
                      <span className="font-normal text-slate-400">(optional)</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="tel"
                        autoComplete="tel"
                        placeholder="+91 98765 43210"
                        aria-invalid={!!fieldState.error}
                        className={`${inputClass} ${fieldState.error ? errorInputClass : ""}`}
                      />
                    </FormControl>
                    <FormMessage className={messageClass} />
                  </FormItem>
                )}
              />

              <FormField
                name="address"
                control={form.control}
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Address</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="text"
                        autoComplete="street-address"
                        placeholder="House no., street, area, city"
                        aria-invalid={!!fieldState.error}
                        className={`${inputClass} ${fieldState.error ? errorInputClass : ""}`}
                      />
                    </FormControl>
                    <FormMessage className={messageClass} />
                  </FormItem>
                )}
              />

              <FormField
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Password</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Create a password"
                          aria-invalid={!!fieldState.error}
                          className={`${inputClass} pr-11 ${fieldState.error ? errorInputClass : ""}`}
                        />
                      </FormControl>
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <FormMessage className={messageClass} />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className={labelClass}>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger
                          className={`h-11 rounded-lg border-slate-300 px-3.5 text-[15px] focus:ring-4 focus:ring-teal-600/15 ${
                            fieldState.error ? errorInputClass : ""
                          }`}
                        >
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                     <SelectContent>
                        <SelectItem value="ALL">ALL Categories</SelectItem>

                        <SelectItem value="electronics">Electronics</SelectItem>
                        <SelectItem value="fashion">Fashion</SelectItem>
                        <SelectItem value="books">Books</SelectItem>
                        <SelectItem value="sports">Sports & Fitness</SelectItem>
                        <SelectItem value="grocery">Grocery & Supermarket</SelectItem>
                        <SelectItem value="food">Food & Beverages</SelectItem>
                        <SelectItem value="beauty">Beauty & Personal Care</SelectItem>
                        <SelectItem value="health">Health & Wellness</SelectItem>
                        <SelectItem value="home">Home & Furniture</SelectItem>
                        <SelectItem value="kitchen">Kitchen & Appliances</SelectItem>
                        <SelectItem value="toys">Toys & Games</SelectItem>
                        <SelectItem value="automotive">Automotive</SelectItem>
                        <SelectItem value="mobile">Mobile & Accessories</SelectItem>
                        <SelectItem value="computers">Computers & Laptops</SelectItem>
                        <SelectItem value="jewelry">Jewelry & Accessories</SelectItem>
                        <SelectItem value="footwear">Footwear</SelectItem>
                        <SelectItem value="stationery">Stationery & Office Supplies</SelectItem>
                        <SelectItem value="pet">Pet Supplies</SelectItem>
                        <SelectItem value="hardware">Hardware & Tools</SelectItem>
                        <SelectItem value="gifts">Gifts & Handicrafts</SelectItem>
                        <SelectItem value="musical">Musical Instruments</SelectItem>
                        <SelectItem value="agriculture">Agriculture & Farming</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className={messageClass} />
                  </FormItem>
                )}
              />

              <div>
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                    hasLocation
                      ? "border-green-200 bg-green-50"
                      : locationError
                        ? "border-red-300 bg-red-50"
                        : "border-slate-300 bg-slate-50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${
                        hasLocation
                          ? "bg-green-600 text-white"
                          : "bg-white text-teal-700 ring-1 ring-slate-200"
                      }`}
                    >
                      {hasLocation ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <MapPin className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {hasLocation ? "Location enabled" : "Your location"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {hasLocation
                          ? "We'll show stores near you."
                          : "Needed to find stores near you."}
                      </p>
                    </div>
                  </div>

                  {!hasLocation && (
                    <Button
                      type="button"
                      onClick={geoLocation}
                      disabled={loadingLocation}
                      variant="outline"
                      className="h-9 flex-shrink-0 rounded-lg border-blue-200 bg-white px-3 text-sm font-semibold text-[#0F2A6B] hover:bg-blue-50"
                    >
                      {loadingLocation ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Finding...
                        </>
                      ) : (
                        "Enable"
                      )}
                    </Button>
                  )}
                </div>

                {locationError && (
                  <p
                    role="alert"
                    className="mt-2 flex items-start gap-1.5 text-[13px] font-medium text-red-600"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                    {locationError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-lg bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] text-sm font-semibold text-white shadow-lg shadow-blue-950/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  "Create account"
                )}
              </Button>
            </form>
          </Form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              href={signInHref}
              className="font-semibold text-[#0F2A6B] hover:text-[#1E3A8A] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function SignUpForm() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SignUpFormContent />
    </Suspense>
  );
}