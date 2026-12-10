import { getTranslations } from "next-intl/server";

import { CallToActionClient } from "./call-to-action-client";

const CallToAction = async () => {
  const t = await getTranslations("call-to-action");
  return (
    <CallToActionClient
      title={t("title")}
      highlight={t("get-started-now")}
      description={t("description")}
      ctaLabel={t("contact-us")}
    />
  );
};

export default CallToAction;
