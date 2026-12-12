/**
 * Data-access layer for user accounts stored in SQLite.
 */
export class UserRepository {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Finds a user by email (case-insensitive).
   * @param {string} email
   */
  findByEmail(email) {
    return this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email);
  }

  /**
   * Finds a user by primary ID without exposing the password hash.
   * @param {number} id
   */
  findById(id) {
    return this.db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(id);
  }

  /**
   * Inserts a new user record and returns the created public user object.
   * @param {{ name: string, email: string, passwordHash: string, role?: string }} userData
   */
  create({ name, email, passwordHash, role = 'user' }) {
    const createdAt = new Date().toISOString();
    const result = this.db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(name, email, passwordHash, role, createdAt);

    return this.findById(Number(result.lastInsertRowid));
  }
}
