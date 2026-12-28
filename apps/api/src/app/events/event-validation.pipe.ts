import {
  BadRequestException,
  HttpStatus,
  Injectable,
  ValidationPipe,
} from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import type { EventErrorDTO, EventFieldError } from 'shared-types';

/** Key class-validator uses when `forbidNonWhitelisted` refuses a property. */
const UNEXPECTED_PROPERTY = 'whitelistValidation';

function toFieldError({
  property,
  constraints = {},
}: ValidationError): EventFieldError {
  return {
    field: property,
    messages: Object.entries(constraints).map(([constraint, message]) =>
      constraint === UNEXPECTED_PROPERTY ? 'Este campo não é aceito.' : message
    ),
  };
}

function toException(errors: ValidationError[]): BadRequestException {
  const body: EventErrorDTO = {
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Dados do evento inválidos.',
    // A body that is not an object fails as a whole, without a property.
    errors: errors
      .filter(({ property }) => property !== undefined)
      .map(toFieldError),
  };
  return new BadRequestException(body);
}

@Injectable()
export class EventValidationPipe extends ValidationPipe {
  constructor() {
    super({
      whitelist: true,
      forbidNonWhitelisted: true,
      // Nest turns this off by default.
      forbidUnknownValues: true,
      transform: true,
      exceptionFactory: toException,
    });
  }
}
