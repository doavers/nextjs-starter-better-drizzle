"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";

import { db } from "@/db/drizzle";
import { users } from "@/db/schema";
import { recordAudit } from "@/lib/audit";
import { actorFromSession } from "@/lib/audit-actors";
import { auth } from "@/lib/auth";
import { getRequestContext } from "@/lib/request-ip";

export const updateProfileNameAction = async (name: string) => {
  const t = await getTranslations("settings");
  const headersList = await headers();
  const session = await auth.api.getSession({ headers: headersList });
  if (!session?.user.id) {
    return { success: false, message: t("profile.not-authenticated") };
  }

  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 100) {
    return { success: false, message: t("profile.name-invalid") };
  }

  try {
    const before = await db.query.users.findFirst({ where: eq(users.id, session.user.id) });
    await db.update(users).set({ name: trimmed }).where(eq(users.id, session.user.id));

    await recordAudit({
      eventType: "user.update",
      category: "user",
      action: "update",
      actor: actorFromSession(session),
      target: { type: "user", id: session.user.id, label: session.user.email },
      changes: { name: { from: before?.name ?? null, to: trimmed } },
      context: getRequestContext(headersList),
    });

    revalidatePath("/dashboard/settings");
    revalidatePath("/profile");
    return { success: true, message: t("profile.updated") };
  } catch {
    return { success: false, message: t("profile.update-failed") };
  }
};
