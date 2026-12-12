import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/errorHandler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Formats a database user row into a safe public user payload.
 * @param {object} user
 */
function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}

/**
 * Business logic for user registration, authentication, and token issuance.
 */
export class AuthService {
  /**
   * @param {{ userRepository: import('../repositories/userRepository.js').UserRepository, jwtSecret: string, jwtExpiresIn?: string }} deps
   */
  constructor({ userRepository, jwtSecret, jwtExpiresIn = '24h' }) {
    this.userRepository = userRepository;
    this.jwtSecret = jwtSecret;
    this.jwtExpiresIn = jwtExpiresIn;
  }

  /**
   * Signs a JWT carrying the user's identity and role.
   * @param {{ id: number, email: string, role: string }} user
   */
  issueToken(user) {
    return jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      this.jwtSecret,
      { expiresIn: this.jwtExpiresIn }
    );
  }

  /**
   * Registers a new regular user account.
   * @param {{ name?: string, email?: string, password?: string }} input
   */
  async register({ name, email, password }) {
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!trimmedName) {
      throw new AppError('Name is required', 400);
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new AppError('A valid email address is required', 400);
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters long', 400);
    }

    const existing = this.userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = this.userRepository.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });

    const user = toPublicUser(createdUser);
    const token = this.issueToken(user);
    return { token, user };
  }

  /**
   * Authenticates an existing user and returns a JWT token.
   * @param {{ email?: string, password?: string }} input
   */
  async login({ email, password }) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || typeof password !== 'string' || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const userRow = this.userRepository.findByEmail(normalizedEmail);
    if (!userRow) {
      throw new AppError('Invalid email or password', 401);
    }

    const matches = await bcrypt.compare(password, userRow.password_hash);
    if (!matches) {
      throw new AppError('Invalid email or password', 401);
    }

    const user = toPublicUser(userRow);
    const token = this.issueToken(user);
    return { token, user };
  }

  /**
   * Fetches the public profile for an authenticated user ID.
   * @param {number} userId
   */
  getProfile(userId) {
    const userRow = this.userRepository.findById(userId);
    if (!userRow) {
      throw new AppError('User not found', 404);
    }
    return toPublicUser(userRow);
  }
}
