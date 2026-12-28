import { Body, Controller, Get, Post } from '@nestjs/common';
import type { SubmissionReceiptDTO, SubmissionSummaryDTO } from 'shared-types';
import { CreateSubmissionDto } from './create-submission.dto';
import { SubmissionValidationPipe } from './submission-validation.pipe';
import { SubmissionsRepository } from './submissions.repository';

@Controller('submissions')
export class SubmissionsController {
  constructor(private readonly submissions: SubmissionsRepository) {}

  @Get()
  findAll(): SubmissionSummaryDTO[] {
    return this.submissions.findAll();
  }

  @Post()
  create(
    @Body(SubmissionValidationPipe) submission: CreateSubmissionDto
  ): SubmissionReceiptDTO {
    return { id: this.submissions.create(submission) };
  }
}
