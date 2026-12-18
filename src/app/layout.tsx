import type { Metadata } from "next";
import { Amiri, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kuran Gök Kubbesi | Quran Firmament 3D",
  description:
    "Interactive 3D star-map of the Holy Quran: 114 surahs, 6,236 ayahs, Arabic morphological roots, prophets, nations, places, stories, and thematic concepts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${jakarta.variable} ${mono.variable} ${amiri.variable}`}
    >
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
