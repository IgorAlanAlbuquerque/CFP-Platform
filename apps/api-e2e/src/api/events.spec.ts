import axios from 'axios';
import type { EventDTO, EventErrorDTO } from 'shared-types';

const valid: EventDTO = {
  nome: 'Centro de Convenções',
  endereco: 'Rua das Flores, 100',
  capacidade: 500,
  data: '2026-12-31',
};

const post = (body: unknown) =>
  axios.post('/api/events', body, { validateStatus: () => true });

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
});

describe('GET /api/events', () => {
  it('lists the events kept in memory', async () => {
    await post(valid);

    const response = await axios.get('/api/events', {
      validateStatus: () => true,
    });

    expect(response.status).toBe(200);
    expect(response.data).toContainEqual(valid);
  });
});
