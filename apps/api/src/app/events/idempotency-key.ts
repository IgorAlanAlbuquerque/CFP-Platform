import { BadRequestException } from '@nestjs/common';

/** Limits the size, since the keys are kept in memory. */
const KEY_PATTERN = /^[\w-]{16,64}$/;

/** The key is optional, but must be well formed when sent. */
export function parseIdempotencyKey(
  value: string | undefined,
): string | undefined {
  if (value !== undefined && !KEY_PATTERN.test(value)) {
    throw new BadRequestException('Chave de idempotência inválida.');
  }
  return value;
}
