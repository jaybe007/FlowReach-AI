import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateApprovalFormDto } from '../dto/enterprise-workflow-approval.dto';
import { IApprovalFormField } from '@flowreach/shared';

@Injectable()
export class EnterpriseWorkflowFormService {
  private readonly logger = new Logger(EnterpriseWorkflowFormService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create an interactive approval form definition
   */
  async createForm(orgId: string, dto: CreateApprovalFormDto) {
    this.logger.log(`Creating approval form "${dto.name}" for org "${orgId}"`);
    return this.prisma.enterpriseWorkflowApprovalForm.create({
      data: {
        organisationId: orgId,
        name: dto.name,
        title: dto.title,
        description: dto.description || null,
        schema: dto.schema,
        uiSchema: dto.uiSchema || {},
        isActive: true,
      },
    });
  }

  /**
   * Retrieve form definition by ID
   */
  async getFormById(orgId: string, formId: string) {
    const form = await this.prisma.enterpriseWorkflowApprovalForm.findFirst({
      where: { id: formId, organisationId: orgId },
    });
    if (!form) {
      throw new NotFoundException(`Approval form "${formId}" not found`);
    }
    return form;
  }

  /**
   * List approval forms for an organisation
   */
  async listForms(orgId: string) {
    return this.prisma.enterpriseWorkflowApprovalForm.findMany({
      where: { organisationId: orgId, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Validate submitted form data against the form schema
   */
  validateFormData(schema: IApprovalFormField[], data: Record<string, any>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const field of schema) {
      const val = data ? data[field.key] : undefined;

      // Check conditional visibility
      let isVisible = true;
      if (field.conditionalOn) {
        const dependentValue = data ? data[field.conditionalOn.fieldKey] : undefined;
        if (dependentValue !== field.conditionalOn.equals) {
          isVisible = false;
        }
      }

      if (!isVisible) {
        continue; // Skip validation for hidden conditional fields
      }

      // Check required
      if (field.required && (val === undefined || val === null || val === '')) {
        errors.push(`Field "${field.label || field.key}" is required.`);
        continue;
      }

      if (val === undefined || val === null) {
        continue; // Optional field empty
      }

      // Type-specific validations
      switch (field.type) {
        case 'number':
          if (typeof val !== 'number' && isNaN(Number(val))) {
            errors.push(`Field "${field.label || field.key}" must be a number.`);
          }
          break;
        case 'date':
          if (isNaN(Date.parse(val))) {
            errors.push(`Field "${field.label || field.key}" must be a valid date.`);
          }
          break;
        case 'select':
          if (field.options && !field.options.some((opt) => opt.value === val)) {
            errors.push(`Field "${field.label || field.key}" contains an invalid selection.`);
          }
          break;
        case 'multiselect':
          if (!Array.isArray(val)) {
            errors.push(`Field "${field.label || field.key}" must be an array.`);
          } else if (field.options) {
            const allowed = new Set(field.options.map((o) => o.value));
            const invalid = val.filter((item) => !allowed.has(item));
            if (invalid.length > 0) {
              errors.push(`Field "${field.label || field.key}" contains invalid options: ${invalid.join(', ')}.`);
            }
          }
          break;
        case 'checkbox':
          if (typeof val !== 'boolean') {
            errors.push(`Field "${field.label || field.key}" must be a boolean.`);
          }
          break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Submit form response and attach documents
   */
  async submitFormResponse(
    orgId: string,
    formId: string,
    requestId: string,
    userId: string,
    responseData: Record<string, any>,
    attachments: Array<Record<string, any>> = [],
  ) {
    const form = await this.getFormById(orgId, formId);

    // Validate inputs against schema
    const validation = this.validateFormData(form.schema as any, responseData);
    if (!validation.isValid) {
      throw new BadRequestException(`Form validation failed: ${validation.errors.join(' ')}`);
    }

    return this.prisma.enterpriseWorkflowApprovalFormResponse.create({
      data: {
        formId,
        requestId,
        organisationId: orgId,
        submittedByUserId: userId,
        responseData,
        attachments,
      },
    });
  }
}
