"use client";

import { useState } from "react";
import { Loader2, Phone } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Field from "@/components/ui/Field";
import { useShop } from "@/components/ShopContext";
import { useT } from "@/lib/i18n";
import { OTP_LOGIN, normalizePhone, otpErrorText } from "@/lib/phoneAuth";

// Add or replace the phone number this account signs in with via OTP
// (the login screen's "Phone number (OTP)" button). Uses Supabase's own
// phone-change flow: updateUser({phone}) sends a code to the NEW number,
// and verifyOtp (type "phone_change") confirms it belongs to this person
// before it's attached to their account.
export default function PhoneModal({ onClose }) {
  const t = useT();
  const { supabase, user, showToast } = useShop();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const normalized = normalizePhone(phone);
  const current = user?.phone ? `+${user.phone}` : null;

  async function send() {
    if (!normalized) {
      setError(t("Enter a valid 10-digit phone number."));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: err } = await supabase.auth.updateUser({ phone: normalized });
      if (err) throw err;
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
      const { error: err } = await supabase.auth.verifyOtp({ phone: normalized, token: code.trim(), type: "phone_change" });
      if (err) throw err;
      showToast(t("Phone number saved"));
      onClose();
    } catch (err) {
      setError(otpErrorText(err, t));
      setBusy(false);
    }
  }

  return (
    <Modal title={t("Phone number")} onClose={onClose}>
      <div className="space-y-4 text-sm">
        {!OTP_LOGIN ? (
          <p className="text-[var(--text-secondary)]">{t("Phone sign-in is coming soon.")}</p>
        ) : (
          <>
            <div>
              <h3 className="font-bold flex items-center gap-1.5">
                <Phone size={15} /> {t("Sign in with OTP")}
              </h3>
              <p className="text-xs mt-1 text-[var(--text-secondary)]">
                {t("Add a phone number to sign in with a one-time code from the login screen, without typing a password.")}
              </p>
              {current && (
                <p className="text-xs mt-2 font-semibold">{t("Current: {phone}", { phone: current })}</p>
              )}
            </div>

            {!sent ? (
              <>
                <Field label={t("Phone number")}>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className="ks-input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98765 43210"
                  />
                </Field>
                <button type="button" onClick={send} disabled={busy || !normalized} className="ks-btn-primary w-full flex items-center justify-center gap-2">
                  {busy && <Loader2 size={16} className="animate-spin" />}
                  {t("Send code")}
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-[var(--text-secondary)]">{t("Code sent to {phone}", { phone: normalized })}</p>
                <Field label={t("Enter the 6-digit code")}>
                  <input
                    type="text"
                    autoFocus
                    inputMode="numeric"
                    className="ks-input ks-mono text-center tracking-widest"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                  />
                </Field>
                <button type="button" onClick={verify} disabled={busy || code.length < 6} className="ks-btn-primary w-full flex items-center justify-center gap-2">
                  {busy && <Loader2 size={16} className="animate-spin" />}
                  {t("Verify")}
                </button>
              </>
            )}
          </>
        )}
        {error && <p className="text-sm text-[var(--danger)] bg-[var(--danger-soft)] border border-[var(--danger-line)] rounded-lg px-3 py-2">{error}</p>}
      </div>
    </Modal>
  );
}
