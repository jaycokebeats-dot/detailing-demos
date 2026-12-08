import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Presupuesto Mecánica — The Zone",
  description: "Cotizador de mecánica para clientes",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
