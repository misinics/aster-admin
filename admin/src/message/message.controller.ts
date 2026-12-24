import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../core/decorators/current-user.decorator";
import { Permissions } from "../core/decorators/permissions.decorator";
import { PageQueryDto } from "../core/dto/page-query.dto";
import type { AuthUser } from "../auth/types/auth-user";
import { CreateNoticeDto } from "./dto/message.dto";
import { MessageService } from "./message.service";

@ApiBearerAuth()
@ApiTags("messages")
@Controller()
export class MessageController {
  constructor(private readonly messages: MessageService) {}

  @Permissions("message:notice:list")
  @Get("notices")
  notices(@Query() query: PageQueryDto) {
    return this.messages.notices(query);
  }

  @Permissions("message:notice:create")
  @Post("notices")
  createNotice(@Body() dto: CreateNoticeDto) {
    return this.messages.createNotice(dto);
  }

  @Permissions("message:notice:publish")
  @Post("notices/:id/publish")
  publish(@Param("id") id: string) {
    return this.messages.publish(id);
  }

  @Permissions("message:user:list")
  @Get("messages")
  myMessages(@Query() query: PageQueryDto, @CurrentUser() user: AuthUser) {
    return this.messages.myMessages(user.id, query);
  }

  @Permissions("message:user:read")
  @Patch("messages/:id/read")
  read(@Param("id") id: string, @CurrentUser() user: AuthUser) {
    return this.messages.read(user.id, id);
  }
}
