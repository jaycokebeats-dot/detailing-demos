import type { Metadata } from "next";
import { headers } from "next/headers";
import LandingJds from "@/components/argentina/LandingJds";
import { JDS_DETAILING_BUSINESS } from "@/data/jds-data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const hostHeader = (headersList.get("host") || "").split(":")[0].toLowerCase();
  const cleanJdsDomain = hostHeader.replace(/^www\./, "");
  const isJdsCustomDomain =
    Boolean(cleanJdsDomain) &&
    !cleanJdsDomain.includes("vercel.app") &&
    !cleanJdsDomain.includes("localhost") &&
    !cleanJdsDomain.startsWith("127.");
  const jdsBaseOrigin = isJdsCustomDomain
    ? `https://${cleanJdsDomain}`
    : "https://detailing-demos-three.vercel.app";
  const canonicalUrl = isJdsCustomDomain
    ? jdsBaseOrigin
    : "https://detailing-demos-three.vercel.app/d/jds-detailing";

  return {
    metadataBase: new URL(jdsBaseOrigin),
    title: {
      absolute: "JDS Detailing Car Studio | Detailing Profesional & Estética en Villa Ballester",
    },
    description:
      "Taller de estética del automotor en Villa Ballester: tratamientos cerámicos, acrílicos y abrillantado, limpieza de motor a vapor, PPF brillante, lavado premium, sacabollos, limpieza interior y ópticas. Tu auto, en las mejores manos.",
    applicationName: "JDS Detailing Car Studio",
    verification: process.env.NEXT_PUBLIC_GSC_JDS
      ? { google: process.env.NEXT_PUBLIC_GSC_JDS }
      : undefined,
    alternates: {
      canonical: canonicalUrl,
    },
    manifest: "/manifest-jds.json",
    icons: {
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
    },
    openGraph: {
      title: "JDS Detailing Car Studio | Detailing Profesional & Estética en Villa Ballester",
      description:
        "Taller de estética del automotor en Villa Ballester: tratamientos cerámicos y acrílicos, limpieza de motor a vapor, PPF brillante y lavado premium. Pedí tu turno por WhatsApp al 11 5451-4393.",
      url: canonicalUrl,
      siteName: "JDS Detailing Car Studio",
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: `${jdsBaseOrigin}/og-jds.jpg`,
          width: 1200,
          height: 630,
          alt: "JDS Detailing Car Studio — Villa Ballester",
          type: "image/jpeg",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "JDS Detailing Car Studio | Detailing Profesional & Estética en Villa Ballester",
      description:
        "Taller de estética del automotor en Villa Ballester: tratamientos cerámicos y acrílicos, motor a vapor, PPF brillante y lavado premium.",
      images: [`${jdsBaseOrigin}/og-jds.jpg`],
    },
  };
}

export default function JdsDetailingPage() {
  return <LandingJds biz={JDS_DETAILING_BUSINESS} />;
}
