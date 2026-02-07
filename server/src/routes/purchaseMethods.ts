import { Router, Request, Response, NextFunction } from 'express';
import * as model from '../models/purchaseMethods';
import { createPurchaseMethodSchema, updatePurchaseMethodSchema } from '../validators/purchaseMethods';
import { idParam } from '../validators/common';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const methods = model.findAll(req.userId);
  res.json(methods);
});

router.get('/summary', (req: Request, res: Response) => {
  const month = req.query.month as string | undefined;
  const summary = model.getSummary(req.userId, month);
  res.json(summary);
});

router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const method = model.findById(req.userId, id);
  if (!method) return next(new AppError(404, 'Purchase method not found'));
  res.json(method);
});

router.get('/:id/monthly', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const method = model.findById(req.userId, id);
  if (!method) return next(new AppError(404, 'Purchase method not found'));
  const breakdown = model.getMonthlyBreakdown(req.userId, id);
  res.json({ method, breakdown });
});

router.post('/', (req: Request, res: Response) => {
  const input = createPurchaseMethodSchema.parse(req.body);
  const method = model.create(req.userId, input);
  res.status(201).json(method);
});

router.put('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const input = updatePurchaseMethodSchema.parse(req.body);
  const method = model.update(req.userId, id, input);
  if (!method) return next(new AppError(404, 'Purchase method not found'));
  res.json(method);
});

router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  if (model.hasExpenses(id)) {
    return next(new AppError(409, 'Cannot delete purchase method with existing expenses. Deactivate it instead.'));
  }
  const deleted = model.remove(req.userId, id);
  if (!deleted) return next(new AppError(404, 'Purchase method not found'));
  res.status(204).send();
});

export { router as purchaseMethodRoutes };
