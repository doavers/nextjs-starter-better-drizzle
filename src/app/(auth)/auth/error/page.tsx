"use client";

import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AuthPage } from "@/components/auth/auth-page";
import { EASE_OUT_EXPO } from "@/components/main/motion/motion-primitives";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";

export default function AuthError() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  return (
    <AuthPage
      title="Auth Error"
      description="We encountered an issue while processing your request."
      topLinks={[{ label: "Return to Application", href: "/" }]}
      copyright={APP_CONFIG.copyright}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
        className="bg-card text-card-foreground rounded-xl border p-6 text-center shadow-sm"
      >
        <div className="bg-destructive/10 text-destructive mx-auto flex size-12 items-center justify-center rounded-full">
          <AlertCircle className="size-6" />
        </div>
        <p className="mt-4 text-sm">Please try again or contact the application owner if the problem persists.</p>
        {error ? (
          <motion.p
            animate={{ x: [0, -6, 6, -4, 4, 0] }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="bg-muted text-muted-foreground mt-4 rounded-md p-3 text-sm"
          >
            Error Code: <span className="text-destructive font-mono">{error}</span>
          </motion.p>
        ) : null}
        <Button asChild className="mt-6">
          <Link href="/">Return to Application</Link>
        </Button>
      </motion.div>
    </AuthPage>
  );
}
