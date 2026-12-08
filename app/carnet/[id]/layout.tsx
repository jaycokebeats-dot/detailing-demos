import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Carnet Digital de Mantenimiento & Aceite — The Zone Car Detailing",
  description:
    "Consulta los detalles de tu último cambio de aceite, kilometraje de renovación y agenda tu próximo servicio por WhatsApp.",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon-thezone.ico" },
      { url: "/favicon-thezone-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon-thezone.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function CarnetQrLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
