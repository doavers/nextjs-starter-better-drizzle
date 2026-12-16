import { getTranslations } from "next-intl/server";

import { Heading } from "@/components/common/heading";
import PageContainer from "@/components/dashboard/layout/page-container";

import { KanbanBoard } from "./kanban-board";
import NewTaskDialog from "./new-task-dialog";

export default async function KanbanViewPage() {
  const t = await getTranslations("dashboard.kanban");
  return (
    <PageContainer>
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <Heading title={t("title")} description={t("desc")} />
          <NewTaskDialog />
        </div>
        <KanbanBoard />
      </div>
    </PageContainer>
  );
}
