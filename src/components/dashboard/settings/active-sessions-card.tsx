"use client";

import { useQuery } from "@tanstack/react-query";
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
      if (result.error) throw new Error(result.error.message ?? "Failed to load sessions.");
      return (result.data ?? []) as SessionItem[];
    },
  });

  const handleRevoke = (token: string) => {
    startTransition(async () => {
      const result = await authClient.revokeSession({ token });
      if (result.error) {
        toast.error(result.error.message ?? "Failed to revoke session.");
        return;
      }
      toast.success("Session revoked.");
      await refetch();
    });
  };

  const handleRevokeOthers = () => {
    startTransition(async () => {
      const result = await authClient.revokeOtherSessions();
      if (result.error) {
        toast.error(result.error.message ?? "Failed to revoke sessions.");
        return;
      }
      toast.success("Other sessions revoked.");
      await refetch();
    });
  };

  const hasOtherSessions = sessions.some((item) => item.id !== currentSessionId);

  return (
    <div className="space-y-4">
      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading sessions...</p>
      ) : sessions.length === 0 ? (
        <p className="text-muted-foreground text-sm">No active sessions.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((item) => {
            const isCurrent = item.id === currentSessionId;
            return (
              <div key={item.id} className="flex items-center justify-between rounded-md border p-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-medium">{item.userAgent || "Unknown device"}</p>
                  <p className="text-muted-foreground text-xs">
                    {item.ipAddress || "Unknown IP"} · signed in {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                {isCurrent ? (
                  <Badge variant="outline">Active</Badge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    disabled={pending}
                    onClick={() => handleRevoke(item.token)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {hasOtherSessions && (
        <Button variant="outline" size="sm" disabled={pending} onClick={handleRevokeOthers}>
          Revoke other sessions
        </Button>
      )}
    </div>
  );
}
