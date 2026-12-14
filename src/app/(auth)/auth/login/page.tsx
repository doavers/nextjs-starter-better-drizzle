import { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthPage } from "@/components/auth/auth-page";
import { LoginForm } from "@/components/auth/login-form";
import { APP_CONFIG } from "@/config/app-config";
import { LDAP_DOMAIN, LDAP_ENABLED } from "@/config/ldap-config";
import { auth } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return {
    title: `${APP_CONFIG.meta.title} - ${t("login")}`,
    description: APP_CONFIG.meta.description,
    openGraph: {
      images: ["/images/logo/logo.png"],
    },
  };
}

export default async function LoginV2() {
  const t = await getTranslations("auth");

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/");
  }

  return (
    <AuthPage
      title={t("login-to-your-account")}
      description={t("login-description")}
      withSocial
      topLinks={[
        { text: t("dont-have-an-account"), label: t("register"), href: "register" },
        { text: t("forgot-your-password"), label: t("forgot-password"), href: "forgot-password" },
      ]}
      copyright={APP_CONFIG.copyright}
    >
      <LoginForm ldapDomain={LDAP_ENABLED ? LDAP_DOMAIN : null} />
    </AuthPage>
  );
}
