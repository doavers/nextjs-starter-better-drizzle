import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { getUserByIdAction } from "@/actions/common/user-action";
import UserType from "@/types/common/user-type";

import UserForm from "./user-form";

type TUserViewPageProps = {
  traceId: string;
  userId: string;
};

export default async function UserViewPage({ traceId, userId }: TUserViewPageProps) {
  const t = await getTranslations("dashboard.users");
  let user = null;
  let pageTitle = t("form.add-title");

  if (userId !== "new") {
    const apiRes = await getUserByIdAction(traceId, userId);
    user = apiRes.data as UserType;
    if (!user) {
      notFound();
    }
    pageTitle = t("form.edit-title");
  }

  return <UserForm initialData={user} pageTitle={pageTitle} />;
}
