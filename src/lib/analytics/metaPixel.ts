declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * Fires a Meta Pixel event via the global fbq() the base script installs
 * (see components/analytics/MetaPixel.tsx). No-ops if the pixel hasn't
 * loaded -- no NEXT_PUBLIC_META_PIXEL_ID configured, an ad blocker, or the
 * script just hasn't finished loading yet -- so callers don't need to
 * guard for that themselves.
 *
 * PageView fires automatically (see MetaPixel.tsx and
 * MetaPixelPageView.tsx). AddToCart/InitiateCheckout use this directly
 * (see CartContext.tsx and CheckoutFlow.tsx/SubscriptionWizard.tsx);
 * Purchase goes through trackMetaPixelPurchase below instead, since it
 * needs its own dedup.
 */
export function trackMetaPixelEvent(event: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  window.fbq('track', event, params);
}

const PURCHASE_DEDUP_KEY_PREFIX = 'flore-meta-purchase-';

/**
 * Fires the Meta Pixel Purchase event, deduped per order via sessionStorage
 * -- same reasoning and mechanism as trackGoogleAdsPurchase
 * (lib/analytics/googleAds.ts): refreshing the "pedido confirmado" screen
 * must never double-count a Purchase in Ads Manager the way it would skew
 * real ad-spend attribution. `dedupKey` is never sent to Meta -- it's only
 * the order/subscription id used locally to recognize a repeat.
 */
export function trackMetaPixelPurchase(dedupKey: string, params: Record<string, unknown>) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;

  const key = PURCHASE_DEDUP_KEY_PREFIX + dedupKey;
  try {
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, '1');
  } catch {
    // Private browsing / storage disabled -- fall through and fire anyway
    // rather than silently dropping a real conversion over a dedup nicety.
  }

  window.fbq('track', 'Purchase', params);
}
