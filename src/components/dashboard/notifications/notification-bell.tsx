"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";

import { getUnreadNotificationCountAction } from "@/actions/common/notification-action";
import { Button } from "@/components/ui/button";

export function NotificationBell() {
  const { data: unread = 0 } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => getUnreadNotificationCountAction(),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  return (
    <Button asChild variant="ghost" size="icon" className="relative" aria-label="Notifications">
      <Link href="/dashboard/notifications">
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="bg-destructive text-destructive-foreground absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
    </Button>
  );
}
