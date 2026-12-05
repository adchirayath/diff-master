export interface User {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
}

export function formatUserLabel(user: User): string {
  return `${user.name} <${user.email}>`;
}

export function getActiveUsers(users: User[]): User[] {
  return users.filter((u) => u.isActive);
}
