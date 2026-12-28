import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { NewSpeakerDTO, SubmissionSummaryDTO } from 'shared-types';

const DEFAULT_DATABASE_PATH = 'data/cfp.sqlite';

/**
 * Nest logs whatever is thrown, and the original message may carry a
 * submission: keep only the numeric SQLite code.
 */
function toSafeError(message: string, error: unknown): Error {
  const { errcode } = error as { errcode?: number };
  return new Error(`${message} (SQLite: ${errcode ?? 'desconhecido'}).`);
}

@Injectable()
export class SubmissionsRepository implements OnModuleDestroy {
  private readonly database: DatabaseSync;

  constructor() {
    const path = process.env.CFP_DATABASE_PATH || DEFAULT_DATABASE_PATH;
    mkdirSync(dirname(path), { recursive: true });
    this.database = new DatabaseSync(path);
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        talk_title TEXT NOT NULL,
        is_gde INTEGER NOT NULL CHECK (is_gde IN (0, 1))
      ) STRICT
    `);
  }

  /** Returns the generated id only after the submission is stored. */
  create({ name, email, talkTitle, isGDE }: NewSpeakerDTO): string {
    const id = randomUUID();
    try {
      this.database
        .prepare(
          `INSERT INTO submissions (id, name, email, talk_title, is_gde)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(id, name, email, talkTitle, isGDE ? 1 : 0);
    } catch (error) {
      // eslint-disable-next-line preserve-caught-error -- a `cause` would be logged too, with any personal data it carries
      throw toSafeError('Falha ao gravar a submissão', error);
    }
    return id;
  }

  /** Newest first. The email is not even read from the database. */
  findAll(): SubmissionSummaryDTO[] {
    try {
      return this.database
        .prepare(
          `SELECT id, name, talk_title, is_gde
           FROM submissions
           ORDER BY rowid DESC`
        )
        .all()
        .map((row) => ({
          id: String(row['id']),
          name: String(row['name']),
          talkTitle: String(row['talk_title']),
          isGDE: row['is_gde'] === 1,
        }));
    } catch (error) {
      // eslint-disable-next-line preserve-caught-error -- a `cause` would be logged too, with any personal data it carries
      throw toSafeError('Falha ao consultar as submissões', error);
    }
  }

  onModuleDestroy(): void {
    if (this.database.isOpen) {
      this.database.close();
    }
  }
}
