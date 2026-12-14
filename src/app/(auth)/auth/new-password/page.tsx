import { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { v4 as uuidv4 } from "uuid";

import { AuthPage } from "@/components/auth/auth-page";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { APP_CONFIG } from "@/config/app-config";
import { auth } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return {
    title: `${APP_CONFIG.meta.title} - ${t("new-password-title")}`,
    description: APP_CONFIG.meta.description,
    openGraph: {
      images: ["/images/logo/logo.png"],
    },
  };
}

export default async function NewPasswordPage() {
  const traceId = uuidv4();
  const t = await getTranslations("auth");

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/");
  }

  return (
    <AuthPage
      title={t("new-password-title")}
      description={`${t("new-password-description")}.`}
      withSocial
      topLinks={[{ text: t("dont-have-an-account"), label: t("register"), href: "register" }]}
      copyright={APP_CONFIG.copyright}
    >
      <NewPasswordForm traceId={traceId} />
    </AuthPage>
  );
}
