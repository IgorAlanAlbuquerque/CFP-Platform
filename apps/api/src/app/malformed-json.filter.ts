import {
  type ArgumentsHost,
  BadRequestException,
  Catch,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { SubmissionErrorDTO } from 'shared-types';

/**
 * The parser's message quotes part of the body, which may hold personal data.
 * Must be global: the body is parsed before any controller is reached.
 */
@Catch(BadRequestException)
export class MalformedJsonFilter extends BaseExceptionFilter {
  override catch(exception: BadRequestException, host: ArgumentsHost): void {
    // Nest keeps the body parser's error as the cause.
    if (!(exception.cause instanceof SyntaxError)) {
      super.catch(exception, host);
      return;
    }
    const body: SubmissionErrorDTO = {
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'O corpo da requisição não é um JSON válido.',
      errors: [],
    };
    super.catch(new BadRequestException(body), host);
  }
}
