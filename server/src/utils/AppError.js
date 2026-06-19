export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const Err = {
  badRequest: (msg, code = 'BAD_REQUEST') => new AppError(msg, 400, code),
  unauthorized: (msg = 'Unauthorized') => new AppError(msg, 401, 'UNAUTHORIZED'),
  forbidden: (msg = 'Forbidden') => new AppError(msg, 403, 'FORBIDDEN'),
  notFound: (msg = 'Not found') => new AppError(msg, 404, 'NOT_FOUND'),
  conflict: (msg, code = 'CONFLICT') => new AppError(msg, 409, code),
  unprocessable: (msg, code = 'UNPROCESSABLE') => new AppError(msg, 422, code),
  internal: (msg = 'Internal server error') => new AppError(msg, 500, 'INTERNAL_ERROR'),
};
