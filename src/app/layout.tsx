
import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  DM_Sans,
  Tajawal,
  Noto_Naskh_Arabic,
} from "next/font/google";
import "./globals.css";

const headingFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-heading",
  display: "swap",
});

const bodyFont = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const arabicFont = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-arabic",
  display: "swap",
});

const arabicHeading = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic-heading",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rexos | Digital Passport",
  description:
    "Collect stamps, unlock rewards, and enjoy every visit at Rexos Restaurant & Cafe.",
  applicationName: "Rexos Digital Passport",
  icons: {
    icon: "/branding/logo2.png",
    apple: "/branding/logo2.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`
          ${headingFont.variable}
          ${bodyFont.variable}
          ${arabicFont.variable}
          ${arabicHeading.variable}
        `}
      >
        {children}
      </body>
    </html>
  );
}
