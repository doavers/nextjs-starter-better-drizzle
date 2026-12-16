"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authClient, useSession } from "@/lib/auth-client";

type SessionItem = {
  id: string;
  token: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string | Date;
  expiresAt: string | Date;
};

export function ActiveSessionsCard() {
  const t = useTranslations("settings");
  const { data: sessionData } = useSession();
  const currentSessionId = sessionData?.session?.id;
  const [pending, startTransition] = useTransition();

  const {
    data: sessions = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["account", "sessions"],
    queryFn: async () => {
      const result = await authClient.listSessions();
      if (result.error) throw new Error(result.error.message ?? t("security.sessions-load-failed"));
      return (result.data ?? []) as SessionItem[];
    },
  });

  const handleRevoke = (token: string) => {
    startTransition(async () => {
      const result = await authClient.revokeSession({ token });
      if (result.error) {
        toast.error(result.error.message ?? t("security.session-revoke-failed"));
        return;
      }
      toast.success(t("security.session-revoked"));
      await refetch();
    });
  };

  const handleRevokeOthers = () => {
    startTransition(async () => {
      const result = await authClient.revokeOtherSessions();
      if (result.error) {
        toast.error(result.error.message ?? t("security.sessions-revoke-failed"));
        return;
      }
      toast.success(t("security.sessions-revoked"));
      await refetch();
    });
  };

  const hasOtherSessions = sessions.some((item) => item.id !== currentSessionId);

  return (
    <div className="space-y-4">
      {isLoading ? (
        <p className="text-muted-foreground text-sm">{t("security.sessions-loading")}</p>
      ) : sessions.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("security.sessions-empty")}</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((item) => {
            const isCurrent = item.id === currentSessionId;
            return (
              <div key={item.id} className="flex items-center justify-between rounded-md border p-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-medium">{item.userAgent || t("security.unknown-device")}</p>
                  <p className="text-muted-foreground text-xs">
                    {item.ipAddress || t("security.unknown-ip")} · {t("security.signed-in")}{" "}
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                {isCurrent ? (
                  <Badge variant="outline">{t("security.active")}</Badge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    disabled={pending}
                    onClick={() => handleRevoke(item.token)}
                  >
                    {t("security.revoke")}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {hasOtherSessions && (
        <Button variant="outline" size="sm" disabled={pending} onClick={handleRevokeOthers}>
          {t("security.revoke-others")}
        </Button>
      )}
    </div>
  );
}
