import type { AuthUser } from "../auth/types/auth-user";
import type { PageQueryDto } from "../core/dto/page-query.dto";
import { SystemService } from "./system.service";

const operator: AuthUser = {
  id: "operator",
  username: "operator",
  roles: ["admin"],
  permissions: ["system:user:update", "system:user:updateRole"],
};

describe("SystemService user management", () => {
  it("intersects the selected department subtree with the operator data scope", async () => {
    const prisma = {
      dept: {
        findMany: jest.fn().mockResolvedValue([
          { id: "root", parentId: null },
          { id: "child", parentId: "root" },
          { id: "other", parentId: null },
        ]),
      },
      user: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      $transaction: jest.fn((operations: Array<Promise<unknown>>) => Promise.all(operations)),
    };
    const dataScopeWhere = [{ OR: [{ deptId: { in: ["allowed"] } }] }];
    const dataScope = {
      userWhere: jest.fn().mockResolvedValue(dataScopeWhere),
    };
    const service = new SystemService(prisma as never, {} as never, dataScope as never);

    await service.pageUsers({ page: 1, pageSize: 10, deptId: "root" } as PageQueryDto, operator);

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: [...dataScopeWhere, { deptId: { in: ["root", "child"] } }],
        }),
      }),
    );
  });

  it("updates profile, department and roles in one transaction", async () => {
    const tx = {
      user: {
        update: jest.fn().mockResolvedValue({ id: "user" }),
        findUnique: jest.fn().mockResolvedValue({ id: "user" }),
      },
      userRole: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    const prisma = {
      dept: {
        findFirst: jest.fn().mockResolvedValue({ type: "DEPARTMENT" }),
      },
      $transaction: jest.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
    };
    const dataScope = {
      ensureUserAccess: jest.fn().mockResolvedValue(undefined),
      ensureDeptAccess: jest.fn().mockResolvedValue(undefined),
    };
    const service = new SystemService(prisma as never, {} as never, dataScope as never);

    await service.updateUser(
      "user",
      {
        nickname: "New name",
        deptId: "dept",
        roleIds: ["role-a", "role-a", "role-b"],
      },
      operator,
    );

    expect(tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user" },
        data: expect.objectContaining({ nickname: "New name", deptId: "dept" }),
      }),
    );
    expect(tx.userRole.deleteMany).toHaveBeenCalledWith({ where: { userId: "user" } });
    expect(tx.userRole.createMany).toHaveBeenCalledWith({
      data: [
        { userId: "user", roleId: "role-a" },
        { userId: "user", roleId: "role-b" },
      ],
    });
  });
});

describe("SystemService organization hierarchy", () => {
  it("rejects a department without a region parent", async () => {
    const service = new SystemService({} as never, {} as never, {} as never);

    await expect(
      service.createDept({ name: "孤立部门", type: "DEPARTMENT" } as never),
    ).rejects.toThrow("部门必须挂在区域下");
  });

  it("rejects assigning a user directly to a region", async () => {
    const prisma = {
      dept: {
        findFirst: jest.fn().mockResolvedValue({ type: "REGION" }),
      },
    };
    const dataScope = {
      ensureUserAccess: jest.fn().mockResolvedValue(undefined),
      ensureDeptAccess: jest.fn().mockResolvedValue(undefined),
    };
    const service = new SystemService(prisma as never, {} as never, dataScope as never);

    await expect(service.updateUser("user", { deptId: "region" }, operator)).rejects.toThrow(
      "人员只能归属部门，不能直接归属区域",
    );
  });
});
