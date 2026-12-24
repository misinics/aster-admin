import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcryptjs";
import { DataScope, DeptType, MenuType, StorageDriver } from "../src/prisma/enums";

const prisma = new PrismaClient({
  adapter: new PrismaPg(process.env.DATABASE_URL ?? ""),
});

function seededButtonMenuId(index: number) {
  return `11000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`;
}

const usedPersonnelNos = new Set<string>();

async function allocatePersonnelNo(seedIndex: number) {
  for (let offset = 0; offset < 1000; offset += 1) {
    const value = String(10000001 + seedIndex + offset);
    if (usedPersonnelNos.has(value)) continue;
    const conflict = await prisma.user.findUnique({
      where: { personnelNo: value },
      select: { id: true },
    });
    if (!conflict) {
      usedPersonnelNos.add(value);
      return value;
    }
  }

  throw new Error("Unable to allocate personnelNo");
}

async function main() {
  const region = await prisma.dept.upsert({
    where: { id: "00000000-0000-0000-0000-000000000100" },
    update: {
      name: "总部区域",
      parentId: null,
      type: DeptType.REGION,
      deletedAt: null,
    },
    create: {
      id: "00000000-0000-0000-0000-000000000100",
      name: "总部区域",
      type: DeptType.REGION,
      sort: 1,
    },
  });

  const dept = await prisma.dept.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {
      name: "总部",
      parentId: region.id,
      type: DeptType.DEPARTMENT,
      deletedAt: null,
    },
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      parentId: region.id,
      name: "总部",
      type: DeptType.DEPARTMENT,
      sort: 1,
    },
  });

  const role = await prisma.role.upsert({
    where: { code: "super_admin" },
    update: { dataScope: DataScope.ALL },
    create: {
      code: "super_admin",
      name: "Super Admin",
      description: "Built-in administrator with all permissions.",
      isSystem: true,
      dataScope: DataScope.ALL,
      sort: 1,
    },
  });

  const adminPhone = process.env.SEED_ADMIN_PHONE ?? "13800000000";
  const existingAdmin = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      userRoles: { some: { role: { code: "super_admin", deletedAt: null } } },
    },
    select: { id: true, personnelNo: true },
  });
  const phoneOwner = await prisma.user.findUnique({
    where: { phone: adminPhone },
    select: { id: true },
  });
  if (phoneOwner && existingAdmin && phoneOwner.id !== existingAdmin.id) {
    throw new Error(`SEED_ADMIN_PHONE ${adminPhone} is already used by another user`);
  }
  const configuredAdminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (
    process.env.NODE_ENV === "production" &&
    (!configuredAdminPassword || configuredAdminPassword.startsWith("CHANGE_"))
  ) {
    throw new Error("SEED_ADMIN_PASSWORD must be set to a strong password in production.");
  }
  const initialAdminPassword = configuredAdminPassword || "Admin123456!";
  const adminPersonnelNo = existingAdmin?.personnelNo ?? (await allocatePersonnelNo(0));
  const admin = existingAdmin
    ? await prisma.user.update({
        where: { id: existingAdmin.id },
        data: {
          username: adminPhone,
          phone: adminPhone,
          personnelNo: adminPersonnelNo,
          deptId: dept.id,
          deletedAt: null,
        },
      })
    : await prisma.user.create({
        data: {
          username: adminPhone,
          nickname: "Administrator",
          email: "admin@example.com",
          phone: adminPhone,
          personnelNo: adminPersonnelNo,
          passwordHash: await bcrypt.hash(initialAdminPassword, 12),
          deptId: dept.id,
        },
      });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: role.id } },
    update: {},
    create: { userId: admin.id, roleId: role.id },
  });

  const system = await prisma.menu.upsert({
    where: { id: "10000000-0000-0000-0000-000000000001" },
    update: {
      type: MenuType.DIRECTORY,
      title: "系统管理",
      name: "system",
      path: "/system",
      component: null,
      permission: null,
      icon: "Settings",
      hidden: false,
      sort: 10,
      deletedAt: null,
    },
    create: {
      id: "10000000-0000-0000-0000-000000000001",
      type: MenuType.DIRECTORY,
      title: "系统管理",
      name: "system",
      path: "/system",
      icon: "Settings",
      sort: 10,
    },
  });

  const menus = [
    {
      id: "10000000-0000-0000-0000-000000000101",
      title: "管理员管理",
      name: "accountManage",
      path: "/system/accountManage",
      component: "/system/accountManage",
      permission: "system:user:list",
      icon: "Users",
      sort: 10,
    },
    {
      id: "10000000-0000-0000-0000-000000000102",
      title: "角色管理",
      name: "roleManage",
      path: "/system/roleManage",
      component: "/system/roleManage",
      permission: "system:role:list",
      icon: "ShieldCheck",
      sort: 20,
    },
    {
      id: "10000000-0000-0000-0000-000000000103",
      title: "菜单管理",
      name: "menuMange",
      path: "/system/menuMange",
      component: "/system/menuMange",
      permission: "system:menu:list",
      icon: "PanelTop",
      sort: 30,
    },
    {
      id: "10000000-0000-0000-0000-000000000104",
      title: "部门管理",
      name: "deptManage",
      path: "/system/deptManage",
      component: "/system/deptManage",
      permission: "system:dept:list",
      icon: "Building2",
      sort: 40,
    },
    {
      id: "10000000-0000-0000-0000-000000000105",
      title: "字典管理",
      name: "dictManage",
      path: "/system/dictManage",
      component: "/system/dictManage",
      permission: "system:dict:list",
      icon: "BookMarked",
      sort: 50,
    },
    {
      id: "10000000-0000-0000-0000-000000000106",
      title: "配置管理",
      name: "configManage",
      path: "/system/configManage",
      component: "/system/configManage",
      permission: "system:config:list",
      icon: "SlidersHorizontal",
      sort: 60,
    },
    {
      id: "10000000-0000-0000-0000-000000000107",
      title: "操作日志",
      name: "logManage",
      path: "/system/logManage",
      component: "/system/logManage",
      permission: "system:log:list",
      icon: "ClipboardList",
      sort: 70,
    },
    {
      id: "10000000-0000-0000-0000-000000000114",
      title: "账号安全策略",
      name: "accountSecurity",
      path: "/system/accountSecurity",
      component: "/system/accountSecurity",
      permission: "system:accountSecurity:list",
      icon: "ShieldUser",
      sort: 72,
    },
    {
      id: "10000000-0000-0000-0000-000000000109",
      title: "登录日志",
      name: "loginLogs",
      path: "/system/loginLogs",
      component: "/system/loginLogs",
      permission: "system:loginLog:list",
      icon: "KeyRound",
      sort: 75,
    },
    {
      id: "10000000-0000-0000-0000-000000000108",
      title: "文件管理",
      name: "fileManage",
      path: "/system/fileManage",
      component: "/system/fileManage",
      permission: "file:object:list",
      icon: "Files",
      sort: 80,
    },
    {
      id: "10000000-0000-0000-0000-000000000110",
      title: "在线用户",
      name: "onlineUsers",
      path: "/system/onlineUsers",
      component: "/system/onlineUsers",
      permission: "system:onlineUser:list",
      icon: "Radio",
      sort: 90,
    },
    {
      id: "10000000-0000-0000-0000-000000000111",
      title: "健康监控",
      name: "healthMonitor",
      path: "/system/healthMonitor",
      component: "/system/healthMonitor",
      permission: "monitor:health:list",
      icon: "Activity",
      sort: 100,
    },
    {
      id: "10000000-0000-0000-0000-000000000112",
      title: "缓存管理",
      name: "cacheManage",
      path: "/system/cacheManage",
      component: "/system/cacheManage",
      permission: "monitor:cache:list",
      icon: "Database",
      sort: 110,
    },
    {
      id: "10000000-0000-0000-0000-000000000113",
      title: "任务调度",
      name: "jobManage",
      path: "/system/jobManage",
      component: "/system/jobManage",
      permission: "job:record:list",
      icon: "Workflow",
      sort: 120,
    },
  ] as const;

  for (const menuConfig of menus) {
    const menu = await prisma.menu.upsert({
      where: { id: menuConfig.id },
      update: {
        parentId: system.id,
        type: MenuType.MENU,
        title: menuConfig.title,
        name: menuConfig.name,
        path: menuConfig.path,
        component: menuConfig.component,
        permission: menuConfig.permission,
        icon: menuConfig.icon,
        sort: menuConfig.sort,
        hidden: false,
        deletedAt: null,
      },
      create: {
        id: menuConfig.id,
        parentId: system.id,
        type: MenuType.MENU,
        title: menuConfig.title,
        name: menuConfig.name,
        path: menuConfig.path,
        component: menuConfig.component,
        permission: menuConfig.permission,
        icon: menuConfig.icon,
        sort: menuConfig.sort,
      },
    });

    await prisma.roleMenu.upsert({
      where: { roleId_menuId: { roleId: role.id, menuId: menu.id } },
      update: {},
      create: { roleId: role.id, menuId: menu.id },
    });
  }

  const buttonPermissions = [
    ["system:user:create", "新增管理员", "10000000-0000-0000-0000-000000000101"],
    ["system:user:update", "编辑管理员", "10000000-0000-0000-0000-000000000101"],
    ["system:user:updateRole", "授权角色", "10000000-0000-0000-0000-000000000101"],
    ["system:user:resetPassword", "重置密码", "10000000-0000-0000-0000-000000000101"],
    ["system:user:unlock", "解锁账号", "10000000-0000-0000-0000-000000000101"],
    ["system:user:delete", "删除管理员", "10000000-0000-0000-0000-000000000101"],
    ["system:role:create", "新增角色", "10000000-0000-0000-0000-000000000102"],
    ["system:role:update", "编辑角色", "10000000-0000-0000-0000-000000000102"],
    ["system:role:updatePermission", "授权菜单", "10000000-0000-0000-0000-000000000102"],
    ["system:role:delete", "删除角色", "10000000-0000-0000-0000-000000000102"],
    ["system:menu:create", "新增菜单", "10000000-0000-0000-0000-000000000103"],
    ["system:menu:update", "编辑菜单", "10000000-0000-0000-0000-000000000103"],
    ["system:menu:delete", "删除菜单", "10000000-0000-0000-0000-000000000103"],
    ["system:dept:create", "新增部门", "10000000-0000-0000-0000-000000000104"],
    ["system:dept:update", "编辑部门", "10000000-0000-0000-0000-000000000104"],
    ["system:dept:delete", "删除部门", "10000000-0000-0000-0000-000000000104"],
    ["system:dict:create", "新增字典", "10000000-0000-0000-0000-000000000105"],
    ["system:dict:update", "新增字典项", "10000000-0000-0000-0000-000000000105"],
    ["system:config:update", "编辑配置", "10000000-0000-0000-0000-000000000106"],
    ["system:accountSecurity:update", "编辑安全策略", "10000000-0000-0000-0000-000000000114"],
    ["system:log:detail", "查看日志详情", "10000000-0000-0000-0000-000000000107"],
    ["file:object:upload", "上传文件", "10000000-0000-0000-0000-000000000108"],
    ["file:object:get", "查看文件", "10000000-0000-0000-0000-000000000108"],
    ["system:onlineUser:kick", "强退会话", "10000000-0000-0000-0000-000000000110"],
    ["monitor:cache:delete", "清理缓存", "10000000-0000-0000-0000-000000000112"],
    ["job:record:create", "创建任务", "10000000-0000-0000-0000-000000000113"],
  ] as const;

  for (const [index, [permission, title, parentId]] of buttonPermissions.entries()) {
    const buttonMenuId = seededButtonMenuId(index);
    const menu = await prisma.menu.upsert({
      where: { id: buttonMenuId },
      update: {
        parentId,
        type: MenuType.BUTTON,
        title,
        permission,
        hidden: false,
        deletedAt: null,
        sort: 100 + index,
      },
      create: {
        id: buttonMenuId,
        parentId,
        type: MenuType.BUTTON,
        title,
        permission,
        sort: 100 + index,
      },
    });

    await prisma.roleMenu.upsert({
      where: { roleId_menuId: { roleId: role.id, menuId: menu.id } },
      update: {},
      create: { roleId: role.id, menuId: menu.id },
    });
  }

  const seededMenuIds = [
    system.id,
    ...menus.map((menu) => menu.id),
    ...buttonPermissions.map((_, index) => seededButtonMenuId(index)),
  ];

  await prisma.roleMenu.deleteMany({
    where: { menuId: { notIn: seededMenuIds } },
  });

  await prisma.menu.updateMany({
    where: {
      id: { notIn: seededMenuIds },
      deletedAt: null,
    },
    data: {
      hidden: true,
      deletedAt: new Date(),
    },
  });

  await prisma.dict.upsert({
    where: { code: "user_status" },
    update: {},
    create: {
      code: "user_status",
      name: "User Status",
      items: {
        create: [
          { label: "Active", value: "ACTIVE", color: "green", sort: 1 },
          { label: "Disabled", value: "DISABLED", color: "red", sort: 2 },
        ],
      },
    },
  });

  await prisma.systemConfig.upsert({
    where: { code: "site" },
    update: {},
    create: {
      code: "site",
      name: "Site Settings",
      value: { title: "Aster Admin", logo: "", copyright: "2026 Aster Admin" },
      description: "Basic site branding.",
    },
  });

  await prisma.systemConfig.upsert({
    where: { code: "account_security" },
    update: {},
    create: {
      code: "account_security",
      name: "Account Security",
      value: {
        passwordMinLength: 8,
        passwordRequireUppercase: true,
        passwordRequireLowercase: true,
        passwordRequireNumber: true,
        passwordRequireSymbol: false,
        loginMaxFailures: 5,
        loginLockMinutes: 10,
        failureWindowMinutes: 15,
      },
      description: "Password and login lock policy.",
    },
  });

  await prisma.storage.upsert({
    where: { id: "20000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "20000000-0000-0000-0000-000000000001",
      name: "Local Storage",
      driver: StorageDriver.LOCAL,
      isDefault: true,
      config: { root: "uploads" },
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
