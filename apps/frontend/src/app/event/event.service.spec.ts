import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { IDEMPOTENCY_KEY_HEADER, type EventDTO } from 'shared-types';
import { EventResult, EventService } from './event.service';

const EVENT: EventDTO = {
  nome: 'Centro de Convenções',
  endereco: 'Rua das Flores, 100',
  capacidade: 500,
  data: '2026-12-31',
};

describe('EventService', () => {
  let http: HttpTestingController;
  let results: EventResult[];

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

  function send(event: EventDTO = EVENT) {
    TestBed.inject(EventService)
      .create(event)
      .subscribe((result) => results.push(result));
    return http.expectOne('/api/events');
  }

  it('should post the trimmed event and return it', () => {
    const request = send({
      nome: ' Centro de Convenções ',
      endereco: ' Rua das Flores, 100 ',
      capacidade: 500,
      data: ' 2026-12-31 ',
    });

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(EVENT);

    request.flush(EVENT, { status: 201, statusText: 'Created' });
    expect(results).toEqual([{ kind: 'accepted', event: EVENT }]);
  });

  it('should return the field errors of a 400', () => {
    const errors = [{ field: 'nome', messages: ['Nome recusado.'] }];
    send().flush(
      { statusCode: 400, message: 'Dados do evento inválidos.', errors },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(results).toEqual([{ kind: 'rejected', errors }]);
  });

  it.each([
    ['no errors', { statusCode: 400, message: 'Bad Request' }],
    ['malformed errors', { errors: [null, { field: 'nome' }] }],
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

  describe('idempotency key', () => {
    /** Sends the event, answers it and returns the key that was used. */
    function keyOf(outcome: 'success' | 'failure', event = EVENT) {
      const request = send(event);
      if (outcome === 'success') {
        request.flush(event, { status: 201, statusText: 'Created' });
      } else {
        request.error(new ProgressEvent('error'));
      }
      return request.request.headers.get(IDEMPOTENCY_KEY_HEADER);
    }

    it('should repeat the key when retrying the same event', () => {
      const key = keyOf('failure');

      expect(key).toMatch(/^[0-9a-f]{32}$/);
      expect(keyOf('success')).toBe(key);
    });

    it('should change the key when the data changes', () => {
      const key = keyOf('failure');

      expect(keyOf('success', { ...EVENT, capacidade: 10 })).not.toBe(key);
    });

    it('should change the key after a confirmation', () => {
      const key = keyOf('success');

      expect(keyOf('success')).not.toBe(key);
    });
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
