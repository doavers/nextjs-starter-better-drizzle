"use client";

import { useTranslations } from "next-intl";
import { parseAsInteger, useQueryState } from "nuqs";
import { useEffect, useState } from "react";

import { getUsersAction } from "@/actions/common/user-action";
import { APIPagingResponse } from "@/types/api/api-response";
import UserType from "@/types/common/user-type";

import { UserTable } from "./user-tables";
import { createColumns } from "./user-tables/columns";
import { ActionMode } from "./user-tables/options";

export default function UserListingPage({ traceId }: { traceId: string }) {
  const t = useTranslations("dashboard.users");
  const [actionMode] = useState<ActionMode>("normal");
  const [users, setUsers] = useState<UserType[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);

  // Use useQueryState to access search parameters in the client component
  const [page] = useQueryState("page", parseAsInteger.withDefault(1));
  const [pageLimit] = useQueryState("perPage", parseAsInteger.withDefault(10));
  const [sort] = useQueryState("sort");
  const [roles] = useQueryState("role");
  const [search] = useQueryState("name");
  const [categories] = useQueryState("category");

  // Fetch users whenever search parameters change
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);

        const filters = {
          traceId,
          page,
          limit: pageLimit,
          sort: sort ?? undefined,
          roles: roles ?? undefined,
          ...(search && { search }),
          ...(categories && { categories: categories }),
        };

        const apiRes = (await getUsersAction(filters)) as APIPagingResponse;
        const total = apiRes.paging?.total ?? 0;
        const userData: UserType[] = Array.isArray(apiRes.data) ? (apiRes.data as UserType[]) : [];

        setUsers(userData);
        setTotalUsers(total);
      } catch (error) {
        console.error("Error loading users:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [traceId, page, pageLimit, sort, roles, search, categories]);

  const tableColumns = createColumns(actionMode, t);

  if (loading) {
    return (
      <div className="flex justify-center p-6">
        <div>{t("loading")}</div>
      </div>
    );
  }

  // Handle empty state
  if (users.length === 0 && totalUsers === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="text-center">
          <h3 className="text-muted-foreground mt-2 text-sm font-semibold">{t("no-users")}</h3>
          <p className="text-muted-foreground mt-1 text-sm">{t("no-users-desc")}</p>
        </div>
      </div>
    );
  }

  // Handle search/filter with no results
  if (users.length === 0 && totalUsers > 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="text-center">
          <h3 className="text-muted-foreground mt-2 text-sm font-semibold">{t("no-match")}</h3>
          <p className="text-muted-foreground mt-1 text-sm">{t("no-match-desc")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* User Table */}
      <UserTable data={users} totalItems={totalUsers} columns={tableColumns} />
    </div>
  );
}
