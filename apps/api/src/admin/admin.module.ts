import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { SuppliersAdminController } from './suppliers-admin.controller';
import { ProductsAdminController } from './products-admin.controller';
import { BookingsAdminController } from './bookings-admin.controller';
import { UsersAdminController } from './users-admin.controller';
import { SuppliersModule } from '../suppliers/suppliers.module';
import { ProductsModule } from '../products/products.module';
import { BookingsModule } from '../bookings/bookings.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ContactModule } from '../contact/contact.module';

@Module({
  imports: [SuppliersModule, ProductsModule, BookingsModule, PrismaModule, ContactModule],
  controllers: [AdminController, SuppliersAdminController, ProductsAdminController, BookingsAdminController, UsersAdminController],
})
export class AdminModule {}
