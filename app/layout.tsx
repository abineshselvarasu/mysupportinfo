import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ConsentAnalytics from "@/components/ui/ConsentAnalytics";
import { buildPageMetadata } from "@/lib/seo-metadata";
import { SITE_SCHEMA } from "@/lib/seo-schema";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  ...buildPageMetadata({
    title: "MySupportInfo: Share Device Details With IT Support",
    description:
      "MySupportInfo (My Support Info) shows your browser, system, IP address and screen details on one page, ready to send to IT support as a link, PDF or image.",
    path: "/",
    absoluteTitle: true,
  }),
  verification: {
    google: "B7H7GZ20y6PWupHm-XlOYB424BmOH0FJhB9RDLgauts",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" },
    ],
    shortcut: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('msi_theme');
                  var mql = window.matchMedia('(prefers-color-scheme: dark)');
                  if (stored === 'dark' || (!stored && mql.matches) || (stored === 'system' && mql.matches)) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <link rel="preconnect" href="https://ipapi.co" />
        <link rel="dns-prefetch" href="https://ipapi.co" />
        <link rel="preconnect" href="https://api64.ipify.org" />
        <link rel="dns-prefetch" href="https://api64.ipify.org" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_SCHEMA) }} />
      </head>
      <body
        suppressHydrationWarning
        className={`${plusJakarta.variable} ${jetbrainsMono.variable} antialiased bg-canvas font-sans text-ink selection:bg-primary/30 flex flex-col min-h-screen`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-foreground focus:font-bold focus:rounded-lg focus:border focus:border-foreground focus:shadow-elevated"
        >
          Skip to main content
        </a>
        <Header />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        <ConsentAnalytics />
      </body>
    </html>
  );
}
