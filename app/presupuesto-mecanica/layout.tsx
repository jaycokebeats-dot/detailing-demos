import type { Metadata, Viewport } from "next";
import Script from "next/script";

export const metadata: Metadata = {
  title: {
    absolute: "Presupuesto Mecánica — The Zone Car Detailing",
  },
  description: "Presupuestador y órdenes de mecánica para The Zone Car Detailing",
  applicationName: "Presupuesto Mecánica",
  manifest: "/manifest-mecanica-thezone.json",
  robots: { index: false, follow: false },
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
    title: "Presupuesto Mecánica",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070d",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Script id="sw-mecanica-thezone" strategy="afterInteractive">{`
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('/sw-mecanica-thezone.js', { scope: '/presupuesto-mecanica' }).catch(function() {});
        }
      `}</Script>
    </>
  );
}
