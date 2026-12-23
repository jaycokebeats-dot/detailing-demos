import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Reserva Online 24/7 — Agenda de Detailing",
  description:
    "Cotizá según el tamaño de tu vehículo, elegí horario disponible en tiempo real y asegurá tu cita online.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ReservarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
