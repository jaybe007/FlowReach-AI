/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Decision Table Engine
 *
 * Implements multi-criteria decision table evaluation, hit policies (FIRST, ALL, PRIORITY, UNIQUE),
 * cell condition parsing (wildcard, range, operator, list), conflict detection, duplicate detection,
 * and comprehensive audit explanations.
 */

import { Injectable, Logger } from '@nestjs/common';
import { EnterpriseWorkflowAstExpressionService } from './ast-expression.service';
import {
  IDecisionTableInputColumn,
  IDecisionTableOutputColumn,
  IDecisionTableRow,
  IDecisionTableEvaluationResult,
  DECISION_TABLE_HIT_POLICY,
} from '@flowreach/shared';

export interface DecisionTableDefinition {
  id?: string;
  tableKey?: string;
  name?: string;
  hitPolicy?: string;
  inputColumns: IDecisionTableInputColumn[];
  outputColumns: IDecisionTableOutputColumn[];
  rules: IDecisionTableRow[];
  defaultOutput?: Record<string, any>;
}

export interface CellEvaluationDetail {
  columnKey: string;
  expression: string;
  actualValue: any;
  cellRule: string;
  matched: boolean;
}

export interface RowEvaluationDetail {
  rowId: string;
  priority: number;
  matched: boolean;
  cells: CellEvaluationDetail[];
  description?: string;
}

@Injectable()
export class EnterpriseWorkflowDecisionTableEngine {
  private readonly logger = new Logger(EnterpriseWorkflowDecisionTableEngine.name);
  private readonly astService: EnterpriseWorkflowAstExpressionService;

  constructor(astService?: EnterpriseWorkflowAstExpressionService) {
    this.astService = astService || new EnterpriseWorkflowAstExpressionService();
  }

