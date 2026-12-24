export interface AuthUser {
  id: string;
  username: string;
  sessionId?: string;
  roles: string[];
  permissions: string[];
}
