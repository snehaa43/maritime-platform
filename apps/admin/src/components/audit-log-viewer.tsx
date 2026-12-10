'use client';

import { type FormEvent, useCallback, useEffect, useState } from 'react';
import type { AdminAuditLogItem, PaginationMeta } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card, TextField } from '@maritime/ui';
import { ADMIN_COPY } from '../copy/admin';
import { createAdminApiClient, formatApiErrorMessage } from '../lib/admin-client';

export function AuditLogViewer() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [resource, setResource] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminAuditLogItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadLogs = useCallback(
    async (
      nextPage: number,
      filters: { search: string; action: string; resource: string; from: string; to: string },
    ) => {
      setErrorMessage(null);
      try {
        const client = createAdminApiClient();
        const res = await client.adminListAuditLogs({
          page: nextPage,
          limit: 20,
          ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
          ...(filters.action.trim() ? { action: filters.action.trim() } : {}),
          ...(filters.resource.trim() ? { resource: filters.resource.trim() } : {}),
          ...(filters.from ? { from: filters.from } : {}),
          ...(filters.to ? { to: filters.to } : {}),
        });
        setItems(res.data.items);
        setPagination(res.data.pagination);
        setPage(res.data.pagination.page);
      } catch (error) {
        setErrorMessage(formatApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    const client = createAdminApiClient();
    client
      .adminListAuditLogs({ page: 1, limit: 20 })
      .then((res) => {
        if (!cancelled) {
          setItems(res.data.items);
          setPagination(res.data.pagination);
          setPage(res.data.pagination.page);
        }
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(formatApiErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setIsLoading(true);
    void loadLogs(1, { search, action, resource, from, to });
  }

  return (
    <Card title={ADMIN_COPY.auditLogs.pageTitle} subtitle={ADMIN_COPY.auditLogs.subtitle}>
      <form
        onSubmit={handleSubmit}
        className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3"
      >
        <TextField
          name="search"
          label="Search"
          placeholder={ADMIN_COPY.auditLogs.searchPlaceholder}
          value={search}
          onChange={setSearch}
        />
        <TextField
          name="action"
          label={ADMIN_COPY.auditLogs.actionLabel}
          value={action}
          onChange={setAction}
        />
        <TextField
          name="resource"
          label={ADMIN_COPY.auditLogs.resourceLabel}
          value={resource}
          onChange={setResource}
        />
        <TextField
          name="from"
          type="date"
          label={ADMIN_COPY.auditLogs.fromLabel}
          value={from}
          onChange={setFrom}
        />
        <TextField
          name="to"
          type="date"
          label={ADMIN_COPY.auditLogs.toLabel}
          value={to}
          onChange={setTo}
        />
        <div className="flex items-end">
          <Button type="submit" size="lg" className="w-full">
            {ADMIN_COPY.auditLogs.applyFiltersButton}
          </Button>
        </div>
      </form>

      {errorMessage ? (
        <AlertBanner tone="error" className="mb-4">
          {errorMessage}
        </AlertBanner>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-[#64748B]">...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#64748B]">{ADMIN_COPY.auditLogs.emptyMessage}</p>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-2.5 text-xs">
            {items.map((log) => (
              <li key={log.id} className="space-y-1.5 rounded-xl border border-slate-200 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="navy">{log.action}</Badge>
                    <Badge tone="neutral">{log.resource}</Badge>
                    {log.actorRole ? <Badge tone="amber">{log.actorRole}</Badge> : null}
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">{log.createdAt}</span>
                </div>
                <p className="text-[#475569]">
                  Actor:{' '}
                  <strong className="text-[#0F172A]">
                    {log.actorEmail ?? log.actorUserId ?? 'system'}
                  </strong>
                  {' · '}Target: <span className="font-mono">{log.targetId ?? '—'}</span>
                  {' · '}IP: <span className="font-mono">{log.ipAddress ?? '—'}</span>
                </p>
                {log.beforeData || log.afterData ? (
                  <pre className="overflow-x-auto rounded bg-slate-50 p-2 font-mono text-[11px] text-[#334155]">
                    {JSON.stringify({ before: log.beforeData, after: log.afterData })}
                  </pre>
                ) : null}
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-[#64748B]">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="md"
                variant="secondary"
                isDisabled={page <= 1}
                onPress={() => {
                  setIsLoading(true);
                  void loadLogs(page - 1, { search, action, resource, from, to });
                }}
              >
                {ADMIN_COPY.pagination.previousButton}
              </Button>
              <Button
                type="button"
                size="md"
                variant="secondary"
                isDisabled={page >= pagination.totalPages}
                onPress={() => {
                  setIsLoading(true);
                  void loadLogs(page + 1, { search, action, resource, from, to });
                }}
              >
                {ADMIN_COPY.pagination.nextButton}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
