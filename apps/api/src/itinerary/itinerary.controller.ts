import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Put, UseGuards,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { ItineraryService } from './itinerary.service';
import { UpsertItineraryDto } from './dto/upsert-itinerary-day.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('itinerary')
export class ItineraryController {
  constructor(private readonly itineraryService: ItineraryService) {}

  /** Public — get all days for a package by packageId (rendered server-side, so not IP-throttled) */
  @SkipThrottle()
  @Get(':packageId')
  listByPackageId(@Param('packageId') packageId: string) {
    return this.itineraryService.listForPackage(packageId);
  }

  /** Public — get all days for a package by slug (used by catalog detail page) */
  @SkipThrottle()
  @Get('by-slug/:slug')
  listBySlug(@Param('slug') slug: string) {
    return this.itineraryService.listForPackageBySlug(slug);
  }

  /** Admin — bulk save (upsert) all days for a package */
  @Put('admin/:packageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  upsert(
    @Param('packageId') packageId: string,
    @Body() dto: UpsertItineraryDto,
  ) {
    return this.itineraryService.upsert(packageId, dto);
  }

  /** Admin — remove a single day */
  @Delete('admin/:packageId/:dayNumber')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  deleteDay(
    @Param('packageId') packageId: string,
    @Param('dayNumber', ParseIntPipe) dayNumber: number,
  ) {
    return this.itineraryService.deleteDay(packageId, dayNumber);
  }
}
