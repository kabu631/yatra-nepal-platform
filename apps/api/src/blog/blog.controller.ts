import { Controller, Get, Param } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { BlogService } from './blog.service';

// Public, cached reads rendered server-side by the website: every page view reaches
// the API from the web server's single IP, so a per-IP limit would throttle the site itself.
@SkipThrottle()
@Controller('blog')
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Get()
  findAll() { return this.blogService.findAllPublished(); }

  @Get(':slug')
  findOne(@Param('slug') slug: string) { return this.blogService.findBySlug(slug); }
}
