import { Err } from '../utils/AppError.js';

/**
 * validate(schema) — returns Express middleware that parses req.body through
 * a Zod schema and replaces req.body with the parsed (typed) output.
 * Throws 422 if validation fails.
 */
export const validate =
  (schema) =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.flatten().fieldErrors;
      const first = Object.values(details).flat()[0];
      return next(Err.unprocessable(first ?? 'Validation failed', 'VALIDATION_ERROR'));
    }
    req.body = result.data;
    next();
  };

/**
 * validateQuery(schema) — same but for req.query
 */
export const validateQuery =
  (schema) =>
  (req, _res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const details = result.error.flatten().fieldErrors;
      const first = Object.values(details).flat()[0];
      return next(Err.unprocessable(first ?? 'Invalid query parameters', 'VALIDATION_ERROR'));
    }
    req.query = result.data;
    next();
  };
