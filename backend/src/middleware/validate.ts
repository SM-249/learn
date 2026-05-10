import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { AppError } from './errorHandler';

/**
 * Express middleware factory — validates req.body against a Zod schema.
 * Throws AppError(400) with the first validation message on failure.
 */
export function validate(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const first = (result.error as ZodError).errors[0];
      const field = first.path.length > 0 ? `${first.path.join('.')}: ` : '';
      throw new AppError(`${field}${first.message}`, 400);
    }
    // Replace body with the parsed (type-safe, stripped) data
    req.body = result.data;
    next();
  };
}
