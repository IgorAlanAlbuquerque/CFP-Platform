/** A place where an event takes place, as sent to and returned by the API. */
export interface EventDTO {
  nome: string;
  endereco: string;
  capacidade: number;
  /** ISO calendar date, in the `YYYY-MM-DD` format. */
  data: string;
}

export interface EventFieldError {
  field: string;
  messages: string[];
}

export interface EventErrorDTO {
  statusCode: number;
  message: string;
  errors: EventFieldError[];
}
