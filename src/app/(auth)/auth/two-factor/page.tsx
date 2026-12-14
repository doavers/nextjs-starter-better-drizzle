import { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { TwoFactorForm } from "@/components/auth/two-factor-form";
import { LocaleSwitcher } from "@/components/common/locale-switcher";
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
  const tAuth = await getTranslations("auth");

  // Already signed in: there is nothing to verify.
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect(AUTH_CONFIG.afterLoginRedirect);
  }

  return (
    <>
      <div className="mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-medium">{t("title")}</h1>
          <p className="text-muted-foreground text-sm">{t("description")}</p>
        </div>
        <TwoFactorForm />
      </div>

      <div className="absolute top-5 flex w-full justify-end lg:px-10">
        <div className="text-muted-foreground text-sm">
          <Link className="text-foreground" href={AUTH_CONFIG.loginPage}>
            {t("back-to-login")}
          </Link>
        </div>
      </div>

      <div className="absolute bottom-5 flex w-full justify-between lg:px-10">
        <div className="text-sm">
          {tAuth("build-with-love")} |{" "}
          <Link href={"/"} className="font-bold">
            {APP_CONFIG.copyright}
          </Link>{" "}
          {/* {tAuth("all-rights-reserved")} */}
        </div>
        <div className="flex items-center gap-1 text-sm">
          <LocaleSwitcher className="text-sm" />
        </div>
      </div>
    </>
  );
}
