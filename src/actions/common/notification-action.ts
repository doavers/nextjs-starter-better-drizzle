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
