import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthPage } from "@/components/auth/auth-page";
import { RegisterForm } from "@/components/auth/register-form";
import { APP_CONFIG } from "@/config/app-config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return {
    title: `${APP_CONFIG.meta.title} - ${t("register")}`,
    description: APP_CONFIG.meta.description,
    openGraph: {
      images: ["/images/logo/logo.png"],
    },
  };
}

export default async function RegisterV2() {
  const t = await getTranslations("auth");

  return (
    <AuthPage
      title={t("create-your-account")}
      description={t("register-description")}
      withSocial
      topLinks={[{ text: t("already-have-an-account"), label: t("login"), href: "login" }]}
      copyright={APP_CONFIG.copyright}
    >
      <RegisterForm />
    </AuthPage>
  );
}
