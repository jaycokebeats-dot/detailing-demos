import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Estado de tu Vehículo — The Zone Car Detailing",
  description:
    "Consultá el avance, fotos y videos de tu vehículo en tiempo real en The Zone Car Detailing.",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: "The Zone Car Detailing",
    title: "Estado de tu Vehículo — The Zone Car Detailing",
    description:
      "Consultá el avance, fotos y videos de tu vehículo en tiempo real.",
    images: [
      {
        url: "https://thezonecardetailing.com/og-thezone.jpg",
        width: 1200,
        height: 630,
        alt: "The Zone Car Detailing — Estado de tu Vehículo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Estado de tu Vehículo — The Zone Car Detailing",
    description:
      "Consultá el avance, fotos y videos de tu vehículo en tiempo real.",
    images: ["https://thezonecardetailing.com/og-thezone.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon-thezone.ico" },
      { url: "/favicon-thezone-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon-thezone.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#050811",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function EstadoClienteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
