import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans"
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-mono"
});

export const metadata: Metadata = {
  title: "RoadPulse AI — Erode & Coimbatore Smart Traffic Enforcement",
  description:
    "Automated Number Plate Recognition (Python FastAPI + OpenCV) and QR E-Challan Enforcement System (Java Spring Boot) for Erode & NH-544."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-[#f6f5f1] font-sans text-[#111318] antialiased">
        {children}
      </body>
    </html>
  );
}
