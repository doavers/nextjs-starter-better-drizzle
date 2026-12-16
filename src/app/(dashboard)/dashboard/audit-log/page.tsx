import { ScrollText } from "lucide-react";
import { Metadata } from "next";

import { Heading } from "@/components/common/heading";
import PageContainer from "@/components/dashboard/layout/page-container";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AuditLogListing } from "@/features/audit-log/components/audit-log-listing";
import { requireAdmin } from "@/lib/server-access-control";

export const metadata: Metadata = {
  title: "Dashboard: Audit Log",
  description: "Audit trail of user actions and security events",
};

export default async function AuditLogPage() {
  await requireAdmin();

  return (
    <PageContainer scrollable={false}>
      <div className="flex max-w-full flex-1 flex-col space-y-6">
        <div className="space-y-1">
          <Heading
            title="Audit Log"
            description="User actions and security events"
            icon={<ScrollText className="h-6 w-6" />}
          />
        </div>

        <Card className="flex-1">
          <CardHeader className="px-6 py-4">
            <CardTitle className="text-lg font-semibold">Audit Log</CardTitle>
            <CardDescription>View and filter all recorded user actions and security events.</CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="p-0">
            <div className="mx-2 w-full md:mx-2 lg:mx-2">
              <AuditLogListing />
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
