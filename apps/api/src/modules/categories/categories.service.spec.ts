import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from './categories.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: PrismaService;

  const mockCategories = [
    {
      id: 'cat-1',
      code: 'REAL_ESTATE',
      name: 'Real Estate',
      description: 'Property development and agencies',
      icon: 'Home',
      parentId: null,
      isActive: true,
      children: [],
    },
    {
      id: 'cat-2',
      code: 'INFORMATION_TECHNOLOGY',
      name: 'Information Technology',
      description: 'Software, cloud, and AI',
      icon: 'Laptop',
      parentId: null,
      isActive: true,
      children: [],
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: PrismaService,
          useValue: {
            businessCategory: {
              findMany: jest.fn().mockResolvedValue(mockCategories),
              findUnique: jest.fn().mockImplementation(({ where }) => {
                const found = mockCategories.find((c) => c.code === where.code);
                return Promise.resolve(found || null);
              }),
              create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'cat-new', ...data })),
              upsert: jest.fn().mockResolvedValue({}),
            },
          },
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all active business categories', async () => {
    const result = await service.findAll();
    expect(result).toHaveLength(2);
    expect(result[0].code).toBe('REAL_ESTATE');
  });

  it('should filter categories by search keyword', async () => {
    await service.findAll({ search: 'estate' });
    expect(prisma.businessCategory.findMany).toHaveBeenCalled();
  });

  it('should find category by unique code', async () => {
    const result = await service.findByCode('REAL_ESTATE');
    expect(result.name).toBe('Real Estate');
  });

  it('should throw NotFoundException for unknown category code', async () => {
    await expect(service.findByCode('UNKNOWN_CODE')).rejects.toThrow(NotFoundException);
  });
});
