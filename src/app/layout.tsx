import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import Providers from "@/components/providers";
import { ThemeProvider } from "@/components/theme-provider";
import { GoogleAnalytics } from "@/components/market/google-analytics";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXTAUTH_URL || "https://marketpoas.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MarketPoás - Compra y Venta en Poás, Costa Rica",
    template: "%s · MarketPoás",
  },
  description: "Marketplace del cantón de Poás, Alajuela. Compra y vende entre vecinos del cantón: San Pedro, San Juan, San Rafael, Sabana Redonda.",
  keywords: ["MarketPoás", "Poás", "marketplace", "Costa Rica", "comprar", "vender", "Alajuela", "San Pedro", "San Juan", "San Rafael", "Sabana Redonda"],
  authors: [{ name: "MarketPoás" }],
  creator: "Tech Center CR 2026",
  manifest: "/manifest.json",
  applicationName: "MarketPoás",
  alternates: {
    canonical: "/",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MarketPoás",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192" }],
  },
  openGraph: {
    title: "MarketPoás - Compra y vende en Poás",
    description: "El marketplace del cantón de Poás, Costa Rica. Anuncios, mapa, chat y más.",
    type: "website",
    locale: "es_CR",
    siteName: "MarketPoás",
    url: SITE_URL,
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "MarketPoás",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MarketPoás - Compra y vende en Poás",
    description: "El marketplace del cantón de Poás, Costa Rica.",
    images: ["/icon-512.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0a3d2e" },
    { media: "(prefers-color-scheme: dark)", color: "#0f2820" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        {/* Anti-FOUC: aplicar modo oscuro antes de que React cargue */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('marketpoas-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();` }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>
          <ThemeProvider>{children}</ThemeProvider>
        </Providers>
        <GoogleAnalytics />
        <Toaster />
      </body>
    </html>
  );
}
