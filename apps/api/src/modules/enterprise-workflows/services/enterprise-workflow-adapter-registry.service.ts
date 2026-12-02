import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  IDomainAdapterMetadata,
  IDomainActionMetadata,
} from '@flowreach/shared';
import { IWorkflowDomainAdapter } from '../adapters/workflow-domain-adapter.interface';
import { CrmDomainAdapter } from '../adapters/crm-domain.adapter';
import { SalesDomainAdapter } from '../adapters/sales-domain.adapter';
import { MarketingDomainAdapter } from '../adapters/marketing-domain.adapter';
import { FinanceDomainAdapter } from '../adapters/finance-domain.adapter';
import { SupportDomainAdapter } from '../adapters/support-domain.adapter';
import { OperationsDomainAdapter } from '../adapters/operations-domain.adapter';
import { CustomApiDomainAdapter } from '../adapters/custom-api-domain.adapter';
import { HrDomainAdapter } from '../adapters/hr-domain.adapter';

@Injectable()
export class EnterpriseWorkflowAdapterRegistryService implements OnModuleInit {
  private readonly logger = new Logger(EnterpriseWorkflowAdapterRegistryService.name);
  private readonly adapters = new Map<string, IWorkflowDomainAdapter>();

  constructor(
    private readonly crmAdapter: CrmDomainAdapter,
    private readonly salesAdapter: SalesDomainAdapter,
    private readonly marketingAdapter: MarketingDomainAdapter,
    private readonly financeAdapter: FinanceDomainAdapter,
    private readonly supportAdapter: SupportDomainAdapter,
    private readonly operationsAdapter: OperationsDomainAdapter,
    private readonly customApiAdapter: CustomApiDomainAdapter,
    private readonly hrAdapter: HrDomainAdapter,
  ) {}

  public onModuleInit() {
    this.register(this.crmAdapter);
    this.register(this.salesAdapter);
    this.register(this.marketingAdapter);
    this.register(this.financeAdapter);
    this.register(this.supportAdapter);
    this.register(this.operationsAdapter);
    this.register(this.customApiAdapter);
    this.register(this.hrAdapter);
    this.logger.log(`Initialized EnterpriseWorkflowAdapterRegistry with ${this.adapters.size} domain adapters`);
  }

  public register(adapter: IWorkflowDomainAdapter): void {
    this.adapters.set(adapter.adapterKey, adapter);
  }

  public getAdapter(key: string): IWorkflowDomainAdapter | undefined {
    return this.adapters.get(key);
  }

  public hasAdapter(key: string): boolean {
    return this.adapters.has(key);
  }

  public getAllAdapters(): IWorkflowDomainAdapter[] {
    return Array.from(this.adapters.values());
  }

  public getAllMetadata(): IDomainAdapterMetadata[] {
    return Array.from(this.adapters.values()).map((a) => a.getMetadata());
  }

  public getActionMetadata(adapterKey: string, actionName: string): IDomainActionMetadata | undefined {
    const adapter = this.getAdapter(adapterKey);
    if (!adapter) return undefined;
    return adapter.getMetadata().actions.find((act) => act.name === actionName);
  }

