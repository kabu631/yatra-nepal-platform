import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProductsService } from '../products/products.service';
import { CreateProductDto } from '../products/dto/create-product.dto';
import { UpdateProductDto } from '../products/dto/update-product.dto';
import { CreateDepartureDto } from '../products/dto/create-departure.dto';
import { UpdateDepartureDto } from '../products/dto/update-departure.dto';

@Controller('admin/products')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class ProductsAdminController {
  constructor(private readonly productsService: ProductsService) {}

  // ── Products ─────────────────────────────────────────────────────────────

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Get()
  findAll() {
    return this.productsService.findAll(true); // admin sees all including inactive
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }

  // ── Departures ───────────────────────────────────────────────────────────

  @Post(':productId/departures')
  addDeparture(@Param('productId') productId: string, @Body() dto: CreateDepartureDto) {
    return this.productsService.addDeparture(productId, dto);
  }

  @Get(':productId/departures')
  listDepartures(@Param('productId') productId: string) {
    return this.productsService.listDepartures(productId);
  }

  @Patch('departures/:id')
  updateDeparture(@Param('id') id: string, @Body() dto: UpdateDepartureDto) {
    return this.productsService.updateDeparture(id, dto);
  }

  @Delete('departures/:id')
  removeDeparture(@Param('id') id: string) {
    return this.productsService.removeDeparture(id);
  }
}
