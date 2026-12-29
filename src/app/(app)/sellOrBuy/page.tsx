"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, RotateCcw, X } from "lucide-react";
import axios from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";

type Photo = {
  id: number;
  file: File;
  preview: string;
  url?: string; // set once uploaded
  failed?: boolean;
};

type FormErrors = {
  productName?: string;
  price?: string;
  images?: string;
};

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0F2A6B] focus:bg-white focus:ring-4 focus:ring-[#0F2A6B]/15";
const labelClass = "mb-1.5 block text-xs font-semibold text-slate-600";

export default function SellForm() {
  const [ready, setReady] = useState(false);
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const photosRef = useRef<Photo[]>([]);
  photosRef.current = photos;

  const uploading = photos.some((p) => !p.url && !p.failed);

  // Only sellers can use this page
  useEffect(() => {
    let cancelled = false;

    axios
      .get("/api/auth/me", { withCredentials: true, skipAuthRedirect: true })
      .then((res) => {
        if (cancelled) return;
        const userData = res.data?.data;
        if (!userData?.role) {
          router.replace("/sign-in?redirect=%2FsellOrBuy");
        } else if (userData.role !== "SELLER") {
          router.replace("/dashboard");
        } else {
          setUser(userData);
          setReady(true);
        }
      })
      .catch((err) => {
        console.log(err);
        if (!cancelled) router.replace("/sign-in?redirect=%2FsellOrBuy");
      });

    return () => {
      cancelled = true;
    };
  }, [router, setUser]);

  // Free preview memory when leaving the page
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  const updatePhoto = (id: number, changes: Partial<Photo>) =>
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, ...changes } : p)));

  // Each photo uploads on its own, so one failure doesn't affect the others
  const uploadPhoto = async (photo: Photo) => {
    updatePhoto(photo.id, { failed: false });
    try {
      const formData = new FormData();
      formData.append("images", photo.file);
      const res = await axios.post("/api/products/uploadImage", formData, {
        withCredentials: true,
      });
      const url = res.data?.imageUrls?.[0];
      if (!url) throw new Error("No image URL returned");
      updatePhoto(photo.id, { url });
    } catch (err) {
      console.log(err);
      updatePhoto(photo.id, { failed: true });
    }
  };

  // Selecting files adds them and starts uploading right away
  const handleSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const added: Photo[] = Array.from(e.target.files ?? []).map((file) => ({
      id: ++nextId.current,
      file,
      preview: URL.createObjectURL(file),
    }));
    e.target.value = ""; // allows picking the same file again
    if (added.length === 0) return;

    setPhotos((prev) => [...prev, ...added]);
    setErrors((prev) => ({ ...prev, images: undefined }));
    added.forEach(uploadPhoto);
  };

  const removePhoto = (photo: Photo) => {
    URL.revokeObjectURL(photo.preview);
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    setErrors((prev) => ({ ...prev, images: undefined }));
  };

  const validate = () => {
    const next: FormErrors = {};
    if (!productName.trim()) next.productName = "Product name is required";
    if (!price.trim()) next.price = "Price is required";
    else if (!(Number(price) > 0)) next.price = "Enter a valid price greater than 0";
    if (photos.length === 0) next.images = "Please add at least one photo";
    else if (photos.some((p) => p.failed)) next.images = "Retry or remove the failed photos";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    if (uploading || !validate()) return;

    if (!user) {
      setError("User information not found. Please sign in again.");
      return;
    }

    try {
      setCreating(true);
      await axios.post(
        "/api/products/sell/adding-product",
        {
          productName: productName.trim(),
          price: Number(price),
          category: user.category,
          description: description.trim(),
          images: photos.map((p) => p.url),
        },
        { withCredentials: true }
      );

      photos.forEach((p) => URL.revokeObjectURL(p.preview));
      setPhotos([]);
      setProductName("");
      setPrice("");
      setDescription("");
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
    } catch (err) {
      console.log(err);
      setError("Failed to create listing. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  if (!ready) {
    return (
      <section className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-slate-50">
        <Loader2 className="h-12 w-12 animate-spin text-[#0F2A6B]" />
        <p className="text-sm font-medium text-slate-500">Loading...</p>
      </section>
    );
  }

  return (
    <section className="bg-slate-50 px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 md:grid-cols-5">
        <div className="flex flex-col justify-between bg-[#0B1B3F] p-8 text-white sm:p-10 md:col-span-2">
          <div>
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-3xl">
              💰
            </div>
            <h2 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">Sell in Snap</h2>
            <p className="mt-4 max-w-xs text-base leading-relaxed text-white/75">
              Turn your clutter into cash. Zero fees to list.
            </p>
          </div>

          <ul className="mt-10 space-y-3 text-sm text-white/90">
            {["List in under a minute", "Add photos to sell faster", "Buyers reach you by email"].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1E3A8A] text-[11px] font-bold ring-1 ring-white/25">
                  ✓
                </span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 sm:p-10 md:col-span-3">
          <h3 className="text-2xl font-extrabold text-slate-900">List your product</h3>

          <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-5">
            <div>
              <label htmlFor="productName" className={labelClass}>Product name</label>
              <input
                id="productName"
                value={productName}
                onChange={(e) => {
                  setProductName(e.target.value);
                  setErrors((prev) => ({ ...prev, productName: undefined }));
                }}
                placeholder="What are you selling?"
                className={`${fieldClass} h-12 ${errors.productName ? "!border-red-500" : ""}`}
              />
              {errors.productName && <p className="mt-1.5 text-xs text-red-500">{errors.productName}</p>}
            </div>

            <div>
              <label htmlFor="price" className={labelClass}>Your price (₹)</label>
              <input
                id="price"
                type="number"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setErrors((prev) => ({ ...prev, price: undefined }));
                }}
                placeholder="Set your price"
                className={`${fieldClass} h-12 ${errors.price ? "!border-red-500" : ""}`}
              />
              {errors.price && <p className="mt-1.5 text-xs text-red-500">{errors.price}</p>}
            </div>

            <div>
              <label htmlFor="description" className={labelClass}>
                Description <span className="font-normal text-slate-400">(recommended)</span>
              </label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mention condition, brand, size, warranty, or key highlights…"
                className={`${fieldClass} resize-none py-3`}
              />
            </div>

            <div>
              <p className={labelClass}>Photos</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleSelect}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={creating}
                className={`flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed bg-slate-50 px-4 py-6 text-sm transition hover:border-[#0F2A6B] hover:bg-blue-50/60 disabled:opacity-60 ${
                  errors.images ? "border-red-500" : "border-slate-300"
                }`}
              >
                <Camera className="h-6 w-6 text-[#0F2A6B]" />
                <span className="font-semibold text-slate-800">
                  {photos.length ? "Add more photos" : "Add photos"}
                </span>
                <span className="text-xs text-slate-500">They upload as soon as you select them</span>
              </button>

              {errors.images && <p className="mt-1.5 text-xs text-red-500">{errors.images}</p>}

              {photos.length > 0 && (
                <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {photos.map((photo, i) => (
                    <li
                      key={photo.id}
                      className={`relative aspect-square overflow-hidden rounded-xl border ${
                        photo.failed ? "border-red-500" : "border-slate-200"
                      }`}
                    >
                      <img src={photo.preview} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />

                      {!photo.url && !photo.failed && (
                        <div role="status" className="absolute inset-0 flex items-center justify-center bg-black/40">
                          <Loader2 className="h-6 w-6 animate-spin text-white" />
                          <span className="sr-only">Uploading</span>
                        </div>
                      )}

                      {photo.failed && (
                        <button
                          type="button"
                          onClick={() => uploadPhoto(photo)}
                          className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-red-900/70 text-xs font-semibold text-white"
                        >
                          <RotateCcw className="h-5 w-5" />
                          Retry
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => removePhoto(photo)}
                        disabled={creating}
                        aria-label={`Remove photo ${i + 1}`}
                        className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {error && <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={creating || uploading}
              className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] text-base font-bold text-white shadow-lg shadow-blue-950/25 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0F2A6B]/30 disabled:opacity-60"
            >
              {(creating || uploading) && <Loader2 className="h-5 w-5 animate-spin" />}
              {uploading
                ? "Uploading photos…"
                : creating
                  ? "Creating listing…"
                  : submitted
                    ? "Listing created!"
                    : "List my item"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}