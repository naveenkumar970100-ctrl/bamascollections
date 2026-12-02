# Security Audit & Hardening Plan (`SECURITY_PLAN.md`)

**Branch:** `security-hardening`  
**Phase:** 0 — Read-Only Audit & Plan (No code changes made in this phase)  
**Target Application:** Bamas Collections — Luxury Handloom Saree Atelier  
**Stack:** Next.js `15.5.29` (App Router), React 19, MongoDB + Mongoose, Custom JWT (`jsonwebtoken`) + `localStorage` (`bamas_token`) + optional Supabase fallback, Cloudinary uploads, Socket.IO client.

---

## 1. Entry Point Inventory

### 1.1 Layouts & Middleware
| Entry Point | File | Auth Required | Role | Ownership Check | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Root Layout | `src/app/layout.tsx` | No | Public | N/A | Public shell (`Providers` + `ClientLayout`); no `dynamic = 'force-dynamic'` or server session check |
| Providers | `src/app/providers.tsx` | No | Public/Auth | N/A | Client-side `localStorage` token/user hydration |
| Middleware | *(none)* | — | — | — | No `middleware.ts` present; all page auth is client-side only |
| Server Actions | *(none)* | — | — | — | No `'use server'` actions found |
| Webhooks / Cron | *(none)* | — | — | — | No webhook or cron routes found |

### 1.2 App Router Pages (`src/app/**/page.tsx`)
All pages are currently `'use client'` components with **zero server-side session checks**:
| Route | File | Auth Required | Role | Ownership Check | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | No | Public | N/A | Public catalog + inline `BookingCheckout` |
| `/about` | `src/app/about/page.tsx` | No | Public | N/A | Static/public info |
| `/contact` | `src/app/contact/page.tsx` | No | Public | N/A | Public inquiry form |
| `/faq` | `src/app/faq/page.tsx` | No | Public | N/A | Public FAQ |
| `/products` | `src/app/products/page.tsx` | No | Public | N/A | Public catalog + inline `BookingCheckout` |
| `/cart` | `src/app/cart/page.tsx` | No (Checkout requires login) | Public/Customer | N/A | Client `localStorage` cart |
| `/login` | `src/app/login/page.tsx` | No | Public | N/A | Renders `AuthForm` (`login`) |
| `/register` | `src/app/register/page.tsx` | No | Public | N/A | Renders `AuthForm` (`register`) |
| `/reset-password` | `src/app/reset-password/page.tsx` | Recovery token | Public | Token-scoped | Client reset UI |
| `/profile` | `src/app/profile/page.tsx` | Yes | Customer/Admin | Self | **Client-only check**; no server auth gate |
| `/bookings` | `src/app/bookings/page.tsx` | Yes | Customer/Admin | Self | **Client-only check**; no server auth gate |
| `/address` | `src/app/address/page.tsx` | Yes | Customer/Admin | Self | **Client-only check**; no server auth gate |
| `/notifications` | `src/app/notifications/page.tsx` | Yes | Customer/Admin | Self | **Client-only check**; no server auth gate |
| `/admin` | `src/app/admin/page.tsx` | Yes | `admin` | N/A | **CRITICAL**: Client-only check + pre-filled demo admin credentials in client bundle |

