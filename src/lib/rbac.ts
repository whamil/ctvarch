export type RoleType = 'ADMIN' | 'EDITOR' | 'VIEWER';

export function hasRole(userRole: RoleType, requiredRole: RoleType): boolean {
  const hierarchy: Record<RoleType, number> = {
    VIEWER: 1,
    EDITOR: 2,
    ADMIN: 3,
  };
  return hierarchy[userRole] >= hierarchy[requiredRole];
}

export function canIngestEvent(role: RoleType): boolean {
  return hasRole(role, 'EDITOR');
}

export function canAccessAdmin(role: RoleType): boolean {
  return hasRole(role, 'ADMIN');
}

export function isReadOnly(role: RoleType): boolean {
  return role === 'VIEWER';
}
