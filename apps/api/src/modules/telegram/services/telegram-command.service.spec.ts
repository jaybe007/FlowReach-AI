import { Test, TestingModule } from '@nestjs/testing';
import { TelegramCommandService } from './telegram-command.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { LeadsService } from '../../crm/leads/leads.service';
import { PipelinesService } from '../../crm/pipelines/pipelines.service';
import { TasksService } from '../../crm/tasks/tasks.service';
import { CrmAnalyticsService } from '../../crm/analytics/crm-analytics.service';
import { DiscoveryService } from '../../discovery/discovery.service';
import { TelegramApiService } from './telegram-api.service';

describe('TelegramCommandService', () => {
  let service: TelegramCommandService;
  let apiService: TelegramApiService;
  let crmAnalyticsService: CrmAnalyticsService;
  let leadsService: LeadsService;
  let pipelinesService: PipelinesService;

  const mockPrisma = {
    userOrganisation: {
      findMany: jest.fn(),
    },
    telegramNotificationPreference: {
      findUnique: jest.fn(),
    },
    pipelineStage: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'stage-1',
          name: 'Qualified',
          winProbability: 40,
          _count: { leads: 3 },
        },
      ]),
    },
    lead: {
      findFirst: jest.fn(),
    },
  };

  const mockLeadsService = {
    findAll: jest.fn().mockResolvedValue({
      leads: [
        {
          id: 'lead-1',
          businessName: 'Acme Global Corp',
          leadScore: 88,
          qualificationLevel: 'hot',
          estimatedValue: 15000,
          stage: { name: 'Proposal' },
        },
      ],
      total: 1,
      page: 1,
      totalPages: 1,
    }),
    findOne: jest.fn(),
  };

  const mockPipelinesService = {
    findAll: jest.fn().mockResolvedValue([]),
    ensureDefaultPipeline: jest.fn().mockResolvedValue({
      id: 'pipe-1',
      name: 'Enterprise Outbound',
      isDefault: true,
    }),
  };

  const mockTasksService = {
    findPending: jest.fn().mockResolvedValue([]),
    findUpcoming: jest.fn().mockResolvedValue([]),
  };

  const mockCrmAnalyticsService = {
    getMetrics: jest.fn().mockResolvedValue({
      totalLeads: 42,
      totalPipelineValue: 420000,
      closedRevenue: 150000,
      conversionRatePercent: 28.5,
      averageLeadScore: 78,
      overdueTasksCount: 2,
    }),
  };

  const mockDiscoveryService = {
    executeSearch: jest.fn(),
  };

  const mockApiService = {
    sendMessage: jest.fn().mockResolvedValue({ ok: true, result: { message_id: 101 } }),
  };

  const testContext = {
    user: {
      id: 'usr-1',
      firstName: 'Ayo',
      lastName: 'Adesanya',
      email: 'ayo@cloudcurrent.com',
    },
    organisation: {
      id: 'org-1',
      name: 'Cloud Current International',
      slug: 'cloud-current',
    },
    link: {
      telegramUserId: '123456789',
      linkedAt: new Date(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TelegramCommandService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: LeadsService, useValue: mockLeadsService },
        { provide: PipelinesService, useValue: mockPipelinesService },
        { provide: TasksService, useValue: mockTasksService },
        { provide: CrmAnalyticsService, useValue: mockCrmAnalyticsService },
        { provide: DiscoveryService, useValue: mockDiscoveryService },
        { provide: TelegramApiService, useValue: mockApiService },
      ],
    }).compile();

    service = module.get<TelegramCommandService>(TelegramCommandService);
    apiService = module.get<TelegramApiService>(TelegramApiService);
    crmAnalyticsService = module.get<CrmAnalyticsService>(CrmAnalyticsService);
    leadsService = module.get<LeadsService>(LeadsService);
    pipelinesService = module.get<PipelinesService>(PipelinesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('handleCommand', () => {
    it('should process /start and send welcome message', async () => {
      await service.handleCommand('mock-token', '123456789', '/start', '', testContext);

      expect(apiService.sendMessage).toHaveBeenCalledWith(
        'mock-token',
        '123456789',
        expect.stringContaining('Welcome to FlowReach AI Business Assistant!'),
      );
    });

    it('should process /help and send command directory', async () => {
      await service.handleCommand('mock-token', '123456789', '/help', '', testContext);

      expect(apiService.sendMessage).toHaveBeenCalledWith(
        'mock-token',
        '123456789',
        expect.stringContaining('FlowReach AI Command Directory:'),
      );
    });

    it('should process /dashboard and return CRM metrics with inline buttons', async () => {
      await service.handleCommand('mock-token', '123456789', '/dashboard', '', testContext);

      expect(crmAnalyticsService.getMetrics).toHaveBeenCalledWith('org-1');
      expect(apiService.sendMessage).toHaveBeenCalledWith(
        'mock-token',
        '123456789',
        expect.stringContaining('Executive Sales Dashboard (42 Total Leads)'),
        expect.objectContaining({
          replyMarkup: expect.objectContaining({
            inline_keyboard: expect.any(Array),
          }),
        }),
      );
    });

    it('should process /leads and return paginated lead list', async () => {
      await service.handleCommand('mock-token', '123456789', '/leads', '', testContext);

      expect(leadsService.findAll).toHaveBeenCalledWith('org-1', { page: 1, limit: 5 });
      expect(apiService.sendMessage).toHaveBeenCalledWith(
        'mock-token',
        '123456789',
        expect.stringContaining('Acme Global Corp'),
        expect.any(Object),
      );
    });

    it('should process /pipeline and list stages with revenue amounts', async () => {
      await service.handleCommand('mock-token', '123456789', '/pipeline', '', testContext);

      expect(pipelinesService.ensureDefaultPipeline).toHaveBeenCalledWith('org-1');
      expect(apiService.sendMessage).toHaveBeenCalledWith(
        'mock-token',
        '123456789',
        expect.stringContaining('Enterprise Outbound'),
      );
    });

    it('should return error message for unknown command', async () => {
      await service.handleCommand('mock-token', '123456789', '/invalidcmd', '', testContext);

      expect(apiService.sendMessage).toHaveBeenCalledWith(
        'mock-token',
        '123456789',
        expect.stringContaining('Unknown command'),
      );
    });
  });
});
