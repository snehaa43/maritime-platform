'use client';

import { AdminShell } from '../../components/admin-shell';
import { CompaniesDirectory } from '../../components/companies-directory';

export default function AdminCompaniesPage() {
  return <AdminShell activePath="/companies">{() => <CompaniesDirectory />}</AdminShell>;
}
