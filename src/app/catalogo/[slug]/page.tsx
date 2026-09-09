import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getBouquetBySlug } from '@/lib/supabase/queries';
import ProductDetailAddButton from '@/components/catalog/ProductDetailAddButton';
import { pageMetadata, SITE_URL } from '@/lib/seo/metadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getBouquetBySlug(slug);
  if (!product) return { title: 'Produto — Florê Ateliê' };

  // image_path is already an absolute Supabase Storage URL for real
  // catalog products; a couple of legacy/seed rows still have a relative
  // /assets/... one, which pageMetadata's own metadataBase resolution
  // (inherited from the root layout) turns into an absolute URL either way
  // -- Open Graph requires an absolute image URL regardless.
  return pageMetadata({
    title: `${product.name} — Florê Ateliê`,
    description: product.description ?? `${product.name}, um arranjo autoral da Florê Ateliê.`,
    path: `/catalogo/${slug}`,
    image: product.image_path,
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getBouquetBySlug(slug);
  if (!product) notFound();

  // getBouquetBySlug already filters .eq('active', true), so a product that
  // renders here is always actually purchasable -- InStock is a fact, not
  // an assumption. No per-product rating data exists anywhere in the DB
  // (testimonials aren't tied to a bouquet_id), so aggregateRating/review
  // are deliberately left out rather than fabricated.
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: [product.image_path],
    description: product.description ?? undefined,
    sku: product.id,
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/catalogo/${slug}`,
      priceCurrency: 'BRL',
      price: product.price,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  return (
    <section style={{ maxWidth: 1080, margin: '0 auto', padding: '48px 28px 100px' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <Link href="/catalogo" style={{ fontSize: 13, color: '#7C7F6D' }}>
        ← Voltar ao catálogo
      </Link>
      <div className="product-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 48, marginTop: 24, alignItems: 'start' }}>
        <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', borderRadius: 2, overflow: 'hidden', boxShadow: '0 4px 20px rgba(75,87,64,0.1)', background: '#FAF7F2' }}>
          {/* unoptimized: see the same prop on ProductGrid.tsx -- these
              photos are already pre-compressed at upload time specifically
              to avoid Vercel's Image Optimization quota (whose exhaustion
              is what broke several catalog images in production). */}
          <Image
            src={product.image_path}
            alt={product.description ? `${product.name} - ${product.description}` : product.name}
            fill
            priority
            style={{ objectFit: 'contain' }}
            unoptimized
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 8 }}>
          <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: 'clamp(28px,3.5vw,38px)', fontStyle: 'italic', color: '#4B5740', margin: 0 }}>
            {product.name}
          </h1>
          <p style={{ fontSize: 15, color: '#7C7F6D', lineHeight: 1.8, margin: 0 }}>{product.description}</p>
          <span style={{ fontFamily: "'Playfair Display',serif", fontSize: 26, color: '#4B5740' }}>R$ {product.price}</span>
          <div>
            <ProductDetailAddButton id={product.id} name={product.name} price={product.price} />
          </div>
          <p style={{ fontSize: 12.5, color: '#A7AB97', margin: 0 }}>Entrega em até 24 horas, de segunda a sábado.</p>
        </div>
      </div>
    </section>
  );
}
