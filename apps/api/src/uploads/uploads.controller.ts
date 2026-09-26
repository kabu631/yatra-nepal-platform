import {
  Controller, Post, UploadedFile, UseGuards, UseInterceptors,
  BadRequestException, PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { join } from 'path';
import { UPLOADS_DIR } from '../common/uploads-dir';
import { IMAGE_EXT, hasValidImageSignature } from '../common/image-signature';
import { randomUUID } from 'crypto';
import { readFile, unlink } from 'fs/promises';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_SIZE     = 5 * 1024 * 1024; // 5 MB

@Controller('admin/uploads')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class UploadsController {
  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(UPLOADS_DIR, 'images'),
        filename: (_req, file, cb) => {
          const name = `${randomUUID()}${IMAGE_EXT[file.mimetype]}`;
          cb(null, name);
        },
      }),
      limits: { fileSize: MAX_SIZE, files: 1 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME.has(file.mimetype)) {
          return cb(new BadRequestException('Only JPEG, PNG, WebP and GIF images are allowed'), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file provided');
    if (file.size > MAX_SIZE) throw new PayloadTooLargeException('Image must be under 5 MB');

    const bytes = await readFile(file.path);
    if (!hasValidImageSignature(bytes, file.mimetype)) {
      await unlink(file.path).catch(() => undefined);
      throw new BadRequestException('The uploaded file content is not a valid image');
    }

    const apiBase = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 4000}`;
    return {
      url:          `${apiBase}/uploads/images/${file.filename}`,
      filename:     file.filename,
      originalName: file.originalname,
      size:         file.size,
      mimeType:     file.mimetype,
    };
  }
}
