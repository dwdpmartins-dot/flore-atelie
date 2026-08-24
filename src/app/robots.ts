import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://floreatelie.com.br';

// Standard App Router convention -- Next.js serves this at /robots.txt on
// its own, no route handler needed. Blocks the private/per-customer
// surfaces (account, checkout, admin, API) from being crawled/indexed;
// everything else (catálogo, assinatura, builder, avulso, legal pages) is
// public marketing content, fine to index.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/minha-conta', '/checkout', '/admin', '/api/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
