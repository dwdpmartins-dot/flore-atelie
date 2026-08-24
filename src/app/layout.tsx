import type { Metadata } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { CartProvider } from '@/lib/cart/CartContext';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import WhatsAppFloat from '@/components/layout/WhatsAppFloat';
import Toast from '@/components/layout/Toast';
import MetaPixel from '@/components/analytics/MetaPixel';
import MetaPixelPageView from '@/components/analytics/MetaPixelPageView';
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics';
import GoogleAnalyticsPageView from '@/components/analytics/GoogleAnalyticsPageView';
import GoogleAdsTag from '@/components/analytics/GoogleAdsTag';
import { SITE_URL, SITE_NAME } from '@/lib/seo/metadata';

const SITE_TITLE = 'Florê Ateliê — Boutique Floral Artesanal';
const SITE_DESCRIPTION =
  'Assine e encante, ou componha seu próprio buquê: a Florê Ateliê é uma boutique floral artesanal brasileira, idealizada por Evelyn Martins.';

// Organization/Florist structured data -- read by Google to potentially show
// a knowledge-panel-style card (name, logo, social links) in search results.
// Deliberately no street `address`: ATELIER_ADDRESS (see .env.example) is an
// internal geocoding origin for shipping-distance calculations, not a
// public storefront address, and there's no real one to publish here.
// `sameAs`/`telephone` reuse the exact same handles already public in
// Footer.tsx/WhatsAppFloat.tsx rather than inventing anything new.
const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Florist',
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/assets/logo-flore.png`,
  image: `${SITE_URL}/assets/og-default.jpg`,
  description: SITE_DESCRIPTION,
  email: 'contato@floreatelie.com.br',
  telephone: '+5511942364723',
  areaServed: { '@type': 'State', name: 'São Paulo' },
  sameAs: ['https://www.instagram.com/floreatelie.floral', 'https://www.tiktok.com/@flore.ateliee'],
};

// Site-wide defaults -- every page inherits these (Next.js merges a page's
// own `metadata` export into these rather than replacing them), so a page
// that only sets its own `title` still gets a real Open Graph/Twitter Card
// image and description instead of nothing. Previously there was no
// openGraph/twitter block anywhere in the app, so any link shared to
// WhatsApp/Instagram/Facebook rendered as a bare, image-less card.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'pt_BR',
    type: 'website',
    images: [{ url: '/assets/og-default.jpg', width: 1200, height: 630, alt: 'Arranjo floral Florê Ateliê' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/assets/og-default.jpg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        {/*
          This is the App Router root layout, not a Pages Router page, so it
          already applies to every route (the no-page-custom-font rule's
          "only loads for a single page" concern doesn't apply here). Not
          migrating to next/font/google because dozens of components already
          reference these font-family strings inline by name; swapping
          loaders would mean touching every one of them for a cosmetic-only
          change.
        */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&family=Work+Sans:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <MetaPixel />
        <GoogleAnalytics />
        {/* Must render after GoogleAnalytics -- see GoogleAdsTag.tsx's own
            comment for why it depends on that component's <script src> to
            actually load gtag.js. */}
        <GoogleAdsTag />
        {/* useSearchParams (inside MetaPixelPageView/GoogleAnalyticsPageView)
            needs its own Suspense boundary or every page in the app loses
            static prerendering -- scoping it here keeps that cost limited
            to just these components, same reasoning as Header fetching its
            own auth state client-side instead of a cookies() call up here. */}
        <Suspense fallback={null}>
          <MetaPixelPageView />
          <GoogleAnalyticsPageView />
        </Suspense>
        <CartProvider>
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            {/* Header fetches its own auth state client-side (see
                Header.tsx) instead of the root layout calling cookies()
                server-side — that would force every route in the app,
                including static marketing pages, into dynamic rendering. */}
            <Header />
            <main style={{ flex: 1 }}>{children}</main>
            <Footer />
          </div>
          <WhatsAppFloat />
          <Toast />
        </CartProvider>
      </body>
    </html>
  );
}
