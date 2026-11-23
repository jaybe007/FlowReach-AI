import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'List all business industries and categories' })
  @ApiQuery({ name: 'parentOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'search', required: false, type: String })
  async findAll(
    @Query('parentOnly') parentOnly?: string,
    @Query('search') search?: string,
  ) {
    return this.categoriesService.findAll({
      parentOnly: parentOnly === 'true',
      search,
    });
  }

  @Get(':code')
  @ApiOperation({ summary: 'Get category by unique code' })
  async findByCode(@Param('code') code: string) {
    return this.categoriesService.findByCode(code);
  }
}
