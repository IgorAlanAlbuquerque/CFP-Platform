import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import axios, { type AxiosInstance } from 'axios';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { inspect } from 'node:util';
import { SUBMISSION_RULES } from 'shared-types';
import { AppModule } from '../app.module';

const valid = {
  name: 'Ana Souza',
  email: 'ana@example.com',
  talkTitle: 'Signals na prática',
  isGDE: false,
};

const without = (field: keyof typeof valid) => {
  const body: Partial<typeof valid> = { ...valid };
  delete body[field];
  return body;
};

describe('/api/submissions', () => {
  const originalPath = process.env.CFP_DATABASE_PATH;
  let folder: string;
  let databasePath: string;
  let app: INestApplication;
  let http: AxiosInstance;
  let logs: unknown[][];

  const withDatabase = <T>(use: (database: DatabaseSync) => T): T => {
    const database = new DatabaseSync(databasePath);
    try {
      return use(database);
    } finally {
      database.close();
    }
  };

  const rows = () =>
    withDatabase((database) =>
      database
        .prepare('SELECT * FROM submissions')
        .all()
        .map((row) => ({ ...row }))
    );

  const post = (body?: unknown) => http.post('/submissions', body);

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), 'cfp-controller-'));
    databasePath = join(folder, 'cfp.sqlite');
    process.env.CFP_DATABASE_PATH = databasePath;

    logs = [];
    const record = (...args: unknown[]) => void logs.push(args);
    app = await NestFactory.create(AppModule, {
      logger: { log: record, warn: record, error: record, fatal: record },
    });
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

  it('returns 201 with only the id and stores one trimmed submission', async () => {
    const response = await post({
      name: '  Ana Souza ',
      email: ' ana@example.com\t',
      talkTitle: ' Signals na prática\n',
      isGDE: true,
    });

    expect(response.status).toBe(201);
    expect(response.data).toEqual({ id: expect.any(String) });
    expect(rows()).toEqual([
      {
        id: response.data.id,
        name: 'Ana Souza',
        email: 'ana@example.com',
        talk_title: 'Signals na prática',
        is_gde: 1,
      },
    ]);
  });

  const allFields = ['email', 'isGDE', 'name', 'talkTitle'];

  it.each<[string, unknown, string[]]>([
    ['missing name', without('name'), ['name']],
    ['missing email', without('email'), ['email']],
    ['missing talkTitle', without('talkTitle'), ['talkTitle']],
    ['missing isGDE', without('isGDE'), ['isGDE']],
    ['null name', { ...valid, name: null }, ['name']],
    ['null email', { ...valid, email: null }, ['email']],
    ['null talkTitle', { ...valid, talkTitle: null }, ['talkTitle']],
    ['null isGDE', { ...valid, isGDE: null }, ['isGDE']],
    ['empty name', { ...valid, name: '' }, ['name']],
    ['blank name', { ...valid, name: ' \t ' }, ['name']],
    ['blank email', { ...valid, email: '   ' }, ['email']],
    ['blank talkTitle', { ...valid, talkTitle: '        ' }, ['talkTitle']],
    ['short name', { ...valid, name: 'A' }, ['name']],
    ['long name', { ...valid, name: 'a'.repeat(101) }, ['name']],
    ['short talkTitle', { ...valid, talkTitle: 'abcd' }, ['talkTitle']],
    ['long talkTitle', { ...valid, talkTitle: 'a'.repeat(151) }, ['talkTitle']],
    ['invalid email', { ...valid, email: 'ana@invalido' }, ['email']],
    ['numeric name', { ...valid, name: 12345 }, ['name']],
    ['array as email', { ...valid, email: ['ana@example.com'] }, ['email']],
    ['object as talkTitle', { ...valid, talkTitle: { a: 1 } }, ['talkTitle']],
    ['isGDE "true"', { ...valid, isGDE: 'true' }, ['isGDE']],
    ['isGDE 1', { ...valid, isGDE: 1 }, ['isGDE']],
    ['id sent by the client', { ...valid, id: 'escolhido' }, ['id']],
    ['unexpected property', { ...valid, bio: 'segredo' }, ['bio']],
    ['several problems', { ...valid, name: '', id: 'x' }, ['id', 'name']],
    ['missing body', undefined, allFields],
    ['empty object', {}, allFields],
  ])('rejects %s with 400', async (_case, body, fields) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(response.data).toEqual({
      statusCode: 400,
      message: 'Dados da submissão inválidos.',
      errors: expect.any(Array),
    });
    const errors: { field: string; messages: string[] }[] =
      response.data.errors;
    expect(errors.map(({ field }) => field).sort()).toEqual(fields);
    for (const { messages } of errors) {
      expect(messages).toEqual([expect.any(String)]);
    }
    expect(rows()).toEqual([]);
  });

  it.each([
    ['an empty array', []],
    ['an array of submissions', [valid]],
  ])('rejects %s with 400', async (_case, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(response.data).toEqual({
      statusCode: 400,
      message: 'Dados da submissão inválidos.',
      // The contract does not say which fields are listed for a non-object.
      errors: expect.any(Array),
    });
    expect(rows()).toEqual([]);
  });

  it.each([
    ['truncated', '{"name": "Ana Souza", "email": "ana@exam'],
    ['with an unquoted value', '{"name":"Ana Souza","email":ana@example.com}'],
  ])('rejects malformed JSON %s without repeating it', async (_case, body) => {
    const response = await http.post('/submissions', body, {
      headers: { 'content-type': 'application/json' },
      transformRequest: (data) => data,
    });

    expect(response.status).toBe(400);
    expect(response.data).toEqual({
      statusCode: 400,
      message: 'O corpo da requisição não é um JSON válido.',
      errors: [],
    });
    expect(inspect(logs, { depth: null })).not.toMatch(/Ana Souza|ana@/);
    expect(rows()).toEqual([]);
  });

  it('explains each field in Portuguese without repeating the values', async () => {
    const response = await post({
      name: 'Z',
      email: 'valor-recebido',
      talkTitle: 'xyzw',
      isGDE: 'talvez',
      bio: 'segredo',
    });

    expect(response.data.errors).toHaveLength(5);
    expect(response.data.errors).toEqual(
      expect.arrayContaining([
        { field: 'name', messages: [SUBMISSION_RULES.name.message] },
        { field: 'email', messages: [SUBMISSION_RULES.email.message] },
        { field: 'talkTitle', messages: [SUBMISSION_RULES.talkTitle.message] },
        {
          field: 'isGDE',
          messages: ['Informe se você é GDE com verdadeiro ou falso.'],
        },
        { field: 'bio', messages: ['Este campo não é aceito.'] },
      ])
    );
    expect(JSON.stringify(response.data)).not.toMatch(
      /valor-recebido|xyzw|talvez|segredo/
    );
  });

  it('returns a generic 500 and logs no personal data when saving fails', async () => {
    // The worst case: a database error whose message carries the submission.
    withDatabase((database) =>
      database.exec(`
        CREATE TRIGGER fail_insert BEFORE INSERT ON submissions
        BEGIN
          SELECT RAISE(ABORT, NEW.name || NEW.email || NEW.talk_title);
        END
      `)
    );
    logs.length = 0;

    const response = await post(valid);

    expect(response.status).toBe(500);
    expect(response.data).toEqual({
      statusCode: 500,
      message: 'Internal server error',
    });
    const logged = inspect(logs, { depth: null });
    expect(logged).toContain('Falha ao gravar a submissão');
    for (const value of [valid.name, valid.email, valid.talkTitle]) {
      expect(logged).not.toContain(value);
    }
    expect(rows()).toEqual([]);
  });

  describe('GET', () => {
    const get = () => http.get('/submissions');

    it('returns an empty list when there are no submissions', async () => {
      const response = await get();

      expect(response.status).toBe(200);
      expect(response.data).toEqual([]);
    });

    it('returns the newest first, without emails and changing nothing', async () => {
      const first = await post(valid);
      const second = await post({
        ...valid,
        name: 'João Lima',
        email: 'joao@example.com',
        isGDE: true,
      });
      const before = rows();

      const response = await get();

      expect(response.status).toBe(200);
      expect(response.data).toEqual([
        {
          id: second.data.id,
          name: 'João Lima',
          talkTitle: 'Signals na prática',
          isGDE: true,
        },
        {
          id: first.data.id,
          name: 'Ana Souza',
          talkTitle: 'Signals na prática',
          isGDE: false,
        },
      ]);
      expect(JSON.stringify(response.data)).not.toContain('@');
      expect(rows()).toEqual(before);
    });

    it('returns a generic 500 and logs no personal data when reading fails', async () => {
      await post(valid);
      withDatabase((database) =>
        database.exec('ALTER TABLE submissions RENAME TO unavailable')
      );
      logs.length = 0;

      const response = await get();

      expect(response.status).toBe(500);
      expect(response.data).toEqual({
        statusCode: 500,
        message: 'Internal server error',
      });
      const logged = inspect(logs, { depth: null });
      expect(logged).toContain('Falha ao consultar as submissões');
      for (const value of [valid.name, valid.email, valid.talkTitle]) {
        expect(logged).not.toContain(value);
      }
    });
  });
});
