import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { CoreModule } from "./core/core.module";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { SystemModule } from "./system/system.module";
import { FileModule } from "./file/file.module";
import { MessageModule } from "./message/message.module";
import { JobModule } from "./job/job.module";
import { OpenApiModule } from "./openapi/openapi.module";
import { MonitorModule } from "./monitor/monitor.module";
import { MiniAppModule } from "./miniapp/miniapp.module";
import { TraceMiddleware } from "./core/middleware/trace.middleware";
import configuration from "./config/configuration";
import { validateEnv } from "./config/env.validation";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.getOrThrow<string>("redis.host"),
          port: config.getOrThrow<number>("redis.port"),
          password: config.get<string>("redis.password") || undefined,
          db: config.getOrThrow<number>("redis.db"),
        },
      }),
    }),
    CoreModule,
    PrismaModule,
    AuthModule,
    SystemModule,
    FileModule,
    MessageModule,
    JobModule,
    OpenApiModule,
    MonitorModule,
    MiniAppModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TraceMiddleware).forRoutes("*");
  }
}
