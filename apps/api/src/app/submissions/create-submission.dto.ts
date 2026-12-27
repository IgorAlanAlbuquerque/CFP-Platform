import { Transform } from 'class-transformer';
import { IsBoolean, Matches } from 'class-validator';
import {
  type NewSpeakerDTO,
  SUBMISSION_RULES,
  trimSubmissionText,
} from 'shared-types';

/** Leaves other types untouched, so validation can reject them. */
const TrimText = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? trimSubmissionText(value) : value
  );

const { name, email, talkTitle } = SUBMISSION_RULES;

export class CreateSubmissionDto implements NewSpeakerDTO {
  @TrimText()
  @Matches(name.pattern, { message: name.message })
  name: string;

  @TrimText()
  @Matches(email.pattern, { message: email.message })
  email: string;

  @TrimText()
  @Matches(talkTitle.pattern, { message: talkTitle.message })
  talkTitle: string;

  @IsBoolean({ message: 'Informe se você é GDE com verdadeiro ou falso.' })
  isGDE: boolean;
}
