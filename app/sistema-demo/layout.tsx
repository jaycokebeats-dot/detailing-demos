import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const headersList = await headers();
  const cuentaCookie = (cookieStore.get("sistema_suite_cuenta")?.value || "").toLowerCase();
  const referer = (headersList.get("referer") || "").toLowerCase();

  const isFechi = cuentaCookie.includes("fechi") || referer.includes("fechi");

  if (isFechi) {
    return {
      title: {
        absolute: "Fechi Detailing & Paint — Sistema Integral",
      },
      description:
        "Agenda de turnos, recordatorios al celular, control de caja y presupuestos PDF de Fechi Detailing & Paint.",
      manifest: "/manifest-sistema-fechi.json",
      icons: {
        icon: [
          { url: "/favicon-fechi-32.png", sizes: "32x32", type: "image/png" },
          { url: "/icon-fechi-192.png", sizes: "192x192", type: "image/png" },
          { url: "/icon-fechi-512.png", sizes: "512x512", type: "image/png" },
        ],
        apple: [{ url: "/apple-touch-icon-fechi.png", sizes: "180x180", type: "image/png" }],
      },
      appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "Fechi Detail",
      },
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    title: {
      absolute: "Apex Detail - Demo Taller y Caja",
    },
    description:
      "App todo-en-uno para talleres y estudios de detailing: Agenda de turnos con alertas al celular, control de Caja y Presupuestador PDF.",
    manifest: "/manifest-sistema.json",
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
}

export default function SistemaDemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
