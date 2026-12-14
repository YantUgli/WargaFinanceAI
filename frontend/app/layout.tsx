import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

// Archivo variable font with its width axis: normal width for UI,
// wdth 125 (see the `amount` utility) for money figures.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: "WargaFinance AI - Buku Kas & Kelas Bisnis Pintar UMKM Nusantara",
  description: "Kelola pencatatan keuangan harian & pelajari edukasi bisnis UMKM terlengkap",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#1f5fa8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={archivo.variable}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
