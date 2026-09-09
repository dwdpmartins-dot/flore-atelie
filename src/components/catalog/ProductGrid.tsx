'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/lib/cart/CartContext';
import type { Database } from '@/lib/supabase/types';

type Bouquet = Database['public']['Tables']['bouquets']['Row'];

/**
 * Product card grid shared by /catalogo and the home page's "Buquês reais
 * da Florê" section — same card shape in both places. No quantity
 * stepper here (that only lives inside the cart now): "Adicionar" always
 * adds exactly 1 unit, and addToCart merges by key, so adding the same
 * product again (from here, the other grid, or the detail page) just
 * increments the existing cart line instead of creating a duplicate.
 * The photo/name link to /catalogo/[slug] for the full product page.
 */
export default function ProductGrid({ bouquets }: { bouquets: Bouquet[] }) {
  const { addToCart } = useCart();

  return (
    <div className="cat-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 30 }}>
      {bouquets.map((b) => (
        <div key={b.id} style={{ background: '#FFFFFF', borderRadius: 2, overflow: 'hidden', boxShadow: '0 1px 4px rgba(75,87,64,0.08)', display: 'flex', flexDirection: 'column' }}>
          <Link href={`/catalogo/${b.id}`} style={{ position: 'relative', width: '100%', height: 260, display: 'block', background: '#FAF7F2' }}>
            {/* unoptimized: these 17 catalog photos are pre-resized/compressed
                once at upload time (~300-700KB each, down from 1-2.4MB raw
                exports) specifically so they don't need Vercel's Image
                Optimization pipeline to be web-ready. Letting next/image
                "optimize" them anyway would burn Vercel's Image Optimization
                quota on every new device-size variant it generates -- which
                is exactly what caused several of these to break in
                production with a 402 (OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED)
                once the quota was exhausted. Serving the already-right-sized
                file directly avoids that class of outage entirely, at the
                cost of not getting further per-device resizing/WebP
                conversion -- an acceptable trade for already-small files. */}
            <Image
              src={b.image_path}
              alt={b.description ? `${b.name} - ${b.description}` : b.name}
              fill
              style={{ objectFit: 'contain' }}
              unoptimized
            />
          </Link>
          <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            <Link href={`/catalogo/${b.id}`}>
              <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: 18, fontStyle: 'italic', color: '#4B5740', margin: 0 }}>{b.name}</h3>
            </Link>
            <p style={{ fontSize: 13, color: '#7C7F6D', lineHeight: 1.6, margin: 0, flex: 1 }}>{b.description}</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: "'Playfair Display',serif", fontSize: 17, color: '#4B5740' }}>R$ {b.price}</span>
              <button
                onClick={() => addToCart({ key: 'catalogo-' + b.id, label: b.name, price: b.price, kind: 'Catálogo' })}
                style={{ background: '#4B5740', color: '#FAF7F2', border: 'none', padding: '10px 16px', borderRadius: 2, fontSize: 12, letterSpacing: 0.3, cursor: 'pointer' }}
              >
                Adicionar
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
