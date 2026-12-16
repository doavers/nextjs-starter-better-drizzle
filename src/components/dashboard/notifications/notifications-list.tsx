"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { markAllNotificationsReadAction, markNotificationReadAction } from "@/actions/common/notification-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  readAt: Date | string | null;
  createdAt: Date | string;
};

const DETAIL_FIELDS: { key: string; labelKey: string }[] = [
  { key: "ipAddress", labelKey: "detail-ip" },
  { key: "userAgent", labelKey: "detail-device" },
  { key: "occurredAt", labelKey: "detail-occurred" },
  { key: "sessionId", labelKey: "detail-session" },
];

export function NotificationsList({
  items,
  initialNotificationId,
}: {
  items: NotificationItem[];
  initialNotificationId?: string;
}) {
  const t = useTranslations("dashboard.notifications");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<string | null>(initialNotificationId ?? null);
  const unread = items.filter((item) => !item.readAt).length;
  const selected = selectedId ? items.find((item) => item.id === selectedId) : undefined;

  const handleRead = (id: string) => {
    startTransition(async () => {
      try {
        await markNotificationReadAction(id);
        await queryClient.invalidateQueries({ queryKey: ["notifications"] });
        router.refresh();
      } catch {
        toast.error(t("mark-failed"));
      }
    });
  };

  const handleOpen = (item: NotificationItem) => {
    setSelectedId(item.id);
    if (!item.readAt) handleRead(item.id);
  };

  const handleDialogChange = (open: boolean) => {
    if (open) return;
    setSelectedId(null);
    if (initialNotificationId) router.replace("/dashboard/notifications");
  };

  const handleReadAll = () => {
    startTransition(async () => {
      try {
        await markAllNotificationsReadAction();
        await queryClient.invalidateQueries({ queryKey: ["notifications"] });
        router.refresh();
      } catch {
        toast.error(t("mark-all-failed"));
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" disabled={pending || unread === 0} onClick={handleReadAll}>
          {t("mark-all")}
        </Button>
      </div>
      {items.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-10 text-center text-sm">{t("empty")}</CardContent>
        </Card>
      ) : (
        items.map((item) => (
          <Card
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => handleOpen(item)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleOpen(item);
              }
            }}
            className={`hover:bg-accent/50 cursor-pointer transition-colors ${item.readAt ? "" : "border-primary/40"}`}
          >
            <CardContent className="flex items-start justify-between gap-4 py-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {item.type === "new_login_ip" ? t("new-login-title") : item.title}
                </p>
                <p className="text-muted-foreground text-sm">{item.message}</p>
                <p className="text-muted-foreground text-xs">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              {!item.readAt && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={(event) => {
                    event.stopPropagation();
                    handleRead(item.id);
                  }}
                >
                  {t("mark-read")}
                </Button>
              )}
            </CardContent>
          </Card>
        ))
      )}

      <Dialog open={Boolean(selected)} onOpenChange={handleDialogChange}>
        <DialogContent className="max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <span>{selected.type === "new_login_ip" ? t("new-login-title") : selected.title}</span>
                  <Badge variant="secondary" className="capitalize">
                    {selected.type.replace(/_/g, " ")}
                  </Badge>
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <p className="text-muted-foreground">{selected.message}</p>
                <p className="text-muted-foreground text-xs">{new Date(selected.createdAt).toLocaleString()}</p>
                {selected.data && (
                  <div className="bg-muted/50 space-y-1.5 rounded-md p-3">
                    {DETAIL_FIELDS.map(({ key, labelKey }) => {
                      const value = selected.data?.[key];
                      if (value === undefined || value === null || value === "") return null;
                      return (
                        <div key={key} className="flex gap-2 text-xs">
                          <span className="text-muted-foreground w-24 shrink-0">{t(labelKey)}</span>
                          <span className="font-mono break-all">{String(value)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
