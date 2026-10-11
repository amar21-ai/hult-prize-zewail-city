import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { env } from "@/lib/env";
import { defaultLocale, getDictionary, localeDirection } from "@/lib/i18n";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const t = getDictionary();

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: t.site.name, template: `%s · ${t.site.shortName}` },
  description: t.site.description,
  openGraph: { siteName: t.site.name, type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#D81B7A",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={defaultLocale} dir={localeDirection[defaultLocale]}>
      <body className={`${bricolage.variable} ${figtree.variable} antialiased`}>{children}</body>
    </html>
  );
}
