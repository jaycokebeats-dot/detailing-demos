import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Landing from "@/components/Landing";
import DemoClientLanding from "@/components/DemoClientLanding";
import { getAllBusinesses, getBusiness } from "@/data/businesses";
import { getBusinessData } from "@/lib/supabase";

const HIDDEN_SLUGS = new Set<string>([
  "ec-detail-estetica-vehicular",
  "auto-detail-camino-real",
]);

// Forzar renderizado en el servidor dinámico para que siempre sirva los datos actualizados de Supabase
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (HIDDEN_SLUGS.has(slug)) return {};
  const headersList = await headers();
  const host = headersList.get("host") || "";
  const cleanHost = host.split(":")[0].toLowerCase();
  const isDemoHost =
    !cleanHost ||
    cleanHost.endsWith(".vercel.app") ||
    cleanHost === "localhost" ||
    cleanHost === "127.0.0.1";

  const staticBiz = getBusiness(slug);
  const cloudBiz = await getBusinessData(slug);
  const biz = cloudBiz || staticBiz;
  if (!biz) return {};
  const isSpain = biz.pais === "ES" || biz.template === "spain";
  const isMexico = biz.pais === "MX" || biz.template === "mexico";
  const isPanama = biz.pais === "PA" || biz.template === "panama";
  const isColombia = biz.pais === "CO" || biz.template === "colombia";
  const isArgentinaPro = biz.template === "argentina_pro";
  const isPlatinum = slug === "platinum-detallado-automotriz-a-domicilio" || biz.slug === "platinum-detallado-automotriz-a-domicilio";
  const isShalom = slug === "shalom-estetica-automotriz" || slug === "shalom" || biz.slug === "shalom-estetica-automotriz";
  const isTheZone = slug === "the-zone-car-autospa-detailing" || slug === "thezone" || slug === "the-zone" || biz.slug === "the-zone-car-autospa-detailing";
  const isMcDetail = slug === "mc-detail-detailing" || slug === "mc-detail" || biz.slug === "mc-detail-detailing";
  const isAmCentro = slug === "am-centro-de-estetica-vehicular" || slug === "am-centro" || biz.slug === "am-centro-de-estetica-vehicular";
  const isJds = slug === "jds-detailing" || slug === "jds-detailing-car-estudio" || biz.slug === "jds-detailing";
  const isDiLorenzo = slug === "di-lorenzo-detailing" || slug === "di-lorenzo" || biz.slug === "di-lorenzo-detailing";
  const isCaribeGang = slug === "polarizados-wrap-caribe-gang" || biz.slug === "polarizados-wrap-caribe-gang";

  let titulo = `${biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim()} — Detailing Profesional en ${biz.ciudad}`;
  let descripcion = `Detailing profesional a mano en ${biz.ciudad}: lavado sin remolinos, corrección de pintura y recubrimiento cerámico. Pedí tu turno por WhatsApp.`;

  if (isAmCentro) {
    titulo = "AM Centro de Estética Vehicular | Detailing, Polarizados & PPF en Villa María";
    descripcion = "Centro profesional de estética vehicular en Villa María, Córdoba: tratamientos cerámicos, corrección de laca, polarizados nano-cerámicos y protección PPF. Turnos y presupuestos online.";
  } else if (isPlatinum) {
    titulo = "Platinum Detallado Automotriz a Domicilio | Detailing & Cerámico en Querétaro";
    descripcion = "Servicio exclusivo de detallado automotriz a domicilio en Querétaro: tratamientos cerámicos Gyeon®, pulido de pintura, interiores a vapor y paquetes express. Zibatá, Juriquilla, El Campanario. ¡Cotiza tu auto al instante!";
  } else if (isMcDetail) {
    titulo = "Mc Detail Detailing | Polarizados, PPF y Detailing en Neuquén";
    descripcion = "Estudio profesional de detailing en Neuquén: polarizados nano cerámicos, protección PPF, tratamientos cerámicos 9H y estética vehicular. Turnos por WhatsApp.";
  } else if (isShalom) {
    titulo = "Shalom Estética Automotriz | Detailing, Películas Antiasalto & Cerámico en Toluca";
    descripcion = "Estudio profesional de estética automotriz y detailing en Toluca, Estado de México: películas antiasalto 3M y Llumar con garantía por escrito, blindaje PPF, corrección de pintura y recubrimientos cerámicos. ¡Cotiza tu auto al instante!";
  } else if (isTheZone) {
    titulo = "The Zone Car Detailing | Estética Automotriz, Cerámico, PPF & Mecánica en San Luis Potosí";
    descripcion = "Estudio profesional de autospa, detallado automotriz y taller mecánico en San Luis Potosí: recubrimiento cerámico, películas de seguridad y control solar XPEL, pulido de pintura, interiores a vapor y mantenimiento mecánico. ¡Cotiza tu servicio en línea!";
  } else if (isJds) {
    titulo = "JDS Detailing Car Studio | Detailing Profesional & Estética en Villa Ballester";
    descripcion = "Taller de estética del automotor en Villa Ballester: tratamientos cerámicos, acrílicos y abrillantado, limpieza de motor a vapor, PPF brillante y lavado premium. Tu auto, en las mejores manos.";
  } else if (isDiLorenzo) {
    titulo = "Di Lorenzo Detailing | Detailing Profesional & Tratamiento Cerámico en Haedo";
    descripcion = "Estudio profesional de estética vehicular en Haedo: tratamientos cerámicos 9H, corrección de laca, limpieza profunda de tapizados y PPF. Pedí tu turno por WhatsApp.";
  } else if (isCaribeGang) {
    titulo = "Polarizados & Wrap Caribe Gang | Películas 3M, PPF, Pintura y Detallado en Playa del Carmen";
    descripcion = "Especialistas en películas 3M automotriz y arquitectónica (10 años de garantía), películas convencionales (3 años), PPF brillante/mate/color, corrección de pintura, cerámicos, faros, cristales y taller de pintura en Playa del Carmen.";
  } else if (isSpain) {
    descripcion = `Detailing profesional de coches en ${biz.ciudad}: lavado a mano, corrección de pintura y tratamiento cerámico. Pide tu cita por WhatsApp.`;
  } else if (isPanama) {
    titulo = `${biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim()} — Wrap, PPF, Cerámico y Papel Ahumado en ${biz.ciudad}`;
    descripcion = `Estética automotriz, cambio de color (wrap), protección PPF, cerámico 9H y papel ahumado nanocerámico en ${biz.ciudad}, Panamá. Prueba colores en vivo y cotiza por WhatsApp.`;
  } else if (isColombia) {
    titulo = `${biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim()} — PPF, Wrapping, Cerámico y Detailing en ${biz.ciudad}`;
    descripcion = `Estética automotriz en ${biz.ciudad}, Colombia: protección PPF, cambio de color (wrapping), recubrimiento cerámico 9H, polarizado nanocerámico y detailing profesional. Cotiza por WhatsApp.`;
  } else if (isArgentinaPro) {
    titulo = `${biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim()} — PPF, Wrapping, Cerámico y Detailing en ${biz.ciudad}`;
    descripcion = `Estética vehicular de alta gama en ${biz.ciudad}, Argentina: protección PPF, ploteo y cambio de color (wrapping), tratamiento cerámico 9H, polarizado nanocerámico y detailing profesional. Pedí tu presupuesto por WhatsApp.`;
  } else if (isMexico) {
    descripcion = `Detailing profesional en ${biz.ciudad}: corrección de pintura, recubrimiento cerámico y estética interior. Cotiza por WhatsApp.`;
    if (biz.nicho === "wrapping") {
      titulo = `${biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim()} — Wrap, PPF y Polarizado en ${biz.ciudad}`;
      descripcion = `Cambio de color (wrap), protección de pintura PPF y polarizado cerámico en ${biz.ciudad}. Prueba colores en vivo y cotiza por WhatsApp.`;
    }
  } else if ((biz.pais === "AR" || biz.template === "argentina") && biz.nicho === "wrapping") {
    titulo = `${biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim()} — Wrap, PPF y Polarizado en ${biz.ciudad}`;
    descripcion = `Cambio de color (wrap), lámina protectora PPF y polarizado nanocerámico en ${biz.ciudad}. Probá colores en vivo y cotizá por WhatsApp.`;
  }

  const ogImageUrl = isAmCentro
    ? "https://amesteticavehicular.com.ar/og-am-centro.jpg"
    : isPlatinum
    ? "https://platinumdetallado.com/og-platinum.jpg"
    : isMcDetail
      ? "https://mcdetail.com.ar/og-mcdetail.jpg"
      : isShalom
        ? "https://shalomdetailing.com/logo/shalom-og.jpg"
        : isTheZone
          ? "https://thezonecardetailing.com/og-thezone.jpg"
          : isJds
            ? "https://jdsdetailing.com.ar/og-jds.jpg"
            : (biz.fotos && biz.fotos.length > 0 && biz.fotos[0])
            ? (biz.fotos[0].startsWith("http") ? biz.fotos[0] : `https://detailing-demos-three.vercel.app${biz.fotos[0].startsWith("/") ? "" : "/"}${biz.fotos[0]}`)
            : "https://detailing-demos-three.vercel.app/og-detailing.jpg";

  const canonicalUrl = isAmCentro
    ? "https://amesteticavehicular.com.ar"
    : isPlatinum
    ? "https://platinumdetallado.com"
    : isMcDetail
      ? "https://mcdetail.com.ar"
      : isShalom
        ? "https://shalomdetailing.com"
        : isTheZone
          ? "https://thezonecardetailing.com"
          : isJds
            ? "https://jdsdetailing.com.ar/"
            : `https://detailing-demos-three.vercel.app/d/${biz.slug}`;

  const cleanNombre = biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim();
  const brandName = isAmCentro
    ? "AM Centro de Estética Vehicular"
    : isJds
    ? "JDS Detailing Car Studio"
    : isMcDetail
    ? "Mc Detail Detailing"
    : isPlatinum
    ? "Platinum Detallado Automotriz"
    : isShalom
    ? "Shalom Estética Automotriz"
    : isTheZone
    ? "The Zone Car Detailing"
    : isDiLorenzo
    ? "Di Lorenzo Detailing"
    : cleanNombre;

  return {
    metadataBase: new URL(
      isAmCentro
        ? "https://amesteticavehicular.com.ar"
        : isPlatinum
        ? "https://platinumdetallado.com"
        : isMcDetail
          ? "https://mcdetail.com.ar"
          : isShalom
            ? "https://shalomdetailing.com"
            : isTheZone
              ? "https://thezonecardetailing.com"
              : isJds
                ? "https://jdsdetailing.com.ar"
                : "https://detailing-demos-three.vercel.app"
    ),
    title: {
      absolute: titulo,
    },
    description: descripcion,
    applicationName: brandName,
    verification: isAmCentro
      ? {
          google: "leuXV1SO0PdllU83kfZAlQC9p3-lUAprpCfAFzv5e38",
        }
      : isPlatinum
      ? {
          google: "8KSKdnhVp7_r_zufW5NJuW-O4bCwpQ4t7Gsen_A02VE",
        }
      : isMcDetail
        ? {
            google: "_PneSsBs5qthk7KOsRQyAHCjfsqCLE2nIt3Bm__STbE",
          }
        : isShalom
        ? {
            google: "m5kJSl7blPgMw13V7pfZRJTbpAmH89FNQxqqFUBRzx4",
          }
        : isJds
        ? {
            google: process.env.NEXT_PUBLIC_GSC_JDS || "pbVUYmfbysYcbNExax1UEo0h5RI4FBXQuTxfCY_RO9k",
          }
        : undefined,
    alternates: isDemoHost
      ? undefined
      : {
          canonical: canonicalUrl,
        },
    ...(isDemoHost
      ? {
          robots: {
            index: false,
            follow: false,
            nocache: true,
            googleBot: {
              index: false,
              follow: false,
              noimageindex: true,
            },
          },
        }
      : {}),
    manifest: isAmCentro ? "/manifest-am.json" : isTheZone ? "/manifest-thezone.json" : isJds ? "/manifest-jds.json" : undefined,
    keywords: isAmCentro
      ? [
          "am estetica vehicular",
          "am centro de estetica vehicular",
          "detailing villa maria",
          "polarizados villa maria",
          "tratamiento ceramico villa maria",
          "ppf villa maria",
          "estetica vehicular villa maria cordoba",
          "pulido de autos villa maria",
          "correccion de pintura villa maria",
          "limpieza de tapizados villa maria",
        ]
      : isPlatinum
      ? [
          "detailing queretaro",
          "detallado automotriz a domicilio queretaro",
          "ceramico gyeon queretaro",
          "pulido y encerado de autos queretaro",
          "platinum detallado automotriz",
          "lavado a vapor de interiores queretaro",
          "detailing zibata",
          "detailing juriquilla",
          "detailing el campanario",
          "estetica automotriz a domicilio queretaro",
        ]
      : isMcDetail
        ? [
            "detailing neuquen",
            "polarizados neuquen",
            "ppf neuquen",
            "paint protection film neuquen",
            "tratamiento ceramico neuquen",
            "mc detail detailing",
            "lavado premium neuquen",
            "limpieza de tapizados neuquen",
            "estetica vehicular neuquen",
            "detailing alto valle",
          ]
      : isJds
        ? [
            "detailing villa ballester",
            "jds detailing car studio",
            "tratamiento ceramico villa ballester",
            "tratamiento acrilico villa ballester",
            "pulido de autos villa ballester",
            "polarizado villa ballester",
            "ppf villa ballester",
            "limpieza de motor a vapor san martin",
            "limpieza de chasis villa ballester",
            "restauracion de opticas villa ballester",
            "estetica vehicular villa ballester",
            "taller de detailing buenos aires",
          ]
      : isDiLorenzo
        ? [
            "detailing haedo",
            "di lorenzo detailing",
            "tratamiento ceramico haedo",
            "pulido de autos haedo",
            "polarizado haedo",
            "ppf haedo",
            "limpieza de tapizados haedo",
            "limpieza de motor a vapor haedo",
            "estetica vehicular haedo",
            "detailing zona oeste",
            "taller de detailing moron",
          ]
      : isShalom
        ? [
            "detailing toluca",
            "estetica automotriz toluca",
            "peliculas antiasalto toluca",
            "polarizados toluca",
            "ppf toluca",
            "paint protection film toluca",
            "tratamiento ceramico toluca",
            "shalom estetica automotriz",
            "shalom detailing",
            "lavado de vestiduras toluca",
            "pulido de autos toluca",
            "estetica automotriz metepec",
            "detailing metepec",
            "detailing estado de mexico",
          ]
      : isTheZone
        ? [
            "the zone car detailing",
            "the zone car autospa",
            "detailing san luis potosi",
            "detallado automotriz san luis potosi",
            "estetica automotriz san luis potosi",
            "tratamiento ceramico san luis potosi",
            "recubrimiento ceramico slp",
            "ppf san luis potosi",
            "peliculas xpel san luis potosi",
            "polarizado ceramico san luis potosi",
            "pulido de autos san luis potosi",
            "lavado de vestiduras san luis potosi",
            "taller mecanico san luis potosi",
            "afinaciones y frenos san luis potosi",
          ]
      : ["detailing", "pulido de autos", "tratamiento ceramico", biz.ciudad],
    icons: isAmCentro
      ? {
          icon: [
            { url: "/favicon-am-48.png", sizes: "48x48", type: "image/png" },
            { url: "/favicon-am-192.png", sizes: "192x192", type: "image/png" },
            { url: "/favicon-am.ico" },
            { url: "/favicon-am.svg", type: "image/svg+xml" },
          ],
          shortcut: "/favicon-am.ico",
          apple: [
            { url: "/apple-touch-icon-am.png", sizes: "180x180", type: "image/png" },
          ],
        }
      : isPlatinum
      ? {
          icon: [
            { url: "/favicon-platinum-48.png", sizes: "48x48", type: "image/png" },
            { url: "/favicon-platinum-192.png", sizes: "192x192", type: "image/png" },
            { url: "/favicon-platinum.ico" },
            { url: "/favicon-platinum.svg", type: "image/svg+xml" },
          ],
          shortcut: "/favicon-platinum.ico",
          apple: [
            { url: "/apple-touch-icon-platinum.png", sizes: "180x180", type: "image/png" },
          ],
        }
      : isMcDetail
        ? {
            icon: [
              { url: "/favicon-mcdetail-48.png", sizes: "48x48", type: "image/png" },
              { url: "/favicon-mcdetail-192.png", sizes: "192x192", type: "image/png" },
              { url: "/favicon-mcdetail-512.png", sizes: "512x512", type: "image/png" },
              { url: "/favicon-mcdetail.ico" },
              { url: "/favicon-mcdetail.svg", type: "image/svg+xml" },
            ],
            shortcut: "/favicon-mcdetail.ico",
            apple: [
              { url: "/apple-touch-icon-mcdetail.png", sizes: "180x180", type: "image/png" },
            ],
          }
      : isShalom
        ? {
            icon: [
              { url: "/favicon-shalom-48.png", sizes: "48x48", type: "image/png" },
              { url: "/favicon-shalom-192.png", sizes: "192x192", type: "image/png" },
              { url: "/favicon-shalom-512.png", sizes: "512x512", type: "image/png" },
              { url: "/favicon-shalom.ico" },
            ],
            shortcut: "/favicon-shalom.ico",
            apple: [
              { url: "/apple-touch-icon-shalom.png", sizes: "180x180", type: "image/png" },
            ],
          }
      : isTheZone
        ? {
            icon: [
              { url: "/favicon-thezone-48.png", sizes: "48x48", type: "image/png" },
              { url: "/favicon-thezone-192.png", sizes: "192x192", type: "image/png" },
              { url: "/favicon-thezone-512.png", sizes: "512x512", type: "image/png" },
              { url: "/favicon-thezone.ico" },
              { url: "/favicon-thezone.svg", type: "image/svg+xml" },
            ],
            shortcut: "/favicon-thezone.ico",
            apple: [
              { url: "/apple-touch-icon-thezone.png", sizes: "180x180", type: "image/png" },
            ],
          }
      : isJds
        ? {
            icon: [
              { url: "/favicon-jds-48.png", sizes: "48x48", type: "image/png" },
              { url: "/favicon-jds-96.png", sizes: "96x96", type: "image/png" },
              { url: "/favicon-jds-192.png", sizes: "192x192", type: "image/png" },
              { url: "/favicon-jds-512.png", sizes: "512x512", type: "image/png" },
              { url: "/favicon-jds.ico" },
              { url: "/favicon-jds.svg", type: "image/svg+xml" },
            ],
            shortcut: "/favicon-jds.ico",
            apple: [
              { url: "/apple-touch-icon-jds.png", sizes: "180x180", type: "image/png" },
            ],
          }
      : biz.logo_url
        ? {
            icon: [{ url: biz.logo_url, type: "image/png" }],
            apple: [{ url: biz.logo_url, type: "image/png" }],
          }
        : undefined,
    openGraph: {
      title: titulo,
      description: descripcion,
      url: canonicalUrl,
      siteName: brandName,
      locale: isSpain ? "es_ES" : isMexico ? "es_MX" : isColombia ? "es_CO" : "es_AR",
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: titulo,
          type: "image/jpeg",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: descripcion,
      images: [ogImageUrl],
    },
  };
}

