import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SUPPORTED_COUNTRIES } from '@flowreach/shared';

@Injectable()
export class LocationsService {
  private readonly logger = new Logger(LocationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAllCountries(activeOnly = true) {
    let countries = await this.prisma.country.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { name: 'asc' },
    });

    if (countries.length === 0) {
      await this.seedDefaultCountries();
      countries = await this.prisma.country.findMany({
        where: activeOnly ? { isActive: true } : undefined,
        orderBy: { name: 'asc' },
      });
    }

    return countries;
  }

  async findCountryByCode(code: string) {
    const country = await this.prisma.country.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        locations: {
          take: 50,
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!country) {
      throw new NotFoundException(`Country with code '${code}' not found`);
    }

    return country;
  }

  async findLocations(countryCode?: string, search?: string) {
    const where: any = {};
    if (countryCode) {
      where.countryCode = countryCode.toUpperCase();
    }
    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    return this.prisma.geographicLocation.findMany({
      where,
      orderBy: { name: 'asc' },
      take: 50,
    });
  }

  /**
   * Haversine formula to compute great-circle distance between two coordinates in meters
   */
  calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371e3; // Earth radius in meters
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) *
        Math.cos(phi2) *
        Math.sin(deltaLambda / 2) *
        Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.round(R * c);
  }

  private async seedDefaultCountries() {
    this.logger.log('Seeding default international countries...');
    for (const c of SUPPORTED_COUNTRIES) {
      await this.prisma.country.upsert({
        where: { code: c.code },
        update: {
          name: c.name,
          currency: c.currency,
          phonePrefix: c.phonePrefix,
          latitude: c.lat,
          longitude: c.lng,
        },
        create: {
          code: c.code,
          name: c.name,
          currency: c.currency,
          phonePrefix: c.phonePrefix,
          latitude: c.lat,
          longitude: c.lng,
        },
      });
    }
    this.logger.log(`Seeded ${SUPPORTED_COUNTRIES.length} countries.`);
  }
}
