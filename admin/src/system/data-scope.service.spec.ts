import type { AuthUser } from "../auth/types/auth-user";
import { DataScopeService } from "./data-scope.service";

const operator: AuthUser = {
  id: "manager",
  username: "manager",
  roles: ["dept_manager"],
  permissions: [],
};

describe("DataScopeService", () => {
  it("expands a department manager scope from its region root", async () => {
    const depts = [
      { id: "region", parentId: null, type: "REGION" },
      { id: "dept-a", parentId: "region", type: "DEPARTMENT" },
      { id: "dept-b", parentId: "region", type: "DEPARTMENT" },
    ];
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: operator.id,
          deptId: "dept-a",
          deletedAt: null,
          userRoles: [
            {
              role: {
                deletedAt: null,
                dataScope: "DEPT_AND_CHILDREN",
                roleDepts: [],
              },
            },
          ],
        }),
      },
      dept: {
        findMany: jest.fn().mockResolvedValue(depts),
      },
    };
    const service = new DataScopeService(prisma as never);

    await expect(service.allowedDeptIds(operator)).resolves.toEqual(["region", "dept-a", "dept-b"]);
  });
});
