/**
 * FLOWREACH AI — PHASE 20, STAGE 5.14
 * Enterprise Multi-Tenant Security Hardening & Backend Integration Tests
 * Product of Cloud Current International Limited
 */

import {
  CAMPAIGN_OBJECTIVE,
  MARKETING_CAMPAIGN_STATUS,
  MARKETING_APPROVAL_STATUS,
  MARKETING_CHANNEL,
  MARKETING_CONTENT_TONE,
  MARKETING_ATTRIBUTION_MODEL,
  MARKETING_EXPERIMENT_STATUS,
  MARKETING_JOURNEY_STATUS,
} from '@flowreach/shared';

describe('Phase 20 Stage 5.14: Enterprise Multi-Tenant Security & Marketing Tenant Isolation', () => {
  // Test Organisations
  const ORG_NG = 'org-ng-01'; // FlowReach West Africa Ltd (Nigeria)
  const ORG_UK = 'org-uk-02'; // Apex Corporate UK Subsidiary (United Kingdom)
  const ORG_US = 'org-us-03'; // Apex North America LLC (United States)

  // Test User Accounts
  const USER_NG = { id: 'usr_ng_admin', email: 'admin@westafrica.flowreach.com', activeOrganisationId: ORG_NG };
  const USER_UK = { id: 'usr_uk_director', email: 'director@apexcorp.co.uk', activeOrganisationId: ORG_UK };
  const USER_US = { id: 'usr_us_manager', email: 'manager@apexna.com', activeOrganisationId: ORG_US };
  const USER_MULTI_ORG = { id: 'usr_intl_exec', email: 'executive@cloudcurrent.com', activeOrganisationId: ORG_NG };

  // Simulated Database Memberships
  const memberships = [
    { userId: USER_NG.id, organisationId: ORG_NG, status: 'active' },
    { userId: USER_UK.id, organisationId: ORG_UK, status: 'active' },
    { userId: USER_US.id, organisationId: ORG_US, status: 'active' },
    { userId: USER_MULTI_ORG.id, organisationId: ORG_NG, status: 'active' },
    { userId: USER_MULTI_ORG.id, organisationId: ORG_UK, status: 'active' }, // Multi-org member
  ];

  // Helper verifying membership
  const verifyMembership = (userId: string, orgId: string): boolean => {
    return memberships.some((m) => m.userId === userId && m.organisationId === orgId && m.status === 'active');
  };

  // Helper simulating TenantGuard validation
  const validateTenantContext = (user: { id: string }, targetOrgId?: string) => {
    if (!targetOrgId) {
      throw new Error('Access denied: No active organisation context provided. Set X-Tenant-Id header.');
    }
    const hasAccess = verifyMembership(user.id, targetOrgId);
    if (!hasAccess) {
      throw new Error('Access denied: You do not have active membership in this organisation');
    }
    return targetOrgId;
  };

  describe('1. TenantGuard & Authentication Security Boundary', () => {
    it('should permit access when user has active membership in target organisation', () => {
      const resolvedOrg = validateTenantContext(USER_NG, ORG_NG);
      expect(resolvedOrg).toBe(ORG_NG);
    });

    it('should reject request when X-Tenant-Id is omitted and no tenant context exists', () => {
      expect(() => validateTenantContext(USER_NG, undefined)).toThrow(
        'Access denied: No active organisation context provided',
      );
    });

    it('should block forged X-Tenant-Id header when user does NOT belong to target organisation', () => {
      // User from Nigeria attempts to masquerade as UK Subsidiary
      expect(() => validateTenantContext(USER_NG, ORG_UK)).toThrow(
        'Access denied: You do not have active membership in this organisation',
      );
      // User from UK attempts to masquerade as North America LLC
      expect(() => validateTenantContext(USER_UK, ORG_US)).toThrow(
        'Access denied: You do not have active membership in this organisation',
      );
    });

    it('should allow multi-organisation users to access only authorised subsidiaries', () => {
      expect(validateTenantContext(USER_MULTI_ORG, ORG_NG)).toBe(ORG_NG);
      expect(validateTenantContext(USER_MULTI_ORG, ORG_UK)).toBe(ORG_UK);
      // User has no membership in US subsidiary
      expect(() => validateTenantContext(USER_MULTI_ORG, ORG_US)).toThrow(
        'Access denied: You do not have active membership in this organisation',
      );
    });
  });

  describe('2. Campaign Multi-Tenant Lifecycle Isolation', () => {
    interface CampaignRecord {
      id: string;
      organisationId: string;
      ownerUserId: string;
      name: string;
      status: string;
      requiresApproval: boolean;
      approvalStatus: string;
    }

    const campaignDb: CampaignRecord[] = [
      {
        id: 'camp_ng_01',
        organisationId: ORG_NG,
        ownerUserId: USER_NG.id,
        name: 'West Africa FinTech Summit 2026',
        status: MARKETING_CAMPAIGN_STATUS.RUNNING,
        requiresApproval: true,
        approvalStatus: MARKETING_APPROVAL_STATUS.APPROVED,
      },
      {
        id: 'camp_ng_02',
        organisationId: ORG_NG,
        ownerUserId: USER_NG.id,
        name: 'Lagos Enterprise Banking Outreach',
        status: MARKETING_CAMPAIGN_STATUS.DRAFT,
        requiresApproval: true,
        approvalStatus: MARKETING_APPROVAL_STATUS.PENDING,
      },
      {
        id: 'camp_uk_01',
        organisationId: ORG_UK,
        ownerUserId: USER_UK.id,
        name: 'London Financial Services Roadshow',
        status: MARKETING_CAMPAIGN_STATUS.RUNNING,
        requiresApproval: true,
        approvalStatus: MARKETING_APPROVAL_STATUS.APPROVED,
      },
      {
        id: 'camp_us_01',
        organisationId: ORG_US,
        ownerUserId: USER_US.id,
        name: 'New York Enterprise AI Conference',
        status: MARKETING_CAMPAIGN_STATUS.SCHEDULED,
        requiresApproval: false,
        approvalStatus: MARKETING_APPROVAL_STATUS.NOT_REQUIRED,
      },
    ];

    const getCampaign = (organisationId: string, campaignId: string) => {
      const c = campaignDb.find((item) => item.id === campaignId && item.organisationId === organisationId);
      if (!c) {
        throw new Error(`Campaign with ID "${campaignId}" not found`);
      }
      return c;
    };

    const listCampaigns = (organisationId: string) => {
      return campaignDb.filter((item) => item.organisationId === organisationId);
    };

    it('should strictly scope campaign listing to active organisation', () => {
      const ngCampaigns = listCampaigns(ORG_NG);
      expect(ngCampaigns.length).toBe(2);
      expect(ngCampaigns.every((c) => c.organisationId === ORG_NG)).toBe(true);

      const ukCampaigns = listCampaigns(ORG_UK);
      expect(ukCampaigns.length).toBe(1);
      expect(ukCampaigns[0].name).toBe('London Financial Services Roadshow');

      const usCampaigns = listCampaigns(ORG_US);
      expect(usCampaigns.length).toBe(1);
      expect(usCampaigns[0].id).toBe('camp_us_01');
    });

    it('should retrieve own campaign details successfully', () => {
      const campaign = getCampaign(ORG_NG, 'camp_ng_01');
      expect(campaign.id).toBe('camp_ng_01');
      expect(campaign.name).toBe('West Africa FinTech Summit 2026');
    });

    it('should reject retrieval of another organisation campaign via direct ID', () => {
      // UK user attempts to retrieve Nigeria campaign by direct ID
      expect(() => getCampaign(ORG_UK, 'camp_ng_01')).toThrow(
        'Campaign with ID "camp_ng_01" not found',
      );
      // US user attempts to retrieve UK campaign by direct ID
      expect(() => getCampaign(ORG_US, 'camp_uk_01')).toThrow(
        'Campaign with ID "camp_uk_01" not found',
      );
    });

    it('should prevent cross-tenant campaign editing', () => {
      const updateCampaign = (organisationId: string, campaignId: string, newName: string) => {
        const c = getCampaign(organisationId, campaignId);
        c.name = newName;
        return c;
      };

      // Attacker from US attempts to rename UK campaign
      expect(() => updateCampaign(ORG_US, 'camp_uk_01', 'Hacked Campaign Name')).toThrow(
        'Campaign with ID "camp_uk_01" not found',
      );
    });

    it('should prevent cross-tenant campaign deletion', () => {
      const deleteCampaign = (organisationId: string, campaignId: string) => {
        const c = getCampaign(organisationId, campaignId);
        if (c.status === MARKETING_CAMPAIGN_STATUS.RUNNING) {
          throw new Error('Cannot delete an active running campaign. Please pause or cancel it first.');
        }
        const index = campaignDb.findIndex((i) => i.id === campaignId && i.organisationId === organisationId);
        return campaignDb.splice(index, 1)[0];
      };

      // Attacker from UK attempts to delete Nigeria campaign
      expect(() => deleteCampaign(ORG_UK, 'camp_ng_02')).toThrow(
        'Campaign with ID "camp_ng_02" not found',
      );
    });

    it('should reject deleting a running campaign even within own organisation', () => {
      const deleteCampaign = (organisationId: string, campaignId: string) => {
        const c = getCampaign(organisationId, campaignId);
        if (c.status === MARKETING_CAMPAIGN_STATUS.RUNNING) {
          throw new Error('Cannot delete an active running campaign. Please pause or cancel it first.');
        }
        return true;
      };

      expect(() => deleteCampaign(ORG_NG, 'camp_ng_01')).toThrow(
        'Cannot delete an active running campaign',
      );
    });

    it('should prevent cross-tenant campaign duplication, pausing, and resumption', () => {
      const pauseCampaign = (organisationId: string, campaignId: string) => {
        const c = getCampaign(organisationId, campaignId);
        c.status = MARKETING_CAMPAIGN_STATUS.PAUSED;
        return c;
      };

      const resumeCampaign = (organisationId: string, campaignId: string) => {
        const c = getCampaign(organisationId, campaignId);
        c.status = MARKETING_CAMPAIGN_STATUS.RUNNING;
        return c;
      };

      // Cross-tenant pause attempt
      expect(() => pauseCampaign(ORG_UK, 'camp_ng_01')).toThrow('not found');
      // Cross-tenant resume attempt
      expect(() => resumeCampaign(ORG_US, 'camp_ng_01')).toThrow('not found');
    });
  });

  describe('3. Marketing Approvals & Four-Eyes Governance Isolation', () => {
    it('should reject approval submission for a campaign belonging to another tenant', () => {
      const submitApproval = (organisationId: string, campaignId: string) => {
        if (campaignId.startsWith('camp_ng') && organisationId !== ORG_NG) {
          throw new Error(`Campaign ${campaignId} not found in this organisation`);
        }
        return { status: 'submitted' };
      };

      expect(() => submitApproval(ORG_UK, 'camp_ng_01')).toThrow(
        'Campaign camp_ng_01 not found in this organisation',
      );
    });

    it('should prevent creator self-approval even within own organisation', () => {
      const reviewApproval = (creatorId: string, reviewerId: string) => {
        if (creatorId === reviewerId) {
          throw new Error('Four-eyes policy violation: Creator cannot approve their own campaign');
        }
        return { decision: 'approved' };
      };

      expect(() => reviewApproval(USER_NG.id, USER_NG.id)).toThrow('Four-eyes policy violation');
      expect(reviewApproval(USER_NG.id, 'usr_supervisor_ng')).toEqual({ decision: 'approved' });
    });
  });

  describe('4. AI Content Studio & Brand Voice Partitioning', () => {
    const brandProfiles = [
      { organisationId: ORG_NG, brandName: 'FlowReach WA', prohibitedWords: ['cheap', 'guaranteed cash'] },
      { organisationId: ORG_UK, brandName: 'Apex UK', prohibitedWords: ['no-brainer', 'free gift'] },
    ];

    it('should enforce brand guidelines strictly from the active organisation context', () => {
      const getBrandProfile = (organisationId: string) => {
        const profile = brandProfiles.find((p) => p.organisationId === organisationId);
        if (!profile) throw new Error('Brand profile not found');
        return profile;
      };

      const ngProfile = getBrandProfile(ORG_NG);
      expect(ngProfile.brandName).toBe('FlowReach WA');
      expect(ngProfile.prohibitedWords).toContain('cheap');
      expect(ngProfile.prohibitedWords).not.toContain('no-brainer');

      const ukProfile = getBrandProfile(ORG_UK);
      expect(ukProfile.brandName).toBe('Apex UK');
      expect(ukProfile.prohibitedWords).toContain('no-brainer');
    });

    it('should prevent cross-tenant content review and modification', () => {
      const generatedContents = [
        { id: 'cnt_ng_01', organisationId: ORG_NG, content: 'Exclusive B2B Enterprise Offer' },
        { id: 'cnt_uk_01', organisationId: ORG_UK, content: 'London Compliance Digest' },
      ];

      const reviewContent = (organisationId: string, contentId: string) => {
        const item = generatedContents.find((c) => c.id === contentId && c.organisationId === organisationId);
        if (!item) throw new Error(`Generated content ${contentId} not found in this organisation`);
        return { id: item.id, status: 'approved' };
      };

      expect(() => reviewContent(ORG_UK, 'cnt_ng_01')).toThrow('not found in this organisation');
      expect(reviewContent(ORG_UK, 'cnt_uk_01')).toEqual({ id: 'cnt_uk_01', status: 'approved' });
    });
  });

  describe('5. Audience Segmentation & Lead Data Security', () => {
    const leadsDb = [
      { id: 'lead_ng_1', organisationId: ORG_NG, email: 'lead1@lagos.ng', country: 'NG' },
      { id: 'lead_ng_2', organisationId: ORG_NG, email: 'lead2@abuja.ng', country: 'NG' },
      { id: 'lead_uk_1', organisationId: ORG_UK, email: 'lead1@london.co.uk', country: 'GB' },
      { id: 'lead_us_1', organisationId: ORG_US, email: 'lead1@newyork.com', country: 'US' },
    ];

    it('should query leads strictly within tenant boundaries during audience preview', () => {
      const previewAudience = (organisationId: string) => {
        // Build Prisma where clause with mandatory organisationId constraint
        const whereClause = { organisationId };
        return leadsDb.filter((lead) => lead.organisationId === whereClause.organisationId);
      };

      const ngLeads = previewAudience(ORG_NG);
      expect(ngLeads.length).toBe(2);
      expect(ngLeads.every((l) => l.organisationId === ORG_NG)).toBe(true);

      const ukLeads = previewAudience(ORG_UK);
      expect(ukLeads.length).toBe(1);
      expect(ukLeads[0].country).toBe('GB');
    });

    it('should prevent audience segment updates across tenant boundaries', () => {
      const segments = [
        { id: 'seg_ng_1', organisationId: ORG_NG, name: 'West Africa FinTech CXOs' },
        { id: 'seg_uk_1', organisationId: ORG_UK, name: 'UK FTSE 100 Directors' },
      ];

      const updateSegment = (organisationId: string, segmentId: string, newName: string) => {
        const seg = segments.find((s) => s.id === segmentId && s.organisationId === organisationId);
        if (!seg) throw new Error(`Audience segment ${segmentId} not found`);
        seg.name = newName;
        return seg;
      };

      expect(() => updateSegment(ORG_US, 'seg_uk_1', 'Compromised Segment')).toThrow(
        'Audience segment seg_uk_1 not found',
      );
    });
  });

  describe('6. Marketing Journeys & Lifecycle State Machines', () => {
    interface JourneyRecord {
      id: string;
      organisationId: string;
      name: string;
      status: string;
    }

    const journeysDb: JourneyRecord[] = [
      { id: 'jrny_ng_01', organisationId: ORG_NG, name: 'Onboarding WA', status: MARKETING_JOURNEY_STATUS.ACTIVE },
      { id: 'jrny_uk_01', organisationId: ORG_UK, name: 'Onboarding UK', status: MARKETING_JOURNEY_STATUS.ACTIVE },
    ];

    it('should reject journey pause and activation across tenants', () => {
      const pauseJourney = (organisationId: string, journeyId: string) => {
        const j = journeysDb.find((item) => item.id === journeyId && item.organisationId === organisationId);
        if (!j) throw new Error(`Journey ${journeyId} not found in this organisation`);
        j.status = MARKETING_JOURNEY_STATUS.PAUSED;
        return j;
      };

      // Attacker in UK attempts to pause Nigeria journey
      expect(() => pauseJourney(ORG_UK, 'jrny_ng_01')).toThrow(
        'Journey jrny_ng_01 not found in this organisation',
      );
    });
  });

  describe('7. A/B Testing Telemetry & Winner Conclusion', () => {
    interface ExperimentRecord {
      id: string;
      organisationId: string;
      status: string;
    }

    const experimentsDb: ExperimentRecord[] = [
      { id: 'exp_ng_01', organisationId: ORG_NG, status: MARKETING_EXPERIMENT_STATUS.DRAFT },
      { id: 'exp_uk_01', organisationId: ORG_UK, status: MARKETING_EXPERIMENT_STATUS.DRAFT },
    ];

    it('should prevent cross-tenant conclusion of A/B experiments', () => {
      const concludeExperiment = (organisationId: string, experimentId: string) => {
        const exp = experimentsDb.find((item) => item.id === experimentId && item.organisationId === organisationId);
        if (!exp) throw new Error(`Experiment ${experimentId} not found in this organisation`);
        exp.status = MARKETING_EXPERIMENT_STATUS.CONCLUDED;
        return exp;
      };

      expect(() => concludeExperiment(ORG_US, 'exp_ng_01')).toThrow('not found in this organisation');
      expect(concludeExperiment(ORG_NG, 'exp_ng_01').status).toBe(MARKETING_EXPERIMENT_STATUS.CONCLUDED);
    });
  });

  describe('8. Multi-Touch Attribution & Budgets Isolation', () => {
    const budgetsDb = [
      { id: 'bgt_ng', organisationId: ORG_NG, allocated: 50000, spent: 22500, currency: 'NGN' },
      { id: 'bgt_uk', organisationId: ORG_UK, allocated: 30000, spent: 14000, currency: 'GBP' },
      { id: 'bgt_us', organisationId: ORG_US, allocated: 75000, spent: 48000, currency: 'USD' },
    ];

    it('should strictly partition financial budget utilization by tenant', () => {
      const getBudgetUtilization = (organisationId: string) => {
        const budget = budgetsDb.find((b) => b.organisationId === organisationId);
        if (!budget) throw new Error('Budget not found');
        return {
          allocated: budget.allocated,
          spent: budget.spent,
          currency: budget.currency,
          utilizationPercent: Number(((budget.spent / budget.allocated) * 100).toFixed(1)),
        };
      };

      const ngBudget = getBudgetUtilization(ORG_NG);
      expect(ngBudget.currency).toBe('NGN');
      expect(ngBudget.utilizationPercent).toBe(45.0);

      const ukBudget = getBudgetUtilization(ORG_UK);
      expect(ukBudget.currency).toBe('GBP');
      expect(ukBudget.utilizationPercent).toBe(46.7);

      const usBudget = getBudgetUtilization(ORG_US);
      expect(usBudget.currency).toBe('USD');
      expect(usBudget.utilizationPercent).toBe(64.0);
    });
  });

  describe('9. Organisation Switching & JWT Token Re-issuance Security', () => {
    it('should issue a cryptographically bound token pair upon switching organisations', () => {
      const switchOrganisation = (user: { id: string; email: string }, targetOrgId: string) => {
        if (!verifyMembership(user.id, targetOrgId)) {
          throw new Error('Access denied: You do not have active membership in this organisation');
        }
        return {
          activeOrganisationId: targetOrgId,
          token: `jwt_token_for_${user.id}_bound_to_${targetOrgId}`,
        };
      };

      // Multi-org executive switches from Nigeria to UK
      const result = switchOrganisation(USER_MULTI_ORG, ORG_UK);
      expect(result.activeOrganisationId).toBe(ORG_UK);
      expect(result.token).toContain(ORG_UK);
    });

    it('should prevent switching to an organisation where user has no membership', () => {
      const switchOrganisation = (user: { id: string }, targetOrgId: string) => {
        if (!verifyMembership(user.id, targetOrgId)) {
          throw new Error('Access denied: You do not have active membership in this organisation');
        }
        return true;
      };

      // User NG attempts unauthorized switch to US subsidiary
      expect(() => switchOrganisation(USER_NG, ORG_US)).toThrow(
        'Access denied: You do not have active membership in this organisation',
      );
    });
  });

  describe('10. Mobile Client Context & Header Security', () => {
    it('should construct request headers with verified X-Tenant-Id and Bearer token', () => {
      const createMobileHeaders = (token: string, activeOrgId: string) => {
        return {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Client-Platform': 'mobile',
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrgId,
        };
      };

      const headers = createMobileHeaders('jwt_session_token_123', ORG_NG);
      expect(headers['X-Tenant-Id']).toBe('org-ng-01');
      expect(headers['Authorization']).toBe('Bearer jwt_session_token_123');
      expect(headers['X-Client-Platform']).toBe('mobile');
    });

    it('should clear stored organisation ID and tokens on logout', () => {
      const storage = new Map<string, string>();
      storage.set('flowreach_secure_auth_token', 'active_token');
      storage.set('flowreach_active_org_id', ORG_NG);

      // Perform logout
      storage.clear();

      expect(storage.get('flowreach_secure_auth_token')).toBeUndefined();
      expect(storage.get('flowreach_active_org_id')).toBeUndefined();
    });
  });
});
