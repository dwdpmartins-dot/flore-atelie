import { NextResponse } from 'next/server';
import { runDailyOrdersReport } from '@/lib/reports/dailyOrders';

export const runtime = 'nodejs';
export const maxDuration = 60;

// Vercel Cron hits this once a day at 09:30 UTC = 06:30 America/Sao_Paulo
// (see vercel.json) with an "Authorization: Bearer $CRON_SECRET" header it
// adds automatically when CRON_SECRET is set as a project env var -- same
// pattern as subscription-billing and delivery-reminders. Reject anything
// else so a stray or malicious request to this URL can't spam the ateliê's
// inbox with duplicate reports.
export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const result = await runDailyOrdersReport();
  return NextResponse.json({ ok: true, ...result });
}