  /**
   * Pre-flight input parameter validation (types, required fields, constraints).
   */
  public validateActionParams(
    adapterKey: string,
    actionName: string,
    params: Record<string, any>,
  ): { valid: boolean; errors: string[] } {
    const adapter = this.getAdapter(adapterKey);
    if (!adapter) {
      return { valid: false, errors: [`Domain adapter '${adapterKey}' is not registered.`] };
    }

    const action = adapter.getMetadata().actions.find((a) => a.name === actionName);
    if (!action) {
      return { valid: false, errors: [`Action '${actionName}' does not exist on adapter '${adapterKey}'.`] };
    }

    const errors: string[] = [];
    for (const param of action.parameters) {
      const val = params[param.name];
      if (param.required && (val === undefined || val === null || val === '')) {
        errors.push(`Required parameter '${param.name}' is missing for action '${actionName}'.`);
        continue;
      }

      if (val !== undefined && val !== null) {
        // Basic type validation
        if (param.type === 'number' && isNaN(Number(val))) {
          errors.push(`Parameter '${param.name}' must be a valid number.`);
        } else if (param.type === 'boolean' && typeof val !== 'boolean' && val !== 'true' && val !== 'false') {
          errors.push(`Parameter '${param.name}' must be a boolean.`);
        } else if (param.type === 'object' && (typeof val !== 'object' || Array.isArray(val))) {
          errors.push(`Parameter '${param.name}' must be an object.`);
        } else if (param.type === 'array' && !Array.isArray(val)) {
          errors.push(`Parameter '${param.name}' must be an array.`);
        }

        // Options validation if provided
        if (param.options && param.options.length > 0) {
          const validOptions = param.options.map((opt) => opt.value);
          if (!validOptions.includes(val)) {
            errors.push(
              `Parameter '${param.name}' value '${val}' is not in permitted options: ${validOptions.join(', ')}`,
            );
          }
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Validates that action execution output conforms to the declared outputSchema.
   */
  public validateActionOutput(
    adapterKey: string,
    actionName: string,
    data: Record<string, any> | null | undefined,
  ): { valid: boolean; warnings: string[] } {
    const action = this.getActionMetadata(adapterKey, actionName);
    if (!action || !action.outputSchema || !data) {
      return { valid: true, warnings: [] };
    }

    const warnings: string[] = [];
    for (const [field, expectedType] of Object.entries(action.outputSchema)) {
      if (data[field] === undefined) {
        warnings.push(`Expected output field '${field}' missing from action '${actionName}' result.`);
      } else if (typeof expectedType === 'string') {
        const actualType = typeof data[field];
        if (expectedType === 'array' && !Array.isArray(data[field])) {
          warnings.push(`Output field '${field}' expected array, got ${actualType}.`);
        } else if (expectedType !== 'array' && actualType !== expectedType) {
          warnings.push(`Output field '${field}' expected ${expectedType}, got ${actualType}.`);
        }
      }
    }

    return { valid: warnings.length === 0, warnings };
  }

  /**
   * Evaluates version compatibility between requested version and adapter/action version.
   */
  public validateVersionCompatibility(
    adapterKey: string,
    actionName: string,
    requestedVersion?: string,
  ): { compatible: boolean; currentVersion: string; message?: string } {
    const adapter = this.getAdapter(adapterKey);
    if (!adapter) {
      return { compatible: false, currentVersion: 'unknown', message: `Adapter ${adapterKey} not found` };
    }

    const action = this.getActionMetadata(adapterKey, actionName);
    const currentVersion = action?.version || adapter.version || '1.0.0';

    if (!requestedVersion) {
      return { compatible: true, currentVersion };
    }

    // Major version backward compatibility rule: major versions must match
    const reqMajor = requestedVersion.split('.')[0];
    const currMajor = currentVersion.split('.')[0];

    if (reqMajor !== currMajor) {
      return {
        compatible: false,
        currentVersion,
        message: `Version mismatch: requested major version ${reqMajor}.x is incompatible with current version ${currentVersion}`,
      };
    }

    return { compatible: true, currentVersion };
  }

  /**
   * Checks whether an action has been marked as deprecated.
   */
  public isActionDeprecated(
    adapterKey: string,
    actionName: string,
  ): { deprecated: boolean; deprecationReason?: string; supportedUntil?: string } {
    const action = this.getActionMetadata(adapterKey, actionName);
    if (!action) {
      return { deprecated: false };
    }
    return {
      deprecated: action.deprecated ?? false,
      deprecationReason: action.deprecationReason,
      supportedUntil: action.supportedUntil,
    };
  }

  /**
   * Verifies if user has required permissions for the action.
   */
  public checkActionPermissions(
    adapterKey: string,
    actionName: string,
    userPermissions: string[] = [],
  ): { permitted: boolean; missingPermissions: string[] } {
    const action = this.getActionMetadata(adapterKey, actionName);
    if (!action || !action.requiredPermissions || action.requiredPermissions.length === 0) {
      return { permitted: true, missingPermissions: [] };
    }

    // System super-admin or wildcard permission bypasses
    if (userPermissions.includes('*') || userPermissions.includes('admin')) {
      return { permitted: true, missingPermissions: [] };
    }

    const missing = action.requiredPermissions.filter((p) => !userPermissions.includes(p));
    return {
      permitted: missing.length === 0,
      missingPermissions: missing,
    };
  }
}
