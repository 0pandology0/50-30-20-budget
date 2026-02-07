import { Router, Request, Response, NextFunction } from 'express';
import * as model from '../models/months';
import { surplusAllocationSchema, bucketOverrideSchema } from '../validators/months';
import { monthSchema } from '../validators/common';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/:month/surplus', (req: Request, res: Response, next: NextFunction) => {
  const month = monthSchema.parse(req.params.month);
  const surplus = model.getSurplus(req.userId, month);
  if (!surplus) return next(new AppError(404, 'Income not set for this month'));
  res.json(surplus);
});

router.post('/surplus/allocate', (req: Request, res: Response, next: NextFunction) => {
  const input = surplusAllocationSchema.parse(req.body);

  const surplus = model.getSurplus(req.userId, input.month);
  if (!surplus) return next(new AppError(404, 'Income not set for this month'));
  if (surplus.monthStatus === 'closed') return next(new AppError(400, 'Month is already closed'));

  const totalAllocating = input.allocations.reduce((sum, a) => sum + a.amount_cents, 0);
  if (totalAllocating > surplus.remainingSurplus) {
    return next(new AppError(400, `Cannot allocate more than remaining surplus (${surplus.remainingSurplus} cents)`));
  }

  const results = model.allocateSurplus(req.userId, input);
  res.status(201).json(results);
});

router.post('/:month/close', (req: Request, res: Response, next: NextFunction) => {
  const month = monthSchema.parse(req.params.month);
  const status = model.getMonthStatus(req.userId, month);
  if (status?.status === 'closed') return next(new AppError(400, 'Month is already closed'));
  const result = model.closeMonth(req.userId, month);
  res.json(result);
});

router.get('/:month/status', (req: Request, res: Response) => {
  const month = monthSchema.parse(req.params.month);
  const status = model.getMonthStatus(req.userId, month);
  res.json(status ?? { status: 'open', closed_at: null });
});

// Bucket overrides
router.get('/:month/overrides', (req: Request, res: Response) => {
  const month = monthSchema.parse(req.params.month);
  const overrides = model.getBucketOverrides(req.userId, month);
  res.json(overrides ?? { needs_pct: 50, wants_pct: 30, savings_pct: 20 });
});

router.post('/overrides', (req: Request, res: Response) => {
  const input = bucketOverrideSchema.parse(req.body);
  const result = model.upsertBucketOverride(req.userId, input);
  res.json(result);
});

router.delete('/:month/overrides', (req: Request, res: Response) => {
  const month = monthSchema.parse(req.params.month);
  model.deleteBucketOverride(req.userId, month);
  res.json({ needs_pct: 50, wants_pct: 30, savings_pct: 20 });
});

export { router as monthRoutes };
