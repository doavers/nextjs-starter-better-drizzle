# Audit log and notifications

## Audit log

`audit_logs` stores append-only events written by `recordAudit`:

- Business mutations from the `/api/v1/*` route handlers (users, organizations,
  members, invitations, auth registration/password reset).
- Security events from the Better Auth audit plugin (login success/failure,
  logout, password change, 2FA enable/disable/verify, session revoke, admin
  actions) and the auth route wrapper for failed logins.
- The LDAP plugin and Better Auth IP configuration share `TRUSTED_IP_HEADERS`
  (default `cf-connecting-ip,x-forwarded-for`).

Sensitive fields (`password`, `token`, `secret`, `backupCodes`, `accessToken`,
`refreshToken`, `idToken`, `apiKey`, `authorization`, `cookie`) are replaced with
`[REDACTED]` recursively before insert.

Access: `/dashboard/audit-log` is limited to `admin` and `superadmin`. There is
no update or delete path for audit rows.

## New-IP login notifications

On a successful non-provisional, non-impersonation login, the session hook:

1. Resolves the client IP from the session (Better Auth `advanced.ipAddress`).
2. Compares it with `user_known_ips`.
3. Marks the first IP without notifying.
4. For a later new IP, inserts a `notifications` row (`type = new_login_ip`) and,
   when `users.security_alerts_enabled` is true, emails the user via Resend.

In-app notifications are shown by the dashboard bell and
`/dashboard/notifications`. The Security Alerts toggle in Settings → Notifications
controls the email only.

## Trusted proxies

`TRUSTED_IP_HEADERS` must list headers that the production proxy overwrites.
Direct origin access must be blocked so clients cannot spoof `cf-connecting-ip`
or `x-forwarded-for`.

## Deployment prerequisites

- Confirm the legacy `audit_logs` table is empty before applying the migration.
- The origin must sit behind the proxy that overwrites the trusted IP headers.
- Failed-login audit rows are bounded by the auth rate limits.
- Notification email is sent fire-and-forget; delivery failures do not block login.

## Checks

- `npm run check:audit` — redaction, diff, IP parsing, and `classifyNewIp` asserts.
- `npm run check:ldap-auth` — LDAP verifier checks.
