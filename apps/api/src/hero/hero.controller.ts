import {
  BadRequestException, Controller, Delete, Get, NotFoundException, Param, Post, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { SkipThrottle } from '@nestjs/throttler';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { HERO_MAX_BYTES, HeroService, type HeroSlot } from './hero.service';

@Controller()
export class HeroController {
  constructor(private readonly hero: HeroService) {}

  /** Public: the current hero image for each slot (null = site default). */
  @Get('hero')
  @SkipThrottle()
  current() {
    return this.hero.current();
  }

  @Post('admin/hero/:slot')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: HERO_MAX_BYTES, files: 1 } }))
  async upload(@Param('slot') slot: string, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file provided');
    return { url: await this.hero.replace(this.slot(slot), file) };
  }

  @Delete('admin/hero/:slot')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async reset(@Param('slot') slot: string) {
    await this.hero.reset(this.slot(slot));
    return { url: null };
  }

  private slot(value: string): HeroSlot {
    if (!this.hero.isSlot(value)) throw new NotFoundException('Unknown hero slot');
    return value;
  }
}
