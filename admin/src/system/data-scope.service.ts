import { ForbiddenException, Injectable } from "@nestjs/common";
import { DataScope as PrismaDataScope, Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";

interface ResolvedDataScope {
  all: boolean;
  selfUserIds: Set<string>;
  deptIds: Set<string>;
}

@Injectable()
export class DataScopeService {
  constructor(private readonly prisma: PrismaService) {}

  async userWhere(operator: AuthUser): Promise<Prisma.UserWhereInput[]> {
    const scope = await this.resolve(operator);
    if (scope.all) {
      return [];
    }

    const or: Prisma.UserWhereInput[] = [];
    if (scope.deptIds.size) {
      or.push({ deptId: { in: [...scope.deptIds] } });
    }
    if (scope.selfUserIds.size) {
      or.push({ id: { in: [...scope.selfUserIds] } });
    }

    return or.length ? [{ OR: or }] : [{ id: operator.id }];
  }

  async allowedDeptIds(operator: AuthUser) {
    const scope = await this.resolve(operator);
    return scope.all ? null : [...scope.deptIds];
  }

  async ensureUserAccess(operator: AuthUser, targetUserId: string) {
    const where = await this.userWhere(operator);
    const user = await this.prisma.user.findFirst({
      where: {
        id: targetUserId,
        deletedAt: null,
        AND: where,
      },
      select: { id: true },
    });
    if (!user) {
      throw new ForbiddenException("Data permission denied");
    }
  }

  async ensureDeptAccess(operator: AuthUser, deptId?: string) {
    const normalizedDeptId = this.nullable(deptId);
    if (!normalizedDeptId) {
      return;
    }

    const allowedDeptIds = await this.allowedDeptIds(operator);
    if (allowedDeptIds === null || allowedDeptIds.includes(normalizedDeptId)) {
      return;
    }

    throw new ForbiddenException("Department is outside current data scope");
  }

  private async resolve(operator: AuthUser): Promise<ResolvedDataScope> {
    if (operator.roles.includes("super_admin")) {
      return {
        all: true,
        selfUserIds: new Set([operator.id]),
        deptIds: new Set(),
      };
    }

    const operatorAccount = await this.prisma.user.findUnique({
      where: { id: operator.id },
      include: {
        userRoles: {
          include: {
            role: {
              include: { roleDepts: true },
            },
          },
        },
      },
    });
    if (!operatorAccount || operatorAccount.deletedAt) {
      return {
        all: false,
        selfUserIds: new Set([operator.id]),
        deptIds: new Set(),
      };
    }

    const selfUserIds = new Set<string>([operator.id]);
    const deptIds = new Set<string>();
    for (const userRole of operatorAccount.userRoles) {
      const role = userRole.role;
      if (role.deletedAt) continue;
      if (role.dataScope === PrismaDataScope.ALL) {
        return {
          all: true,
          selfUserIds,
          deptIds,
        };
      }
      if (role.dataScope === PrismaDataScope.SELF) {
        selfUserIds.add(operator.id);
      }
      if (role.dataScope === PrismaDataScope.DEPT && operatorAccount.deptId) {
        deptIds.add(operatorAccount.deptId);
      }
      if (role.dataScope === PrismaDataScope.DEPT_AND_CHILDREN && operatorAccount.deptId) {
        const scopeRootId = await this.regionRootId(operatorAccount.deptId);
        for (const deptId of await this.descendantDeptIds(scopeRootId)) {
          deptIds.add(deptId);
        }
      }
      if (role.dataScope === PrismaDataScope.CUSTOM) {
        for (const roleDept of role.roleDepts) {
          deptIds.add(roleDept.deptId);
        }
      }
    }

    return {
      all: false,
      selfUserIds,
      deptIds,
    };
  }

  private async descendantDeptIds(rootDeptId: string) {
    const depts = await this.prisma.dept.findMany({
      where: { deletedAt: null },
      select: { id: true, parentId: true },
    });
    const result = new Set<string>([rootDeptId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const dept of depts) {
        if (dept.parentId && result.has(dept.parentId) && !result.has(dept.id)) {
          result.add(dept.id);
          changed = true;
        }
      }
    }
    return [...result];
  }

  private async regionRootId(deptId: string) {
    const depts = await this.prisma.dept.findMany({
      where: { deletedAt: null },
      select: { id: true, parentId: true, type: true },
    });
    const deptById = new Map(depts.map((dept) => [dept.id, dept]));
    let current = deptById.get(deptId);
    while (current) {
      if (current.type === "REGION") return current.id;
      current = current.parentId ? deptById.get(current.parentId) : undefined;
    }
    return deptId;
  }

  private nullable(value: string | undefined) {
    return value === "" ? null : value;
  }
}
