import type { Metadata, Viewport } from "next";
import Script from "next/script";

export const metadata: Metadata = {
  title: {
    absolute: "The Zone Suite — Panel Todo en Uno",
  },
  description: "Herramienta interna privada para The Zone Car Detailing",
  applicationName: "The Zone App",
  manifest: "/manifest-app-thezone.json",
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
  icons: {
    icon: [
      { url: "/favicon-thezone-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-mecanica-thezone-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-mecanica-thezone-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon-mecanica-thezone.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "The Zone App",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070d",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function TheZoneAllInOneLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Script id="sw-app-thezone" strategy="afterInteractive">{`
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('/sw-app-thezone.js', { scope: '/app-2112' }).catch(function() {});
        }
      `}</Script>
    </>
  );
}