### 1.3 Route Handlers (`src/app/api/**/route.ts`)
| Route | Methods | Auth Required | Role Required | Ownership Check | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/auth/login` | `POST` | No | Public | N/A | **CRITICAL**: Auto-creates `admin@bamas.com` with hardcoded password; no rate limit; no `zod` |
| `/api/auth/register` | `POST` | No | Public | N/A | Public signup; no rate limit; no `zod`; accepts `confirmPassword` |
| `/api/auth/google` | `POST` | No | Public | N/A | **CRITICAL**: Trusts unverified `{ email, name }` from request body; instant account takeover |
| `/api/auth/reset-password` | `POST` | No | Public | N/A | **CRITICAL**: Resets ANY user's password by `{ email, newPassword }` with zero token/OTP verification |
| `/api/auth/profile` | `GET, PUT` | Yes | Authenticated | Self (`user._id`) | Returns `404` instead of `401` on missing auth; no `zod` validation on `PUT`; mass-assigns `address`/`addresses` |
| `/api/auth/verify-token` | `GET` | Yes | Authenticated | Self | Checks `getAuthUser(req)`; returns 401 if invalid |
| `/api/orders` | `GET` | Yes | Authenticated | Customer: `user._id`; Admin: all | `GET` checks `getAuthUser`; **CRITICAL** on `POST`: no auth required, trusts client `price`/`totalPrice`/`isPaid`/`status`, links order to victim `email` |
| `/api/orders` | `POST` | Should be Yes | Authenticated | Self | **CRITICAL**: Unauthenticated order creation + client-controlled pricing & `isPaid` |
| `/api/orders/myorders` | `GET` | Yes | Authenticated | `user._id` | Checks `getAuthUser`; returns 401 if unauthenticated |
| `/api/orders/[id]` | `GET` | Should be Yes | Owner or Admin | None! | **CRITICAL IDOR**: Completely unauthenticated `GET` exposes customer PII & order details |
| `/api/orders/[id]` | `PUT, DELETE` | Yes | `admin` | N/A | Checks `admin`; `PUT` passes raw `body` to `findByIdAndUpdate` (mass assignment) |
| `/api/orders/[id]/pay` | `PUT` | Should be Yes | Owner or Admin | None! | **CRITICAL**: Unauthenticated `PUT` marks any order `isPaid: true` & `verifiedByAdmin: true` |
| `/api/orders/[id]/status` | `PUT` | Yes | `admin` | N/A | Checks `admin`; no `zod` enum validation on `status` |
| `/api/payments` | `GET` | Yes | `admin` | N/A | Checks `admin`; raw `keyword` in `$regex` (ReDoS risk) |
| `/api/payments` | `POST` | Should be Yes | `admin` / server-only | None! | **CRITICAL**: Completely unauthenticated `POST` with `Payment.create(body)` |
| `/api/payments/[id]/status` | `PUT` | Yes | `admin` | N/A | Checks `admin`; validates status list; updates linked order |
| `/api/payments/active-method` | `GET` | No | Public | N/A | Public read of active UPI/QR config |
| `/api/payments/methods` | `GET` | No | Public | N/A | Public read of all payment methods; `POST` checks `admin` but spreads raw `body` |
| `/api/payments/methods/[id]` | `PUT, DELETE` | Yes | `admin` | N/A | Checks `admin`; `PUT` passes raw `body` to `findByIdAndUpdate` |
| `/api/products` | `GET, POST` | `GET`: No; `POST`: `admin` | `POST`: `admin` | N/A | `GET` uses raw `keyword`/`category` in `$regex`; `POST` passes raw `body` to `Product.create` |
| `/api/products/featured` | `GET` | No | Public | N/A | Public read |
| `/api/products/[id]` | `GET, PUT, DELETE` | `GET`: No; `PUT/DELETE`: `admin` | `PUT/DELETE`: `admin` | N/A | `PUT` passes raw `body` to `findByIdAndUpdate` |
| `/api/inquiries` | `GET, POST` | `GET`: Yes; `POST`: Public | `GET`: Owner/Admin | `GET`: `user._id` | `POST` allows public contact/inquiry; no rate limit or `zod` validation |
| `/api/inquiries/[id]/status` | `PUT` | Yes | `admin` | N/A | Checks `admin`; no `zod` validation |
| `/api/notifications` | `GET, POST` | `GET`: Public/Auth; `POST`: `admin` | `POST`: `admin` | Partial | `GET` exposes `recipientRole: 'customer'` when unauthenticated; `POST` spreads raw `body` |
| `/api/notifications/[id]/read` | `PUT` | Should be Yes | Authenticated | **None!** | **HIGH IDOR**: Unauthenticated `PUT` can mark any notification read by ID |
| `/api/site-config` | `GET, PUT` | `GET`: No; `PUT`: `admin` | `PUT`: `admin` | N/A | `PUT` passes raw `body` to `findByIdAndUpdate` |
| `/api/upload` | `POST` | Should be Yes | Authenticated | N/A | **CRITICAL**: Unauthenticated file upload, hardcoded Cloudinary `api_secret` fallback, no size/magic-byte validation, arbitrary `folder` |
| `/api/admin/stats` | `GET` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/users` | `GET, POST` | Yes | `admin` | N/A | Checks `admin`; `GET` uses raw `keyword` in `$regex`; `POST` allows setting arbitrary `role` |
| `/api/admin/orders` | `GET` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/orders/[id]` | `GET, PUT, DELETE` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/orders/[id]/status` | `PUT` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/inquiries` | `GET` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/inquiries/[id]` | `GET, PUT, DELETE` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/inquiries/[id]/status` | `PUT` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/reviews` | `GET` | Yes | `admin` | N/A | Checks `admin` |
| `/api/admin/reviews/[productId]/[reviewId]` | `DELETE` | Yes | `admin` | N/A | Checks `admin` |

