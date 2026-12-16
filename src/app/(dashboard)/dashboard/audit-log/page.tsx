import { ScrollText } from "lucide-react";
import { Metadata } from "next";

import { Heading } from "@/components/common/heading";
import { AuditLogTable, type AuditLogRow } from "@/components/dashboard/audit-log/audit-log-table";
import PageContainer from "@/components/dashboard/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/server-access-control";
import { getAuditLogs } from "@/server/audit-logs";

export const metadata: Metadata = {
  title: "Dashboard: Audit Log",
  description: "Audit trail of user actions and security events",
};

const CATEGORIES = ["", "auth", "user", "organization", "member", "invitation", "security"];
const ACTIONS = [
  "",
  "create",
  "update",
  "delete",
  "login",
  "login_failed",
  "logout",
  "accept",
  "cancel",
  "ban",
  "unban",
  "impersonate",
];

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const get = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value : undefined;
  };

  const page = Number(get("page") ?? "1");
  const result = await getAuditLogs({
    page: Number.isFinite(page) ? page : 1,
    category: get("category"),
    action: get("action"),
    search: get("search"),
    from: get("from"),
    to: get("to"),
  });

  const buildHref = (nextPage: number) => {
    const query = new URLSearchParams();
    for (const key of ["category", "action", "search", "from", "to"]) {
      const value = get(key);
      if (value) query.set(key, value);
    }
    query.set("page", String(nextPage));
    return `/dashboard/audit-log?${query.toString()}`;
  };

  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-6">
        <Heading
          title="Audit Log"
          description="User actions and security events"
          icon={<ScrollText className="h-6 w-6" />}
        />

        <form className="flex flex-wrap items-end gap-2" method="get">
          <Input
            name="search"
            placeholder="Search actor, target, event"
            defaultValue={get("search") ?? ""}
            className="w-64"
          />
          <select name="category" defaultValue={get("category") ?? ""} className="h-9 rounded-md border px-2 text-sm">
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category || "All categories"}
              </option>
            ))}
          </select>
          <select name="action" defaultValue={get("action") ?? ""} className="h-9 rounded-md border px-2 text-sm">
            {ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action || "All actions"}
              </option>
            ))}
          </select>
          <Input type="date" name="from" defaultValue={get("from") ?? ""} className="w-40" />
          <Input type="date" name="to" defaultValue={get("to") ?? ""} className="w-40" />
          <Button type="submit" size="sm">
            Filter
          </Button>
        </form>

        <AuditLogTable rows={result.rows as unknown as AuditLogRow[]} />

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {result.page} of {result.totalPages} ({result.total} events)
          </span>
          <div className="flex gap-2">
            {result.page > 1 && (
              <Button asChild size="sm" variant="outline">
                <a href={buildHref(result.page - 1)}>Previous</a>
              </Button>
            )}
            {result.page < result.totalPages && (
              <Button asChild size="sm" variant="outline">
                <a href={buildHref(result.page + 1)}>Next</a>
              </Button>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
