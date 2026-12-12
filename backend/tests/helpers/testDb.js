import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase } from '../../src/db/database.js';

/**
 * Creates an isolated temporary file-backed SQLite database for integration tests.
 * Uses real disk storage rather than :memory: to match production behavior.
 *
 * @returns {{ db: import('node:sqlite').DatabaseSync, dbPath: string, cleanup: () => void }}
 */
export function createTestDb() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(tempDir, 'test.db');
  const db = createDatabase(dbPath);

  const cleanup = () => {
    try {
      db.close();
    } catch {
      // Already closed
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  };

  return { db, dbPath, cleanup };
}
