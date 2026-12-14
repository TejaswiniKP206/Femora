import { stripOperators } from '../utils/sanitize.js';

/**
 * validate({ body, query, params }) — parses with zod schemas and stores the
 * cleaned values on req.valid. Unknown keys are dropped by the schemas.
 */
export const validate = (schemas) => (req, _res, next) => {
  try {
    req.valid = req.valid || {};
    for (const part of ['params', 'query', 'body']) {
      if (schemas[part]) req.valid[part] = schemas[part].parse(stripOperators(req[part] ?? {}));
    }
    next();
  } catch (err) {
    next(err);
  }
};
