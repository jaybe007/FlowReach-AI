import { Test, TestingModule } from '@nestjs/testing';
import { AiIntegrationAssistantService } from './ai-integration-assistant.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AiIntegrationAssistantService', () => {
  let service: AiIntegrationAssistantService;

  const mockPrisma = {
    aiIntegrationSession: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiIntegrationAssistantService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AiIntegrationAssistantService>(AiIntegrationAssistantService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createSession', () => {
    it('should create an interactive session with provider prerequisites', async () => {
      mockPrisma.aiIntegrationSession.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'sess-1',
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );

      const session = await service.createSession('org-1', 'user-1', 'salesforce');

      expect(session).toBeDefined();
      expect(session.sessionTitle).toContain('Salesforce');
      expect(session.conversationHistory.length).toBeGreaterThan(0);
      expect(session.conversationHistory[0].content).toContain('Prerequisites');
    });
  });

  describe('sendSessionMessage', () => {
    it('should trigger security alert if user includes secret keys in chat', async () => {
      mockPrisma.aiIntegrationSession.findFirst.mockResolvedValue({
        id: 'sess-1',
        organisationId: 'org-1',
        conversationHistory: [],
      });

      mockPrisma.aiIntegrationSession.update.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'sess-1',
          organisationId: 'org-1',
          sessionTitle: 'Test Session',
          status: 'in_progress',
          conversationHistory: data.conversationHistory,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );

      const updated = await service.sendSessionMessage(
        'org-1',
        'sess-1',
        'Here is my key: my key is client_secret_99887766554433221100aaabbbcccdddeeefff',
      );

      const lastMessage = updated.conversationHistory[updated.conversationHistory.length - 1];
      expect(lastMessage.content).toContain('Security Alert');
      expect(lastMessage.content).toContain('zero-plaintext');
    });

    it('should provide architectural setup guidance for Salesforce CRM', async () => {
      mockPrisma.aiIntegrationSession.findFirst.mockResolvedValue({
        id: 'sess-1',
        organisationId: 'org-1',
        conversationHistory: [],
      });

      mockPrisma.aiIntegrationSession.update.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'sess-1',
          organisationId: 'org-1',
          sessionTitle: 'Test Session',
          status: 'in_progress',
          conversationHistory: data.conversationHistory,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );

      const updated = await service.sendSessionMessage(
        'org-1',
        'sess-1',
        'How do I connect our enterprise Salesforce CRM?',
      );

      const lastMessage = updated.conversationHistory[updated.conversationHistory.length - 1];
      expect(lastMessage.content).toContain('Connected App');
      expect(lastMessage.content).toContain('OAuth 2.0 PKCE');
    });
  });
});
