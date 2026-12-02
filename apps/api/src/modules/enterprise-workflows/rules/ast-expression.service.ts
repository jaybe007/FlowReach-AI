/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Enterprise Workflow AST Expression Service
 *
 * High-performance, sandboxed expression compilation, AST caching,
 * evaluation runtime, and complexity profiling.
 */

import { Injectable, Logger } from '@nestjs/common';
import { ExpressionParser } from './ast-expression.parser';
import { ExpressionEvaluator } from './ast-expression.evaluator';
import { AstExpressionNode } from '@flowreach/shared';

export interface EvaluationOutcome {
  result: any;
  durationMs: number;
  ast: AstExpressionNode;
  cacheHit: boolean;
}

export interface AstProfilingSummary {
  depth: number;
  nodeCount: number;
  isDeterministic: boolean;
}

@Injectable()
export class EnterpriseWorkflowAstExpressionService {
  private readonly logger = new Logger(EnterpriseWorkflowAstExpressionService.name);
  private readonly parser = new ExpressionParser({ maxDepth: 25, maxNodes: 200 });
  private readonly evaluator = new ExpressionEvaluator({ timeoutMs: 250 });

  // In-memory compiled expression cache: cacheKey -> AstExpressionNode
  private readonly compiledAstCache = new Map<string, AstExpressionNode>();
  private readonly maxCacheEntries = 5000;

  /**
   * Compiles and validates an expression string into an AST without evaluating it.
   */
  public compile(expression: string): { ast: AstExpressionNode; profiling: AstProfilingSummary } {
    const trimmed = expression ? expression.trim() : '';
    if (!trimmed) {
      const emptyAst: AstExpressionNode = { type: 'LITERAL', value: null };
      return { ast: emptyAst, profiling: { depth: 1, nodeCount: 1, isDeterministic: true } };
    }

    const ast = this.parser.parse(trimmed);
    const profiling = this.profileAst(ast);
    return { ast, profiling };
  }

  /**
   * Safely evaluates an expression string or pre-compiled AST against an input context.
   */
  public evaluate(
    expressionOrAst: string | AstExpressionNode,
    context: Record<string, any> = {},
    cacheKey?: string,
  ): EvaluationOutcome {
    const startTime = Date.now();
    let ast: AstExpressionNode;
    let cacheHit = false;

    if (typeof expressionOrAst === 'string') {
      const key = cacheKey || `expr_${this.hashString(expressionOrAst)}`;
      if (this.compiledAstCache.has(key)) {
        ast = this.compiledAstCache.get(key)!;
        cacheHit = true;
      } else {
        ast = this.parser.parse(expressionOrAst);
        this.setCache(key, ast);
      }
    } else {
      ast = expressionOrAst;
    }

    const result = this.evaluator.evaluate(ast, context);
    const durationMs = Date.now() - startTime;

    return {
      result,
      durationMs,
      ast,
      cacheHit,
    };
  }

  /**
   * Evaluates a boolean condition expression. Returns true/false deterministically.
   */
  public evaluateBooleanCondition(
    expression: string | AstExpressionNode | null | undefined,
    context: Record<string, any>,
  ): boolean {
    if (!expression) return true;
    try {
      const outcome = this.evaluate(expression, context);
      return Boolean(outcome.result);
    } catch (err: any) {
      this.logger.warn(`Condition evaluation encountered an error: ${err.message}`);
      return false;
    }
  }

  /**
   * Invalidate specific cache keys or all entries matching a prefix (e.g. org/rule).
   */
  public invalidateCache(prefixOrKey?: string): number {
    if (!prefixOrKey) {
      const count = this.compiledAstCache.size;
      this.compiledAstCache.clear();
      return count;
    }

    let deleted = 0;
    for (const key of this.compiledAstCache.keys()) {
      if (key.startsWith(prefixOrKey) || key === prefixOrKey) {
        this.compiledAstCache.delete(key);
        deleted++;
      }
    }
    return deleted;
  }

  public getCacheSize(): number {
    return this.compiledAstCache.size;
  }

  private setCache(key: string, ast: AstExpressionNode) {
    if (this.compiledAstCache.size >= this.maxCacheEntries) {
      // LRU eviction of oldest inserted entry
      const firstKey = this.compiledAstCache.keys().next().value;
      if (firstKey) this.compiledAstCache.delete(firstKey);
    }
    this.compiledAstCache.set(key, ast);
  }

  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(36);
  }

  private profileAst(ast: AstExpressionNode): AstProfilingSummary {
    let depth = 0;
    let nodeCount = 0;
    let isDeterministic = true;

    const traverse = (node: AstExpressionNode, currentDepth: number) => {
      if (!node) return;
      nodeCount++;
      depth = Math.max(depth, currentDepth);

      if (node.type === 'CALL_EXPRESSION' && (node as any).callee === 'now') {
        isDeterministic = false;
      }

      switch (node.type) {
        case 'MEMBER_EXPRESSION':
          traverse((node as any).object, currentDepth + 1);
          traverse((node as any).property, currentDepth + 1);
          break;
        case 'UNARY_EXPRESSION':
          traverse((node as any).argument, currentDepth + 1);
          break;
        case 'BINARY_EXPRESSION':
        case 'LOGICAL_EXPRESSION':
          traverse((node as any).left, currentDepth + 1);
          traverse((node as any).right, currentDepth + 1);
          break;
        case 'CONDITIONAL_EXPRESSION':
          traverse((node as any).test, currentDepth + 1);
          traverse((node as any).consequent, currentDepth + 1);
          traverse((node as any).alternate, currentDepth + 1);
          break;
        case 'ARRAY_EXPRESSION':
          (node as any).elements.forEach((el: any) => traverse(el, currentDepth + 1));
          break;
        case 'CALL_EXPRESSION':
          (node as any).arguments.forEach((arg: any) => traverse(arg, currentDepth + 1));
          break;
      }
    };

    traverse(ast, 1);
    return { depth, nodeCount, isDeterministic };
  }
}
