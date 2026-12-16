"use client";

import { Building2, Plus, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useOrganizationContext } from "@/hooks/use-organization-context";

export function NoOrganizationSuggestion() {
  const t = useTranslations("dashboard.organization");
  const { isLoading } = useOrganizationContext();
  const router = useRouter();

  if (isLoading) {
    return null;
  }

  const handleCreateOrganization = () => {
    router.push("/dashboard/organization");
  };

  return (
    <Card className="mx-auto max-w-lg text-center">
      <CardHeader className="pb-4">
        <div className="mx-flex bg-primary/10 mx-auto mb-4 size-16 items-center justify-center rounded-full">
          <Building2 className="text-primary size-8" />
        </div>
        <CardTitle className="text-2xl">{t("no-org.title")}</CardTitle>
        <CardDescription className="text-base">{t("no-org.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <h4 className="font-medium">{t("no-org.benefits")}</h4>
          <ul className="text-muted-foreground space-y-1 text-left text-sm">
            <li>{t("no-org.benefit-1")}</li>
            <li>{t("no-org.benefit-2")}</li>
            <li>{t("no-org.benefit-3")}</li>
            <li>{t("no-org.benefit-4")}</li>
          </ul>
        </div>
        <Button onClick={handleCreateOrganization} className="w-full" size="lg">
          <Plus className="mr-2 size-4" />
          {t("no-org.create")}
          <ArrowRight className="ml-2 size-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
