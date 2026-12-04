import type { Metadata, Viewport } from "next";
import "./globals.css";
import Footer from "./components/Footer";
import WalletContextProvider from "./providers/WalletProvider";
import { SITE } from "./lib/profileFormat";
import { serializeJsonLd, softwareApplicationJsonLd } from "./lib/jsonLd";
import AppAnalytics from "./components/AppAnalytics";

const TITLE = "PROVN — The developer résumé nobody can fake";
const DESCRIPTION =
  "A verified developer profile, résumé generator, and 2026 GitHub year card built from your merged GitHub work. Every claim links to proof.";

const APP_JSON_LD = serializeJsonLd(softwareApplicationJsonLd());

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#060709",
  colorScheme: "dark",
};

// The Open Graph image, icons and manifest come from the file conventions in app/
// (opengraph-image.tsx, icon.svg, apple-icon.tsx, manifest.ts).
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "PROVN",
  category: "technology",
  creator: "PROVN",
  publisher: "PROVN",
  keywords: [
    "GitHub résumé generator",
    "developer résumé",
    "2026 GitHub year card",
    "verified developer profile",
    "GitHub contributions",
    "merged pull requests",
    "open source",
    "proof of work",
  ],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE,
    siteName: "PROVN",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  formatDetection: { telephone: false, address: false, email: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: APP_JSON_LD }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <WalletContextProvider>
          {children}
          <Footer />
          <AppAnalytics />
        </WalletContextProvider>
      </body>
    </html>
  );
}
