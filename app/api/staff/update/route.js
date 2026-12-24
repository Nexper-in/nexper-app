import { NextResponse } from "next/server";
import { readJson, serverError, isWeakPin } from "@/lib/apiSafe";
import { createAdminClient, getRequestUser } from "@/lib/supabaseAdmin";
import { MODULES } from "@/lib/modules";
import { isRateLimited, requestIp } from "@/lib/rateLimit";
import { normalizePhone } from "@/lib/phoneAuth";

// Updates a staff member's name/permissions, and optionally resets their
// PIN. Only the shop's owner can call this. Rate-limited because a newPin
// reset here is effectively an auth-credential change — without a limit
// a stolen owner session could be used to brute-force a low-entropy PIN.
export async function POST(request) {
  const caller = await getRequestUser(request);
  if (!caller) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  if (await isRateLimited(`staff-update:${caller.id}`, { windowMs: 60_000, max: 10 })) {
    return NextResponse.json({ error: "Too many attempts — wait a minute and try again" }, { status: 429 });
  }

  const { memberId, name, permissions, newPin, newPhone } = await readJson(request);
  if (!memberId) return NextResponse.json({ error: "memberId is required" }, { status: 400 });
  if (newPin && (String(newPin).length < 6 || String(newPin).length > 72)) {
    return NextResponse.json({ error: "PIN must be at least 6 digits" }, { status: 400 });
  }
  if (newPin && isWeakPin(newPin)) {
    return NextResponse.json({ error: "That PIN is too easy to guess. Avoid 123456 or 111111." }, { status: 400 });
  }
  let cleanPhone = null;
  if (newPhone) {
    cleanPhone = normalizePhone(newPhone);
    if (!cleanPhone) return NextResponse.json({ error: "That phone number doesn't look right" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: target, error: targetError } = await admin
    .from("shop_members")
    .select("id, shop_id, user_id, role, via_org")
    .eq("id", memberId)
    .maybeSingle();
  if (targetError) return serverError(targetError, "api");
  if (!target) return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
  if (target.role === "owner") return NextResponse.json({ error: "Can't edit the shop owner here" }, { status: 400 });
  // Company team members (migration 035) are managed from the Company screen, and their login is not a staff login.
  if (target.via_org) return NextResponse.json({ error: "This person belongs to the company team. Manage them on the Company screen." }, { status: 400 });

  const { data: callerMembership } = await admin
    .from("shop_members")
    .select("role")
    .eq("shop_id", target.shop_id)
    .eq("user_id", caller.id)
    .maybeSingle();
  if (!callerMembership || callerMembership.role !== "owner") {
    return NextResponse.json({ error: "Only the shop owner can edit staff" }, { status: 403 });
  }

  const updates = {};
  if (name?.trim()) updates.name = name.trim();
  if (permissions) updates.permissions = Object.fromEntries(MODULES.map((m) => [m.key, !!permissions[m.key]]));

  if (Object.keys(updates).length > 0) {
    const { error: updateError } = await admin.from("shop_members").update(updates).eq("id", memberId);
    if (updateError) return serverError(updateError, "api");
  }

  if (newPin) {
    const { error: pinError } = await admin.auth.admin.updateUserById(target.user_id, { password: String(newPin) });
    if (pinError) return serverError(pinError, "api");
  }

  if (cleanPhone) {
    const { error: phoneError } = await admin.auth.admin.updateUserById(target.user_id, { phone: cleanPhone, phone_confirm: true });
    if (phoneError) return NextResponse.json({ error: "Couldn't save that phone number — it may already be in use." }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
