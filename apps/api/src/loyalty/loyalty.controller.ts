import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, CurrentUserPayload } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LoyaltyService } from './loyalty.service';

@Controller('loyalty')
@UseGuards(JwtAuthGuard)
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get('my')
  getMyBalance(@CurrentUser() user: CurrentUserPayload) {
    return this.loyaltyService.getBalance(user.id);
  }

  // Returns the NPR paisa discount for the requested points — does NOT deduct yet.
  @Post('redeem-preview')
  previewRedemption(
    @CurrentUser() user: CurrentUserPayload,
    @Body('points') points: number,
  ) {
    return this.loyaltyService.previewRedemption(user.id, points);
  }
}
