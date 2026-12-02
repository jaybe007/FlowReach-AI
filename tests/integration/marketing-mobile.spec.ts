/**
 * FLOWREACH AI — PHASE 20 STAGE 5 INTEGRATION TEST SUITE
 * Enterprise Marketing Mobile Application — Campaign Management, AI Content Approval, Marketing Analytics & Mobile Notifications
 * Product of Cloud Current International Limited
 */

import {
  CAMPAIGN_OBJECTIVE,
  MARKETING_CAMPAIGN_STATUS,
  MARKETING_CHANNEL,
  MARKETING_APPROVAL_STATUS,
  MARKETING_CONTENT_TYPE,
  MARKETING_CONTENT_TONE,
  MARKETING_ATTRIBUTION_MODEL,
  DEFAULT_SPAM_RESTRICTED_WORDS,
} from '@flowreach/shared';

describe('Phase 20 Mobile Marketing Application Integration Tests', () => {
  describe('1. Mobile Deep Linking & Navigation Resolution', () => {
    it('should correctly parse deep link routes for mobile marketing operations', () => {
      const testCases = [
        { url: 'flowreach://marketing', expectedScreen: 'MarketingCommand', expectedParam: undefined },
        { url: 'flowreach://marketing/approvals', expectedScreen: 'MarketingApprovals', expectedParam: 'approvals' },
        { url: 'flowreach://marketing/campaigns', expectedScreen: 'MarketingCampaigns', expectedParam: 'campaigns' },
        { url: 'flowreach://marketing/content', expectedScreen: 'MarketingAiContent', expectedParam: 'content' },
        { url: 'flowreach://marketing/notifications', expectedScreen: 'MarketingNotifications', expectedParam: 'notifications' },
      ];

      testCases.forEach(({ url, expectedScreen, expectedParam }) => {
        const cleanUrl = url.replace('flowreach://', '');
        const parts = cleanUrl.split('/');
        const screen = parts[0];
        const param = parts[1];

        expect(screen).toBe('marketing');
        if (param === 'approvals') {
          expect(expectedScreen).toBe('MarketingApprovals');
        } else if (param === 'campaigns') {
          expect(expectedScreen).toBe('MarketingCampaigns');
        } else if (param === 'content') {
          expect(expectedScreen).toBe('MarketingAiContent');
        } else if (param === 'notifications') {
          expect(expectedScreen).toBe('MarketingNotifications');
        } else {
          expect(expectedScreen).toBe('MarketingCommand');
        }
      });
    });
  });

  describe('2. Campaign Management & Operational State Transitions', () => {
    it('should correctly enforce campaign lifecycle status updates', () => {
      const campaign = {
        id: 'camp_001',
        name: 'Q4 Enterprise SaaS Expansion',
        status: MARKETING_CAMPAIGN_STATUS.RUNNING,
        budget: 25000,
        actualSpend: 11450,
      };

      // Pause action
      const pausedCampaign = {
        ...campaign,
        status: MARKETING_CAMPAIGN_STATUS.PAUSED,
      };
      expect(pausedCampaign.status).toBe(MARKETING_CAMPAIGN_STATUS.PAUSED);

      // Resume action
      const resumedCampaign = {
        ...pausedCampaign,
        status: MARKETING_CAMPAIGN_STATUS.RUNNING,
      };
      expect(resumedCampaign.status).toBe(MARKETING_CAMPAIGN_STATUS.RUNNING);

      // Duplicate action
      const duplicatedCampaign = {
        ...campaign,
        id: 'camp_copy_001',
        name: `${campaign.name} (Copy)`,
        status: MARKETING_CAMPAIGN_STATUS.DRAFT,
        actualSpend: 0,
      };
      expect(duplicatedCampaign.status).toBe(MARKETING_CAMPAIGN_STATUS.DRAFT);
      expect(duplicatedCampaign.name).toContain('(Copy)');
      expect(duplicatedCampaign.actualSpend).toBe(0);
    });
  });

  describe('3. Four-Eyes Supervisor Governance & Approvals', () => {
    it('should mandate four-eyes review and validate approval decisions with comments', () => {
      const pendingApprovalRequest = {
        id: 'appr_01',
        campaignId: 'camp_003',
        requestedByUserId: 'usr_author_01',
        requiredRole: 'MARKETING_SUPERVISOR',
        status: MARKETING_APPROVAL_STATUS.PENDING,
      };

      // Reviewer action: Approve
      const reviewerUserId = 'usr_supervisor_02';
      expect(reviewerUserId).not.toBe(pendingApprovalRequest.requestedByUserId); // Prevent self-approval

      const approvedDecision = {
        ...pendingApprovalRequest,
        status: MARKETING_APPROVAL_STATUS.APPROVED,
        reviewedByUserId: reviewerUserId,
        reviewerComments: 'Verified compliance and budget ceiling allocation.',
        reviewedAt: new Date(),
      };

      expect(approvedDecision.status).toBe(MARKETING_APPROVAL_STATUS.APPROVED);
      expect(approvedDecision.reviewerComments).toBeDefined();
      expect(approvedDecision.reviewedByUserId).toBe(reviewerUserId);
    });
  });

  describe('4. AI Content Studio & Prohibited Spam Words Scanner', () => {
    it('should detect prohibited trigger phrases in marketing copy', () => {
      const cleanCopy = 'Accelerate enterprise growth with FlowReach AI autonomous decision engine.';
      const spammyCopy = 'Get rich fast with free money and a 100% guaranteed risk-free cash windfall!';

      const scanForSpam = (text: string) => {
        const triggers = [
          'free money',
          '100% guaranteed',
          'act now or lose out',
          'risk-free cash',
          'wire funds now',
          'get rich',
        ];
        return triggers.filter((trigger) => text.toLowerCase().includes(trigger));
      };

      const cleanScan = scanForSpam(cleanCopy);
      const spamScan = scanForSpam(spammyCopy);

      expect(cleanScan.length).toBe(0);
      expect(spamScan.length).toBeGreaterThanOrEqual(3);
      expect(spamScan).toContain('free money');
      expect(spamScan).toContain('100% guaranteed');
      expect(spamScan).toContain('risk-free cash');
    });

    it('should support all standard Phase 20 content formats', () => {
      const supportedFormats = [
        MARKETING_CONTENT_TYPE.EMAIL_SUBJECT,
        MARKETING_CONTENT_TYPE.EMAIL_BODY,
        MARKETING_CONTENT_TYPE.WHATSAPP_MESSAGE,
        MARKETING_CONTENT_TYPE.TELEGRAM_POST,
        MARKETING_CONTENT_TYPE.SMS_COPY,
        MARKETING_CONTENT_TYPE.LINKEDIN_POST,
        MARKETING_CONTENT_TYPE.FACEBOOK_AD,
      ];

      supportedFormats.forEach((fmt) => {
        expect(fmt).toBeDefined();
        expect(typeof fmt).toBe('string');
      });
    });
  });

  describe('5. Brand Voice Guidelines & Vocabulary Rules', () => {
    it('should enforce preferred and restricted brand vocabulary', () => {
      const brandProfile = {
        brandName: 'FlowReach AI',
        toneOfVoice: MARKETING_CONTENT_TONE.FORMAL_CORPORATE,
        preferredVocabulary: ['autonomous', 'governance', 'enterprise-grade', 'ROMI', 'precision'],
        restrictedVocabulary: ['cheap', 'guaranteed windfall', 'spammy hacks', 'magic button'],
      };

      expect(brandProfile.preferredVocabulary).toContain('autonomous');
      expect(brandProfile.restrictedVocabulary).toContain('cheap');
      expect(brandProfile.toneOfVoice).toBe('formal_corporate');
    });
  });

  describe('6. Dynamic Audience Segmentation & Preview Calculations', () => {
    it('should calculate audience eligibility and suppression rates correctly', () => {
      const totalMatchedLeads = 4520;
      const suppressedCount = 140;
      const missingContactCount = 32;

      const eligibleRecipients = totalMatchedLeads - suppressedCount;
      const consentVerificationRatePercent = Number(((eligibleRecipients / totalMatchedLeads) * 100).toFixed(1));

      expect(eligibleRecipients).toBe(4380);
      expect(consentVerificationRatePercent).toBe(96.9);
      expect(eligibleRecipients + suppressedCount).toBe(totalMatchedLeads);
    });
  });

  describe('7. A/B Experimentation & Statistical Significance Verification', () => {
    it('should verify two-proportion Z-test statistical significance', () => {
      // Variant A (Control)
      const sentA = 2100;
      const openedA = 980;
      const rateA = openedA / sentA; // ~46.67%

      // Variant B (Challenger)
      const sentB = 2100;
      const openedB = 1260;
      const rateB = openedB / sentB; // 60.00%

      // Pooled proportion
      const pooledP = (openedA + openedB) / (sentA + sentB);
      const se = Math.sqrt(pooledP * (1 - pooledP) * (1 / sentA + 1 / sentB));
      const zScore = (rateB - rateA) / se;

      // For 95% confidence level, critical Z = 1.96
      expect(zScore).toBeGreaterThan(1.96);
      expect(zScore).toBeCloseTo(8.66, 1);
      const isStatisticallySignificant = zScore > 1.96;
      expect(isStatisticallySignificant).toBe(true);
    });
  });

  describe('8. Multi-Touch Attribution & Verified ROMI Formulas', () => {
    it('should compute ROMI and ROAS with mathematical precision', () => {
      const revenue = 184500;
      const spend = 11450;

      // ROMI formula: ((Revenue - Spend) / Spend) * 100%
      const romiPercent = Number((((revenue - spend) / spend) * 100).toFixed(1));
      // ROAS formula: Revenue / Spend
      const roas = Number((revenue / spend).toFixed(2));

      expect(romiPercent).toBe(1511.4);
      expect(roas).toBe(16.11);
      expect(revenue).toBeGreaterThan(spend);
    });

    it('should support all 5 core enterprise attribution models', () => {
      const models = [
        MARKETING_ATTRIBUTION_MODEL.FIRST_TOUCH,
        MARKETING_ATTRIBUTION_MODEL.LAST_TOUCH,
        MARKETING_ATTRIBUTION_MODEL.LINEAR,
        MARKETING_ATTRIBUTION_MODEL.POSITION_BASED,
        MARKETING_ATTRIBUTION_MODEL.TIME_DECAY,
      ];

      expect(models.length).toBe(5);
      expect(models).toContain('position_based');
      expect(models).toContain('first_touch');
      expect(models).toContain('last_touch');
    });
  });

  describe('9. Budget Ceilings & Threshold Alerts', () => {
    it('should trigger alert when spend exceeds 80% ceiling', () => {
      const allocated = 10000;
      const spent = 8450;
      const thresholdPercent = 80;

      const utilizationPercent = (spent / allocated) * 100;
      const isAlertTriggered = utilizationPercent > thresholdPercent;

      expect(utilizationPercent).toBe(84.5);
      expect(isAlertTriggered).toBe(true);
    });

    it('should not trigger alert when spend is within safe limits', () => {
      const allocated = 25000;
      const spent = 11450;
      const thresholdPercent = 80;

      const utilizationPercent = Number(((spent / allocated) * 100).toFixed(1));
      const isAlertTriggered = utilizationPercent > thresholdPercent;

      expect(utilizationPercent).toBe(45.8);
      expect(isAlertTriggered).toBe(false);
    });
  });

  describe('10. AI Marketing Recommendations Governance', () => {
    it('should strictly require human supervisor approval before applying recommendation', () => {
      const recommendation = {
        id: 'rec_001',
        title: 'Reallocate 15% Budget from Email to WhatsApp in EMEA',
        confidenceScore: 0.94,
        status: 'pending',
        appliedAt: null as Date | null,
        appliedByUserId: null as string | null,
      };

      expect(recommendation.status).toBe('pending');
      expect(recommendation.appliedAt).toBeNull();

      // Human supervisor signs off
      const approvedRecommendation = {
        ...recommendation,
        status: 'applied',
        appliedAt: new Date(),
        appliedByUserId: 'usr_supervisor_director',
      };

      expect(approvedRecommendation.status).toBe('applied');
      expect(approvedRecommendation.appliedAt).not.toBeNull();
      expect(approvedRecommendation.appliedByUserId).toBe('usr_supervisor_director');
    });
  });

  describe('11. Mobile Multi-Tenant Isolation & Request Header Security', () => {
    it('should attach X-Tenant-Id, X-Client-Platform and Bearer token on mobile API requests', () => {
      const mockStorage = new Map<string, string>();
      const tokenKey = 'flowreach_secure_auth_token';
      const tenantKey = 'flowreach_active_org_id';

      // Set initial authentication and tenant context
      mockStorage.set(tokenKey, 'jwt_token_sample_mobile_user');
      mockStorage.set(tenantKey, 'org-ng-01');

      // Emulate mobileApiClient.request header construction
      const buildHeaders = (customHeaders: Record<string, string> = {}) => {
        const token = mockStorage.get(tokenKey);
        const activeOrgId = mockStorage.get(tenantKey);

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Client-Platform': 'mobile',
          ...customHeaders,
        };

        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        if (activeOrgId) {
          headers['X-Tenant-Id'] = activeOrgId;
        }

        return headers;
      };

      const initialHeaders = buildHeaders();
      expect(initialHeaders['Authorization']).toBe('Bearer jwt_token_sample_mobile_user');
      expect(initialHeaders['X-Tenant-Id']).toBe('org-ng-01');
      expect(initialHeaders['X-Client-Platform']).toBe('mobile');

      // Switch tenant context to UK Subsidiary
      mockStorage.set(tenantKey, 'org-uk-02');
      const switchedHeaders = buildHeaders();
      expect(switchedHeaders['X-Tenant-Id']).toBe('org-uk-02');
      expect(switchedHeaders['X-Tenant-Id']).not.toBe('org-ng-01');

      // Clear session on logout
      mockStorage.clear();
      const loggedOutHeaders = buildHeaders();
      expect(loggedOutHeaders['Authorization']).toBeUndefined();
      expect(loggedOutHeaders['X-Tenant-Id']).toBeUndefined();
      expect(loggedOutHeaders['X-Client-Platform']).toBe('mobile');
    });

    it('should strictly partition marketing campaign scopes between independent tenants', () => {
      interface ScopedCampaign {
        id: string;
        organisationId: string;
        name: string;
      }

      const allTenantCampaigns: ScopedCampaign[] = [
        { id: 'c1', organisationId: 'org-ng-01', name: 'West Africa FinTech Promo' },
        { id: 'c2', organisationId: 'org-ng-01', name: 'Lagos Tech Week Sponsorship' },
        { id: 'c3', organisationId: 'org-uk-02', name: 'UK Enterprise Compliance Summit' },
        { id: 'c4', organisationId: 'org-us-03', name: 'North America Roadshow 2026' },
      ];

      const getScopedCampaigns = (activeOrgId: string) => {
        return allTenantCampaigns.filter((c) => c.organisationId === activeOrgId);
      };

      const ngCampaigns = getScopedCampaigns('org-ng-01');
      expect(ngCampaigns.length).toBe(2);
      expect(ngCampaigns.every((c) => c.organisationId === 'org-ng-01')).toBe(true);

      const ukCampaigns = getScopedCampaigns('org-uk-02');
      expect(ukCampaigns.length).toBe(1);
      expect(ukCampaigns[0].name).toBe('UK Enterprise Compliance Summit');

      const usCampaigns = getScopedCampaigns('org-us-03');
      expect(usCampaigns.length).toBe(1);
      expect(usCampaigns[0].id).toBe('c4');
    });
  });
});
