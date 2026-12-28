/** A place where an event takes place, as sent to and returned by the API. */
export interface EventDTO {
  nome: string;
  endereco: string;
  capacidade: number;
  /** ISO calendar date, in the `YYYY-MM-DD` format. */
  data: string;
}

/**
 * Request header that identifies one registration attempt. Repeating a POST
 * with the same key returns the event already registered.
 */
export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';

export interface EventFieldError {
  field: string;
  messages: string[];
}

export interface EventErrorDTO {
  statusCode: number;
  message: string;
  errors: EventFieldError[];
}
