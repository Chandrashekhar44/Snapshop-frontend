"use client";

import React, { useEffect, useState } from "react";
import { Check, CheckCircle2, Loader2, MapPin, XCircle } from "lucide-react";
import { Input, Btn } from "../primitives";
import axios from "../../../lib/axios";

export type ProfileUser = {
  id: number;
  username: string;
  email: string;
  role: "BUYER" | "SELLER";
  phone?: string | null;
  profileImage?: string | null;
  address?: string | null;
  category?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type PersonalFieldKey = "username" | "email" | "phone" | "address" | "category";

type AvailabilityState = {
  status: "idle" | "checking" | "available" | "unavailable" | "current";
  message: string;
};

const IDLE_AVAILABILITY: AvailabilityState = { status: "idle", message: "" };

interface PanelProps {
  user: ProfileUser | null;
  focusField?: PersonalFieldKey;
  onUpdated: (user: ProfileUser, message: string) => void;
  onClose: () => void;
}

const CATEGORIES = ["electronics", "fashion", "books", "sports"];

const FIELD_META: Record<PersonalFieldKey, { success: string; helper: string }> = {
  username: {
    success: "Username updated.",
    helper: "Your unique name shown on your profile, shop, and orders.",
  },
  email: {
    success: "Email address updated.",
    helper: "Must be unique — you'll use this email the next time you sign in.",
  },
  phone: {
    success: "Mobile number updated.",
    helper: "Optional — helps buyers and sellers reach you about orders.",
  },
  address: {
    success: "GPS location updated.",
    helper: "Update your GPS location so we can match you with nearby buyers and shops.",
  },
  category: {
    success: "Preferred category updated.",
    helper: "Used to personalize product matches and shop results.",
  },
};

function AvailabilityHint({ state }: { state: AvailabilityState }) {
  if (state.status === "idle") return null;

  if (state.status === "checking") {
    return (
      <p className="-mt-2 mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Loader2 size={13} className="animate-spin" />
        {state.message}
      </p>
    );
  }

  if (state.status === "available") {
    return (
      <p className="-mt-2 mb-4 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
        <CheckCircle2 size={13} />
        {state.message}
      </p>
    );
  }

  if (state.status === "unavailable") {
    return (
      <p className="-mt-2 mb-4 flex items-center gap-1.5 text-xs font-semibold text-red-600">
        <XCircle size={13} />
        {state.message}
      </p>
    );
  }

  return (
    <p className="-mt-2 mb-4 text-xs font-medium text-slate-400">
      {state.message}
    </p>
  );
}

function StatusIcon({ state }: { state: AvailabilityState }) {
  if (state.status === "checking") {
    return <Loader2 size={16} className="animate-spin text-slate-400" />;
  }
  if (state.status === "available") {
    return <CheckCircle2 size={16} className="text-emerald-500" />;
  }
  if (state.status === "unavailable") {
    return <XCircle size={16} className="text-red-500" />;
  }
  return null;
}

export default function EditPersonalInfo({
  user,
  focusField,
  onUpdated,
  onClose,
}: PanelProps) {
  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [category, setCategory] = useState(user?.category ?? "");
  const [coords, setCoords] = useState<{ latitude: number | null; longitude: number | null }>({
    latitude: user?.latitude ?? null,
    longitude: user?.longitude ?? null,
  });
  const [gpsUpdated, setGpsUpdated] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [usernameCheck, setUsernameCheck] = useState<AvailabilityState>(IDLE_AVAILABILITY);
  const [emailCheck, setEmailCheck] = useState<AvailabilityState>(IDLE_AVAILABILITY);

  const showField = (field: PersonalFieldKey) => !focusField || focusField === field;

  useEffect(() => {
    setUsername(user?.username ?? "");
    setEmail(user?.email ?? "");
    setPhone(user?.phone ?? "");
    setCategory(user?.category ?? "");
    setCoords({
      latitude: user?.latitude ?? null,
      longitude: user?.longitude ?? null,
    });
    setGpsUpdated(false);
    setError("");
    setUsernameCheck(IDLE_AVAILABILITY);
    setEmailCheck(IDLE_AVAILABILITY);
  }, [user, focusField]);

  // Debounced live username availability check
  useEffect(() => {
    if (!showField("username")) return;
    const trimmed = username.trim();

    if (!trimmed) {
      setUsernameCheck({ status: "unavailable", message: "Username cannot be empty" });
      return;
    }

    if (user?.username && trimmed === user.username) {
      setUsernameCheck({ status: "current", message: "This is your current username" });
      return;
    }

    if (trimmed.length < 3) {
      setUsernameCheck({
        status: "unavailable",
        message: "Username must be at least 3 characters",
      });
      return;
    }

    let cancelled = false;
    setUsernameCheck({ status: "checking", message: "Checking availability…" });

    const timer = setTimeout(async () => {
      try {
        const res = await axios.get("/api/auth/check-availability", {
          params: { username: trimmed },
          withCredentials: true,
          skipAuthRedirect: true,
        });
        if (cancelled) return;
        const info = res.data?.data?.username;
        if (!info) return;
        setUsernameCheck({
          status: info.isCurrent
            ? "current"
            : info.available
              ? "available"
              : "unavailable",
          message: info.message,
        });
      } catch {
        if (!cancelled) {
          setUsernameCheck({
            status: "idle",
            message: "",
          });
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, user?.username, focusField]);

  // Debounced live email availability check
  useEffect(() => {
    if (!showField("email")) return;
    const trimmed = email.trim().toLowerCase();

    if (!trimmed) {
      setEmailCheck({ status: "unavailable", message: "Email cannot be empty" });
      return;
    }

    if (user?.email && trimmed === user.email.toLowerCase()) {
      setEmailCheck({ status: "current", message: "This is your current email" });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailCheck({ status: "unavailable", message: "Enter a valid email address" });
      return;
    }

    let cancelled = false;
    setEmailCheck({ status: "checking", message: "Checking availability…" });

    const timer = setTimeout(async () => {
      try {
        const res = await axios.get("/api/auth/check-availability", {
          params: { email: trimmed },
          withCredentials: true,
          skipAuthRedirect: true,
        });
        if (cancelled) return;
        const info = res.data?.data?.email;
        if (!info) return;
        setEmailCheck({
          status: info.isCurrent
            ? "current"
            : info.available
              ? "available"
              : "unavailable",
          message: info.message,
        });
      } catch {
        if (!cancelled) {
          setEmailCheck({
            status: "idle",
            message: "",
          });
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [email, user?.email, focusField]);

  const updateGps = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Your browser doesn't support location access.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setGpsUpdated(true);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setError("Location access is blocked. Allow it in your browser settings.");
        } else {
          setError("Could not detect your location. Please try again.");
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };

  const usernameBlocked =
    showField("username") &&
    (usernameCheck.status === "checking" || usernameCheck.status === "unavailable");

  const emailBlocked =
    showField("email") &&
    (emailCheck.status === "checking" || emailCheck.status === "unavailable");

  const gpsBlocked =
    showField("address") && focusField === "address" && (!gpsUpdated || locating);

  const handleSave = async () => {
    setError("");

    if (usernameBlocked || emailBlocked) return;

    const payload: Record<string, unknown> = {};

    if (showField("username")) {
      const trimmed = username.trim();
      if (!trimmed) {
        setError("Username cannot be empty.");
        return;
      }
      payload.username = trimmed;
    }

    if (showField("email")) {
      const trimmed = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        setError("Enter a valid email address.");
        return;
      }
      payload.email = trimmed;
    }

    if (showField("phone")) {
      const trimmed = phone.trim();
      if (trimmed && trimmed.replace(/\D/g, "").length < 7) {
        setError("Enter a valid mobile number (at least 7 digits) or leave it blank to clear.");
        return;
      }
      payload.phone = trimmed;
    }

    if (showField("address")) {
      if (!gpsUpdated || coords.latitude === null || coords.longitude === null) {
        setError('Click "Update" to fetch your latest GPS location first.');
        return;
      }
      payload.latitude = coords.latitude;
      payload.longitude = coords.longitude;
    }

    if (showField("category")) {
      const trimmed = category.trim();
      if (!trimmed) {
        setError("Please select a category.");
        return;
      }
      payload.category = trimmed;
    }

    try {
      setSaving(true);
      const res = await axios.patch("/api/auth/update-info", payload, {
        withCredentials: true,
      });
      const updated: ProfileUser = res.data?.data;
      const message = focusField ? FIELD_META[focusField].success : "Personal info updated.";
      onUpdated(updated, message);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  const hasCoords = coords.latitude !== null && coords.longitude !== null;
  const categoryInList = CATEGORIES.includes(category.toLowerCase());

  const inputState = (s: AvailabilityState): "default" | "success" | "error" => {
    if (s.status === "available") return "success";
    if (s.status === "unavailable") return "error";
    return "default";
  };

  return (
    <>
      {focusField && (
        <p className="mb-5 text-sm leading-relaxed text-slate-500">
          {FIELD_META[focusField].helper}
        </p>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {showField("username") && (
        <>
          <Input
            label="Username"
            value={username}
            state={inputState(usernameCheck)}
            rightSlot={<StatusIcon state={usernameCheck} />}
            onChange={(e) => {
              setError("");
              setUsername(e.target.value);
            }}
            placeholder="Your unique username"
            autoComplete="username"
          />
          <AvailabilityHint state={usernameCheck} />
        </>
      )}

      {showField("email") && (
        <>
          <Input
            label="Email address"
            type="email"
            value={email}
            state={inputState(emailCheck)}
            rightSlot={<StatusIcon state={emailCheck} />}
            onChange={(e) => {
              setError("");
              setEmail(e.target.value);
            }}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <AvailabilityHint state={emailCheck} />
        </>
      )}

      {showField("phone") && (
        <Input
          label="Mobile number"
          type="tel"
          value={phone}
          onChange={(e) => {
            setError("");
            setPhone(e.target.value);
          }}
          placeholder="+91 98765 43210"
          autoComplete="tel"
        />
      )}

      {showField("address") && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                gpsUpdated
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-sky-100 text-sky-600"
              }`}
            >
              {gpsUpdated ? <Check size={18} /> : <MapPin size={18} />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">
                {gpsUpdated
                  ? "New location ready"
                  : hasCoords
                    ? "GPS location saved"
                    : "No GPS location saved"}
              </p>
              <p className="truncate text-xs text-slate-500">
                Used to match nearby shops &amp; buyers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={updateGps}
            disabled={locating}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-600 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-60"
          >
            {locating ? <Loader2 size={13} className="animate-spin" /> : null}
            {locating ? "Finding..." : "Update"}
          </button>
        </div>
      )}

      {showField("category") && (
        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">
            Preferred category
          </label>
          <select
            value={category.toLowerCase()}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
          >
            <option value="">Select category</option>
            {!categoryInList && category && (
              <option value={category.toLowerCase()}>{category}</option>
            )}
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mt-7 flex gap-3 border-t border-slate-100 pt-5">
        <Btn
          onClick={handleSave}
          disabled={saving || usernameBlocked || emailBlocked || gpsBlocked}
          className="flex-1 gap-2"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : null}
          {saving ? "Saving..." : "Save changes"}
        </Btn>
        <Btn variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Btn>
      </div>
    </>
  );
}
