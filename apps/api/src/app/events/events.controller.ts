import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { IDEMPOTENCY_KEY_HEADER, type EventDTO } from 'shared-types';
import { CreateEventDto } from './create-event.dto';
import { EventValidationPipe } from './event-validation.pipe';
import { EventsService } from './events.service';
import { parseIdempotencyKey } from './idempotency-key';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  findAll(): EventDTO[] {
    return this.events.findAll();
  }

  @Post()
  create(
    @Body(EventValidationPipe) event: CreateEventDto,
    @Headers(IDEMPOTENCY_KEY_HEADER)
    idempotencyKey?: string,
  ): EventDTO {
    return this.events.create(event, parseIdempotencyKey(idempotencyKey));
  }
}
