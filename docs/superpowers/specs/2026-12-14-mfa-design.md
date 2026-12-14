# Multi-Factor Authentication (MFA) — Design

Date: 2026-12-14
Status: Approved
Scope: `nextjs-starter-better-drizzle` (Better Auth 1.7.30)

## Goal

Let users protect their account with an authenticator app (TOTP) plus backup
codes, switched on or off for the whole app from `.env`.

Decisions taken during brainstorming:

| Question                            | Decision                                                         |
| ----------------------------------- | ---------------------------------------------------------------- |
| Who must use MFA when it is enabled | Optional for everyone; users enroll themselves in Settings       |
| Google sign-in when MFA is enabled  | Unchanged. MFA applies to email + password sign-in only          |
| Implementation                      | Better Auth `twoFactor` plugin, not a custom TOTP implementation |

## Toggle

`MFA_ENABLED=true|false`, default `false`.

- Read once at module load in `src/config/mfa-config.ts`:
  `export const MFA_ENABLED = process.env.MFA_ENABLED === "true";`
- `src/lib/auth.ts` adds the plugin only when enabled:
  `...(MFA_ENABLED ? [twoFactor({ issuer: APP_CONFIG.name })] : [])`.
- `.env.example` gets the new line. `.env` itself is edited by the owner.

Behaviour with the flag off: the plugin is not loaded, so its endpoints do
not exist, the Settings card is hidden, and users who enrolled earlier sign
in with password only. Their enrollment rows stay in the database. Turning the
flag back on challenges those users again on their next password sign-in.

The client plugin `twoFactorClient()` is registered unconditionally. It does
nothing unless the server answers with `twoFactorRedirect`.

## Server and client configuration

- Plugin options: only `issuer` (app name from `APP_CONFIG.name`, so the
  authenticator app shows the product name instead of "Better Auth").
- Everything else keeps plugin defaults: TOTP 6 digits / 30 seconds, 10 backup
  codes, secret and backup codes encrypted at rest, challenge cookie valid for
  10 minutes, 5 attempts per challenge, account locked for 15 minutes after 10
  consecutive failures, 3 requests per 10 seconds on `/two-factor/*`.
- `AUTH_CONFIG.twoFactorPage` follows the existing pattern:
  `process.env.NEXT_PUBLIC_TWO_FACTOR_PAGE_URL ?? "/auth/two-factor"`.

## Database

One migration, generated with `npm run db:generate` and applied with
`npm run db:migrate`:

- `users.two_factor_enabled` — boolean, not null, default `false`.
- New table `two_factors`, exported from the Drizzle schema as `twoFactors`
  (the adapter runs with `usePlural` and looks the plugin's `twoFactor` model up
  by its plural name; `twoFactor` fails with "Missing tables: twoFactors"):
  - `id` text primary key
  - `secret` text not null
  - `backup_codes` text not null
  - `user_id` text not null, foreign key to `users.id`, `ON DELETE CASCADE`
    so deleting a user still works
  - `verified` boolean, default `true`
  - `failed_verification_count` integer, default `0`
  - `locked_until` timestamp, nullable
  - indexes on `secret` and `user_id`
- `failed_verification_count` and `locked_until` are nullable because the
  plugin does not always write them (same class of problem as the earlier
  `jwkss` not-null mistake).

The code and the migration must be deployed together. With the flag on and the
migration missing, Better Auth rejects auth requests with a schema mismatch.

## Sign-in flow

1. User submits email and password. Better Auth checks the password.
2. User has not enrolled: unchanged behaviour.
3. User has enrolled: the plugin deletes the session it just created, sets the
   signed http-only `two_factor` challenge cookie, and answers
   `{ twoFactorRedirect: true, twoFactorMethods }`. The login form routes to
   the two-factor page without storing a token and without the success toast.
4. On `/auth/two-factor` the user enters a 6-digit code, or switches to a
   backup code. Success creates a real session; the form stores the bearer
   token from the `set-auth-token` response header and goes to
   `AUTH_CONFIG.afterLoginRedirect`.
5. Without a valid challenge cookie the page sends the user back to login.

No change is needed to dashboard access control: a user who has not passed the
second factor has no session, so the existing session checks already redirect.

