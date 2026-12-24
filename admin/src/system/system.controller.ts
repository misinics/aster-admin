import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { PageQueryDto } from "../core/dto/page-query.dto";
import { CurrentUser } from "../core/decorators/current-user.decorator";
import { AnyPermissions, Permissions } from "../core/decorators/permissions.decorator";
import type { AuthUser } from "../auth/types/auth-user";
import {
  AssignMenusDto,
  CreateDeptDto,
  CreateDictDto,
  CreateDictItemDto,
  CreateMenuDto,
  CreateRoleDto,
  CreateUserDto,
  PatchMenuDto,
  PatchRoleDto,
  ResetPasswordDto,
  UpdateAccountSecurityPolicyDto,
  UpdateConfigDto,
  UpdateDeptDto,
  UpdateUserDto,
} from "./dto/system.dto";
import { SystemService } from "./system.service";

@ApiBearerAuth()
@ApiTags("system")
@Controller("system")
export class SystemController {
  constructor(private readonly system: SystemService) {}

  @Permissions("system:user:list")
  @Get("users")
  users(@Query() query: PageQueryDto, @CurrentUser() user: AuthUser) {
    return this.system.pageUsers(query, user);
  }

  @Permissions("system:user:list")
  @Get("user-depts/tree")
  userDepts(@CurrentUser() user: AuthUser) {
    return this.system.userDeptTree(user);
  }

  @Permissions("system:user:updateRole")
  @Get("user-roles/options")
  userRoleOptions() {
    return this.system.userRoleOptions();
  }

  @Permissions("system:user:list")
  @Get("users/:id")
  user(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.system.user(id, user);
  }

  @Permissions("system:user:create")
  @Post("users")
  createUser(@Body() dto: CreateUserDto, @CurrentUser() user: AuthUser) {
    return this.system.createUser(dto, user);
  }

  @AnyPermissions("system:user:update", "system:user:updateRole")
  @Patch("users/:id")
  updateUser(@Param("id") id: string, @Body() dto: UpdateUserDto, @CurrentUser() user: AuthUser) {
    return this.system.updateUser(id, dto, user);
  }

  @Permissions("system:user:resetPassword")
  @Patch("users/:id/password")
  resetUserPassword(
    @Param("id") id: string,
    @Body() dto: ResetPasswordDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.system.resetUserPassword(id, dto.password, user);
  }

  @Permissions("system:user:unlock")
  @Patch("users/:id/unlock")
  unlockUser(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.system.unlockUser(id, user);
  }

  @Permissions("system:user:delete")
  @Delete("users/:id")
  deleteUser(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.system.softDelete("user", id, user);
  }

  @Permissions("system:onlineUser:list")
  @Get("online-users")
  onlineUsers(@Query() query: PageQueryDto, @CurrentUser() user: AuthUser) {
    return this.system.onlineUsers(query, user);
  }

  @Permissions("system:onlineUser:kick")
  @Delete("online-users/:sessionId")
  kickOnlineUser(@Param("sessionId") sessionId: string, @CurrentUser() user: AuthUser) {
    return this.system.kickOnlineUser(sessionId, user);
  }

  @Permissions("system:role:list")
  @Get("roles")
  roles(@Query() query: PageQueryDto) {
    return this.system.pageRoles(query);
  }

  @Permissions("system:role:list")
  @Get("roles/:id")
  role(@Param("id") id: string) {
    return this.system.role(id);
  }

  @Permissions("system:role:create")
  @Post("roles")
  createRole(@Body() dto: CreateRoleDto) {
    return this.system.createRole(dto);
  }

  @Permissions("system:role:update")
  @Patch("roles/:id")
  updateRole(@Param("id") id: string, @Body() dto: PatchRoleDto) {
    return this.system.updateRole(id, dto);
  }

  @Permissions("system:role:updatePermission")
  @Put("roles/:id/menus")
  assignRoleMenus(@Param("id") id: string, @Body() dto: AssignMenusDto) {
    return this.system.assignRoleMenus(id, dto.menuIds);
  }

  @Permissions("system:role:list")
  @Get("roles/:id/menus")
  roleMenus(@Param("id") id: string) {
    return this.system.roleMenus(id);
  }

  @Permissions("system:role:delete")
  @Delete("roles/:id")
  deleteRole(@Param("id") id: string) {
    return this.system.softDelete("role", id);
  }

  @Permissions("system:menu:list")
  @Get("menus/tree")
  menus() {
    return this.system.menuTree();
  }

  @Permissions("system:menu:list")
  @Get("menus/:id")
  menu(@Param("id") id: string) {
    return this.system.menu(id);
  }

  @Permissions("system:menu:create")
  @Post("menus")
  createMenu(@Body() dto: CreateMenuDto) {
    return this.system.createMenu(dto);
  }

  @Permissions("system:menu:update")
  @Patch("menus/:id")
  updateMenu(@Param("id") id: string, @Body() dto: PatchMenuDto) {
    return this.system.updateMenu(id, dto);
  }

  @Permissions("system:menu:delete")
  @Delete("menus/:id")
  deleteMenu(@Param("id") id: string) {
    return this.system.softDelete("menu", id);
  }

  @Permissions("system:dept:list")
  @Get("depts/tree")
  depts() {
    return this.system.deptTree();
  }

  @Permissions("system:dept:create")
  @Post("depts")
  createDept(@Body() dto: CreateDeptDto) {
    return this.system.createDept(dto);
  }

  @Permissions("system:dept:update")
  @Patch("depts/:id")
  updateDept(@Param("id") id: string, @Body() dto: UpdateDeptDto) {
    return this.system.updateDept(id, dto);
  }

  @Permissions("system:dept:delete")
  @Delete("depts/:id")
  deleteDept(@Param("id") id: string) {
    return this.system.softDelete("dept", id);
  }

  @Permissions("system:dict:list")
  @Get("dicts")
  dicts() {
    return this.system.dicts();
  }

  @Permissions("system:dict:create")
  @Post("dicts")
  createDict(@Body() dto: CreateDictDto) {
    return this.system.createDict(dto);
  }

  @Permissions("system:dict:update")
  @Post("dicts/:id/items")
  createDictItem(@Param("id") id: string, @Body() dto: CreateDictItemDto) {
    return this.system.createDictItem(id, dto);
  }

  @Permissions("system:config:list")
  @Get("configs")
  configs() {
    return this.system.configs();
  }

  @Permissions("system:config:update")
  @Patch("configs/:code")
  updateConfig(@Param("code") code: string, @Body() dto: UpdateConfigDto) {
    return this.system.updateConfig(code, dto.value);
  }

  @Permissions("system:accountSecurity:list")
  @Get("account-security")
  accountSecurityPolicy() {
    return this.system.accountSecurityPolicy();
  }

  @Permissions("system:accountSecurity:update")
  @Patch("account-security")
  updateAccountSecurityPolicy(@Body() dto: UpdateAccountSecurityPolicyDto) {
    return this.system.updateAccountSecurityPolicy(dto);
  }

  @Permissions("system:log:list")
  @Get("logs")
  logs(@Query() query: PageQueryDto) {
    return this.system.logs(query);
  }

  @Permissions("system:log:list")
  @Get("logs/:id")
  log(@Param("id") id: string) {
    return this.system.log(id);
  }

  @Permissions("system:loginLog:list")
  @Get("login-logs")
  loginLogs(@Query() query: PageQueryDto) {
    return this.system.loginLogs(query);
  }
}
