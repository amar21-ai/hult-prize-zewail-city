import { Alexandria, Bricolage_Grotesque, Figtree, IBM_Plex_Sans_Arabic } from "next/font/google";

// Latin brand fonts.
export const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], display: "swap" });
export const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });

// Arabic pairing: Alexandria is bold and geometric like Bricolage for headings,
// IBM Plex Sans Arabic is a calm, very legible body face. Loaded on /ar only.
export const alexandria = Alexandria({ variable: "--font-alexandria", subsets: ["arabic"], display: "swap", preload: false });
export const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: false,
});

export const latinFontVars = `${bricolage.variable} ${figtree.variable}`;
export const arabicFontVars = `${alexandria.variable} ${plexArabic.variable}`;
