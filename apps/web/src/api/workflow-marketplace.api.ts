// ==============================================================================
// FLOWREACH AI — WORKFLOW MARKETPLACE WEB API CLIENT
// Phase 21, Stage 13: Discovery, Publishing, Import, Versioning, Sharing,
// Reviews, Moderation & Telemetry API Client.
// ==============================================================================

import { api } from './client';
import {
  IMarketplaceTemplateSummary,
  IMarketplaceTemplateDetail,
  IMarketplaceImportResult,
  IMarketplaceReviewItem,
  IMarketplacePublishDto,
} from '@flowreach/shared';

export interface ISearchMarketplaceParams {
  query?: string;
  department?: string;
  category?: string;
  industry?: string;
  tag?: string;
  sortBy?: 'POPULAR' | 'RATING' | 'RECENT' | 'FEATURED' | 'NAME';
  page?: number;
  limit?: number;
  verifiedOnly?: boolean;
  communityOnly?: boolean;
}

export interface IMarketplaceCategory {
  id: string;
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  displayOrder: number;
  count?: number;
}

export const marketplaceApi = {
  // 1. Discovery
  async searchTemplates(params?: ISearchMarketplaceParams): Promise<{
    items: IMarketplaceTemplateSummary[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await api.get<any>('/enterprise-workflows/marketplace/templates', params);
    return res?.data !== undefined ? res.data : res;
  },

  async getFeatured(): Promise<{
    featured: IMarketplaceTemplateSummary[];
    trending: IMarketplaceTemplateSummary[];
    highestRated: IMarketplaceTemplateSummary[];
  }> {
    const res = await api.get<any>('/enterprise-workflows/marketplace/templates/featured');
    return res?.data !== undefined ? res.data : res;
  },

  async getCategories(): Promise<IMarketplaceCategory[]> {
    const res = await api.get<any>('/enterprise-workflows/marketplace/templates/categories');
    return res?.data !== undefined ? res.data : res;
  },

  async getTemplate(idOrSlug: string): Promise<IMarketplaceTemplateDetail> {
    const res = await api.get<any>(`/enterprise-workflows/marketplace/templates/${idOrSlug}`);
    return res?.data !== undefined ? res.data : res;
  },

  // 2. Publishing
  async publishTemplate(dto: IMarketplacePublishDto): Promise<any> {
    const res = await api.post<any>('/enterprise-workflows/marketplace/templates', dto);
    return res?.data !== undefined ? res.data : res;
  },

  async publishNewVersion(templateId: string, dto: { version: string; releaseNotes?: string; changelog?: string }): Promise<any> {
    const res = await api.post<any>(`/enterprise-workflows/marketplace/templates/${templateId}/versions`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  // 3. Import & Updates
  async importTemplate(templateId: string, customName?: string): Promise<IMarketplaceImportResult> {
    const res = await api.post<any>(`/enterprise-workflows/marketplace/templates/${templateId}/import`, { customName });
    return res?.data !== undefined ? res.data : res;
  },

  async listOrgImports(): Promise<any[]> {
    const res = await api.get<any>('/enterprise-workflows/marketplace/imports');
    return res?.data !== undefined ? res.data : res;
  },

  async checkUpdates(workflowId: string): Promise<any> {
    const res = await api.get<any>(`/enterprise-workflows/marketplace/imports/${workflowId}/check-updates`);
    return res?.data !== undefined ? res.data : res;
  },

  // 4. Sharing & Governance
  async shareTemplate(templateId: string, dto: { targetOrgId?: string; targetUserId?: string; permissionLevel?: string }): Promise<any> {
    const res = await api.post<any>(`/enterprise-workflows/marketplace/templates/${templateId}/shares`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async listShares(templateId: string): Promise<any[]> {
    const res = await api.get<any>(`/enterprise-workflows/marketplace/templates/${templateId}/shares`);
    return res?.data !== undefined ? res.data : res;
  },

  async revokeShare(templateId: string, shareId: string): Promise<any> {
    const res = await api.delete<any>(`/enterprise-workflows/marketplace/templates/${templateId}/shares/${shareId}`);
    return res?.data !== undefined ? res.data : res;
  },

  // 5. Reviews & Community
  async submitReview(templateId: string, dto: { rating: number; title?: string; comment?: string }): Promise<any> {
    const res = await api.post<any>(`/enterprise-workflows/marketplace/templates/${templateId}/reviews`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async listReviews(templateId: string): Promise<IMarketplaceReviewItem[]> {
    const res = await api.get<any>(`/enterprise-workflows/marketplace/templates/${templateId}/reviews`);
    return res?.data !== undefined ? res.data : res;
  },

  async voteReviewHelpful(reviewId: string, isHelpful: boolean): Promise<any> {
    const res = await api.post<any>(`/enterprise-workflows/marketplace/reviews/${reviewId}/vote`, { isHelpful });
    return res?.data !== undefined ? res.data : res;
  },

  async reportTemplate(templateId: string, dto: { reason: string; details: string }): Promise<any> {
    const res = await api.post<any>(`/enterprise-workflows/marketplace/templates/${templateId}/reports`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  // 6. Moderation & Analytics
  async getModerationQueue(status?: string): Promise<any[]> {
    const res = await api.get<any>('/enterprise-workflows/marketplace/moderation/queue', { status });
    return res?.data !== undefined ? res.data : res;
  },

  async applyModeration(templateId: string, dto: { action: string; comments?: string }): Promise<any> {
    const res = await api.post<any>(`/enterprise-workflows/marketplace/moderation/${templateId}/decision`, dto);
    return res?.data !== undefined ? res.data : res;
  },

  async getAnalytics(): Promise<any> {
    const res = await api.get<any>('/enterprise-workflows/marketplace/analytics/overview');
    return res?.data !== undefined ? res.data : res;
  },
};
