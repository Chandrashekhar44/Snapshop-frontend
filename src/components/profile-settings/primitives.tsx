import React, { ComponentPropsWithoutRef } from "react";

export interface IconProps {
  d: string;
  size?: number;
}

export const Icon: React.FC<IconProps> = ({ d, size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

export const ChevronRight: React.FC = () => <Icon d="M9 18l6-6-6-6" size={16} />;
export const X: React.FC = () => <Icon d="M18 6 6 18M6 6l12 12" size={18} />;
export const Trash: React.FC = () => (
  <Icon
    d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
    size={18}
  />
);
export const Plus: React.FC = () => <Icon d="M12 5v14M5 12h14" size={18} />;
export const Upload: React.FC = () => (
  <Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" size={18} />
);
export const Eye: React.FC = () => (
  <Icon d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zm11-3a3 3 0 1 1 0 6 3 3 0 0 1 0-6z" size={18} />
);
export const EyeOff: React.FC = () => (
  <Icon
    d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"
    size={18}
  />
);

interface InputProps extends ComponentPropsWithoutRef<"input"> {
  label?: string;
  state?: "default" | "success" | "error";
  rightSlot?: React.ReactNode;
}

interface TextAreaProps extends ComponentPropsWithoutRef<"textarea"> {
  label?: string;
}

interface BtnProps extends ComponentPropsWithoutRef<"button"> {
  variant?: "primary" | "ghost" | "danger";
}

export const Input: React.FC<InputProps> = ({
  label,
  state = "default",
  rightSlot,
  className = "",
  ...props
}) => {
  const borderClass =
    state === "error"
      ? "border-red-300 bg-red-50/40 focus-within:border-red-500 focus-within:ring-4 focus-within:ring-red-500/10"
      : state === "success"
        ? "border-emerald-300 bg-emerald-50/30 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10"
        : "border-slate-200 bg-slate-50 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10";

  return (
    <div className="mb-4">
      {label && (
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
          {label}
        </label>
      )}
      <div
        className={`flex items-center overflow-hidden rounded-xl border transition-all ${borderClass}`}
      >
        <input
          className={`w-full bg-transparent px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 ${className}`}
          {...props}
        />
        {rightSlot && <div className="flex shrink-0 items-center pr-3">{rightSlot}</div>}
      </div>
    </div>
  );
};

export const TextArea: React.FC<TextAreaProps> = ({ label, className = "", ...props }) => (
  <div className="mb-4">
    {label && (
      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label}
      </label>
    )}
    <textarea
      rows={3}
      className={`w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 ${className}`}
      {...props}
    />
  </div>
);

export const Btn: React.FC<BtnProps> = ({
  children,
  variant = "primary",
  onClick,
  className = "",
  type = "button",
  ...props
}) => {
  const base =
    "inline-flex cursor-pointer items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-50";
  const styles = {
    primary:
      "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-indigo-500/25 hover:brightness-105 focus-visible:ring-indigo-500/30",
    ghost:
      "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-slate-300/40",
    danger:
      "bg-red-600 text-white shadow-md shadow-red-500/20 hover:bg-red-700 focus-visible:ring-red-500/30",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      className={`${base} ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
