import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/slugify';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSupplierDto) {
    const slug = dto.slug ?? slugify(dto.name);
    const taken = await this.prisma.supplier.findUnique({ where: { slug } });
    if (taken) throw new ConflictException(`Slug "${slug}" is already taken`);

    const emailTaken = await this.prisma.supplier.findUnique({ where: { email: dto.email } });
    if (emailTaken) throw new ConflictException(`Email "${dto.email}" is already registered`);

    return this.prisma.supplier.create({
      data: { name: dto.name, slug, email: dto.email, phone: dto.phone, description: dto.description, commissionPercent: dto.commissionPercent },
    });
  }

  findAll() {
    return this.prisma.supplier.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  }

  async findOne(id: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!supplier) throw new NotFoundException(`Supplier ${id} not found`);
    return supplier;
  }

  async update(id: string, dto: UpdateSupplierDto) {
    await this.findOne(id);
    return this.prisma.supplier.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.supplier.update({ where: { id }, data: { isActive: false } });
  }
}
