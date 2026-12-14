import { getTranslations } from "next-intl/server";
import { ReactNode } from "react";

import { AuthShell } from "@/components/auth/layout/auth-shell";
import { APP_CONFIG } from "@/config/app-config";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const t = await getTranslations("auth");

  return (
    <AuthShell
      brand={{
        name: APP_CONFIG.name,
        slogan: t("slogan"),
        launchTitle: t("ready-to-launch"),
        launchText: t("ready-to-launch-description"),
        helpTitle: t("need-help"),
        helpText: t("need-help-description"),
      }}
    >
      {children}
    </AuthShell>
  );
}
