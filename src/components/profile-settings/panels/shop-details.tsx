"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Input, TextArea, Btn } from "../primitives";
import axios from "../../../lib/axios";

export type SellerShop = {
  id: number;
  userId: number;
  shopName: string;
  shopAddress: string;
  shopCategory: string;
  bio: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  openingHours: string | null;
  bannerImage: string | null;
  productCount: number;
  activeOrderCount: number;
};

interface PanelProps {
  shop: SellerShop | null;
  onUpdated: (shop: SellerShop, message: string) => void;
  onClose: () => void;
}

const SHOP_CATEGORIES = [
  "electronics",
  "fashion",
  "books",
  "sports",
  "home & garden",
  "beauty",
  "toys",
  "automotive",
  "grocery",
];

export default function EditShopDetails({ shop, onUpdated, onClose }: PanelProps) {
  const [shopName, setShopName] = useState(shop?.shopName ?? "");
  const [shopCategory, setShopCategory] = useState(shop?.shopCategory ?? "");
  const [shopAddress, setShopAddress] = useState(shop?.shopAddress ?? "");
  const [bio, setBio] = useState(shop?.bio ?? "");
  const [openingHours, setOpeningHours] = useState(shop?.openingHours ?? "");
  const [phone, setPhone] = useState(shop?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(shop?.whatsapp ?? "");
  const [instagram, setInstagram] = useState(shop?.instagram ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setShopName(shop?.shopName ?? "");
    setShopCategory(shop?.shopCategory ?? "");
    setShopAddress(shop?.shopAddress ?? "");
    setBio(shop?.bio ?? "");
    setOpeningHours(shop?.openingHours ?? "");
    setPhone(shop?.phone ?? "");
    setWhatsapp(shop?.whatsapp ?? "");
    setInstagram(shop?.instagram ?? "");
    setError("");
  }, [shop]);

  const handleSave = async () => {
    setError("");

    if (!shopName.trim()) {
      setError("Shop name is required.");
      return;
    }
    if (!shopCategory.trim()) {
      setError("Shop category is required.");
      return;
    }
    if (!shopAddress.trim()) {
      setError("Shop address is required.");
      return;
    }

    try {
      setSaving(true);
      const res = await axios.patch(
        "/api/products/shop/me",
        {
          shopName: shopName.trim(),
          shopCategory: shopCategory.trim(),
          shopAddress: shopAddress.trim(),
          bio: bio.trim(),
          openingHours: openingHours.trim(),
          phone: phone.trim(),
          whatsapp: whatsapp.trim(),
          instagram: instagram.trim(),
        },
        { withCredentials: true }
      );

      const updated: SellerShop = res.data?.data;
      const msg: string = res.data?.message ?? "Shop details updated.";
      onUpdated(updated, msg);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to save shop details.");
    } finally {
      setSaving(false);
    }
  };

  const categoryInList = SHOP_CATEGORIES.includes(shopCategory.toLowerCase());

  return (
    <>
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <Input
        label="Shop name"
        value={shopName}
        onChange={(e) => setShopName(e.target.value)}
        placeholder="e.g. Sharma Electronics"
      />

      <div className="mb-4">
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
          Category
        </label>
        <select
          value={shopCategory.toLowerCase()}
          onChange={(e) => setShopCategory(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
        >
          <option value="">Select category</option>
          {!categoryInList && shopCategory && (
            <option value={shopCategory.toLowerCase()}>{shopCategory}</option>
          )}
          {SHOP_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <Input
        label="Shop address"
        value={shopAddress}
        onChange={(e) => setShopAddress(e.target.value)}
        placeholder="Street, area, city"
      />

      <TextArea
        label="Bio"
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        placeholder="Tell nearby buyers what you sell"
      />

      <Input
        label="Opening hours"
        value={openingHours}
        onChange={(e) => setOpeningHours(e.target.value)}
        placeholder="e.g. 9:00 AM – 9:00 PM"
      />

      <div className="mb-2 mt-5 border-t border-slate-100 pt-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          Contact &amp; social
        </p>

        <Input
          label="Phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98765 43210"
        />

        <Input
          label="WhatsApp"
          type="tel"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          placeholder="+91 98765 43210"
        />

        <Input
          label="Instagram"
          value={instagram}
          onChange={(e) => setInstagram(e.target.value)}
          placeholder="@yourshop"
        />
      </div>

      <div className="mt-7 flex gap-3 border-t border-slate-100 pt-5">
        <Btn onClick={handleSave} disabled={saving} className="flex-1 gap-2">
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
