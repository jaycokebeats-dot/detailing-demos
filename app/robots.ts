import type { MetadataRoute } from "next";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const cleanHost = host.split(":")[0].toLowerCase();

  let sitemapUrl = "https://detailing-demos-three.vercel.app/sitemap.xml";
  if (cleanHost === "amesteticavehicular.com.ar" || cleanHost === "www.amesteticavehicular.com.ar") {
    sitemapUrl = "https://amesteticavehicular.com.ar/sitemap.xml";
  } else if (cleanHost === "mcdetail.com.ar" || cleanHost === "www.mcdetail.com.ar") {
    sitemapUrl = "https://mcdetail.com.ar/sitemap.xml";
  } else if (cleanHost === "platinumdetallado.com" || cleanHost === "www.platinumdetallado.com") {
    sitemapUrl = "https://platinumdetallado.com/sitemap.xml";
  } else if (cleanHost === "shalomdetailing.com" || cleanHost === "www.shalomdetailing.com") {
    sitemapUrl = "https://shalomdetailing.com/sitemap.xml";
  } else if (cleanHost === "thezonecardetailing.com" || cleanHost === "www.thezonecardetailing.com") {
    sitemapUrl = "https://thezonecardetailing.com/sitemap.xml";
  } else if (cleanHost.includes("jdsdetailing") || cleanHost.includes("jdscardetail") || cleanHost.includes("jds-detailing")) {
    const apexJds = cleanHost.replace(/^www\./, "");
    sitemapUrl = `https://${apexJds}/sitemap.xml`;
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/d/*", "/jds-detailing", "/antes-despues", "/favicon*", "/og*", "/logo/*"],
        disallow: ["/admin", "/admin/*", "/api/*", "/checkin", "/presupuesto"],
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/d/*", "/jds-detailing", "/antes-despues", "/favicon*", "/og*", "/logo/*"],
        disallow: ["/admin", "/admin/*", "/api/*"],
      },
      {
        userAgent: "Googlebot-Image",
        allow: ["/", "/favicon*", "/favicon.ico", "/*.png", "/*.svg", "/*.ico", "/*.jpg", "/og*", "/logo/*"],
      },
    ],
    sitemap: sitemapUrl,
  };
}
