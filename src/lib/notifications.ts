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
