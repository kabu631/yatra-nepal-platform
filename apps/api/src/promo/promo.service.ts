import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { DiscountType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromoDto } from './dto/create-promo.dto';

@Injectable()
export class PromoService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Public: validate a promo code and return discount details ────────────

  async validate(code: string, bookingAmountPaisa: number) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const promo = await (this.prisma as any).promoCode.findUnique({ where: { code: code.toUpperCase() } });

    if (!promo || !promo.isActive)                       throw new BadRequestException('Invalid promo code.');
    if (promo.expiresAt && promo.expiresAt < new Date()) throw new BadRequestException('This promo code has expired.');
    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses)
      throw new BadRequestException('This promo code has reached its usage limit.');
    if (promo.minBookingAmount !== null && bookingAmountPaisa < promo.minBookingAmount)
      throw new BadRequestException(
        `Minimum booking amount is NPR ${promo.minBookingAmount / 100} to use this code.`,
      );

    const discount = this.computeDiscount(promo.discountType, promo.discountValue, bookingAmountPaisa);
    return { promoCodeId: promo.id, discount, code: promo.code };
  }

  // Validate + atomically increment usedCount in one call.
  // Called from BookingsService so no direct prisma.promoCode access leaks there.
  async applyCode(code: string, bookingAmountPaisa: number) {
    const result = await this.validate(code, bookingAmountPaisa);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (this.prisma as any).promoCode.update({
      where: { id: result.promoCodeId },
      data:  { usedCount: { increment: 1 } },
    });
    return result;
  }

  computeDiscount(type: DiscountType, value: number, totalPaisa: number): number {
    if (type === DiscountType.PERCENT) {
      return Math.min(Math.round((totalPaisa * value) / 100), totalPaisa);
    }
    return Math.min(value, totalPaisa);
  }

  // ── Admin CRUD ────────────────────────────────────────────────────────────

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private get db(): any { return this.prisma; }

  async list(page = 1, limit = 20) {
    const [total, data] = await Promise.all([
      this.db.promoCode.count(),
      this.db.promoCode.findMany({
        orderBy: { createdAt: 'desc' },
        skip:    (page - 1) * limit,
        take:    limit,
      }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async create(dto: CreatePromoDto) {
    return this.db.promoCode.create({
      data: { ...dto, code: dto.code.toUpperCase() },
    });
  }

  async update(id: string, dto: Partial<CreatePromoDto>) {
    await this.findOrFail(id);
    const data: Record<string, unknown> = { ...dto };
    if (dto.code) data['code'] = dto.code.toUpperCase();
    return this.db.promoCode.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOrFail(id);
    return this.db.promoCode.delete({ where: { id } });
  }

  private async findOrFail(id: string) {
    const promo = await this.db.promoCode.findUnique({ where: { id } });
    if (!promo) throw new NotFoundException('Promo code not found');
    return promo;
  }
}
