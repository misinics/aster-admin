export default () => ({
  app: {
    name: process.env.APP_NAME ?? "Aster Admin",
    port: Number(process.env.APP_PORT ?? 8000),
    url: process.env.APP_URL ?? "http://localhost:8000",
    apiPrefix: process.env.API_PREFIX ?? "/api/v1",
  },
  redis: {
    host: process.env.REDIS_HOST ?? "localhost",
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD ?? "",
    db: Number(process.env.REDIS_DB ?? 0),
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? "change-me-access-secret",
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? "change-me-refresh-secret",
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
  },
  storage: {
    driver: process.env.STORAGE_DRIVER ?? "local",
    localRoot: process.env.LOCAL_UPLOAD_ROOT ?? "uploads",
    s3: {
      endpoint: process.env.S3_ENDPOINT,
      publicEndpoint: process.env.S3_PUBLIC_ENDPOINT ?? process.env.S3_ENDPOINT,
      region: process.env.S3_REGION ?? "us-east-1",
      bucket: process.env.S3_BUCKET ?? "aster-admin",
      accessKey: process.env.S3_ACCESS_KEY,
      secretKey: process.env.S3_SECRET_KEY,
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
    },
  },
  wechat: {
    miniapp: {
      appId: process.env.WECHAT_MINI_APP_ID ?? "",
      appSecret: process.env.WECHAT_MINI_APP_SECRET ?? "",
    },
  },
  mail: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? 465),
    secure: process.env.SMTP_SECURE !== "false",
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "",
  },
});
