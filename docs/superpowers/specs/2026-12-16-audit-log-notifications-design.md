# Audit Log & Security Notifications — Design

Date: 2026-12-16
Status: Approved
Scope: `nextjs-starter-better-drizzle` (Next.js 16.5.1, Better Auth 1.7.30, Drizzle, Resend)

## Goal

Record every user-initiated data change and security event in an append-only audit
log, and notify a user (in-app and by email) when their account signs in
successfully from an IP address it has never used before.

Decisions taken during brainstorming:

| Question              | Decision                                                                                        |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| Notification channels | In-app notification bell/page + email via Resend for security events                            |
| Audit scope           | All business data mutations plus security/auth events; noisy internal tables excluded           |
| New-IP trigger        | Successful login only, when the IP is not in the user's known IPs and it is not the first login |
| Audit visibility      | Admins/superadmins see all audit logs; every user sees their own notifications                  |
| Retention             | Stored indefinitely; no automatic deletion                                                      |
| Capture mechanism     | App-level audit service called from API mutations and Better Auth hooks                         |

## Current state

- `src/db/schema.audit-log.ts` defines an unused `audit_logs` table from migration
  `0000` (`table_name`, `operation`, `changed_at`, `user_id`, `changed_data`).
  Nothing writes to it.
- No notification table, API, or UI exists. The Notifications tab in
  `/dashboard/settings` has non-functional checkboxes.
- Email is sent with Resend (`src/lib/mail.ts` and `src/lib/auth.ts`).
- All dashboard mutations proxy through the `/api/v1/*` route handlers: the
  server actions in `src/actions/common/*` forward the session cookie to
  `BACKEND_URL`. Instrumenting the API routes therefore covers both UI and API
  callers.
- Better Auth handles email/password, Google, LDAP (custom plugin), 2FA, admin,
  and organization endpoints.
- `sessions.ipAddress` is populated by Better Auth, but no `advanced.ipAddress`
  header configuration exists yet.

## Data model

Replace the unused `audit_logs` table (drop and recreate in a Drizzle migration;
the existing table is empty).

```
audit_logs
  id            serial primary key
  event_type    text not null        -- e.g. "auth.login.success", "user.update"
  category      text not null        -- auth | user | organization | member | invitation | security
  action        text not null        -- create | update | delete | login | login_failed | logout | ...
  actor_id      text
  actor_email   text
  actor_role    text
  target_type   text                 -- user | organization | member | invitation | session
  target_id     text
  target_label  text
  ip_address    text
  user_agent    text
  request_id    text
  changes       jsonb                -- { field: { from, to } } or a redacted snapshot
  metadata      jsonb
  created_at    timestamp default now() not null
```

Indexes: `created_at desc`, `actor_id`, `(target_type, target_id)`,
`event_type`, `category`.

New table `notifications` (new file `src/db/schema.notifications.ts`, exported
from the `src/db/schema.ts` / `src/db/index.ts` barrels):

```
notifications
  id          text primary key       -- cuid2/uuid generated in app
  user_id     text not null references users(id) on delete cascade
  type        text not null          -- "new_login_ip"
  title       text not null
  message     text not null
  data        jsonb                  -- { ipAddress, userAgent, sessionId, occurredAt }
  read_at     timestamp
  created_at  timestamp default now() not null
```

Indexes: `(user_id, created_at desc)`, `(user_id, read_at)`.

New table `user_known_ips` in the same schema file:

```
user_known_ips
  id              text primary key
  user_id         text not null references users(id) on delete cascade
  ip_address      text not null
  first_seen_at   timestamp default now() not null
  last_seen_at    timestamp default now() not null
  last_user_agent text
  unique(user_id, ip_address)
```

Add `securityAlertsEnabled boolean default true` to `users` (`security_alerts_enabled`).
It controls the new-login email only; in-app security notifications are always
recorded.

## Audit service

New server-only module `src/lib/audit.ts`:

```ts
export type AuditCategory = "auth" | "user" | "organization" | "member" | "invitation" | "security";

export type AuditActor = {
  id?: string | null;
  email?: string | null;
  role?: string | null;
};

export type AuditTarget = {
  type: string;
  id?: string | null;
  label?: string | null;
};

export type AuditRequestContext = {
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
};

export function recordAudit(input: {
  eventType: string;
  category: AuditCategory;
  action: string;
  actor?: AuditActor;
  target?: AuditTarget;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  context?: AuditRequestContext;
}): Promise<void>;
```

