import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  /** Plain-text body; the HTML version is built from the same content. */
  text: string;
  html?: string;
  replyTo?: string;
}

/**
 * Sends email over SMTP — works with any provider (Gmail/Workspace, Zoho, Brevo,
 * SendGrid, Resend, Amazon SES…). Configure SMTP_HOST, SMTP_PORT, SMTP_USER,
 * SMTP_PASS and MAIL_FROM. Without SMTP_HOST, messages are only logged, so
 * development works with no mail account.
 *
 * Sending never throws: an email failure must not undo a booking or a sign-up.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const port = Number(config.get<string>('SMTP_PORT') ?? 587);
    this.from = config.get<string>('MAIL_FROM') ?? 'Yatra Nepal <no-reply@yatranepal.com>';
    this.transporter = host
      ? nodemailer.createTransport({
          host,
          port,
          // 465 is implicit TLS; 587/25 upgrade with STARTTLS.
          secure: config.get<string>('SMTP_SECURE') ? config.get<string>('SMTP_SECURE') === 'true' : port === 465,
          auth: config.get<string>('SMTP_USER')
            ? { user: config.get<string>('SMTP_USER'), pass: config.get<string>('SMTP_PASS') }
            : undefined,
        })
      : null;
    if (!this.transporter) this.logger.warn('SMTP_HOST is not set — emails will be logged instead of sent');
  }

  get enabled(): boolean {
    return this.transporter !== null;
  }

  /** Returns true if the message was handed to the mail server. */
  async send(message: MailMessage): Promise<boolean> {
    if (!this.transporter) {
      this.logger.log(`[email not sent — no SMTP] to=${message.to} subject="${message.subject}"\n${message.text}`);
      return false;
    }
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: message.to,
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html ?? layout(message.subject, message.text),
      });
      return true;
    } catch (err) {
      this.logger.error(`Could not send "${message.subject}" to ${message.to}: ${(err as Error).message}`);
      return false;
    }
  }
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A simple branded HTML email: paragraphs from the text, links made clickable. */
export function layout(title: string, text: string, button?: { label: string; href: string }): string {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px;line-height:1.6">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
  const cta = button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.href)}" style="background:#ff5b00;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;display:inline-block">${escapeHtml(button.label)}</a></p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#f5f2ec;font-family:Segoe UI,Arial,sans-serif;color:#19284d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff">
<tr><td style="background:#19284d;padding:20px 28px;font-size:20px;font-weight:800;color:#fff">Yatra<span style="color:#ff5b00">Nepal</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 20px;font-size:20px">${escapeHtml(title)}</h1>
${paragraphs}${cta}
</td></tr></table></td></tr></table></body></html>`;
}
