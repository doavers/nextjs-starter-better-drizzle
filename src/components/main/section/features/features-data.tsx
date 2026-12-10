import { Cloud, Code2, Headset, Layers, Layout, ShoppingBag, TrendingUp, Webhook } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Feature } from "@/types/frontend/feature";

const FeaturesData = async () => {
  const t = await getTranslations("features-data");
  const featuresData: Feature[] = [
    {
      id: 1,
      icon: <Code2 className="h-6 w-6" />,
      title: t("1.title"),
      paragraph: t("1.paragraph"),
      btn: t("btn"),
      btnLink: "/services",
    },
    {
      id: 2,
      icon: <Layout className="h-6 w-6" />,
      title: t("2.title"),
      paragraph: t("2.paragraph"),
      btn: t("btn"),
      btnLink: "/services",
    },
    {
      id: 3,
      icon: <Webhook className="h-6 w-6" />,
      title: t("3.title"),
      paragraph: t("3.paragraph"),
      btn: t("btn"),
      btnLink: "/services",
    },
    {
      id: 4,
      icon: <ShoppingBag className="h-6 w-6" />,
      title: t("4.title"),
      paragraph: t("4.paragraph"),
      btn: t("btn"),
      btnLink: "/services",
    },
    {
      id: 5,
      icon: <Cloud className="h-6 w-6" />,
      title: t("5.title"),
      paragraph: t("5.paragraph"),
      btn: t("btn"),
      btnLink: "/services",
    },
    {
      id: 6,
      icon: <TrendingUp className="h-6 w-6" />,
      title: t("6.title"),
      paragraph: t("6.paragraph"),
      btn: t("btn"),
      btnLink: "/services",
    },
    {
      id: 7,
      icon: <Headset className="h-6 w-6" />,
      title: t("7.title"),
      paragraph: t("7.paragraph"),
      btn: t("btn"),
      btnLink: "/contact",
    },
    {
      id: 8,
      icon: <Layers className="h-6 w-6" />,
      title: t("8.title"),
      paragraph: t("8.paragraph"),
      btn: t("btn"),
      btnLink: "/portfolio",
    },
  ];

  return featuresData;
};

export default FeaturesData;
