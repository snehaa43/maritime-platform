'use client';

import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import type { AdminUserListItem, PaginationMeta } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card, SelectField, TextField } from '@maritime/ui';
import { ADMIN_COPY } from '../copy/admin';
import { createAdminApiClient, formatApiErrorMessage } from '../lib/admin-client';

const ROLE_OPTIONS = [
  { value: '', label: ADMIN_COPY.users.allOption },
  { value: 'APPLICANT', label: 'APPLICANT' },
  { value: 'RECRUITER', label: 'RECRUITER' },
  { value: 'COMPANY_ADMIN', label: 'COMPANY_ADMIN' },
  { value: 'SUPER_ADMIN', label: 'SUPER_ADMIN' },
  { value: 'VERIFICATION_OFFICER', label: 'VERIFICATION_OFFICER' },
  { value: 'SUPPORT_AGENT', label: 'SUPPORT_AGENT' },
  { value: 'FINANCE', label: 'FINANCE' },
];

const STATUS_OPTIONS = [
  { value: '', label: ADMIN_COPY.users.allOption },
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'SUSPENDED', label: 'SUSPENDED' },
];

export function UsersDirectory() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminUserListItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadUsers = useCallback(
    async (nextPage: number, filters: { search: string; role: string; status: string }) => {
      setErrorMessage(null);
      try {
        const client = createAdminApiClient();
        const res = await client.adminListUsers({
          page: nextPage,
          limit: 20,
          ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
          ...(filters.role ? { role: filters.role } : {}),
          ...(filters.status ? { status: filters.status } : {}),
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
      .adminListUsers({ page: 1, limit: 20 })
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

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setIsLoading(true);
    void loadUsers(1, { search, role, status });
  }

  return (
    <Card title={ADMIN_COPY.users.pageTitle} subtitle={ADMIN_COPY.users.subtitle}>
      <form
        onSubmit={handleFilterSubmit}
        className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-4 md:items-end"
      >
        <TextField
          name="search"
          label="Search"
          placeholder={ADMIN_COPY.users.searchPlaceholder}
          value={search}
          onChange={setSearch}
        />
        <SelectField
          name="role"
          label={ADMIN_COPY.users.roleFilterLabel}
          value={role}
          onChange={setRole}
          options={ROLE_OPTIONS}
        />
        <SelectField
          name="status"
          label={ADMIN_COPY.users.statusFilterLabel}
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
        />
        <Button type="submit" size="lg">
          {ADMIN_COPY.users.applyFiltersButton}
        </Button>
      </form>

      {errorMessage ? (
        <AlertBanner tone="error" className="mb-4">
          {errorMessage}
        </AlertBanner>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-[#64748B]">...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-[#64748B]">{ADMIN_COPY.users.emptyMessage}</p>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[#64748B]">
                  <th className="py-2 pr-3 font-semibold">Identifier</th>
                  <th className="py-2 pr-3 font-semibold">Name</th>
                  <th className="py-2 pr-3 font-semibold">Role</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 font-semibold">MFA</th>
                  <th className="py-2 text-right font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-3 font-medium text-[#0F172A]">
                      {u.email ?? u.phone ?? u.id}
                    </td>
                    <td className="py-2.5 pr-3 text-[#475569]">{u.applicantName ?? '—'}</td>
                    <td className="py-2.5 pr-3">
                      <Badge tone="navy">{u.role}</Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>{u.status}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-[#475569]">
                      {u.totpEnabled ? 'TOTP Active' : '—'}
                    </td>
                    <td className="py-2.5 text-right">
                      <Link
                        href={`/users/${u.id}`}
                        className="font-semibold text-[#0B2545] underline underline-offset-2"
                      >
                        {ADMIN_COPY.users.viewDetailLink}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
                  void loadUsers(page - 1, { search, role, status });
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
                  void loadUsers(page + 1, { search, role, status });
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
