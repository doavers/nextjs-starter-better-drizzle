"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setUserLocale } from "@/actions/locale";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { setValueToCookie } from "@/lib/cookie";
import { updateThemeMode } from "@/lib/theme-utils";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";
import { THEME_MODE_OPTIONS } from "@/types/preferences/theme";

export function PreferencesForm({ locale }: { locale: Locale }) {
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
        <Label htmlFor="preference-theme">Theme</Label>
        <select
          id="preference-theme"
          value={themeMode}
          onChange={(event) => void handleThemeChange(event.target.value)}
          className="h-9 w-full rounded-md border px-3 text-sm"
        >
          {THEME_MODE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="preference-language">Language</Label>
        <select
          id="preference-language"
          value={locale}
          disabled={pending}
          onChange={(event) => handleLocaleChange(event.target.value)}
          className="h-9 w-full rounded-md border px-3 text-sm"
        >
          <option value="en">English</option>
          <option value="id">Bahasa Indonesia</option>
        </select>
      </div>
    </div>
  );
}
