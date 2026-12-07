# nexper-app: rules for anyone (human or AI) changing the app

Nexper is a billing, stock and udhaar app for small Indian shops
(Next.js 14 App Router + Supabase). The public website is the separate
`nexper-site` repo; this repo is the signed-in app at app.nexper.in.

## Look and feel: two themes, always both

- **Night** is the default (`:root` in `app/globals.css`), matching nexper.in:
  near-black page, soft purple and pink glow, purple-to-pink gradient on the
  main actions. **Light** (`[data-theme="light"]`) is for bright counters.
- The theme is chosen per device from the account menu (top right) and
  stored in `localStorage` (`lib/theme.js`). It is not a shop setting.
- **Never hard-code a colour in a component.** Use the variables in
  `app/globals.css`: `--text-primary`, `--text-secondary`, `--bg-surface`,
  `--bg-surface-alt`, `--border`, `--accent`, `--accent-soft-bg`,
  `--accent-soft-text`, `--danger` / `--danger-soft` / `--danger-solid`,
  `--warn…`, `--success…`, `--udhaar…`, `--strong` / `--on-strong` (selected
  pills), `--grad` (main buttons). In Tailwind write
  `text-[var(--text-secondary)]`, not `text-[#6B7280]` or `text-gray-500`.
- Main action buttons use `ks-btn-primary` (gradient). Coloured chips: set
  `--chip` and use `ks-chip`, or `categoryColor()` from `CategoryChip.js`.
- **Exceptions that stay fixed:** printed bills (`PrintBillContent.js`) and
  barcodes stay black on white; the WhatsApp green `#25D366`.
- Fonts: Manrope for headings and the wordmark, DM Sans for body text.
  The wordmark is `Ne<span class="ks-grad-text">x</span>per` with `ks-wordmark`.
- **iPhone rules:** every input, select and textarea is 16px or larger on
  phones (`app/globals.css`), because iPhone Safari zooms the page in on a
  smaller field and the app then looks too big and cut off. Pop-ups and full
  height boxes use `dvh`, not `vh`, so Safari's toolbars don't hide the bottom.
  There must be **one** viewport tag, from `export const viewport` in
  `app/layout.js`; never add a hand-written `<meta name="viewport">` (Next adds
  its own, and two made Safari ignore `maximum-scale`). Test at 402px wide
  (iPhone 17 Pro) as well as 390px.
- Check every new screen in **both** themes and at phone width (390px).
  Wide tables on the other pages become stacked cards on phones
  (`StackTables` + `.ks-stack`).

## Keep it lean

Shopkeepers use this at a busy counter. Every screen has one obvious main
action, and only what's needed for it is shown; everything else sits one
tap away (folded sections, a "⋯" menu, or the side menu).

- **Home (phone):** today's sales, **New bill**, three quick tiles (Stock, Udhaar,
  Day close) and one **Needs attention** list (max 5 rows, each with its
  fix button). Charts and other stats live under "More insights".
- **New bill (phone):** search (with scan and voice), quick item tiles, then the
  bill: items, total, **Cash / UPI / Udhaar**, **Save bill**. Customer,
  phone, discount, card and bank transfer fold under "+ Customer, discount".
  On phones a checkout bar shows while the Save button is off screen.
- **Stock (phone):** search and **Add item**; catalogue, supplier-bill scan, import
  and profit-per-item are in the "⋯" menu.
- Same words everywhere: Home, New bill, Stock, Udhaar, Bills, Day close.
  The phone top bar shows the screen name.
- Before adding a new button to a main screen, ask whether it can live in
  a fold or a menu instead.

## Layout

- **Phone and laptop have separate screens** (same app, same login) for
  Home, New bill, Stock and Udhaar. Phone is below 1024px (`useIsMobile()`
  in `lib/useIsMobile.js`), laptop from 1024px. Each of these folders has:
  `use<Screen>.js` (all data, state and actions, returns one `vm`),
  `<Screen>Mobile.js` and `<Screen>Desktop.js` (layout only), shared pieces
  in `<Screen>Parts.js`, and `page.js` choosing between them. **Change
  behaviour once, in the `use…` hook**; change layout in the screen that
  needs it. Don't add `hidden lg:block` pairs inside a screen.
- Phone screens stay lean (see below). Laptop screens use the room: Home
  shows the whole dashboard (numbers, week chart, lists); Stock shows totals
  and every tool as a button; New bill puts items and the bill side by side.
