/**
 * FLOWREACH AI — PHASE 21, STAGE 7
 * Advanced AST Rules & Decision Engine Lexer
 *
 * Strict, high-performance, deterministic tokenizer for the FlowReach expression language.
 * Never executes eval() or arbitrary code.
 */

export enum TokenType {
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  BOOLEAN = 'BOOLEAN',
  NULL = 'NULL',
  IDENTIFIER = 'IDENTIFIER',
  OPERATOR = 'OPERATOR',
  LOGICAL = 'LOGICAL',
  PUNCTUATION = 'PUNCTUATION',
  EOF = 'EOF',
}

export interface Token {
  type: TokenType;
  value: any;
  raw: string;
  line: number;
  column: number;
}

export class ExpressionLexerError extends Error {
  constructor(
    message: string,
    public readonly line: number,
    public readonly column: number,
  ) {
    super(`[LexerError line ${line}, col ${column}]: ${message}`);
    this.name = 'ExpressionLexerError';
  }
}

export class ExpressionLexer {
  private pos = 0;
  private line = 1;
  private col = 1;

  constructor(private readonly input: string) {}

  public tokenize(): Token[] {
    const tokens: Token[] = [];

    while (this.pos < this.input.length) {
      const char = this.input[this.pos];

      // 1. Whitespace handling
      if (char === ' ' || char === '\t' || char === '\r') {
        this.advance();
        continue;
      }
      if (char === '\n') {
        this.line++;
        this.col = 1;
        this.pos++;
        continue;
      }

      // 2. Numbers (integer or floating point)
      if (this.isDigit(char)) {
        tokens.push(this.readNumber());
        continue;
      }

      // 3. String literals (single or double quote)
      if (char === '"' || char === "'") {
        tokens.push(this.readString(char));
        continue;
      }

      // 4. Multi-character operators
      const twoChars = this.input.slice(this.pos, this.pos + 2);
      const threeChars = this.input.slice(this.pos, this.pos + 3);

      if (threeChars === '===' || threeChars === '!==') {
        tokens.push(this.createToken(TokenType.OPERATOR, threeChars, 3));
        continue;
      }

      if (
        twoChars === '==' ||
        twoChars === '!=' ||
        twoChars === '>=' ||
        twoChars === '<=' ||
        twoChars === '&&' ||
        twoChars === '||'
      ) {
        const type = twoChars === '&&' || twoChars === '||' ? TokenType.LOGICAL : TokenType.OPERATOR;
        tokens.push(this.createToken(type, twoChars, 2));
        continue;
      }

      // 5. Single-character operators and punctuation
      if ('+-*/%><!?:'.includes(char)) {
        tokens.push(this.createToken(TokenType.OPERATOR, char, 1));
        continue;
      }

      if ('()[].;,'.includes(char)) {
        tokens.push(this.createToken(TokenType.PUNCTUATION, char, 1));
        continue;
      }

      // 6. Identifiers, keywords and booleans
      if (this.isIdentifierStart(char)) {
        tokens.push(this.readIdentifier());
        continue;
      }

      throw new ExpressionLexerError(`Unexpected character "${char}"`, this.line, this.col);
    }

    tokens.push({
      type: TokenType.EOF,
      value: null,
      raw: '',
      line: this.line,
      column: this.col,
    });

    return tokens;
  }

  private advance(): string {
    const char = this.input[this.pos];
    this.pos++;
    this.col++;
    return char;
  }

  private peek(): string {
    return this.pos < this.input.length ? this.input[this.pos] : '';
  }

  private isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
  }

  private isIdentifierStart(char: string): boolean {
    return (
      (char >= 'a' && char <= 'z') ||
      (char >= 'A' && char <= 'Z') ||
      char === '_' ||
      char === '$'
    );
  }

  private isIdentifierPart(char: string): boolean {
    return this.isIdentifierStart(char) || this.isDigit(char);
  }

  private readNumber(): Token {
    const startCol = this.col;
    let numStr = '';

    while (this.pos < this.input.length && (this.isDigit(this.peek()) || this.peek() === '.')) {
      if (this.peek() === '.' && numStr.includes('.')) {
        // Stop if a second dot is encountered (e.g. range operator 10..50)
        break;
      }
      numStr += this.advance();
    }

    const value = numStr.includes('.') ? parseFloat(numStr) : parseInt(numStr, 10);
    return {
      type: TokenType.NUMBER,
      value,
      raw: numStr,
      line: this.line,
      column: startCol,
    };
  }

  private readString(quote: string): Token {
    const startCol = this.col;
    this.advance(); // consume opening quote
    let str = '';

    while (this.pos < this.input.length) {
      const char = this.peek();
      if (char === '\\') {
        this.advance(); // consume escape backslash
        const escaped = this.advance();
        if (escaped === 'n') str += '\n';
        else if (escaped === 't') str += '\t';
        else if (escaped === 'r') str += '\r';
        else if (escaped === '"') str += '"';
        else if (escaped === "'") str += "'";
        else if (escaped === '\\') str += '\\';
        else str += escaped;
        continue;
      }
      if (char === quote) {
        this.advance(); // consume closing quote
        return {
          type: TokenType.STRING,
          value: str,
          raw: `${quote}${str}${quote}`,
          line: this.line,
          column: startCol,
        };
      }
      str += this.advance();
    }

    throw new ExpressionLexerError(`Unterminated string literal starting at column ${startCol}`, this.line, startCol);
  }

  private readIdentifier(): Token {
    const startCol = this.col;
    let ident = '';

    while (this.pos < this.input.length && this.isIdentifierPart(this.peek())) {
      ident += this.advance();
    }

    // Check keywords
    const upper = ident.toUpperCase();
    if (upper === 'AND' || upper === 'OR') {
      return {
        type: TokenType.LOGICAL,
        value: upper,
        raw: ident,
        line: this.line,
        column: startCol,
      };
    }

    if (upper === 'NOT') {
      return {
        type: TokenType.OPERATOR,
        value: 'NOT',
        raw: ident,
        line: this.line,
        column: startCol,
      };
    }

    if (ident === 'true' || ident === 'false') {
      return {
        type: TokenType.BOOLEAN,
        value: ident === 'true',
        raw: ident,
        line: this.line,
        column: startCol,
      };
    }

    if (ident === 'null') {
      return {
        type: TokenType.NULL,
        value: null,
        raw: ident,
        line: this.line,
        column: startCol,
      };
    }

    if (ident === 'undefined') {
      return {
        type: TokenType.NULL,
        value: undefined,
        raw: ident,
        line: this.line,
        column: startCol,
      };
    }

    // Check special binary operators written as words
    if (
      ident === 'in' ||
      ident === 'contains' ||
      ident === 'startsWith' ||
      ident === 'endsWith' ||
      ident === 'matches'
    ) {
      return {
        type: TokenType.OPERATOR,
        value: ident,
        raw: ident,
        line: this.line,
        column: startCol,
      };
    }

    return {
      type: TokenType.IDENTIFIER,
      value: ident,
      raw: ident,
      line: this.line,
      column: startCol,
    };
  }

  private createToken(type: TokenType, raw: string, length: number): Token {
    const startCol = this.col;
    for (let i = 0; i < length; i++) {
      this.advance();
    }
    return {
      type,
      value: raw,
      raw,
      line: this.line,
      column: startCol,
    };
  }
}
