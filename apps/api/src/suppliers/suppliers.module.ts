import { Global, Module } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { SupplierAdapterRegistry } from './supplier-adapter-registry.service';

@Global()
@Module({
  providers: [SuppliersService, SupplierAdapterRegistry],
  exports: [SuppliersService, SupplierAdapterRegistry],
})
export class SuppliersModule {}
