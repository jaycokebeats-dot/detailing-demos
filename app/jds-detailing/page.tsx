import type { Metadata } from "next";
import LandingJds from "@/components/argentina/LandingJds";
import { JDS_DETAILING_BUSINESS } from "@/data/jds-data";

export const metadata: Metadata = {
  metadataBase: new URL("https://jdsdetailing.com.ar"),
  title: {
    absolute: "JDS Detailing Car Studio | Detailing Profesional & Estética en Villa Ballester",
  },
  description:
    "Taller de estética del automotor en Villa Ballester: tratamientos cerámicos, acrílicos y abrillantado, limpieza de motor a vapor, PPF brillante, lavado premium, sacabollos, limpieza interior y ópticas. Tu auto, en las mejores manos.",
  applicationName: "JDS Detailing Car Studio",
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_JDS || "pbVUYmfbysYcbNExax1UEo0h5RI4FBXQuTxfCY_RO9k",
  },
  alternates: {
    canonical: "https://jdsdetailing.com.ar/",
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
    url: "https://jdsdetailing.com.ar",
    siteName: "JDS Detailing Car Studio",
    locale: "es_AR",
    type: "website",
    images: [
      {
        url: "https://jdsdetailing.com.ar/og-jds.jpg",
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
    images: ["https://jdsdetailing.com.ar/og-jds.jpg"],
  },
};

export default function JdsDetailingPage() {
  return <LandingJds biz={JDS_DETAILING_BUSINESS} />;
}
