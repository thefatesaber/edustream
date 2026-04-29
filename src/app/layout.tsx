import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-headline",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "EtudIrA",
  description: "AI-powered study platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${inter.variable}`}>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#003f98" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="EtudIrA" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
      </head>
      <body className="bg-surface text-on-surface min-h-screen">
        {/* SVG color blindness filters — applied via CSS filter: url(#id) on body */}
        <svg className="absolute w-0 h-0" aria-hidden="true">
          <defs>
            {/* Deuteranopia (red-green, most common) */}
            <filter id="cb-deuteranopia">
              <feColorMatrix type="matrix" values="
                0.625 0.375 0     0 0
                0.700 0.300 0     0 0
                0     0.300 0.700 0 0
                0     0     0     1 0
              "/>
            </filter>
            {/* Protanopia (red-blind) */}
            <filter id="cb-protanopia">
              <feColorMatrix type="matrix" values="
                0.567 0.433 0     0 0
                0.558 0.442 0     0 0
                0     0.242 0.758 0 0
                0     0     0     1 0
              "/>
            </filter>
            {/* Tritanopia (blue-yellow) */}
            <filter id="cb-tritanopia">
              <feColorMatrix type="matrix" values="
                0.950 0.050 0     0 0
                0     0.433 0.567 0 0
                0     0.475 0.525 0 0
                0     0     0     1 0
              "/>
            </filter>
          </defs>
        </svg>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
