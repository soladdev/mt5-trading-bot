import { NextFunction, Request, Response } from 'express';
import logger from '../utils/logger';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.error(`Unexpected error occurred ${err.message}`, { error: err });
  res.status(500).json({ error: err.message || 'Internal Server Error' });
};
