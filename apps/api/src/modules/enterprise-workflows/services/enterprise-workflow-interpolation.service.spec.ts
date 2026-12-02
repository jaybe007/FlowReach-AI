import { EnterpriseWorkflowInterpolationService } from './enterprise-workflow-interpolation.service';

describe('EnterpriseWorkflowInterpolationService', () => {
  let interpolator: EnterpriseWorkflowInterpolationService;

  beforeEach(() => {
    interpolator = new EnterpriseWorkflowInterpolationService();
  });

  const testContext = {
    trigger: {
      deal: {
        id: 'deal_101',
        amount: 75000,
        stage: 'closed_won',
      },
      customer: {
        name: 'Acme Corp',
        isEnterprise: true,
      },
      tags: ['priority', 'fintech'],
      contacts: [
        { id: 'c1', name: 'Alice Smith', email: 'alice@acme.com' },
        { id: 'c2', name: 'Bob Jones', email: 'bob@acme.com' },
      ],
    },
    steps: {
      fetchScore: {
        creditScore: 820,
      },
    },
    variables: {
      currency: 'USD',
    },
  };

  it('should preserve primitive number type on exact token match', () => {
    const template = '{{trigger.deal.amount}}';
    const result = interpolator.interpolate(template, testContext);
    expect(result).toBe(75000);
    expect(typeof result).toBe('number');
  });

  it('should preserve primitive boolean type on exact token match', () => {
    const template = '{{trigger.customer.isEnterprise}}';
    const result = interpolator.interpolate(template, testContext);
    expect(result).toBe(true);
    expect(typeof result).toBe('boolean');
  });

  it('should preserve object and array types on exact token match', () => {
    const templateObj = '{{trigger.deal}}';
    expect(interpolator.interpolate(templateObj, testContext)).toEqual({
      id: 'deal_101',
      amount: 75000,
      stage: 'closed_won',
    });

    const templateArr = '{{trigger.tags}}';
    expect(interpolator.interpolate(templateArr, testContext)).toEqual(['priority', 'fintech']);
  });

  it('should interpolate substrings in text', () => {
    const template = 'Customer {{trigger.customer.name}} won a deal of {{trigger.deal.amount}} {{variables.currency}}';
    const result = interpolator.interpolate(template, testContext);
    expect(result).toBe('Customer Acme Corp won a deal of 75000 USD');
  });

  it('should resolve array indexing via dot or bracket notation', () => {
    const dotNotation = '{{trigger.contacts.0.name}}';
    expect(interpolator.interpolate(dotNotation, testContext)).toBe('Alice Smith');

    const bracketNotation = '{{trigger.contacts[1].email}}';
    expect(interpolator.interpolate(bracketNotation, testContext)).toBe('bob@acme.com');
  });

  it('should respect fallback expressions', () => {
    const templateWithFallback = '{{trigger.nonexistent || "fallback_value"}}';
    expect(interpolator.interpolate(templateWithFallback, testContext)).toBe('fallback_value');

    const templateWithNumericFallback = '{{trigger.missingNumber || 42}}';
    expect(interpolator.interpolate(templateWithNumericFallback, testContext)).toBe(42);
  });

  it('should deeply interpolate nested objects and arrays', () => {
    const nestedConfig = {
      action: 'create_invoice',
      payload: {
        amount: '{{trigger.deal.amount}}',
        title: 'Invoice for {{trigger.customer.name}}',
        recipient: {
          email: '{{trigger.contacts[0].email}}',
          score: '{{steps.fetchScore.creditScore}}',
        },
        items: [
          { sku: 'DEAL-{{trigger.deal.id}}', price: '{{trigger.deal.amount}}' },
        ],
      },
    };

    const resolved = interpolator.interpolate(nestedConfig, testContext);

    expect(resolved).toEqual({
      action: 'create_invoice',
      payload: {
        amount: 75000,
        title: 'Invoice for Acme Corp',
        recipient: {
          email: 'alice@acme.com',
          score: 820,
        },
        items: [
          { sku: 'DEAL-deal_101', price: 75000 },
        ],
      },
    });
  });

  it('should extract all unique tokens from a template', () => {
    const template = {
      msg: 'Hello {{trigger.name}}',
      amount: '{{trigger.deal.amount}}',
      meta: 'Deal: {{trigger.name}} in {{variables.region}}',
    };

    const tokens = interpolator.extractTokens(template);
    expect(tokens.sort()).toEqual(['trigger.deal.amount', 'trigger.name', 'variables.region'].sort());
  });
});
