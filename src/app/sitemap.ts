import type { MetadataRoute } from "next";

import { APP_CONFIG } from "@/config/app-config";

const PATHS = ["", "/about", "/services", "/portfolio", "/pricing", "/blogs", "/contact", "/docs"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = APP_CONFIG.url.replace(/\/$/, "");
  return PATHS.map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