- A new text on either screen needs translations like any other (below).
- Other pages (Bills, Reports, Expenses…) are still one responsive layout.
  Split one the same way only when it needs a different laptop design.
- The account menu (`components/AccountMenu.js`) sits top right on every
  screen: name, email, Night/Light switch, Store settings, Sign out. Don't
  add another sign-out elsewhere.
- Phones: top bar (menu, shop name, account) and the bottom tab bar. Laptops:
  sidebar on the left, account menu in the top bar.

## Sign-in

- Owners register and sign in with **email and password** (with "Forgot
  password"). Staff use staff code + PIN.
- **Fingerprint / Face ID** (`lib/passkeys.js`, `app/api/passkeys/*`, migration 034):
  a signed-in person adds a device (account menu, "Fingerprint / Face ID") and can
  then sign in with it. The server verifies the WebAuthn proof and only then asks
  Supabase for a one-time token (`generateLink`), which the browser trades for a
  normal session. Owners and staff both can. A platform admin can switch it off
  (`passkey_login`). Never create a session from anything but a verified proof.
- **App lock** (`lib/appLock.js`, `components/AppLock.js`): optional, per device,
  works offline; covers the app until the fingerprint / face / screen lock check
  passes. It is a screen lock, not an account lock.
- **Google sign-in is built but switched off:** the button shows with a
  "Soon" label and does nothing when tapped. It turns on when
  `NEXT_PUBLIC_GOOGLE_SIGNIN=true` is set in Vercel (then redeploy); then "Continue with
  Google" shows first and email becomes a fallback link
  (`app/login/page.js` → Supabase Google provider →
  `app/auth/callback/page.js`). Before switching it on: enable the Google
  provider in Supabase (Authentication → Providers → Google) with the Google
  Cloud OAuth client ID and secret, and add
  `https://<project>.supabase.co/auth/v1/callback` as a redirect URI in
  Google Cloud.
- **Phone number + OTP is built but switched off** (`lib/phoneAuth.js`,
  `components/OtpSignIn.js`, `components/PhoneModal.js`): a "Phone number
  (OTP)" button on the login screen, for owners and staff alike, shows a
  "Soon" label and does nothing until `NEXT_PUBLIC_OTP_LOGIN=true` is set
  in Vercel (then redeploy). It uses Supabase's own phone auth
  (`signInWithOtp` / `verifyOtp`), so no extra API route or table of ours
  is involved — a verified phone just becomes part of that `auth.users`
  row, the same way an email is. Owners can sign up straight from the
  phone button (it creates an account on a new number); staff can only
  sign in with a number the owner already added for them (`AddStaffModal`
  / `EditStaffModal`, `shouldCreateUser: false`) — a stranger's number
  can't create a staff account by itself. A signed-in owner adds their own
  phone from the account menu ("Phone number" → `PhoneModal`, which uses
  `updateUser({phone})` + `verifyOtp(type: "phone_change")`). Actual SMS
  delivery is a Supabase **Send SMS Hook** (`supabase/functions/send-sms-hook`),
  not one of Supabase's built-in SMS providers: the hook calls Fast2SMS's
  Quick SMS route (no DLT registration needed, so it works today), reading
  `FAST2SMS_API_KEY` and `SEND_SMS_HOOK_SECRET` as Supabase function
  secrets — never put either in code, Vercel, or `.env`. Before switching
  `NEXT_PUBLIC_OTP_LOGIN` on: deploy that function, create the Send SMS
  hook in Supabase (Authentication → Hooks) pointing at it, enable
  **Authentication → Providers → Phone**, and set the two secrets. Quick
  SMS is routed internationally and some DND numbers may not get it, so
  move the hook's `route: "q"` to `route: "dlt"` (plus an approved
  sender ID / template) once Fast2SMS's DLT registration goes through —
  TRAI requires DLT for transactional SMS to Indian numbers at real volume.

## Companies and chains

- An owner has a company (`organisations`); a chain is a company with `max_shops > 1`
  (set in `/admin`). Company team (owner, manager, area manager, analyst) lives in
  `org_members` and is copied into `shop_members` rows with `via_org` set. Never treat a
  `via_org` row as staff: staff screens and APIs skip it. Plan: `docs/CHAINS.md`.
- Shop data stays per shop (`shop_id`); a combined view must go through the company
  roles and read a summary table, never scan every bill of every shop.