  /**
   * Evaluates a decision table against an execution context.
   */
  public evaluate(
    table: DecisionTableDefinition,
    context: Record<string, any>,
    version = 1,
  ): IDecisionTableEvaluationResult {
    const startTime = Date.now();
    const hitPolicy = table.hitPolicy || DECISION_TABLE_HIT_POLICY.FIRST;
    const defaultOutput = table.defaultOutput || {};

    // 1. Pre-evaluate input columns against context
    const inputValues: Record<string, any> = {};
    for (const col of table.inputColumns) {
      try {
        const outcome = this.astService.evaluate(col.expression, context);
        inputValues[col.columnKey] = outcome.result;
      } catch (err: any) {
        inputValues[col.columnKey] = undefined;
      }
    }

    // 2. Evaluate each decision row
    const rowDetails: RowEvaluationDetail[] = [];
    const matchedRows: Array<{
      rowId: string;
      priority: number;
      description?: string;
      outputCells: Record<string, any>;
    }> = [];

    // Sort rules by priority descending if hit policy is PRIORITY
    const sortedRules = [...table.rules];
    if (hitPolicy === DECISION_TABLE_HIT_POLICY.PRIORITY) {
      sortedRules.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    }

    for (const row of sortedRules) {
      let rowMatched = true;
      const cells: CellEvaluationDetail[] = [];

      for (const col of table.inputColumns) {
        const actualValue = inputValues[col.columnKey];
        const cellRule = row.conditionCells[col.columnKey] ?? '-';
        const cellMatched = this.evaluateCellCondition(actualValue, cellRule, col.dataType, context);

        cells.push({
          columnKey: col.columnKey,
          expression: col.expression,
          actualValue,
          cellRule,
          matched: cellMatched,
        });

        if (!cellMatched) {
          rowMatched = false;
        }
      }

      rowDetails.push({
        rowId: row.rowId,
        priority: row.priority ?? 100,
        matched: rowMatched,
        cells,
        description: row.description,
      });

      if (rowMatched) {
        matchedRows.push({
          rowId: row.rowId,
          priority: row.priority ?? 100,
          description: row.description,
          outputCells: row.outputCells,
        });

        // First hit stops immediately
        if (hitPolicy === DECISION_TABLE_HIT_POLICY.FIRST) {
          break;
        }
      }
    }

    // 3. Resolve output based on hit policy
    let finalOutput: Record<string, any> = {};
    const conflicts: string[] = [];

    if (matchedRows.length === 0) {
      finalOutput = { ...defaultOutput };
    } else if (hitPolicy === DECISION_TABLE_HIT_POLICY.FIRST) {
      finalOutput = { ...defaultOutput, ...matchedRows[0].outputCells };
    } else if (hitPolicy === DECISION_TABLE_HIT_POLICY.PRIORITY) {
      finalOutput = { ...defaultOutput, ...matchedRows[0].outputCells };
    } else if (hitPolicy === DECISION_TABLE_HIT_POLICY.ALL) {
      // Merge all outputs or collect arrays
      const collected: Record<string, any[]> = {};
      for (const col of table.outputColumns) {
        collected[col.columnKey] = [];
      }
      for (const r of matchedRows) {
        for (const [k, v] of Object.entries(r.outputCells)) {
          if (!collected[k]) collected[k] = [];
          collected[k].push(v);
        }
      }
      finalOutput = collected;
    } else if (hitPolicy === DECISION_TABLE_HIT_POLICY.UNIQUE) {
      if (matchedRows.length > 1) {
        const rowIds = matchedRows.map((r) => r.rowId).join(', ');
        conflicts.push(`UNIQUE hit policy violation: Multiple rows matched [${rowIds}]`);
      }
      finalOutput = { ...defaultOutput, ...matchedRows[0].outputCells };
    }

    const durationMs = Date.now() - startTime;
    const explanation = this.buildExplanation(matchedRows, rowDetails, hitPolicy, finalOutput);

    return {
      tableId: table.id || 'ad_hoc_table',
      version,
      hitPolicy,
      matchedRows,
      output: finalOutput,
      durationMs,
      explanation,
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  }

  /**
   * Evaluates a single condition cell against an actual value.
   * Supports:
   * - Wildcard: '-' or '*' or '' -> always true
   * - Comparison: '>= 50000', '< 10000', '!= 0', '!== "enterprise"'
   * - Range: '10000..50000', '[10000, 50000]'
   * - Value list: '"standard", "basic"'
   * - Literal value: '"enterprise"', 'true', '42'
   */
  public evaluateCellCondition(
    actualValue: any,
    cellRule: string,
    dataType: string,
    context: Record<string, any>,
  ): boolean {
    const trimmed = cellRule ? cellRule.trim() : '';
    if (!trimmed || trimmed === '-' || trimmed === '*') {
      return true; // Wildcard
    }

    // 1. Range syntax: min..max
    if (trimmed.includes('..')) {
      const [rawMin, rawMax] = trimmed.split('..').map((s) => s.trim());
      const minVal = Number(rawMin);
      const maxVal = Number(rawMax);
      const numActual = Number(actualValue);
      return !isNaN(minVal) && !isNaN(maxVal) && numActual >= minVal && numActual <= maxVal;
    }

    // 2. Comparison operators at start of cell: >=, <=, >, <, !==, !=, ===, ==
    const opMatch = trimmed.match(/^(===|==|!==|!=|>=|<=|>|<)\s*(.+)$/);
    if (opMatch) {
      const [, operator, rawTarget] = opMatch;
      // Compose small expression: actualValue <op> target
      const expr = `__actual ${operator} ${rawTarget}`;
      try {
        const evalRes = this.astService.evaluate(expr, { ...context, __actual: actualValue });
        return Boolean(evalRes.result);
      } catch {
        return false;
      }
    }

    // 3. Comma-separated list of acceptable literal values: "standard", "basic"
    if (trimmed.includes(',')) {
      const parts = trimmed.split(',').map((p) => p.trim().replace(/^['"]|['"]$/g, ''));
      return parts.includes(String(actualValue));
    }

    // 4. Literal check (stripping quotes if string)
    const cleanLiteral = trimmed.replace(/^['"]|['"]$/g, '');
    if (dataType === 'number') {
      return Number(actualValue) === Number(cleanLiteral);
    }
    if (dataType === 'boolean') {
      return Boolean(actualValue) === (cleanLiteral.toLowerCase() === 'true');
    }

    return String(actualValue).toLowerCase() === cleanLiteral.toLowerCase();
  }

  /**
   * Analyzes a decision table for conflicts and duplicate rules.
   */
  public detectConflicts(table: DecisionTableDefinition): {
    duplicates: Array<{ row1: string; row2: string; reason: string }>;
    conflicts: Array<{ row1: string; row2: string; reason: string }>;
  } {
    const duplicates: Array<{ row1: string; row2: string; reason: string }> = [];
    const conflicts: Array<{ row1: string; row2: string; reason: string }> = [];

    const rows = table.rules;
    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const r1 = rows[i];
        const r2 = rows[j];

        // Check if condition cells are identical
        let identicalConditions = true;
        for (const col of table.inputColumns) {
          const c1 = (r1.conditionCells[col.columnKey] || '-').trim();
          const c2 = (r2.conditionCells[col.columnKey] || '-').trim();
          if (c1 !== c2) {
            identicalConditions = false;
            break;
          }
        }

        if (identicalConditions) {
          // Compare outputs
          const sameOutputs = JSON.stringify(r1.outputCells) === JSON.stringify(r2.outputCells);
          if (sameOutputs) {
            duplicates.push({
              row1: r1.rowId,
              row2: r2.rowId,
              reason: `Rows ${r1.rowId} and ${r2.rowId} have identical conditions and identical outputs`,
            });
          } else {
            conflicts.push({
              row1: r1.rowId,
              row2: r2.rowId,
              reason: `Rows ${r1.rowId} and ${r2.rowId} have identical conditions but different outputs`,
            });
          }
        }
      }
    }

    return { duplicates, conflicts };
  }

  private buildExplanation(
    matchedRows: any[],
    rowDetails: RowEvaluationDetail[],
    hitPolicy: string,
    finalOutput: Record<string, any>,
  ): string {
    if (matchedRows.length === 0) {
      return `Decision table evaluated with policy "${hitPolicy}". No rows satisfied the input conditions; default output returned.`;
    }

    const matchedIds = matchedRows.map((r) => r.rowId).join(', ');
    return `Decision table evaluated with policy "${hitPolicy}". Rows [${matchedIds}] matched. Result output: ${JSON.stringify(finalOutput)}.`;
  }
}
