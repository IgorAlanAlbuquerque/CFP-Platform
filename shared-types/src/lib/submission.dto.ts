import type { SpeakerDTO } from './speaker.dto';

/** What a speaker sends. The API assigns the `id`. */
export type NewSpeakerDTO = Omit<SpeakerDTO, 'id'>;

/** What the API returns for an accepted submission. Carries no personal data. */
export type SubmissionReceiptDTO = Pick<SpeakerDTO, 'id'>;

/** A submission as listed publicly. The email is left out on purpose. */
export type SubmissionSummaryDTO = Pick<
  SpeakerDTO,
  'id' | 'name' | 'talkTitle' | 'isGDE'
>;

export interface SubmissionFieldError {
  field: string;
  messages: string[];
}

export interface SubmissionErrorDTO {
  statusCode: number;
  message: string;
  errors: SubmissionFieldError[];
}
