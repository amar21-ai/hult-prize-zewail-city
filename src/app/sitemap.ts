import type { MetadataRoute } from "next";
import { getAnnouncementSlugs, getPeopleSlugs, getPublishedEventSlugs, getPublishedStartupSlugs, getSeasons } from "@/lib/data/public";
import { env } from "@/lib/env";
import { localePath, locales } from "@/lib/i18n";

export const revalidate = 3600;

/** Every public page in both languages, with hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, startups, news, seasons, people] = await Promise.all([
    getPublishedEventSlugs(),
    getPublishedStartupSlugs(),
    getAnnouncementSlugs(),
    getSeasons(),
    getPeopleSlugs(),
  ]);
  const paths = [
    "/",
    "/events",
    "/academy",
    "/startups",
    "/team",
    "/people",
    "/about",
    "/news",
    "/sponsors",
    "/gallery",
    "/faq",
    "/find-a-team",
    "/seasons",
    "/privacy",
    ...(seasons.some((s) => s.competition_published) ? ["/competition"] : []),
    ...events.map((s) => `/events/${s}`),
    ...startups.map((s) => `/startups/${s}`),
    ...news.map((s) => `/news/${s}`),
    ...people.map((s) => `/people/${s}`),
    ...seasons.map((s) => `/seasons/${s.slug}`),
  ];
  return paths.map((path) => ({
    url: `${env.siteUrl}${path === "/" ? "" : path}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${env.siteUrl}${localePath(l, path)}`])) },
  }));
}
