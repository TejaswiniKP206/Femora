import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, 'Route not found.', 'NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong. Please try again later.';
  let details;

  if (err instanceof ZodError) {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Some of the information provided is not valid.';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err instanceof AppError) {
    ({ status, code, message, details } = err);
  } else if (err?.name === 'CastError') {
    status = 400;
    code = 'BAD_REQUEST';
    message = 'Invalid identifier.';
  } else if (err?.code === 11000) {
    status = 409;
    code = 'CONFLICT';
    message = 'That record already exists.';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    code = 'BAD_REQUEST';
    message = 'Malformed JSON body.';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body is too large.';
  }

  // Never log request bodies/queries: they may contain health information.
  if (status >= 500 && !env.isTest) {
    console.error(`[${req.method} ${req.path}] ${err?.name}: ${err?.message}`);
  }

  res.status(status).json({ success: false, error: { code, message, ...(details && { details }) } });
}
