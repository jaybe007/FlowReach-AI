// ==============================================================================
// FLOWREACH AI — ENTERPRISE WORKFLOW EVENT BUS SERVICE
// Multi-tenant domain event router and sandboxed filter evaluation.
// ==============================================================================

import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter } from 'events';
import { PrismaService } from '../../../prisma/prisma.service';
import { EnterpriseWorkflowDebounceService } from './enterprise-workflow-debounce.service';
import { EnterpriseWorkflowAstExpressionService } from '../rules/ast-expression.service';

@Injectable()
export class EnterpriseWorkflowEventBusService {
  private readonly logger = new Logger(EnterpriseWorkflowEventBusService.name);
  private readonly internalEmitter = new EventEmitter();
  private readonly astEngine: EnterpriseWorkflowAstExpressionService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly debounceService: EnterpriseWorkflowDebounceService,
    astService?: EnterpriseWorkflowAstExpressionService,
  ) {
    this.internalEmitter.setMaxListeners(100);
    this.astEngine = astService || new EnterpriseWorkflowAstExpressionService();
  }

  /**
   * Internal event subscription for inter-service communication.
   */
  on(event: string, listener: (...args: any[]) => void): void {
    this.internalEmitter.on(event, listener);
  }

  emit(event: string, ...args: any[]): boolean {
    return this.internalEmitter.emit(event, ...args);
  }

  /**
   * Safe, sandboxed evaluation of boolean filter expressions against event payloads.
   * Supports nested path lookups and comparison operators without eval().
   */
  evaluateFilterExpression(expression: string | null | undefined, payload: Record<string, any>): boolean {
    if (!expression || expression.trim().length === 0) {
      return true; // No filter = all events match
    }

    try {
      // Evaluate using formal AST engine
      const context = { payload, ...payload };
      return this.astEngine.evaluateBooleanCondition(expression, context);
    } catch (err: any) {
      this.logger.warn(`Filter evaluation error for expression '${expression}': ${err.message}`);
      return false;
    }
  }

  private resolvePropertyPath(obj: any, path: string): any {
    if (!obj || typeof obj !== 'object') return undefined;
    return path.split('.').reduce((acc, part) => (acc ? acc[part] : undefined), obj);
  }

  private parseLiteralValue(str: string): any {
    if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
      return str.slice(1, -1);
    }
    if (str === 'true') return true;
    if (str === 'false') return false;
    if (str === 'null') return null;
    if (!isNaN(Number(str))) return Number(str);
    return str;
  }

  /**
   * Publishes an enterprise domain event strictly partitioned by tenant.
   * Matches all active workflow triggers subscribed to the event in that organization.
   */
  async publishDomainEvent(
    organisationId: string,
    eventName: string,
    payload: Record<string, any>,
    onTriggerDispatch: (trigger: any, data: any) => Promise<any>,
  ): Promise<number> {
    const triggers = await this.prisma.enterpriseWorkflowTrigger.findMany({
      where: {
        organisationId,
        eventName,
        triggerType: 'domain_event',
        isActive: true,
        workflow: {
          status: 'active',
        },
      },
      include: {
        workflow: {
          select: {
            id: true,
            name: true,
            status: true,
            activeVersion: true,
          },
        },
      },
    });

    let triggeredCount = 0;

    for (const trigger of triggers) {
      // Evaluate filter expression
      const passesFilter = this.evaluateFilterExpression(trigger.filterExpression, payload);
      if (!passesFilter) {
        continue;
      }

      // Handle debounce window
      if (trigger.debounceWindowMs > 0) {
        await this.debounceService.bufferEvent(
          {
            organisationId,
            workflowId: trigger.workflowId,
            triggerId: trigger.id,
            triggerType: 'domain_event',
            payload,
          },
          trigger.debounceWindowMs,
          async (coalesced) => {
            await onTriggerDispatch(trigger, coalesced.payload);
          },
        );
      } else {
        await onTriggerDispatch(trigger, payload);
      }

      triggeredCount++;
    }

    return triggeredCount;
  }
}
