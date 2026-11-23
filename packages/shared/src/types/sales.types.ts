export enum OpportunityStatus {
  OPEN = 'open',
  WON = 'won',
  LOST = 'lost',
  ON_HOLD = 'on_hold',
  ABANDONED = 'abandoned',
}

export enum OpportunityPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export enum ProposalStatus {
  DRAFT = 'draft',
  UNDER_REVIEW = 'under_review',
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  SENT = 'sent',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

export enum QuotationStatus {
  DRAFT = 'draft',
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  SENT = 'sent',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
  REVISED = 'revised',
}

export enum ContractStatus {
  DRAFT = 'draft',
  UNDER_REVIEW = 'under_review',
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  SENT = 'sent',
  SIGNED = 'signed',
  ACTIVE = 'active',
  EXPIRED = 'expired',
  TERMINATED = 'terminated',
}

export enum OnboardingStatus {
  PENDING_HANDOVER = 'pending_handover',
  KICKOFF_SCHEDULED = 'kickoff_scheduled',
  IN_ONBOARDING = 'in_onboarding',
  HANDOVER_COMPLETED = 'handover_completed',
  STALLED = 'stalled',
}

export interface ISalesOpportunity {
  id: string;
  organisationId: string;
  leadId: string;
  pipelineId: string;
  stageId: string;
  name: string;
  description?: string;
  estimatedValue: number;
  currency: string;
  winProbability: number;
  priority: OpportunityPriority;
  status: OpportunityStatus;
  assignedUserId?: string;
  expectedCloseDate?: Date | string;
  closedAt?: Date | string;
  lossReason?: string;
  lossCompetitor?: string;
  lossFeedback?: string;
  opportunityScore: number;
  scoreConfidence: number;
  requirements: any[];
  budget?: number;
  competitors: any[];
  nextAction?: string;
  nextFollowUpDate?: Date | string;
  onboardingStatus: OnboardingStatus;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ISalesProductService {
  id: string;
  organisationId: string;
  name: string;
  code: string;
  description?: string;
  category: string;
  unitPrice: number;
  currency: string;
  taxRate: number;
  billingFrequency: string;
  isActive: boolean;
}

export interface ISalesProposal {
  id: string;
  organisationId: string;
  opportunityId: string;
  leadId: string;
  proposalNumber: string;
  versionNumber: number;
  title: string;
  status: ProposalStatus;
  totalValue: number;
  currency: string;
  sections: any[];
  createdById: string;
  approvedById?: string;
  approvedAt?: Date | string;
  sentAt?: Date | string;
  acceptedAt?: Date | string;
  createdAt: Date | string;
}

export interface ISalesQuotation {
  id: string;
  organisationId: string;
  opportunityId: string;
  proposalId?: string;
  quotationNumber: string;
  versionNumber: number;
  status: QuotationStatus;
  subtotal: number;
  discountAmount: number;
  discountPercent: number;
  taxAmount: number;
  grandTotal: number;
  currency: string;
  validUntil?: Date | string;
  paymentTerms: string;
  notes?: string;
  items: ISalesQuotationItem[];
}

export interface ISalesQuotationItem {
  id: string;
  quotationId: string;
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxRate: number;
  lineTotal: number;
}

export interface ISalesContract {
  id: string;
  organisationId: string;
  opportunityId: string;
  contractNumber: string;
  contractType: string;
  status: ContractStatus;
  contractValue: number;
  currency: string;
  startDate?: Date | string;
  endDate?: Date | string;
  paymentTerms: string;
  signedAt?: Date | string;
  responsibleUserId: string;
}

export interface ISalesOnboardingRecord {
  id: string;
  organisationId: string;
  opportunityId: string;
  leadId: string;
  contractId?: string;
  status: OnboardingStatus;
  assignedAccountManagerId?: string;
  dealValue: number;
  currency: string;
  deliverables: any[];
  paymentMilestones: any[];
  specialRequirements?: string;
  kickoffDate?: Date | string;
  targetCompletionDate?: Date | string;
  completedAt?: Date | string;
}
