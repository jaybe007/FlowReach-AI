import {
  IDomainAdapterMetadata,
  IActionExecutionContext,
  IActionResult,
  ICompensationResult,
} from '@flowreach/shared';

export interface IWorkflowDomainAdapter {
  readonly adapterKey: string;
  readonly displayName: string;
  readonly department: string;
  readonly description: string;
  readonly version: string;

  getMetadata(): IDomainAdapterMetadata;

  executeAction(
    actionName: string,
    params: Record<string, any>,
    context: IActionExecutionContext,
  ): Promise<IActionResult>;

  compensateAction?(
    compensationHandler: string,
    payload: Record<string, any>,
    context: IActionExecutionContext,
  ): Promise<ICompensationResult>;
}
