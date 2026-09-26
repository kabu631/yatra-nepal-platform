import {
  Body, Controller, Get, Param, Patch, Post, Query, Request, UseGuards,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';

interface AuthReq { user: { id: string; role: UserRole } }

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // Public — list approved reviews for a package (rendered server-side, so not IP-throttled)
  @SkipThrottle()
  @Get('package/:packageId')
  listForPackage(
    @Param('packageId') packageId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reviewsService.listForPackage(
      packageId,
      page  ? parseInt(page,  10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  // Authenticated customer — submit a review
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Request() req: AuthReq, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(req.user.id, dto);
  }

  // Admin — list pending reviews
  @Get('admin/pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  listPending(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.reviewsService.listPending(
      page  ? parseInt(page,  10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  // Admin — approve or reject a review
  @Patch('admin/:id/moderate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  moderate(
    @Param('id') id: string,
    @Body('action') action: 'approve' | 'reject',
    @Request() req: AuthReq,
  ) {
    return this.reviewsService.moderate(id, action, req.user.role);
  }
}
