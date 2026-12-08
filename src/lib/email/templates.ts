import 'server-only';
import { renderEmailShell, p, row, summaryBlock, button, escapeHtml, INK, MUTED, ACCENT, BORDER, DANGER } from './shell';
import type { OrderStatus } from '@/lib/supabase/types';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://floreatelie.com.br';

export function fmtBRL(n: number): string {
  return `R$ ${n.toFixed(2).replace('.', ',')}`;
}

export function fmtDateBR(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

/** DD/MM only -- used for the daily report's subject line, where the full
 * "23 de agosto de 2026" from fmtDateBR would be unwieldy. */
function fmtDateShortBR(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

const PERIOD_LABEL: Record<string, string> = { manha: 'Manhã (9h–12h)', tarde: 'Tarde (13h–18h)' };

export interface EmailPayload {
  subject: string;
  html: string;
}

// ───────────────────────── 1. Boas-vindas ─────────────────────────

export function welcomeEmail(opts: { name: string }): EmailPayload {
  const firstName = opts.name?.split(' ')[0] || '';
  return {
    subject: 'Bem-vinda à Florê Ateliê 🌿',
    html: renderEmailShell({
      eyebrow: 'Bem-vinda',
      heading: firstName ? `Que bom ter você aqui, ${firstName}.` : 'Que bom ter você aqui.',
      preheader: 'Sua conta na Florê Ateliê está pronta.',
      bodyHtml: [
        p('Sua conta foi criada com sucesso. Por aqui você pode:'),
        `<ul style="margin: 0 0 18px; padding-left: 20px;">
          <li style="margin-bottom: 8px;"><strong>Assinar</strong> — flores novas chegando no ritmo que você escolher.</li>
          <li style="margin-bottom: 8px;"><strong>Montar seu buquê</strong> — escolha cada flor e veja a composição se formar.</li>
          <li style="margin-bottom: 8px;"><strong>Comprar avulso</strong> — um buquê pronto ou inspirado da Florê, para hoje ou para presentear.</li>
        </ul>`,
        button('Ir para a Florê', SITE_URL),
      ].join(''),
    }),
  };
}

// ───────────────────── 2. Pedido avulso confirmado ─────────────────────

export interface OrderConfirmationItem {
  name: string;
  qty: number;
  unitPrice: number;
  /** Only set for 'Monte seu Buquê' items (admin notification only, see
   * adminNewOrderEmail) -- e.g. "2x Rosa Vermelha, 1x Lírio". */
  flowersText?: string;
}

export function orderConfirmationEmail(opts: {
  orderId: string;
  items: OrderConfirmationItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  deliveryDate: string;
  deliveryPeriod: 'manha' | 'tarde' | null;
  address: { street: string; number: string; complement?: string | null; neighborhood?: string | null; city?: string | null; state?: string | null };
}): EmailPayload {
  const itemsHtml = opts.items
    .map((i) => row(i.qty > 1 ? `${i.name} (×${i.qty})` : i.name, fmtBRL(i.unitPrice * i.qty)))
    .join('');
  const addr = opts.address;
  const addrLine = `${addr.street}, ${addr.number}${addr.complement ? ` — ${addr.complement}` : ''}`;
  const addrCity = [addr.neighborhood, addr.city && addr.state ? `${addr.city}/${addr.state}` : null].filter(Boolean).join(' · ');

  return {
    subject: `Pedido confirmado — Florê Ateliê (#${opts.orderId.slice(0, 8)})`,
    html: renderEmailShell({
      eyebrow: 'Pedido confirmado',
      heading: 'Seu pedido está a caminho de acontecer.',
      preheader: `Pagamento aprovado — entrega prevista em ${fmtDateBR(opts.deliveryDate)}.`,
      bodyHtml: [
        p(`Recebemos seu pagamento e já estamos preparando tudo. Pedido #${opts.orderId.slice(0, 8)}.`),
        summaryBlock(
          itemsHtml +
            row('Frete', fmtBRL(opts.shippingFee)) +
            row('Total', fmtBRL(opts.total))
        ),
        `<p style="margin: 0 0 6px; font-weight: bold; color:#4B5740;">Entrega</p>`,
        p(`${fmtDateBR(opts.deliveryDate)}${opts.deliveryPeriod ? ` — ${PERIOD_LABEL[opts.deliveryPeriod] ?? opts.deliveryPeriod}` : ''}`),
        p(`${addrLine}${addrCity ? ` · ${addrCity}` : ''}`),
      ].join(''),
    }),
  };
}

// ───────────────── 3. Assinatura confirmada (primeira cobrança) ─────────────────

export function subscriptionConfirmationEmail(opts: {
  freq: string;
  size: string;
  price: number;
  nextDeliveryDate: string;
}): EmailPayload {
  return {
    subject: 'Assinatura confirmada — Florê Ateliê 🌸',
    html: renderEmailShell({
      eyebrow: 'Assinatura confirmada',
      heading: 'Sua primeira cobrança foi aprovada.',
      preheader: `Plano ${opts.freq} · ${opts.size} — próxima entrega em ${fmtDateBR(opts.nextDeliveryDate)}.`,
      bodyHtml: [
        p('A partir de agora, flores novas chegam no ritmo que você escolheu.'),
        summaryBlock(
          row('Plano', `${opts.freq} · ${opts.size}`) +
            row('Valor por ciclo', fmtBRL(opts.price)) +
            row('Próxima entrega', fmtDateBR(opts.nextDeliveryDate))
        ),
        p(
          `Você pode pausar ou cancelar quando quiser, sem multa — pedidos feitos com pelo menos 2 dias úteis de antecedência da próxima entrega valem já para o ciclo seguinte.`
        ),
        button('Gerenciar assinatura', `${SITE_URL}/assinatura`),
      ].join(''),
    }),
  };
}

// ───────────────────── 4. Pagamento recusado ─────────────────────

export function paymentDeclinedEmail(opts: { kind: 'avulso' | 'assinatura' }): EmailPayload {
  const retryUrl = opts.kind === 'assinatura' ? `${SITE_URL}/assinatura` : `${SITE_URL}/checkout`;
  return {
    subject: 'Não conseguimos aprovar seu pagamento — Florê Ateliê',
    html: renderEmailShell({
      eyebrow: 'Pagamento não aprovado',
      heading: 'Seu pagamento não foi aprovado.',
      preheader: 'Tente novamente ou use outra forma de pagamento.',
      bodyHtml: [
        p(
          opts.kind === 'assinatura'
            ? 'A cobrança da sua assinatura não foi aprovada pela operadora do cartão. Isso pode acontecer por saldo/limite insuficiente ou uma recusa momentânea do banco.'
            : 'O pagamento do seu pedido não foi aprovado pela operadora do cartão. Isso pode acontecer por saldo/limite insuficiente ou uma recusa momentânea do banco.'
        ),
        p('Nenhum valor foi cobrado. Tente novamente ou use outro cartão / PIX.'),
        button('Tentar novamente', retryUrl),
      ].join(''),
    }),
  };
}

// ───────────────── 5. Assinatura pausada / cancelada ─────────────────

export function subscriptionStatusEmail(opts: {
  action: 'pausada' | 'cancelada';
  effectiveDate: string | null;
}): EmailPayload {
  const immediate = !opts.effectiveDate;
  const isPause = opts.action === 'pausada';
  return {
    subject: isPause ? 'Assinatura pausada — Florê Ateliê' : 'Assinatura cancelada — Florê Ateliê',
    html: renderEmailShell({
      eyebrow: isPause ? 'Assinatura pausada' : 'Assinatura cancelada',
      heading: isPause ? 'Sua assinatura está pausada.' : 'Sua assinatura foi cancelada.',
      preheader: immediate ? 'Confirmado agora.' : `Vale a partir de ${opts.effectiveDate ? fmtDateBR(opts.effectiveDate) : ''}.`,
      bodyHtml: [
        immediate
          ? p(isPause ? 'Você não será cobrada nem receberá entregas até decidir retomar.' : 'Não há mais entregas nem cobranças futuras.')
          : p(
              `A próxima entrega já estava confirmada, então ela ainda acontece normalmente. A partir de ${fmtDateBR(opts.effectiveDate as string)}, ${isPause ? 'sua assinatura fica pausada' : 'sua assinatura está encerrada'}.`
            ),
        isPause ? p('Sem prazo — sua assinatura espera por você pelo tempo que precisar. Retome quando quiser em Minha Conta.') : p('Se mudar de ideia, você pode assinar novamente a qualquer momento.'),
        button('Ir para Minha Conta', `${SITE_URL}/assinatura`),
      ].join(''),
    }),
  };
}

// ───────────────────── 6. Lembrete de entrega ─────────────────────

export function deliveryReminderEmail(opts: { deliveryDate: string; description: string }): EmailPayload {
  return {
    subject: 'Sua entrega é amanhã — Florê Ateliê',
    html: renderEmailShell({
      eyebrow: 'Lembrete',
      heading: 'Sua entrega é amanhã.',
      preheader: `${fmtDateBR(opts.deliveryDate)} — ${opts.description}`,
      bodyHtml: [p(`${escapeHtml(opts.description)}, com entrega prevista para ${fmtDateBR(opts.deliveryDate)}.`)].join(''),
    }),
  };
}

// ───────────────── 7. Notificação interna (admin) ─────────────────

export function adminNewOrderEmail(opts: {
  orderId: string;
  kind: 'avulso' | 'assinatura';
  customerName: string;
  customerPhone: string;
  items: OrderConfirmationItem[];
  address: { street: string; number: string; complement?: string | null; neighborhood?: string | null; city?: string | null; state?: string | null };
  deliveryDate: string | null;
  deliveryPeriod?: 'manha' | 'tarde' | null;
  recipientName?: string | null;
  message?: string | null;
  total: number;
}): EmailPayload {
  const addr = opts.address;
  const addrLine = `${addr.street}, ${addr.number}${addr.complement ? ` — ${addr.complement}` : ''}`;
  const addrCity = [addr.neighborhood, addr.city && addr.state ? `${addr.city}/${addr.state}` : null].filter(Boolean).join(' · ');
  const itemsHtml = opts.items
    .map((i) => {
      const mainRow = row(i.qty > 1 ? `${i.name} (×${i.qty})` : i.name, fmtBRL(i.unitPrice * i.qty));
      // Flower-by-flower composition for a Monte seu Buquê item -- the
      // whole reason order_item_flowers gets recorded at all (see
      // payAvulsoOrder) is so the ateliê knows what to actually prepare,
      // not just the built bouquet's aggregate price/name.
      const subRow = i.flowersText
        ? `<tr><td colspan="2" style="padding: 0 0 7px; font-size: 12px; color: ${MUTED};">${escapeHtml(i.flowersText)}</td></tr>`
        : '';
      return mainRow + subRow;
    })
    .join('');

  return {
    subject: `Novo pedido pago — ${opts.kind === 'assinatura' ? 'Assinatura' : 'Avulso'} #${opts.orderId.slice(0, 8)}`,
    html: renderEmailShell({
      eyebrow: 'Novo pedido pago',
      heading: `${opts.kind === 'assinatura' ? 'Ciclo de assinatura' : 'Pedido avulso'} confirmado.`,
      preheader: `${opts.customerName} · ${opts.deliveryDate ? fmtDateBR(opts.deliveryDate) : 'sem data'}`,
      bodyHtml: [
        summaryBlock(
          row('Cliente', opts.customerName) +
            row('WhatsApp', opts.customerPhone || '—') +
            (opts.recipientName ? row('Para', opts.recipientName) : '') +
            (opts.deliveryDate
              ? row('Entrega', `${fmtDateBR(opts.deliveryDate)}${opts.deliveryPeriod ? ` — ${PERIOD_LABEL[opts.deliveryPeriod] ?? opts.deliveryPeriod}` : ''}`)
              : '') +
            row('Total', fmtBRL(opts.total))
        ),
        opts.message ? p(`Mensagem do cartão: "${opts.message}"`) : '',
        `<p style="margin: 0 0 6px; font-weight: bold; color:#4B5740;">Itens</p>`,
        summaryBlock(itemsHtml),
        `<p style="margin: 0 0 6px; font-weight: bold; color:#4B5740;">Endereço</p>`,
        p(`${addrLine}${addrCity ? ` · ${addrCity}` : ''}`),
      ].join(''),
    }),
  };
}

// ───────────────── 8. Relatório diário de pedidos (interno) ─────────────────

const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  em_andamento: 'Aprovado',
  entregue: 'Entregue',
  pendente: 'Pendente',
  pagamento_recusado: 'Recusado',
  cancelado: 'Cancelado',
};

const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
  em_andamento: INK,
  entregue: INK,
  pendente: ACCENT,
  pagamento_recusado: DANGER,
  cancelado: MUTED,
};