---

## 2. Vulnerabilities Found (Prioritized)

### CRITICAL
1. **Unauthenticated Password Reset (Account Takeover)** — `src/app/api/auth/reset-password/route.ts:6-34`
   - *Attack:* `POST /api/auth/reset-password` with `{ "email": "admin@bamas.com", "newPassword": "pwned" }` immediately overwrites the password for any account without an OTP or reset token.
   - *Fix:* Disable direct password reset by email; implement `crypto.randomInt` / token-hashed reset flow (5-min expiry, single use, attempt limit, no user enumeration) or require verified recovery session.
2. **Unverified Google OAuth Login (Account Takeover)** — `src/app/api/auth/google/route.ts:6-48`
   - *Attack:* `POST /api/auth/google` with `{ "email": "admin@bamas.com" }` issues a valid JWT for the victim's account without verifying any Google ID token or Supabase OAuth session.
   - *Fix:* Verify a real Google ID token (`google-auth-library` / Google `tokeninfo` or Supabase verified JWT) on the server before issuing a session; reject unverified email payloads.
3. **Hardcoded Fallback JWT Secret & `localStorage` Sessions** — `src/lib/auth.ts:6-19`, `src/lib/api.ts:63-95`
   - *Attack:* If `JWT_SECRET` is unset, `bamas_collections_jwt_secret_key_2026` is used to sign 30-day JWTs, allowing any attacker to forge admin tokens. Storing JWTs in `localStorage` also exposes them to XSS.
   - *Fix:* Require `JWT_SECRET` via `zod` env validation (no fallback), mark `src/lib/auth.ts` and `src/lib/mongodb.ts` with `import 'server-only'`, use `httpOnly`, `Secure`, `SameSite=Lax` session cookies with short lifetime, and read user role from DB.
4. **Hardcoded Admin Auto-Creation & Client-Side Admin Password** — `src/app/api/auth/login/route.ts:6-25,38-40`, `src/app/admin/page.tsx:1157-1158`
   - *Attack:* `src/app/admin/page.tsx` ships the default admin email and password (`admin@123`) in the client JS bundle; `POST /api/auth/login` auto-provisions `admin@bamas.com` with that password.
   - *Fix:* Remove `ensureAdminUser()` from `login/route.ts` and remove pre-filled credentials from `src/app/admin/page.tsx`; seed admin only via an env-driven script.
5. **Unauthenticated Order Payment Bypass & Price Tampering** — `src/app/api/orders/route.ts:38-115`, `src/app/api/orders/[id]/pay/route.ts:7-67`, `src/app/api/payments/route.ts:59-68`
   - *Attack:*
     - `POST /api/orders` accepts `price`, `totalPrice`, `isPaid: true`, and `status` from the client without looking up product prices in MongoDB or requiring auth, and links orders to any `email`.
     - `PUT /api/orders/[id]/pay` has no auth or ownership check and marks any order `isPaid: true` and `verifiedByAdmin: true`.
     - `POST /api/payments` has no auth and calls `Payment.create(body)`.
   - *Fix:* Require authenticated user on `POST /api/orders`, compute `itemsPrice`/`taxPrice`/`shippingPrice`/`totalPrice` strictly from DB `Product` records, force `isPaid: false` / `status: 'Placed'` on creation (never trust client `isPaid` or `verifiedByAdmin`), enforce ownership on `PUT /api/orders/[id]/pay` (marking proof submitted, awaiting admin verification, never auto-setting `verifiedByAdmin: true`), and restrict `POST /api/payments` to `admin` only with `zod`.
