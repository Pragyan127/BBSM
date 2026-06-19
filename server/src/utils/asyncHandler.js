/**
 * Wraps an async route handler and forwards any rejection to Express's
 * next(err) — eliminates try/catch boilerplate in every handler.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
