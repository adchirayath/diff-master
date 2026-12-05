export type UserRole = 'admin' | 'member' | 'viewer';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export function formatUserLabel(user: User, includeRole = false): string {
  const base = `${user.name} <${user.email}>`;
  return includeRole ? `${base} [${user.role}]` : base;
}

export function getActiveUsers(users: User[], role?: UserRole): User[] {
  return users.filter((u) => u.isActive && (!role || u.role === role));
}
