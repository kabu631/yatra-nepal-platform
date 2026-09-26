import { Controller, Get, Param } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { CmsService } from './cms.service';

// Public, cached reads rendered server-side by the website: every page view reaches
// the API from the web server's single IP, so a per-IP limit would throttle the site itself.
@SkipThrottle()
@Controller('cms')
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Get(':slug')
  getBySlug(@Param('slug') slug: string) {
    return this.cmsService.findBySlug(slug);
  }
}
