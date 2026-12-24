import { PrismaService } from "./prisma.service";

describe("PrismaService", () => {
  it("exposes Prisma client methods", () => {
    const service = new PrismaService();
    expect(typeof service.$connect).toBe("function");
    expect(typeof service.user.findMany).toBe("function");
  });
});
