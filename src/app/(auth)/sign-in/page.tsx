'use client'
import { useRouter, useSearchParams } from "next/navigation";
import z from "zod";
import { useForm } from "react-hook-form";
import { signInSchema } from "../../../schemas/signInSchema";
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
import { Suspense, useEffect, useState } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  ShieldCheck,
  Store,
} from "lucide-react";
import axios from "@/lib/axios";
import { reconnectSocket } from "@/lib/socket";
import { useAuthStore } from "@/store/authStore";

type FormValues = z.infer<typeof signInSchema>;

function getSafeRedirect(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

function SignInFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const safeRedirect = getSafeRedirect(redirectParam);
  const signUpHref = redirectParam
    ? `/sign-up?redirect=${encodeURIComponent(safeRedirect)}`
    : "/sign-up";
  const { setUser } = useAuthStore();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  // Clear server errors as soon as the person starts correcting them
  useEffect(() => {
    const subscription = form.watch(() => {
      setErrorMessage("");
      if (form.formState.errors.identifier?.type === "server") {
        form.clearErrors("identifier");
      }
      if (form.formState.errors.password?.type === "server") {
        form.clearErrors("password");
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  // Turn a failed login into a message the person can act on
  const handleLoginError = (error: any) => {
    const status: number | undefined = error.response?.status;
    const serverMessage: string = error.response?.data?.message ?? "";
    const lower = serverMessage.toLowerCase();

    // No response at all: network down or server unreachable
    if (!error.response) {
      setErrorMessage(
        "Can't reach SnapShop. Check your internet connection and try again."
      );
      return;
    }

    if (status === 429) {
      setErrorMessage(
        "Too many sign-in attempts. Wait a few minutes, then try again."
      );
      return;
    }

    if (lower.includes("verif")) {
      setErrorMessage(
        "Your email isn't verified yet. Open the verification email we sent you, then sign in."
      );
      return;
    }

    // Wrong password -> show it under the password field
    if (lower.includes("password")) {
      form.setError("password", {
        type: "server",
        message: "Incorrect password. Check it and try again.",
      });
      form.setFocus("password");
      return;
    }

    // Unknown account -> show it under the identifier field
    if (
      status === 404 ||
      lower.includes("not found") ||
      lower.includes("no user") ||
      lower.includes("exist") ||
      lower.includes("username") ||
      lower.includes("email")
    ) {
      form.setError("identifier", {
        type: "server",
        message: "No account found with this email or username.",
      });
      form.setFocus("identifier");
      return;
    }

    if (status === 400 || status === 401) {
      setErrorMessage("Email/username or password is incorrect.");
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
    try {
      setIsSubmitting(true);
      setErrorMessage("");

      const response = await axios.post(
        "/api/auth/login",
        {
          identifier: data.identifier,
          password: data.password,
        },
        {
          withCredentials: true,
        }
      );

      localStorage.setItem("userId", String(response.data.data.id));

      // New handshake, so the socket uses the account that just signed in
      reconnectSocket();
      setUser(response.data.data);

      router.replace(safeRedirect);
    } catch (error: any) {
      handleLoginError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "h-11 rounded-lg border-slate-300 bg-white px-3.5 text-[15px] placeholder:text-slate-400 focus-visible:border-[#0F2A6B] focus-visible:ring-4 focus-visible:ring-[#0F2A6B]/15";

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel (hidden on small screens) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#050B1F] via-[#0A1A44] to-[#1E3A8A] p-12 text-blue-50 lg:flex">
        <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#0A1A44]">
            <Store className="h-5 w-5" />
          </span>
          SnapShop
        </div>

        <div className="max-w-md">
          <h2 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Your neighbourhood stores, one tap away.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-blue-100/90">
            Search what you need, and nearby sellers confirm it for you.
          </p>

          <div className="mt-10 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-xl">
                📦
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  Order accepted by Sharma Stores
                </p>
                <p className="flex items-center gap-1 text-xs text-blue-100/80">
                  <MapPin className="h-3 w-3" /> 1.2 km from you
                </p>
              </div>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-xs font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-300/30">
                Accepted
              </span>
            </div>
          </div>
        </div>

        <p className="flex items-center gap-2 text-sm text-blue-100/80">
          <ShieldCheck className="h-4 w-4" />
          Your account is protected with a secure sign-in.
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 text-lg font-bold text-slate-900 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2A6B] text-white">
              <Store className="h-4 w-4" />
            </span>
            SnapShop
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Sign in to keep shopping or manage your store.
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
              <FormField
                name="identifier"
                control={form.control}
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-slate-700">
                      Email or username
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        autoComplete="username"
                        placeholder="you@example.com"
                        aria-invalid={!!fieldState.error}
                        className={`${inputClass} ${
                          fieldState.error
                            ? "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/15"
                            : ""
                        }`}
                      />
                    </FormControl>
                    <FormMessage className="flex items-center gap-1.5 text-[13px] font-medium text-red-600" />
                  </FormItem>
                )}
              />

              <FormField
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-sm font-medium text-slate-700">
                        Password
                      </FormLabel>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-semibold text-[#0F2A6B] hover:text-[#1E3A8A] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <FormControl>
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          aria-invalid={!!fieldState.error}
                          className={`${inputClass} pr-11 ${
                            fieldState.error
                              ? "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/15"
                              : ""
                          }`}
                        />
                      </FormControl>
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2A6B]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <FormMessage className="flex items-center gap-1.5 text-[13px] font-medium text-red-600" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-lg bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] text-sm font-semibold text-white shadow-lg shadow-blue-950/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </Button>
            </form>
          </Form>

          <p className="mt-8 text-center text-sm text-slate-500">
            New to SnapShop?{" "}
            <Link
              href={signUpHref}
              className="font-semibold text-[#0F2A6B] hover:text-[#1E3A8A] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function SignInForm() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SignInFormContent />
    </Suspense>
  );
}