export interface DailyReportOrderRow {
  customerName: string;
  kindLabel: 'Avulso' | 'Assinatura';
  description: string;
  total: number;
  status: OrderStatus;
  deliveryDate: string | null;
}

/** One order per two stacked <tr>s (name+value, then a muted detail line
 * spanning both columns) instead of a wide multi-column table -- the
 * shell's 520px width has no room for cliente/tipo/produto/valor/status/
 * entrega side by side, and this stays legible on mobile Gmail the same
 * way row()/summaryBlock() already do elsewhere in these templates. */
function orderRow(o: DailyReportOrderRow): string {
  return `<tr>
    <td style="padding: 10px 0 1px; font-size: 13.5px; color: ${INK}; font-weight: bold;">${escapeHtml(o.customerName)}</td>
    <td style="padding: 10px 0 1px; font-size: 13.5px; color: ${INK}; text-align:right; font-weight: bold;">${fmtBRL(o.total)}</td>
  </tr>
  <tr>
    <td colspan="2" style="padding: 0 0 11px; border-bottom: 1px solid ${BORDER}; font-size: 12px; color: ${MUTED}; line-height: 1.6;">
      ${escapeHtml(o.kindLabel)} · ${escapeHtml(o.description)}<br />
      Entrega: ${o.deliveryDate ? fmtDateBR(o.deliveryDate) : '—'} ·
      <span style="color:${ORDER_STATUS_COLOR[o.status]}; font-weight:bold;">${ORDER_STATUS_LABEL[o.status]}</span>
    </td>
  </tr>`;
}

