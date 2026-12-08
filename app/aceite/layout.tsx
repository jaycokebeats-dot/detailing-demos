import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Control de Cambio de Aceite & Sticker QR — The Zone Car Detailing",
  description:
    "Generador digital de certificado PDF para WhatsApp y etiqueta adhesiva con código QR para control de cambio de aceite y mantenimiento.",
  manifest: "/manifest-thezone.json",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon-thezone.ico" },
      { url: "/favicon-thezone-192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon-thezone-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon-thezone.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Aceite The Zone",
  },
};

export default function AceiteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
