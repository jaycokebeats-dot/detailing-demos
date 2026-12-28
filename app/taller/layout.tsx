import type { Metadata } from "next";
import { headers, cookies } from "next/headers";

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const cookieStore = await cookies();
  const host = (headersList.get("host") || "").toLowerCase();
  const activeSlug = (cookieStore.get("black_line_active_slug")?.value || "").toLowerCase();

  const isPlatinum =
    host.includes("platinumdetallado.com") ||
    activeSlug.includes("platinum");
  const isTheZone =
    host.includes("thezonecardetailing.com") ||
    activeSlug.includes("thezone") ||
    activeSlug.includes("the-zone");
  const isAm =
    host.includes("amesteticavehicular") ||
    activeSlug.includes("am-centro");
  const isMcDetail =
    host.includes("mcdetail.com.ar") ||
    activeSlug.includes("mc-detail");

  if (isPlatinum) {
    return {
      title: "Control de Caja & Servicios — Platinum Detallado",
      description: "Panel operativo de citas, registro de vehículos y control de ingresos/gastos para Platinum Detallado",
      manifest: "/manifest-taller-platinum.json",
      icons: {
        icon: [
          { url: "/favicon-platinum-32.png", sizes: "32x32", type: "image/png" },
          { url: "/favicon-platinum-192.png", sizes: "192x192", type: "image/png" },
        ],
        apple: [
          { url: "/apple-touch-icon-platinum.png", sizes: "180x180", type: "image/png" },
        ],
      },
      appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "Caja Platinum",
      },
    };
  }

  if (isTheZone) {
    return {
      title: "Panel de Taller & Caja — The Zone Car Detailing",
      description: "Panel operativo de citas, registro de vehículos y control de ingresos/gastos para The Zone Car Detailing",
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
        title: "Taller The Zone",
      },
    };
  }

  if (isAm) {
    return {
      title: "Panel de Taller & Caja — AM Estética Vehicular",
      description: "Panel de control operativo, gestión de vehículos en taller y arqueo de caja",
      manifest: "/manifest-taller.json",
      icons: {
        icon: [
          { url: "/favicon-am-32.png", sizes: "32x32", type: "image/png" },
          { url: "/icon-taller.png", sizes: "512x512", type: "image/png" },
        ],
        apple: [
          { url: "/apple-touch-icon-taller.png", sizes: "180x180", type: "image/png" },
        ],
      },
      appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "Taller AM",
      },
    };
  }

  if (isMcDetail) {
    return {
      title: "Panel de Taller & Caja — Mc Detail",
      description: "Panel de control operativo, gestión de vehículos en taller y arqueo de caja para Mc Detail",
      manifest: "/manifest-taller-mcdetail.json",
      robots: { index: false, follow: false },
      icons: {
        icon: [
          { url: "/favicon-mcdetail-32.png", sizes: "32x32", type: "image/png" },
          { url: "/favicon-mcdetail-192.png", sizes: "192x192", type: "image/png" },
          { url: "/favicon-mcdetail-512.png", sizes: "512x512", type: "image/png" },
        ],
        apple: [
          { url: "/apple-touch-icon-mcdetail.png", sizes: "180x180", type: "image/png" },
        ],
      },
      appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "Mc Detail",
      },
    };
  }

  return {
    title: "Panel de Taller & Control de Caja — Detailing Studio",
    description: "Panel de control operativo, gestión de vehículos en taller y arqueo de caja",
    manifest: "/manifest-taller.json",
    icons: {
      icon: [
        { url: "/favicon.ico" },
        { url: "/icon-taller.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [
        { url: "/apple-touch-icon-taller.png", sizes: "180x180", type: "image/png" },
      ],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "Panel Taller",
    },
  };
}

export default function TallerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