Behaviour:

- `redact(value)` recursively replaces values for sensitive keys with
  `"[REDACTED]"`: `password`, `passwordHash`, `token`, `secret`, `backupCodes`,
  `accessToken`, `refreshToken`, `idToken`, `twoFactorSecret`, `apiKey`,
  `authorization`, `cookie`.
- `diffFields(before, after, fields?)` returns
  `{ field: { from, to } }` for keys whose values differ.
- `recordAudit` inserts one `audit_logs` row. It never throws to its caller;
  failures are logged with `logger.error`.
- No secrets are ever passed into `changes` or `metadata`.

Request context helper `src/lib/request-ip.ts`:

- `getClientIp(headers: Headers): string | null` reads headers in the order of
  `TRUSTED_IP_HEADERS` (comma-separated env, default
  `cf-connecting-ip,x-forwarded-for`), returns the first valid IP; for
  `x-forwarded-for` it uses the first address in the list.
- `getRequestContext(headers?: Headers): AuditRequestContext` returns IP,
  `user-agent`, and an optional `x-request-id`.
- Better Auth gets the same header list through
  `advanced.ipAddress.ipAddressHeaders` built from `TRUSTED_IP_HEADERS`.

Production assumption (documented in `docs/development/audit-log.md`): the origin
is reached only through the proxy that overwrites these headers (Cloudflare and/or
Caddy). Direct origin access must be firewalled to the proxy.

## Captured events

### Business mutations (API v1 route handlers)

Instrumented at the route boundary so both dashboard actions and direct API
clients are covered. Each logs `before`/`after` snapshots (redacted) or a
`diffFields` result, with actor from the validated JWT (`id`, `email`, `role`) and
request context from headers.

| Route                                                     | Event                                                       |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| `POST /api/v1/users`                                      | `user.create`                                               |
| `POST /api/v1/users/[id]`                                 | `user.create`                                               |
| `PATCH` / `PUT /api/v1/users/[id]`                        | `user.update` (role/ban changes also set `metadata.fields`) |
| `DELETE /api/v1/users/[id]`                               | `user.delete`                                               |
| `POST /api/v1/users/switch-organization/[orgId]`          | `user.switch_organization`                                  |
| `POST /api/v1/organizations`                              | `organization.create`                                       |
| `PUT /api/v1/organizations/[organizationId]`              | `organization.update`                                       |
| `DELETE /api/v1/organizations/[organizationId]`           | `organization.delete`                                       |
| `POST /api/v1/organizations/[organizationId]/invite`      | `invitation.create`                                         |
| `POST /api/v1/organizations/[organizationId]/invitations` | `invitation.create`                                         |
| `DELETE /api/v1/invitations/[invitationId]`               | `invitation.cancel`                                         |
| `GET /api/accept-invitation/[invitationId]`               | `invitation.accept` (state-changing GET)                    |
| `DELETE /api/v1/members/[memberId]`                       | `member.remove`                                             |
| `POST /api/v1/auth/register`                              | `user.register`                                             |
| `POST /api/v1/auth/reset`                                 | `auth.password_reset_requested`                             |
| `POST /api/v1/auth/new-password`                          | `auth.password_reset_completed`                             |
| `POST /api/v1/auth/logout`                                | `auth.logout`                                               |

Read-only routes (`GET` lists, `POST /api/v1/members/check-access`, health) are
not audited.

For updates and deletes, read the current row before the mutation and pass the
snapshot/diff to `recordAudit`; for creates, pass the created record.

### Authentication and security events (Better Auth hooks)

In `src/lib/auth.ts`:

- `databaseHooks.session.create.after` records `auth.login.success` with
  `session.ipAddress`, `user-agent`, and the sign-in method derived from the
  endpoint path (`ctx.path`):
  - `/sign-in/email` → `password`
  - `/sign-in/social` / `/callback/*` → `google`
  - `/ldap/sign-in` → `ldap`
  - `/two-factor/verify-totp` / `/two-factor/verify-backup-code` → `password+2fa`
  - `/admin/impersonate-user` → `impersonation` (also sets
    `metadata.impersonatedBy`)
