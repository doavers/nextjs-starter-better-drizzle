"use client";

import { animate, AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { AUTH_CONFIG } from "@/config/auth-config";
import { authClient } from "@/lib/auth-client";

type Mode = "totp" | "backup";

/** Pops when a digit lands. The slot div is animated directly, so the group's first/last styling is untouched. */
function PopSlot({ index, char }: { index: number; char: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  // Imperative because a custom component wrapped in motion() gets no starting
  // style, so a declarative spring would only run from the resting value.
  useEffect(() => {
    if (!char || reduceMotion || !ref.current) return;
    const controls = animate(
      ref.current,
      { scale: [0.7, 1], opacity: [0.4, 1] },
      { type: "spring", stiffness: 520, damping: 24 },
    );
    return () => controls.stop();
  }, [char, reduceMotion]);

  // `w-auto flex-1` overrides the slot's fixed width so the six slots share the full form width.
  return <InputOTPSlot ref={ref} index={index} className="w-auto flex-1" />;
}

const modeSwitch = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.18 },
};

export function TwoFactorForm() {
  const t = useTranslations("two-factor");
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("totp");
  const [code, setCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const shake = useAnimationControls();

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
    void shake.start({ x: [0, -8, 8, -6, 6, 0], transition: { duration: 0.45 } });
  };

  return (
    <motion.form animate={shake} onSubmit={onSubmit} className="space-y-4">
      <AnimatePresence mode="wait" initial={false}>
        {mode === "totp" ? (
          <motion.div key="totp" {...modeSwitch} className="space-y-2">
            <Label htmlFor="two-factor-code">{t("code-label")}</Label>
            <InputOTP id="two-factor-code" maxLength={6} value={code} onChange={setCode} containerClassName="w-full">
              <InputOTPGroup className="w-full">
                {Array.from({ length: 6 }).map((_, index) => (
                  <PopSlot key={index} index={index} char={code[index] ?? ""} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </motion.div>
        ) : (
          <motion.div key="backup" {...modeSwitch} className="space-y-2">
            <Label htmlFor="two-factor-backup">{t("backup-code-label")}</Label>
            <Input
              id="two-factor-backup"
              value={backupCode}
              onChange={(event) => setBackupCode(event.target.value)}
              placeholder={t("backup-code-placeholder")}
              autoComplete="one-time-code"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {error ? (
        <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-destructive text-sm">
          {error}
        </motion.p>
      ) : null}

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
    </motion.form>
  );
}
