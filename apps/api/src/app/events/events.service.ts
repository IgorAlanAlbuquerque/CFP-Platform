import { Injectable } from '@nestjs/common';
import type { EventDTO } from 'shared-types';

/** Keeps the registered events in memory, in registration order. */
@Injectable()
export class EventsService {
  private readonly events: EventDTO[] = [];

  create(event: EventDTO): EventDTO {
    const saved: EventDTO = {
      nome: event.nome,
      endereco: event.endereco,
      capacidade: event.capacidade,
      data: event.data,
    };
    this.events.push(saved);
    return { ...saved };
  }

  findAll(): EventDTO[] {
    return this.events.map((event) => ({ ...event }));
  }
}
