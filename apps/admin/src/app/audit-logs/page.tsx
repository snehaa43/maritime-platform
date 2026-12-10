'use client';

import { AdminShell } from '../../components/admin-shell';
import { AuditLogViewer } from '../../components/audit-log-viewer';

export default function AdminAuditLogsPage() {
  return <AdminShell activePath="/audit-logs">{() => <AuditLogViewer />}</AdminShell>;
}
