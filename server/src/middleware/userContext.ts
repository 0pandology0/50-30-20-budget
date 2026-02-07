import { Request, Response, NextFunction } from 'express';

declare global {
  namespace Express {
    interface Request {
      userId: number;
    }
  }
}

export function userContext(req: Request, _res: Response, next: NextFunction): void {
  // POC: hardcode user_id=1. Replace with auth middleware later.
  req.userId = 1;
  next();
}
