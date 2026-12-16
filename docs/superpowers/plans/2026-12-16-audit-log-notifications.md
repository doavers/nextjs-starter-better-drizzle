# Audit Log & Security Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record every user-initiated data change and security event in an append-only audit log, and notify users in-app and by email when a successful login comes from a never-seen IP.

**Architecture:** Replace the unused legacy `audit_logs` table with a rich audit schema, add `notifications` and `user_known_ips` tables, and write through a best-effort `recordAudit` service from API v1 mutation routes and a Better Auth after-hook plugin. A new-IP handler runs after real login sessions, writes a notification, and sends a Resend email. Dashboard pages/actions expose notifications to users and the audit log to admins.

**Tech Stack:** Next.js 16.5.1, Better Auth 1.7.30, Drizzle ORM, PostgreSQL, React Email + Resend, TanStack React Query, next-intl.

## Global Constraints

- Audit rows are append-only: no API/action updates or deletes audit records.
- Never write passwords, tokens, secrets, backup codes, or auth headers into audit `changes`/`metadata` or logs.
- `recordAudit` and notification/email failures must never fail the business operation or login.
- `TRUSTED_IP_HEADERS` defaults to `cf-connecting-ip,x-forwarded-for`; Better Auth and the audit helpers must share the same header order.
- Audit page access: `admin` and `superadmin` only; notifications are always scoped to the session user.
- New-IP rules: notify only on a successful non-provisional, non-impersonation login from an IP not in `user_known_ips` when the user already has at least one known IP.
- Commits use `type: Subject` with a capital subject, no `(scope)`, and no attribution trailers.
- Do not read or modify `.env` / `.env.example`; the owner manages them.
- Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` before declaring the work complete.

---

### Task 1: Database schema and migration

**Files:**

- Modify: `src/db/schema.audit-log.ts`
- Create: `src/db/schema.notifications.ts`
- Modify: `src/db/schema.main.ts`
- Modify: `src/db/schema.ts`
- Modify: `src/db/index.ts`
- Generate: `drizzle/0006_*.sql` + `drizzle/meta/*`

**Interfaces:**

- Produces: tables `audit_logs`, `notifications`, `user_known_ips`, and column `users.security_alerts_enabled`.

- [ ] **Step 1: Replace `src/db/schema.audit-log.ts`**

```ts
import { jsonb, index, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    eventType: text("event_type").notNull(),
    category: text("category").notNull(),
    action: text("action").notNull(),
    actorId: text("actor_id"),
    actorEmail: text("actor_email"),
    actorRole: text("actor_role"),
    targetType: text("target_type"),
    targetId: text("target_id"),
    targetLabel: text("target_label"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    requestId: text("request_id"),
    changes: jsonb("changes").$type<Record<string, unknown>>(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_actor_id_idx").on(table.actorId),
    index("audit_logs_target_idx").on(table.targetType, table.targetId),
    index("audit_logs_event_type_idx").on(table.eventType),
    index("audit_logs_category_idx").on(table.category),
  ],
);
```

- [ ] **Step 2: Create `src/db/schema.notifications.ts`**

```ts
import { index, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

import { users } from "./schema.main";

export const notifications = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>(),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("notifications_user_created_idx").on(table.userId, table.createdAt),
    index("notifications_user_read_idx").on(table.userId, table.readAt),
  ],
);

export const userKnownIps = pgTable(
  "user_known_ips",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ipAddress: text("ip_address").notNull(),
    firstSeenAt: timestamp("first_seen_at").defaultNow().notNull(),
    lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
    lastUserAgent: text("last_user_agent"),
  },
  (table) => [uniqueIndex("user_known_ips_user_ip_idx").on(table.userId, table.ipAddress)],
);
```

- [ ] **Step 3: Add the user preference column**

In `src/db/schema.main.ts`, add to the `users` table after `twoFactorEnabled`:

```ts
  securityAlertsEnabled: boolean("security_alerts_enabled").default(true).notNull(),
```

- [ ] **Step 4: Export the new schema module**

In both `src/db/schema.ts` and `src/db/index.ts`, add:

```ts
export * from "./schema.notifications";
```

- [ ] **Step 5: Generate the migration**

```bash
npm run db:generate
```

Inspect the generated SQL. Expected: `audit_logs` altered/dropped-and-recreated with the new columns and indexes, `notifications` and `user_known_ips` created, `users.security_alerts_enabled` added. If drizzle prompts, choose the create/alter path that leaves an empty `audit_logs` table with the new shape.

- [ ] **Step 6: Apply and verify**

```bash
npm run db:migrate
```

Then verify with the local Postgres container (database `doavers_db`; use the role configured for the app if `postgres` is unavailable):

```bash
docker exec postgresql-postgres-1 psql -U postgres -d doavers_db -c "\d audit_logs"
docker exec postgresql-postgres-1 psql -U postgres -d doavers_db -c "\d notifications"
docker exec postgresql-postgres-1 psql -U postgres -d doavers_db -c "\d user_known_ips"
```

Expected: tables exist with the columns above.

- [ ] **Step 7: Commit**

```bash
git add src/db drizzle
git commit -m "feat: Add audit and notification schema"
```

---

### Task 2: IP helper, audit utilities, and audit service

**Files:**

- Create: `src/lib/request-ip.ts`
- Create: `src/lib/audit-utils.ts`
- Create: `src/lib/audit.ts`
- Create: `src/scripts/audit-check.ts`
- Modify: `package.json`

**Interfaces:**

- Produces:
  - `getTrustedIpHeaders(): string[]`
  - `getClientIp(headers: Headers): string | null`
  - `getRequestContext(headers: Headers): AuditRequestContext`
  - `redact(value: unknown): unknown`
  - `diffFields(before, after, fields?): Record<string, { from: unknown; to: unknown }>`
  - `recordAudit(input): Promise<void>`
  - npm script `check:audit`

- [ ] **Step 1: Create `src/lib/request-ip.ts`**

```ts
import { isIP } from "node:net";

export type AuditRequestContext = {
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
};

const DEFAULT_IP_HEADERS = "cf-connecting-ip,x-forwarded-for";

export const getTrustedIpHeaders = (): string[] =>
  (process.env.TRUSTED_IP_HEADERS ?? DEFAULT_IP_HEADERS)
    .split(",")
    .map((header) => header.trim().toLowerCase())
    .filter((header) => header.length > 0);

export const isValidIp = (value: string): boolean => isIP(value.trim()) !== 0;

export const getClientIp = (headers: Headers): string | null => {
  for (const name of getTrustedIpHeaders()) {
    const raw = headers.get(name);
    if (!raw) continue;
    const candidate = raw.split(",")[0]?.trim() ?? "";
    if (isValidIp(candidate)) return candidate;
  }
  return null;
};

export const getRequestContext = (headers: Headers): AuditRequestContext => ({
  ipAddress: getClientIp(headers),
  userAgent: headers.get("user-agent"),
  requestId: headers.get("x-request-id"),
});
```

- [ ] **Step 2: Create `src/lib/audit-utils.ts`**

```ts
const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "secret",
  "backupcodes",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "twofactorsecret",
  "apikey",
  "authorization",
  "cookie",
]);

export const redact = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      result[key] = SENSITIVE_KEYS.has(key.toLowerCase()) ? "[REDACTED]" : redact(nested);
    }
    return result;
  }
  return value;
};

export const diffFields = (
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  fields?: string[],
): Record<string, { from: unknown; to: unknown }> => {
  const keys = fields ?? Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of keys) {
    const from = before[key] ?? null;
    const to = after[key] ?? null;
    if (JSON.stringify(from) !== JSON.stringify(to)) {
      changes[key] = { from, to };
    }
  }
  return changes;
};
```

- [ ] **Step 3: Create `src/lib/audit.ts`**

```ts
import { db } from "@/db/drizzle";
import { auditLogs } from "@/db/schema";
import { redact } from "@/lib/audit-utils";
import logger from "@/lib/logger";
import type { AuditRequestContext } from "@/lib/request-ip";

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

export type AuditInput = {
  eventType: string;
  category: AuditCategory;
  action: string;
  actor?: AuditActor;
  target?: AuditTarget;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  context?: AuditRequestContext;
};

export const recordAudit = async (input: AuditInput): Promise<void> => {
  try {
    await db.insert(auditLogs).values({
      eventType: input.eventType,
      category: input.category,
      action: input.action,
      actorId: input.actor?.id ?? null,
      actorEmail: input.actor?.email ?? null,
      actorRole: input.actor?.role ?? null,
      targetType: input.target?.type ?? null,
      targetId: input.target?.id ?? null,
      targetLabel: input.target?.label ?? null,
      ipAddress: input.context?.ipAddress ?? null,
      userAgent: input.context?.userAgent ?? null,
      requestId: input.context?.requestId ?? null,
      changes: input.changes ? (redact(input.changes) as Record<string, unknown>) : null,
      metadata: input.metadata ? (redact(input.metadata) as Record<string, unknown>) : null,
    });
  } catch (error) {
    logger.error("audit.recordAudit failed", {
      additionalInfo: {
        eventType: input.eventType,
        error: error instanceof Error ? error.message : String(error),
      },
    });
  }
};
```

- [ ] **Step 4: Create `src/scripts/audit-check.ts`**

```ts
import { strict as assert } from "node:assert";

import { diffFields, redact } from "../lib/audit-utils";
import { getClientIp } from "../lib/request-ip";

const main = async () => {
  const redacted = redact({
    name: "Fyan",
    password: "secret",
    nested: { token: "abc", keep: 1 },
    list: [{ refreshToken: "x" }],
  }) as Record<string, unknown>;
  assert.equal(redacted.name, "Fyan");
  assert.equal(redacted.password, "[REDACTED]");
  assert.deepEqual(redacted.nested, { token: "[REDACTED]", keep: 1 });
  assert.deepEqual(redacted.list, [{ refreshToken: "[REDACTED]" }]);

  const diff = diffFields({ name: "A", role: "user", banned: false }, { name: "B", role: "user", banned: true });
  assert.deepEqual(diff, {
    name: { from: "A", to: "B" },
    banned: { from: false, to: true },
  });

  const cf = new Headers({ "cf-connecting-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.1" });
  assert.equal(getClientIp(cf), "203.0.113.10");

  const xff = new Headers({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" });
  assert.equal(getClientIp(xff), "198.51.100.7");

  const invalid = new Headers({ "x-forwarded-for": "not-an-ip" });
  assert.equal(getClientIp(invalid), null);

  console.log("audit checks passed");
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

- [ ] **Step 5: Add the npm script**

In `package.json` scripts, add:

```json
    "check:audit": "ts-node --compiler-options '{\"module\":\"commonjs\"}' src/scripts/audit-check.ts",
```

- [ ] **Step 6: Run the check and type-check**

```bash
npm run check:audit
npx tsc --noEmit
```

Expected: `audit checks passed` and no TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add src/lib/request-ip.ts src/lib/audit-utils.ts src/lib/audit.ts src/scripts/audit-check.ts package.json
git commit -m "feat: Add audit service and IP helpers"
```

---

### Task 3: Notification core and email

**Files:**

- Create: `src/lib/notification-utils.ts`
- Create: `src/components/emails/new-login-alert.tsx`
- Modify: `src/lib/mail.ts`
- Create: `src/lib/notifications.ts`
- Modify: `src/scripts/audit-check.ts`

**Interfaces:**

- Consumes: `db`, `notifications`, `userKnownIps`, `users`, `sendNewLoginAlertEmail`.
- Produces:
  - `classifyNewIp({ knownIps, ip }): "known" | "first" | "new"`
  - `handleNewLoginIp({ userId, sessionId, ipAddress, userAgent, occurredAt }): Promise<void>`

- [ ] **Step 1: Create `src/lib/notification-utils.ts`**

```ts
export type NewIpDecision = "known" | "first" | "new";

export const classifyNewIp = ({ knownIps, ip }: { knownIps: string[]; ip: string }): NewIpDecision => {
  if (knownIps.includes(ip)) return "known";
  return knownIps.length === 0 ? "first" : "new";
};
```

- [ ] **Step 2: Create the email template**

`src/components/emails/new-login-alert.tsx`:

```tsx
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";

interface NewLoginAlertEmailProps {
  username: string;
  email: string;
  ipAddress: string;
  userAgent: string;
  time: string;
  notificationsUrl: string;
}

const NewLoginAlertEmail = (props: NewLoginAlertEmailProps) => {
  const { username, email, ipAddress, userAgent, time, notificationsUrl } = props;

  return (
    <Html lang="en" dir="ltr">
      <Tailwind>
        <Head />
        <Preview>New sign-in to your account from {ipAddress}</Preview>
        <Body className="bg-gray-100 py-[40px] font-sans">
          <Container className="mx-auto max-w-[600px] rounded-[8px] bg-white p-[40px] shadow-sm">
            <Section className="mb-[24px]">
              <Heading className="m-0 mb-[8px] text-[24px] font-bold text-gray-900">
                New sign-in to your account
              </Heading>
              <Text className="m-0 text-[16px] text-gray-600">Hello, {username}</Text>
            </Section>

            <Section className="mb-[24px]">
              <Text className="m-0 mb-[12px] text-[16px] leading-[24px] text-gray-700">
                Your account <strong>{email}</strong> was signed in from an IP address we have not seen before.
              </Text>
              <Text className="m-0 mb-[8px] text-[14px] leading-[20px] text-gray-700">
                <strong>IP address:</strong> {ipAddress}
              </Text>
              <Text className="m-0 mb-[8px] text-[14px] leading-[20px] text-gray-700">
                <strong>Device:</strong> {userAgent || "Unknown"}
              </Text>
              <Text className="m-0 text-[14px] leading-[20px] text-gray-700">
                <strong>Time:</strong> {time}
              </Text>
            </Section>

            <Section className="mb-[24px] rounded-[8px] bg-gray-50 p-[20px]">
              <Text className="m-0 text-[14px] leading-[20px] text-gray-600">
                If this was you, no further action is needed. If this was not you, change your password immediately and
                review your active sessions.
              </Text>
            </Section>

            <Section className="text-center">
              <Button
                href={notificationsUrl}
                className="box-border inline-block rounded-[8px] bg-blue-600 px-[32px] py-[14px] text-[16px] font-semibold text-white no-underline"
              >
                View notifications
              </Button>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default NewLoginAlertEmail;
```

- [ ] **Step 3: Add the sender to `src/lib/mail.ts`**

Add the import at the top:

```ts
import NewLoginAlertEmail from "@/components/emails/new-login-alert";
```

Append the export:

```ts
export const sendNewLoginAlertEmail = async (
  email: string,
  username: string,
  details: { ipAddress: string; userAgent: string | null; occurredAt: Date },
) => {
  const time = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "long",
    timeZone: "Asia/Jakarta",
  }).format(details.occurredAt);

  await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "onboarding@resend.dev",
    to: [email],
    subject: "New sign-in to your account",
    react: NewLoginAlertEmail({
      username,
      email,
      ipAddress: details.ipAddress,
      userAgent: details.userAgent ?? "Unknown",
      time,
      notificationsUrl: `${domain}/dashboard/notifications`,
    }),
  });
};
```

- [ ] **Step 4: Create `src/lib/notifications.ts`**

```ts
import { createId } from "@paralleldrive/cuid2";
import { and, eq } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { notifications, userKnownIps, users } from "@/db/schema";
import logger from "@/lib/logger";
import { sendNewLoginAlertEmail } from "@/lib/mail";
import { classifyNewIp } from "@/lib/notification-utils";

type NewLoginInput = {
  userId: string;
  sessionId: string;
  ipAddress: string | null;
  userAgent: string | null;
  occurredAt: Date;
};

export const handleNewLoginIp = async (input: NewLoginInput): Promise<void> => {
  const { userId, sessionId, ipAddress, userAgent, occurredAt } = input;
  if (!ipAddress) return;

  try {
    const known = await db
      .select({ ipAddress: userKnownIps.ipAddress })
      .from(userKnownIps)
      .where(eq(userKnownIps.userId, userId));

    const knownIps = known.map((row) => row.ipAddress);
    const decision = classifyNewIp({ knownIps, ip: ipAddress });
    const now = new Date();

    if (decision === "known") {
      await db
        .update(userKnownIps)
        .set({ lastSeenAt: now, lastUserAgent: userAgent ?? null })
        .where(and(eq(userKnownIps.userId, userId), eq(userKnownIps.ipAddress, ipAddress)));
      return;
    }

    const inserted = await db
      .insert(userKnownIps)
      .values({
        id: createId(),
        userId,
        ipAddress,
        firstSeenAt: now,
        lastSeenAt: now,
        lastUserAgent: userAgent ?? null,
      })
      .onConflictDoNothing()
      .returning({ id: userKnownIps.id });

    if (inserted.length === 0) {
      await db
        .update(userKnownIps)
        .set({ lastSeenAt: now, lastUserAgent: userAgent ?? null })
        .where(and(eq(userKnownIps.userId, userId), eq(userKnownIps.ipAddress, ipAddress)));
      return;
    }

    if (decision === "first") return;

    const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!user) return;

    const time = new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "long",
      timeZone: "Asia/Jakarta",
    }).format(occurredAt);

    const title = "New sign-in from a new IP address";
    const message = `Your account signed in from ${ipAddress}${userAgent ? ` (${userAgent})` : ""} at ${time}.`;

    await db.insert(notifications).values({
      id: createId(),
      userId,
      type: "new_login_ip",
      title,
      message,
      data: {
        ipAddress,
        userAgent: userAgent ?? null,
        sessionId,
        occurredAt: occurredAt.toISOString(),
      },
    });

    if (user.securityAlertsEnabled) {
      void sendNewLoginAlertEmail(user.email, user.name, {
        ipAddress,
        userAgent,
        occurredAt,
      }).catch((error) => {
        logger.error("notifications.sendNewLoginAlertEmail failed", {
          additionalInfo: { error: error instanceof Error ? error.message : String(error) },
        });
      });
    }
  } catch (error) {
    logger.error("notifications.handleNewLoginIp failed", {
      additionalInfo: { error: error instanceof Error ? error.message : String(error) },
    });
  }
};
```

- [ ] **Step 5: Extend the check script**

In `src/scripts/audit-check.ts`, add the import:

```ts
import { classifyNewIp } from "../lib/notification-utils";
```

Before `console.log("audit checks passed");`, add:

```ts
assert.equal(classifyNewIp({ knownIps: [], ip: "203.0.113.10" }), "first");
assert.equal(classifyNewIp({ knownIps: ["203.0.113.10"], ip: "203.0.113.10" }), "known");
assert.equal(classifyNewIp({ knownIps: ["203.0.113.10"], ip: "203.0.113.11" }), "new");
```

- [ ] **Step 6: Verify**

```bash
npm run check:audit
npx tsc --noEmit
```

Expected: `audit checks passed`, no TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add src/lib/notification-utils.ts src/components/emails/new-login-alert.tsx src/lib/mail.ts src/lib/notifications.ts src/scripts/audit-check.ts
git commit -m "feat: Add new-IP login notifications"
```

---

### Task 4: API audit helpers and user/auth route instrumentation

**Files:**

- Create: `src/lib/audit-actors.ts`
- Create: `src/lib/audit-api.ts`
- Modify: `src/app/api/v1/users/route.ts`
- Modify: `src/app/api/v1/users/[id]/route.ts`
- Modify: `src/app/api/v1/users/switch-organization/[orgId]/route.ts`
- Modify: `src/app/api/v1/auth/reset/route.ts`
- Modify: `src/app/api/v1/auth/new-password/route.ts`
- Modify: `src/app/api/v1/auth/logout/route.ts`

**Interfaces:**

- Produces:
  - `actorFromJwt(jwtData): AuditActor`
  - `actorFromSession(session): AuditActor`
  - `auditApiAction({ jwtData, request, eventType, category, action, target, changes, metadata }): Promise<void>`

- [ ] **Step 1: Create `src/lib/audit-actors.ts`**

```ts
import type { AuditActor } from "@/lib/audit";

export const actorFromJwt = (jwtData: unknown): AuditActor => {
  const data = (jwtData ?? {}) as { id?: unknown; sub?: unknown; email?: unknown; role?: unknown };
  return {
    id: typeof data.id === "string" ? data.id : typeof data.sub === "string" ? data.sub : null,
    email: typeof data.email === "string" ? data.email : null,
    role: typeof data.role === "string" ? data.role : null,
  };
};

export const actorFromSession = (
  session: { user?: { id?: string; email?: string; role?: string | null } } | null,
): AuditActor => ({
  id: session?.user?.id ?? null,
  email: session?.user?.email ?? null,
  role: session?.user?.role ?? null,
});
```

- [ ] **Step 2: Create `src/lib/audit-api.ts`**

```ts
import type { AuditCategory, AuditTarget } from "@/lib/audit";
import { recordAudit } from "@/lib/audit";
import { actorFromJwt } from "@/lib/audit-actors";
import { getRequestContext } from "@/lib/request-ip";

export const auditApiAction = async (input: {
  jwtData: unknown;
  request: Request;
  eventType: string;
  category: AuditCategory;
  action: string;
  target?: AuditTarget;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}): Promise<void> => {
  await recordAudit({
    eventType: input.eventType,
    category: input.category,
    action: input.action,
    actor: actorFromJwt(input.jwtData),
    target: input.target,
    changes: input.changes,
    metadata: input.metadata,
    context: getRequestContext(input.request.headers),
  });
};
```

- [ ] **Step 3: Instrument `src/app/api/v1/users/route.ts` (POST)**

Add imports:

```ts
import { auditApiAction } from "@/lib/audit-api";
```

After `if (!result.success) { ... }` and before the response, add:

```ts
const createdUser = (result.data as { user?: { id?: string; email?: string; name?: string } } | null)?.user;
await auditApiAction({
  jwtData,
  request,
  eventType: "user.create",
  category: "user",
  action: "create",
  target: { type: "user", id: createdUser?.id ?? null, label: createdUser?.email ?? email },
  changes: {
    after: { email, name: username, role: "user" },
  },
});
```

- [ ] **Step 4: Instrument `src/app/api/v1/users/[id]/route.ts`**

Add imports:

```ts
import { diffFields } from "@/lib/audit-utils";
import { auditApiAction } from "@/lib/audit-api";
```

For `POST` (create), after the `result.success` check add:

```ts
const createdUser = (result.data as { user?: { id?: string; email?: string; name?: string } } | null)?.user;
await auditApiAction({
  jwtData,
  request,
  eventType: "user.create",
  category: "user",
  action: "create",
  target: { type: "user", id: createdUser?.id ?? id, label: createdUser?.email ?? email },
  changes: { after: { email, name: username, role: role ?? "user" } },
});
```

For `PATCH`, before `const updatedUser = await updateUserById(id, updateData);` add:

```ts
const beforeUser = await getUserById(id);
```

After the update add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "user.update",
  category: "user",
  action: "update",
  target: { type: "user", id, label: updatedUser?.email ?? beforeUser?.email ?? id },
  changes: diffFields(
    {
      name: beforeUser?.name ?? null,
      email: beforeUser?.email ?? null,
      role: beforeUser?.role ?? null,
      banned: beforeUser?.banned ?? null,
      banExpires: beforeUser?.banExpires ?? null,
    },
    {
      name: updatedUser?.name ?? null,
      email: updatedUser?.email ?? null,
      role: updatedUser?.role ?? null,
      banned: updatedUser?.banned ?? null,
      banExpires: updatedUser?.banExpires ?? null,
    },
  ),
});
```

For `PUT`, before `const updateData = ...` add:

```ts
const beforeUser = await getUserById(id);
```

After `const updatedUser = await updateUserById(id, updateData);` add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "user.update",
  category: "user",
  action: "update",
  target: { type: "user", id, label: updatedUser?.email ?? beforeUser?.email ?? id },
  changes: diffFields(
    {
      name: beforeUser?.name ?? null,
      email: beforeUser?.email ?? null,
      role: beforeUser?.role ?? null,
      banned: beforeUser?.banned ?? null,
      banExpires: beforeUser?.banExpires ?? null,
    },
    {
      name: username ?? null,
      email: email ?? null,
      role: role ?? null,
      banned: banned ?? null,
      banExpires: banExpires ?? null,
    },
  ),
});
```

For `DELETE`, before `const user = await deleteUserById(id);` add:

```ts
const beforeUser = await getUserById(id);
```

After the delete add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "user.delete",
  category: "user",
  action: "delete",
  target: { type: "user", id, label: beforeUser?.email ?? id },
  changes: {
    before: { email: beforeUser?.email ?? null, name: beforeUser?.name ?? null, role: beforeUser?.role ?? null },
  },
});
```

- [ ] **Step 5: Instrument `src/app/api/v1/users/switch-organization/[orgId]/route.ts`**

Add imports:

```ts
import { auditApiAction } from "@/lib/audit-api";
```

After the organization switch succeeds (before returning the successful response), add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "user.switch_organization",
  category: "user",
  action: "switch_organization",
  target: { type: "organization", id: orgId },
  metadata: { organizationId: orgId },
});
```

Use the route's actual validated JWT variable name in place of `jwtData`.

- [ ] **Step 6: Instrument the auth API routes**

`src/app/api/v1/auth/register/route.ts` is not instrumented directly: `signUp` calls `auth.api.signUpEmail`, and the Better Auth audit plugin records `user.register` once the plugin is registered in Task 6 (with request headers passed by Task 6 Step 5).

`src/app/api/v1/auth/reset/route.ts`: add imports; after `auth.api.requestPasswordReset(...)` succeeds, add:

```ts
await recordAudit({
  eventType: "auth.password_reset_requested",
  category: "auth",
  action: "password_reset_requested",
  actor: { id: existingUser.id, email: existingUser.email, role: existingUser.role },
  target: { type: "user", id: existingUser.id, label: existingUser.email },
  context: getRequestContext(request.headers),
});
```

Also pass `headers: await headers()` to `auth.api.requestPasswordReset({ body: {...} })` so the auth hook sees the request IP.

`src/app/api/v1/auth/new-password/route.ts`: add imports; after `data.status` is true, add:

```ts
await recordAudit({
  eventType: "auth.password_reset_completed",
  category: "auth",
  action: "password_reset_completed",
  context: getRequestContext(request.headers),
});
```

`src/app/api/v1/auth/logout/route.ts`: add `recordAudit`, `actorFromSession`, `getRequestContext`, and `auth` imports; before clearing cookies read the session:

```ts
const session = await auth.api.getSession({ headers: headersList });
const actor = actorFromSession(session);
```

After clearing the cookies, add:

```ts
await recordAudit({
  eventType: "auth.logout",
  category: "auth",
  action: "logout",
  actor,
  context: getRequestContext(request.headers),
});
```

- [ ] **Step 7: Type-check and commit**

```bash
npx tsc --noEmit
git add src/lib/audit-actors.ts src/lib/audit-api.ts src/app/api/v1/users src/app/api/v1/auth
git commit -m "feat: Audit user and auth API mutations"
```

---

### Task 5: Instrument organization, member, and invitation routes

**Files:**

- Modify: `src/app/api/v1/organizations/route.ts`
- Modify: `src/app/api/v1/organizations/[organizationId]/route.ts`
- Modify: `src/app/api/v1/organizations/[organizationId]/invite/route.ts`
- Modify: `src/app/api/v1/organizations/[organizationId]/invitations/route.ts`
- Modify: `src/app/api/v1/invitations/[invitationId]/route.ts`
- Modify: `src/app/api/v1/members/[memberId]/route.ts`
- Modify: `src/app/api/accept-invitation/[invitationId]/route.ts`

**Interfaces:**

- Consumes: `auditApiAction`, `diffFields`, `actorFromSession`, `recordAudit`, `getRequestContext`.

- [ ] **Step 1: Add audit imports to each route**

Each route imports:

```ts
import { auditApiAction } from "@/lib/audit-api";
import { diffFields } from "@/lib/audit-utils";
```

Routes that use session rather than JWT (`accept-invitation`) import:

```ts
import { actorFromSession } from "@/lib/audit-actors";
import { recordAudit } from "@/lib/audit";
import { getRequestContext } from "@/lib/request-ip";
import { auth } from "@/lib/auth";
```

- [ ] **Step 2: Organizations create (`src/app/api/v1/organizations/route.ts`, POST)**

After the insert succeeds and the new organization is available (`newOrganization` / inserted row), add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "organization.create",
  category: "organization",
  action: "create",
  target: { type: "organization", id: newOrganization.id, label: newOrganization.name },
  changes: { after: { name: newOrganization.name, slug: newOrganization.slug } },
});
```

- [ ] **Step 3: Organizations update/delete (`src/app/api/v1/organizations/[organizationId]/route.ts`)**

For `PUT`, before the update add:

```ts
const beforeOrganization = await db.query.organizations.findFirst({
  where: eq(organizations.id, organizationId),
});
```

After the update add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "organization.update",
  category: "organization",
  action: "update",
  target: { type: "organization", id: organizationId, label: body.name ?? beforeOrganization?.name ?? organizationId },
  changes: diffFields(
    {
      name: beforeOrganization?.name ?? null,
      slug: beforeOrganization?.slug ?? null,
      logo: beforeOrganization?.logo ?? null,
    },
    {
      name: body.name ?? beforeOrganization?.name ?? null,
      slug: body.slug ?? beforeOrganization?.slug ?? null,
      logo: body.logo ?? beforeOrganization?.logo ?? null,
    },
  ),
});
```

For `DELETE`, before the delete add the same `beforeOrganization` lookup. After the delete add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "organization.delete",
  category: "organization",
  action: "delete",
  target: { type: "organization", id: organizationId, label: beforeOrganization?.name ?? organizationId },
  changes: { before: { name: beforeOrganization?.name ?? null, slug: beforeOrganization?.slug ?? null } },
});
```

Use the route's actual JWT variable name if it differs from `jwtData`.

- [ ] **Step 4: Invitation create (`invite/route.ts` and `invitations/route.ts`)**

After the invitation insert succeeds, in each route add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "invitation.create",
  category: "invitation",
  action: "create",
  target: { type: "invitation", id: createdInvitation.id, label: createdInvitation.email },
  changes: { after: { email: createdInvitation.email, role: createdInvitation.role } },
});
```

Use the inserted row's variable name from each route.

- [ ] **Step 5: Invitation cancel (`src/app/api/v1/invitations/[invitationId]/route.ts`, DELETE)**

Before the status update add:

```ts
const beforeInvitation = await db.query.invitations.findFirst({
  where: eq(invitations.id, invitationId),
});
```

After the update add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "invitation.cancel",
  category: "invitation",
  action: "cancel",
  target: { type: "invitation", id: invitationId, label: beforeInvitation?.email ?? invitationId },
  changes: { status: { from: beforeInvitation?.status ?? "pending", to: "cancelled" } },
});
```

- [ ] **Step 6: Member removal (`src/app/api/v1/members/[memberId]/route.ts`, DELETE)**

Before `deleteMemberById` / the delete add:

```ts
const beforeMember = await db.query.members.findFirst({ where: eq(members.id, memberId) });
```

After the delete add:

```ts
await auditApiAction({
  jwtData,
  request,
  eventType: "member.remove",
  category: "member",
  action: "delete",
  target: { type: "member", id: memberId, label: beforeMember?.userId ?? memberId },
  metadata: { organizationId: beforeMember?.organizationId ?? null, userId: beforeMember?.userId ?? null },
});
```

- [ ] **Step 7: Invitation acceptance (`src/app/api/accept-invitation/[invitationId]/route.ts`, GET)**

Resolve the accepting user session at the start:

```ts
const session = await auth.api.getSession({ headers: await headers() });
```

After the invitation is accepted and membership created, add:

```ts
await recordAudit({
  eventType: "invitation.accept",
  category: "invitation",
  action: "accept",
  actor: actorFromSession(session),
  target: { type: "invitation", id: invitationId, label: invitation?.email ?? invitationId },
  metadata: { organizationId: invitation?.organizationId ?? null },
  context: getRequestContext(request.headers),
});
```

Use the route's existing invitation variable name. If the route marks the invitation accepted before redirecting, place the call immediately after that update.

- [ ] **Step 8: Type-check and commit**

```bash
npx tsc --noEmit
git add src/app/api/v1/organizations src/app/api/v1/invitations src/app/api/v1/members src/app/api/accept-invitation
git commit -m "feat: Audit organization and invitation mutations"
```

---

### Task 6: Better Auth audit plugin, IP config, and failed-login capture

**Files:**

- Create: `src/lib/auth/audit-plugin.ts`
- Create: `src/lib/auth/login-failure-audit.ts`
- Modify: `src/lib/auth.ts`
- Modify: `src/app/api/auth/[...all]/route.ts`
- Modify: `src/app/api/v1/auth/login/route.ts`
- Modify: `src/server/users.ts`

**Interfaces:**

- Consumes: `recordAudit`, `handleNewLoginIp`, `getRequestContext`, `getTrustedIpHeaders`.
- Produces: `auditPlugin()`, `handleAuthPost(request, handler)`, login-success audit + new-IP notifications, security event audit, failed-login audit.

- [ ] **Step 1: Create `src/lib/auth/login-failure-audit.ts`**

```ts
import { recordAudit } from "@/lib/audit";
import { getRequestContext } from "@/lib/request-ip";

const LOGIN_PATHS = new Set([
  "/sign-in/email",
  "/ldap/sign-in",
  "/sign-in/social",
  "/two-factor/verify-totp",
  "/two-factor/verify-backup-code",
]);

const FAILURE_STATUSES = new Set([400, 401, 403, 429]);

export const handleAuthPost = async (
  request: Request,
  handler: (request: Request) => Promise<Response>,
): Promise<Response> => {
  const url = new URL(request.url);
  const path = url.pathname.startsWith("/api/auth") ? url.pathname.slice("/api/auth".length) : url.pathname;
  const isLogin = LOGIN_PATHS.has(path) || path.startsWith("/two-factor/verify-");

  let attemptedEmail: string | null = null;
  if (isLogin) {
    try {
      const body = (await request.clone().json()) as { email?: unknown };
      if (typeof body?.email === "string") attemptedEmail = body.email;
    } catch {
      attemptedEmail = null;
    }
  }

  const response = await handler(request);

  if (isLogin && FAILURE_STATUSES.has(response.status)) {
    await recordAudit({
      eventType: "auth.login.failed",
      category: "auth",
      action: "login_failed",
      actor: attemptedEmail ? { email: attemptedEmail } : undefined,
      target: attemptedEmail ? { type: "user", label: attemptedEmail } : undefined,
      metadata: { path, status: response.status },
      context: getRequestContext(request.headers),
    });
  }

  return response;
};
```

- [ ] **Step 2: Wire the wrapper in `src/app/api/auth/[...all]/route.ts`**

```ts
import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/auth";
import { handleAuthPost } from "@/lib/auth/login-failure-audit";

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(request: Request) {
  return handleAuthPost(request, handlers.POST);
}
```

- [ ] **Step 3: Create `src/lib/auth/audit-plugin.ts`**

```ts
import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";

import { recordAudit, type AuditCategory } from "@/lib/audit";
import { handleNewLoginIp } from "@/lib/notifications";
import { getRequestContext } from "@/lib/request-ip";

const LOGIN_PATHS: Record<string, string> = {
  "/sign-in/email": "password",
  "/sign-in/social": "google",
  "/ldap/sign-in": "ldap",
  "/two-factor/verify-totp": "password+2fa",
  "/two-factor/verify-backup-code": "password+2fa",
};

const SECURITY_EVENTS: Record<string, { eventType: string; category: AuditCategory; action: string }> = {
  "/sign-out": { eventType: "auth.logout", category: "auth", action: "logout" },
  "/sign-up/email": { eventType: "user.register", category: "user", action: "create" },
  "/change-password": { eventType: "auth.password_changed", category: "auth", action: "password_change" },
  "/two-factor/enable": { eventType: "auth.2fa_enabled", category: "security", action: "enable" },
  "/two-factor/disable": { eventType: "auth.2fa_disabled", category: "security", action: "disable" },
  "/two-factor/verify-totp": { eventType: "auth.2fa_verified", category: "security", action: "verify" },
  "/two-factor/verify-backup-code": { eventType: "auth.2fa_verified", category: "security", action: "verify" },
  "/update-user": { eventType: "auth.user_updated", category: "user", action: "update" },
  "/delete-user": { eventType: "auth.user_deleted", category: "user", action: "delete" },
  "/revoke-session": { eventType: "auth.session_revoked", category: "security", action: "revoke" },
  "/revoke-sessions": { eventType: "auth.session_revoked", category: "security", action: "revoke" },
  "/revoke-other-sessions": { eventType: "auth.session_revoked", category: "security", action: "revoke" },
  "/admin/update-user": { eventType: "auth.admin_user_updated", category: "security", action: "update" },
  "/admin/ban-user": { eventType: "auth.admin_ban_changed", category: "security", action: "ban" },
  "/admin/unban-user": { eventType: "auth.admin_ban_changed", category: "security", action: "unban" },
  "/admin/create-user": { eventType: "auth.admin_user_changed", category: "security", action: "create" },
  "/admin/remove-user": { eventType: "auth.admin_user_changed", category: "security", action: "remove" },
  "/admin/set-role": { eventType: "auth.admin_user_changed", category: "security", action: "set_role" },
  "/admin/impersonate-user": { eventType: "auth.admin_impersonated", category: "security", action: "impersonate" },
};

const loginMethod = (path: string): string =>
  LOGIN_PATHS[path] ?? (path.startsWith("/callback/") ? "google" : "unknown");

const actorFromUser = (user: { id?: string; email?: string; role?: string | null } | undefined) => ({
  id: user?.id ?? null,
  email: user?.email ?? null,
  role: user?.role ?? null,
});

export const auditPlugin = (): BetterAuthPlugin => ({
  id: "audit",
  hooks: {
    after: [
      {
        matcher: (ctx) => {
          const path = ctx.path ?? "";
          return path in LOGIN_PATHS || path.startsWith("/callback/");
        },
        handler: createAuthMiddleware(async (ctx) => {
          const newSession = ctx.context.newSession;
          if (!newSession?.session || !newSession.user) return;

          const path = ctx.path ?? "";
          const headers = ctx.headers ?? ctx.request?.headers ?? new Headers();
          const context = getRequestContext(headers);
          const ipAddress = newSession.session.ipAddress || context.ipAddress || null;
          const user = newSession.user as { id: string; email?: string; role?: string | null };

          await recordAudit({
            eventType: "auth.login.success",
            category: "auth",
            action: "login",
            actor: actorFromUser(user),
            target: { type: "user", id: user.id, label: user.email ?? null },
            metadata: { method: loginMethod(path), path },
            context,
          });

          if (newSession.session.impersonatedBy) return;

          await handleNewLoginIp({
            userId: user.id,
            sessionId: newSession.session.id,
            ipAddress,
            userAgent: newSession.session.userAgent || context.userAgent || null,
            occurredAt: new Date(),
          });
        }),
      },
      {
        matcher: (ctx) => {
          const path = ctx.path ?? "";
          return path in SECURITY_EVENTS;
        },
        handler: createAuthMiddleware(async (ctx) => {
          const path = ctx.path ?? "";
          const event = SECURITY_EVENTS[path];
          if (!event) return;

          const sessionUser = (ctx.context.session?.user ?? ctx.context.newSession?.user) as
            { id?: string; email?: string; role?: string | null } | undefined;
          const body = (ctx.body ?? {}) as { email?: unknown; userId?: unknown };
          const bodyEmail = typeof body.email === "string" ? body.email : null;
          const bodyUserId = typeof body.userId === "string" ? body.userId : null;
          const headers = ctx.headers ?? ctx.request?.headers ?? new Headers();
          const actor = actorFromUser(sessionUser);
          if (path === "/sign-up/email" && bodyEmail) actor.email = bodyEmail;
          const targetId = bodyUserId ?? sessionUser?.id ?? null;
          const targetLabel = bodyEmail ?? sessionUser?.email ?? null;

          await recordAudit({
            eventType: event.eventType,
            category: event.category,
            action: event.action,
            actor,
            target: targetId || targetLabel ? { type: "user", id: targetId, label: targetLabel } : undefined,
            metadata: { path },
            context: getRequestContext(headers),
          });
        }),
      },
    ],
  },
});
```

- [ ] **Step 4: Register the plugin and IP config in `src/lib/auth.ts`**

Add imports:

```ts
import { auditPlugin } from "./auth/audit-plugin";
import { getTrustedIpHeaders } from "@/lib/request-ip";
```

In `advanced`, add:

```ts
    ipAddress: {
      ipAddressHeaders: getTrustedIpHeaders(),
    },
```

In the `plugins` array, append `auditPlugin()` **after** the conditional `twoFactor(...)` entry:

```ts
    ...(MFA_ENABLED ? [twoFactor({ issuer: APP_CONFIG.name })] : []),
    auditPlugin(),
```

- [ ] **Step 5: Pass headers in `signInEmail` and `signUpEmail`**

In `src/server/users.ts`, pass request headers to both Better Auth calls so
the audit plugin sees the client IP and user agent:

```ts
const data = await auth.api.signInEmail({
  body: {
    email,
    password,
  },
  headers: await headers(),
});
```

```ts
const data = await auth.api.signUpEmail({
  body: {
    email,
    password,
    name: username,
  },
  headers: await headers(),
});
```

- [ ] **Step 6: Audit external API login failures**

In `src/app/api/v1/auth/login/route.ts`, add:

```ts
import { recordAudit } from "@/lib/audit";
import { getRequestContext } from "@/lib/request-ip";
```

In the `if (!loggedUser.success)` branch, before returning the rejection, add:

```ts
await recordAudit({
  eventType: "auth.login.failed",
  category: "auth",
  action: "login_failed",
  actor: { email },
  target: { type: "user", label: email },
  metadata: { path: "/api/v1/auth/login", status: 400 },
  context: getRequestContext(request.headers),
});
```

- [ ] **Step 7: Verify hooks run as expected**

```bash
npx tsc --noEmit
npm run lint
```

Start the dev server (the owner supplies `.env`; local LDAP backup can be used) and check that a successful login with a new `CF-Connecting-IP` creates an `audit_logs` row with `event_type = 'auth.login.success'`, and that a wrong password creates an `auth.login.failed` row. Use status-only curl checks and never print session tokens or passwords.

- [ ] **Step 8: Commit**

```bash
git add src/lib/auth/audit-plugin.ts src/lib/auth/login-failure-audit.ts src/lib/auth.ts src/app/api/auth/\[...all\]/route.ts src/app/api/v1/auth/login/route.ts src/server/users.ts
git commit -m "feat: Audit Better Auth security events"
```

---

### Task 7: Notifications UI, server actions, and settings toggle

**Files:**

- Create: `src/actions/common/notification-action.ts`
- Create: `src/actions/common/settings-action.ts`
- Create: `src/components/dashboard/notifications/notification-bell.tsx`
- Create: `src/components/dashboard/notifications/notifications-list.tsx`
- Create: `src/app/(dashboard)/dashboard/notifications/page.tsx`
- Create: `src/components/dashboard/settings/security-alerts-toggle.tsx`
- Modify: `src/app/(dashboard)/dashboard/layout.tsx`
- Modify: `src/app/(dashboard)/dashboard/settings/page.tsx`

**Interfaces:**

- Produces:
  - `getNotificationsAction(limit?)`, `getUnreadNotificationCountAction()`, `markNotificationReadAction(id)`, `markAllNotificationsReadAction()`
  - `updateSecurityAlertsPreferenceAction(enabled)`
  - Bell, notifications page, settings toggle

- [ ] **Step 1: Create `src/actions/common/notification-action.ts`**

```ts
"use server";

import { and, count, desc, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";

import { db } from "@/db/drizzle";
import { notifications } from "@/db/schema";
import { auth } from "@/lib/auth";

const requireUserId = async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.id) throw new Error("Not authenticated");
  return session.user.id;
};

export const getNotificationsAction = async (limit = 20) => {
  const userId = await requireUserId();
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(Math.min(Math.max(limit, 1), 100));
};

export const getUnreadNotificationCountAction = async () => {
  const userId = await requireUserId();
  const rows = await db
    .select({ value: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return rows[0]?.value ?? 0;
};

export const markNotificationReadAction = async (id: string) => {
  const userId = await requireUserId();
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
};

export const markAllNotificationsReadAction = async () => {
  const userId = await requireUserId();
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
};
```

- [ ] **Step 2: Create `src/actions/common/settings-action.ts`**

```ts
"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { db } from "@/db/drizzle";
import { users } from "@/db/schema";
import { auth } from "@/lib/auth";

export const updateSecurityAlertsPreferenceAction = async (enabled: boolean) => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.id) throw new Error("Not authenticated");
  await db.update(users).set({ securityAlertsEnabled: enabled }).where(eq(users.id, session.user.id));
  revalidatePath("/dashboard/settings");
};
```

- [ ] **Step 3: Create the bell component**

`src/components/dashboard/notifications/notification-bell.tsx`:

```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";

import { getUnreadNotificationCountAction } from "@/actions/common/notification-action";
import { Button } from "@/components/ui/button";

export function NotificationBell() {
  const { data: unread = 0 } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => getUnreadNotificationCountAction(),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  return (
    <Button asChild variant="ghost" size="icon" className="relative" aria-label="Notifications">
      <Link href="/dashboard/notifications">
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="bg-destructive text-destructive-foreground absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
    </Button>
  );
}
```

- [ ] **Step 4: Create the notifications list and page**

`src/components/dashboard/notifications/notifications-list.tsx`:

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { markAllNotificationsReadAction, markNotificationReadAction } from "@/actions/common/notification-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt: Date | string | null;
  createdAt: Date | string;
};

export function NotificationsList({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const unread = items.filter((item) => !item.readAt).length;

  const handleRead = (id: string) => {
    startTransition(async () => {
      await markNotificationReadAction(id);
      router.refresh();
    });
  };

  const handleReadAll = () => {
    startTransition(async () => {
      await markAllNotificationsReadAction();
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" disabled={pending || unread === 0} onClick={handleReadAll}>
          Mark all as read
        </Button>
      </div>
      {items.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-10 text-center text-sm">No notifications yet.</CardContent>
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id} className={item.readAt ? undefined : "border-primary/40"}>
            <CardContent className="flex items-start justify-between gap-4 py-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-muted-foreground text-sm">{item.message}</p>
                <p className="text-muted-foreground text-xs">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              {!item.readAt && (
                <Button variant="ghost" size="sm" disabled={pending} onClick={() => handleRead(item.id)}>
                  Mark read
                </Button>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
```

`src/app/(dashboard)/dashboard/notifications/page.tsx`:

```tsx
import { Bell } from "lucide-react";
import { Metadata } from "next";

import { getNotificationsAction } from "@/actions/common/notification-action";
import { Heading } from "@/components/common/heading";
import PageContainer from "@/components/dashboard/layout/page-container";
import { NotificationsList, type NotificationItem } from "@/components/dashboard/notifications/notifications-list";

export const metadata: Metadata = {
  title: "Dashboard: Notifications",
  description: "Security and account notifications",
};

export default async function NotificationsPage() {
  const items = (await getNotificationsAction(50)) as NotificationItem[];
  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-6">
        <Heading
          title="Notifications"
          description="Security and account notifications"
          icon={<Bell className="h-6 w-6" />}
        />
        <NotificationsList items={items} />
      </div>
    </PageContainer>
  );
}
```

- [ ] **Step 5: Add the bell to the dashboard header**

In `src/app/(dashboard)/dashboard/layout.tsx` add:

```ts
import { NotificationBell } from "@/components/dashboard/notifications/notification-bell";
```

Render it before `<LayoutControls {...layoutPreferences} />`:

```tsx
                <NotificationBell />
                <LayoutControls {...layoutPreferences} />
```

- [ ] **Step 6: Create the settings toggle and wire it**

`src/components/dashboard/settings/security-alerts-toggle.tsx`:

```tsx
"use client";

import { useState, useTransition } from "react";

import { updateSecurityAlertsPreferenceAction } from "@/actions/common/settings-action";

export function SecurityAlertsToggle({ enabled }: { enabled: boolean }) {
  const [checked, setChecked] = useState(enabled);
  const [pending, startTransition] = useTransition();

  return (
    <input
      type="checkbox"
      className="h-4 w-4"
      checked={checked}
      disabled={pending}
      onChange={(event) => {
        const next = event.target.checked;
        setChecked(next);
        startTransition(async () => {
          await updateSecurityAlertsPreferenceAction(next);
        });
      }}
    />
  );
}
```

In `src/app/(dashboard)/dashboard/settings/page.tsx`:

- Make the component `async` and import `headers`, `auth`, `db`, `users`, `eq`.
- Resolve the current user:

```tsx
const session = await auth.api.getSession({ headers: await headers() });
const currentUser = session?.user.id ? await db.query.users.findFirst({ where: eq(users.id, session.user.id) }) : null;
```

- Replace the Security Alerts `<input type="checkbox" defaultChecked className="h-4 w-4" />` with:

```tsx
<SecurityAlertsToggle enabled={currentUser?.securityAlertsEnabled ?? true} />
```

- [ ] **Step 7: Type-check, lint, and commit**

```bash
npx tsc --noEmit
npm run lint
git add src/actions/common/notification-action.ts src/actions/common/settings-action.ts src/components/dashboard/notifications src/components/dashboard/settings/security-alerts-toggle.tsx "src/app/(dashboard)/dashboard/notifications" "src/app/(dashboard)/dashboard/layout.tsx" "src/app/(dashboard)/dashboard/settings/page.tsx"
git commit -m "feat: Add notification UI and settings"
```

---

### Task 8: Audit log query, page, and sidebar entry

**Files:**

- Create: `src/server/audit-logs.ts`
- Create: `src/components/dashboard/audit-log/audit-log-table.tsx`
- Create: `src/app/(dashboard)/dashboard/audit-log/page.tsx`
- Modify: `src/navigation/sidebar/sidebar-items.ts`

**Interfaces:**

- Produces: `getAuditLogs(filters)` and admin-only `/dashboard/audit-log`.

- [ ] **Step 1: Create `src/server/audit-logs.ts`**

```ts
import { and, count, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { auditLogs } from "@/db/schema";

export type AuditLogFilters = {
  page?: number;
  category?: string;
  action?: string;
  search?: string;
  from?: string;
  to?: string;
};

export const getAuditLogs = async (filters: AuditLogFilters) => {
  const page = Math.max(1, filters.page ?? 1);
  const size = 50;
  const conditions: SQL[] = [];

  if (filters.category) conditions.push(eq(auditLogs.category, filters.category));
  if (filters.action) conditions.push(eq(auditLogs.action, filters.action));
  if (filters.search) {
    const pattern = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(auditLogs.actorEmail, pattern),
        ilike(auditLogs.actorId, pattern),
        ilike(auditLogs.targetLabel, pattern),
        ilike(auditLogs.targetId, pattern),
        ilike(auditLogs.eventType, pattern),
      ) as SQL,
    );
  }
  if (filters.from) conditions.push(gte(auditLogs.createdAt, new Date(filters.from)));
  if (filters.to) conditions.push(lte(auditLogs.createdAt, new Date(filters.to)));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(auditLogs)
      .where(where)
      .orderBy(desc(auditLogs.createdAt))
      .limit(size)
      .offset((page - 1) * size),
    db.select({ value: count() }).from(auditLogs).where(where),
  ]);

  const total = totalRows[0]?.value ?? 0;
  return {
    rows,
    total,
    page,
    size,
    totalPages: Math.max(1, Math.ceil(total / size)),
  };
};
```

- [ ] **Step 2: Create the table client component**

`src/components/dashboard/audit-log/audit-log-table.tsx`:

```tsx
"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export type AuditLogRow = {
  id: number;
  eventType: string;
  category: string;
  action: string;
  actorEmail: string | null;
  actorId: string | null;
  actorRole: string | null;
  targetType: string | null;
  targetId: string | null;
  targetLabel: string | null;
  ipAddress: string | null;
  createdAt: Date | string;
  changes: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
};

export function AuditLogTable({ rows }: { rows: AuditLogRow[] }) {
  if (rows.length === 0) {
    return <p className="text-muted-foreground py-10 text-center text-sm">No audit events found.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Time</th>
            <th className="px-3 py-2 font-medium">Actor</th>
            <th className="px-3 py-2 font-medium">Event</th>
            <th className="px-3 py-2 font-medium">Target</th>
            <th className="px-3 py-2 font-medium">IP</th>
            <th className="px-3 py-2 font-medium">Details</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t">
              <td className="px-3 py-2 whitespace-nowrap">{new Date(row.createdAt).toLocaleString()}</td>
              <td className="px-3 py-2">{row.actorEmail ?? row.actorId ?? "-"}</td>
              <td className="px-3 py-2">
                <span className="font-mono text-xs">{row.eventType}</span>
              </td>
              <td className="px-3 py-2">{row.targetLabel ?? row.targetId ?? "-"}</td>
              <td className="px-3 py-2 font-mono text-xs">{row.ipAddress ?? "-"}</td>
              <td className="px-3 py-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <button className="text-primary text-xs underline" type="button">
                      View
                    </button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>{row.eventType}</DialogTitle>
                    </DialogHeader>
                    <pre className="bg-muted max-h-96 overflow-auto rounded p-3 text-xs">
                      {JSON.stringify({ changes: row.changes, metadata: row.metadata }, null, 2)}
                    </pre>
                  </DialogContent>
                </Dialog>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 3: Create the audit log page**

`src/app/(dashboard)/dashboard/audit-log/page.tsx`:

```tsx
import { ScrollText } from "lucide-react";
import { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Heading } from "@/components/common/heading";
import PageContainer from "@/components/dashboard/layout/page-container";
import { AuditLogTable, type AuditLogRow } from "@/components/dashboard/audit-log/audit-log-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserRole } from "@/config/role-config";
import { auth } from "@/lib/auth";
import { getAuditLogs } from "@/server/audit-logs";

export const metadata: Metadata = {
  title: "Dashboard: Audit Log",
  description: "Audit trail of user actions and security events",
};

const CATEGORIES = ["", "auth", "user", "organization", "member", "invitation", "security"];
const ACTIONS = [
  "",
  "create",
  "update",
  "delete",
  "login",
  "login_failed",
  "logout",
  "accept",
  "cancel",
  "ban",
  "unban",
  "impersonate",
];

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || ![UserRole.ADMIN, UserRole.SUPERADMIN].includes(session.user.role as UserRole)) {
    redirect("/unauthorized");
  }

  const params = await searchParams;
  const get = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value : undefined;
  };

  const page = Number(get("page") ?? "1");
  const result = await getAuditLogs({
    page: Number.isFinite(page) ? page : 1,
    category: get("category"),
    action: get("action"),
    search: get("search"),
    from: get("from"),
    to: get("to"),
  });

  const buildHref = (nextPage: number) => {
    const query = new URLSearchParams();
    for (const key of ["category", "action", "search", "from", "to"]) {
      const value = get(key);
      if (value) query.set(key, value);
    }
    query.set("page", String(nextPage));
    return `/dashboard/audit-log?${query.toString()}`;
  };

  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-6">
        <Heading
          title="Audit Log"
          description="User actions and security events"
          icon={<ScrollText className="h-6 w-6" />}
        />

        <form className="flex flex-wrap items-end gap-2" method="get">
          <Input
            name="search"
            placeholder="Search actor, target, event"
            defaultValue={get("search") ?? ""}
            className="w-64"
          />
          <select name="category" defaultValue={get("category") ?? ""} className="h-9 rounded-md border px-2 text-sm">
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category || "All categories"}
              </option>
            ))}
          </select>
          <select name="action" defaultValue={get("action") ?? ""} className="h-9 rounded-md border px-2 text-sm">
            {ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action || "All actions"}
              </option>
            ))}
          </select>
          <Input type="date" name="from" defaultValue={get("from") ?? ""} className="w-40" />
          <Input type="date" name="to" defaultValue={get("to") ?? ""} className="w-40" />
          <Button type="submit" size="sm">
            Filter
          </Button>
        </form>

        <AuditLogTable rows={result.rows as unknown as AuditLogRow[]} />

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {result.page} of {result.totalPages} ({result.total} events)
          </span>
          <div className="flex gap-2">
            {result.page > 1 && (
              <Button asChild size="sm" variant="outline">
                <a href={buildHref(result.page - 1)}>Previous</a>
              </Button>
            )}
            {result.page < result.totalPages && (
              <Button asChild size="sm" variant="outline">
                <a href={buildHref(result.page + 1)}>Next</a>
              </Button>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
```

- [ ] **Step 4: Add the sidebar item**

In `src/navigation/sidebar/sidebar-items.ts`, import `ScrollText` from `lucide-react` and add to the Pages group:

```ts
      {
        title: "Audit Log",
        url: "/dashboard/audit-log",
        icon: ScrollText,
        requiredRole: [UserRole.SUPERADMIN, UserRole.ADMIN],
      },
```

- [ ] **Step 5: Type-check, lint, and commit**

```bash
npx tsc --noEmit
npm run lint
git add "src/server/audit-logs.ts" "src/components/dashboard/audit-log" "src/app/(dashboard)/dashboard/audit-log" "src/navigation/sidebar/sidebar-items.ts"
git commit -m "feat: Add admin audit log page"
```

---

### Task 9: Documentation

**Files:**

- Create: `docs/development/audit-log.md`

- [ ] **Step 1: Write the document**

```md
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

## Checks

- `npm run check:audit` — redaction, diff, IP parsing, and `classifyNewIp` asserts.
- `npm run check:ldap-auth` — LDAP verifier checks.
```

- [ ] **Step 2: Commit**

```bash
git add docs/development/audit-log.md
git commit -m "docs: Document audit log and notifications"
```

---

### Task 10: End-to-end verification

**Files:** none.

- [ ] **Step 1: Start the dev server with local services**

Use the existing `.env` plus local LDAP/Postgres if needed. Ensure the local LLDAP container is running (`docker ps --filter name=lldap-local`) and the migrated database is up.

- [ ] **Step 2: Verify login audit and new-IP notification**

Use status-only requests; never print session tokens or passwords.

1. Sign in as `fyan@djagadkreasi.id` via `/api/auth/ldap/sign-in` with header `CF-Connecting-IP: 203.0.113.10`. Expected: 200, audit `auth.login.success` with IP `.10`, no `new_login_ip` notification (first known IP).
2. Sign in again with `CF-Connecting-IP: 203.0.113.11`. Expected: 200, `new_login_ip` row for the user with `.11`.
3. Sign in again with `.10`. Expected: 200, no additional notification.
4. Send a wrong password with `CF-Connecting-IP: 203.0.113.12`. Expected: 401 and an `auth.login.failed` audit row; no notification.

To avoid sending a real email during local verification, temporarily set `security_alerts_enabled = false` for the test user, or accept the email send.

- [ ] **Step 3: Verify business mutation audit**

Run an update through `PATCH /api/v1/users/[id]` (or the dashboard user edit flow) and an organization update, then check `audit_logs` via psql for the matching `event_type`, actor, target, and redacted `changes` (no `password` value).

- [ ] **Step 4: Verify UI**

1. Log in as admin; open `/dashboard/audit-log`; see rows and filters; open a detail dialog.
2. Log in as a normal user; `/dashboard/audit-log` redirects to `/unauthorized`.
3. Open the bell; unread badge appears; `/dashboard/notifications` lists the new-IP notification; mark read updates the row.
4. Toggle Security Alerts in Settings → Notifications and confirm `users.security_alerts_enabled` changes.

- [ ] **Step 5: Run all checks**

```bash
npm run check:audit
npm run check:ldap-auth
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all pass.

- [ ] **Step 6: Commit any verification fixes**

Only if a check required a code change:

```bash
git add <files>
git commit -m "fix: <what was fixed>"
```
