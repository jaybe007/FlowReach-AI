import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { UploadDocumentDto } from '../dto/crm.dto';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
  'image/jpeg',
  'image/png',
];

@Injectable()
export class DocumentsService {
  constructor(private readonly prisma: PrismaService) {}

  async attachDocument(
    organisationId: string,
    userId: string,
    leadId: string,
    dto: UploadDocumentDto,
  ) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found`);
    }

    if (!ALLOWED_MIME_TYPES.includes(dto.mimeType)) {
      throw new BadRequestException(
        `File type '${dto.mimeType}' is not supported. Supported types: PDF, Word, Excel, PowerPoint, Text, CSV, JPEG, PNG`,
      );
    }

    const doc = await this.prisma.salesDocument.create({
      data: {
        organisationId,
        leadId,
        uploadedById: userId,
        fileName: dto.fileName,
        fileKey: dto.fileKey,
        fileUrl: dto.fileUrl,
        fileSize: dto.fileSize,
        mimeType: dto.mimeType,
        documentType: dto.documentType || 'supporting',
      },
    });

    // Record interaction timeline event
    await this.prisma.customerInteraction.create({
      data: {
        organisationId,
        leadId,
        userId,
        interactionType: 'note',
        summary: `Sales Document Uploaded: ${dto.fileName}`,
        details: {
          documentCategory: dto.documentType || 'supporting',
          fileSizeKb: Number((dto.fileSize / 1024).toFixed(1)),
        },
      },
    });

    return doc;
  }

  async listDocuments(organisationId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, organisationId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead '${leadId}' not found`);
    }

    return this.prisma.salesDocument.findMany({
      where: { leadId, organisationId },
      include: {
        uploadedByUser: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteDocument(organisationId: string, leadId: string, documentId: string) {
    const doc = await this.prisma.salesDocument.findFirst({
      where: { id: documentId, leadId, organisationId },
    });

    if (!doc) {
      throw new NotFoundException(`Document '${documentId}' not found`);
    }

    await this.prisma.salesDocument.delete({
      where: { id: documentId },
    });

    return { success: true, message: `Document '${doc.fileName}' removed` };
  }
}
