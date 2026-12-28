import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import axios, { type AxiosInstance } from 'axios';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  EVENT_CAPACITY,
  EVENT_RULES,
  IDEMPOTENCY_KEY_HEADER,
} from 'shared-types';
import { AppModule } from '../app.module';

const valid = {
  nome: 'Centro de Convenções',
  endereco: 'Rua das Flores, 100',
  capacidade: 500,
  data: '2026-12-31',
};

const without = (field: keyof typeof valid) => {
  const body: Partial<typeof valid> = { ...valid };
  delete body[field];
  return body;
};

describe('/api/events', () => {
  const originalPath = process.env.CFP_DATABASE_PATH;
  let folder: string;
  let app: INestApplication;
  let http: AxiosInstance;

  const post = (body?: unknown, key?: string) =>
    http.post('/events', body, {
      headers: key === undefined ? {} : { [IDEMPOTENCY_KEY_HEADER]: key },
    });

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), 'cfp-events-'));
    process.env.CFP_DATABASE_PATH = join(folder, 'cfp.sqlite');
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
    http = axios.create({
      baseURL: `http://127.0.0.1:${app.getHttpServer().address().port}/api`,
      validateStatus: () => true,
    });
  });

  afterEach(async () => {
    await app?.close();
    if (originalPath === undefined) {
      delete process.env.CFP_DATABASE_PATH;
    } else {
      process.env.CFP_DATABASE_PATH = originalPath;
    }
    rmSync(folder, { recursive: true, force: true });
  });

  it('returns 201 with the trimmed event and keeps it in memory', async () => {
    const response = await post({
      ...valid,
      nome: '  Centro de Convenções ',
      endereco: ' Rua das Flores, 100\t',
      data: ' 2026-12-31\n',
    });

    expect(response.status).toBe(201);
    expect(response.data).toEqual(valid);

    const listed = await http.get('/events');
    expect(listed.status).toBe(200);
    expect(listed.data).toEqual([valid]);
  });

  it('registers a retry with the same key only once', async () => {
    const first = await post(valid, 'attempt-key-0001');
    const retry = await post(valid, 'attempt-key-0001');

    expect(retry.status).toBe(first.status);
    expect(retry.data).toEqual(first.data);
    expect((await http.get('/events')).data).toEqual([valid]);
  });

  it('registers equal events sent with different keys or none', async () => {
    await post(valid, 'attempt-key-0001');
    await post(valid, 'attempt-key-0002');
    await post(valid);

    expect((await http.get('/events')).data).toEqual([valid, valid, valid]);
  });

  it('rejects a key reused with other data with 409', async () => {
    await post(valid, 'attempt-key-0001');
    const response = await post(
      { ...valid, capacidade: 10 },
      'attempt-key-0001',
    );

    expect(response.status).toBe(409);
    expect((await http.get('/events')).data).toEqual([valid]);
  });

  it.each(['', 'short', 'a'.repeat(65), 'has spaces in the key'])(
    'rejects the malformed key "%s" with 400',
    async (key) => {
      const response = await post(valid, key);

      expect(response.status).toBe(400);
      expect((await http.get('/events')).data).toEqual([]);
    },
  );

  const allFields = ['capacidade', 'data', 'endereco', 'nome'];

  it.each<[string, unknown, string[]]>([
    ['missing nome', without('nome'), ['nome']],
    ['missing endereco', without('endereco'), ['endereco']],
    ['missing capacidade', without('capacidade'), ['capacidade']],
    ['missing data', without('data'), ['data']],
    ['null nome', { ...valid, nome: null }, ['nome']],
    ['null endereco', { ...valid, endereco: null }, ['endereco']],
    ['null capacidade', { ...valid, capacidade: null }, ['capacidade']],
    ['null data', { ...valid, data: null }, ['data']],
    ['empty nome', { ...valid, nome: '' }, ['nome']],
    ['blank endereco', { ...valid, endereco: '   ' }, ['endereco']],
    ['short nome', { ...valid, nome: 'A' }, ['nome']],
    ['long nome', { ...valid, nome: 'a'.repeat(101) }, ['nome']],
    ['short endereco', { ...valid, endereco: 'A' }, ['endereco']],
    ['long endereco', { ...valid, endereco: 'a'.repeat(201) }, ['endereco']],
    ['numeric nome', { ...valid, nome: 123 }, ['nome']],
    ['capacity "500"', { ...valid, capacidade: '500' }, ['capacidade']],
    ['capacity zero', { ...valid, capacidade: 0 }, ['capacidade']],
    ['capacity negative', { ...valid, capacidade: -1 }, ['capacidade']],
    ['capacity fractional', { ...valid, capacidade: 1.5 }, ['capacidade']],
    ['capacity too large', { ...valid, capacidade: 1_000_001 }, ['capacidade']],
    ['invalid date', { ...valid, data: '31/12/2026' }, ['data']],
    ['impossible date', { ...valid, data: '2026-02-30' }, ['data']],
    ['id sent by the client', { ...valid, id: 'escolhido' }, ['id']],
    ['unexpected property', { ...valid, extra: true }, ['extra']],
    [
      'several problems',
      { ...valid, nome: '', endereco: 'A', capacidade: 0, data: 'x' },
      ['capacidade', 'data', 'endereco', 'nome'],
    ],
    ['missing body', undefined, allFields],
    ['empty object', {}, allFields],
  ])('rejects %s with 400', async (_case, body, fields) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(response.data).toEqual({
      statusCode: 400,
      message: 'Dados do evento inválidos.',
      errors: expect.any(Array),
    });
    const errors: { field: string; messages: string[] }[] =
      response.data.errors;
    expect(errors.map(({ field }) => field).sort()).toEqual(fields);
    for (const { messages } of errors) {
      expect(messages).toEqual([expect.any(String)]);
    }

    expect((await http.get('/events')).data).toEqual([]);
  });

  it('explains each field in Portuguese', async () => {
    const response = await post({
      nome: 'Z',
      endereco: 'A',
      capacidade: 0,
      data: 'invalida',
    });

    expect(response.data.errors).toEqual(
      expect.arrayContaining([
        { field: 'nome', messages: [EVENT_RULES.nome.message] },
        { field: 'endereco', messages: [EVENT_RULES.endereco.message] },
        { field: 'capacidade', messages: [EVENT_CAPACITY.message] },
        { field: 'data', messages: [EVENT_RULES.data.message] },
      ]),
    );
  });

  it.each([
    ['an empty array', []],
    ['an array of events', [valid]],
  ])('rejects %s with 400', async (_case, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(response.data).toEqual({
      statusCode: 400,
      message: 'Dados do evento inválidos.',
      errors: expect.any(Array),
    });
    expect((await http.get('/events')).data).toEqual([]);
  });
});
