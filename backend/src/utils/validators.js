import { AppError } from '../middleware/errorHandler.js';

/**
 * Parses and validates a positive integer route parameter.
 *
 * @param {string} rawId
 * @param {string} label
 * @returns {number}
 */
export function parsePositiveId(rawId, label = 'ID') {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
}
