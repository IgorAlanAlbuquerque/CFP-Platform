import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, timeout } from 'rxjs';
import {
  trimSubmissionText,
  type NewSpeakerDTO,
  type SubmissionFieldError,
  type SubmissionReceiptDTO,
} from 'shared-types';

const TIMEOUT_MS = 15_000;

export type SubmissionResult =
  | { kind: 'accepted'; id: string }
  | { kind: 'rejected'; errors: SubmissionFieldError[] }
  | { kind: 'unavailable' };

@Injectable({ providedIn: 'root' })
export class SubmissionService {
  private readonly http = inject(HttpClient);

  /** Never errors: every failure is one of the results. */
  submit(proposal: NewSpeakerDTO): Observable<SubmissionResult> {
    const body: NewSpeakerDTO = {
      name: trimSubmissionText(proposal.name),
      email: trimSubmissionText(proposal.email),
      talkTitle: trimSubmissionText(proposal.talkTitle),
      isGDE: proposal.isGDE,
    };

    return this.http.post<SubmissionReceiptDTO>('/api/submissions', body).pipe(
      timeout(TIMEOUT_MS),
      map(({ id }): SubmissionResult => ({ kind: 'accepted', id })),
      catchError((error: unknown) => of(toFailure(error))),
    );
  }
}

function toFailure(error: unknown): SubmissionResult {
  if (error instanceof HttpErrorResponse && error.status === 400) {
    return { kind: 'rejected', errors: readFieldErrors(error.error) };
  }
  return { kind: 'unavailable' };
}

/** A 400 raised before validation, such as malformed JSON, has no `errors`. */
function readFieldErrors(body: unknown): SubmissionFieldError[] {
  if (typeof body !== 'object' || body === null || !('errors' in body)) {
    return [];
  }
  return Array.isArray(body.errors) ? body.errors.filter(isFieldError) : [];
}

function isFieldError(value: unknown): value is SubmissionFieldError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    typeof value.field === 'string' &&
    'messages' in value &&
    Array.isArray(value.messages) &&
    value.messages.every((message) => typeof message === 'string')
  );
}
