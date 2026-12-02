import { Injectable } from '@nestjs/common';

@Injectable()
export class EnterpriseWorkflowInterpolationService {
  private readonly TOKEN_REGEX = /\{\{\s*([a-zA-Z0-9_$.\[\]\s|?'"-]+?)\s*\}\}/g;
  private readonly EXACT_TOKEN_REGEX = /^\{\{\s*([a-zA-Z0-9_$.\[\]\s|?'"-]+?)\s*\}\}$/;

  /**
   * Recursively interpolates mustache tokens within strings, objects, and arrays.
   * Preserves primitive and object types when a string consists solely of a single token.
   */
  public interpolate<T = any>(template: T, context: Record<string, any>): T {
    if (template === null || template === undefined) {
      return template;
    }

    if (typeof template === 'string') {
      return this.interpolateString(template, context) as unknown as T;
    }

    if (Array.isArray(template)) {
      return template.map((item) => this.interpolate(item, context)) as unknown as T;
    }

    if (typeof template === 'object') {
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(template)) {
        result[key] = this.interpolate(value, context);
      }
      return result as unknown as T;
    }

    return template;
  }

  /**
   * Interpolates a single string. If the string is solely "{{token}}", returns the resolved
   * value with its original type (number, boolean, object, array). Otherwise returns string.
   */
  private interpolateString(str: string, context: Record<string, any>): any {
    // Check for exact single token match to preserve value types
    const exactMatch = str.trim().match(this.EXACT_TOKEN_REGEX);
    if (exactMatch) {
      const expression = exactMatch[1];
      return this.evaluateExpression(expression, context);
    }

    // Replace all occurrences in substring template
    return str.replace(this.TOKEN_REGEX, (_, expression) => {
      const val = this.evaluateExpression(expression, context);
      if (val === null || val === undefined) {
        return '';
      }
      if (typeof val === 'object') {
        return JSON.stringify(val);
      }
      return String(val);
    });
  }

  /**
   * Evaluates a path expression with optional fallback (e.g., 'trigger.user.email || "guest@flowreach.ai"')
   */
  public evaluateExpression(expression: string, context: Record<string, any>): any {
    const trimmed = expression.trim();

    // Check for fallback '||' or '??'
    const fallbackParts = trimmed.split(/\|\||\?\?/).map((p) => p.trim());
    for (const part of fallbackParts) {
      // If it's a quoted literal string
      if ((part.startsWith('"') && part.endsWith('"')) || (part.startsWith("'") && part.endsWith("'"))) {
        return part.slice(1, -1);
      }
      // If it's a numeric literal
      if (!isNaN(Number(part)) && part !== '') {
        return Number(part);
      }
      // If it's boolean literal
      if (part === 'true') return true;
      if (part === 'false') return false;
      if (part === 'null') return null;

      // Otherwise resolve property path
      const resolved = this.resolvePath(context, part);
      if (resolved !== undefined && resolved !== null && resolved !== '') {
        return resolved;
      }
    }

    // Default to undefined if none of the fallback parts yielded a value
    const primaryPart = fallbackParts[0];
    return this.resolvePath(context, primaryPart);
  }

  /**
   * Safely resolves a dot or bracket-delimited path from an object.
   * Examples: 'trigger.deal.amount', 'steps.fetchUsers.data[0].id'
   */
  public resolvePath(target: any, path: string): any {
    if (!target || !path) return undefined;

    // Normalize array bracket notation: 'a[0].b' -> 'a.0.b'
    const normalizedPath = path
      .replace(/\[(\w+)\]/g, '.$1')
      .replace(/^\./, '');

    const segments = normalizedPath.split('.');
    let current = target;

    for (const segment of segments) {
      if (current === null || current === undefined) {
        return undefined;
      }
      current = current[segment];
    }

    return current;
  }

  /**
   * Extracts all referenced context tokens from a template object or string.
   */
  public extractTokens(template: any): string[] {
    const tokens = new Set<string>();

    const scan = (val: any) => {
      if (!val) return;
      if (typeof val === 'string') {
        let match: RegExpExecArray | null;
        const re = new RegExp(this.TOKEN_REGEX.source, 'g');
        while ((match = re.exec(val)) !== null) {
          tokens.add(match[1].trim());
        }
      } else if (Array.isArray(val)) {
        val.forEach(scan);
      } else if (typeof val === 'object') {
        Object.values(val).forEach(scan);
      }
    };

    scan(template);
    return Array.from(tokens);
  }
}
