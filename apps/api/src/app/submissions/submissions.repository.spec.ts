import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { NewSpeakerDTO } from 'shared-types';
import { SubmissionsRepository } from './submissions.repository';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const submission: NewSpeakerDTO = {
  name: 'Ana Souza',
  email: 'ana@example.com',
  talkTitle: 'Signals na prática',
  isGDE: false,
};

describe('SubmissionsRepository', () => {
  const originalPath = process.env.CFP_DATABASE_PATH;
  let folder: string;
  let databasePath: string;
  let repository: SubmissionsRepository;

  const rows = () => {
    const database = new DatabaseSync(databasePath, { readOnly: true });
    try {
      return database
        .prepare('SELECT * FROM submissions')
        .all()
        .map((row) => ({ ...row }));
    } finally {
      database.close();
    }
  };

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'cfp-repository-'));
    // The subfolder does not exist: the repository has to create it.
    databasePath = join(folder, 'nested', 'cfp.sqlite');
    process.env.CFP_DATABASE_PATH = databasePath;
    repository = new SubmissionsRepository();
  });

  afterEach(() => {
    repository.onModuleDestroy();
    if (originalPath === undefined) {
      delete process.env.CFP_DATABASE_PATH;
    } else {
      process.env.CFP_DATABASE_PATH = originalPath;
    }
    rmSync(folder, { recursive: true, force: true });
  });

  it('stores every field under a generated UUID', () => {
    const id = repository.create(submission);

    expect(id).toMatch(UUID);
    expect(rows()).toEqual([
      {
        id,
        name: 'Ana Souza',
        email: 'ana@example.com',
        talk_title: 'Signals na prática',
        is_gde: 0,
      },
    ]);
  });

  it('keeps the data and the id after closing and reopening', () => {
    const id = repository.create(submission);
    const before = rows();

    repository.onModuleDestroy();
    repository = new SubmissionsRepository();

    expect(rows()).toEqual(before);
    expect(rows()).toEqual([expect.objectContaining({ id })]);
  });

  it.each([
    [true, 1],
    [false, 0],
  ])('stores isGDE %s as %i', (isGDE, stored) => {
    repository.create({ ...submission, isGDE });

    expect(rows()).toEqual([expect.objectContaining({ is_gde: stored })]);
  });

  it('accepts several submissions with the same email', () => {
    const first = repository.create(submission);
    const second = repository.create({
      ...submission,
      talkTitle: 'Outra palestra',
    });

    expect(first).not.toBe(second);
    expect(rows()).toHaveLength(2);
  });

  it('stores quotes and SQL literally', () => {
    const name = `Ana "D'Ávila"`;
    const talkTitle = `'); DROP TABLE submissions; --`;

    repository.create({ ...submission, name, talkTitle });

    expect(rows()).toEqual([
      expect.objectContaining({ name, talk_title: talkTitle }),
    ]);
  });

  describe('findAll', () => {
    it('returns an empty list when there are no submissions', () => {
      expect(repository.findAll()).toEqual([]);
    });

    it('lists the newest first, also after closing and reopening', () => {
      const titles = ['Primeira', 'Segunda', 'Terceira'];
      const ids = titles.map((talkTitle) =>
        repository.create({ ...submission, talkTitle })
      );
      const listed = () =>
        repository.findAll().map(({ id, talkTitle }) => [id, talkTitle]);
      const expected = [
        [ids[2], 'Terceira'],
        [ids[1], 'Segunda'],
        [ids[0], 'Primeira'],
      ];

      expect(listed()).toEqual(expected);

      repository.onModuleDestroy();
      repository = new SubmissionsRepository();
      expect(listed()).toEqual(expected);
    });

    it.each([true, false])('returns only public data, with isGDE %s', (isGDE) => {
      const id = repository.create({ ...submission, isGDE });

      expect(repository.findAll()).toStrictEqual([
        { id, name: 'Ana Souza', talkTitle: 'Signals na prática', isGDE },
      ]);
    });

    it('keeps submissions with identical data apart', () => {
      const first = repository.create(submission);
      const second = repository.create(submission);

      expect(repository.findAll().map(({ id }) => id)).toEqual([second, first]);
    });
  });
});
