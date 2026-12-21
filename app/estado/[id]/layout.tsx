import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Estado de tu Vehículo — The Zone Car Detailing",
  description:
    "Seguimiento digital en vivo, reporte fotográfico y videos del servicio realizado a tu vehículo en The Zone Car Detailing.",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon-thezone.ico" },
      { url: "/favicon-thezone-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon-thezone.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#050811",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function EstadoClienteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
