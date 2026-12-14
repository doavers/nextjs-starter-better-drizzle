"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { AUTH_CONFIG } from "@/config/auth-config";
import { authClient } from "@/lib/auth-client";

type Mode = "totp" | "backup";

export function TwoFactorForm() {
  const t = useTranslations("two-factor");
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("totp");
  const [code, setCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const canSubmit = mode === "totp" ? code.length === 6 : backupCode.trim().length >= 8;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit || isBusy) return;

    setIsBusy(true);
    setError(null);

    const { error } =
      mode === "totp"
        ? await authClient.twoFactor.verifyTotp({ code })
        : await authClient.twoFactor.verifyBackupCode({ code: backupCode.trim() });

    setIsBusy(false);

    if (!error) {
      toast(t("success"));
      router.push(AUTH_CONFIG.afterLoginRedirect);
      return;
    }

    const message = error.message ?? "";

    if (error.status === 429) {
      setError(/lock/i.test(message) ? t("account-locked") : t("too-many-requests"));
      return;
    }
    if (error.status === 401 && /cookie/i.test(message)) {
      toast(t("challenge-ended"));
      router.push(AUTH_CONFIG.loginPage);
      return;
    }
    if (error.status === 400 && /too many attempts/i.test(message)) {
      toast(t("challenge-ended"));
      router.push(AUTH_CONFIG.loginPage);
      return;
    }
    setError(t("invalid-code"));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {mode === "totp" ? (
        <div className="space-y-2">
          <Label htmlFor="two-factor-code">{t("code-label")}</Label>
          <InputOTP id="two-factor-code" maxLength={6} value={code} onChange={setCode}>
            <InputOTPGroup>
              {Array.from({ length: 6 }).map((_, index) => (
                <InputOTPSlot key={index} index={index} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="two-factor-backup">{t("backup-code-label")}</Label>
          <Input
            id="two-factor-backup"
            value={backupCode}
            onChange={(event) => setBackupCode(event.target.value)}
            placeholder={t("backup-code-placeholder")}
            autoComplete="one-time-code"
          />
        </div>
      )}

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <Button className="w-full" type="submit" disabled={!canSubmit || isBusy}>
        {isBusy ? <Loader2 className="size-4 animate-spin" /> : t("verify")}
      </Button>

      <Button
        type="button"
        variant="link"
        className="w-full"
        onClick={() => {
          setMode(mode === "totp" ? "backup" : "totp");
          setError(null);
        }}
      >
        {mode === "totp" ? t("use-backup-code") : t("use-authenticator-code")}
      </Button>
    </form>
  );
}
