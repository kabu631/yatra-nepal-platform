import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { FakeProvider } from './providers/fake.provider';
import { EsewaProvider } from './providers/esewa.provider';
import { KhaltiProvider } from './providers/khalti.provider';
import { ConnectIpsProvider } from './providers/connectips.provider';
import { StripeProvider } from './providers/stripe.provider';

@Module({
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    FakeProvider,
    EsewaProvider,
    KhaltiProvider,
    ConnectIpsProvider,
    StripeProvider,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
