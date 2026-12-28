import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, timeout } from 'rxjs';
import {
  trimEventText,
  type EventDTO,
  type EventFieldError,
} from 'shared-types';

const TIMEOUT_MS = 15_000;

export type EventResult =
  | { kind: 'accepted'; event: EventDTO }
  | { kind: 'rejected'; errors: EventFieldError[] }
  | { kind: 'unavailable' };

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);

  /** Never errors: every failure is one of the results. */
  create(event: EventDTO): Observable<EventResult> {
    const body: EventDTO = {
      nome: trimEventText(event.nome),
      endereco: trimEventText(event.endereco),
      capacidade: event.capacidade,
      data: trimEventText(event.data),
    };

    return this.http.post<EventDTO>('/api/events', body).pipe(
      timeout(TIMEOUT_MS),
      map((saved): EventResult => ({ kind: 'accepted', event: saved })),
      catchError((error: unknown) => of(toFailure(error))),
    );
  }
}

function toFailure(error: unknown): EventResult {
  if (error instanceof HttpErrorResponse && error.status === 400) {
    return { kind: 'rejected', errors: readFieldErrors(error.error) };
  }
  return { kind: 'unavailable' };
}

/** A 400 raised before validation, such as malformed JSON, has no `errors`. */
function readFieldErrors(body: unknown): EventFieldError[] {
  if (typeof body !== 'object' || body === null || !('errors' in body)) {
    return [];
  }
  return Array.isArray(body.errors) ? body.errors.filter(isFieldError) : [];
}

function isFieldError(value: unknown): value is EventFieldError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    typeof value.field === 'string' &&
    'messages' in value &&
    Array.isArray(value.messages) &&
    value.messages.every((message) => typeof message === 'string')
  );
}
