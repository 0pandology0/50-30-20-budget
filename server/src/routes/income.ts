import { Router, Request, Response, NextFunction } from 'express';
import * as model from '../models/income';
import { upsertIncomeSchema } from '../validators/income';
import { monthSchema } from '../validators/common';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const incomes = model.findAll(req.userId);
  res.json(incomes);
});

router.get('/:month', (req: Request, res: Response, next: NextFunction) => {
  const month = monthSchema.parse(req.params.month);
  const income = model.findByMonth(req.userId, month);
  if (!income) return next(new AppError(404, 'Income not set for this month'));
  res.json(income);
});

router.get('/:month/breakdown', (req: Request, res: Response, next: NextFunction) => {
  const month = monthSchema.parse(req.params.month);
  const breakdown = model.getBucketBreakdown(req.userId, month);
  if (!breakdown) return next(new AppError(404, 'Income not set for this month'));
  res.json(breakdown);
});

router.post('/', (req: Request, res: Response) => {
  const input = upsertIncomeSchema.parse(req.body);
  const income = model.upsert(req.userId, input);
  res.json(income);
});

export { router as incomeRoutes };
