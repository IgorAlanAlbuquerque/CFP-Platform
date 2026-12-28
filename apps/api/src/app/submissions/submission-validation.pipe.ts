import {
  BadRequestException,
  HttpStatus,
  Injectable,
  ValidationPipe,
} from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import type { SubmissionErrorDTO, SubmissionFieldError } from 'shared-types';

/** Key class-validator uses when `forbidNonWhitelisted` refuses a property. */
const UNEXPECTED_PROPERTY = 'whitelistValidation';

function toFieldError({
  property,
  constraints = {},
}: ValidationError): SubmissionFieldError {
  return {
    field: property,
    messages: Object.entries(constraints).map(([constraint, message]) =>
      constraint === UNEXPECTED_PROPERTY ? 'Este campo não é aceito.' : message
    ),
  };
}

function toException(errors: ValidationError[]): BadRequestException {
  const body: SubmissionErrorDTO = {
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Dados da submissão inválidos.',
    // A body that is not an object fails as a whole, without a property.
    errors: errors.filter(({ property }) => property !== undefined).map(toFieldError),
  };
  return new BadRequestException(body);
}

@Injectable()
export class SubmissionValidationPipe extends ValidationPipe {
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
