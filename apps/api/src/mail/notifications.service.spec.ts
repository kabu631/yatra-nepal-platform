import { NotificationsService } from './notifications.service';
import { MailService } from './mail.service';

const config = (values: Record<string, string>) => ({ get: (key: string) => values[key] }) as never;

describe('NotificationsService', () => {
  let send: jest.Mock;
  let findUnique: jest.Mock;
  let service: NotificationsService;

  beforeEach(() => {
    send = jest.fn().mockResolvedValue(true);
    findUnique = jest.fn();
    service = new NotificationsService(
      { send } as unknown as MailService,
      { booking: { findUnique } } as never,
      config({ WEB_ORIGIN: 'https://yatra.example,https://www.yatra.example', MAIL_ADMIN_TO: 'team@yatra.example' }),
    );
  });

  it('emails a one-hour reset link to the site', async () => {
    await service.passwordReset('sita@example.com', 'Sita', 'abc123');
    const mail = send.mock.calls[0][0];
    expect(mail.to).toBe('sita@example.com');
    expect(mail.text).toContain('https://yatra.example/reset-password?token=abc123');
    expect(mail.html).toContain('Choose a new password');
  });

  it('confirms a paid booking with its dates, add-ons and total', async () => {
    findUnique.mockResolvedValue({
      id: 'bk-1',
      contactEmail: 'ram@example.com',
      numberOfTravelers: 2,
      totalAmount: 9_000_000,
      totalCurrency: 'NPR',
      user: { fullName: 'Ram' },
      package: { title: 'Everest Base Camp Trek', location: 'Khumbu' },
      departure: { startDate: new Date('2026-10-01'), endDate: new Date('2026-10-14') },
      addons: [
        { totalAmount: 2_000_000, totalCurrency: 'NPR', package: { title: 'Paragliding' }, departure: { startDate: new Date('2026-10-16') } },
      ],
    });
    await service.bookingConfirmed('bk-1');
    const mail = send.mock.calls[0][0];
    expect(mail.to).toBe('ram@example.com');
    expect(mail.subject).toBe('Booking confirmed: Everest Base Camp Trek');
    expect(mail.text).toContain('1 Oct 2026 – 14 Oct 2026');
    expect(mail.text).toContain('Paragliding');
    expect(mail.text).toContain('Total paid: NPR 1,10,000');
    expect(mail.text).toContain('https://yatra.example/bookings/bk-1');
  });

  it('never throws when the booking lookup fails', async () => {
    findUnique.mockRejectedValue(new Error('db down'));
    await expect(service.bookingConfirmed('bk-1')).resolves.toBeUndefined();
    expect(send).not.toHaveBeenCalled();
  });

  it('forwards contact messages to the team with reply-to set to the sender', async () => {
    await service.contactMessage({ name: 'Anna', email: 'anna@example.com', subject: 'Custom Trek', message: 'Hi!' });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: 'team@yatra.example', replyTo: 'anna@example.com' }));
  });
});

describe('MailService', () => {
  it('logs instead of sending when SMTP is not configured', async () => {
    const mail = new MailService(config({}));
    expect(mail.enabled).toBe(false);
    await expect(mail.send({ to: 'a@b.c', subject: 'Hi', text: 'Hello' })).resolves.toBe(false);
  });
});