- Code that needs migration 035 must fail politely when it is missing (`orgInfo` is
  `null` then, `undefined` while loading).

## Languages (English, Hindi, Telugu, Kannada, Tamil, Malayalam)

The app speaks the same six languages as nexper.in (see
`nexper-site/CLAUDE.md`). The language is chosen from the account menu (top
right) or the sign-in page, remembered on the device, and defaults to the
phone's language.

- **Every visible text goes through `t()`** (`useT()` from `lib/i18n.js`).
  The English text is the key: `t("Save bill")`, with values
  `t("Only {n} left", { n })`. Text inside constant arrays is marked with
  `T("…")` and translated when rendered: `t(item.label)`.
- **New or changed text must be added to all five files** in `i18n/`
  (`hi`, `te`, `kn`, `ta`, `ml`) in the same change. A missing translation
  shows English, but the check below fails, so it can't ship by accident.
- Run `npm run check:i18n` (or `node tools/check-i18n.mjs`). It fails on a
  missing, empty or unused translation, and when `{placeholders}` don't
  match English. `--list` prints every text, as a starting point for a file.
  GitHub runs it on every push (`.github/workflows/i18n-check.yml`).
- Same style as the website: warm counter talk, not bookish. Keep Nexper,
  WhatsApp, UPI, GST, PIN, MRP, CSV, Pro and Google in Latin letters.
  Udhaar: उधार / అప్పు / ಸಾಲ / கடன் / കടം.
