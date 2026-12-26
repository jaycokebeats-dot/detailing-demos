import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: {
    absolute: "Apex Detail - Autopilot 24/7",
  },
  description:
    "Sistema estilo DetailerMade en español: link de autogestión de citas con cobro de anticipo/seña, pizarra semanal, alertas push y control de caja.",
  manifest: "/manifest-autopilot.json",
  icons: {
    icon: [
      { url: "/favicon-apex-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-apex-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon-apex.png", sizes: "180x180", type: "image/png" }],
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AutopilotDemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
