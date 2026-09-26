import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { SkipThrottle } from '@nestjs/throttler';
import { CatalogService } from './catalog.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';

// Public, cached reads rendered server-side by the website: every page view reaches
// the API from the web server's single IP, so a per-IP limit would throttle the site itself.
@SkipThrottle()
@Controller('catalog')
@UseInterceptors(CacheInterceptor)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  list(@Query() query: CatalogQueryDto) {
    return this.catalogService.list(query);
  }

  /** Ready-made "frequently booked together" combos. Declared before :slug so it isn't read as one. */
  @Get('bundles/popular')
  popularBundles() {
    return this.catalogService.popularBundles();
  }

  @Get(':slug')
  getBySlug(@Param('slug') slug: string) {
    return this.catalogService.getBySlug(slug);
  }
}
