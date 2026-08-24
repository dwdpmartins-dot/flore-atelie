import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { todayISO } from '@/lib/delivery/holidays';
import { sendEmail } from '@/lib/email/resend';
import { dailyOrdersReportEmail, type DailyReportOrderRow, type DailyReportCounts } from '@/lib/email/templates';
import type { OrderStatus } from '@/lib/supabase/types';

// Deliberately separate from ADMIN_INBOX in email/send.ts (contato@
// floreatelie.com.br) -- this report was asked to go to a different,
// specific inbox someone actually checks first thing in the morning.
const REPORT_INBOX = 'atelie.florefloral@gmail.com';

const REPORT_DEDUP_SETTING_KEY = 'daily_orders_report_last_sent';

/**
 * Yesterday's calendar date (YYYY-MM-DD) in the ateliê's own timezone,
 * relative to `todayISODate` (itself already computed in
 * America/Sao_Paulo -- see holidays.ts todayISO). Same UTC-date-math
 * pattern as delivery-reminders/route.ts's local tomorrowISO(), just -1
 * instead of +1.
 */
function yesterdaySaoPauloISO(todayISODate: string): string {
  const d = new Date(`${todayISODate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * [start, end) as real UTC instants bounding one full São Paulo calendar
 * day -- what orders.created_at (a timestamptz) actually needs to be
 * compared against. Built with an explicit "-03:00" offset rather than
 * Intl/timezone-lookup machinery: Brazil abolished daylight saving in
 * 2019, so America/Sao_Paulo sits at a fixed UTC-3 year-round and the
 * offset never needs seasonal adjustment -- confirmed against the same
 * assumption todayISO() already relies on elsewhere in this codebase.
 */
function saoPauloDayBoundsUtc(dateISO: string): { startUtc: string; endUtc: string } {
  const start = new Date(`${dateISO}T00:00:00-03:00`);
  const end = new Date(start.getTime());
  end.setUTCDate(end.getUTCDate() + 1);
  return { startUtc: start.toISOString(), endUtc: end.toISOString() };
}

const APPROVED_STATUSES: OrderStatus[] = ['em_andamento', 'entregue'];

interface RawOrderRow {
  total: number;
  status: OrderStatus;
  kind: 'avulso' | 'assinatura';
  delivery_date: string | null;
  customers: { name: string | null; email: string | null } | null;
  order_items: { name_snapshot: string; qty: number }[] | null;
  subscription_deliveries: { subscriptions: { freq: string; size: string } | null } | null;
}

function describeOrder(o: RawOrderRow): string {
  if (o.kind === 'avulso') {
    const items = o.order_items ?? [];
    if (items.length === 0) return '—';
    return items.map((i) => (i.qty > 1 ? `${i.name_snapshot} (×${i.qty})` : i.name_snapshot)).join(', ');
  }
  const plan = o.subscription_deliveries?.subscriptions;
  return plan ? `Assinatura ${plan.freq} ${plan.size}` : 'Assinatura';
}

function toReportRow(o: RawOrderRow): DailyReportOrderRow {
  return {
    customerName: o.customers?.name || o.customers?.email || 'Cliente',
    kindLabel: o.kind === 'assinatura' ? 'Assinatura' : 'Avulso',
    description: describeOrder(o),
    total: o.total,
    status: o.status,
    deliveryDate: o.delivery_date,
  };
}

function computeCounts(orders: RawOrderRow[]): DailyReportCounts {
  let approvedCount = 0;
  let approvedTotal = 0;
  let pendingCount = 0;
  let declinedCount = 0;
  let cancelledCount = 0;

  for (const o of orders) {
    if (APPROVED_STATUSES.includes(o.status)) {
      approvedCount++;
      approvedTotal += o.total;
    } else if (o.status === 'pendente') pendingCount++;
    else if (o.status === 'pagamento_recusado') declinedCount++;
    else if (o.status === 'cancelado') cancelledCount++;
  }

  return { total: orders.length, approvedCount, approvedTotal, pendingCount, declinedCount, cancelledCount };
}

export interface DailyOrdersReportResult {
  sent: boolean;
  alreadySent: boolean;
  dateISO: string;
  orderCount: number;
}

/**
 * Builds and sends the previous São Paulo calendar day's orders report --
 * both avulso and assinatura (including recurring subscription cycles,
 * which land in this same `orders` table with kind='assinatura', see
 * lib/subscriptions/billing.ts and the Mercado Pago webhook), every
 * payment status, not just approved ones. Always sends, even with zero
 * orders (see dailyOrdersReportEmail's empty-state branch) -- a silent
 * skip on a quiet day would be indistinguishable from the cron itself
 * having stopped running.
 *
 * Deduped via a `settings` row rather than sending unconditionally: if
 * this ever runs twice for the same date (a manual retry, Vercel invoking
 * a timed-out function again), the ateliê's inbox shouldn't get the same
 * report twice.
 */
export async function runDailyOrdersReport(): Promise<DailyOrdersReportResult> {
  const admin = createAdminClient();
  const dateISO = yesterdaySaoPauloISO(todayISO());

  const { data: setting } = await admin.from('settings').select('value').eq('key', REPORT_DEDUP_SETTING_KEY).maybeSingle();
  if (setting?.value === dateISO) {
    return { sent: false, alreadySent: true, dateISO, orderCount: 0 };
  }

  const { startUtc, endUtc } = saoPauloDayBoundsUtc(dateISO);
  const { data: rawOrders } = await admin
    .from('orders')
    .select(
      'total, status, kind, delivery_date, customers(name, email), order_items(name_snapshot, qty), subscription_deliveries(subscriptions(freq, size))'
    )
    .gte('created_at', startUtc)
    .lt('created_at', endUtc)
    .order('created_at', { ascending: true });

  const orders = (rawOrders ?? []) as unknown as RawOrderRow[];
  const rows = orders.map(toReportRow);
  const counts = computeCounts(orders);

  const payload = dailyOrdersReportEmail(dateISO, rows, counts);
  const result = await sendEmail({ to: REPORT_INBOX, subject: payload.subject, html: payload.html });

  if (result) {
    await admin.from('settings').upsert({ key: REPORT_DEDUP_SETTING_KEY, value: dateISO });
  }

  return { sent: !!result, alreadySent: false, dateISO, orderCount: rows.length };
}
