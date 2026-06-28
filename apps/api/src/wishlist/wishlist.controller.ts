import { Body, Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WishlistService } from './wishlist.service';

interface AuthReq { user: { id: string } }

@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  list(@Request() req: AuthReq) {
    return this.wishlistService.list(req.user.id);
  }

  @Get('ids')
  ids(@Request() req: AuthReq) {
    return this.wishlistService.ids(req.user.id);
  }

  @Post('toggle')
  toggle(@Request() req: AuthReq, @Body('packageId') packageId: string) {
    return this.wishlistService.toggle(req.user.id, packageId);
  }
}
