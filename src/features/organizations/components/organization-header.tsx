import { PlusIcon, Building2Icon } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export async function OrganizationHeader() {
  const t = await getTranslations("dashboard.organization");
  const tNav = await getTranslations("dashboard.nav");
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const userRole = session?.user?.role;
  const isAdmin = userRole === "superadmin" || userRole === "admin";

  return (
    <div className="flex items-start justify-between">
      <div className="space-y-1">
        <Building2Icon className="h-6 w-6" />
        <h1 className="text-2xl font-semibold tracking-tight">
          {isAdmin ? t("header-admin-title") : t("header-user-title")}
        </h1>
        <p className="text-muted-foreground text-sm">{isAdmin ? t("header-admin-desc") : t("header-user-desc")}</p>
      </div>
      {isAdmin && (
        <Link href="/dashboard/organization/new" className={cn(buttonVariants(), "gap-2 text-xs md:text-sm")}>
          <PlusIcon className="h-4 w-4" />
          {tNav("add-organization")}
        </Link>
      )}
    </div>
  );
}
