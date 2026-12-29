"use client";

import React, { useState } from "react";
import { AlertTriangle, Loader2, ShieldAlert } from "lucide-react";
import { TextArea, Input, Btn } from "../primitives";
import axios from "../../../lib/axios";

interface PanelProps {
  username?: string;
  email?: string;
  onDeleted: () => void;
  onClose: () => void;
}

const TOTAL_STEPS = 3;

export default function DeleteAccount({
  username,
  email,
  onDeleted,
  onClose,
}: PanelProps) {
  const reasons = [
    "I no longer need this account",
    "I'm switching to a different platform",
    "Privacy concerns",
    "Too many bugs or technical issues",
    "Other",
  ];
  const [selected, setSelected] = useState<string>("");
  const [other, setOther] = useState<string>("");
  const [confirm, setConfirm] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [acknowledged, setAcknowledged] = useState<boolean>(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const canProceedStep2 = confirm === "DELETE" && password.length > 0 && acknowledged;

  const goToFinalConfirm = () => {
    setError("");
    if (confirm !== "DELETE") {
      setError('Type "DELETE" exactly to continue.');
      return;
    }
    if (!password) {
      setError("Enter your current password to verify it's you.");
      return;
    }
    if (!acknowledged) {
      setError("Please confirm that you understand this cannot be undone.");
      return;
    }
    setStep(3);
  };

  const handleDelete = async () => {
    setError("");
    try {
      setDeleting(true);
      await axios.delete("/api/auth/delete-account", {
        withCredentials: true,
        data: {
          password,
          reason: selected === "Other" ? other.trim() || "Other" : selected,
        },
      });
      onDeleted();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ?? "Could not delete your account. Please try again.";
      setError(msg);
      // If password was wrong, send user back to Step 2 to fix it
      if (typeof msg === "string" && msg.toLowerCase().includes("password")) {
        setStep(2);
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      {/* Step progress indicator */}
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold">
          <span className="text-red-600">
            Step {step} of {TOTAL_STEPS}
          </span>
          <span className="text-slate-400">
            {step === 1
              ? "Select reason"
              : step === 2
                ? "Verify identity"
                : "Final confirmation"}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`h-1.5 rounded-full transition-colors ${
                n <= step ? "bg-red-500" : "bg-slate-200"
              }`}
            />
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {step === 1 && (
        <>
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-semibold text-red-800">This cannot be undone</p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-700/80">
                Deleting your account permanently removes your profile, listings, orders, and
                messages.
              </p>
            </div>
          </div>

          <p className="mb-3 text-xs font-semibold text-slate-600">Why are you leaving?</p>
          <div className="space-y-2">
            {reasons.map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => {
                  setError("");
                  setSelected(r);
                }}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                  selected === r
                    ? "border-red-300 bg-red-50 text-red-900"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                    selected === r ? "border-red-600" : "border-slate-300"
                  }`}
                >
                  {selected === r && <span className="h-2 w-2 rounded-full bg-red-600" />}
                </span>
                <span className="text-sm font-medium">{r}</span>
              </button>
            ))}
          </div>

          {selected === "Other" && (
            <div className="mt-3">
              <TextArea
                placeholder="Tell us more…"
                value={other}
                onChange={(e) => setOther(e.target.value)}
              />
            </div>
          )}

          <div className="mt-7 flex gap-3 border-t border-slate-100 pt-5">
            <Btn
              variant="danger"
              onClick={() => {
                setError("");
                setStep(2);
              }}
              disabled={!selected}
              className="flex-1"
            >
              Continue
            </Btn>
            <Btn variant="ghost" onClick={onClose}>
              Cancel
            </Btn>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Verify it&apos;s really you</p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800/80">
                Type <strong>DELETE</strong> and enter your current password before proceeding to
                the final confirmation.
              </p>
            </div>
          </div>

          <Input
            label='Type "DELETE" to confirm'
            value={confirm}
            onChange={(e) => {
              setError("");
              setConfirm(e.target.value);
            }}
            placeholder="DELETE"
            state={
              confirm.length === 0
                ? "default"
                : confirm === "DELETE"
                  ? "success"
                  : "error"
            }
          />
          <Input
            label="Current password"
            type="password"
            value={password}
            onChange={(e) => {
              setError("");
              setPassword(e.target.value);
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
          />

          <label className="mb-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:bg-slate-100/70">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => {
                setError("");
                setAcknowledged(e.target.checked);
              }}
              className="mt-0.5 h-4 w-4 accent-red-600"
            />
            <span className="text-xs font-medium leading-relaxed text-slate-700">
              I understand that deleting my account is permanent and all my data will be lost.
            </span>
          </label>

          <div className="mt-7 flex gap-3 border-t border-slate-100 pt-5">
            <Btn
              variant="danger"
              onClick={goToFinalConfirm}
              disabled={!canProceedStep2}
              className="flex-1"
            >
              Review final step
            </Btn>
            <Btn
              variant="ghost"
              onClick={() => {
                setError("");
                setStep(1);
              }}
            >
              Back
            </Btn>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div className="mb-5 rounded-2xl border-2 border-red-200 bg-red-50 p-5 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-base font-bold text-red-900">
              Last chance — delete forever?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-red-700">
              Once you click below, this account cannot be recovered.
            </p>
          </div>

          <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Account to delete
            </p>
            <p className="mt-1 font-bold text-slate-900">{username || "Your account"}</p>
            {email && <p className="text-xs text-slate-500">{email}</p>}
            {selected && (
              <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-500">
                Reason:{" "}
                <span className="font-medium text-slate-700">
                  {selected === "Other" ? other.trim() || "Other" : selected}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-5">
            <Btn variant="ghost" onClick={onClose} disabled={deleting} className="w-full">
              Keep my account
            </Btn>
            <Btn
              variant="danger"
              onClick={handleDelete}
              disabled={deleting}
              className="w-full gap-2"
            >
              {deleting ? <Loader2 size={14} className="animate-spin" /> : null}
              {deleting ? "Deleting permanently..." : "Yes, permanently delete"}
            </Btn>
          </div>
        </>
      )}
    </>
  );
}
