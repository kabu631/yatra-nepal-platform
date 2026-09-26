import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { MailService, layout } from './mail.service';

function money(amount: number, currency: string) {
  const value = amount / 100;
  return currency === 'USD'
    ? `$${value.toLocaleString('en-US', { minimumFractionDigits: amount % 100 ? 2 : 0, maximumFractionDigits: 2 })}`
    : `${currency} ${value.toLocaleString('en-IN')}`;
}

function day(date: Date) {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** The emails the platform sends. Every method is fire-and-forget safe. */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly web: string;
  private readonly adminTo: string | undefined;

  constructor(
    private readonly mail: MailService,
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.web = (config.get<string>('WEB_ORIGIN') ?? 'http://localhost:3000').split(',')[0].trim();
    this.adminTo = config.get<string>('MAIL_ADMIN_TO') || undefined;
  }

  async passwordReset(to: string, name: string, token: string) {
    const url = `${this.web}/reset-password?token=${token}`;
    const text = `Namaste ${name},\n\nWe received a request to reset your Yatra Nepal password. The link below works for one hour.\n\n${url}\n\nIf you didn't ask for this, you can ignore this email — your password stays the same.`;
    return this.mail.send({
      to,
      subject: 'Reset your Yatra Nepal password',
      text,
      html: layout(
        'Reset your password',
        `Namaste ${name},\n\nWe received a request to reset your Yatra Nepal password. The button below works for one hour.\n\nIf you didn't ask for this, you can ignore this email — your password stays the same.`,
        { label: 'Choose a new password', href: url },
      ),
    });
  }

  /** Sent when a booking is paid (or confirmed by an admin). Never throws. */
  async bookingConfirmed(bookingId: string): Promise<void> {
    try {
      const b = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
          user: { select: { fullName: true } },
          package: { select: { title: true, location: true } },
          departure: { select: { startDate: true, endDate: true } },
          addons: {
            where: { status: 'CONFIRMED' },
            include: { package: { select: { title: true } }, departure: { select: { startDate: true } } },
          },
        },
      });
      if (!b) return;
      const url = `${this.web}/bookings/${b.id}`;
      const addons = b.addons.map((a) => `• ${a.package.title} — ${day(a.departure.startDate)} · ${money(a.totalAmount, a.totalCurrency)}`);
      const total = b.totalAmount + b.addons.filter((a) => a.totalCurrency === b.totalCurrency).reduce((s, a) => s + a.totalAmount, 0);
      const details = [
        `Trip: ${b.package.title} (${b.package.location})`,
        `Dates: ${day(b.departure.startDate)} – ${day(b.departure.endDate)}`,
        `Travellers: ${b.numberOfTravelers}`,
        `Booking reference: ${b.id}`,
        ...(addons.length ? ['', 'Also booked:', ...addons] : []),
        '',
        `Total paid: ${money(total, b.totalCurrency)}`,
      ].join('\n');
      const intro = `Namaste ${b.user.fullName},\n\nYour booking is confirmed — thank you for travelling with us! Our team will be in touch before your trip with the final details.`;
      await this.mail.send({
        to: b.contactEmail,
        subject: `Booking confirmed: ${b.package.title}`,
        text: `${intro}\n\n${details}\n\nView your booking: ${url}`,
        html: layout('Your booking is confirmed', `${intro}\n\n${details}`, { label: 'View your booking', href: url }),
      });
    } catch (err) {
      this.logger.error(`Booking confirmation email failed for ${bookingId}: ${(err as Error).message}`);
    }
  }

  /** Tells the team about a new contact-form message (when MAIL_ADMIN_TO is set). Never throws. */
  async contactMessage(msg: { name: string; email: string; subject: string; message: string }): Promise<void> {
    if (!this.adminTo) return;
    try {
      await this.mail.send({
        to: this.adminTo,
        replyTo: msg.email,
        subject: `New message: ${msg.subject} — ${msg.name}`,
        text: `From: ${msg.name} <${msg.email}>\nSubject: ${msg.subject}\n\n${msg.message}\n\nReply to this email to answer, or open ${this.web}/admin/contact`,
      });
    } catch (err) {
      this.logger.error(`Contact notification failed: ${(err as Error).message}`);
    }
  }
}
