// Supabase "Send SMS" Auth Hook — fires every time Auth would otherwise send
// an OTP by SMS (sign-in, sign-up, or a phone number change). Instead of
// Supabase's own SMS sending, Auth calls this function with the user and the
// OTP, and it's on us to actually deliver the text.
//
// Delivery goes through Fast2SMS's Quick SMS route, which needs no DLT
// registration — fine for getting phone sign-in working today, not for
// relying on it at real volume (TRAI's DLT rules exist for a reason, and
// Quick SMS is routed internationally, so it's pricier and some DND numbers
// may not get it). Once DLT is registered, switch the two lines marked
// below from route "q" to route "dlt" and add the approved sender_id /
// template — nothing else here or in the app needs to change.
//
// Deploy:
//   supabase functions deploy send-sms-hook --no-verify-jwt
// or paste this file's contents into Dashboard → Edge Functions → Deploy a
// new function → Via Editor, if the CLI isn't set up for this project.
//
// Secrets this function needs (Dashboard → Edge Functions → Secrets, or
// `supabase secrets set NAME=value`):
//   SEND_SMS_HOOK_SECRET  — Dashboard gives you this the moment you create
//                           the hook (Authentication → Hooks → Send SMS →
//                           Create a new hook → HTTP → paste this function's
//                           URL). Looks like "v1,whsec_abc123...".
//   FAST2SMS_API_KEY      — from the Fast2SMS dashboard's Dev API / API Key
//                           section. Never put this in code or in Vercel —
//                           it only needs to exist here, as a Supabase
//                           function secret.
//
// Then: Authentication → Providers → Phone → enable it (the hook replaces
// Supabase's own SMS sending, but the Phone provider itself still has to be
// switched on for phone sign-in to work at all).

import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const FAST2SMS_URL = "https://www.fast2sms.com/dev/bulkV2";

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Fast2SMS's Indian numbers are 10 digits with no country code. Supabase
// gives us the phone as digits only, no "+" (e.g. "919876543210") — drop a
// leading "91" if it's there. If it's some other country code, pass it
// through as-is; Quick SMS won't deliver it, and Fast2SMS's own error comes
// back to the caller as a normal send failure.
function toFast2SmsNumber(phone: string): string {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
}

Deno.serve(async (req) => {
  const hookSecret = Deno.env.get("SEND_SMS_HOOK_SECRET");
  const apiKey = Deno.env.get("FAST2SMS_API_KEY");

  if (!hookSecret) {
    console.error("SEND_SMS_HOOK_SECRET is not set");
    return jsonResponse({ error: { http_code: 500, message: "Hook is not configured" } }, 500);
  }
  if (!apiKey) {
    console.error("FAST2SMS_API_KEY is not set");
    return jsonResponse({ error: { http_code: 500, message: "SMS provider is not configured" } }, 500);
  }

  const payload = await req.text();
  const headers = Object.fromEntries(req.headers);

  // The dashboard shows the secret as "v1,whsec_<base64>"; the library wants
  // just the base64 part.
  const wh = new Webhook(hookSecret.replace(/^v1,whsec_/, ""));

  let user: { phone?: string };
  let sms: { otp: string };
  try {
    ({ user, sms } = wh.verify(payload, headers) as { user: { phone?: string }; sms: { otp: string } });
  } catch (err) {
    console.error("Send SMS hook: signature verification failed", err);
    return jsonResponse({ error: { http_code: 401, message: "Invalid signature" } }, 401);
  }

  if (!user?.phone) {
    return jsonResponse({ error: { http_code: 400, message: "No phone number on this user" } }, 400);
  }

  const numbers = toFast2SmsNumber(user.phone);
  const message = `Your Nexper sign-in code is ${sms.otp}. Valid for a few minutes — don't share it with anyone.`;

  try {
    const res = await fetch(FAST2SMS_URL, {
      method: "POST",
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: "q", // Quick SMS (no DLT). Switch to "q" -> "dlt" + sender_id/template once DLT is approved.
        message,
        language: "english",
        flash: 0,
        numbers,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data || data.return === false) {
      const detail = data?.message ? JSON.stringify(data.message) : `HTTP ${res.status}`;
      console.error("Send SMS hook: Fast2SMS send failed", detail);
      return jsonResponse({ error: { http_code: 500, message: `Fast2SMS couldn't send the SMS: ${detail}` } }, 500);
    }

    return jsonResponse({}, 200);
  } catch (err) {
    console.error("Send SMS hook: request to Fast2SMS failed", err);
    return jsonResponse({ error: { http_code: 500, message: "Couldn't reach Fast2SMS" } }, 500);
  }
});
