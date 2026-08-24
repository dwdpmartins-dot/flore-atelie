declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;

// The full "AW-.../label" conversion action Google Ads generated
// specifically for the "Compra" conversion, exactly as given in the Ads
// dashboard snippet -- not built from NEXT_PUBLIC_GOOGLE_ADS_ID + a suffix
// on purpose. Composing it would mean a wrong/missing env var in some
// environment silently points conversions at the wrong (or no) account;
// hardcoding the literal value Google gave guarantees this always reports
// against the one real conversion action, regardless of env config.
const PURCHASE_CONVERSION_LABEL = 'AW-18404413315/gZ7TCKWmmeYcEIOf9MdE';

const DEDUP_KEY_PREFIX = 'flore-ga-ads-purchase-';

/**
 * Fires the Google Ads "Compra" conversion. Separate from GA4's `purchase`
 * event (trackGA4Event) even though both ride on the same gtag() global --
 * Google Ads reads conversions from this specific event/send_to shape, not
 * from GA4's e-commerce schema, and needs its own dedup story: a customer
 * refreshing the "pedido confirmado" screen (or the PIX-confirmed screen)
 * must never double-count a conversion in Ads reporting the way it would
 * cost real ad-spend attribution. sessionStorage — keyed by the order's own
 * transaction_id — is what "already fired in this session" means here; it
 * survives a refresh of the same tab (which the DB-driven confirmation
 * screens do reflect the same order for) but not a fresh session, which is
 * fine since a fresh session couldn't replay the same order confirmation
 * anyway.
 *
 * No-ops the same way trackGA4Event does if gtag hasn't loaded (no
 * NEXT_PUBLIC_GOOGLE_ADS_ID configured -- see GoogleAdsTag.tsx, which is
 * what actually calls gtag('config', ...) for this AW- account -- an ad
 * blocker, or the script just not ready yet), or if this exact
 * transactionId already fired in this browser session.
 */
export function trackGoogleAdsPurchase(transactionId: string, value: number) {
  if (!GOOGLE_ADS_ID) return;
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;

  const dedupKey = DEDUP_KEY_PREFIX + transactionId;
  try {
    if (window.sessionStorage.getItem(dedupKey)) return;
    window.sessionStorage.setItem(dedupKey, '1');
  } catch {
    // Private browsing / storage disabled -- fall through and fire anyway
    // rather than silently dropping a real conversion over a dedup nicety.
  }

  window.gtag('event', 'conversion', {
    send_to: PURCHASE_CONVERSION_LABEL,
    value,
    currency: 'BRL',
    transaction_id: transactionId,
  });
}
