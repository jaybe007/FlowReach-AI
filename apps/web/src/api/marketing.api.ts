/**
 * FlowReach AI - Phase 20 Enterprise Marketing API Client
 * Product of Cloud Current International Limited
 */

import { api } from './client';
import {
  IMarketingCampaign,
  IMarketingBrandProfile,
  IMarketingGeneratedContent,
  IMarketingContentTemplate,
  IMarketingAudienceSegment,
  IAudiencePreviewResult,
  IMarketingJourney,
  IMarketingExperiment,
  IMarketingExperimentResult,
  IMarketingBudgetAllocation,
  IMarketingCostRecord,
  IMarketingAiRecommendation,
} from '@flowreach/shared';

export const marketingApi = {
  // ==========================================
  // Campaign Management Endpoints
  // ==========================================

  async getCampaigns(params?: {
    search?: string;
    status?: string;
    objective?: string;
    channel?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ campaigns: IMarketingCampaign[]; total: number }> {
    return api.get<{ campaigns: IMarketingCampaign[]; total: number }>(
      '/marketing/campaigns',
      params,
    );
  },

  async getCampaign(id: string): Promise<IMarketingCampaign> {
    return api.get<IMarketingCampaign>(`/marketing/campaigns/${id}`);
  },

  async createCampaign(dto: {
    name: string;
    description?: string;
    objective: string;
    category?: string;
    channels: string[];
    targetAudienceId?: string;
    budget?: number;
    currency?: string;
    startDate?: string;
    endDate?: string;
    scheduledAt?: string;
    timezone?: string;
    requiresApproval?: boolean;
    trackingConfig?: Record<string, any>;
  }): Promise<IMarketingCampaign> {
    return api.post<IMarketingCampaign>('/marketing/campaigns', dto);
  },

  async updateCampaign(id: string, dto: Partial<IMarketingCampaign>): Promise<IMarketingCampaign> {
    return api.patch<IMarketingCampaign>(`/marketing/campaigns/${id}`, dto);
  },

  async duplicateCampaign(id: string, dto?: { newName?: string }): Promise<IMarketingCampaign> {
    return api.post<IMarketingCampaign>(`/marketing/campaigns/${id}/duplicate`, dto || {});
  },

  async scheduleCampaign(id: string, scheduledAt: string): Promise<IMarketingCampaign> {
    return api.post<IMarketingCampaign>(`/marketing/campaigns/${id}/schedule`, { scheduledAt });
  },

  async pauseCampaign(id: string): Promise<IMarketingCampaign> {
    return api.post<IMarketingCampaign>(`/marketing/campaigns/${id}/pause`, {});
  },

  async resumeCampaign(id: string): Promise<IMarketingCampaign> {
    return api.post<IMarketingCampaign>(`/marketing/campaigns/${id}/resume`, {});
  },

  async cancelCampaign(id: string): Promise<IMarketingCampaign> {
    return api.post<IMarketingCampaign>(`/marketing/campaigns/${id}/cancel`, {});
  },

  async getCampaignAnalytics(id: string): Promise<{
    campaignId: string;
    name: string;
    status: string;
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
    converted: number;
    deliveryRatePercent: number;
    openRatePercent: number;
    clickThroughRatePercent: number;
    conversionRatePercent: number;
    spend: number;
    revenue: number;
    romiPercent: number;
    channelBreakdown: Record<string, any>;
  }> {
    return api.get(`/marketing/campaigns/${id}/analytics`);
  },

  // ==========================================
  // Approvals & Governance Endpoints
  // ==========================================

  async submitCampaignApproval(
    campaignId: string,
    dto?: { requiredRole?: string; notes?: string },
  ): Promise<any> {
    return api.post(`/marketing/campaigns/${campaignId}/approvals/submit`, dto || {});
  },

  async reviewCampaignApproval(
    campaignId: string,
    dto: { decision: 'approved' | 'rejected'; comments?: string },
  ): Promise<any> {
    return api.post(`/marketing/campaigns/${campaignId}/approvals/review`, dto);
  },

  async getCampaignApprovals(campaignId: string): Promise<any[]> {
    return api.get<any[]>(`/marketing/campaigns/${campaignId}/approvals`);
  },

  // ==========================================
  // Brand Profile & Voice Endpoints
  // ==========================================

  async getDefaultBrandProfile(): Promise<IMarketingBrandProfile | null> {
    return api.get<IMarketingBrandProfile | null>('/marketing/brand-profiles/default');
  },

  async getBrandProfiles(): Promise<IMarketingBrandProfile[]> {
    return api.get<IMarketingBrandProfile[]>('/marketing/brand-profiles');
  },

  async createBrandProfile(dto: {
    brandName: string;
    tagline?: string;
    brandDescription?: string;
    toneOfVoice: string;
    preferredVocabulary?: string[];
    restrictedVocabulary?: string[];
    approvedSlogans?: string[];
    styleGuidelines?: string;
    sampleContentSnippets?: string[];
    targetAudiencePersona?: Record<string, any>;
  }): Promise<IMarketingBrandProfile> {
    return api.post<IMarketingBrandProfile>('/marketing/brand-profiles', dto);
  },

  async updateBrandProfile(
    id: string,
    dto: Partial<IMarketingBrandProfile>,
  ): Promise<IMarketingBrandProfile> {
    return api.patch<IMarketingBrandProfile>(`/marketing/brand-profiles/${id}`, dto);
  },

  // ==========================================
  // AI Marketing Strategy & Content Studio
  // ==========================================

  async generateAiStrategy(dto: {
    campaignName: string;
    objective: string;
    targetIndustry?: string;
    targetAudienceDescription: string;
    channels: string[];
    totalBudget?: number;
    currency?: string;
    durationWeeks?: number;
    brandProfileId?: string;
  }): Promise<{
    campaignName: string;
    executiveSummary: string;
    strategicThemes: string[];
    targetPersonaSummary: string;
    recommendedChannelSplits: Array<{
      channel: string;
      percentage: number;
      rationale: string;
    }>;
    contentPillars: Array<{
      pillarName: string;
      topics: string[];
      channelFit: string[];
    }>;
    suggestedFlightPlan: Array<{
      week: number;
      focus: string;
      keyActivities: string[];
    }>;
    projectedKpis: {
      estimatedImpressions: number;
      projectedLeads: number;
      estimatedConversions: number;
      confidenceScore: number;
      disclaimer: string;
    };
    suggestedExperiments: Array<{
      experimentType: string;
      hypothesis: string;
      variable: string;
    }>;
  }> {
    return api.post('/marketing/ai/strategy', dto);
  },

  async generateAiContent(dto: {
    campaignId?: string;
    contentType: string;
    channel: string;
    prompt: string;
    tone?: string;
    targetPersona?: string;
    productDetails?: string;
    generateVariationsCount?: number;
    brandProfileId?: string;
  }): Promise<IMarketingGeneratedContent> {
    return api.post<IMarketingGeneratedContent>('/marketing/ai/content/generate', dto);
  },

  async rewriteContent(dto: {
    originalText: string;
    instruction: 'shorten' | 'expand' | 'more_persuasive' | 'more_formal' | 'more_casual' | 'add_urgency' | 'custom';
    customInstruction?: string;
    targetChannel?: string;
  }): Promise<{ rewrittenText: string; explanation: string }> {
    return api.post('/marketing/ai/content/rewrite', dto);
  },

  async reviewContent(
    id: string,
    dto: { status: 'approved' | 'rejected'; comments?: string },
  ): Promise<IMarketingGeneratedContent> {
    return api.post<IMarketingGeneratedContent>(`/marketing/ai/content/${id}/review`, dto);
  },

  async getGeneratedContent(params?: {
    campaignId?: string;
    channel?: string;
    status?: string;
  }): Promise<IMarketingGeneratedContent[]> {
    return api.get<IMarketingGeneratedContent[]>('/marketing/ai/content', params);
  },

  // ==========================================
  // Audience Segments & Dynamic Rule Builder
  // ==========================================

  async getAudiences(): Promise<IMarketingAudienceSegment[]> {
    return api.get<IMarketingAudienceSegment[]>('/marketing/audiences');
  },

  async createAudience(dto: {
    name: string;
    description?: string;
    segmentType: 'static' | 'dynamic';
    targetEntity: 'lead' | 'customer_account' | 'mixed';
    matchType: 'all' | 'any';
    rules: Array<{
      field: string;
      operator: string;
      value: string;
      orderIndex?: number;
    }>;
  }): Promise<IMarketingAudienceSegment> {
    return api.post<IMarketingAudienceSegment>('/marketing/audiences', dto);
  },

  async updateAudience(
    id: string,
    dto: Partial<IMarketingAudienceSegment>,
  ): Promise<IMarketingAudienceSegment> {
    return api.patch<IMarketingAudienceSegment>(`/marketing/audiences/${id}`, dto);
  },

  async previewAudience(dto: {
    targetEntity?: string;
    matchType?: 'all' | 'any';
    rules: Array<{
      field: string;
      operator: string;
      value: string;
    }>;
  }): Promise<IAudiencePreviewResult> {
    return api.post<IAudiencePreviewResult>('/marketing/audiences/preview', dto);
  },

  // ==========================================
  // Campaign Recipients & Batch Dispatch
  // ==========================================

  async prepareRecipients(
    campaignId: string,
    dto?: { audienceSegmentId?: string; channel?: string; limit?: number },
  ): Promise<{ enrolledCount: number; suppressedCount: number; message: string }> {
    return api.post(`/marketing/campaigns/${campaignId}/recipients/prepare`, dto || {});
  },

  async getCampaignRecipients(
    campaignId: string,
    params?: { channel?: string; status?: string; limit?: number; offset?: number },
  ): Promise<{ recipients: any[]; total: number }> {
    return api.get(`/marketing/campaigns/${campaignId}/recipients`, params);
  },

  async dispatchBatch(
    campaignId: string,
    dto?: { channel?: string; batchSize?: number; dryRun?: boolean },
  ): Promise<{
    campaignId: string;
    channel?: string;
    dispatchedCount: number;
    dryRun: boolean;
    results: any[];
  }> {
    return api.post(`/marketing/campaigns/${campaignId}/dispatch/batch`, dto || {});
  },

  // ==========================================
  // Content Templates
  // ==========================================

  async getTemplates(params?: { channel?: string; category?: string }): Promise<IMarketingContentTemplate[]> {
    return api.get<IMarketingContentTemplate[]>('/marketing/templates', params);
  },

  async createTemplate(dto: {
    name: string;
    channel: string;
    category?: string;
    subjectTemplate?: string;
    bodyTemplate: string;
    tokens?: string[];
    tokenFallbacks?: Record<string, string>;
    isHtml?: boolean;
  }): Promise<IMarketingContentTemplate> {
    return api.post<IMarketingContentTemplate>('/marketing/templates', dto);
  },

  async updateTemplate(
    id: string,
    dto: Partial<IMarketingContentTemplate>,
  ): Promise<IMarketingContentTemplate> {
    return api.patch<IMarketingContentTemplate>(`/marketing/templates/${id}`, dto);
  },

  // ==========================================
  // Customer Journey Workflows
  // ==========================================

  async getJourneys(): Promise<IMarketingJourney[]> {
    return api.get<IMarketingJourney[]>('/marketing/journeys');
  },

  async createJourney(dto: {
    name: string;
    description?: string;
    entryTrigger: string;
    entryCriteria?: Record<string, any>;
    exitCriteria?: Record<string, any>;
    nodes: Array<{
      nodeType: string;
      nodeConfig: Record<string, any>;
      orderIndex: number;
    }>;
  }): Promise<IMarketingJourney> {
    return api.post<IMarketingJourney>('/marketing/journeys', dto);
  },

  async updateJourney(
    id: string,
    dto: Partial<IMarketingJourney>,
  ): Promise<IMarketingJourney> {
    return api.patch<IMarketingJourney>(`/marketing/journeys/${id}`, dto);
  },

  async activateJourney(id: string): Promise<IMarketingJourney> {
    return api.post<IMarketingJourney>(`/marketing/journeys/${id}/activate`, {});
  },

  async pauseJourney(id: string): Promise<IMarketingJourney> {
    return api.post<IMarketingJourney>(`/marketing/journeys/${id}/pause`, {});
  },

  async executeJourney(dto: {
    journeyId: string;
    leadId?: string;
    customerId?: string;
    payload?: Record<string, any>;
  }): Promise<any> {
    return api.post('/marketing/journeys/execute', dto);
  },

  // ==========================================
  // Experiments & A/B Testing
  // ==========================================

  async createExperiment(dto: {
    campaignId: string;
    name: string;
    experimentType: string;
    evaluationMetric?: string;
    minSampleSize?: number;
    confidenceLevel?: number;
    variants: Array<{
      variantKey: string;
      name: string;
      allocationPercent: number;
      contentPayload: Record<string, any>;
    }>;
  }): Promise<IMarketingExperiment> {
    return api.post<IMarketingExperiment>('/marketing/experiments', dto);
  },

  async getExperimentResults(id: string): Promise<IMarketingExperimentResult> {
    return api.get<IMarketingExperimentResult>(`/marketing/experiments/${id}/results`);
  },

  async concludeExperiment(
    id: string,
    dto: { winningVariantId?: string; reason?: string },
  ): Promise<any> {
    return api.post(`/marketing/experiments/${id}/conclude`, dto);
  },

  // ==========================================
  // Event Tracking & Webhooks
  // ==========================================

  async getCampaignEvents(
    campaignId: string,
    params?: { eventType?: string; limit?: number },
  ): Promise<any[]> {
    return api.get<any[]>(`/marketing/campaigns/${campaignId}/events`, params);
  },

  async processWebhookEvent(dto: {
    provider: string;
    eventType: string;
    providerEventId?: string;
    timestamp?: string;
    rawPayload: Record<string, any>;
  }): Promise<any> {
    return api.post('/marketing/events/webhook', dto);
  },

  // ==========================================
  // Attribution & ROMI Analytics
  // ==========================================

  async recordTouchpoint(dto: {
    campaignId: string;
    channel: string;
    touchpointType: string;
    recipientId?: string;
    leadId?: string;
    customerId?: string;
    opportunityId?: string;
    revenue?: number;
    currency?: string;
  }): Promise<any> {
    return api.post('/marketing/attribution/touchpoints', dto);
  },

  async getAttributionSummary(params?: {
    model?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{
    model: string;
    totalRevenue: number;
    totalTouchpoints: number;
    campaignRankings: Array<{
      campaignId: string;
      campaignName: string;
      attributedRevenue: number;
      attributedTouchpoints: number;
      percentage: number;
    }>;
    channelPerformance: Record<string, { touchpoints: number; revenue: number }>;
  }> {
    return api.get('/marketing/attribution/summary', params);
  },

  async getOpportunityAttribution(opportunityId: string): Promise<any> {
    return api.get(`/marketing/attribution/opportunity/${opportunityId}`);
  },

  // ==========================================
  // Budget & Spend Management
  // ==========================================

  async createBudgetAllocation(dto: {
    campaignId?: string;
    period: string;
    year: number;
    month?: number;
    channel?: string;
    allocatedAmount: number;
    currency?: string;
    alertThresholdPercent?: number;
  }): Promise<IMarketingBudgetAllocation> {
    return api.post<IMarketingBudgetAllocation>('/marketing/budgets/allocations', dto);
  },

  async recordMarketingCost(dto: {
    campaignId?: string;
    costType: string;
    amount: number;
    currency?: string;
    isEstimated?: boolean;
    invoiceReference?: string;
    notes?: string;
  }): Promise<IMarketingCostRecord> {
    return api.post<IMarketingCostRecord>('/marketing/budgets/costs', dto);
  },

  async getBudgetUtilization(params?: {
    year?: number;
    month?: number;
    campaignId?: string;
  }): Promise<{
    totalAllocated: number;
    totalSpent: number;
    utilizationPercent: number;
    currency: string;
    thresholdAlerts: Array<{
      id: string;
      period: string;
      allocated: number;
      spent: number;
      percent: number;
    }>;
    costTypeBreakdown: Record<string, number>;
  }> {
    return api.get('/marketing/budgets/utilization', params);
  },

  // ==========================================
  // AI Marketing Optimization Recommendations
  // ==========================================

  async generateRecommendations(dto?: {
    campaignId?: string;
    focusArea?: string;
  }): Promise<IMarketingAiRecommendation[]> {
    return api.post<IMarketingAiRecommendation[]>(
      '/marketing/ai/recommendations/generate',
      dto || {},
    );
  },

  async getRecommendations(params?: {
    campaignId?: string;
    status?: string;
  }): Promise<IMarketingAiRecommendation[]> {
    return api.get<IMarketingAiRecommendation[]>('/marketing/ai/recommendations', params);
  },

  async applyRecommendation(
    id: string,
    dto?: { notes?: string },
  ): Promise<IMarketingAiRecommendation> {
    return api.post<IMarketingAiRecommendation>(
      `/marketing/ai/recommendations/${id}/apply`,
      dto || {},
    );
  },
};
