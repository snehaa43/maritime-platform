import { type PrismaClient, UserRole } from './generated/prisma/client';

export interface RoleSeedDefinition {
  name: UserRole;
  description: string;
  isAdminRole: boolean;
  permissions: ReadonlyArray<readonly [action: string, resource: string, description: string]>;
}

export const ROLE_SEED_DEFINITIONS: readonly RoleSeedDefinition[] = [
  {
    name: UserRole.APPLICANT,
    description: 'Seafarer, cadet, or maritime student',
    isAdminRole: false,
    permissions: [
      ['read', 'auth:self', 'Read own account and active sessions'],
      ['update', 'auth:self', 'Link identifier, set password, or sign out own sessions'],
      ['read', 'applicant:portal', 'Access applicant portal routes'],
    ],
  },
  {
    name: UserRole.RECRUITER,
    description: 'Recruiter belonging to a maritime company',
    isAdminRole: false,
    permissions: [
      ['read', 'auth:self', 'Read own account and active sessions'],
      ['update', 'auth:self', 'Link identifier, set password, or sign out own sessions'],
      ['read', 'recruiter:portal', 'Access recruiter portal routes'],
    ],
  },
  {
    name: UserRole.COMPANY_ADMIN,
    description: 'Owner of a company account',
    isAdminRole: false,
    permissions: [
      ['read', 'auth:self', 'Read own account and active sessions'],
      ['update', 'auth:self', 'Link identifier, set password, or sign out own sessions'],
      ['read', 'recruiter:portal', 'Access recruiter portal routes'],
      ['manage', 'company:members', 'Manage company recruiter seats'],
    ],
  },
  {
    name: UserRole.SUPER_ADMIN,
    description: 'Full platform super administrator',
    isAdminRole: true,
    permissions: [
      ['read', 'auth:self', 'Read own account and active sessions'],
      ['update', 'auth:self', 'Link identifier, set password, or sign out own sessions'],
      ['read', 'admin:dashboard', 'Access admin portal summary'],
      ['manage', 'admin:invites', 'Create and revoke admin invitations'],
      ['manage', 'admin:accounts', 'Suspend, reactivate, and force sign-out of user accounts'],
      ['manage', 'admin:mfa', 'Reset MFA for another administrator'],
      ['read', 'admin:audit', 'Read append-only audit logs'],
      ['manage', 'admin:plans', 'Manage subscription plans and top-up packs'],
      ['manage', 'admin:settings', 'Manage platform settings'],
      ['read', 'admin:finance', 'Read plans, payments, and revenue reports'],
      ['manage', 'admin:verification', 'Verify or reject companies and documents'],
      ['manage', 'admin:support', 'Perform support user actions'],
    ],
  },
  {
    name: UserRole.VERIFICATION_OFFICER,
    description: 'Verification queue officer for companies and documents',
    isAdminRole: true,
    permissions: [
      ['read', 'auth:self', 'Read own account and active sessions'],
      ['update', 'auth:self', 'Link identifier, set password, or sign out own sessions'],
      ['read', 'admin:dashboard', 'Access admin portal summary'],
      ['manage', 'admin:verification', 'Verify or reject companies and documents'],
    ],
  },
  {
    name: UserRole.SUPPORT_AGENT,
    description: 'Customer support agent',
    isAdminRole: true,
    permissions: [
      ['read', 'auth:self', 'Read own account and active sessions'],
      ['update', 'auth:self', 'Link identifier, set password, or sign out own sessions'],
      ['read', 'admin:dashboard', 'Access admin portal summary'],
      ['manage', 'admin:support', 'Perform support user actions'],
      ['read', 'admin:audit', 'Read append-only audit logs'],
    ],
  },
  {
    name: UserRole.FINANCE,
    description: 'Read-only finance and revenue analyst',
    isAdminRole: true,
    permissions: [
      ['read', 'auth:self', 'Read own account and active sessions'],
      ['update', 'auth:self', 'Link identifier, set password, or sign out own sessions'],
      ['read', 'admin:dashboard', 'Access admin portal summary'],
      ['read', 'admin:finance', 'Read plans, payments, and revenue reports'],
    ],
  },
];

/**
 * Idempotently seeds all PRD roles, policy permissions, and role-permission mappings in batched queries.
 */
export async function seedRbac(prisma: PrismaClient): Promise<void> {
  await prisma.role.createMany({
    data: ROLE_SEED_DEFINITIONS.map((r) => ({
      name: r.name,
      description: r.description,
      isAdminRole: r.isAdminRole,
    })),
    skipDuplicates: true,
  });

  const uniquePermissions = new Map<
    string,
    { action: string; resource: string; description: string }
  >();
  for (const roleDef of ROLE_SEED_DEFINITIONS) {
    for (const [action, resource, description] of roleDef.permissions) {
      uniquePermissions.set(`${action}:${resource}`, { action, resource, description });
    }
  }

  await prisma.permission.createMany({
    data: [...uniquePermissions.values()],
    skipDuplicates: true,
  });

  const [roles, permissions] = await Promise.all([
    prisma.role.findMany(),
    prisma.permission.findMany(),
  ]);

  const roleIdByName = new Map(roles.map((r) => [r.name, r.id]));
  const permIdByKey = new Map(permissions.map((p) => [`${p.action}:${p.resource}`, p.id]));

  const links: Array<{ roleId: string; permissionId: string }> = [];
  for (const roleDef of ROLE_SEED_DEFINITIONS) {
    const roleId = roleIdByName.get(roleDef.name);
    if (!roleId) continue;
    for (const [action, resource] of roleDef.permissions) {
      const permissionId = permIdByKey.get(`${action}:${resource}`);
      if (permissionId) {
        links.push({ roleId, permissionId });
      }
    }
  }

  if (links.length > 0) {
    await prisma.rolePermission.createMany({
      data: links,
      skipDuplicates: true,
    });
  }
}
