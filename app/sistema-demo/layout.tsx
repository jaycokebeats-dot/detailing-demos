import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#090d16",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Apex Detail Studio — Sistema de Presupuestos, Taller & Recepción",
  description:
    "App todo-en-uno para talleres y estudios de detailing: Presupuestos PDF con tu logo, Agenda con alertas al celular, Caja y Ficha de Recepción.",
  manifest: "/manifest-sistema.json",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SistemaDemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
