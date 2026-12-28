import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { EventsModule } from './events/events.module';
import { MalformedJsonFilter } from './malformed-json.filter';
import { SubmissionsModule } from './submissions/submissions.module';

@Module({
  imports: [SubmissionsModule, EventsModule],
  providers: [{ provide: APP_FILTER, useClass: MalformedJsonFilter }],
})
export class AppModule {}
