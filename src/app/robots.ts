import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/find-a-team/manage", "/ar/find-a-team/manage"] }],
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
