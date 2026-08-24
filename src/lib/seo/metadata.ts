import type { Metadata } from 'next';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://floreatelie.com.br';
export const SITE_NAME = 'Florê Ateliê';

interface PageMetadataInput {
  title: string;
  description: string;
  /** Path relative to SITE_URL, e.g. '/catalogo' or `/catalogo/${slug}`. Defaults to the home page. */
  path?: string;
  /** Root-relative or absolute image URL. A root-relative one resolves against `metadataBase` (set in the root layout). Defaults to the site-wide share image. */
  image?: string;
}

/**
 * Every page's `metadata`/`generateMetadata` should build on this instead
 * of hand-writing its own openGraph/twitter block. Next.js doesn't deep-merge
 * a page's `openGraph` object into the root layout's -- a page that sets
 * `openGraph: { title, description, images }` and nothing else silently
 * loses `siteName`/`locale`/`type`/`url` rather than inheriting them (this
 * is what the product detail page was doing before it switched to this
 * helper). Centralizing it here means every page's link preview is
 * complete, and there's exactly one place that defines "complete".
 *
 * Also sets a canonical URL per page -- with the same product reachable at
 * both /catalogo and its own /catalogo/[slug] page, and every page except
 * this one otherwise sharing the same host, an explicit canonical avoids
 * any duplicate-content ambiguity for Google.
 */
export function pageMetadata({ title, description, path = '/', image = '/assets/og-default.jpg' }: PageMetadataInput): Metadata {
  const url = `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: 'pt_BR',
      type: 'website',
      images: [{ url: image }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}
