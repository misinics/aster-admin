import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Permissions } from "../core/decorators/permissions.decorator";
import { PageQueryDto } from "../core/dto/page-query.dto";
import { EnqueueJobDto } from "./dto/job.dto";
import { JobService } from "./job.service";

@ApiBearerAuth()
@ApiTags("jobs")
@Controller("jobs")
export class JobController {
  constructor(private readonly jobs: JobService) {}

  @Permissions("job:record:list")
  @Get()
  list(@Query() query: PageQueryDto) {
    return this.jobs.page(query);
  }

  @Permissions("job:record:create")
  @Post()
  enqueue(@Body() dto: EnqueueJobDto) {
    return this.jobs.enqueue(dto);
  }
}
