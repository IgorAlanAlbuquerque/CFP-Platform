import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { NewSpeakerDTO } from 'shared-types';
import { SubmissionResult, SubmissionService } from './submission.service';

const PROPOSAL: NewSpeakerDTO = {
  name: 'Ana Souza',
  email: 'ana@example.com',
  talkTitle: 'Signals na prática',
  isGDE: true,
};

describe('SubmissionService', () => {
  let http: HttpTestingController;
  let results: SubmissionResult[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    results = [];
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  function send(proposal: NewSpeakerDTO = PROPOSAL) {
    TestBed.inject(SubmissionService)
      .submit(proposal)
      .subscribe((result) => results.push(result));
    return http.expectOne('/api/submissions');
  }

  it('should post the trimmed proposal and return the id', () => {
    const request = send({
      name: '  Ana Souza ',
      email: ' ana@example.com ',
      talkTitle: ' Signals na prática  ',
      isGDE: true,
    });

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(PROPOSAL);

    request.flush({ id: 'abc-123' }, { status: 201, statusText: 'Created' });
    expect(results).toEqual([{ kind: 'accepted', id: 'abc-123' }]);
  });

  it('should return the field errors of a 400', () => {
    const errors = [{ field: 'email', messages: ['E-mail recusado.'] }];
    send().flush(
      { statusCode: 400, message: 'Dados da submissão inválidos.', errors },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(results).toEqual([{ kind: 'rejected', errors }]);
  });

  it.each([
    ['no errors', { statusCode: 400, message: 'Bad Request' }],
    ['malformed errors', { errors: [null, { field: 'name' }] }],
    ['no body', null],
  ])('should return a rejection for a 400 with %s', (_case, body) => {
    send().flush(body, { status: 400, statusText: 'Bad Request' });

    expect(results).toEqual([{ kind: 'rejected', errors: [] }]);
  });

  it('should report a 500 as unavailable', () => {
    send().flush(
      { statusCode: 500, message: 'Internal server error' },
      { status: 500, statusText: 'Internal Server Error' },
    );

    expect(results).toEqual([{ kind: 'unavailable' }]);
  });

  it('should report a network failure as unavailable', () => {
    send().error(new ProgressEvent('error'));

    expect(results).toEqual([{ kind: 'unavailable' }]);
  });

  it('should give up after 15 seconds', () => {
    vi.useFakeTimers();
    const request = send();

    vi.advanceTimersByTime(14_999);
    expect(results).toEqual([]);

    vi.advanceTimersByTime(1);
    expect(results).toEqual([{ kind: 'unavailable' }]);
    expect(request.cancelled).toBe(true);
  });
});
