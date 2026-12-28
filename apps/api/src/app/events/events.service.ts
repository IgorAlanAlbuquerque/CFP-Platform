import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { EventDTO } from 'shared-types';

/** Bounds the memory that public, unauthenticated requests can take. */
export const MAX_EVENTS = 1_000;

/** Keeps the registered events in memory, in registration order. */
@Injectable()
export class EventsService {
  private readonly events: EventDTO[] = [];
  /** Holds at most one key per stored event, so it is bounded as well. */
  private readonly eventsByKey = new Map<string, EventDTO>();

  create(event: EventDTO, idempotencyKey?: string): EventDTO {
    const registered =
      idempotencyKey === undefined
        ? undefined
        : this.eventsByKey.get(idempotencyKey);
    if (registered) {
      if (!isSameEvent(registered, event)) {
        throw new ConflictException(
          'A chave de idempotência já foi usada com outros dados.',
        );
      }
      return { ...registered };
    }

    if (this.events.length >= MAX_EVENTS) {
      throw new ServiceUnavailableException(
        'O limite de eventos cadastrados foi atingido.',
      );
    }

    const saved: EventDTO = {
      nome: event.nome,
      endereco: event.endereco,
      capacidade: event.capacidade,
      data: event.data,
    };
    this.events.push(saved);
    if (idempotencyKey !== undefined) {
      this.eventsByKey.set(idempotencyKey, saved);
    }
    return { ...saved };
  }

  findAll(): EventDTO[] {
    return this.events.map((event) => ({ ...event }));
  }
}

function isSameEvent(a: EventDTO, b: EventDTO): boolean {
  return (
    a.nome === b.nome &&
    a.endereco === b.endereco &&
    a.capacidade === b.capacidade &&
    a.data === b.data
  );
}
