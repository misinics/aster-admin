import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createTransport, type Transporter } from "nodemailer";

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter?: Transporter;

  constructor(private readonly config: ConfigService) {}

  private getTransporter() {
    if (this.transporter) return this.transporter;
    const host = this.config.get<string>("mail.host");
    const user = this.config.get<string>("mail.user");
    const pass = this.config.get<string>("mail.pass");
    if (!host || !user || !pass) {
      throw new ServiceUnavailableException("邮件服务未配置，请联系管理员");
    }
    this.transporter = createTransport({
      host,
      port: this.config.get<number>("mail.port") ?? 465,
      secure: this.config.get<boolean>("mail.secure") ?? true,
      auth: { user, pass },
    });
    return this.transporter;
  }

  async sendPasswordResetCode(to: string, code: string, ttlMinutes: number) {
    const appName = this.config.get<string>("app.name") ?? "管理系统";
    const from = this.config.get<string>("mail.from") || this.config.get<string>("mail.user");
    try {
      await this.getTransporter().sendMail({
        from: `"${appName}" <${from}>`,
        to,
        subject: `【${appName}】密码重置验证码`,
        html: [
          `<div style="font-family:'PingFang SC','Microsoft YaHei',sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">`,
          `<h2 style="margin:0 0 16px;color:#111827;">密码重置验证码</h2>`,
          `<p style="color:#4b5563;">您正在找回登录密码，验证码为：</p>`,
          `<p style="font-size:32px;font-weight:700;letter-spacing:8px;color:#2563eb;margin:16px 0;">${code}</p>`,
          `<p style="color:#6b7280;font-size:13px;">验证码 ${ttlMinutes} 分钟内有效。如非本人操作，请忽略本邮件。</p>`,
          `</div>`,
        ].join(""),
      });
    } catch (error) {
      this.logger.error(
        `Send password reset mail to ${to} failed`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException("验证码邮件发送失败，请稍后重试");
    }
  }
}
