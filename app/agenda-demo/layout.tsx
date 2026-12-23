import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Apex Detail Studio — Agenda de Turnos & Recordatorios",
  description:
    "Pizarra semanal de turnos y citas para talleres con notificaciones al celular y recordatorios de WhatsApp en 1 clic.",
  manifest: "/manifest-agenda.json",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AgendaDemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
