import { workspaceRoot } from '@nx/devkit';
import axios from 'axios';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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

describe('GET /api/submissions', () => {
  const get = () =>
    axios.get('/api/submissions', { validateStatus: () => true });

  it('lists new submissions first, without emails', async () => {
    const older = await post({ ...valid, talkTitle: 'Palestra anterior' });
    const newer = await post({ ...valid, isGDE: true });

    const response = await get();

    expect(response.status).toBe(200);
    expect(response.data.slice(0, 2)).toEqual([
      {
        id: newer.data.id,
        name: 'Ana Souza',
        talkTitle: 'Signals na prática',
        isGDE: true,
      },
      {
        id: older.data.id,
        name: 'Ana Souza',
        talkTitle: 'Palestra anterior',
        isGDE: false,
      },
    ]);
    expect(JSON.stringify(response.data)).not.toContain(valid.email);
  });

  it('returns a generic 500 while the database is locked, then recovers', async () => {
    // The API resolves the same path from the workspace root.
    const path = process.env.CFP_DATABASE_PATH || 'data/cfp.sqlite';
    const database = new DatabaseSync(resolve(workspaceRoot, path));
    try {
      database.exec('BEGIN EXCLUSIVE');
      const response = await get();

      expect(response.status).toBe(500);
      expect(response.data).toEqual({
        statusCode: 500,
        message: 'Internal server error',
      });
    } finally {
      // Closing also rolls the transaction back.
      database.close();
    }

    expect((await get()).status).toBe(200);
  });
});
