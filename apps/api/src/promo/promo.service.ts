import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { Currency, DiscountType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromoDto } from './dto/create-promo.dto';
import { UpdatePromoDto } from './dto/update-promo.dto';

/** The Prisma client or an open transaction. */
type PromoDb = Pick<Prisma.TransactionClient, 'promoCode' | '$executeRaw'>;

function assertPercentRange(type: DiscountType | undefined, value: number | undefined) {
  if (type === DiscountType.PERCENT && value !== undefined && value > 100) {
    throw new BadRequestException('A percentage discount can be at most 100.');
  }
}

@Injectable()
export class PromoService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Public: validate a promo code and return discount details ────────────

  /**
   * Check a code against a booking subtotal (smallest unit of `currency`).
   * Fixed amounts and minimum spends are stored in NPR paisa, so codes that use
   * them only apply to NPR bookings — they are never reinterpreted as cents.
   */
  async validate(code: string, bookingAmount: number, currency: Currency | 'NPR' | 'USD' = Currency.NPR, db: PromoDb = this.prisma) {
    const normalised = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!normalised) throw new BadRequestException('Enter a promo code.');
    if (!Number.isFinite(bookingAmount) || bookingAmount < 0) throw new BadRequestException('Invalid booking amount.');

    const promo = await db.promoCode.findUnique({ where: { code: normalised } });

    if (!promo || !promo.isActive)                       throw new BadRequestException('Invalid promo code.');
    if (promo.expiresAt && promo.expiresAt < new Date()) throw new BadRequestException('This promo code has expired.');
    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses)
      throw new BadRequestException('This promo code has reached its usage limit.');
    if (currency !== Currency.NPR && (promo.discountType === DiscountType.FIXED || promo.minBookingAmount !== null))
      throw new BadRequestException('This promo code can only be used on bookings paid in NPR.');
    if (promo.minBookingAmount !== null && bookingAmount < promo.minBookingAmount)
      throw new BadRequestException(
        `Minimum booking amount is NPR ${(promo.minBookingAmount / 100).toLocaleString('en-IN')} to use this code.`,
      );

    const discount = this.computeDiscount(promo.discountType, promo.discountValue, bookingAmount);
    return { promoCodeId: promo.id, discount, code: promo.code, currency };
  }

  /**
   * Validate and count one use. Pass the booking transaction as `db` so a failed
   * booking doesn't burn a use; the conditional UPDATE also stops two checkouts
   * racing past `maxUses`.
   */
  async applyCode(code: string, bookingAmount: number, currency: Currency | 'NPR' | 'USD' = Currency.NPR, db: PromoDb = this.prisma) {
    const result = await this.validate(code, bookingAmount, currency, db);
    const claimed = await db.$executeRaw`
      UPDATE promo_codes
         SET "usedCount" = "usedCount" + 1
       WHERE id = ${result.promoCodeId}
         AND ("maxUses" IS NULL OR "usedCount" < "maxUses")
    `;
    if (claimed === 0) throw new BadRequestException('This promo code has reached its usage limit.');
    return result;
  }

  computeDiscount(type: DiscountType, value: number, total: number): number {
    if (type === DiscountType.PERCENT) {
      return Math.min(Math.round((total * Math.min(value, 100)) / 100), total);
    }
    return Math.min(value, total);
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
    assertPercentRange(dto.discountType, dto.discountValue);
    return this.db.promoCode.create({
      data: { ...dto, code: dto.code.toUpperCase() },
    });
  }

  async update(id: string, dto: UpdatePromoDto) {
    const existing = await this.findOrFail(id);
    assertPercentRange(dto.discountType ?? existing.discountType, dto.discountValue ?? existing.discountValue);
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
