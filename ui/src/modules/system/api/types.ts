import type { PageParams } from "@/shared/api/types";

export type UserStatus = "ACTIVE" | "DISABLED";
export type Gender = "MALE" | "FEMALE" | "UNKNOWN";
export type DeptType = "REGION" | "DEPARTMENT";
export type MenuType = "DIRECTORY" | "MENU" | "BUTTON" | "LINK";
export type JobStatus = "WAITING" | "ACTIVE" | "COMPLETED" | "FAILED" | "DELAYED";
export type DataScope = "ALL" | "DEPT_AND_CHILDREN" | "DEPT" | "SELF" | "CUSTOM";

export interface RolePageParams extends PageParams {
  code?: string;
  name?: string;
}

export interface RoleInfo extends Record<string, unknown> {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  sort?: number;
  isSystem?: boolean;
  dataScope?: DataScope;
  deptIds?: string[];
  roleDepts?: Array<{ deptId: string; dept?: DeptInfo }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface AccountPageParams extends PageParams {
  username?: string;
  nickname?: string;
  phone?: string;
  status?: UserStatus | "";
  deptId?: string;
}

export interface AccountInfo extends Record<string, unknown> {
  id: string;
  username: string;
  nickname: string;
  personnelNo?: string | null;
  idCard?: string | null;
  gender?: Gender | null;
  remark?: string | null;
  email?: string | null;
  phone?: string | null;
  avatar?: string | null;
  status: UserStatus;
  deptId?: string | null;
  dept?: DeptInfo | null;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string | null;
  lastLoginFailedAt?: string | null;
  loginFailedCount?: number;
  lockedUntil?: string | null;
  passwordResetAt?: string | null;
  userRoles?: Array<{ roleId: string; role?: RoleInfo }>;
  roleIds?: string[];
  password?: string;
}

export interface MenuInfo extends Record<string, unknown> {
  id: string;
  parentId?: string | null;
  type: MenuType;
  title: string;
  name?: string | null;
  path?: string | null;
  component?: string | null;
  permission?: string | null;
  icon?: string | null;
  sort?: number;
  hidden?: boolean;
  external?: boolean;
  children?: MenuInfo[];
}

export interface DeptInfo extends Record<string, unknown> {
  id: string;
  parentId?: string | null;
  name: string;
  type?: DeptType;
  sort?: number;
  enabled?: boolean;
  children?: DeptInfo[];
}

export interface DictItemInfo extends Record<string, unknown> {
  id: string;
  label: string;
  value: string;
  color?: string | null;
  sort?: number;
  enabled?: boolean;
}

export interface DictInfo extends Record<string, unknown> {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  enabled?: boolean;
  items?: DictItemInfo[];
}

export interface ConfigInfo extends Record<string, unknown> {
  id: string;
  code: string;
  name: string;
  value: unknown;
  description?: string | null;
}

export interface AccountSecurityPolicy extends Record<string, unknown> {
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumber: boolean;
  passwordRequireSymbol: boolean;
  loginMaxFailures: number;
  loginLockMinutes: number;
  failureWindowMinutes: number;
}

export interface LogInfo extends Record<string, unknown> {
  id: string;
  type: string;
  module?: string | null;
  action?: string | null;
  method?: string | null;
  path?: string | null;
  statusCode?: number | null;
  durationMs?: number | null;
  message?: string | null;
  request?: unknown;
  response?: unknown;
  traceId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  userId?: string | null;
  username?: string;
  nickname?: string;
  createdAt?: string;
}

export interface FileInfo extends Record<string, unknown> {
  id: string;
  name: string;
  path: string;
  mimeType: string;
  size: string | number;
  publicUrl?: string | null;
  createdAt?: string;
}

export interface OnlineUserInfo extends Record<string, unknown> {
  sessionId: string;
  userId: string;
  username: string;
  nickname: string;
  roles?: Array<{ id: string; code: string; name: string }>;
  ip?: string | null;
  userAgent?: string | null;
  loginAt?: string;
  lastUsedAt?: string | null;
  expiresAt?: string;
}

export interface ComponentHealth extends Record<string, unknown> {
  status: "up" | "down" | "skipped";
  message?: string;
  latencyMs?: number;
}

export interface HealthInfo extends Record<string, unknown> {
  status: "up" | "down";
  checkedAt: string;
  app: {
    status: "up";
    name?: string;
    uptimeSeconds: number;
  };
  postgres: ComponentHealth;
  redis: ComponentHealth;
  minio: ComponentHealth;
}

export interface CachePrefixInfo extends Record<string, unknown> {
  key: string;
  label: string;
  pattern: string;
  count: number;
  clearable: boolean;
}

export interface CacheInfo extends Record<string, unknown> {
  redis: {
    status: "up" | "down";
    dbSize: number;
    usedMemory?: string;
    connectedClients?: string;
    uptimeInSeconds?: string;
  };
  prefixes: CachePrefixInfo[];
}

export interface JobInfo extends Record<string, unknown> {
  id: string;
  queue: string;
  name: string;
  bullJobId?: string | null;
  payload: unknown;
  status: JobStatus;
  attempts: number;
  lastError?: string | null;
  runAt?: string | null;
  finishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
