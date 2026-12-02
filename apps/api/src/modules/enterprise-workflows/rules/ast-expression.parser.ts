/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Advanced AST Rules & Decision Engine Parser
 *
 * Recursive descent AST parser with operator precedence climbing,
 * strict AST validation, depth enforcement, complexity limits, and security sanitization.
 */

import { Token, TokenType, ExpressionLexer } from './ast-expression.lexer';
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

export class ExpressionParserError extends Error {
  constructor(
    message: string,
    public readonly line: number,
    public readonly column: number,
  ) {
    super(`[ParserError line ${line}, col ${column}]: ${message}`);
    this.name = 'ExpressionParserError';
  }
}

export interface ParserOptions {
  maxDepth?: number;
  maxNodes?: number;
}

const DEFAULT_MAX_DEPTH = 25;
const DEFAULT_MAX_NODES = 150;

const FORBIDDEN_IDENTIFIERS = new Set([
  '__proto__',
  'prototype',
  'constructor',
  'eval',
  'Function',
  'process',
  'global',
  'window',
  'require',
  'module',
  'exports',
  'setTimeout',
  'setInterval',
  'setImmediate',
]);

export class ExpressionParser {
  private tokens: Token[] = [];
  private current = 0;
  private depth = 0;
  private nodeCount = 0;
  private maxDepth: number;
  private maxNodes: number;

  constructor(options?: ParserOptions) {
    this.maxDepth = options?.maxDepth ?? DEFAULT_MAX_DEPTH;
    this.maxNodes = options?.maxNodes ?? DEFAULT_MAX_NODES;
  }

  public parse(input: string): AstExpressionNode {
    const lexer = new ExpressionLexer(input);
    this.tokens = lexer.tokenize();
    this.current = 0;
    this.depth = 0;
    this.nodeCount = 0;

    if (this.isAtEnd()) {
      return this.trackNode({
        type: 'LITERAL',
        value: null,
      });
    }

    const ast = this.parseExpression();

    if (!this.isAtEnd()) {
      const token = this.peek();
      throw new ExpressionParserError(
        `Unexpected token "${token.raw}" following valid expression`,
        token.line,
        token.column,
      );
    }

    return ast;
  }

  private parseExpression(): AstExpressionNode {
    this.enterRecursion();
    try {
      return this.parseConditional();
    } finally {
      this.exitRecursion();
    }
  }

  // Ternary: test ? consequent : alternate
  private parseConditional(): AstExpressionNode {
    let expr = this.parseLogicalOr();

    if (this.matchOperator('?')) {
      const consequent = this.parseExpression();
      if (!this.matchOperator(':')) {
        const token = this.peek();
        throw new ExpressionParserError(
          `Expected ":" in conditional expression, found "${token.raw}"`,
          token.line,
          token.column,
        );
      }
      const alternate = this.parseExpression();

      expr = this.trackNode<IConditionalExpressionNode>({
        type: 'CONDITIONAL_EXPRESSION',
        test: expr,
        consequent,
        alternate,
      });
    }

    return expr;
  }

  // Logical OR: expr (OR | ||) expr
  private parseLogicalOr(): AstExpressionNode {
    let left = this.parseLogicalAnd();

    while (this.matchLogical('OR') || this.matchLogical('||')) {
      const operator = 'OR';
      const right = this.parseLogicalAnd();
      left = this.trackNode<ILogicalExpressionNode>({
        type: 'LOGICAL_EXPRESSION',
        operator,
        left,
        right,
      });
    }

    return left;
  }

  // Logical AND: expr (AND | &&) expr
  private parseLogicalAnd(): AstExpressionNode {
    let left = this.parseEquality();

    while (this.matchLogical('AND') || this.matchLogical('&&')) {
      const operator = 'AND';
      const right = this.parseEquality();
      left = this.trackNode<ILogicalExpressionNode>({
        type: 'LOGICAL_EXPRESSION',
        operator,
        left,
        right,
      });
    }

    return left;
  }

  // Equality: ===, !==, ==, !=
  private parseEquality(): AstExpressionNode {
    let left = this.parseRelational();

    while (
      this.matchOperator('===') ||
      this.matchOperator('!==') ||
      this.matchOperator('==') ||
      this.matchOperator('!=')
    ) {
      const operator = this.previous().value as any;
      const right = this.parseRelational();
      left = this.trackNode<IBinaryExpressionNode>({
        type: 'BINARY_EXPRESSION',
        operator,
        left,
        right,
      });
    }

    return left;
  }

