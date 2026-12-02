/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Advanced AST Rules & Decision Engine Evaluator
 *
 * Secure tree-walking interpreter.
 * Executes validated ASTs against execution contexts without eval() or Function().
 * Features execution timeouts, safe property resolution, ReDoS protection, and comprehensive built-ins.
 */

import {
  AstExpressionNode,
  ILiteralNode,
  IIdentifierNode,
  IMemberExpressionNode,
  IUnaryExpressionNode,
  IBinaryExpressionNode,
  ILogicalExpressionNode,
  ICallExpressionNode,
  IConditionalExpressionNode,
  IArrayExpressionNode,
} from '@flowreach/shared';

export class ExpressionEvaluationError extends Error {
  constructor(message: string, public readonly node?: AstExpressionNode) {
    super(`[EvaluationError]: ${message}`);
    this.name = 'ExpressionEvaluationError';
  }
}

export interface EvaluatorOptions {
  timeoutMs?: number;
  maxArrayLength?: number;
}

const DEFAULT_TIMEOUT_MS = 150;
const FORBIDDEN_PROPERTIES = new Set(['__proto__', 'prototype', 'constructor']);

export class ExpressionEvaluator {
  private startTime = 0;
  private timeoutMs: number;

  constructor(options?: EvaluatorOptions) {
    this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  public evaluate(ast: AstExpressionNode, context: Record<string, any>): any {
    this.startTime = Date.now();
    return this.evalNode(ast, context);
  }

  private evalNode(node: AstExpressionNode, context: Record<string, any>): any {
    this.checkTimeout();

    switch (node.type) {
      case 'LITERAL':
        return (node as ILiteralNode).value;

      case 'IDENTIFIER':
        return this.evalIdentifier(node as IIdentifierNode, context);

      case 'MEMBER_EXPRESSION':
        return this.evalMemberExpression(node as IMemberExpressionNode, context);

      case 'UNARY_EXPRESSION':
        return this.evalUnaryExpression(node as IUnaryExpressionNode, context);

      case 'BINARY_EXPRESSION':
        return this.evalBinaryExpression(node as IBinaryExpressionNode, context);

      case 'LOGICAL_EXPRESSION':
        return this.evalLogicalExpression(node as ILogicalExpressionNode, context);

      case 'CONDITIONAL_EXPRESSION':
        return this.evalConditionalExpression(node as IConditionalExpressionNode, context);

      case 'ARRAY_EXPRESSION':
        return (node as IArrayExpressionNode).elements.map((el) => this.evalNode(el, context));

      case 'CALL_EXPRESSION':
        return this.evalCallExpression(node as ICallExpressionNode, context);

      default:
        throw new ExpressionEvaluationError(`Unsupported AST node type "${(node as any)?.type}"`, node);
    }
  }

  private evalIdentifier(node: IIdentifierNode, context: Record<string, any>): any {
    if (FORBIDDEN_PROPERTIES.has(node.name)) {
      throw new ExpressionEvaluationError(`Access to restricted property "${node.name}" is denied`, node);
    }

    if (node.name in context) {
      return context[node.name];
    }

    // Support common aliases or missing variables gracefully
    return undefined;
  }

  private evalMemberExpression(node: IMemberExpressionNode, context: Record<string, any>): any {
    const object = this.evalNode(node.object, context);

    if (object === null || object === undefined) {
      return undefined; // Safe optional chaining behavior
    }

    let propertyKey: string;
    if (node.computed) {
      propertyKey = String(this.evalNode(node.property, context));
    } else {
      propertyKey = (node.property as IIdentifierNode).name;
    }

    if (FORBIDDEN_PROPERTIES.has(propertyKey)) {
      throw new ExpressionEvaluationError(`Access to restricted property "${propertyKey}" is denied`, node);
    }

    return object[propertyKey];
  }

  private evalUnaryExpression(node: IUnaryExpressionNode, context: Record<string, any>): any {
    const arg = this.evalNode(node.argument, context);

    switch (node.operator) {
      case '!':
        return !arg;
      case '-':
        return -Number(arg);
      case '+':
        return +Number(arg);
      default:
        throw new ExpressionEvaluationError(`Unknown unary operator "${node.operator}"`, node);
    }
  }

  private evalBinaryExpression(node: IBinaryExpressionNode, context: Record<string, any>): any {
    const left = this.evalNode(node.left, context);
    const right = this.evalNode(node.right, context);

    switch (node.operator) {
      // Equality
      case '===':
        return left === right;
      case '!==':
        return left !== right;
      case '==':
        return left == right;
      case '!=':
        return left != right;

      // Relational
      case '>':
        return this.compareGreater(left, right);
      case '>=':
        return this.compareGreaterOrEqual(left, right);
      case '<':
        return this.compareLess(left, right);
      case '<=':
        return this.compareLessOrEqual(left, right);

      // Arithmetic
      case '+':
        if (typeof left === 'string' || typeof right === 'string') {
          return `${left ?? ''}${right ?? ''}`;
        }
        return Number(left) + Number(right);
      case '-':
        return Number(left) - Number(right);
      case '*':
        return Number(left) * Number(right);
      case '/':
        if (Number(right) === 0) return 0; // Safe div by zero
        return Number(left) / Number(right);
      case '%':
        return Number(left) % Number(right);

      // Collections & Strings
      case 'in':
        return this.evalIn(left, right);
      case 'not in':
        return !this.evalIn(left, right);
      case 'contains':
        return this.evalContains(left, right);
      case 'startsWith':
        return String(left ?? '').startsWith(String(right ?? ''));
      case 'endsWith':
        return String(left ?? '').endsWith(String(right ?? ''));
      case 'matches':
        return this.evalRegexMatches(left, right);

      default:
        throw new ExpressionEvaluationError(`Unknown binary operator "${node.operator}"`, node);
    }
  }

  private evalLogicalExpression(node: ILogicalExpressionNode, context: Record<string, any>): any {
    const left = this.evalNode(node.left, context);

    // Short-circuiting evaluation
    if (node.operator === 'AND' || node.operator === '&&') {
      if (!left) return false;
      return Boolean(this.evalNode(node.right, context));
    }

    if (node.operator === 'OR' || node.operator === '||') {
      if (left) return true;
      return Boolean(this.evalNode(node.right, context));
    }

    throw new ExpressionEvaluationError(`Unknown logical operator "${node.operator}"`, node);
  }

  private evalConditionalExpression(node: IConditionalExpressionNode, context: Record<string, any>): any {
    const test = this.evalNode(node.test, context);
    if (test) {
      return this.evalNode(node.consequent, context);
    }
    return this.evalNode(node.alternate, context);
  }

  private evalCallExpression(node: ICallExpressionNode, context: Record<string, any>): any {
    const args = node.arguments.map((arg) => this.evalNode(arg, context));
    const fnName = node.callee.toLowerCase();

    switch (fnName) {
      // Math
      case 'abs':
        return Math.abs(Number(args[0]));
      case 'round': {
        const decimals = args[1] !== undefined ? Number(args[1]) : 0;
        const factor = Math.pow(10, decimals);
        return Math.round(Number(args[0]) * factor) / factor;
      }
      case 'floor':
        return Math.floor(Number(args[0]));
      case 'ceil':
        return Math.ceil(Number(args[0]));
      case 'min':
        return Math.min(...args.map(Number));
      case 'max':
        return Math.max(...args.map(Number));

      // String
      case 'length':
        if (args[0] === null || args[0] === undefined) return 0;
        return args[0].length || 0;
      case 'tolowercase':
      case 'lower':
        return String(args[0] ?? '').toLowerCase();
      case 'touppercase':
      case 'upper':
        return String(args[0] ?? '').toUpperCase();
      case 'trim':
        return String(args[0] ?? '').trim();
      case 'concat':
        return args.map((a) => String(a ?? '')).join('');
      case 'substring':
        return String(args[0] ?? '').substring(Number(args[1]), args[2] !== undefined ? Number(args[2]) : undefined);
      case 'split':
        return String(args[0] ?? '').split(String(args[1] ?? ''));

      // Collections
      case 'includes':
        if (Array.isArray(args[0])) return args[0].includes(args[1]);
        if (typeof args[0] === 'string') return args[0].includes(String(args[1]));
        return false;
      case 'isempty':
        if (args[0] === null || args[0] === undefined) return true;
        if (Array.isArray(args[0]) || typeof args[0] === 'string') return args[0].length === 0;
        if (typeof args[0] === 'object') return Object.keys(args[0]).length === 0;
        return false;
      case 'isnotempty':
        return !this.evalCallExpression({ ...node, callee: 'isempty' }, context);
      case 'first':
        return Array.isArray(args[0]) ? args[0][0] : undefined;
      case 'last':
        return Array.isArray(args[0]) ? args[0][args[0].length - 1] : undefined;

      // Date comparisons
      case 'now':
        return new Date().toISOString();
      case 'isbefore':
        return new Date(args[0]).getTime() < new Date(args[1]).getTime();
      case 'isafter':
        return new Date(args[0]).getTime() > new Date(args[1]).getTime();
      case 'daysbetween': {
        const d1 = new Date(args[0]).getTime();
        const d2 = new Date(args[1]).getTime();
        return Math.abs(Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
      }
      case 'hoursbetween': {
        const d1 = new Date(args[0]).getTime();
        const d2 = new Date(args[1]).getTime();
        return Math.abs(Math.round((d2 - d1) / (1000 * 60 * 60)));
      }

      // Utility
      case 'isnull':
        return args[0] === null || args[0] === undefined;
      case 'isnotnull':
        return args[0] !== null && args[0] !== undefined;
      case 'coalesce':
        for (const arg of args) {
          if (arg !== null && arg !== undefined) return arg;
        }
        return null;
      case 'if':
        return args[0] ? args[1] : args[2];

      default:
        throw new ExpressionEvaluationError(`Unknown built-in function "${node.callee}"`, node);
    }
  }

  // --- Comparison Helpers ---

  private isDateString(val: any): boolean {
    if (typeof val !== 'string') return false;
    // ISO 8601 or YYYY-MM-DD pattern
    return /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?/.test(val) && !isNaN(Date.parse(val));
  }

  private compareGreater(left: any, right: any): boolean {
    if (this.isDateString(left) && this.isDateString(right)) {
      return new Date(left).getTime() > new Date(right).getTime();
    }
    return Number(left) > Number(right);
  }

  private compareGreaterOrEqual(left: any, right: any): boolean {
    if (this.isDateString(left) && this.isDateString(right)) {
      return new Date(left).getTime() >= new Date(right).getTime();
    }
    return Number(left) >= Number(right);
  }

  private compareLess(left: any, right: any): boolean {
    if (this.isDateString(left) && this.isDateString(right)) {
      return new Date(left).getTime() < new Date(right).getTime();
    }
    return Number(left) < Number(right);
  }

  private compareLessOrEqual(left: any, right: any): boolean {
    if (this.isDateString(left) && this.isDateString(right)) {
      return new Date(left).getTime() <= new Date(right).getTime();
    }
    return Number(left) <= Number(right);
  }

  private evalIn(item: any, collection: any): boolean {
    if (collection === null || collection === undefined) return false;
    if (Array.isArray(collection)) {
      return collection.includes(item);
    }
    if (typeof collection === 'object') {
      return item in collection;
    }
    if (typeof collection === 'string') {
      return collection.includes(String(item));
    }
    return false;
  }

  private evalContains(haystack: any, needle: any): boolean {
    if (haystack === null || haystack === undefined) return false;
    if (Array.isArray(haystack)) {
      return haystack.includes(needle);
    }
    if (typeof haystack === 'string') {
      return haystack.includes(String(needle));
    }
    return false;
  }

  private evalRegexMatches(text: any, pattern: any): boolean {
    if (text === null || text === undefined || pattern === null || pattern === undefined) {
      return false;
    }
    try {
      const pStr = String(pattern);
      // ReDoS prevention: limit regex length to 100 chars
      if (pStr.length > 100) return false;
      const regex = new RegExp(pStr);
      return regex.test(String(text));
    } catch {
      return false;
    }
  }

  private checkTimeout() {
    if (Date.now() - this.startTime > this.timeoutMs) {
      throw new ExpressionEvaluationError(
        `Expression evaluation timeout exceeded (${this.timeoutMs}ms limit)`,
      );
    }
  }
}
