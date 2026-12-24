// Phone number + OTP sign-in. Supabase Auth has its own phone provider
// (Twilio, MSG91, Vonage, …) that has to be switched on and paid for
// separately — until that's done, this whole path shows a "Soon" badge
// and does nothing, the same way Google sign-in is gated in
// app/login/page.js. Turn it on with NEXT_PUBLIC_OTP_LOGIN=true in Vercel
// and redeploy, once:
//  1. Authentication → Providers → Phone is on in Supabase, with a real
//     SMS provider's credentials (Twilio / MSG91 / Vonage / …), and
//  2. that provider has a registered DLT sender ID / template — TRAI
//     requires this for transactional SMS sent to Indian numbers.
export const OTP_LOGIN = process.env.NEXT_PUBLIC_OTP_LOGIN === "true";

// Accepts a 10-digit Indian mobile number (spaces/dashes allowed) and
// defaults it to +91, or an already-international "+<countrycode><number>".
// Returns null when it doesn't look like a real phone number.
export function normalizePhone(raw) {
  const s = String(raw || "").trim().replace(/[\s-]/g, "");
  if (/^\+\d{8,15}$/.test(s)) return s;
  const digits = s.replace(/\D/g, "");
  if (/^\d{10}$/.test(digits)) return `+91${digits}`;
  return null;
}

export async function sendOtp(supabase, phone, { createUser }) {
  const { error } = await supabase.auth.signInWithOtp({ phone, options: { shouldCreateUser: createUser } });
  if (error) throw error;
}

export async function verifyOtp(supabase, phone, token) {
  const { error } = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
  if (error) throw error;
}

// Supabase's own wording for these is written for a developer, not a
// shopkeeper — swap the common ones for something a person will understand.
// Best-effort: until a real SMS provider is wired up this code never
// actually runs, so if the exact wording drifts the raw message still
// shows (same fallback other screens in this app use for a server error).
export function otpErrorText(err, t) {
  const msg = err?.message || "";
  if (/sms provider|unsupported phone provider|phone provider is not|not configured/i.test(msg)) {
    return t("Phone sign-in isn't switched on yet. Please use email for now.");
  }
  if (/signups not allowed|signup is disabled|signups are disabled/i.test(msg)) {
    return t("This phone number isn't registered. Ask your shop owner to add you as staff, or create an account with email.");
  }
  if (/unable to validate|token has expired|invalid otp|invalid token|expired/i.test(msg)) {
    return t("That code is wrong or has expired. Request a new one.");
  }
  if (/rate limit/i.test(msg)) {
    return t("Too many attempts — wait a bit and try again.");
  }
  if (/already registered|already exists|already been registered|already in use/i.test(msg)) {
    return t("That phone number is already in use on another account.");
  }
  return msg || t("Something went wrong. Try again.");
}
