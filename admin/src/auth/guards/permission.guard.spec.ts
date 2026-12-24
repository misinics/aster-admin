import { ForbiddenException } from "@nestjs/common";
import type { Reflector } from "@nestjs/core";
import { PermissionGuard } from "./permission.guard";

describe("PermissionGuard", () => {
  it("allows super admin without explicit permission", () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(["system:user:list"])
        .mockReturnValueOnce(undefined),
    };
    const guard = new PermissionGuard(reflector as unknown as Reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user: { roles: ["super_admin"], permissions: [] } }),
      }),
    };
    expect(guard.canActivate(context as never)).toBe(true);
  });

  it("rejects missing permissions", () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(["system:user:list"])
        .mockReturnValueOnce(undefined),
    };
    const guard = new PermissionGuard(reflector as unknown as Reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user: { roles: ["user"], permissions: [] } }),
      }),
    };
    expect(() => guard.canActivate(context as never)).toThrow(ForbiddenException);
  });

  it("allows access when any required permission matches", () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(undefined)
        .mockReturnValueOnce(["system:user:update", "system:user:updateRole"]),
    };
    const guard = new PermissionGuard(reflector as unknown as Reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { roles: ["user"], permissions: ["system:user:updateRole"] },
        }),
      }),
    };

    expect(guard.canActivate(context as never)).toBe(true);
  });

  it("rejects access when no any-required permission matches", () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(undefined)
        .mockReturnValueOnce(["system:user:update", "system:user:updateRole"]),
    };
    const guard = new PermissionGuard(reflector as unknown as Reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user: { roles: ["user"], permissions: [] } }),
      }),
    };

    expect(() => guard.canActivate(context as never)).toThrow(ForbiddenException);
  });
});
