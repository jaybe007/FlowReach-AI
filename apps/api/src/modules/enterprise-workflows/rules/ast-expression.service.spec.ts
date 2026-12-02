/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Unit Test Suite: AST Expression Service, Lexer, Parser & Evaluator
 */

import { EnterpriseWorkflowAstExpressionService } from './ast-expression.service';
import { ExpressionParserError } from './ast-expression.parser';
import { ExpressionEvaluationError } from './ast-expression.evaluator';

describe('EnterpriseWorkflowAstExpressionService', () => {
  let service: EnterpriseWorkflowAstExpressionService;

  beforeEach(() => {
    service = new EnterpriseWorkflowAstExpressionService();
  });

  describe('Basic Expressions & Literals', () => {
    it('should evaluate numeric literals and arithmetic', () => {
      expect(service.evaluate('10 + 20').result).toBe(30);
      expect(service.evaluate('100 - 25').result).toBe(75);
      expect(service.evaluate('6 * 7').result).toBe(42);
      expect(service.evaluate('100 / 4').result).toBe(25);
      expect(service.evaluate('17 % 5').result).toBe(2);
      expect(service.evaluate('2 + 3 * 4').result).toBe(14); // operator precedence
      expect(service.evaluate('(2 + 3) * 4').result).toBe(20); // parentheses
    });

    it('should evaluate string operations', () => {
      expect(service.evaluate('"hello" + " " + "world"').result).toBe('hello world');
      expect(service.evaluate("'test' === 'test'").result).toBe(true);
      expect(service.evaluate("'apple' !== 'banana'").result).toBe(true);
      expect(service.evaluate('"flowreach" contains "reach"').result).toBe(true);
      expect(service.evaluate('"workflow" startsWith "work"').result).toBe(true);
      expect(service.evaluate('"workflow" endsWith "flow"').result).toBe(true);
    });

    it('should evaluate boolean and null literals', () => {
      expect(service.evaluate('true').result).toBe(true);
      expect(service.evaluate('false').result).toBe(false);
      expect(service.evaluate('null').result).toBe(null);
      expect(service.evaluate('!true').result).toBe(false);
      expect(service.evaluate('!false').result).toBe(true);
      expect(service.evaluate('NOT true').result).toBe(false);
    });
  });

  describe('Context Resolution & Comparisons', () => {
    const context = {
      customer: {
        tier: 'enterprise',
        priority: true,
        score: 85,
        tags: ['vip', 'saas', 'eu'],
      },
      order: {
        amount: 65000,
        currency: 'EUR',
        items: [
          { sku: 'PRO-1', price: 50000, qty: 1 },
          { sku: 'ADD-2', price: 15000, qty: 1 },
        ],
      },
      status: 'PENDING',
      discountCode: null,
    };

    it('should resolve nested object properties', () => {
      expect(service.evaluate('customer.tier', context).result).toBe('enterprise');
      expect(service.evaluate('order.amount', context).result).toBe(65000);
      expect(service.evaluate('order.items[0].sku', context).result).toBe('PRO-1');
      expect(service.evaluate('order.items[1].price', context).result).toBe(15000);
    });

    it('should evaluate complex user prompt business expression', () => {
      // (customer.tier === "enterprise" AND order.amount >= 50000) OR (customer.priority === true AND order.amount >= 20000)
      const expr =
        '(customer.tier === "enterprise" AND order.amount >= 50000) OR (customer.priority === true AND order.amount >= 20000)';
      const outcome = service.evaluate(expr, context);
      expect(outcome.result).toBe(true);
    });

    it('should short-circuit logical operators correctly', () => {
      // false AND anything -> false
      expect(service.evaluate('false AND customer.nonExistent.field === "x"', context).result).toBe(false);
      // true OR anything -> true
      expect(service.evaluate('true OR customer.nonExistent.field === "x"', context).result).toBe(true);
    });

    it('should handle collection membership "in" and "not in"', () => {
      expect(service.evaluate('"vip" in customer.tags', context).result).toBe(true);
      expect(service.evaluate('"banned" not in customer.tags', context).result).toBe(true);
      expect(service.evaluate('"banned" in customer.tags', context).result).toBe(false);
    });

    it('should handle ternary conditional expressions', () => {
      expect(service.evaluate('order.amount >= 50000 ? "HIGH_VALUE" : "STANDARD"', context).result).toBe('HIGH_VALUE');
      expect(service.evaluate('order.amount < 10000 ? "LOW" : "HIGH"', context).result).toBe('HIGH');
    });

    it('should handle null/undefined checks', () => {
      expect(service.evaluate('discountCode === null', context).result).toBe(true);
      expect(service.evaluate('isNull(discountCode)', context).result).toBe(true);
      expect(service.evaluate('isNotNull(order.amount)', context).result).toBe(true);
      expect(service.evaluate('nonExistentField === undefined', context).result).toBe(true);
    });
  });

  describe('Built-in Functions', () => {
    it('should execute string functions', () => {
      expect(service.evaluate('toLowerCase("HELLO")').result).toBe('hello');
      expect(service.evaluate('toUpperCase("world")').result).toBe('WORLD');
      expect(service.evaluate('trim("  spaced  ")').result).toBe('spaced');
      expect(service.evaluate('length("abcdef")').result).toBe(6);
      expect(service.evaluate('concat("a", "b", "c")').result).toBe('abc');
      expect(service.evaluate('substring("flowreach", 0, 4)').result).toBe('flow');
    });

    it('should execute math functions', () => {
      expect(service.evaluate('abs(-42)').result).toBe(42);
      expect(service.evaluate('round(3.14159, 2)').result).toBe(3.14);
      expect(service.evaluate('floor(7.9)').result).toBe(7);
      expect(service.evaluate('ceil(7.1)').result).toBe(8);
      expect(service.evaluate('min(10, 5, 20)').result).toBe(5);
      expect(service.evaluate('max(10, 5, 20)').result).toBe(20);
    });

    it('should execute date functions and comparisons', () => {
      expect(service.evaluate('isBefore("2026-01-01", "2026-12-31")').result).toBe(true);
      expect(service.evaluate('isAfter("2026-12-31", "2026-01-01")').result).toBe(true);
      expect(service.evaluate('daysBetween("2026-01-01", "2026-01-11")').result).toBe(10);
      expect(service.evaluate('"2026-05-01" > "2026-04-01"').result).toBe(true);
    });

    it('should execute collection functions', () => {
      expect(service.evaluate('isEmpty([])').result).toBe(true);
      expect(service.evaluate('isNotEmpty([1, 2, 3])').result).toBe(true);
      expect(service.evaluate('first(["a", "b", "c"])').result).toBe('a');
      expect(service.evaluate('last(["a", "b", "c"])').result).toBe('c');
      expect(service.evaluate('includes(["x", "y"], "x")').result).toBe(true);
    });

    it('should execute utility if() and coalesce()', () => {
      expect(service.evaluate('if(true, "YES", "NO")').result).toBe('YES');
      expect(service.evaluate('if(false, "YES", "NO")').result).toBe('NO');
      expect(service.evaluate('coalesce(null, undefined, "fallback")').result).toBe('fallback');
    });
  });

  describe('Security & Sandboxing Protection', () => {
    it('should block access to forbidden prototype identifiers', () => {
      expect(() => service.evaluate('__proto__')).toThrow(ExpressionParserError);
      expect(() => service.evaluate('constructor')).toThrow(ExpressionParserError);
      expect(() => service.evaluate('prototype')).toThrow(ExpressionParserError);
      expect(() => service.evaluate('eval("1+1")')).toThrow(ExpressionParserError);
      expect(() => service.evaluate('Function("return 1")()')).toThrow(ExpressionParserError);
      expect(() => service.evaluate('process.env')).toThrow(ExpressionParserError);
      expect(() => service.evaluate('require("fs")')).toThrow(ExpressionParserError);
    });

    it('should block computed access to forbidden prototype properties', () => {
      const evilContext = { safeObj: {} };
      expect(() => service.evaluate('safeObj["__proto__"]', evilContext)).toThrow(ExpressionEvaluationError);
      expect(() => service.evaluate('safeObj["constructor"]', evilContext)).toThrow(ExpressionEvaluationError);
    });

    it('should enforce expression depth limits', () => {
      // Generate excessively deep expression: (((...)))
      let deep = '1';
      for (let i = 0; i < 30; i++) {
        deep = `(${deep} + 1)`;
      }
      expect(() => service.evaluate(deep)).toThrow(/depth limit exceeded/i);
    });

    it('should enforce node complexity limits', () => {
      // Generate a wide expression with 250+ tokens
      const wide = Array(220).fill('1').join(' + ');
      expect(() => service.evaluate(wide)).toThrow(/complexity limit exceeded/i);
    });
  });

  describe('AST Caching & Profiling', () => {
    it('should cache compiled ASTs across evaluations', () => {
      const expr = 'order.amount * 1.2 > 1000';
      const ctx = { order: { amount: 1000 } };

      const run1 = service.evaluate(expr, ctx, 'test_rule_1_v1');
      expect(run1.cacheHit).toBe(false);

      const run2 = service.evaluate(expr, ctx, 'test_rule_1_v1');
      expect(run2.cacheHit).toBe(true);
      expect(run2.result).toBe(true);

      // Invalidate cache
      const deleted = service.invalidateCache('test_rule_1_v1');
      expect(deleted).toBe(1);

      const run3 = service.evaluate(expr, ctx, 'test_rule_1_v1');
      expect(run3.cacheHit).toBe(false);
    });

    it('should profile AST depth and node count', () => {
      const { profiling } = service.compile('(a + b) * c >= 100');
      expect(profiling.depth).toBeGreaterThan(1);
      expect(profiling.nodeCount).toBeGreaterThan(5);
      expect(profiling.isDeterministic).toBe(true);
    });
  });
});
