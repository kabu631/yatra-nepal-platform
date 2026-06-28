import { Controller, Get, Param } from '@nestjs/common';
import { BlogService } from './blog.service';

@Controller('blog')
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Get()
  findAll() { return this.blogService.findAllPublished(); }

  @Get(':slug')
  findOne(@Param('slug') slug: string) { return this.blogService.findBySlug(slug); }
}
