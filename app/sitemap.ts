import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getAllBusinesses } from "@/data/businesses";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const cleanHost = host.split(":")[0].toLowerCase();
  const now = new Date();

  // Si acceden desde el dominio de AM Centro de Estética Vehicular (Google Search Console amesteticavehicular.com.ar)
  if (cleanHost === "amesteticavehicular.com.ar" || cleanHost === "www.amesteticavehicular.com.ar") {
    return [
      {
        url: "https://amesteticavehicular.com.ar/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  // Si acceden desde el dominio de Mc Detail Neuquén (Google Search Console mcdetail.com.ar)
  if (cleanHost === "mcdetail.com.ar" || cleanHost === "www.mcdetail.com.ar") {
    return [
      {
        url: "https://mcdetail.com.ar/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  // Si acceden desde el dominio de Platinum Querétaro (Google Search Console platinumdetallado.com)
  if (cleanHost === "platinumdetallado.com" || cleanHost === "www.platinumdetallado.com") {
    return [
      {
        url: "https://platinumdetallado.com/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  // Si acceden desde el dominio de Shalom Detailing Toluca (Google Search Console shalomdetailing.com)
  if (cleanHost === "shalomdetailing.com" || cleanHost === "www.shalomdetailing.com") {
    return [
      {
        url: "https://shalomdetailing.com/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  // Si acceden desde el dominio de The Zone Car Detailing San Luis Potosí (Google Search Console thezonecardetailing.com)
  if (cleanHost === "thezonecardetailing.com" || cleanHost === "www.thezonecardetailing.com") {
    return [
      {
        url: "https://thezonecardetailing.com/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  // Si acceden desde el dominio exclusivo de JDS Detailing Car Studio (Google Search Console jdsdetailing.com.ar)
  if (cleanHost === "jdsdetailing.com.ar" || cleanHost === "www.jdsdetailing.com.ar" || cleanHost.includes("jdsdetailing") || cleanHost.includes("jdscardetail")) {
    return [
      {
        url: "https://jdsdetailing.com.ar/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1.0,
      },
    ];
  }

  // Catálogo completo para el dominio demostrador global
  const baseUrl = "https://detailing-demos-three.vercel.app";
  const CUSTOM_DOMAIN_SLUGS = new Set([
    "am-centro-de-estetica-vehicular",
    "mc-detail-detailing",
    "platinum-detallado-automotriz-a-domicilio",
    "shalom-estetica-automotriz",
    "the-zone-car-autospa-detailing",
    "jds-detailing",
    "jds-detailing-car-estudio",
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/antes-despues`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  const businesses = getAllBusinesses();
  const businessRoutes: MetadataRoute.Sitemap = businesses
    .filter((b) => b.slug && !b.slug.includes("demo") && !CUSTOM_DOMAIN_SLUGS.has(b.slug))
    .map((b) => ({
      url: `${baseUrl}/d/${b.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  return [...staticRoutes, ...businessRoutes];
}
