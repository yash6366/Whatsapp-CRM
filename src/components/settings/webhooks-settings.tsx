'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Copy, Loader2, Plus, Trash2, Webhook } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RequireRole } from '@/components/auth/require-role';
import { WEBHOOK_EVENTS, type WebhookEvent } from '@/lib/webhooks/events';
import type { ApiWebhookEndpoint } from '@/lib/webhooks/endpoints';

export function WebhooksSettings() {
  const [webhooks, setWebhooks] = useState<ApiWebhookEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<WebhookEvent[]>([
    ...WEBHOOK_EVENTS,
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiWebhookEndpoint | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/account/webhooks', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.webhooks)) {
        setWebhooks(data.webhooks);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleEvent = (ev: WebhookEvent) => {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((item) => item !== ev) : [...prev, ev],
    );
  };

  const handleCreate = async () => {
    if (!url.trim() || selectedEvents.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/account/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), events: selectedEvents }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? 'Failed to add webhook endpoint');
        return;
      }
      setCreateOpen(false);
      setUrl('');
      setSelectedEvents([...WEBHOOK_EVENTS]);
      setRevealedSecret(data.secret ?? null);
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (endpoint: ApiWebhookEndpoint, next: boolean) => {
    const res = await fetch(`/api/account/webhooks/${endpoint.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: next }),
    });
    if (!res.ok) {
      toast.error('Failed to update webhook endpoint');
      return;
    }
    await load();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    const res = await fetch(`/api/account/webhooks/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      toast.error('Failed to delete webhook endpoint');
      return;
    }
    toast.success('Webhook endpoint deleted');
    await load();
  };

  return (
    <div className="mt-8 border-t border-border pt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Outbound Webhooks
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Receive signed HTTP POST notifications (<code className="text-xs">X-Wacrm-Signature</code>) when messages or conversations change.
          </p>
        </div>
        <RequireRole min="admin">
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1 h-4 w-4" />
            Add endpoint
          </Button>
        </RequireRole>
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading webhook endpoints…
            </div>
          ) : webhooks.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <Webhook className="mb-2 h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm font-medium text-foreground">
                No webhook endpoints configured
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Add an HTTPS endpoint to stream inbound messages, delivery statuses, and new conversations to your backend.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {webhooks.map((wh) => (
                <div
                  key={wh.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-mono text-xs font-medium text-foreground">
                        {wh.url}
                      </span>
                      {wh.failure_count > 0 && (
                        <Badge variant="outline" className="text-[11px] text-amber-500">
                          {wh.failure_count} failures
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {wh.events.map((ev) => (
                        <Badge key={ev} variant="secondary" className="text-[11px]">
                          {ev}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <RequireRole min="admin">
                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <Switch
                        checked={wh.is_active}
                        onCheckedChange={(checked) =>
                          void handleToggleActive(wh, checked)
                        }
                        aria-label={`Toggle ${wh.url}`}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setDeleteTarget(wh)}
                        aria-label={`Delete ${wh.url}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </RequireRole>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add webhook endpoint</DialogTitle>
            <DialogDescription>
              Must be a public HTTPS URL. A signing secret will be generated once.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="webhook-url">Endpoint URL</Label>
              <Input
                id="webhook-url"
                type="url"
                placeholder="https://example.com/webhooks/wacrm"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Subscribed events</Label>
              <div className="space-y-2">
                {WEBHOOK_EVENTS.map((ev) => (
                  <label
                    key={ev}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={selectedEvents.includes(ev)}
                      onCheckedChange={() => toggleEvent(ev)}
                    />
                    <span className="font-mono text-xs">{ev}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setCreateOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleCreate()}
              disabled={submitting || !url.trim() || selectedEvents.length === 0}
            >
              {submitting && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              Create endpoint
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={revealedSecret !== null}
        onOpenChange={(open) => !open && setRevealedSecret(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Signing secret</DialogTitle>
            <DialogDescription>
              Copy this secret now to verify <code className="text-xs">X-Wacrm-Signature</code> headers. It will not be shown again.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-md border border-border bg-muted p-2.5">
            <code className="flex-1 break-all text-xs">{revealedSecret}</code>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => {
                if (revealedSecret) {
                  void navigator.clipboard.writeText(revealedSecret);
                  toast.success('Copied signing secret');
                }
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setRevealedSecret(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete webhook endpoint</AlertDialogTitle>
            <AlertDialogDescription>
              Stop sending events to {deleteTarget?.url}? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void confirmDelete()}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
