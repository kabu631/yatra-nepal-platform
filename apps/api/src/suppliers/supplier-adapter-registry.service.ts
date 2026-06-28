import { Injectable } from '@nestjs/common';
import { SupplierAdapter } from '../common/interfaces/supplier-adapter.interface';
import { ServiceCategory } from '@prisma/client';

@Injectable()
export class SupplierAdapterRegistry {
  private readonly adapters = new Map<ServiceCategory, SupplierAdapter<any, any, any, any>>();

  register(category: ServiceCategory, adapter: SupplierAdapter<any, any, any, any>) {
    this.adapters.set(category, adapter);
  }

  get(category: ServiceCategory): SupplierAdapter<any, any, any, any> | undefined {
    return this.adapters.get(category);
  }
}
