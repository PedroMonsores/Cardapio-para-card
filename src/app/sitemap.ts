import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { listarSlugs } from "@/lib/cardapio";
import { urlDoSite } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("days");
  const base = urlDoSite();
  const lojas = await listarSlugs();
  return [
    { url: base, changeFrequency: "monthly", priority: 1 },
    ...lojas.map((slug) => ({ url: `${base}/${slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    { url: `${base}/privacidade`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
