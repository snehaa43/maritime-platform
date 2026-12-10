'use client';

import { AdminShell } from '../../components/admin-shell';
import { VerificationQueue } from '../../components/verification-queue';

export default function AdminVerificationPage() {
  return <AdminShell activePath="/verification">{() => <VerificationQueue />}</AdminShell>;
}
