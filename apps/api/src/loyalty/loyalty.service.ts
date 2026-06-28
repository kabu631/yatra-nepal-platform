import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// 1 loyalty point = 1 NPR = 100 paisa
export const POINTS_PER_NPR = 1;
export const PAISA_PER_POINT = 100;

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  async getBalance(userId: string) {
    const transactions = await this.prisma.loyaltyTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        points: true,
        referenceType: true,
        referenceId: true,
        description: true,
        createdAt: true,
      },
    });

    // Balance is always the live sum — never a stored mutable field
    const balance = transactions.reduce((sum, t) => sum + t.points, 0);

    return { balance, transactions };
  }

  // Returns the paisa value that the requested points are worth.
  // Called before booking creation — does NOT write to DB here; the booking
  // service commits the ledger row inside its transaction.
  async previewRedemption(userId: string, pointsToRedeem: number): Promise<{ discountPaisa: number }> {
    if (pointsToRedeem <= 0) throw new BadRequestException('Points must be positive.');

    const { balance } = await this.getBalance(userId);
    if (pointsToRedeem > balance) {
      throw new BadRequestException(`You only have ${balance} loyalty points.`);
    }

    const discountPaisa = pointsToRedeem * PAISA_PER_POINT;
    return { discountPaisa };
  }

  // Called inside a transaction from BookingsService to record the redemption.
  async recordRedemption(
    tx: PrismaService,
    userId: string,
    bookingId: string,
    pointsToRedeem: number,
  ) {
    return tx.loyaltyTransaction.create({
      data: {
        userId,
        bookingId,
        points:        -pointsToRedeem,
        referenceType: 'REDEMPTION',
        referenceId:   bookingId,
        description:   `Redeemed ${pointsToRedeem} points on booking`,
      },
    });
  }
}
