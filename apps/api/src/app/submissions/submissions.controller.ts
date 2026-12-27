import { Body, Controller, Post } from '@nestjs/common';
import type { SubmissionReceiptDTO } from 'shared-types';
import { CreateSubmissionDto } from './create-submission.dto';
import { SubmissionValidationPipe } from './submission-validation.pipe';
import { SubmissionsRepository } from './submissions.repository';

@Controller('submissions')
export class SubmissionsController {
  constructor(private readonly submissions: SubmissionsRepository) {}

  @Post()
  create(
    @Body(SubmissionValidationPipe) submission: CreateSubmissionDto
  ): SubmissionReceiptDTO {
    return { id: this.submissions.create(submission) };
  }
}
