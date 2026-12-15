import { NextResponse } from 'next/server';

import { getCurrentAccount, requireRole, toErrorResponse } from '@/lib/auth/account';
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from '@/lib/rate-limit';
import { encrypt } from '@/lib/whatsapp/encryption';
import { normalizeEvents } from '@/lib/webhooks/events';
import {
  WEBHOOK_PUBLIC_COLUMNS,
  checkWebhookUrl,
  generateWebhookSecret,
  serializeWebhookEndpoint,
} from '@/lib/webhooks/endpoints';
import { isDeliverableUrl } from '@/lib/webhooks/ssrf';
import { getT } from '@/lib/i18n/translate';

const t = getT('Api');

export async function GET() {
  try {
    const ctx = await getCurrentAccount();

    const { data, error } = await ctx.supabase
      .from('webhook_endpoints')
      .select(WEBHOOK_PUBLIC_COLUMNS)
      .eq('account_id', ctx.accountId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[GET /api/account/webhooks] error:', error);
      return NextResponse.json(
        { error: t('common.internalServerError') },
        { status: 500 },
      );
    }

    return NextResponse.json({
      webhooks: (data ?? []).map((r) =>
        serializeWebhookEndpoint(r as Record<string, unknown>),
      ),
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireRole('admin');

    const limit = checkRateLimit(
      `admin:webhookCreate:${ctx.userId}`,
      RATE_LIMITS.adminAction,
    );
    if (!limit.success) return rateLimitResponse(limit);

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: t('common.invalidJson') }, { status: 400 });
    }

    const urlCheck = checkWebhookUrl(body.url);
    if (!urlCheck.ok) {
      return NextResponse.json({ error: urlCheck.message }, { status: 400 });
    }
    if (!(await isDeliverableUrl(urlCheck.url))) {
      return NextResponse.json(
        { error: 'Webhook URL destination is not allowed' },
        { status: 400 },
      );
    }

    const events = normalizeEvents(body.events);
    if (!events) {
      return NextResponse.json(
        { error: 'Select at least one valid webhook event' },
        { status: 400 },
      );
    }

    const secret = generateWebhookSecret();

    const { data: created, error } = await ctx.supabase
      .from('webhook_endpoints')
      .insert({
        account_id: ctx.accountId,
        created_by: ctx.userId,
        url: urlCheck.url,
        secret: encrypt(secret),
        events,
      })
      .select(WEBHOOK_PUBLIC_COLUMNS)
      .single();

    if (error || !created) {
      console.error('[POST /api/account/webhooks] insert error:', error);
      return NextResponse.json(
        { error: t('common.insertFailed') },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        webhook: serializeWebhookEndpoint(created as Record<string, unknown>),
        secret,
      },
      { status: 201 },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
