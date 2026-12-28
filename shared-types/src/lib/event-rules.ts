import type { EventDTO } from './event.dto';

export interface EventTextRule {
  /** Expects a value already passed through `trimEventText`. */
  readonly pattern: RegExp;
  /** Tells the person how to fix the field. */
  readonly message: string;
}

export type EventTextField = Exclude<keyof EventDTO, 'capacidade'>;

export const EVENT_CAPACITY = {
  min: 1,
  max: 1_000_000,
  message: 'Informe uma capacidade inteira entre 1 e 1.000.000 de pessoas.',
} as const;

export function trimEventText(value: string): string {
  return value.trim();
}

/**
 * Applied by both the API and the page, so they never disagree.
 * The `u` flag makes the limits count Unicode code points.
 */
export const EVENT_RULES: Readonly<Record<EventTextField, EventTextRule>> = {
  nome: {
    pattern: /^.{2,100}$/u,
    message: 'Informe o nome do evento, com 2 a 100 caracteres.',
  },
  endereco: {
    pattern: /^.{2,200}$/u,
    message: 'Informe o endereço do evento, com 2 a 200 caracteres.',
  },
  data: {
    // Calendar validity is checked separately by `isValidEventDate`.
    pattern: /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/,
    message: 'Informe uma data válida no formato AAAA-MM-DD.',
  },
};

/** Checks the format and whether the calendar date actually exists. */
export function isValidEventDate(value: string): boolean {
  if (!EVENT_RULES.data.pattern.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  // Unlike `Date.UTC`, `setUTCFullYear` does not turn years 0-99 into 1900-1999.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    year > 0 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isValidEventCapacity(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= EVENT_CAPACITY.min &&
    value <= EVENT_CAPACITY.max
  );
}
