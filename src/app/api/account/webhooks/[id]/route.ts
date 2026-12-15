import { NextResponse } from 'next/server';

import { requireRole, toErrorResponse } from '@/lib/auth/account';
import { isUuid } from '@/lib/api/v1/pagination';
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from '@/lib/rate-limit';
import { normalizeEvents } from '@/lib/webhooks/events';
import {
  WEBHOOK_PUBLIC_COLUMNS,
  checkWebhookUrl,
  serializeWebhookEndpoint,
} from '@/lib/webhooks/endpoints';
import { isDeliverableUrl } from '@/lib/webhooks/ssrf';
import { getT } from '@/lib/i18n/translate';

const t = getT('Api');

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const ctx = await requireRole('admin');
    const limit = checkRateLimit(
      `admin:webhookUpdate:${ctx.userId}`,
      RATE_LIMITS.adminAction,
    );
    if (!limit.success) return rateLimitResponse(limit);

    const { id } = await params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: t('common.notFound') }, { status: 404 });
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: t('common.invalidJson') }, { status: 400 });
    }

    const patch: Record<string, unknown> = {};
    if (body.url !== undefined) {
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
      patch.url = urlCheck.url;
    }

    if (body.events !== undefined) {
      const events = normalizeEvents(body.events);
      if (!events) {
        return NextResponse.json(
          { error: 'Select at least one valid webhook event' },
          { status: 400 },
        );
      }
      patch.events = events;
    }

    if (body.is_active !== undefined) {
      if (typeof body.is_active !== 'boolean') {
        return NextResponse.json(
          { error: t('common.invalidRequestBody') },
          { status: 400 },
        );
      }
      patch.is_active = body.is_active;
      if (body.is_active) {
        patch.failure_count = 0;
      }
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { error: t('common.invalidRequestBody') },
        { status: 400 },
      );
    }

    const { data, error } = await ctx.supabase
      .from('webhook_endpoints')
      .update(patch)
      .eq('id', id)
      .eq('account_id', ctx.accountId)
      .select(WEBHOOK_PUBLIC_COLUMNS)
      .maybeSingle();

    if (error) {
      console.error('[PATCH /api/account/webhooks/[id]] error:', error);
      return NextResponse.json(
        { error: t('common.internalServerError') },
        { status: 500 },
      );
    }
    if (!data) {
      return NextResponse.json({ error: t('common.notFound') }, { status: 404 });
    }

    return NextResponse.json({
      webhook: serializeWebhookEndpoint(data as Record<string, unknown>),
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const ctx = await requireRole('admin');
    const limit = checkRateLimit(
      `admin:webhookDelete:${ctx.userId}`,
      RATE_LIMITS.adminAction,
    );
    if (!limit.success) return rateLimitResponse(limit);

    const { id } = await params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: t('common.notFound') }, { status: 404 });
    }

    const { data, error } = await ctx.supabase
      .from('webhook_endpoints')
      .delete()
      .eq('id', id)
      .eq('account_id', ctx.accountId)
      .select('id');

    if (error) {
      console.error('[DELETE /api/account/webhooks/[id]] error:', error);
      return NextResponse.json(
        { error: t('common.internalServerError') },
        { status: 500 },
      );
    }
    if (!data || data.length === 0) {
      return NextResponse.json({ error: t('common.notFound') }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
