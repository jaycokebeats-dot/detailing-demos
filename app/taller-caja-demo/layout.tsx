import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#090d16",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Apex Detail Studio — Control de Taller & Caja",
  description:
    "App de gestión para talleres y estudios de detailing: Agenda de turnos, recordatorios al celular, control de caja y gastos.",
  manifest: "/manifest-taller-caja.json",
  robots: {
    index: false,
    follow: false,
  },
};

export default function TallerCajaDemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
