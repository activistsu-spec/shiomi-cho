import type { MetadataRoute } from "next";
import portsData from "@/public/data/ports.json";
import type { PortDataset } from "@/lib/types";

const BASE = "https://shiomi-cho.netlify.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const dataset = portsData as unknown as PortDataset;
  const now = new Date();
  const portUrls: MetadataRoute.Sitemap = dataset.ports
    .filter(
      (p) =>
        (p as unknown as { la: number | null }).la != null &&
        (p as unknown as { lo: number | null }).lo != null
    )
    .map((p) => ({
      url: `${BASE}/port/${p.i}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
  return [
    { url: BASE, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    ...portUrls,
  ];
}
