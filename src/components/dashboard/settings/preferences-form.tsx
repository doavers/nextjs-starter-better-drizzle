"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { setUserLocale } from "@/actions/locale";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { setValueToCookie } from "@/lib/cookie";
import { updateThemeMode } from "@/lib/theme-utils";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

export function PreferencesForm({ locale }: { locale: Locale }) {
  const t = useTranslations("settings");
  const router = useRouter();
  const themeMode = usePreferencesStore((state) => state.themeMode);
  const setThemeMode = usePreferencesStore((state) => state.setThemeMode);
  const [pending, startTransition] = useTransition();

  const handleThemeChange = async (value: string) => {
    const mode = value === "dark" ? "dark" : "light";
    updateThemeMode(mode);
    setThemeMode(mode);
    await setValueToCookie("theme_mode", mode);
  };

  const handleLocaleChange = (value: string) => {
    startTransition(async () => {
      await setUserLocale(value as Locale);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="preference-theme">{t("preferences.theme")}</Label>
        <select
          id="preference-theme"
          value={themeMode}
          onChange={(event) => void handleThemeChange(event.target.value)}
          className="h-9 w-full rounded-md border px-3 text-sm"
        >
          <option value="light">{t("preferences.theme-light")}</option>
          <option value="dark">{t("preferences.theme-dark")}</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="preference-language">{t("preferences.language")}</Label>
        <select
          id="preference-language"
          value={locale}
          disabled={pending}
          onChange={(event) => handleLocaleChange(event.target.value)}
          className="h-9 w-full rounded-md border px-3 text-sm"
        >
          <option value="en">{t("preferences.english")}</option>
          <option value="id">{t("preferences.indonesian")}</option>
        </select>
      </div>
    </div>
  );
}
