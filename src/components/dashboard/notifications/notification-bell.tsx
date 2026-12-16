"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import {
  getNotificationsAction,
  getUnreadNotificationCountAction,
  markNotificationReadAction,
} from "@/actions/common/notification-action";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt: Date | string | null;
  createdAt: Date | string;
};

export function NotificationBell() {
  const t = useTranslations("dashboard.notifications");
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: unread = 0 } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => getUnreadNotificationCountAction(),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const { data: latest = [] } = useQuery({
    queryKey: ["notifications", "latest"],
    queryFn: async () => (await getNotificationsAction(5)) as NotificationItem[],
    enabled: open,
  });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) void queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const handleItemClick = (id: string) => {
    setOpen(false);
    void markNotificationReadAction(id)
      .then(() => queryClient.invalidateQueries({ queryKey: ["notifications"] }))
      .catch(() => undefined);
  };

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="border-border relative border"
          aria-label={unread > 0 ? t("bell-label-unread", { count: unread }) : t("bell-label")}
        >
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="bg-destructive text-destructive-foreground absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{t("title")}</span>
          {unread > 0 && (
            <span className="text-muted-foreground text-xs font-normal">{t("unread-count", { count: unread })}</span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {latest.length === 0 ? (
          <div className="text-muted-foreground px-2 py-4 text-center text-sm">{t("empty")}</div>
        ) : (
          latest.map((item) => (
            <DropdownMenuItem key={item.id} asChild className="items-start">
              <Link
                href={`/dashboard/notifications?notification=${item.id}`}
                onClick={() => handleItemClick(item.id)}
                className="flex flex-col gap-0.5"
              >
                <div className="flex w-full items-center gap-2">
                  {!item.readAt && <span className="bg-primary size-2 shrink-0 rounded-full" />}
                  <span className="truncate text-sm font-medium">
                    {item.type === "new_login_ip" ? t("new-login-title") : item.title}
                  </span>
                </div>
                <span className="text-muted-foreground line-clamp-2 text-xs">{item.message}</span>
                <span className="text-muted-foreground text-[10px]">{new Date(item.createdAt).toLocaleString()}</span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 text-sm font-medium"
          >
            {t("view-all")}
            <ChevronRight className="size-4" />
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
