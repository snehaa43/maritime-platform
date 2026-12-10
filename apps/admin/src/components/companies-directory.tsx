'use client';

import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import type { AdminCompanyItem, PaginationMeta } from '@maritime/contracts';
import { AlertBanner, Badge, Button, Card, SelectField, TextField } from '@maritime/ui';
import { ADMIN_COPY } from '../copy/admin';
import { createAdminApiClient, formatApiErrorMessage } from '../lib/admin-client';

const STATUS_OPTIONS = [
  { value: '', label: ADMIN_COPY.companies.allOption },
  { value: 'PENDING', label: 'PENDING' },
  { value: 'VERIFIED', label: 'VERIFIED' },
  { value: 'REJECTED', label: 'REJECTED' },
];

export function CompaniesDirectory() {
  const [search, setSearch] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminCompanyItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadCompanies = useCallback(
    async (nextPage: number, filters: { search: string; verificationStatus: string }) => {
      setErrorMessage(null);
      try {
        const client = createAdminApiClient();
        const res = await client.adminListCompanies({
          page: nextPage,
          limit: 20,
          ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
          ...(filters.verificationStatus ? { verificationStatus: filters.verificationStatus } : {}),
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
      .adminListCompanies({ page: 1, limit: 20 })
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
    void loadCompanies(1, { search, verificationStatus });
  }

  return (
    <Card title={ADMIN_COPY.companies.pageTitle} subtitle={ADMIN_COPY.companies.subtitle}>
      <form
        onSubmit={handleSubmit}
        className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3 md:items-end"
      >
        <TextField
          name="search"
          label="Search"
          placeholder={ADMIN_COPY.companies.searchPlaceholder}
          value={search}
          onChange={setSearch}
        />
        <SelectField
          name="verificationStatus"
          label={ADMIN_COPY.companies.statusFilterLabel}
          value={verificationStatus}
          onChange={setVerificationStatus}
          options={STATUS_OPTIONS}
        />
        <Button type="submit" size="lg">
          {ADMIN_COPY.companies.applyFiltersButton}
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
        <p className="text-sm text-[#64748B]">{ADMIN_COPY.companies.emptyMessage}</p>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[#64748B]">
                  <th className="py-2 pr-3 font-semibold">Legal Name</th>
                  <th className="py-2 pr-3 font-semibold">Reg. Number</th>
                  <th className="py-2 pr-3 font-semibold">Business Email</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-3 font-medium text-[#0F172A]">{c.legalName}</td>
                    <td className="py-2.5 pr-3 font-mono text-[#475569]">{c.registrationNumber}</td>
                    <td className="py-2.5 pr-3 text-[#475569]">{c.businessEmail}</td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        tone={
                          c.verificationStatus === 'VERIFIED'
                            ? 'success'
                            : c.verificationStatus === 'REJECTED'
                              ? 'danger'
                              : 'amber'
                        }
                      >
                        {c.verificationStatus}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      <Link
                        href={`/companies/${c.id}`}
                        className="font-semibold text-[#0B2545] underline underline-offset-2"
                      >
                        {ADMIN_COPY.companies.viewDetailLink}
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
                  void loadCompanies(page - 1, { search, verificationStatus });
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
                  void loadCompanies(page + 1, { search, verificationStatus });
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
