import type { Metadata, Viewport } from "next";
import { Archivo, Syne } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-soehne",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-soehne-breit",
  display: "swap",
});

const SITE_URL = "https://detailing-demos-three.vercel.app";
const TITULO = "Estudio de Detailing Profesional — Tratamientos Cerámicos, PPF y Corrección de Pintura";
const DESCRIPCION = "Detailing profesional de alta gama: tratamientos cerámicos premium, protección PPF, pulido y estética vehicular.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  verification: {
    google: [
      "leuXV1SO0PdllU83kfZAlQC9p3-lUAprpCfAFzv5e38",
      "24dXWtVXH4etyJltvg4zoTPiTYI9m8fM5YYSuhPkonQ",
    ],
  },
  title: {
    default: TITULO,
    template: "%s | Detailing Profesional",
  },
  description: DESCRIPCION,
  authors: [{ name: "Detailing Studio", url: SITE_URL }],
  creator: "Detailing Studio",
  publisher: "Detailing Studio",
  applicationName: "Detailing Studio",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [{ url: "/favicon.ico" }],
  },
  openGraph: {
    title: TITULO,
    description: DESCRIPCION,
    url: SITE_URL,
    siteName: "Detailing Profesional",
    locale: "es_MX",
    type: "website",
    images: [
      {
        url: "https://detailing-demos-three.vercel.app/og-detailing.jpg",
        width: 1200,
        height: 630,
        alt: "Detailing Profesional — Tratamientos Cerámicos y Estética Vehicular",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITULO,
    description: DESCRIPCION,
    images: ["https://detailing-demos-three.vercel.app/og-detailing.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="scroll-smooth">
      <body className={`${archivo.className} ${archivo.variable} ${syne.variable} bg-[#010101] text-slate-300 antialiased`}>
        {children}
        <Script
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtag/js?id=G-PFBWWREXBZ"
        />
        <Script
          id="google-analytics-platinum"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined' && (window.location.hostname.includes('platinumdetallado.com') || window.location.pathname.includes('platinum-detallado'))) {
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', 'G-PFBWWREXBZ', {
                  page_path: window.location.pathname,
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}

