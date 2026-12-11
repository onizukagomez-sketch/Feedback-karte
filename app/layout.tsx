import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { PRODUCT_NAME } from "@/lib/brand";

// Schriften werden beim Build heruntergeladen und von unserem Server ausgeliefert.
// So gibt es keine Verbindung zu Google beim Besuch der Seite (DSGVO).
const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-serif", display: "swap" });
const sans = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  description: "Anonymes Kundenfeedback per NFC-Karte. Für Führungskräfte, die ihr Team gezielt weiterentwickeln.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#16181d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
