"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { markAllNotificationsReadAction, markNotificationReadAction } from "@/actions/common/notification-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt: Date | string | null;
  createdAt: Date | string;
};

export function NotificationsList({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const unread = items.filter((item) => !item.readAt).length;

  const handleRead = (id: string) => {
    startTransition(async () => {
      try {
        await markNotificationReadAction(id);
        await queryClient.invalidateQueries({ queryKey: ["notifications"] });
        router.refresh();
      } catch {
        toast.error("Failed to mark notification as read.");
      }
    });
  };

  const handleReadAll = () => {
    startTransition(async () => {
      try {
        await markAllNotificationsReadAction();
        await queryClient.invalidateQueries({ queryKey: ["notifications"] });
        router.refresh();
      } catch {
        toast.error("Failed to mark notifications as read.");
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" disabled={pending || unread === 0} onClick={handleReadAll}>
          Mark all as read
        </Button>
      </div>
      {items.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-10 text-center text-sm">No notifications yet.</CardContent>
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id} className={item.readAt ? undefined : "border-primary/40"}>
            <CardContent className="flex items-start justify-between gap-4 py-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-muted-foreground text-sm">{item.message}</p>
                <p className="text-muted-foreground text-xs">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              {!item.readAt && (
                <Button variant="ghost" size="sm" disabled={pending} onClick={() => handleRead(item.id)}>
                  Mark read
                </Button>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
