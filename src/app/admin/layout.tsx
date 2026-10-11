import type { Metadata, Viewport } from "next";
import { env } from "@/lib/env";
import { latinFontVars } from "@/lib/fonts";
import "../globals.css";

// Root layout for /admin. The admin is English-only.
export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#D81B7A" };

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr">
      <body className={`${latinFontVars} antialiased`}>{children}</body>
    </html>
  );
}
