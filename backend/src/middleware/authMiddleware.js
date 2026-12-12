import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

/**
 * Creates Express middleware that verifies the Bearer JWT and attaches `req.user`.
 *
 * @param {string} jwtSecret
 * @param {import('../repositories/userRepository.js').UserRepository} userRepository
 */
export function createAuthenticate(jwtSecret, userRepository) {
  return (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication token is required', 401));
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return next(new AppError('Authentication token is required', 401));
    }

    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = userRepository.findById(Number(payload.sub));
      if (!user) {
        return next(new AppError('User associated with token no longer exists', 401));
      }
      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };
      return next();
    } catch {
      return next(new AppError('Invalid or expired authentication token', 401));
    }
  };
}

/**
 * Restricts route access to users with the `admin` role.
 */
export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Admin access is required for this action', 403));
  }
  return next();
}
