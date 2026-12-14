import { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthPage } from "@/components/auth/auth-page";
import { TwoFactorForm } from "@/components/auth/two-factor-form";
import { APP_CONFIG } from "@/config/app-config";
import { AUTH_CONFIG } from "@/config/auth-config";
import { auth } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("two-factor");
  return {
    title: `${APP_CONFIG.meta.title} - ${t("title")}`,
    description: APP_CONFIG.meta.description,
    openGraph: {
      images: ["/images/logo/logo.png"],
    },
  };
}

export default async function TwoFactorPage() {
  const t = await getTranslations("two-factor");

  // Already signed in: there is nothing to verify.
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect(AUTH_CONFIG.afterLoginRedirect);
  }

  return (
    <AuthPage
      title={t("title")}
      description={t("description")}
      topLinks={[{ label: t("back-to-login"), href: AUTH_CONFIG.loginPage }]}
      copyright={APP_CONFIG.copyright}
    >
      <TwoFactorForm />
    </AuthPage>
  );
}
