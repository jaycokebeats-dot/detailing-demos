import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Autopilot Detail Studio — Reservas Online 24/7 + Taller & Caja",
  description:
    "Sistema estilo DetailerMade en español: link de autogestión de citas con cobro de anticipo/seña, pizarra semanal, alertas push y control de caja.",
  manifest: "/manifest-autopilot.json",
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
