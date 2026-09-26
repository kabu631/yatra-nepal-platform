import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheInvalidationService } from '../common/cache-invalidation.service';
import { CreateBlogPostDto } from './dto/create-blog-post.dto';
import { UpdateBlogPostDto } from './dto/update-blog-post.dto';

@Injectable()
export class BlogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  findAllPublished() {
    return this.prisma.blogPost.findMany({
      where: { isPublished: true },
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true, title: true, slug: true, excerpt: true,
        featuredImage: true, category: true, tags: true,
        publishedAt: true, createdAt: true,
        author: { select: { fullName: true } },
      },
    });
  }

  async findBySlug(slug: string) {
    const post = await this.prisma.blogPost.findUnique({
      where: { slug },
      include: { author: { select: { fullName: true } } },
    });
    if (!post || !post.isPublished) throw new NotFoundException(`Post "${slug}" not found`);
    return post;
  }

  findAll() {
    return this.prisma.blogPost.findMany({
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { fullName: true } } },
    });
  }

  async findById(id: string) {
    const post = await this.prisma.blogPost.findUnique({
      where: { id },
      include: { author: { select: { fullName: true } } },
    });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async create(dto: CreateBlogPostDto, authorId: string) {
    const { isPublished, ...rest } = dto;
    const post = await this.prisma.blogPost.create({
      data: {
        ...rest,
        authorId,
        isPublished: isPublished ?? false,
        publishedAt: isPublished ? new Date() : null,
      },
    });
    await this.cacheInvalidation.invalidateContent('blog');
    return post;
  }

  async update(id: string, dto: UpdateBlogPostDto) {
    const post = await this.findById(id);
    const { isPublished, ...rest } = dto;
    const updated = await this.prisma.blogPost.update({
      where: { id },
      data: {
        ...rest,
        ...(isPublished !== undefined ? {
          isPublished,
          publishedAt: isPublished && !post.isPublished ? new Date() : post.publishedAt,
        } : {}),
      },
    });
    await this.cacheInvalidation.invalidateContent('blog');
    return updated;
  }

  async remove(id: string) {
    await this.findById(id);
    const deleted = await this.prisma.blogPost.delete({ where: { id } });
    await this.cacheInvalidation.invalidateContent('blog');
    return deleted;
  }
}