  // Relational: >, >=, <, <=, in, not in, contains, startsWith, endsWith, matches
  private parseRelational(): AstExpressionNode {
    let left = this.parseAdditive();

    // Check for "not in"
    if (this.checkIdentifier('not') || this.checkOperator('NOT')) {
      const saved = this.current;
      this.advance();
      if (this.checkIdentifier('in') || this.checkOperator('in')) {
        this.advance();
        const right = this.parseAdditive();
        return this.trackNode<IBinaryExpressionNode>({
          type: 'BINARY_EXPRESSION',
          operator: 'not in',
          left,
          right,
        });
      }
      this.current = saved; // rollback if not "not in"
    }

    while (
      this.matchOperator('>') ||
      this.matchOperator('>=') ||
      this.matchOperator('<') ||
      this.matchOperator('<=') ||
      this.matchOperator('in') ||
      this.matchOperator('contains') ||
      this.matchOperator('startsWith') ||
      this.matchOperator('endsWith') ||
      this.matchOperator('matches')
    ) {
      const operator = this.previous().value as any;
      const right = this.parseAdditive();
      left = this.trackNode<IBinaryExpressionNode>({
        type: 'BINARY_EXPRESSION',
        operator,
        left,
        right,
      });
    }

    return left;
  }

  // Additive: +, -
  private parseAdditive(): AstExpressionNode {
    let left = this.parseMultiplicative();

    while (this.matchOperator('+') || this.matchOperator('-')) {
      const operator = this.previous().value as any;
      const right = this.parseMultiplicative();
      left = this.trackNode<IBinaryExpressionNode>({
        type: 'BINARY_EXPRESSION',
        operator,
        left,
        right,
      });
    }

    return left;
  }

  // Multiplicative: *, /, %
  private parseMultiplicative(): AstExpressionNode {
    let left = this.parseUnary();

    while (this.matchOperator('*') || this.matchOperator('/') || this.matchOperator('%')) {
      const operator = this.previous().value as any;
      const right = this.parseUnary();
      left = this.trackNode<IBinaryExpressionNode>({
        type: 'BINARY_EXPRESSION',
        operator,
        left,
        right,
      });
    }

    return left;
  }

  // Unary: !, NOT, -, +
  private parseUnary(): AstExpressionNode {
    if (
      this.matchOperator('!') ||
      this.matchOperator('NOT') ||
      this.matchOperator('-') ||
      this.matchOperator('+')
    ) {
      const rawOp = this.previous().value;
      const operator = rawOp === 'NOT' ? '!' : (rawOp as any);
      const argument = this.parseUnary();
      return this.trackNode<IUnaryExpressionNode>({
        type: 'UNARY_EXPRESSION',
        operator,
        argument,
      });
    }

    return this.parseMemberOrCall();
  }

  // Member access (foo.bar, foo[bar]) and function calls (func(a, b))
  private parseMemberOrCall(): AstExpressionNode {
    let expr = this.parsePrimary();

    while (true) {
      if (this.matchPunctuation('.')) {
        // Dot access
        if (this.check(TokenType.IDENTIFIER) || this.check(TokenType.OPERATOR)) {
          const propToken = this.advance();
          this.assertSafeIdentifier(propToken.raw);
          const property = this.trackNode<IIdentifierNode>({
            type: 'IDENTIFIER',
            name: propToken.raw,
          });
          expr = this.trackNode<IMemberExpressionNode>({
            type: 'MEMBER_EXPRESSION',
            object: expr,
            property,
            computed: false,
          });
        } else {
          const token = this.peek();
          throw new ExpressionParserError(`Expected property name after ".", found "${token.raw}"`, token.line, token.column);
        }
      } else if (this.matchPunctuation('[')) {
        // Computed bracket access: foo[bar]
        const property = this.parseExpression();
        if (!this.matchPunctuation(']')) {
          const token = this.peek();
          throw new ExpressionParserError(`Expected "]" after computed property, found "${token.raw}"`, token.line, token.column);
        }
        expr = this.trackNode<IMemberExpressionNode>({
          type: 'MEMBER_EXPRESSION',
          object: expr,
          property,
          computed: true,
        });
      } else if (this.matchPunctuation('(')) {
        // Function call: func(a, b)
        if (expr.type !== 'IDENTIFIER') {
          throw new ExpressionParserError(
            `Only named identifiers can be invoked as functions`,
            this.previous().line,
            this.previous().column,
          );
        }
        const callee = (expr as IIdentifierNode).name;
        this.assertSafeIdentifier(callee);

        const args: AstExpressionNode[] = [];
        if (!this.checkPunctuation(')')) {
          do {
            args.push(this.parseExpression());
          } while (this.matchPunctuation(','));
        }

        if (!this.matchPunctuation(')')) {
          const token = this.peek();
          throw new ExpressionParserError(`Expected ")" after function arguments, found "${token.raw}"`, token.line, token.column);
        }

        expr = this.trackNode<ICallExpressionNode>({
          type: 'CALL_EXPRESSION',
          callee,
          arguments: args,
        });
      } else {
        break;
      }
    }

    return expr;
  }

