import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CmsService } from './cms.service';
import { CreateCmsPageDto } from './dto/create-cms-page.dto';
import { UpdateCmsPageDto } from './dto/update-cms-page.dto';

@Controller('admin/cms')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class CmsAdminController {
  constructor(private readonly cmsService: CmsService) {}

  @Get()
  findAll() { return this.cmsService.findAll(); }

  @Post('seed-defaults')
  seedDefaults() { return this.cmsService.seedDefaults(); }

  @Get('by-slug/:slug')
  findBySlug(@Param('slug') slug: string) { return this.cmsService.findBySlugAdmin(slug); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.cmsService.findById(id); }

  @Post()
  create(@Body() dto: CreateCmsPageDto) { return this.cmsService.create(dto); }

  @Patch('by-slug/:slug')
  updateBySlug(@Param('slug') slug: string, @Body() dto: UpdateCmsPageDto) {
    return this.cmsService.upsertBySlug(slug, dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCmsPageDto) { return this.cmsService.update(id, dto); }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.cmsService.remove(id); }
}
