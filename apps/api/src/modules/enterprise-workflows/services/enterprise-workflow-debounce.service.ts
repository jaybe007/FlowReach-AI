// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW DEBOUNCE SERVICE
// Sliding-window debounce buffer for high-frequency burst coalescing.
// ==============================================================================

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

export interface IDebouncePayload {
  organisationId: string;
  workflowId: string;
  triggerId: string;
  triggerType: string;
  payload: Record<string, any>;
  correlationId?: string;
}

interface IDebounceEntry {
  timer: NodeJS.Timeout;
  latestPayload: IDebouncePayload;
  coalescedCount: number;
  firstEventTimestamp: number;
}

@Injectable()
export class EnterpriseWorkflowDebounceService implements OnModuleDestroy {
  private readonly logger = new Logger(EnterpriseWorkflowDebounceService.name);
  private readonly buffer = new Map<string, IDebounceEntry>();

  onModuleDestroy() {
    // Clean up active timers on shutdown
    for (const entry of this.buffer.values()) {
      clearTimeout(entry.timer);
    }
    this.buffer.clear();
  }

  /**
   * Enqueues an event into the sliding window debounce buffer.
   * If a timer is already active for this trigger, it resets the window and coalesces the payload.
   */
  bufferEvent(
    data: IDebouncePayload,
    windowMs: number,
    onFlush: (coalescedData: IDebouncePayload, count: number) => Promise<any>,
  ): Promise<{ debounced: boolean; coalescedCount: number }> {
    const bufferKey = `${data.organisationId}:${data.triggerId}:${data.workflowId}`;

    if (windowMs <= 0) {
      // Immediate execution (no debounce)
      onFlush(data, 1).catch((err) =>
        this.logger.error(`Error in immediate dispatch: ${err.message}`),
      );
      return Promise.resolve({ debounced: false, coalescedCount: 1 });
    }

    const existing = this.buffer.get(bufferKey);
    const count = existing ? existing.coalescedCount + 1 : 1;

    if (existing) {
      clearTimeout(existing.timer);
    }

    const timer = setTimeout(async () => {
      this.buffer.delete(bufferKey);
      try {
        await onFlush(data, count);
        this.logger.log(
          `Debounce window closed for key '${bufferKey}'. Dispatched execution with ${count} coalesced events.`,
        );
      } catch (err: any) {
        this.logger.error(`Error flushing debounced trigger: ${err.message}`);
      }
    }, windowMs);

    this.buffer.set(bufferKey, {
      timer,
      latestPayload: data,
      coalescedCount: count,
      firstEventTimestamp: existing ? existing.firstEventTimestamp : Date.now(),
    });

    return Promise.resolve({ debounced: true, coalescedCount: count });
  }

  /**
   * Retrieves active pending buffer count (for test assertion and telemetry).
   */
  getPendingCount(): number {
    return this.buffer.size;
  }
}
