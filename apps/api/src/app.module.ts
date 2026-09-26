import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validate } from './config/env.validation';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { CacheModule } from '@nestjs/cache-manager';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CacheInvalidationService } from './common/cache-invalidation.service';
import { CommonModule } from './common/common.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { CatalogModule } from './catalog/catalog.module';
import { BookingsModule } from './bookings/bookings.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { PaymentsModule } from './payments/payments.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { ProductsModule } from './products/products.module';
import { CmsModule } from './cms/cms.module';
import { BlogModule } from './blog/blog.module';
import { ContactModule } from './contact/contact.module';
import { UploadsModule } from './uploads/uploads.module';
import { ReviewsModule } from './reviews/reviews.module';
import { WishlistModule } from './wishlist/wishlist.module';
import { PromoModule } from './promo/promo.module';
import { ItineraryModule } from './itinerary/itinerary.module';
import { HeroModule } from './hero/hero.module';
import { SettingsModule } from './settings/settings.module';
import { MailModule } from './mail/mail.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 60 }]),
    ScheduleModule.forRoot(),
    CacheModule.register({
      isGlobal: true,
      ttl: 300_000, // 5 minutes default TTL
      max: 1000,    // Maximum 1000 items in cache
    }),
    CommonModule,
    PrismaModule,
    AuthModule,
    AdminModule,
    CatalogModule,
    BookingsModule,
    LoyaltyModule,
    PaymentsModule,
    SuppliersModule,
    ProductsModule,
    CmsModule,
    BlogModule,
    ContactModule,
    UploadsModule,
    ReviewsModule,
    WishlistModule,
    PromoModule,
    ItineraryModule,
    HeroModule,
    SettingsModule,
    MailModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    CacheInvalidationService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
  exports: [CacheInvalidationService],
})
export class AppModule {}
