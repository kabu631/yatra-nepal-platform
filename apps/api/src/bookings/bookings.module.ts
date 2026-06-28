import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { PaymentsModule } from '../payments/payments.module';
import { PromoModule } from '../promo/promo.module';
import { LoyaltyModule } from '../loyalty/loyalty.module';

@Module({
  imports: [PaymentsModule, PromoModule, LoyaltyModule],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