- The provisional session created by a 2FA-pending password sign-in is deleted
  immediately after the hook. A session is skipped for login-success
  audit/notification when the path is `/sign-in/email` and the user has
  `twoFactorEnabled`; the session created by the verify endpoint is the real
  login.
- The LDAP plugin calls `ctx.context.setNewSession({ session, user })` so the
  same login-success pipeline handles LDAP.
- `hooks.after` in `src/lib/auth.ts` logs endpoint-specific security events when
  the request succeeded:

  | Endpoint path                                                   | Event                                                |
  | --------------------------------------------------------------- | ---------------------------------------------------- |
  | `/sign-out`                                                     | `auth.logout`                                        |
  | `/sign-up/email`                                                | `user.register`                                      |
  | `/change-password`                                              | `auth.password_changed`                              |
  | `/two-factor/enable`                                            | `auth.2fa_enabled`                                   |
  | `/two-factor/disable`                                           | `auth.2fa_disabled`                                  |
  | `/two-factor/verify-totp`, `/two-factor/verify-backup-code`     | `auth.2fa_verified`                                  |
  | `/update-user`                                                  | `auth.user_updated` (diff name/image only)           |
  | `/delete-user`                                                  | `auth.user_deleted`                                  |
  | `/revoke-session`, `/revoke-sessions`, `/revoke-other-sessions` | `auth.session_revoked`                               |
  | `/admin/update-user`                                            | `auth.admin_user_updated`                            |
  | `/admin/ban-user`, `/admin/unban-user`                          | `auth.admin_ban_changed`                             |
  | `/admin/create-user`, `/admin/remove-user`, `/admin/set-role`   | `auth.admin_user_changed`                            |
  | `/admin/impersonate-user`                                       | `auth.admin_impersonated`                            |
  | `/organization/*` (mutation paths)                              | `organization.*` fallback if hit through Better Auth |

  The actor is the session user when present, otherwise the hook context's
  `newSession.user`.

- Failed logins: wrap the `POST` handler in `src/app/api/auth/[...all]/route.ts`
  and read the response status for authentication paths
  (`/api/auth/sign-in/email`, `/api/auth/ldap/sign-in`,
  `/api/auth/two-factor/verify-*`, `/api/auth/sign-in/social`). On status 400,
  401, 403, or 429, clone the request body (when JSON) to extract the attempted
  `email` (never the password) and record `auth.login_failed` with the status in
  `metadata`. The same logging is added to `POST /api/v1/auth/login` failures.
  Successful logins are recorded once by the session hook, not by the wrapper.

## New-IP login detection and notifications

Runs inside the session-create pipeline after a successful, non-provisional,
non-impersonation login. The decision is a pure helper
`classifyNewIp({ knownIps, ip })` in `src/lib/notifications.ts` returning
`"known" | "first" | "new"`:

- `"known"` when `ip` is already in the user's known IPs;
- `"first"` when the IP is new and the user has no known IPs yet;
- `"new"` when the IP is new and the user already has at least one other known IP.

1. Resolve `ip = session.ipAddress ?? getClientIp(headers)`; if empty, skip the
   new-IP check (the login is still audited).
2. Look up `user_known_ips` by `(user_id, ip)`.
3. If found (`"known"`): update `last_seen_at` and `last_user_agent`.
4. If not found:
   - Insert `(user_id, ip, first_seen_at, last_seen_at, last_user_agent)`.
   - `"first"`: no notification.
   - `"new"`: create a notification:
     - `type = "new_login_ip"`
     - `title = "New sign-in from a new IP address"`
     - `message = "Your account signed in from <ip> (<userAgent>) at <time>."`
     - `data = { ipAddress, userAgent, sessionId, occurredAt }`
   - For `"new"`, if `users.security_alerts_enabled` is true, send the email via
     Resend.
5. Notification insert and email are best-effort: a failure is logged and never
   fails the login. The email send is not awaited on the response path (void with
   a catch).

Email template: `src/components/emails/new-login-alert.tsx` (React Email),
rendered by `sendNewLoginAlertEmail(email, name, details)` in `src/lib/mail.ts`.
Subject: "New sign-in to your account". Body lists IP, device/user-agent, time
(Asia/Jakarta), and advises changing the password if the sign-in was not the
user. The link points to `${NEXT_PUBLIC_APP_URL}/dashboard/notifications`.

## Notification UI and actions

