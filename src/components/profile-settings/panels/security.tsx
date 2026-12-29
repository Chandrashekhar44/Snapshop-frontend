"use client";

import React, { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Eye, EyeOff, Btn } from "../primitives";
import axios from "../../../lib/axios";

interface PanelProps {
  onSuccess: (message: string) => void;
  onClose: () => void;
}

type PwKeys = "cur" | "n" | "c";

interface PasswordState {
  cur: string;
  n: string;
  c: string;
}

interface PwInputProps {
  label: string;
  value: string;
  show: boolean;
  onChange: (value: string) => void;
  onToggle: () => void;
  error?: boolean;
  errorMessage?: string;
}

const PwInput: React.FC<PwInputProps> = ({
  label,
  value,
  show,
  onChange,
  onToggle,
  error = false,
  errorMessage,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleToggle = () => {
    const input = inputRef.current;
    if (!input) return;

    const start = input.selectionStart;
    const end = input.selectionEnd;

    onToggle();

    requestAnimationFrame(() => {
      input.focus();
      if (start !== null && end !== null) {
        input.setSelectionRange(start, end);
      }
    });
  };

  return (
    <div className="mb-4">
      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label}
      </label>

      <div
        className={`flex items-center overflow-hidden rounded-xl border transition-all ${
          error
            ? "border-red-300 bg-red-50/40 focus-within:border-red-500 focus-within:ring-4 focus-within:ring-red-500/10"
            : "border-slate-200 bg-slate-50 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10"
        }`}
      >
        <input
          ref={inputRef}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 bg-transparent px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
        />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleToggle}
          aria-label={show ? "Hide password" : "Show password"}
          className="px-3 text-slate-400 transition-colors hover:text-slate-700"
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>

      {error && errorMessage && (
        <p className="mt-1.5 text-xs font-semibold text-red-600">{errorMessage}</p>
      )}
    </div>
  );
};

export const EditPassword: React.FC<PanelProps> = ({ onSuccess, onClose }) => {
  const [passwords, setPasswords] = useState<PasswordState>({
    cur: "",
    n: "",
    c: "",
  });

  const [show, setShow] = useState<Record<PwKeys, boolean>>({
    cur: false,
    n: false,
    c: false,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (key: PwKeys, value: string) => {
    setError("");
    setPasswords((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const toggleShow = (key: PwKeys) => {
    setShow((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const passwordsMatch = passwords.c === "" || passwords.n === passwords.c;

  const editHandler = async () => {
    setError("");

    if (!passwords.cur || !passwords.n || !passwords.c) {
      setError("Please fill all fields.");
      return;
    }

    if (passwords.n.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (passwords.n !== passwords.c) {
      setError("New passwords do not match.");
      return;
    }

    if (passwords.cur === passwords.n) {
      setError("New password must be different from your current password.");
      return;
    }

    try {
      setSaving(true);
      await axios.patch(
        "/api/auth/change-password",
        {
          currentPassword: passwords.cur,
          newPassword: passwords.n,
        },
        { withCredentials: true }
      );

      setPasswords({ cur: "", n: "", c: "" });
      onSuccess("Password updated successfully.");
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to update password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <p className="mb-5 text-sm leading-relaxed text-slate-500">
        Choose a strong password with at least 8 characters.
      </p>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <PwInput
        label="Current password"
        value={passwords.cur}
        show={show.cur}
        onChange={(value) => handleChange("cur", value)}
        onToggle={() => toggleShow("cur")}
      />

      <PwInput
        label="New password"
        value={passwords.n}
        show={show.n}
        onChange={(value) => handleChange("n", value)}
        onToggle={() => toggleShow("n")}
      />

      <PwInput
        label="Confirm new password"
        value={passwords.c}
        show={show.c}
        onChange={(value) => handleChange("c", value)}
        onToggle={() => toggleShow("c")}
        error={!passwordsMatch}
        errorMessage="Passwords do not match."
      />

      <div className="mt-7 flex gap-3 border-t border-slate-100 pt-5">
        <Btn onClick={editHandler} disabled={saving} className="flex-1 gap-2">
          {saving ? <Loader2 size={14} className="animate-spin" /> : null}
          {saving ? "Updating..." : "Update password"}
        </Btn>

        <Btn variant="ghost" onClick={onClose} disabled={saving}>
          Cancel
        </Btn>
      </div>
    </>
  );
};
