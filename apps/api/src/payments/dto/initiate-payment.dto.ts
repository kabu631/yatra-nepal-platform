import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { PaymentProvider } from '@prisma/client';

export class InitiatePaymentDto {
  @IsString()
  @IsNotEmpty()
  bookingId!: string;

  @IsEnum(PaymentProvider)
  provider!: PaymentProvider;
}
