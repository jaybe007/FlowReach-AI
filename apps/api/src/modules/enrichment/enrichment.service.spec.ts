import { Test, TestingModule } from '@nestjs/testing';
import { EnrichmentService } from './enrichment.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('EnrichmentService', () => {
  let service: EnrichmentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnrichmentService,
        {
          provide: PrismaService,
          useValue: {
            businessEnrichmentRecord: {
              create: jest.fn().mockResolvedValue({ id: 'enr-1' }),
            },
            businessProfile: {
              update: jest.fn().mockResolvedValue({}),
            },
          },
        },
      ],
    }).compile();

    service = module.get<EnrichmentService>(EnrichmentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should block localhost and loopback addresses via SSRF filter', async () => {
    const check1 = await service.verifySsrfSafe('http://localhost/admin');
    expect(check1.safe).toBe(false);

    const check2 = await service.verifySsrfSafe('http://127.0.0.1:8080');
    expect(check2.safe).toBe(false);
  });

  it('should detect private reserved IP addresses', () => {
    // Private IPv4 ranges
    expect((service as any).isPrivateOrReservedIp('10.0.0.1')).toBe(true);
    expect((service as any).isPrivateOrReservedIp('192.168.1.1')).toBe(true);
    expect((service as any).isPrivateOrReservedIp('172.16.5.1')).toBe(true);

    // Link-local / AWS metadata
    expect((service as any).isPrivateOrReservedIp('169.254.169.254')).toBe(true);

    // Public IP
    expect((service as any).isPrivateOrReservedIp('8.8.8.8')).toBe(false);
  });

  it('should extract valid emails from HTML string while filtering noise', () => {
    const mockHtml = `
      <html>
        <body>
          <p>Contact us at info@flowreach.ai or support@flowreach.ai for inquiries.</p>
          <img src="avatar.png" />
        </body>
      </html>
    `;
    const emails = (service as any).extractEmails(mockHtml);
    expect(emails).toContain('info@flowreach.ai');
    expect(emails).toContain('support@flowreach.ai');
    expect(emails).not.toContain('avatar.png');
  });

  it('should extract social links from HTML string', () => {
    const mockHtml = `
      <div>
        <a href="https://linkedin.com/company/flowreach">LinkedIn</a>
        <a href="https://twitter.com/flowreach">Twitter</a>
      </div>
    `;
    const links = (service as any).extractSocialLinks(mockHtml);
    expect(links.linkedin).toBe('https://linkedin.com/company/flowreach');
    expect(links.twitter).toBe('https://twitter.com/flowreach');
  });
});
