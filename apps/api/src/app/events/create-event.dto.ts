import { Transform } from 'class-transformer';
import {
  Matches,
  Validate,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';
import {
  EVENT_CAPACITY,
  EVENT_RULES,
  isValidEventCapacity,
  isValidEventDate,
  trimEventText,
  type EventDTO,
} from 'shared-types';

/** Leaves other types untouched, so validation can reject them. */
const TrimText = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? trimEventText(value) : value
  );

@ValidatorConstraint({ name: 'isEventCapacity', async: false })
class IsEventCapacityConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return isValidEventCapacity(value);
  }

  defaultMessage(): string {
    return EVENT_CAPACITY.message;
  }
}

@ValidatorConstraint({ name: 'isEventDate', async: false })
class IsEventDateConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isValidEventDate(trimEventText(value));
  }

  defaultMessage(): string {
    return EVENT_RULES.data.message;
  }
}

const { nome, endereco } = EVENT_RULES;

export class CreateEventDto implements EventDTO {
  @TrimText()
  @Matches(nome.pattern, { message: nome.message })
  nome: string;

  @TrimText()
  @Matches(endereco.pattern, { message: endereco.message })
  endereco: string;

  @Validate(IsEventCapacityConstraint)
  capacidade: number;

  @TrimText()
  @Validate(IsEventDateConstraint)
  data: string;
}
