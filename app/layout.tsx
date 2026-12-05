import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EcoCan | Gestión inteligente de reciclaje",
  description: "Consulta la actividad y administra tu sistema EcoCan desde un panel local.",
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="es"><body>{children}</body></html>;
}
