'use client';

import { AdminShell } from '../../components/admin-shell';
import { UsersDirectory } from '../../components/users-directory';

export default function AdminUsersPage() {
  return <AdminShell activePath="/users">{() => <UsersDirectory />}</AdminShell>;
}
