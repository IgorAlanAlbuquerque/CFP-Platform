import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MalformedJsonFilter } from './malformed-json.filter';
import { SubmissionsModule } from './submissions/submissions.module';

@Module({
  imports: [SubmissionsModule],
  providers: [{ provide: APP_FILTER, useClass: MalformedJsonFilter }],
})
export class AppModule {}
