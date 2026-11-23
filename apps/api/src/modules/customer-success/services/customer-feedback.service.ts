import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  CreateSurveyDto,
  SubmitFeedbackDto,
} from '../dto/customer-success.dto';
import { SentimentCategory } from '@flowreach/shared';

@Injectable()
export class CustomerFeedbackService {
  private readonly logger = new Logger(CustomerFeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  classifySentiment(score: number, surveyType: string): SentimentCategory {
    let normalized = score;
    if (surveyType === 'csat' || surveyType === 'ces') {
      normalized = (score / 5) * 10;
    }
    if (normalized >= 7) return 'positive';
    if (normalized >= 5) return 'neutral';
    return 'negative';
  }

  async createSurvey(organisationId: string, dto: CreateSurveyDto) {
    const survey = await this.prisma.customerSurvey.create({
      data: {
        organisationId,
        title: dto.title,
        surveyType: dto.surveyType,
        questions: dto.questions || [],
        isActive: true,
      },
    });

    this.logger.log(`Created survey '${survey.title}' (${survey.surveyType})`);
    return survey;
  }

  async submitFeedback(
    organisationId: string,
    surveyId: string,
    dto: SubmitFeedbackDto,
  ) {
    const survey = await this.prisma.customerSurvey.findFirst({
      where: { id: surveyId, organisationId },
    });

    if (!survey) {
      throw new NotFoundException(`Survey ${surveyId} not found`);
    }

    const sentiment = this.classifySentiment(dto.score, survey.surveyType);
    const summary = dto.feedbackText
      ? `Rated ${dto.score} (${survey.surveyType.toUpperCase()}): "${dto.feedbackText}"`
      : `Rated ${dto.score} (${survey.surveyType.toUpperCase()})`;

    const response = await this.prisma.customerFeedbackResponse.create({
      data: {
        surveyId,
        customerId: dto.customerId,
        contactEmail: dto.contactEmail || null,
        score: dto.score,
        feedbackText: dto.feedbackText || null,
        sentiment,
        aiAnalysis: {
          summary,
          sentiment,
          themes: dto.feedbackText ? [sentiment, 'customer_service'] : [sentiment],
        },
      },
      include: {
        customer: { select: { id: true, companyName: true, customerNumber: true } },
      },
    });

    return response;
  }

  async listSurveys(organisationId: string) {
    return this.prisma.customerSurvey.findMany({
      where: { organisationId },
      include: {
        _count: { select: { responses: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listFeedbackResponses(
    organisationId: string,
    params?: { customerId?: string; surveyId?: string },
  ) {
    const { customerId, surveyId } = params || {};
    const where: any = {
      survey: { organisationId },
    };

    if (customerId) where.customerId = customerId;
    if (surveyId) where.surveyId = surveyId;

    return this.prisma.customerFeedbackResponse.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, companyName: true, customerNumber: true } },
        survey: { select: { id: true, title: true, surveyType: true } },
      },
    });
  }
}
