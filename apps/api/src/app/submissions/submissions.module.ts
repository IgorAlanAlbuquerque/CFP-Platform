import { Module } from '@nestjs/common';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsRepository } from './submissions.repository';

@Module({
  controllers: [SubmissionsController],
  providers: [SubmissionsRepository],
})
export class SubmissionsModule {}
