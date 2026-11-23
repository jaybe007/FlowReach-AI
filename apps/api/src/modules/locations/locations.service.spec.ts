import { Test, TestingModule } from '@nestjs/testing';
import { LocationsService } from './locations.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('LocationsService', () => {
  let service: LocationsService;
  let prisma: PrismaService;

  const mockCountries = [
    { code: 'NG', name: 'Nigeria', currency: 'NGN', phonePrefix: '+234', isActive: true, locations: [] },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP', phonePrefix: '+44', isActive: true, locations: [] },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationsService,
        {
          provide: PrismaService,
          useValue: {
            country: {
              findMany: jest.fn().mockResolvedValue(mockCountries),
              findUnique: jest.fn().mockImplementation(({ where }) => {
                const found = mockCountries.find((c) => c.code === where.code);
                return Promise.resolve(found || null);
              }),
              upsert: jest.fn().mockResolvedValue({}),
            },
            geographicLocation: {
              findMany: jest.fn().mockResolvedValue([]),
            },
          },
        },
      ],
    }).compile();

    service = module.get<LocationsService>(LocationsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should list all active countries', async () => {
    const countries = await service.findAllCountries();
    expect(countries).toHaveLength(2);
    expect(countries[0].code).toBe('NG');
  });

  it('should find country by ISO code', async () => {
    const country = await service.findCountryByCode('GB');
    expect(country.name).toBe('United Kingdom');
  });

  it('should throw NotFoundException for unknown country code', async () => {
    await expect(service.findCountryByCode('ZZ')).rejects.toThrow(NotFoundException);
  });

  it('should calculate accurate Haversine distance between coordinates', () => {
    // Lagos coordinates: 6.5244, 3.3792
    // London coordinates: 51.5074, -0.1278
    const distanceMeters = service.calculateDistance(6.5244, 3.3792, 51.5074, -0.1278);
    // Great circle distance is ~5025 km (~5,025,000 meters)
    expect(distanceMeters).toBeGreaterThan(5000000);
    expect(distanceMeters).toBeLessThan(5100000);
  });
});