- **All screens are translated** except the voice-billing pop-up, the platform
  admin pages and printed bills (these stay English on purpose). When you add or
  touch a screen, every visible text goes through `t()` (whole sentences with
  `{placeholders}`, never fragments joined around a value). Technical labels
  that must stay as they are (CSV column names, `T()` keys' English) are not
  translated.
- **The language follows the visitor from the website:** website links carry
  `?lang=`, both sites write the `nexper_lang` cookie on `.nexper.in`, and
  `lib/i18n.js` reads URL, then cookie, then this device, then the phone.
- Dates, amounts and names from the database are shown as they are. Don't
  translate user data.
- Look at a changed screen in one Indian language on a 360px phone: scripts
  run longer than English, so check nothing overflows.

## Database changes (migrations)

New tables and functions go in `supabase/migrations/NNN_*.sql` (next number after the
highest). Since 036 every update is recorded in `app_migrations` and applied by
`tools/migrate.mjs` (`DATABASE_URL=... npm run db:migrate [-- --dry-run]`), the same
function (`tools/migrate-core.mjs`) the database tests use. Rules for a file from 036 on:
- it runs in one transaction and must not fail (no "already exists" tolerance);
- it ends with `select record_migration('NNN', 'NNN_name.sql');` (so a file pasted by hand
  into the Supabase SQL editor, the emergency fallback, records itself too);
- never edit a file after it has been applied (the runner checks its checksum): add a new one;
- release order is database first, then app, so every update must work with the app version
  that is already live (add now, drop in a later release, marked `-- nexper:contract`).
Code that depends on a new update must fail politely when it is missing (show "needs the
latest database update"): check `lib/dbVersion.js` / `useDbVersion().atLeast("NNN")`.
Current pending list is in `PROJECT_ABDUL.md`. After adding a file, raise
`EXPECTED_DB_VERSION` in `lib/dbVersion.js` (a unit test keeps it equal to the newest file).
A new table also follows the checklist in `tests/db/catalog.mjs` (row-level security,
`shop_id` cascade, index, isolation entry) and, if it holds shop books, `lib/shopTables.js`
and a closed-shop guard trigger (migration 037 shows how).

## Security rules

- `SECURITY.md` has the last review and what is still open. Keep it current.
- A database function that runs as its owner (`security definer`) must check
  the caller inside, set `search_path`, and be granted explicitly. Postgres
  grants new functions to everyone by default: revoke from `public`/`anon`
  (migration 028 shows how).
- Anything that calls the Anthropic API or the service-role key lives in
  `app/api/**` and starts with the sign-in check (`lib/aiGuard.js`,
  `lib/supabaseAdmin.js`). Never import `supabaseAdmin` in a client component.
- Never put user text into HTML you build yourself (print windows,
  `document.write`, `dangerouslySetInnerHTML`): escape it.
- Don't send shop data (UPI IDs, amounts, customers) to third-party services.
  QR codes are made in the browser. One documented exception: "Email me this
  report" (`app/api/reports/email`) sends the owner's own month summary to the
  owner's own address through Resend, only on their click.
- Headers and CSP are in `next.config.js` (login also allows `accounts.google.com/gsi/` for Google's button). A new outside host (script, font,
  API) must be added there on purpose.
- `npm test`, `npm run test:db` and `node tools/audit.mjs` (npm audit with a short, dated allow-list) must pass.

## Rules from the multi-tenant work (docs/MULTITENANT_DESIGN.md)

- **Closed shops are read-only in the database** (`<table>_closed_guard`). Never delete a
  shop from app code: use `close_shop`; the purge job removes it after 90 days.
- **Support access** is only through the `support_*` database functions and
  `/api/admin/support/*`: a reason, a time limit, every read logged before it is returned,
  phone numbers masked, audit logs append-only. Do not add another way to read a client's data.
- **Admin routes need MFA**: `requireAdmin` checks the `aal2` claim. Keep it first.
- **Saving a bill** goes through `save_bill` with an id made on the device (so a retry or
  the offline queue cannot double-save). Keep `legacySave` only until all shops have 042.
- **Rate limits** use `isRateLimited` (async, shared in Postgres, falls back to memory):
  always `await` it.
- **Deleting rows people may want back** (items, customers, bills...) goes through the
  30-day trash (`deleted_rows`, migration 044), not a bare delete.
- **Totals for a day** come from `shop_day_stats` (IST day); don't re-add all bills on a screen.
- **Plans and limits** are evaluated shop override, then company, then legacy shop plan
  (`lib/platformConfig.js`). Never read a plan column directly.
- **No hard-coded Supabase URL, key or app address**: use the env vars
  (`NEXT_PUBLIC_APP_URL`); `tests/guardrails.test.mjs` fails otherwise. Silos: `docs/SILOS.md`.
- Errors from the app go to our own log (`/api/log-error`); scrub with `lib/errorScrub.js`.
  Releases, backups and restore: `docs/RELEASE.md`, `docs/RUNBOOK_RESTORE.md`.

## Before you push

- `npx next build` and `npm run check:i18n` must pass.
- Look at the changed screens in Night and Light, on a phone width.

## Platform console (/admin)

- The owner of the platform controls pricing, GST, plans, feature switches,
  sign-up mode, banners, API and MCP from `/admin` (tabs Tenants, Onboarding,
  Pricing & tax, Features, API & MCP, Platform). Settings live in
  `platform_settings`, per-shop overrides in `tenant_controls` (migration 029).
- Defaults in `lib/platformDefaults.js` reproduce the old behaviour (plans not
  enforced, everyone gets everything). A new gated feature needs: an entry in
  `FEATURES` there, a check with `evalFeature` (client: `useShop().hasFeature`,
  server: `lib/platformConfig.js`), and a switch automatically appears in the
  console. Rule order: global kill switch, per-shop override, plan.
- Admin API routes call `requireAdmin` first, validate with `normalizeSetting`,
  and write the audit log. Admin pages stay English.
- Read API (`/api/v1/*`) and MCP (`/api/mcp`) are read-only, key based
  (`lib/apiKeys.js`, only a hash is stored), off until enabled globally and per
  shop. MCP masks customer phone numbers. Never add a write tool without a
  deliberate decision.

## Supplies (tea shops, canteens, hotels)

- `app/(app)/supplies` + `lib/supplies.js` (pure maths, unit tested). Quantities are
  written only through the `save_supply_round` database function (checks the caller,
  takes the price from the shop's own item). Do not add direct insert policies on
  `supply_entries`.
- Departments are never deleted (history stays correct); they are hidden instead.
- **New-table checklist (the build fails until all of it is true):** row-level security on;
  a line in `tests/db/tables.mjs` (kind and lifecycle: what the data is and when it goes
  away); if it holds shop data, `shop_id uuid references shops(id) on delete cascade` and an
  index that starts with `shop_id`; an entry in `tests/db/isolation.rls.mjs`. A
  `security definer` function sets `search_path` and revokes `anon`/`public`. An update
  from 036 on ends with `record_migration(...)` and never drops a table or column unless
  marked `-- nexper:contract`. `tests/db/catalog.mjs` checks all of it. See
  `docs/ARCHITECTURE.md`.
- **Never read a growing table without a window or `fetchAll`** (`lib/fetchAll.js`): the
  API silently stops at 1000 rows.

