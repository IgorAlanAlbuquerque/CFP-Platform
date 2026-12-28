import { Body, Controller, Get, Post } from '@nestjs/common';
import type { EventDTO } from 'shared-types';
import { CreateEventDto } from './create-event.dto';
import { EventValidationPipe } from './event-validation.pipe';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  findAll(): EventDTO[] {
    return this.events.findAll();
  }

  @Post()
  create(@Body(EventValidationPipe) event: CreateEventDto): EventDTO {
    return this.events.create(event);
  }
}
