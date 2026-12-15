import { getTranslations } from "next-intl/server";

import { ServiceItem, ServicesClient } from "./services-client";

const SERVICE_TARGETS = [
  { id: "web", iconKey: "web", link: "/contact?service=web" },
  { id: "mobile", iconKey: "mobile", link: "/contact?service=mobile" },
  { id: "cloud", iconKey: "cloud", link: "/contact?service=cloud" },
  { id: "ecommerce", iconKey: "ecommerce", link: "/contact?service=ecommerce" },
] as const;

const Services = async () => {
  const t = await getTranslations("services");

  const services: ServiceItem[] = SERVICE_TARGETS.map((service, index) => ({
    ...service,
    title: t(`service-list.${index + 1}.title`),
    description: t(`service-list.${index + 1}.description`),
    features: t.raw(`service-list.${index + 1}.features`) as string[],
  }));

  return <ServicesClient services={services} requestLabel={t("request-a-quote")} />;
};

export default Services;
