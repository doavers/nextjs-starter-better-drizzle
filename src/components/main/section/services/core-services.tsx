import { getTranslations } from "next-intl/server";

import { CoreServiceItem, CoreServicesClient } from "./core-services-client";

const CoreServices = async () => {
  const t = await getTranslations("services");

  const services: CoreServiceItem[] = [
    {
      id: "web",
      iconKey: "web",
      title: t("service-list.1.title"),
      description: t("service-list.1.description"),
    },
    {
      id: "mobile",
      iconKey: "mobile",
      title: t("service-list.2.title"),
      description: t("service-list.2.description"),
    },
    {
      id: "cloud",
      iconKey: "cloud",
      title: t("service-list.3.title"),
      description: t("service-list.3.description"),
    },
    {
      id: "ecommerce",
      iconKey: "ecommerce",
      title: t("service-list.4.title"),
      description: t("service-list.4.description"),
    },
  ];

  return (
    <CoreServicesClient
      title={t("title")}
      description={t("description")}
      exploreLabel={t("explore-our-services")}
      services={services}
    />
  );
};

export default CoreServices;