- Server actions in `src/actions/common/notification-action.ts`, authenticated
  with `auth.api.getSession({ headers: await headers() })`:
  - `getNotificationsAction({ limit?: number }): Promise<Notification[]>`
  - `getUnreadNotificationCountAction(): Promise<number>`
  - `markNotificationReadAction(id: string)`
  - `markAllNotificationsReadAction()`
  - All queries filter by the session user's id.
- `src/components/dashboard/sidebar/notification-bell.tsx` (client): bell icon
  with unread badge, dropdown of the latest 5 notifications, link to
  `/dashboard/notifications`. Uses React Query (`useQuery`) with
  `refetchInterval: 30_000` and refetch on focus. Placed in the dashboard header
  next to `ThemeSwitcher` in `src/app/(dashboard)/dashboard/layout.tsx`.
- `/dashboard/notifications` page: server component loading the list, client item
  component with mark-read and mark-all-read buttons, unread styling, relative
  timestamps.
- Settings → Notifications: replace the uncontrolled "Security Alerts" checkbox
  with a client component backed by `updateSecurityAlertsPreferenceAction`
  (`src/actions/common/settings-action.ts`) that updates
  `users.security_alerts_enabled` for the session user and revalidates the
  settings page. The other dummy checkboxes stay unchanged.

## Audit log UI

- `/dashboard/audit-log` page, server-side role check:
  `session.user.role` must be `admin` or `superadmin`, otherwise redirect to
  `/unauthorized`.
- Query module `src/server/audit-logs.ts`:
  `getAuditLogs({ page, size, category, action, actor, target, from, to })`
  returns rows ordered by `created_at desc` plus total count. Search matches
  `actor_email`, `actor_id`, `target_label`, `target_id`, and `event_type`.
- Page reads `searchParams` for filters and pagination (50 rows/page), renders a
  filter form and table with columns: time, actor, category/action, target, IP,
  summary. A row opens a detail dialog showing the redacted `changes` and
  `metadata` JSON.
- No write/update/delete path exists for audit rows.
- Add a sidebar item "Audit Log" (`/dashboard/audit-log`, icon `ScrollText`,
  `requiredRole: [UserRole.SUPERADMIN, UserRole.ADMIN]`) in
  `src/navigation/sidebar/sidebar-items.ts`.

## Error handling

| Situation                       | Behaviour                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------- |
| Audit insert fails              | Log error; the business operation still succeeds                              |
| Notification insert fails       | Log error; login still succeeds                                               |
| Email send fails                | Log error; in-app notification remains                                        |
| IP header missing/unparseable   | Audit/notification stored with `ip_address = null`; new-IP comparison skipped |
| Login failure on auth endpoint  | Audited as `auth.login_failed`; no notification                               |
| Session created for pending 2FA | Not audited as a login and no new-IP check; the verified session is           |
| Impersonation session           | Audited as `auth.admin_impersonated`; no new-IP notification                  |

## Testing and verification

1. Assert-based check `src/scripts/audit-check.ts` (`npm run check:audit`):
   - `redact` hides every sensitive key recursively and leaves normal fields;
   - `diffFields` reports only changed keys with `from`/`to`;
   - `getClientIp` honours header order and rejects invalid values;
   - `classifyNewIp` returns `"first"`, `"known"`, or `"new"` for the three cases.
2. Live checks against the dev server with local LLDAP:
   - Login with `CF-Connecting-IP: 203.0.113.10` → first login: audit
     `auth.login.success`, no notification.
   - Login with `CF-Connecting-IP: 203.0.113.11` → notification row
     `new_login_ip` created and email attempted.
   - Re-login from `.10` → no new notification.
   - Wrong password → audit `auth.login_failed`, no notification.
   - Run user create/update/delete and organization update through API v1 →
     audit rows contain actor, target, redacted changes.
3. UI: bell shows unread count; notifications page marks read; `/dashboard/audit-log`
   is reachable by admin and redirects a normal user; filters and detail dialog
   render redacted data.
4. `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Out of scope

- Geo-location or ISP lookup for IP addresses.
- Real-time push/websocket notifications.
- CSV/XLSX export of audit logs.
- Per-user audit history page.
- Automatic audit retention/cleanup.
- PostgreSQL trigger-based capture.
- Fraud scoring or automatic account lock on new IP.
- Notification preferences other than the security-alert email toggle.