export interface DailyReportCounts {
  total: number;
  approvedCount: number;
  approvedTotal: number;
  pendingCount: number;
  declinedCount: number;
  cancelledCount: number;
}

export function dailyOrdersReportEmail(dateISO: string, orders: DailyReportOrderRow[], counts: DailyReportCounts): EmailPayload {
  const dateShort = fmtDateShortBR(dateISO);
  const dateLong = fmtDateBR(dateISO);

  if (orders.length === 0) {
    return {
      subject: `Relatório de pedidos — ${dateShort}`,
      html: renderEmailShell({
        eyebrow: 'Relatório diário',
        heading: 'Nenhum pedido registrado ontem.',
        preheader: `${dateLong} — dia parado.`,
        bodyHtml: [p(`Nenhum pedido (avulso ou assinatura) foi criado em ${dateLong}. Este e-mail confirma que o relatório diário está rodando normalmente mesmo em dias sem pedido.`)].join(''),
      }),
    };
  }

  return {
    subject: `Relatório de pedidos — ${dateShort}`,
    html: renderEmailShell({
      eyebrow: 'Relatório diário',
      heading: `Pedidos de ${dateLong}.`,
      preheader: `${counts.total} pedido(s) · ${fmtBRL(counts.approvedTotal)} aprovado(s) · ${counts.pendingCount} pendente(s) · ${counts.declinedCount} recusado(s)`,
      bodyHtml: [
        summaryBlock(
          row('Total de pedidos', String(counts.total)) +
            row('Aprovado (R$)', fmtBRL(counts.approvedTotal)) +
            row('Aprovados', String(counts.approvedCount)) +
            row('Pendentes', String(counts.pendingCount)) +
            row('Recusados', String(counts.declinedCount)) +
            row('Cancelados', String(counts.cancelledCount))
        ),
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${orders.map(orderRow).join('')}</table>`,
      ].join(''),
    }),
  };
}
