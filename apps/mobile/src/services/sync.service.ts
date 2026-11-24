/**
 * FLOWREACH AI — MOBILE OFFLINE SYNC ENGINE
 * Phase 14: Offline-First Synchronization & Conflict Handling
 */

import { mobileApi } from './api.service';
import { MobileOfflineDraftDto, SyncBatchResponseDto, SyncEntityType, SyncAction } from '@flowreach/shared';

class OfflineSyncEngine {
  private draftsQueue: MobileOfflineDraftDto[] = [];
  private deviceId: string = 'device-default-client-id';

  setDeviceId(id: string) {
    this.deviceId = id;
  }

  getPendingDrafts(): MobileOfflineDraftDto[] {
    return [...this.draftsQueue];
  }

  getPendingCount(): number {
    return this.draftsQueue.length;
  }

  /**
   * Enqueue a new offline draft
   */
  enqueueDraft(
    entityType: SyncEntityType,
    action: SyncAction,
    payload: Record<string, any>,
  ): MobileOfflineDraftDto {
    const draft: MobileOfflineDraftDto = {
      clientDraftId: `draft_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      entityType,
      action,
      draftPayload: payload,
      syncStatus: 'pending',
      clientCreatedAt: new Date().toISOString(),
    };

    this.draftsQueue.push(draft);
    return draft;
  }

  /**
   * Dispatch all pending drafts to the backend sync batch endpoint
   */
  async syncNow(): Promise<SyncBatchResponseDto | null> {
    if (this.draftsQueue.length === 0) {
      return null;
    }

    try {
      const response = await mobileApi.post<SyncBatchResponseDto>('/mobile/sync/batch', {
        deviceId: this.deviceId,
        drafts: this.draftsQueue,
      });

      // Filter out successfully synced drafts, keep conflicts/failed for user review
      const syncedIds = new Set(
        response.results
          .filter((r) => r.syncStatus === 'synced')
          .map((r) => r.clientDraftId),
      );

      this.draftsQueue = this.draftsQueue.filter((d) => !syncedIds.has(d.clientDraftId));

      return response;
    } catch (err) {
      console.warn('[SyncEngine] Sync failed, keeping drafts in offline queue:', err);
      throw err;
    }
  }

  /**
   * Discard a draft
   */
  discardDraft(clientDraftId: string) {
    this.draftsQueue = this.draftsQueue.filter((d) => d.clientDraftId !== clientDraftId);
  }
}

export const syncEngine = new OfflineSyncEngine();