// pixel de apertura: POST simple cross-origin, sin leer respuesta
function pixelScript(slug: string): string {
  const url = `https://demos-site-liart.vercel.app/api/track?s=${encodeURIComponent(slug)}`;
  return `try{fetch(${JSON.stringify(url)},{method:"POST",keepalive:true,mode:"no-cors"}).catch(function(){})}catch(e){}`;
}

export default async function BusinessPage({ params }: Props) {
  const { slug } = await params;
  if (HIDDEN_SLUGS.has(slug)) notFound();
  const staticBiz = getBusiness(slug);
  if (!staticBiz && slug !== "demo" && slug !== "taller-demo") notFound();

  // Obtener los datos personalizados de Supabase en el servidor (elimina el parpadeo en F5)
  const cloudBiz = await getBusinessData(slug);
  const biz = cloudBiz || staticBiz;
  if (!biz) notFound();

  const isPlatinum = slug === "platinum-detallado-automotriz-a-domicilio" || biz.slug === "platinum-detallado-automotriz-a-domicilio";
  const isShalom = slug === "shalom-estetica-automotriz" || slug === "shalom" || slug === "shalom-detailing" || biz.slug === "shalom-estetica-automotriz";
  const isTheZone = slug === "the-zone-car-autospa-detailing" || slug === "thezone" || slug === "the-zone" || biz.slug === "the-zone-car-autospa-detailing";
  const isMcDetail = slug === "mc-detail-detailing" || slug === "mc-detail" || biz.slug === "mc-detail-detailing";
  const isJds = slug === "jds-detailing" || slug === "jds-detailing-car-estudio" || biz.slug === "jds-detailing";
  const isDiLorenzo = slug === "di-lorenzo-detailing" || slug === "di-lorenzo" || biz.slug === "di-lorenzo-detailing";
  const isCaribeGang = slug === "polarizados-wrap-caribe-gang" || biz.slug === "polarizados-wrap-caribe-gang";

  // Schema.org JSON-LD para posicionamiento SEO local y Google Rich Results
  const canonicalBizUrl = isPlatinum
    ? "https://platinumdetallado.com"
    : isMcDetail
      ? "https://mcdetail.com.ar"
      : isShalom
        ? "https://shalomdetailing.com"
        : isTheZone
          ? "https://thezonecardetailing.com"
          : isJds
            ? "https://jdsdetailing.com.ar"
            : `https://detailing-demos-three.vercel.app/d/${biz.slug}`;
  const defaultImage = isPlatinum
    ? "https://platinumdetallado.com/og-platinum.jpg"
    : isMcDetail
      ? "https://mcdetail.com.ar/og-mcdetail.jpg"
      : isShalom
        ? "https://shalomdetailing.com/logo/shalom-og.jpg"
        : isTheZone
          ? "https://thezonecardetailing.com/og-thezone.jpg"
          : isJds
            ? "https://jdsdetailing.com.ar/og-jds.jpg"
            : "https://detailing-demos-three.vercel.app/og-detailing.jpg";
  const primaryImage = (biz.fotos && biz.fotos.length > 0)
    ? (biz.fotos[0].startsWith("http") ? biz.fotos[0] : `${canonicalBizUrl}${biz.fotos[0].startsWith("/") ? "" : "/"}${biz.fotos[0]}`)
    : defaultImage;

  const cleanBizNombre = biz.nombre.replace(/[^\p{L}\p{N}\s.,&|/'-]/gu, "").replace(/\s+/g, " ").trim();
  const brandName = isJds
    ? "JDS Detailing Car Studio"
    : isMcDetail
    ? "Mc Detail Detailing"
    : isPlatinum
    ? "Platinum Detallado Automotriz"
    : isShalom
    ? "Shalom Estética Automotriz"
    : isTheZone
    ? "The Zone Car Detailing"
    : isDiLorenzo
    ? "Di Lorenzo Detailing"
    : cleanBizNombre;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": isTheZone || isJds ? "AutoRepair" : "AutoDetailing",
    "@id": `${canonicalBizUrl}/#localbusiness`,
    "name": brandName,
    "image": primaryImage,
    ...(isTheZone
      ? {
          "logo": "https://thezonecardetailing.com/favicon-thezone-512.png",
          "sameAs": [
            "https://www.instagram.com/The_zone_car",
            "https://www.facebook.com/Thezonecar",
          ],
        }
      : isJds
      ? {
          "logo": "https://jdsdetailing.com.ar/favicon-jds-512.png",
          "sameAs": [
            "https://www.instagram.com/jdscardetail_/",
          ],
          "hasMap": "https://www.google.com/maps/place/Jds+detailing+Car+estudio/@-34.5652775,-58.5639934,17z",
        }
      : {}),
    "url": canonicalBizUrl,
    "telephone": isShalom ? "+52 55 8031 4077" : isTheZone ? "+52 444 234 6440" : isJds ? "+54 9 11 5451-4393" : isDiLorenzo ? "+54 9 11 3376-7004" : (biz.telefono || (isPlatinum ? "+52-442-715-1535" : "+54 9 299 413-4806")),
    "priceRange": "$$",
    "description": isShalom
      ? "Estudio profesional de estética automotriz y detailing en Toluca, Estado de México: películas antiasalto 3M y Llumar con garantía por escrito, protección PPF, recubrimientos cerámicos y lavado de vestiduras a vapor."
      : isTheZone
        ? "Estudio profesional de autospa, detallado automotriz y taller mecánico en San Luis Potosí: recubrimiento cerámico, películas de seguridad y control solar XPEL, pulido de pintura, interiores a vapor y mantenimiento mecánico."
        : isPlatinum
          ? "Servicio profesional de detallado automotriz a domicilio en Querétaro: tratamientos cerámicos Gyeon®, pulido de pintura, interiores a vapor y paquetes express."
          : isMcDetail
            ? "Estudio profesional de detailing en Neuquén: polarizados nano cerámicos, protección PPF, tratamientos cerámicos 9H y estética vehicular completa."
            : isJds
              ? "Taller de estética del automotor en Villa Ballester: tratamientos cerámicos, acrílicos y abrillantado, limpieza de motor a vapor, PPF brillante, lavado premium, sacabollos, limpieza interior y ópticas."
              : isDiLorenzo
                ? "Estudio profesional de detailing y estética vehicular en Haedo: tratamientos cerámicos 9H, corrección de laca, limpieza de interiores y PPF."
                : `Detailing profesional y estética automotriz en ${biz.ciudad}.`,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": isShalom ? "Toluca Centro" : isTheZone ? "Fluorita 130, Albino García" : isJds ? "Lynch Pueyrredón 4386" : isDiLorenzo ? "Orense 711" : (biz.direccion || (isMcDetail ? "Gdor. Anaya 614, Barrio La Sirena" : "Servicio a Domicilio")),
      "addressLocality": isShalom ? "Toluca" : isTheZone ? "San Luis Potosí" : isJds ? "Villa Ballester" : isDiLorenzo ? "Haedo" : (biz.ciudad || (isMcDetail ? "Neuquén" : "Querétaro")),
      "addressRegion": isShalom ? "Estado de México" : isTheZone ? "San Luis Potosí" : isJds ? "Buenos Aires" : isDiLorenzo ? "Buenos Aires" : (isPlatinum ? "Querétaro" : (isMcDetail ? "Neuquén" : (biz.ciudad || ""))),
      "postalCode": isShalom ? "50000" : isTheZone ? "78153" : isJds ? "B1653" : isDiLorenzo ? "B1706" : undefined,
      "addressCountry": isShalom || isTheZone ? "MX" : (biz.pais || (isMcDetail ? "AR" : (isPlatinum ? "MX" : "AR"))),
    },
    ...(isShalom
      ? {
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": 19.2826,
            "longitude": -99.6557,
          },
          "areaServed": [
            { "@type": "City", "name": "Toluca" },
            { "@type": "City", "name": "Metepec" },
            { "@type": "City", "name": "Lerma" },
            { "@type": "City", "name": "San Mateo Atenco" },
            { "@type": "City", "name": "Zinacantepec" },
            { "@type": "AdministrativeArea", "name": "Estado de México" },
          ],
        }
      : isTheZone
      ? {
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": 22.1449,
            "longitude": -100.9964,
          },
          "areaServed": [
            { "@type": "City", "name": "San Luis Potosí" },
            { "@type": "City", "name": "Soledad de Graciano Sánchez" },
            { "@type": "AdministrativeArea", "name": "Lomas de Chapultepec" },
            { "@type": "AdministrativeArea", "name": "Villa Magna" },
            { "@type": "AdministrativeArea", "name": "San Luis Potosí, S.L.P." },
          ],
        }
      : isPlatinum
      ? {
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": 20.5888,
            "longitude": -100.3899,
          },
          "areaServed": [
            { "@type": "City", "name": "Querétaro" },
            { "@type": "AdministrativeArea", "name": "Zibatá" },
            { "@type": "AdministrativeArea", "name": "Zákia" },
            { "@type": "AdministrativeArea", "name": "Juriquilla" },
            { "@type": "AdministrativeArea", "name": "El Campanario" },
            { "@type": "AdministrativeArea", "name": "Milenio III" },
            { "@type": "AdministrativeArea", "name": "El Refugio" },
            { "@type": "AdministrativeArea", "name": "Centro Sur" },
          ],
        }
      : isMcDetail
        ? {
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": -38.9616505,
              "longitude": -68.0842183,
            },
            "areaServed": [
              { "@type": "City", "name": "Neuquén" },
              { "@type": "AdministrativeArea", "name": "Neuquén Capital" },
              { "@type": "AdministrativeArea", "name": "Cipolletti" },
              { "@type": "AdministrativeArea", "name": "Plottier" },
              { "@type": "AdministrativeArea", "name": "Alto Valle" },
            ],
          }
        : isJds
          ? {
              "geo": {
                "@type": "GeoCoordinates",
                "latitude": -34.5652775,
                "longitude": -58.5639934,
              },
              "areaServed": [
                { "@type": "City", "name": "Villa Ballester" },
                { "@type": "AdministrativeArea", "name": "San Martín" },
                { "@type": "AdministrativeArea", "name": "Vicente López" },
                { "@type": "AdministrativeArea", "name": "San Isidro" },
                { "@type": "AdministrativeArea", "name": "Zona Norte Gran Buenos Aires" },
              ],
            }
          : isDiLorenzo
            ? {
                "geo": {
                  "@type": "GeoCoordinates",
                  "latitude": -34.6272522,
                  "longitude": -58.5827838,
                },
                "areaServed": [
                  { "@type": "City", "name": "Haedo" },
                  { "@type": "AdministrativeArea", "name": "Morón" },
                  { "@type": "AdministrativeArea", "name": "Ramos Mejía" },
                  { "@type": "AdministrativeArea", "name": "El Palomar" },
                  { "@type": "AdministrativeArea", "name": "Castelar" },
                  { "@type": "AdministrativeArea", "name": "Zona Oeste Gran Buenos Aires" },
                ],
              }
            : {}),
    "openingHoursSpecification": isJds
      ? [
          {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            "opens": "10:00",
            "closes": "18:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Saturday"],
            "opens": "10:00",
            "closes": "16:00",
          },
        ]
      : [
          {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
            "opens": isMcDetail ? "08:30" : "08:00",
            "closes": isMcDetail ? "19:30" : "19:00",
          },
        ],
  };

  return (
    <>
      <DemoClientLanding initialBiz={biz} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script dangerouslySetInnerHTML={{ __html: pixelScript(biz.slug) }} />
    </>
  );
}