6. **Unauthenticated Order IDOR** — `src/app/api/orders/[id]/route.ts:6-18`
   - *Attack:* `GET /api/orders/<id>` has no auth check and returns full customer PII (`name`, `email`, `phone`, `shippingAddress`).
   - *Fix:* Require `getAuthUser(req)` and scope query to `{ _id: id, user: user._id }` for non-admins (returning 404 for other users' orders).
7. **Hardcoded Secrets in Source Code** — `src/app/api/upload/route.ts:6-8`, `src/lib/mongodb.ts:14-20`, `src/lib/auth.ts:6`
   - *Attack:* Hardcoded Cloudinary `api_secret` fallback, `JWT_SECRET` fallback, and `MONGO_URI` fallback in source code.
   - *Fix:* Remove all hardcoded secret fallbacks; enforce `zod` env validation at startup (`src/lib/env.ts` with `import 'server-only'`).

### HIGH
8. **Unauthenticated File Upload & Missing Validation** — `src/app/api/upload/route.ts:12-45`
   - *Attack:* Anyone can upload unlimited files or non-image payloads to arbitrary Cloudinary folders.
   - *Fix:* Require auth (`getAuthUser`), enforce max file size (e.g. 5MB), verify magic bytes (JPEG/PNG/WEBP only; reject SVG/HTML), allowlist `folder` values, generate random filenames.
9. **Mass Assignment in Admin/Profile/Product/Payment Endpoints** — `src/app/api/orders/[id]/route.ts:31`, `src/app/api/products/[id]/route.ts:41`, `src/app/api/products/route.ts:55`, `src/app/api/payments/methods/route.ts:30`, `src/app/api/payments/methods/[id]/route.ts:24`, `src/app/api/site-config/route.ts:30-32`, `src/app/api/notifications/route.ts:56`, `src/app/api/auth/profile/route.ts:45-61`
   - *Attack:* Raw `body` passed directly to `Model.create(body)` or `findByIdAndUpdate(id, body)`, allowing unintended field overwrites.
   - *Fix:* Validate and whitelist every field with `zod` `.strict()`.
10. **IDOR on Notification Read** — `src/app/api/notifications/[id]/read/route.ts:6-35`
    - *Attack:* Unauthenticated `PUT /api/notifications/<id>/read` marks any notification as read.
    - *Fix:* Require authentication and scope updates to the current user's notifications (or admin for admin notifications).
11. **No Rate Limiting on Auth, Contact, Search, or Upload Endpoints** — `login`, `register`, `reset-password`, `inquiries`, `upload`, `products`
    - *Attack:* Brute-force password guessing, credential stuffing, inquiry spam, and upload/regex DoS.
    - *Fix:* Add IP-based sliding-window rate limiting (`429`) using trusted client IP headers.
12. **Regex DoS (ReDoS) in Search Queries** — `src/app/api/products/route.ts:23-25`, `src/app/api/payments/route.ts:24-27`, `src/app/api/admin/users/route.ts:20-22`
    - *Attack:* Unescaped `keyword` passed into MongoDB `$regex`.
    - *Fix:* Escape regex metacharacters (`escapeRegex`) and enforce max keyword length via `zod`.
13. **Auth Profile Missing-Auth Status Code & Open Redirect Check** — `src/app/api/auth/profile/route.ts:11,36`, `src/components/bamas/auth-form.tsx:159-164`
    - *Attack:* `profile/route.ts` returns `404` instead of `401`; `AuthForm` `redirect` query param is not validated to be same-origin relative path (`/`-prefixed, not `//`).
    - *Fix:* Return `401` when unauthenticated; validate redirect targets to allow only safe relative paths.
14. **Next.js Version & Middleware Bypass (CVE-2025-29927)** — `package.json:56` (`"next": "^15.2.0"`, installed `15.5.29`)
    - *Fix:* Verify latest patched Next.js 15.x release, add `middleware.ts` defense-in-depth while keeping server-side `requireUser()`/`requireRole()` in every API route, and strip `x-middleware-subrequest` at Nginx/Cloudflare in Phase 4.

### MEDIUM
15. **`next.config.mjs` Hardening & Security Headers** — `next.config.mjs`
    - Missing `poweredByHeader: false`, `productionBrowserSourceMaps: false`, `headers()` (per-request nonce CSP in middleware, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`).
    - `typescript.ignoreBuildErrors: true` and `eslint.ignoreDuringBuilds: true` mask type/lint issues.
    - `images.remotePatterns` lacks path restrictions (`pathname`).
16. **Error Leakage & Logging** — Multiple API routes return `error.message` directly (`500`), potentially leaking Mongoose/DB internals.
17. **XSS Audit** — `src/components/ui/chart.tsx:73` uses `dangerouslySetInnerHTML` for CSS theme variables (static/config-driven, not user input, but should be verified/sanitized).
18. **Dependency & Secret Audit** — Run `npm audit`, remove unused template packages/files if appropriate, and add CI workflow.

---

## 3. Secrets & `NEXT_PUBLIC_*` Audit (Type & Location Only — No Values)

| Finding Type | Location | Risk | Action |
| :--- | :--- | :--- | :--- |
| Hardcoded `JWT_SECRET` fallback | `src/lib/auth.ts:6` | **CRITICAL** — allows token forgery | Remove fallback; require via `zod` env schema |
| Hardcoded `CLOUDINARY_API_SECRET` & `API_KEY` fallbacks | `src/app/api/upload/route.ts:6-8` | **CRITICAL** — exposes Cloudinary credentials in repo | Remove fallbacks; rotate Cloudinary API secret |
| Hardcoded `MONGO_URI` fallback | `src/lib/mongodb.ts:14-20` | **CRITICAL** — exposes DB connection string in repo | Remove fallback; require `MONGO_URI` env var & rotate DB password |
| Hardcoded default admin password | `src/app/api/auth/login/route.ts:14`, `src/app/admin/page.tsx:1158` | **CRITICAL** — ships in client bundle & auto-seeds weak admin | Remove from client & login route; rotate admin password |
| Hardcoded Supabase publishable key fallback | `src/integrations/supabase/client.ts:53-59` | **LOW/INFO** — anon/publishable key, but fallback URL/key should come from env | Move to env or clean unused integration |
| `NEXT_PUBLIC_*` vars | `src/lib/api.ts:5`, `src/lib/socket.ts:5,11,37`, `.env.example:18-20` | Safe (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_APP_URL`) — no secrets | Keep only non-secret public config |
| Git history `.env` check | `git log --all --stat -- "*.env*"` | Only `.env.example` / `backend/.env.example` found in `.env*` file history; however hardcoded secrets exist in commit history of `upload/route.ts`, `auth.ts`, `mongodb.ts` | Rotate `JWT_SECRET`, `CLOUDINARY_API_SECRET`, `MONGO_URI` password, and admin password |

---

## 4. Phased Execution Plan

- **Phase 1 (CRITICAL — Access Control & Secrets):**
  - Upgrade/verify Next.js patched version, add `import 'server-only'` & `zod` env validation (`src/lib/env.ts`), remove all secret fallbacks, add `requireUser()`/`requireRole()` helpers, implement `httpOnly` cookie-based session alongside hardened auth, disable insecure `reset-password` and `google` routes (replace with secure token/verification), remove `ensureAdminUser` & client admin credentials, fix `orders` pricing/payment/IDOR, fix `payments` POST auth, fix `orders/[id]/pay` auth/ownership, add Vitest route-handler security tests.
- **Phase 2 (HIGH — Next.js Attack Surface):**
  - Add `zod` `.strict()` validation and `escapeRegex` across all route handlers, add rate limiting (`429`) on auth/contact/search/upload, secure `/api/upload` (auth, size limit, magic bytes, folder allowlist), fix `/api/notifications/[id]/read` IDOR, harden open redirects, restrict `images.remotePatterns`, verify caching (`force-dynamic` / `noStore`) on authenticated routes, add CSRF/Origin checks for cookie-authenticated mutations.
- **Phase 3 (MEDIUM — Headers, Config, Logging, Dependencies):**
  - Harden `next.config.mjs` (`poweredByHeader: false`, `productionBrowserSourceMaps: false`), add `middleware.ts` with strict per-request nonce CSP & security headers (`HSTS`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`), sanitize error responses & add redacting logger, custom `error.tsx`/`not-found.tsx`, `npm audit`, CI workflow.
- **Phase 4 (DEPLOYMENT — Docs & Verification Scripts):**
  - Create `SECURITY_CHANGES.md`, coverage table, `deploy/VERIFY.sh`, Nginx/Cloudflare/Vercel hardening guide, and ordered manual actions checklist.
