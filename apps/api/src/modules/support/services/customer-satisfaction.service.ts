import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  SubmitCsatFeedbackDto,
  InvestigateComplaintDto,
} from '../dto/support.dto';

@Injectable()
export class CustomerSatisfactionService {
  private readonly logger = new Logger(CustomerSatisfactionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Submit post-resolution customer satisfaction survey
   */
  async submitFeedback(organisationId: string, dto: SubmitCsatFeedbackDto) {
    const ticket = await this.prisma.customerSupportTicket.findFirst({
      where: { id: dto.ticketId, organisationId },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${dto.ticketId} not found`);
    }

    const existingFeedback = await this.prisma.supportCustomerFeedback.findUnique({
      where: { ticketId: dto.ticketId },
    });

    if (existingFeedback) {
      throw new ConflictException(`Feedback has already been submitted for ticket ${ticket.ticketNumber}`);
    }

    const isComplaint = dto.satisfactionScore <= 2;

    const feedback = await this.prisma.supportCustomerFeedback.create({
      data: {
        ticketId: dto.ticketId,
        customerId: ticket.customerId,
        satisfactionScore: dto.satisfactionScore,
        feedbackComment: dto.feedbackComment || null,
        agentScore: dto.agentScore || null,
        resolutionQuality: dto.resolutionQuality || (dto.satisfactionScore >= 4 ? 'satisfied' : 'poor'),
      },
    });

    // Record timeline event
    await this.prisma.supportTicketEvent.create({
      data: {
        ticketId: dto.ticketId,
        actorType: 'customer',
        eventType: 'FEEDBACK_RECEIVED',
        eventDetails: {
          satisfactionScore: dto.satisfactionScore,
          isComplaint,
          commentSnippet: dto.feedbackComment ? dto.feedbackComment.substring(0, 80) : null,
        },
      },
    });

    return feedback;
  }

  /**
   * Log investigation notes on a poor CSAT complaint
   */
  async investigateComplaint(organisationId: string, dto: InvestigateComplaintDto, actorUserId?: string) {
    const feedback = await this.prisma.supportCustomerFeedback.findUnique({
      where: { ticketId: dto.ticketId },
    });

    if (!feedback) {
      throw new NotFoundException(`Feedback for ticket ${dto.ticketId} not found`);
    }

    // Record investigation in ticket timeline
    await this.prisma.supportTicketEvent.create({
      data: {
        ticketId: dto.ticketId,
        actorUserId: actorUserId || null,
        actorType: 'agent',
        eventType: 'NOTE_ADDED',
        eventDetails: {
          category: 'COMPLAINT_INVESTIGATION',
          notes: dto.investigationNotes,
        },
      },
    });

    return {
      success: true,
      ticketId: dto.ticketId,
      message: 'Complaint investigation recorded successfully',
    };
  }

  /**
   * Calculate tenant-wide CSAT and quality metrics
   */
  async getCsatMetrics(organisationId: string) {
    const tickets = await this.prisma.customerSupportTicket.findMany({
      where: { organisationId },
      select: { id: true },
    });

    const ticketIds = tickets.map((t) => t.id);

    const feedbacks = await this.prisma.supportCustomerFeedback.findMany({
      where: { ticketId: { in: ticketIds } },
    });

    if (feedbacks.length === 0) {
      return {
        totalResponses: 0,
        averageScore: 5.0,
        distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 },
        complaintCount: 0,
        complaintRatePercent: 0,
        satisfactionRatePercent: 100,
      };
    }

    const totalScore = feedbacks.reduce((acc, f) => acc + f.satisfactionScore, 0);
    const averageScore = Number((totalScore / feedbacks.length).toFixed(2));

    const distribution: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    let complaintCount = 0;
    let satisfiedCount = 0;

    for (const f of feedbacks) {
      const star = String(f.satisfactionScore);
      distribution[star] = (distribution[star] || 0) + 1;
      if (f.satisfactionScore <= 2) complaintCount++;
      if (f.satisfactionScore >= 4) satisfiedCount++;
    }

    const complaintRatePercent = Math.round((complaintCount / feedbacks.length) * 100);
    const satisfactionRatePercent = Math.round((satisfiedCount / feedbacks.length) * 100);

    return {
      totalResponses: feedbacks.length,
      averageScore,
      distribution,
      complaintCount,
      complaintRatePercent,
      satisfactionRatePercent,
    };
  }
}
