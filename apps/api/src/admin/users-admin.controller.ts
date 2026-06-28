import {
  BadRequestException, Body, Controller, Delete, ForbiddenException,
  Get, Param, Patch, UseGuards, Req,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { IsEnum } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

class UpdateUserRoleDto {
  @IsEnum(UserRole) role!: UserRole;
}

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class UsersAdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, email: true, fullName: true, phone: true,
        role: true, createdAt: true,
        _count: { select: { bookings: true } },
      },
    });
  }

  @Patch(':id/role')
  updateRole(@Param('id') id: string, @Body() dto: UpdateUserRoleDto) {
    return this.prisma.user.update({
      where: { id },
      data: { role: dto.role },
      select: { id: true, email: true, fullName: true, role: true },
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: { user: { id: string } }) {
    if (id === req.user.id) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        role: true,
        _count: { select: { bookings: true, blogPosts: true } },
      },
    });
    if (!user) throw new BadRequestException('User not found');
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Cannot delete another admin account');
    }
    if (user._count.bookings > 0) {
      throw new BadRequestException(
        `This user has ${user._count.bookings} booking(s). Cancel and delete all their bookings first.`,
      );
    }

    // Delete blog posts authored by user, then delete user
    await this.prisma.$transaction([
      this.prisma.loyaltyTransaction.deleteMany({ where: { userId: id } }),
      this.prisma.blogPost.deleteMany({ where: { authorId: id } }),
      this.prisma.user.delete({ where: { id } }),
    ]);
    return { deleted: true };
  }
}
