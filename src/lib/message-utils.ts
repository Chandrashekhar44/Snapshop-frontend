import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const AVATAR_PALETTES = [
  "bg-blue-100 text-blue-700 ring-blue-200/70",
  "bg-emerald-100 text-emerald-700 ring-emerald-200/70",
  "bg-violet-100 text-violet-700 ring-violet-200/70",
  "bg-amber-100 text-amber-700 ring-amber-200/70",
  "bg-rose-100 text-rose-700 ring-rose-200/70",
  "bg-cyan-100 text-cyan-700 ring-cyan-200/70",
  "bg-indigo-100 text-indigo-700 ring-indigo-200/70",
  "bg-teal-100 text-teal-700 ring-teal-200/70",
] as const;

export function getAvatarTone(seed: string | number): string {
  const str = String(seed ?? "");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function getInitials(name: string): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
