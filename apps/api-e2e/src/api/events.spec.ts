import axios from 'axios';
import { randomUUID } from 'node:crypto';
import {
  IDEMPOTENCY_KEY_HEADER,
  type EventDTO,
  type EventErrorDTO,
} from 'shared-types';

const valid: EventDTO = {
  nome: 'Centro de Convenções',
  endereco: 'Rua das Flores, 100',
  capacidade: 500,
  data: '2026-12-31',
};

const post = (body: unknown, headers = {}) =>
  axios.post('/api/events', body, { headers, validateStatus: () => true });

/** The API is shared by the tests, so each one looks only for its own event. */
const uniqueEvent = (): EventDTO => ({
  ...valid,
  nome: `Evento ${randomUUID()}`,
});

async function listed({ nome }: EventDTO): Promise<EventDTO[]> {
  const response = await axios.get<EventDTO[]>('/api/events');
  expect(response.status).toBe(200);
  return response.data.filter((event) => event.nome === nome);
}

describe('POST /api/events', () => {
  it('accepts a valid event and returns it', async () => {
    const response = await post(valid);

    expect(response.status).toBe(201);
    expect(response.data).toEqual(valid);
  });

  it('rejects invalid data with the shared error format', async () => {
    const response = await post({
      ...valid,
      nome: '',
      capacidade: 0,
      data: 'invalida',
    });

    const expected: EventErrorDTO = {
      statusCode: 400,
      message: 'Dados do evento inválidos.',
      errors: [
        { field: 'nome', messages: [expect.any(String)] },
        { field: 'capacidade', messages: [expect.any(String)] },
        { field: 'data', messages: [expect.any(String)] },
      ],
    };
    expect(response.status).toBe(400);
    expect(response.data).toEqual(expected);
  });

  it('rejects an unexpected property', async () => {
    const response = await post({ ...valid, id: 'escolhido' });

    expect(response.status).toBe(400);
    expect(response.data.errors).toEqual([
      { field: 'id', messages: [expect.any(String)] },
    ]);
  });

  it('registers a retry with the same key only once', async () => {
    const event = uniqueEvent();
    const headers = { [IDEMPOTENCY_KEY_HEADER]: randomUUID() };

    expect((await post(event, headers)).status).toBe(201);
    expect((await post(event, headers)).status).toBe(201);
    expect(await listed(event)).toEqual([event]);

    const reused = await post({ ...event, capacidade: 10 }, headers);
    expect(reused.status).toBe(409);
  });
});

describe('GET /api/events', () => {
  it('lists the events kept in memory', async () => {
    const event = uniqueEvent();
    expect(await listed(event)).toEqual([]);

    await post(event);

    expect(await listed(event)).toEqual([event]);
  });
});
