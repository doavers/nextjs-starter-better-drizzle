"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { db } from "@/db/drizzle";
import { users } from "@/db/schema";
import { auth } from "@/lib/auth";

export const updateSecurityAlertsPreferenceAction = async (enabled: boolean) => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.id) throw new Error("Not authenticated");
  await db.update(users).set({ securityAlertsEnabled: enabled }).where(eq(users.id, session.user.id));
  revalidatePath("/dashboard/settings");
};
