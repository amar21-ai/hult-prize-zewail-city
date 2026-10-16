import type { Metadata, Viewport } from "next";
import { env } from "@/lib/env";
import { latinFontVars } from "@/lib/fonts";
import "../globals.css";

// Root layout for /admin. The admin is English-only.
export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#207BB4" };

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr">
      {/* Extensions like Grammarly add attributes to <body>; ignore those (this element only). */}
      <body suppressHydrationWarning className={`${latinFontVars} antialiased`}>
        {children}
      </body>
    </html>
  );
}
