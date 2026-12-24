import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Permissions } from "../core/decorators/permissions.decorator";
import { PageQueryDto } from "../core/dto/page-query.dto";
import { CreateClientAppDto, UpdateClientAppDto } from "./dto/client-app.dto";
import { OpenApiService } from "./openapi.service";

@ApiBearerAuth()
@ApiTags("openapi")
@Controller("openapi/apps")
export class OpenApiController {
  constructor(private readonly openapi: OpenApiService) {}

  @Permissions("openapi:app:list")
  @Get()
  list(@Query() query: PageQueryDto) {
    return this.openapi.page(query);
  }

  @Permissions("openapi:app:create")
  @Post()
  create(@Body() dto: CreateClientAppDto) {
    return this.openapi.create(dto);
  }

  @Permissions("openapi:app:update")
  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdateClientAppDto) {
    return this.openapi.update(id, dto);
  }

  @Permissions("openapi:app:resetSecret")
  @Post(":id/secret")
  resetSecret(@Param("id") id: string) {
    return this.openapi.resetSecret(id);
  }
}
