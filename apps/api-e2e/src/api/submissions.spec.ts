import axios from 'axios';
import type { SubmissionErrorDTO } from 'shared-types';

const valid = {
  name: 'Ana Souza',
  email: 'ana@example.com',
  talkTitle: 'Signals na prática',
  isGDE: false,
};

const post = (body: unknown) =>
  axios.post('/api/submissions', body, { validateStatus: () => true });

describe('POST /api/submissions', () => {
  it('accepts a valid submission and returns only its id', async () => {
    const response = await post(valid);

    expect(response.status).toBe(201);
    expect(response.data).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/),
    });
  });

  it('rejects an invalid email with the shared error format', async () => {
    const response = await post({ ...valid, email: 'ana@' });

    const expected: SubmissionErrorDTO = {
      statusCode: 400,
      message: 'Dados da submissão inválidos.',
      errors: [
        {
          field: 'email',
          messages: ['Informe um e-mail válido, com até 254 caracteres.'],
        },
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
