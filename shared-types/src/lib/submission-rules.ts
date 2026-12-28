import type { NewSpeakerDTO } from './submission.dto';

export interface SubmissionTextRule {
  /** Expects a value already passed through `trimSubmissionText`. */
  readonly pattern: RegExp;
  /** Tells the speaker how to fix the field. */
  readonly message: string;
}

export type SubmissionTextField = Exclude<keyof NewSpeakerDTO, 'isGDE'>;

export function trimSubmissionText(value: string): string {
  return value.trim();
}

/**
 * Applied by both the API and the page, so they never disagree.
 * The `u` flag makes the limits count Unicode code points.
 */
export const SUBMISSION_RULES: Readonly<
  Record<SubmissionTextField, SubmissionTextRule>
> = {
  name: {
    pattern: /^.{2,100}$/u,
    message: 'Informe seu nome, com 2 a 100 caracteres.',
  },
  email: {
    pattern: /^(?=.{1,254}$)[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u,
    message: 'Informe um e-mail válido, com até 254 caracteres.',
  },
  talkTitle: {
    pattern: /^.{5,150}$/u,
    message: 'Informe o título da palestra, com 5 a 150 caracteres.',
  },
};
