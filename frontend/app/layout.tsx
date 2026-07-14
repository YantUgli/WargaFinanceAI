import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WargaFinance AI - Buku Kas & Kelas Bisnis Pintar UMKM Nusantara",
  description: "Kelola pencatatan keuangan harian & pelajari edukasi bisnis UMKM terlengkap",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </head>
      <body className="antialiased bg-slate-950 text-slate-100 min-h-screen selection:bg-teal-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