## Two-factor page

- Route: `src/app/(auth)/auth/two-factor/page.tsx` (server component for
  metadata and translations; redirects to `afterLoginRedirect` if a session
  already exists).
- Component: `src/components/auth/two-factor-form.tsx`, built like
  `login-form.tsx` (react-hook-form + zod, project UI components).
- Modes: authenticator code, backup code.
- The top bar shows "Back to login" instead of the register link. The bottom
  bar matches the other auth pages.
- Token storage needs no new code: the global `fetchOptions.onSuccess` in
  `auth-client.ts` already stores the bearer token and JWT for every auth
  response, including successful verification.

Error handling, mapped from plugin error codes:

| Case                                       | Handling                                              |
| ------------------------------------------ | ----------------------------------------------------- |
| Wrong code                                 | Inline message, stay on the page                      |
| 5 wrong attempts                           | Challenge cancelled; redirect to login with a message |
| Challenge missing or older than 10 minutes | Redirect to login                                     |
| Account locked                             | Message to wait 15 minutes, stay on the page          |

## Settings

The placeholder "Two-Factor Authentication" card in the Security tab of
`/dashboard/settings` is replaced by a client component
(`src/components/dashboard/settings/two-factor-settings.tsx`) and rendered
only when `MFA_ENABLED` is true. The other cards on that tab are untouched.

- Not enrolled: "Set up" asks for the password, calls
  `authClient.twoFactor.enable({ password })`, shows the QR code and the
  manual key (secret parsed from `totpURI`), then asks for a code and calls
  `authClient.twoFactor.verifyTotp({ code })`. Backup codes are shown once with
  a copy button.
- MFA becomes active only when that first code verifies, so an abandoned setup
  cannot lock anyone out.
- Enrolled: "Enabled" badge, "Disable" (password), "Regenerate backup codes"
  (password).

QR rendering adds one dependency: `qrcode.react` (4.2.0, no dependencies of
its own, supports React 19). No QR library exists in the project, and sending
the secret to a third-party image service is not acceptable.

## Related adjustments

- `src/server/users.ts` (`userEmailSignIn`, used by `POST /api/v1/auth/login`):
  when the sign-in result contains `twoFactorRedirect`, return a failure with
  "Two-factor authentication is required for this account." Today this route
  answers "Login success" with an empty token for such users. The route does
  not forward the challenge cookie, so the second factor cannot be completed
  through it.
- `events.onSignIn` in `src/lib/auth.ts`: skip the webhook to `BACKEND_URL`
  when the user has `twoFactorEnabled`, because the session is about to be
  deleted pending the second factor.
- All new strings live in a new `two-factor` i18n namespace in `en.json` and
  `id.json`, used by both the page and the Settings card.

## Not included

Deliberately left out of this version:

- "Trust this device for 30 days"
- Codes by email (OTP)
- Admin UI to reset another user's MFA; a SQL snippet for emergencies goes in
  the docs
- Mandatory enrollment

## Security notes

- Google sign-in bypasses MFA, including for enrolled users. This is a known
  limitation of the plugin and was accepted.
- Turning the flag off disables the second factor for everyone, including
  enrolled users.
- A user who loses the authenticator and the backup codes while the flag is on
  needs the emergency reset in the docs.

## Verification

The repository has no test runner and no framework is being added. Verification
is a scripted end-to-end run against the dev server during implementation,
with real TOTP codes generated from the enrollment secret:

1. Migration applies cleanly; `tsc`, eslint and `next build` pass.
2. Settings: enroll with a valid code, backup codes are returned, state shows
   enabled.
3. Sign out, sign in: the two-factor page appears.
4. Wrong code shows an inline error; five wrong codes end the challenge.
5. Backup code signs in.
6. Disable from Settings; sign-in no longer asks for a code.
7. Flag off: login works without a code for an enrolled user, the Settings card
   is hidden, `/two-factor/*` endpoints are gone.
8. `POST /api/v1/auth/login` answers the 2FA-required message for an enrolled
   user.
9. Indonesian and English strings render on the page and the card.

Better Auth also validates the Drizzle schema against the plugin at runtime, so
a missing column surfaces immediately rather than silently.
