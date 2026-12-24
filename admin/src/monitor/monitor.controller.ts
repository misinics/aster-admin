import { Controller, Delete, Get, Param } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Permissions } from "../core/decorators/permissions.decorator";
import { MonitorService } from "./monitor.service";

@ApiBearerAuth()
@ApiTags("monitor")
@Controller("monitor")
export class MonitorController {
  constructor(private readonly monitor: MonitorService) {}

  @Permissions("monitor:health:list")
  @Get("health")
  health() {
    return this.monitor.health();
  }

  @Permissions("monitor:cache:list")
  @Get("cache")
  cache() {
    return this.monitor.cache();
  }

  @Permissions("monitor:cache:delete")
  @Delete("cache/:prefix")
  clearCache(@Param("prefix") prefix: string) {
    return this.monitor.clearCache(prefix);
  }
}