  // Primary literals, identifiers, arrays and grouped expressions
  private parsePrimary(): AstExpressionNode {
    const token = this.peek();

    // 1. Literal: Number
    if (this.match(TokenType.NUMBER)) {
      return this.trackNode<ILiteralNode>({
        type: 'LITERAL',
        value: this.previous().value,
        raw: this.previous().raw,
      });
    }

    // 2. Literal: String
    if (this.match(TokenType.STRING)) {
      return this.trackNode<ILiteralNode>({
        type: 'LITERAL',
        value: this.previous().value,
        raw: this.previous().raw,
      });
    }

    // 3. Literal: Boolean
    if (this.match(TokenType.BOOLEAN)) {
      return this.trackNode<ILiteralNode>({
        type: 'LITERAL',
        value: this.previous().value,
        raw: this.previous().raw,
      });
    }

    // 4. Literal: Null / Undefined
    if (this.match(TokenType.NULL)) {
      return this.trackNode<ILiteralNode>({
        type: 'LITERAL',
        value: this.previous().value,
        raw: this.previous().raw,
      });
    }

    // 5. Identifier
    if (this.match(TokenType.IDENTIFIER)) {
      const name = this.previous().value;
      this.assertSafeIdentifier(name);
      return this.trackNode<IIdentifierNode>({
        type: 'IDENTIFIER',
        name,
      });
    }

    // 6. Grouped Expression: ( expr )
    if (this.matchPunctuation('(')) {
      const expr = this.parseExpression();
      if (!this.matchPunctuation(')')) {
        const t = this.peek();
        throw new ExpressionParserError(`Expected ")" after grouped expression, found "${t.raw}"`, t.line, t.column);
      }
      return expr;
    }

    // 7. Array Literal: [ a, b, c ]
    if (this.matchPunctuation('[')) {
      const elements: AstExpressionNode[] = [];
      if (!this.checkPunctuation(']')) {
        do {
          elements.push(this.parseExpression());
        } while (this.matchPunctuation(','));
      }
      if (!this.matchPunctuation(']')) {
        const t = this.peek();
        throw new ExpressionParserError(`Expected "]" after array elements, found "${t.raw}"`, t.line, t.column);
      }
      return this.trackNode<IArrayExpressionNode>({
        type: 'ARRAY_EXPRESSION',
        elements,
      });
    }

    throw new ExpressionParserError(
      `Unexpected token "${token.raw}" while parsing primary expression`,
      token.line,
      token.column,
    );
  }

  // --- Helpers ---

  private enterRecursion() {
    this.depth++;
    if (this.depth > this.maxDepth) {
      throw new ExpressionParserError(
        `Expression depth limit exceeded (maximum allowed depth is ${this.maxDepth})`,
        this.peek().line,
        this.peek().column,
      );
    }
  }

  private exitRecursion() {
    this.depth--;
  }

  private trackNode<T extends AstExpressionNode>(node: T): T {
    this.nodeCount++;
    if (this.nodeCount > this.maxNodes) {
      throw new ExpressionParserError(
        `Expression complexity limit exceeded (maximum allowed nodes is ${this.maxNodes})`,
        this.peek().line,
        this.peek().column,
      );
    }
    return node;
  }

  private assertSafeIdentifier(name: string) {
    if (FORBIDDEN_IDENTIFIERS.has(name)) {
      throw new ExpressionParserError(
        `Security restriction: Access to forbidden property or identifier "${name}" is blocked`,
        this.peek().line,
        this.peek().column,
      );
    }
  }

  private match(...types: TokenType[]): boolean {
    for (const type of types) {
      if (this.check(type)) {
        this.advance();
        return true;
      }
    }
    return false;
  }

  private matchOperator(val: string): boolean {
    if (this.check(TokenType.OPERATOR) && this.peek().value === val) {
      this.advance();
      return true;
    }
    return false;
  }

  private matchLogical(val: string): boolean {
    if (this.check(TokenType.LOGICAL) && this.peek().value.toUpperCase() === val.toUpperCase()) {
      this.advance();
      return true;
    }
    return false;
  }

  private matchPunctuation(val: string): boolean {
    if (this.check(TokenType.PUNCTUATION) && this.peek().value === val) {
      this.advance();
      return true;
    }
    return false;
  }

  private check(type: TokenType): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === type;
  }

  private checkOperator(val: string): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === TokenType.OPERATOR && this.peek().value === val;
  }

  private checkIdentifier(val: string): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === TokenType.IDENTIFIER && this.peek().value === val;
  }

  private checkPunctuation(val: string): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === TokenType.PUNCTUATION && this.peek().value === val;
  }

  private advance(): Token {
    if (!this.isAtEnd()) this.current++;
    return this.previous();
  }

  private isAtEnd(): boolean {
    return this.peek().type === TokenType.EOF;
  }

  private peek(): Token {
    return this.tokens[this.current] || { type: TokenType.EOF, value: null, raw: '', line: 1, column: 1 };
  }

  private previous(): Token {
    return this.tokens[this.current - 1];
  }
}
