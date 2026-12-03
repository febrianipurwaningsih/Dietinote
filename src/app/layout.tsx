import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dietinote — Nutrition Care Process (NCP) Digital",
  description: "Website Nutrition Care Process (NCP) / Proses Asuhan Gizi Terstandar (PAGT): pengkajian gizi terintegrasi, diagnosis PES, intervensi, monev, preskripsi diet, dan ekspor PDF.",
  keywords: ["Dietinote", "NCP", "PAGT", "asuhan gizi", "dietisien", "TKPI 2019", "AKG 2019"],
  authors: [{ name: "Febriani Purwaningsih, S.Gz" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
