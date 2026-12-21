import type { MetadataRoute } from "next";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const cleanHost = host.split(":")[0].toLowerCase();

  let sitemapUrl = "https://detailing-demos-three.vercel.app/sitemap.xml";
  let isCustomDomain = false;

  if (cleanHost === "amesteticavehicular.com.ar" || cleanHost === "www.amesteticavehicular.com.ar") {
    sitemapUrl = "https://amesteticavehicular.com.ar/sitemap.xml";
    isCustomDomain = true;
  } else if (cleanHost === "mcdetail.com.ar" || cleanHost === "www.mcdetail.com.ar") {
    sitemapUrl = "https://mcdetail.com.ar/sitemap.xml";
    isCustomDomain = true;
  } else if (cleanHost === "platinumdetallado.com" || cleanHost === "www.platinumdetallado.com") {
    sitemapUrl = "https://platinumdetallado.com/sitemap.xml";
    isCustomDomain = true;
  } else if (cleanHost === "shalomdetailing.com" || cleanHost === "www.shalomdetailing.com") {
    sitemapUrl = "https://shalomdetailing.com/sitemap.xml";
    isCustomDomain = true;
  } else if (cleanHost === "thezonecardetailing.com" || cleanHost === "www.thezonecardetailing.com") {
    sitemapUrl = "https://thezonecardetailing.com/sitemap.xml";
    isCustomDomain = true;
  } else if (cleanHost === "jdsdetailing.com.ar" || cleanHost === "www.jdsdetailing.com.ar" || cleanHost.includes("jdsdetailing") || cleanHost.includes("jdscardetail")) {
    sitemapUrl = "https://jdsdetailing.com.ar/sitemap.xml";
    isCustomDomain = true;
  }

  if (isCustomDomain) {
    const customDisallow = [
      "/admin",
      "/admin/*",
      "/api/*",
      "/checkin",
      "/aceite",
      "/cambio-aceite",
      "/sticker-aceite",
      "/control-aceite",
      "/carnet/*",
      "/estado/*",
      "/app-2112",
      "/app-2112/*",
      "/presupuesto-mecanica",
      "/presupuesto",
      "/taller",
      "/caja",
      "/panel-caja",
      "/gestion",
      "/d/*",
      "/jds-detailing",
      "/antes-despues",
    ];
    return {
      rules: [
        {
          userAgent: "*",
          allow: ["/", "/favicon*", "/og*", "/logo/*"],
          disallow: customDisallow,
        },
        {
          userAgent: "Googlebot",
          allow: ["/", "/favicon*", "/og*", "/logo/*"],
          disallow: customDisallow,
        },
        {
          userAgent: "Googlebot-Image",
          allow: ["/", "/favicon*", "/favicon.ico", "/*.png", "/*.svg", "/*.ico", "/*.jpg", "/og*", "/logo/*"],
        },
      ],
      sitemap: sitemapUrl,
    };
  }

  // En el dominio demostrador (*.vercel.app): permitimos el rastreo de /d/* para que Googlebot
  // pueda leer la cabecera X-Robots-Tag: noindex y desindexar cualquier demo previa, pero sin anunciar sitemap.
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/d/*"],
        disallow: ["/admin", "/admin/*", "/api/*", "/checkin", "/aceite", "/cambio-aceite", "/sticker-aceite", "/control-aceite", "/carnet/*", "/estado/*", "/app-2112", "/app-2112/*", "/presupuesto-mecanica", "/presupuesto", "/taller", "/caja", "/panel-caja", "/gestion"],
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/d/*"],
        disallow: ["/admin", "/admin/*", "/api/*", "/checkin", "/aceite", "/cambio-aceite", "/sticker-aceite", "/control-aceite", "/carnet/*", "/estado/*", "/app-2112", "/app-2112/*", "/presupuesto-mecanica", "/presupuesto", "/taller", "/caja", "/panel-caja", "/gestion"],
      },
    ],
  };
}
