'use client';

import Script from 'next/script';

const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;

/**
 * Google Ads (remarketing + enhanced conversions) -- deliberately does NOT
 * load its own <script src=".../gtag/js?id=..."> the way GoogleAnalytics.tsx
 * does. gtag.js is one shared runtime regardless of how many Google
 * products (GA4, Ads, ...) you configure against it; a second <script src>
 * with a different ?id= would just refetch the identical file and risk two
 * independent queues racing each other -- Google's own guidance is one
 * loader, then a gtag('config', ...) call per product. This component only
 * adds that second config call, riding on the dataLayer queue
 * GoogleAnalytics.tsx's script already drains once it loads (the queue is
 * order-independent, so which of these two mounts/executes first doesn't
 * matter) -- it relies on that component actually being present on the
 * page to load the real runtime. Renders nothing if
 * NEXT_PUBLIC_GOOGLE_ADS_ID isn't set.
 *
 * No conversion events wired up yet -- conversions here are meant to come
 * from linking this Google Ads account to the GA4 property directly in
 * the Google Ads dashboard, not from code. This is remarketing-only for
 * now.
 */
export default function GoogleAdsTag() {
  if (!GOOGLE_ADS_ID) return null;

  return (
    <Script id="google-ads-config" strategy="afterInteractive">
      {`
        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function(){dataLayer.push(arguments);};
        gtag('config', '${GOOGLE_ADS_ID}');
      `}
    </Script>
  );
}
