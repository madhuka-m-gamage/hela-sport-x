import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist_Mono, Inter, Sora } from "next/font/google";
import SiteFooter from "../components/site-footer";
import SiteHeader from "../components/site-header";
import MobileTabBar from "../components/mobile-tab-bar";
import FloatingContact from "../components/floating-contact";
import { ArenaFooter, ArenaTopBar, HideInArena } from "../components/arena-shell";
import { siteInfo } from "../lib/site-info";
import { TranslateMode } from "../components/language-switch";
import "./globals.css";

// Update 36: HELASPORTX fonts. Inter for body text, Sora for headings and the wordmark.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteInfo.url),
  applicationName: siteInfo.name,
  openGraph: {
    siteName: siteInfo.name,
    type: "website",
    locale: "en_LK",
  },
  title: {
    default: "HELASPORTX",
    template: "%s | HELASPORTX",
  },
  description:
    "Need It in Sport? Find It Here. Sri Lanka's all-in-one sports discovery and connection platform: clubs, gyms, pools, courts, coaches, academies and events across all 25 districts.",
  // Update 23: installable app (see app/manifest.ts)
  twitter: { card: "summary_large_image" },
  appleWebApp: {
    capable: true,
    title: "HELASPORTX",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#101B2D",
  viewportFit: "cover", // Update 56a: iPhone home-screen app: headers leave room for the clock and battery
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      data-scroll-behavior="smooth"
      lang="en"
      className={`${inter.variable} ${geistMono.variable} ${sora.variable} h-full antialiased`}
    >
      <body className="flex min-h-screen flex-col">
        {/* Update 59b: note + language-keeping links, only on Google's translated copy */}
        <TranslateMode />
        {/* Update 53: inside the Arena (/games, /play) the Arena top bar replaces the website header and footer */}
        {/* Update 53b: reading the page address needs a Suspense wrapper in Next.js 16.
            While it loads, the normal header/footer are shown, so nothing jumps. */}
        <Suspense fallback={<SiteHeader />}>
          <HideInArena>
            <SiteHeader />
          </HideInArena>
          <ArenaTopBar />
        </Suspense>
        {children}
        <Suspense fallback={<SiteFooter />}>
          <HideInArena>
            <SiteFooter />
          </HideInArena>
          <ArenaFooter />
        </Suspense>
        <Suspense fallback={null}>
          <MobileTabBar />
        </Suspense>
        <Suspense fallback={null}>
          <FloatingContact />
        </Suspense>
      </body>
    </html>
  );
}
