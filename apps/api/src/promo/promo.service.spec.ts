import { Test } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DiscountType } from '@prisma/client';
import { PromoService } from './promo.service';
import { PrismaService } from '../prisma/prisma.service';

describe('PromoService', () => {
  let service: PromoService;
  let findUnique: jest.Mock;
  let executeRaw: jest.Mock;
  let create: jest.Mock;

  const promo = (over: Partial<Record<string, unknown>> = {}) => ({
    id: 'promo-1',
    code: 'NAMASTE10',
    discountType: DiscountType.PERCENT,
    discountValue: 10,
    minBookingAmount: null,
    maxUses: null,
    usedCount: 0,
    isActive: true,
    expiresAt: null,
    ...over,
  });

  beforeEach(async () => {
    findUnique = jest.fn();
    executeRaw = jest.fn().mockResolvedValue(1);
    create = jest.fn();
    const module = await Test.createTestingModule({
      providers: [
        PromoService,
        { provide: PrismaService, useValue: { promoCode: { findUnique, create }, $executeRaw: executeRaw } },
      ],
    }).compile();
    service = module.get(PromoService);
  });

  it('applies a percentage discount in any currency', async () => {
    findUnique.mockResolvedValue(promo());
    await expect(service.validate('namaste10', 50_000, 'USD')).resolves.toMatchObject({ discount: 5_000 });
  });

  it('never treats a fixed NPR discount as US cents', async () => {
    findUnique.mockResolvedValue(promo({ discountType: DiscountType.FIXED, discountValue: 100_000 }));
    await expect(service.validate('FLAT1000', 120_000, 'USD')).rejects.toThrow(BadRequestException);
    await expect(service.validate('FLAT1000', 500_000, 'NPR')).resolves.toMatchObject({ discount: 100_000 });
  });

  it('only honours minimum-spend codes on NPR bookings', async () => {
    findUnique.mockResolvedValue(promo({ minBookingAmount: 1_000_000 }));
    await expect(service.validate('BIGTRIP', 2_000_000, 'USD')).rejects.toThrow(BadRequestException);
    await expect(service.validate('BIGTRIP', 500_000, 'NPR')).rejects.toThrow(/Minimum booking amount/);
  });

  it('rejects expired, inactive and used-up codes', async () => {
    findUnique.mockResolvedValueOnce(promo({ expiresAt: new Date(Date.now() - 1000) }));
    await expect(service.validate('OLD', 10_000)).rejects.toThrow(/expired/);
    findUnique.mockResolvedValueOnce(promo({ isActive: false }));
    await expect(service.validate('OFF', 10_000)).rejects.toThrow(/Invalid/);
    findUnique.mockResolvedValueOnce(promo({ maxUses: 5, usedCount: 5 }));
    await expect(service.validate('GONE', 10_000)).rejects.toThrow(/usage limit/);
  });

  it('rejects blank codes without querying the database', async () => {
    await expect(service.validate('   ', 10_000)).rejects.toThrow(BadRequestException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('refuses the use when another checkout claimed the last one first', async () => {
    findUnique.mockResolvedValue(promo({ maxUses: 1, usedCount: 0 }));
    executeRaw.mockResolvedValue(0); // the conditional UPDATE matched no row
    await expect(service.applyCode('LAST', 10_000)).rejects.toThrow(/usage limit/);
  });

  it('counts the use through the transaction it is given', async () => {
    findUnique.mockResolvedValue(promo());
    const tx = { promoCode: { findUnique }, $executeRaw: jest.fn().mockResolvedValue(1) };
    await service.applyCode('NAMASTE10', 10_000, 'NPR', tx as never);
    expect(tx.$executeRaw).toHaveBeenCalled();
    expect(executeRaw).not.toHaveBeenCalled();
  });

  it('caps percentage discounts at 100%', () => {
    expect(service.computeDiscount(DiscountType.PERCENT, 250, 10_000)).toBe(10_000);
  });

  it('will not create a percentage code above 100', async () => {
    await expect(
      service.create({ code: 'HUGE', discountType: DiscountType.PERCENT, discountValue: 150 }),
    ).rejects.toThrow(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });
});
