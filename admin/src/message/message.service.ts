import { Injectable } from "@nestjs/common";
import type { PageQueryDto } from "../core/dto/page-query.dto";
import { PrismaService } from "../prisma/prisma.service";
import { MessageStatus, NoticeStatus } from "../prisma/enums";
import type { CreateNoticeDto } from "./dto/message.dto";

@Injectable()
export class MessageService {
  constructor(private readonly prisma: PrismaService) {}

  async notices(query: PageQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.notice.findMany({
        where: { deletedAt: null },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      }),
      this.prisma.notice.count({ where: { deletedAt: null } }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  createNotice(dto: CreateNoticeDto) {
    return this.prisma.notice.create({ data: dto });
  }

  async publish(id: string) {
    const users = await this.prisma.user.findMany({ where: { deletedAt: null } });
    return this.prisma.notice.update({
      where: { id },
      data: {
        status: NoticeStatus.PUBLISHED,
        publishAt: new Date(),
        messages: {
          create: {
            title: "Notice published",
            content: "A notice has been published.",
            users: { create: users.map((user) => ({ userId: user.id })) },
          },
        },
      },
    });
  }

  async myMessages(userId: string, query: PageQueryDto) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.userMessage.findMany({
        where: { userId },
        include: { message: true },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.userMessage.count({ where: { userId } }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  read(userId: string, id: string) {
    return this.prisma.userMessage.update({
      where: { id, userId },
      data: { status: MessageStatus.READ, readAt: new Date() },
    });
  }
}
