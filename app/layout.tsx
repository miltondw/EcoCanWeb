import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EcoCan | Panel de control",
  description: "Panel local de pruebas para el alimentador EcoCan",
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="es"><body>{children}</body></html>;
}
