import type { MetadataRoute } from 'next';
import { getCatalogBouquets } from '@/lib/supabase/queries';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://floreatelie.com.br';

// Standard App Router convention -- Next.js serves this at /sitemap.xml on
// its own. Only the public marketing surfaces: /minha-conta and /checkout
// are per-customer (and behind auth for the account one), /admin is
// staff-only -- none of those belong in a public sitemap (see robots.ts,
// which also blocks crawling them).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/catalogo`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/assinatura`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/monte-seu-buque`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/buque-avulso`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/politica-de-privacidade`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/termos-de-uso`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  // Same query /catalogo itself uses (getCatalogBouquets merges the
  // 'catalogo' and 'avulso_pronto' contexts) -- whatever's actually
  // linked from the public grid, and nothing that isn't.
  const bouquets = await getCatalogBouquets();
  const productRoutes: MetadataRoute.Sitemap = bouquets.map((b) => ({
    url: `${SITE_URL}/catalogo/${b.id}`,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRoutes];
}
