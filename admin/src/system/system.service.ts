import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { AccountSecurityService } from "../auth/account-security.service";
import type { AuthUser } from "../auth/types/auth-user";
import type { PageQueryDto } from "../core/dto/page-query.dto";
import { DataScope, DeptType, LogType, UserStatus } from "../prisma/enums";
import { PrismaService } from "../prisma/prisma.service";
import { DataScopeService } from "./data-scope.service";
import {
  CreateDeptDto,
  CreateDictDto,
  CreateDictItemDto,
  CreateMenuDto,
  CreateRoleDto,
  CreateUserDto,
  PatchMenuDto,
  PatchRoleDto,
  UpdateDeptDto,
  UpdateUserDto,
} from "./dto/system.dto";

type SoftDeleteModel = "user" | "role" | "menu" | "dept";

@Injectable()
export class SystemService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountSecurity: AccountSecurityService,
    private readonly dataScope: DataScopeService,
  ) {}

  async pageUsers(query: PageQueryDto, operator: AuthUser) {
    const dataScopeWhere = await this.dataScope.userWhere(operator);
    const deptWhere: Prisma.UserWhereInput[] = query.deptId
      ? [
          {
            deptId: {
              in: [query.deptId, ...(await this.deptDescendantIds(query.deptId))],
            },
          },
        ]
      : [];
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      username: query.username ? { contains: query.username, mode: "insensitive" } : undefined,
      nickname: query.nickname ? { contains: query.nickname, mode: "insensitive" } : undefined,
      phone: query.phone ? { contains: query.phone, mode: "insensitive" } : undefined,
      status: query.status,
      AND: [...dataScopeWhere, ...deptWhere],
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: "desc" },
        include: { dept: true, userRoles: { include: { role: true } } },
      }),
      this.prisma.user.count({ where }),
    ]);
    return this.page(
      items.map(({ passwordHash, ...user }) => {
        void passwordHash;
        return user;
      }),
      total,
      query,
    );
  }

  async user(id: string, operator: AuthUser) {
    await this.dataScope.ensureUserAccess(operator, id);
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        ...this.safeUserDetailSelect(),
      },
    });
  }

  async userDeptTree(operator: AuthUser) {
    const allowedDeptIds = await this.dataScope.allowedDeptIds(operator);
    const items = await this.prisma.dept.findMany({
      where: {
        deletedAt: null,
        id: allowedDeptIds === null ? undefined : { in: allowedDeptIds },
      },
      orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
    });
    return this.toTree(items);
  }

  userRoleOptions() {
    return this.prisma.role.findMany({
      where: { deletedAt: null },
      select: { id: true, code: true, name: true },
      orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
    });
  }

  async createUser(dto: CreateUserDto, operator: AuthUser) {
    this.ensurePermissionForRoleAssignment(operator, dto.roleIds);
    await this.accountSecurity.validatePassword(dto.password);
    await this.dataScope.ensureDeptAccess(operator, dto.deptId);
    await this.ensureUserDepartment(dto.deptId);
    return this.prisma.user.create({
      data: {
        username: dto.phone,
        nickname: dto.nickname,
        email: dto.email,
        phone: dto.phone,
        idCard: dto.idCard,
        gender: dto.gender,
        remark: dto.remark,
        personnelNo: await this.generatePersonnelNo(),
        avatar: dto.avatar,
        status: dto.status ?? UserStatus.ACTIVE,
        deptId: dto.deptId,
        passwordHash: await bcrypt.hash(dto.password, 12),
        userRoles: dto.roleIds?.length
          ? { create: this.uniqueIds(dto.roleIds).map((roleId) => ({ roleId })) }
          : undefined,
      },
      select: this.safeUserDetailSelect(),
    });
  }

  /** 系统自动生成随机 8 位人员编号，生成后不可修改 */
  private async generatePersonnelNo() {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candidate = String(randomInt(10000000, 100000000));
      const exists = await this.prisma.user.findUnique({
        where: { personnelNo: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
    }
    throw new BadRequestException("人员编号生成失败，请重试");
  }

  async updateUser(id: string, dto: UpdateUserDto, operator: AuthUser) {
    const { roleIds, ...profile } = dto;
    const hasProfileChanges = Object.values(profile).some((value) => value !== undefined);
    if (hasProfileChanges) {
      this.ensurePermission(operator, "system:user:update");
    }
    this.ensurePermissionForRoleAssignment(operator, roleIds);
    if (!hasProfileChanges && roleIds === undefined) {
      throw new BadRequestException("No user fields to update");
    }

    await this.dataScope.ensureUserAccess(operator, id);
    await this.dataScope.ensureDeptAccess(operator, dto.deptId);
    if (dto.deptId !== undefined) {
      await this.ensureUserDepartment(dto.deptId);
    }
    const normalizedRoleIds = roleIds === undefined ? undefined : this.uniqueIds(roleIds);
    return this.prisma.$transaction(async (tx) => {
      if (hasProfileChanges) {
        // personnelNo 不可修改，此处不接收该字段
        await tx.user.update({
          where: { id },
          data: {
            nickname: dto.nickname,
            email: dto.email,
            phone: dto.phone,
            username: dto.phone,
            idCard: dto.idCard,
            gender: dto.gender,
            remark: dto.remark,
            avatar: dto.avatar,
            status: dto.status,
            deptId: this.nullable(dto.deptId),
          },
        });
      }

      if (normalizedRoleIds !== undefined) {
        await tx.userRole.deleteMany({ where: { userId: id } });
        if (normalizedRoleIds.length) {
          await tx.userRole.createMany({
            data: normalizedRoleIds.map((roleId) => ({ userId: id, roleId })),
          });
        }
      }

      return tx.user.findUnique({
        where: { id },
        select: this.safeUserDetailSelect(),
      });
    });
  }

  async resetUserPassword(userId: string, password: string, operator: AuthUser) {
    await this.dataScope.ensureUserAccess(operator, userId);
    await this.accountSecurity.validatePassword(password);
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: await bcrypt.hash(password, 12),
        passwordResetAt: new Date(),
      },
      select: this.safeUserSelect(),
    });
    const { count } = await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: "password_reset",
        lastUsedAt: new Date(),
      },
    });
    return { ...user, revokedSessions: count };
  }

  async unlockUser(userId: string, operator: AuthUser) {
    await this.dataScope.ensureUserAccess(operator, userId);
    return this.accountSecurity.unlockUser(userId);
  }

  async onlineUsers(query: PageQueryDto, operator: AuthUser) {
    const dataScopeWhere = await this.dataScope.userWhere(operator);
    const where: Prisma.RefreshTokenWhereInput = {
      revokedAt: null,
      expiresAt: { gt: new Date() },
      ip: query.ip ? { contains: query.ip, mode: "insensitive" } : undefined,
      userAgent: query.userAgent ? { contains: query.userAgent, mode: "insensitive" } : undefined,
      user: {
        deletedAt: null,
        username: query.username ? { contains: query.username, mode: "insensitive" } : undefined,
        nickname: query.nickname ? { contains: query.nickname, mode: "insensitive" } : undefined,
        AND: dataScopeWhere,
      },
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.refreshToken.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: [{ lastUsedAt: "desc" }, { loginAt: "desc" }],
        include: {
          user: {
            select: {
              ...this.safeUserSelect(),
              userRoles: { select: { role: { select: { id: true, code: true, name: true } } } },
            },
          },
        },
      }),
      this.prisma.refreshToken.count({ where }),
    ]);
    return this.page(
      items.map((item) => ({
        sessionId: item.id,
        userId: item.userId,
        username: item.user.username,
        nickname: item.user.nickname,
        roles: item.user.userRoles.map(({ role }) => role),
        ip: item.ip,
        userAgent: item.userAgent,
        loginAt: item.loginAt,
        lastUsedAt: item.lastUsedAt,
        expiresAt: item.expiresAt,
      })),
      total,
      query,
    );
  }

  async kickOnlineUser(sessionId: string, operator: AuthUser) {
    const session = await this.prisma.refreshToken.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });
    if (!session) {
      throw new NotFoundException("Session not found");
    }
    await this.dataScope.ensureUserAccess(operator, session.userId);
    await this.prisma.refreshToken.update({
      where: { id: sessionId },
      data: {
        revokedAt: new Date(),
        revokedReason: "kicked",
        lastUsedAt: new Date(),
      },
    });
    await this.prisma.log.create({
      data: {
        type: "LOGIN",
        module: "auth",
        action: "force_logout",
        statusCode: 200,
        message: `Force logout: ${session.user.username}`,
        userId: session.userId,
        ip: session.ip,
        userAgent: session.userAgent,
        request: { sessionId },
      },
    });
    return { sessionId, userId: session.userId, revoked: true };
  }

  async pageRoles(query: PageQueryDto) {
    const where: Prisma.RoleWhereInput = {
      deletedAt: null,
      code: query.code ? { contains: query.code, mode: "insensitive" } : undefined,
      name: query.name ? { contains: query.name, mode: "insensitive" } : undefined,
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.role.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: [{ sort: "asc" }, { createdAt: "desc" }],
        include: { roleDepts: { select: { deptId: true, dept: true } } },
      }),
      this.prisma.role.count({ where }),
    ]);
    return this.page(items, total, query);
  }

  role(id: string) {
    return this.prisma.role.findFirst({
      where: { id, deletedAt: null },
      include: { roleDepts: { select: { deptId: true, dept: true } } },
    });
  }

  createRole(dto: CreateRoleDto) {
    const { deptIds, ...role } = dto;
    return this.prisma.role.create({
      data: {
        ...role,
        dataScope: role.dataScope ?? DataScope.SELF,
        roleDepts: this.roleDeptCreates(role.dataScope, deptIds),
      },
      include: { roleDepts: { select: { deptId: true, dept: true } } },
    });
  }

  async updateRole(id: string, dto: PatchRoleDto) {
    const { deptIds, ...role } = dto;
    await this.prisma.$transaction([
      this.prisma.role.update({ where: { id }, data: role }),
      ...(deptIds
        ? [
            this.prisma.roleDept.deleteMany({ where: { roleId: id } }),
            this.prisma.roleDept.createMany({
              data: (role.dataScope === DataScope.CUSTOM ? deptIds : []).map((deptId) => ({
                roleId: id,
                deptId,
              })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);
    return this.role(id);
  }

  async assignRoleMenus(roleId: string, menuIds: string[]) {
    await this.prisma.$transaction([
      this.prisma.roleMenu.deleteMany({ where: { roleId } }),
      this.prisma.roleMenu.createMany({
        data: menuIds.map((menuId) => ({ roleId, menuId })),
        skipDuplicates: true,
      }),
    ]);
    return { roleId, menuIds };
  }

  roleMenus(roleId: string) {
    return this.prisma.roleMenu
      .findMany({
        where: { roleId, menu: { deletedAt: null } },
        select: { menuId: true },
      })
      .then((items) => items.map((item) => item.menuId));
  }

  menuTree() {
    return this.prisma.menu
      .findMany({
        where: { deletedAt: null },
        orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
      })
      .then((items) => this.toTree(items));
  }

  menu(id: string) {
    return this.prisma.menu.findFirst({ where: { id, deletedAt: null } });
  }

  createMenu(dto: CreateMenuDto) {
    return this.prisma.menu.create({
      data: {
        type: dto.type,
        title: dto.title,
        parentId: this.nullable(dto.parentId),
        name: this.nullable(dto.name),
        path: this.nullable(dto.path),
        component: this.nullable(dto.component),
        permission: this.nullable(dto.permission),
        icon: this.nullable(dto.icon),
        sort: dto.sort,
        hidden: dto.hidden,
      },
    });
  }

  updateMenu(id: string, dto: PatchMenuDto) {
    return this.prisma.menu.update({
      where: { id },
      data: {
        type: dto.type,
        title: dto.title,
        parentId: this.nullable(dto.parentId),
        name: this.nullable(dto.name),
        path: this.nullable(dto.path),
        component: this.nullable(dto.component),
        permission: this.nullable(dto.permission),
        icon: this.nullable(dto.icon),
        sort: dto.sort,
        hidden: dto.hidden,
      },
    });
  }

  deptTree() {
    return this.prisma.dept
      .findMany({
        where: { deletedAt: null },
        orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
      })
      .then((items) => this.toTree(items));
  }

  async createDept(dto: CreateDeptDto) {
    const type = dto.type ?? DeptType.DEPARTMENT;
    await this.ensureValidDeptParent(type, dto.parentId);
    return this.prisma.dept.create({
      data: {
        name: dto.name,
        parentId: this.nullable(dto.parentId),
        type,
        sort: dto.sort,
        enabled: dto.enabled,
      },
    });
  }

  async updateDept(id: string, dto: UpdateDeptDto) {
    const existing = await this.prisma.dept.findFirst({
      where: { id, deletedAt: null },
      select: { type: true, parentId: true },
    });
    if (!existing) {
      throw new NotFoundException("Department not found");
    }
    if (dto.type !== undefined && dto.type !== existing.type) {
      throw new BadRequestException("区域或部门类型创建后不可修改");
    }
    const type = dto.type ?? (existing.type as DeptType);
    const parentId = dto.parentId === undefined ? (existing.parentId ?? undefined) : dto.parentId;
    await this.ensureValidDeptParent(type, parentId, id);
    return this.prisma.dept.update({
      where: { id },
      data: {
        name: dto.name,
        parentId: dto.parentId === undefined ? undefined : this.nullable(dto.parentId),
        type,
        sort: dto.sort,
        enabled: dto.enabled,
      },
    });
  }

  dicts() {
    return this.prisma.dict.findMany({
      where: { deletedAt: null },
      include: { items: { where: { deletedAt: null }, orderBy: { sort: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  createDict(dto: CreateDictDto) {
    return this.prisma.dict.create({ data: dto });
  }

  createDictItem(dictId: string, dto: CreateDictItemDto) {
    return this.prisma.dictItem.create({ data: { ...dto, dictId } });
  }

  configs() {
    return this.prisma.systemConfig.findMany({ orderBy: { code: "asc" } });
  }

  updateConfig(code: string, value: unknown) {
    return this.prisma.systemConfig.update({
      where: { code },
      data: { value: value as Prisma.InputJsonValue },
    });
  }

  accountSecurityPolicy() {
    return this.accountSecurity.policy();
  }

  updateAccountSecurityPolicy(value: Parameters<AccountSecurityService["updatePolicy"]>[0]) {
    return this.accountSecurity.updatePolicy(value);
  }

  async logs(query: PageQueryDto) {
    const where = this.logWhere(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.log.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: "desc" },
        include: { user: { select: this.safeUserSelect() } },
      }),
      this.prisma.log.count({ where }),
    ]);
    return this.page(
      items.map((item) => this.withLogUser(item)),
      total,
      query,
    );
  }

  async loginLogs(query: PageQueryDto) {
    const where = this.logWhere({ ...query, type: LogType.LOGIN });
    const [items, total] = await this.prisma.$transaction([
      this.prisma.log.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: "desc" },
        include: { user: { select: this.safeUserSelect() } },
      }),
      this.prisma.log.count({ where }),
    ]);
    return this.page(
      items.map((item) => this.withLogUser(item)),
      total,
      query,
    );
  }

  async log(id: string) {
    const log = await this.prisma.log.findUnique({
      where: { id },
      include: { user: { select: this.safeUserSelect() } },
    });
    if (!log) {
      throw new NotFoundException("Log not found");
    }
    return this.withLogUser(log);
  }

  async softDelete(model: SoftDeleteModel, id: string, operator?: AuthUser) {
    if (model === "user") {
      if (operator) {
        await this.dataScope.ensureUserAccess(operator, id);
      }
      return this.prisma.user.update({ where: { id }, data: { deletedAt: new Date() } });
    }
    if (model === "menu") {
      return this.prisma.menu.update({ where: { id }, data: { deletedAt: new Date() } });
    }
    if (model === "dept") {
      await this.ensureDeptCanDelete(id);
      return this.prisma.dept.update({ where: { id }, data: { deletedAt: new Date() } });
    }
    return this.prisma.role.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  private page<T>(items: T[], total: number, query: PageQueryDto) {
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  private safeUserSelect() {
    return {
      id: true,
      username: true,
      nickname: true,
      email: true,
      phone: true,
      personnelNo: true,
      idCard: true,
      gender: true,
      remark: true,
      avatar: true,
      status: true,
      deptId: true,
      lastLoginAt: true,
      lastLoginFailedAt: true,
      loginFailedCount: true,
      lockedUntil: true,
      passwordResetAt: true,
      createdAt: true,
      updatedAt: true,
    } satisfies Prisma.UserSelect;
  }

  private safeUserDetailSelect() {
    return {
      ...this.safeUserSelect(),
      dept: true,
      userRoles: { select: { roleId: true, role: true } },
    } satisfies Prisma.UserSelect;
  }

  private ensurePermissionForRoleAssignment(operator: AuthUser, roleIds?: string[]) {
    if (roleIds === undefined) {
      return;
    }
    this.ensurePermission(operator, "system:user:updateRole");
  }

  private ensurePermission(operator: AuthUser, permission: string) {
    if (operator.roles.includes("super_admin") || operator.permissions.includes(permission)) {
      return;
    }
    throw new ForbiddenException("Permission denied");
  }

  private uniqueIds(ids: string[]) {
    return [...new Set(ids)];
  }

  private roleDeptCreates(dataScope?: DataScope, deptIds?: string[]) {
    if (dataScope !== DataScope.CUSTOM || !deptIds?.length) {
      return undefined;
    }
    return {
      create: deptIds.map((deptId) => ({ deptId })),
    };
  }

  private async ensureValidDeptParent(type: DeptType, parentId?: string, currentDeptId?: string) {
    const normalizedParentId = this.nullable(parentId);
    if (type === DeptType.REGION) {
      if (normalizedParentId) {
        throw new BadRequestException("区域必须是一级节点");
      }
      return;
    }
    if (!normalizedParentId) {
      throw new BadRequestException("部门必须挂在区域下");
    }
    if (normalizedParentId === currentDeptId) {
      throw new BadRequestException("Department parent cannot be itself");
    }

    const parent = await this.prisma.dept.findFirst({
      where: { id: normalizedParentId, deletedAt: null },
      select: { id: true, type: true, parentId: true },
    });
    if (!parent) {
      throw new BadRequestException("Parent department does not exist");
    }
    if (parent.type !== DeptType.REGION || parent.parentId) {
      throw new BadRequestException("部门只能挂在一级区域下");
    }

    if (!currentDeptId) {
      return;
    }

    const descendants = await this.deptDescendantIds(currentDeptId);
    if (descendants.includes(normalizedParentId)) {
      throw new BadRequestException("Department parent cannot be its descendant");
    }
  }

  private async ensureUserDepartment(deptId: string) {
    const dept = await this.prisma.dept.findFirst({
      where: { id: deptId, deletedAt: null, enabled: true },
      select: { type: true },
    });
    if (!dept) {
      throw new BadRequestException("所属部门不存在或已停用");
    }
    if (dept.type !== DeptType.DEPARTMENT) {
      throw new BadRequestException("人员只能归属部门，不能直接归属区域");
    }
  }

  private async ensureDeptCanDelete(id: string) {
    const dept = await this.prisma.dept.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!dept) {
      throw new NotFoundException("Department not found");
    }

    const [children, users] = await this.prisma.$transaction([
      this.prisma.dept.count({ where: { parentId: id, deletedAt: null } }),
      this.prisma.user.count({ where: { deptId: id, deletedAt: null } }),
    ]);
    if (children > 0) {
      throw new BadRequestException("Department has child departments");
    }
    if (users > 0) {
      throw new BadRequestException("Department has assigned users");
    }
  }

  private async deptDescendantIds(rootDeptId: string) {
    const depts = await this.prisma.dept.findMany({
      where: { deletedAt: null },
      select: { id: true, parentId: true },
    });
    const result = new Set<string>();
    let frontier = new Set<string>([rootDeptId]);
    while (frontier.size) {
      const next = new Set<string>();
      for (const dept of depts) {
        if (dept.parentId && frontier.has(dept.parentId) && !result.has(dept.id)) {
          result.add(dept.id);
          next.add(dept.id);
        }
      }
      frontier = next;
    }
    return [...result];
  }

  private logWhere(query: PageQueryDto): Prisma.LogWhereInput {
    return {
      type: query.type,
      path: query.path ? { contains: query.path, mode: "insensitive" } : undefined,
      statusCode: query.statusCode,
      userId: query.userId,
      user: query.username
        ? { username: { contains: query.username, mode: "insensitive" } }
        : undefined,
      createdAt:
        query.startTime || query.endTime
          ? {
              gte: query.startTime ? new Date(query.startTime) : undefined,
              lte: query.endTime ? new Date(query.endTime) : undefined,
            }
          : undefined,
    };
  }

  private withLogUser<T extends { user?: { username: string; nickname: string } | null }>(log: T) {
    return {
      ...log,
      username: log.user?.username,
      nickname: log.user?.nickname,
    };
  }

  private toTree<T extends { id: string; parentId: string | null }>(items: T[]) {
    const map = new Map<string, T & { children: T[] }>();
    for (const item of items) {
      map.set(item.id, { ...item, children: [] });
    }
    const roots: Array<T & { children: T[] }> = [];
    for (const item of map.values()) {
      if (item.parentId && map.has(item.parentId)) {
        map.get(item.parentId)?.children.push(item);
      } else {
        roots.push(item);
      }
    }
    return roots;
  }

  private nullable(value: string | undefined) {
    return value === "" ? null : value;
  }
}
