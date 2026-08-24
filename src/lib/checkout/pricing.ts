import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSetting } from '@/lib/supabase/queries';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;
type Size = 'P' | 'M' | 'G';

interface CartItemLike {
  key: string;
  price: number;
  qty: number;
  kind: string;
}

// AvulsoModes.tsx's own fallback when the admin hasn't set a price -- kept
// in sync manually since the client component can't import a server-only
// module (or vice versa) to share this constant.
const DEFAULT_INSPIRADO_PRICES: Record<Size, number> = { P: 99, M: 139, G: 189 };

/**
 * Re-validates catálogo and "Inspirado" cart item prices against the
 * database before charging anything -- the price on a CheckoutItem comes
 * straight from whatever the browser submits (localStorage cart), same
 * gap as the shipping fee/delivery date/CPF checks already here, just not
 * closed until now. "Monte seu Buquê" items are deliberately skipped:
 * their price is legitimately variable (built from a flower selection),
 * only its BUILDER_MIN_TOTAL floor has a fixed value to check against,
 * and that's already enforced separately in payAvulsoOrder.
 *
 * Returns an error message for the first mismatch found, or null if every
 * item checked out clean.
 */
export async function validateCartItemPrices(supabase: Client, items: CartItemLike[]): Promise<string | null> {
  let inspiradoDefaults: Record<Size, number> | null = null;

  for (const item of items) {
    if (item.kind === 'Catálogo') {
      const id = item.key.replace(/^catalogo-/, '');
      const { data: bouquet } = await supabase.from('bouquets').select('price, active').eq('id', id).maybeSingle();
      if (!bouquet || !bouquet.active) return `"${item.key}" não está mais disponível. Atualize seu carrinho.`;
      if (Math.abs(bouquet.price - item.price) > 0.01) return 'O preço de um dos itens do carrinho mudou. Atualize a página e tente novamente.';
      continue;
    }

    if (item.kind.startsWith('Buquê Avulso · Inspirado')) {
      const match = item.key.match(/^inspirado-([PMG])(?:-(.+))?$/);
      if (!match) return 'Item de carrinho inválido. Atualize sua página e tente novamente.';
      const [, size, referenceId] = match as [string, Size, string | undefined];

      let expected: number;
      if (referenceId) {
        const { data: photo } = await supabase.from('gallery_photos').select('price_p, price_m, price_g').eq('id', referenceId).maybeSingle();
        if (!photo) return 'A referência escolhida para o Inspirado não está mais disponível. Atualize seu carrinho.';
        expected = size === 'P' ? photo.price_p : size === 'M' ? photo.price_m : photo.price_g;
      } else {
        if (!inspiradoDefaults) {
          inspiradoDefaults = (await getSetting<Record<Size, number>>('inspirado_default_prices')) ?? DEFAULT_INSPIRADO_PRICES;
        }
        expected = inspiradoDefaults[size];
      }
      if (Math.abs(expected - item.price) > 0.01) return 'O preço de um dos itens do carrinho mudou. Atualize a página e tente novamente.';
    }
  }

  return null;
}
