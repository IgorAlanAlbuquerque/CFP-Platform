import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { NewSpeakerDTO } from 'shared-types';

const DEFAULT_DATABASE_PATH = 'data/cfp.sqlite';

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
      // Nest logs this error, and the original message may carry the
      // submission: keep only the numeric SQLite code.
      const { errcode } = error as { errcode?: number };
      // eslint-disable-next-line preserve-caught-error -- a `cause` would be logged too, with any personal data it carries
      throw new Error(
        `Falha ao gravar a submissão (SQLite: ${errcode ?? 'desconhecido'}).`
      );
    }
    return id;
  }

  onModuleDestroy(): void {
    if (this.database.isOpen) {
      this.database.close();
    }
  }
}
