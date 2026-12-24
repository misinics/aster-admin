import { Controller, Get, Param, Post, Query, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import type { FastifyRequest } from "fastify";
import { PageQueryDto } from "../core/dto/page-query.dto";
import { CurrentUser } from "../core/decorators/current-user.decorator";
import { Permissions } from "../core/decorators/permissions.decorator";
import type { AuthUser } from "../auth/types/auth-user";
import { FileService } from "./file.service";

@ApiBearerAuth()
@ApiTags("files")
@Controller("files")
export class FileController {
  constructor(private readonly files: FileService) {}

  @Permissions("file:object:list")
  @Get()
  list(@Query() query: PageQueryDto) {
    return this.files.page(query);
  }

  @Permissions("file:object:upload")
  @ApiConsumes("multipart/form-data")
  @Post("upload")
  async upload(@Req() request: FastifyRequest, @CurrentUser() user: AuthUser) {
    const file = await request.file();
    return this.files.upload(file, user.id);
  }

  @Permissions("file:object:get")
  @Get(":id")
  get(@Param("id") id: string) {
    return this.files.get(id);
  }
}
