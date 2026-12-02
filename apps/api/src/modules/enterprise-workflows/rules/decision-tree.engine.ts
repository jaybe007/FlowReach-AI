/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Decision Tree Engine
 *
 * Implements hierarchical decision trees with binary branching (trueBranch/falseBranch),
 * multi-way child routing, fallback defaults, and complete execution audit paths.
 */

import { Injectable, Logger } from '@nestjs/common';
import { EnterpriseWorkflowAstExpressionService } from './ast-expression.service';
import {
  IDecisionTreeNode,
  IDecisionTreeEvaluationResult,
} from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowDecisionTreeEngine {
  private readonly logger = new Logger(EnterpriseWorkflowDecisionTreeEngine.name);
  private readonly astService: EnterpriseWorkflowAstExpressionService;

  constructor(astService?: EnterpriseWorkflowAstExpressionService) {
    this.astService = astService || new EnterpriseWorkflowAstExpressionService();
  }

  /**
   * Traverses and evaluates a decision tree against the execution context.
   */
  public evaluate(
    rootNode: IDecisionTreeNode,
    context: Record<string, any>,
  ): IDecisionTreeEvaluationResult {
    const startTime = Date.now();
    const pathTaken: string[] = [];
    const stepExplanations: string[] = [];

    let currentNode: IDecisionTreeNode | undefined = rootNode;
    let selectedOutcome: string | undefined;
    let selectedReturnValues: Record<string, any> | undefined;

    while (currentNode) {
      pathTaken.push(currentNode.id);

      // If node defines outcome, record it
      if (currentNode.outcome) {
        selectedOutcome = currentNode.outcome;
      }
      if (currentNode.returnValues) {
        selectedReturnValues = { ...(selectedReturnValues || {}), ...currentNode.returnValues };
      }

      // 1. Binary branching with trueBranch and falseBranch
      if (currentNode.condition && (currentNode.trueBranch || currentNode.falseBranch)) {
        const condPassed = this.astService.evaluateBooleanCondition(currentNode.condition, context);
        stepExplanations.push(
          `Node "${currentNode.id}" condition (${currentNode.condition}) evaluated to ${condPassed}`,
        );

        if (condPassed) {
          currentNode = currentNode.trueBranch;
        } else {
          currentNode = currentNode.falseBranch;
        }
        continue;
      }

      // 2. Multi-way child branching
      if (currentNode.children && currentNode.children.length > 0) {
        let matchedChild: IDecisionTreeNode | undefined;
        let defaultChild: IDecisionTreeNode | undefined;

        for (const child of currentNode.children) {
          if (child.isDefault) {
            defaultChild = child.node;
          }
          if (child.condition) {
            const childMatched = this.astService.evaluateBooleanCondition(child.condition, context);
            if (childMatched) {
              stepExplanations.push(
                `Child branch "${child.id}" condition (${child.condition}) matched`,
              );
              matchedChild = child.node;
              break;
            }
          }
        }

        if (matchedChild) {
          currentNode = matchedChild;
        } else if (defaultChild) {
          stepExplanations.push(`No child conditions matched; following default branch`);
          currentNode = defaultChild;
        } else {
          // Leaf reached in multi-way branch
          currentNode = undefined;
        }
        continue;
      }

      // Leaf node reached
      break;
    }

    const durationMs = Date.now() - startTime;
    const finalNodeId = pathTaken[pathTaken.length - 1];

    const explanation =
      stepExplanations.length > 0
        ? stepExplanations.join(' -> ') + `. Selected leaf "${finalNodeId}" with outcome "${selectedOutcome || 'none'}".`
        : `Evaluated decision tree. Selected leaf "${finalNodeId}".`;

    return {
      selectedNodeId: finalNodeId,
      outcome: selectedOutcome,
      returnValues: selectedReturnValues,
      pathTaken,
      durationMs,
      explanation,
    };
  }
}
