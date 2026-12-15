"use client";

import { Copy, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { authClient, useSession } from "@/lib/auth-client";

type PendingAction = "enable" | "disable" | "regenerate";

export function TwoFactorSettings() {
  const t = useTranslations("two-factor.settings");
  const tPage = useTranslations("two-factor");
  const { data: session, refetch } = useSession();
  const enabled = Boolean(session?.user.twoFactorEnabled);

  const [pending, setPending] = useState<PendingAction | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [setupUri, setSetupUri] = useState<string | null>(null);
  const [setupCodes, setSetupCodes] = useState<string[]>([]);
  const [setupDone, setSetupDone] = useState(false);
  const [code, setCode] = useState("");

  const [revealedCodes, setRevealedCodes] = useState<string[]>([]);

  const manualKey = setupUri ? new URL(setupUri).searchParams.get("secret") : null;

  const closeDialog = () => {
    setPending(null);
    setPassword("");
    setError(null);
  };

  const submitPassword = async () => {
    if (!pending) return;
    setIsBusy(true);
    setError(null);

    try {
      if (pending === "enable") {
        const { data, error } = await authClient.twoFactor.enable({ password });
        if (error) {
          setError(error.status === 400 || error.status === 401 ? t("wrong-password") : t("generic-error"));
          return;
        }
        const payload = data as { totpURI?: string; backupCodes?: string[] } | null;
        setSetupUri(payload?.totpURI ?? null);
        setSetupCodes(payload?.backupCodes ?? []);
        setSetupDone(false);
        closeDialog();
        return;
      }

      if (pending === "disable") {
        const { error } = await authClient.twoFactor.disable({ password });
        if (error) {
          setError(error.status === 400 || error.status === 401 ? t("wrong-password") : t("generic-error"));
          return;
        }
        closeDialog();
        await refetch();
        return;
      }

      const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
      if (error) {
        setError(error.status === 400 || error.status === 401 ? t("wrong-password") : t("generic-error"));
        return;
      }
      setRevealedCodes(data?.backupCodes ?? []);
      closeDialog();
    } finally {
      setIsBusy(false);
    }
  };

  const verifySetup = async () => {
    setIsBusy(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    setIsBusy(false);
    if (error) {
      setError(tPage("invalid-code"));
      return;
    }
    setError(null);
    setSetupDone(true);
    await refetch();
  };

  const finishSetup = () => {
    setSetupUri(null);
    setSetupCodes([]);
    setSetupDone(false);
    setCode("");
    setError(null);
  };

  const copyCodes = async (codes: string[]) => {
    await navigator.clipboard.writeText(codes.join("\n"));
    toast(t("copied"));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!setupUri ? (
          <>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{t("status-label")}</p>
                <p className="text-muted-foreground text-sm">{t("status-description")}</p>
              </div>
              <Badge variant={enabled ? "default" : "secondary"}>{enabled ? t("enabled") : t("disabled")}</Badge>
            </div>

            {enabled ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setPending("regenerate")}>
                  {t("regenerate-backup-codes")}
                </Button>
                <Button variant="destructive" onClick={() => setPending("disable")}>
                  {t("disable")}
                </Button>
              </div>
            ) : (
              <Button onClick={() => setPending("enable")}>{t("set-up")}</Button>
            )}
          </>
        ) : (
          <div className="space-y-4">
            {!setupDone ? (
              <>
                <div>
                  <p className="font-medium">{t("qr-title")}</p>
                  <p className="text-muted-foreground text-sm">{t("qr-description")}</p>
                </div>
                <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                  <div className="rounded-md bg-white p-2">
                    <QRCodeSVG value={setupUri} size={160} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-muted-foreground text-xs">{t("manual-key")}</p>
                    <code className="bg-muted block rounded-md px-2 py-1 font-mono text-xs break-all">{manualKey}</code>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="font-medium">{t("verify-title")}</p>
                  <p className="text-muted-foreground text-sm">{t("verify-description")}</p>
                  <InputOTP maxLength={6} value={code} onChange={setCode}>
                    <InputOTPGroup>
                      {Array.from({ length: 6 }).map((_, index) => (
                        <InputOTPSlot key={index} index={index} />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                {error ? <p className="text-destructive text-sm">{error}</p> : null}
                <Button disabled={code.length !== 6 || isBusy} onClick={verifySetup}>
                  {isBusy ? <Loader2 className="size-4 animate-spin" /> : tPage("verify")}
                </Button>
              </>
            ) : (
              <>
                <div>
                  <p className="font-medium">{t("backup-codes-title")}</p>
                  <p className="text-muted-foreground text-sm">{t("backup-codes-description")}</p>
                </div>
                <CodeGrid codes={setupCodes} />
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => copyCodes(setupCodes)}>
                    <Copy className="size-4" /> {t("copy")}
                  </Button>
                  <Button onClick={finishSetup}>{t("done")}</Button>
                </div>
              </>
            )}
          </div>
        )}

        {revealedCodes.length > 0 ? (
          <div className="space-y-3 border-t pt-4">
            <p className="font-medium">{t("backup-codes-title")}</p>
            <CodeGrid codes={revealedCodes} />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => copyCodes(revealedCodes)}>
                <Copy className="size-4" /> {t("copy")}
              </Button>
              <Button onClick={() => setRevealedCodes([])}>{t("done")}</Button>
            </div>
          </div>
        ) : null}
      </CardContent>

      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("password-title")}</DialogTitle>
            <DialogDescription>{t("password-description")}</DialogDescription>
          </DialogHeader>
          <form
            id="two-factor-password-form"
            className="space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              void submitPassword();
            }}
          >
            <Label htmlFor="two-factor-password">{t("password-label")}</Label>
            <Input
              id="two-factor-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              autoFocus
            />
            {error ? <p className="text-destructive text-sm">{error}</p> : null}
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog}>
              {t("cancel")}
            </Button>
            <Button type="submit" form="two-factor-password-form" disabled={password.length === 0 || isBusy}>
              {isBusy ? <Loader2 className="size-4 animate-spin" /> : t("continue")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function CodeGrid({ codes }: { codes: string[] }) {
  return (
    <div className="grid grid-cols-2 gap-1 font-mono text-sm">
      {codes.map((entry) => (
        <span key={entry}>{entry}</span>
      ))}
    </div>
  );
}
