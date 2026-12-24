export enum UserStatus {
  ACTIVE = "ACTIVE",
  DISABLED = "DISABLED",
}

export enum MiniAppUserStatus {
  ACTIVE = "ACTIVE",
  DISABLED = "DISABLED",
}

export enum MenuType {
  DIRECTORY = "DIRECTORY",
  MENU = "MENU",
  BUTTON = "BUTTON",
  LINK = "LINK",
}

export enum LogType {
  LOGIN = "LOGIN",
  OPERATION = "OPERATION",
  SYSTEM = "SYSTEM",
}

export enum NoticeStatus {
  DRAFT = "DRAFT",
  PUBLISHED = "PUBLISHED",
}

export enum MessageStatus {
  UNREAD = "UNREAD",
  READ = "READ",
}

export enum StorageDriver {
  LOCAL = "LOCAL",
  S3 = "S3",
}

export enum JobStatus {
  WAITING = "WAITING",
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  DELAYED = "DELAYED",
}

export enum DataScope {
  ALL = "ALL",
  DEPT_AND_CHILDREN = "DEPT_AND_CHILDREN",
  DEPT = "DEPT",
  SELF = "SELF",
  CUSTOM = "CUSTOM",
}

export enum Gender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  UNKNOWN = "UNKNOWN",
}

export enum DeptType {
  REGION = "REGION",
  DEPARTMENT = "DEPARTMENT",
}
