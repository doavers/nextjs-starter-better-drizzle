import { getTranslations } from "next-intl/server";

import { clientsData } from "@/data/clients-data";

import { ClientsClient } from "./clients-client";

const Clients = async () => {
  const t = await getTranslations("hero");
  return <ClientsClient clients={clientsData} title={t("trusted-by")} />;
};

export default Clients;
