import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SAFARNAMA – Manali Winter Trip | 22nd – 25th January",
  description:
    "Escape to the Mountains with Safarnama. 3 Nights / 2 Days Sightseeing Manali Winter Trip from LPU, Jalandhar. Early Bird offer ₹3,999 per person.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#081529",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased selection:bg-sky-200 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
