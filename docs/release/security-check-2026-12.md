# Security check against the 18-point list (2026-12-21)

Run on branch `security/updates-dec-2026` (from `release/1.0.1`). Builds on `security-audit-2026-11.md`. The honest framing
is unchanged: this reduces risk, it cannot promise "no attack". Live checks used only the public anon key (no user login,
nothing written to the live database).

## The 18 points

| # | Item | Result | Evidence / note |
|---|---|---|---|
| 1 | SQL injection | OK | All data access is supabase-js / PostgREST (parameterised). No string-built SQL in the app or the 22 functions. |
| 2 | Cross-site scripting | OK | No `innerHTML`, `dangerouslySetInnerHTML`, `eval` in app code; web build has a CSP. Website: `set:html` is only fed from your own static data. |
| 3 | CSRF | Not applicable | App uses bearer tokens in headers, not cookies. Website has no signed-in actions. |
| 4 | Server-side request forgery | OK | Every server-side `fetch` goes to a fixed host (Printful, Oura, Apple, Google); user values are only URL-encoded path pieces. No user-supplied URL is fetched by a function. |
| 5 | CORS | OK | Live preflight from `https://evil.example` gets `Access-Control-Allow-Origin: null`. |
| 6 | Remote code execution | OK | No `eval`, `new Function`, `child_process` or `Deno.Command` in the app or functions. |
| 7 | Prompt injection | Partly | Claude is called with **no tools and no database access**, and replies are shown as plain text, so an injected prompt can only change the reply the same user sees. Gap: see "AI" below. |
| 8 | Session hijacking | Partly | Login token is kept unencrypted (AsyncStorage). Known; SecureStore planned for 1.0.2. |
| 9 | Exposed API keys | OK in git | No secrets tracked; `credentials/` is gitignored and never committed. See "Needs you" for two local items. |
| 10 | Unauthenticated endpoints | OK | All 22 functions called with only the anon key: 401 (or a 400 on the body) before any action; with valid-shaped bodies the checkouts, `ask-claude`, `oura-*` all return 401. Webhooks are protected by signature/secret. |
| 11 | Mass assignment | OK | No function spreads the request body into a write. The app can update only `display_name` and body-stat columns on `profiles`; `is_premium`, `is_admin`, `is_trainer` are not client-writable. |
| 12 | Unverified webhooks | OK | Stripe signature check (live: returns 500 "Webhook not configured", so it **fails closed**, and web payments are not live yet), Apple signed-JWS chain, Google shared secret (constant time), `report-digest` secret header. |
| 13 | Public storage buckets | **Finding** | `meal-photos` and `trainer-media` are public. Anonymous listing is blocked (returns `[]`), but anyone holding a photo's URL can open it. `trainer-media` being public is intended. `meal-photos` holds personal meal photos. Fix: private bucket and signed URLs (app change, 1.0.2). |
| 14 | No input validation | OK, one small gap | Types, lengths and counts are checked in `ask-claude`, checkouts and sign-up. Small gap: the image `mediaType` in `ask-claude` is not allow-listed (Anthropic rejects bad ones). |
| 15 | No file-upload validation | **Finding** | Neither bucket has a size or type limit. `supabase/storage_limits.sql` is written and **not run**. |
| 16 | Excessive AI permissions | OK | No tools, no data access. Capped at 20 a minute and 60 a day (free) or 400 a day (Premium). The client can send its own `system` prompt, so a signed-in user can use the endpoint as a general chat within those caps (cost, not data). |
| 17 | Privilege escalation | OK | Privileged flags are changed only by service-role functions or SQL. `trainer-signup` is the single audited path to `is_trainer`. |
| 18 | Authentication bypass | OK | Email confirmation required, only the email provider is on, every function validates the session with `getUser`. Dashboard settings could not be checked (below). |

## Dependencies ("updates")

| Where | Before | After | Notes |
|---|---|---|---|
| App (this branch) | 39 findings (1 critical, 8 high) | **36 (0 critical, 7 high)** | 9 Expo-pinned patch updates (`expo` 57.0.32 to 57.0.34, image-picker, linking, location, notifications, sharing, splash-screen, updates, metro-runtime), `npm audit fix`, `expo-asset` now declared (expo-doctor asked for it). |
| Website, branch `security/updates-dec-2026` | 12 (2 critical, 5 high) | 8 (1 critical, 3 high) | Non-breaking only. |
| Website, branch `upgrade/astro-7` | 12 | **4 moderate** | Astro 5 to 7. Build output matches ignoring whitespace; all 27 game test files pass. Needs Node 22.23.4 or newer, so `engines` pins 24.x. |

Checked after the app updates: `tsc` clean, 13 script test suites and 5 database suites pass, `expo-doctor` 20 of 21.

**The 7 remaining high findings are all inside `eas-cli`** (build tooling on your computer). I tried removing `eas-cli` from the project, as expo-doctor suggests, and **undid it**: the Sentry config plugin relies on a copy of `@expo/config-plugins` that only `eas-cli` provides, and without it `expo config` (so every build) fails. Do not remove it unless `@expo/config-plugins` is added as its own dependency first.

The same patch updates change native packages, so they only take effect in the **next store build** and need one test on a phone (camera, image picker, location, notifications). They are not in the shipped 1.0.1.

## Not done, and why

| Item | Why |
|---|---|
| Deploy the edge-function changes from the November audit (`stripe-webhook`, `google-notifications`) | Needs a Supabase login that this session does not have, and I cannot tell what version is deployed. |
| `supabase/security_hardening_after_app_update.sql` (trainer column grants) | Breaks the Trainers tab for anyone still on 1.0.0. Run only when you accept that. |
| `supabase/storage_limits.sql`, `grant_premium.sql`, `welcome_promo.sql` | Written and tested against a stand-in database; not applied. |
| Private meal-photo bucket, SecureStore login token, cancel Stripe subscription on account deletion | App code changes; belong in 1.0.2. |
| Supabase and Stripe dashboard settings (reset-link expiry, leaked-password protection, rate limits) | No safe access from here. |
| `join_waitlist` input validation on the website forms | Its SQL file (`supabase/waitlist_signups.sql`) is not in this repo, and I did not write test rows into the live database. |
| Penetration test with a real signed-in account | Needs test accounts. |

## Needs you

1. **`credentials/google-play-service-account.json`**: my secret-pattern search read this file and printed its private key into this session's output. It is gitignored and was never committed, but consider rotating that service-account key in Google Cloud (it is only needed for Android purchase checks).
2. **A local `.env` or `.env.local` file sets a `VERCEL_OIDC_TOKEN`** (Expo prints it when it loads them). It is untracked, but it lives in OneDrive. Short-lived by design; remove the line if you do not use it.
3. Revoke the old Supabase access token from 2026-10-11 if you have not (supabase.com/dashboard/account/tokens).
