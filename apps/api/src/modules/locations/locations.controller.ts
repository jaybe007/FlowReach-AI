import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { LocationsService } from './locations.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Locations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get('countries')
  @ApiOperation({ summary: 'List all supported international countries' })
  async findAllCountries() {
    return this.locationsService.findAllCountries();
  }

  @Get('countries/:code')
  @ApiOperation({ summary: 'Get country details with administrative regions' })
  async findCountryByCode(@Param('code') code: string) {
    return this.locationsService.findCountryByCode(code);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search geographic locations (states, cities, regions)' })
  @ApiQuery({ name: 'countryCode', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async findLocations(
    @Query('countryCode') countryCode?: string,
    @Query('search') search?: string,
  ) {
    return this.locationsService.findLocations(countryCode, search);
  }
}
