import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { getOrganizationByIdAction } from "@/actions/common/organization-action";
import { OrganizationType } from "@/types/common/organization-type";

import OrganizationForm from "./organization-form";

type TOrganizationViewPageProps = {
  traceId: string;
  organizationId: string;
};

export default async function OrganizationViewPage({ traceId, organizationId }: TOrganizationViewPageProps) {
  const t = await getTranslations("dashboard.organization");
  let organization = null;
  let pageTitle = t("view.create-title");

  if (organizationId !== "new") {
    const apiRes = await getOrganizationByIdAction(traceId, organizationId);
    organization = apiRes.data as OrganizationType;
    if (!organization) {
      notFound();
    }
    pageTitle = t("view.edit-title");
  }

  return <OrganizationForm initialData={organization} pageTitle={pageTitle} />;
}
