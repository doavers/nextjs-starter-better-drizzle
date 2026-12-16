import { Bell } from "lucide-react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { getNotificationsAction } from "@/actions/common/notification-action";
import { Heading } from "@/components/common/heading";
import PageContainer from "@/components/dashboard/layout/page-container";
import { NotificationsList, type NotificationItem } from "@/components/dashboard/notifications/notifications-list";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dashboard.notifications");
  return { title: t("meta-title"), description: t("meta-desc") };
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations("dashboard.notifications");
  const params = await searchParams;
  const notificationId = typeof params.notification === "string" ? params.notification : undefined;
  const items = (await getNotificationsAction(50)) as NotificationItem[];
  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-6">
        <Heading title={t("title")} description={t("description")} icon={<Bell className="h-6 w-6" />} />
        <NotificationsList items={items} initialNotificationId={notificationId} />
      </div>
    </PageContainer>
  );
}
