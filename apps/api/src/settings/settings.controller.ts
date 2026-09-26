import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SettingsService } from './settings.service';
import { ContactMapDto } from './contact-map.dto';

@Controller()
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  /** Public: the contact page map (disabled until set in the admin). */
  @Get('settings/contact-map')
  @SkipThrottle()
  async contactMap() {
    return (await this.settings.contactMap()) ?? { enabled: false, location: '', embedUrl: null, zoom: 15 };
  }

  @Put('admin/settings/contact-map')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  saveContactMap(@Body() dto: ContactMapDto) {
    return this.settings.saveContactMap(dto);
  }
}
