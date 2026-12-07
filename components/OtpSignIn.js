"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { normalizePhone, sendOtp, verifyOtp, otpErrorText } from "@/lib/phoneAuth";
import { useT } from "@/lib/i18n";

// Inline phone + OTP form, used on the login page for both owner and
// staff sign-in (see app/login/page.js). createUser=true lets a new
// phone number open an owner account on the spot, the same as signing
// up; createUser=false (staff) only signs in a phone the owner already
// added for that worker — a stranger's number can't create one here.
export default function OtpSignIn({ supabase, createUser, onCancel, onSignedIn }) {
  const t = useT();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const normalized = normalizePhone(phone);

  async function send() {
    if (!normalized) {
      setError(t("Enter a valid 10-digit phone number."));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await sendOtp(supabase, normalized, { createUser });
      setSent(true);
    } catch (err) {
      setError(otpErrorText(err, t));
    }
    setBusy(false);
  }

  async function verify() {
    setBusy(true);
    setError("");
    try {
      await verifyOtp(supabase, normalized, code.trim());
      onSignedIn();
    } catch (err) {
      setError(otpErrorText(err, t));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {!sent ? (
        <>
          <div>
            <label className="text-xs font-medium text-muted mb-1 block">{t("Phone number")}</label>
            <input
              type="tel"
              autoFocus
              inputMode="tel"
              autoComplete="tel"
              className="ks-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
            />
          </div>
          {error && <p className="text-sm ks-note-err rounded-lg px-3 py-2">{error}</p>}
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onCancel} className="ks-btn-outline flex-1">
              {t("Back")}
            </button>
            <button type="button" onClick={send} disabled={busy || !normalized} className="ks-btn-primary flex-1 flex items-center justify-center gap-2">
              {busy && <Loader2 size={16} className="animate-spin" />}
              {t("Send OTP")}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xs text-muted">{t("Code sent to {phone}", { phone: normalized })}</p>
          <div>
            <label className="text-xs font-medium text-muted mb-1 block">{t("Enter the 6-digit code")}</label>
            <input
              type="text"
              autoFocus
              inputMode="numeric"
              className="ks-input ks-mono text-center tracking-widest"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
            />
          </div>
          {error && <p className="text-sm ks-note-err rounded-lg px-3 py-2">{error}</p>}
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setCode("");
                setError("");
              }}
              className="ks-btn-outline flex-1"
            >
              {t("Change number")}
            </button>
            <button type="button" onClick={verify} disabled={busy || code.length < 6} className="ks-btn-primary flex-1 flex items-center justify-center gap-2">
              {busy && <Loader2 size={16} className="animate-spin" />}
              {t("Verify & sign in")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
