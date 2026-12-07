import type { Metadata } from "next";
import { headers, cookies } from "next/headers";

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const cookieStore = await cookies();
  const host = (headersList.get("host") || "").toLowerCase();
  const activeSlug = (cookieStore.get("black_line_active_slug")?.value || "").toLowerCase();

  const isAm =
    host.includes("amesteticavehicular") ||
    activeSlug.includes("am-centro");
  const isTheZone =
    host.includes("thezonecardetailing.com") ||
    activeSlug.includes("thezone") ||
    activeSlug.includes("the-zone");

  if (isTheZone) {
    return {
      title: "Cotizador & Presupuestador — The Zone Car Detailing",
      description: "Cotizador rápido de servicios y presupuestos oficiales para The Zone Car Detailing",
      manifest: "/manifest-thezone.json",
      robots: { index: false, follow: false },
      icons: {
        icon: [
          { url: "/favicon-thezone-32.png", sizes: "32x32", type: "image/png" },
          { url: "/favicon-thezone-192.png", sizes: "192x192", type: "image/png" },
        ],
        apple: [
          { url: "/apple-touch-icon-thezone.png", sizes: "180x180", type: "image/png" },
        ],
      },
      appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "Cotizador The Zone",
      },
    };
  }

  return {
    title: isAm ? "Presupuestador — AM Estética Vehicular" : "Presupuestador — Detailing Studio",
    description: "Presupuestador rápido de servicios y presupuestos oficiales",
    manifest: "/manifest-cotizador.json",
    icons: {
      icon: [
        { url: isAm ? "/favicon-am-32.png" : "/favicon.ico" },
        { url: "/icon-cotizador.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [
        { url: "/apple-touch-icon-cotizador.png", sizes: "180x180", type: "image/png" },
      ],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: isAm ? "Presupuestador AM" : "Presupuestador",
    },
  };
}

export default function PresupuestoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
