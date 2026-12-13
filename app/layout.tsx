import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource/pt-mono/400.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/500.css";
import "@fontsource/noto-sans-tamil/600.css";
import "@fontsource/noto-sans-tamil/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/500.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";
import { LocaleProvider } from "@/hooks/useTranslation";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { DEFAULT_LOCALE } from "@/types/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MANVASAM · மண் வாசம் | Rural Heritage & Livelihoods",
    template: "%s | MANVASAM · மண் வாசம்",
  },
  description:
    "Let rural heritage grow, travel and live. Government-enabled, community-centred rural tourism ecosystem for Tamil Nadu.",
};

async function LocaleHydrator({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();
  return <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-forest/15 selection:text-forest">
        <Suspense
          fallback={
            <LocaleProvider initialLocale={DEFAULT_LOCALE}>{children}</LocaleProvider>
          }
        >
          <LocaleHydrator>{children}</LocaleHydrator>
        </Suspense>
      </body>
    </html>
  );
}
