import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PermissionsGuard } from './permissions.guard';
import { PrismaService } from '../../prisma/prisma.service';
import { PermissionCode } from '@flowreach/shared';

describe('PermissionsGuard (Backend RBAC Enforcement)', () => {
  let guard: PermissionsGuard;
  let reflector: any;
  let prisma: any;

  beforeEach(async () => {
    reflector = {
      getAllAndOverride: jest.fn(),
    };
    prisma = {
      userRole: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsGuard,
        { provide: Reflector, useValue: reflector },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    guard = module.get<PermissionsGuard>(PermissionsGuard);
  });

  const createMockContext = (user: any, organisationId?: string): ExecutionContext => {
    const request = {
      user,
      params: { organisationId },
      headers: {},
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  };

  it('should allow access if no permissions are required', async () => {
    reflector.getAllAndOverride.mockReturnValue(null);
    const context = createMockContext({ id: 'user-1' });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should allow SuperAdmin unconditionally', async () => {
    reflector.getAllAndOverride.mockReturnValue([PermissionCode.ORG_DELETE]);
    const context = createMockContext({ id: 'admin-1', isSuperAdmin: true });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should allow access when user role possesses all required permissions', async () => {
    reflector.getAllAndOverride.mockReturnValue([PermissionCode.MEMBERS_INVITE]);
    prisma.userRole.findMany.mockResolvedValue([
      {
        role: {
          rolePermissions: [
            { permission: { code: PermissionCode.MEMBERS_INVITE } },
            { permission: { code: PermissionCode.MEMBERS_READ } },
          ],
        },
      },
    ]);

    const context = createMockContext(
      { id: 'user-1', isSuperAdmin: false },
      'org-123',
    );

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should throw ForbiddenException when user lacks required permission', async () => {
    reflector.getAllAndOverride.mockReturnValue([PermissionCode.ORG_DELETE]);
    prisma.userRole.findMany.mockResolvedValue([
      {
        role: {
          rolePermissions: [
            { permission: { code: PermissionCode.MEMBERS_READ } },
          ],
        },
      },
    ]);

    const context = createMockContext(
      { id: 'staff-user', isSuperAdmin: false },
      'org-123',
    );

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });
});
