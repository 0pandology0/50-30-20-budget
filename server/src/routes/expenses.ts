import { Router, Request, Response, NextFunction } from 'express';
import * as model from '../models/expenses';
import { createExpenseSchema, updateExpenseSchema, expenseFilterSchema } from '../validators/expenses';
import { idParam } from '../validators/common';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const filters = expenseFilterSchema.parse(req.query);
  const result = model.findAll(req.userId, filters);
  res.json(result);
});

router.get('/vendors', (req: Request, res: Response) => {
  const search = req.query.search as string | undefined;
  const vendors = model.getVendors(req.userId, search);
  res.json(vendors);
});

router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const expense = model.findById(req.userId, id);
  if (!expense) return next(new AppError(404, 'Expense not found'));
  res.json(expense);
});

router.post('/', (req: Request, res: Response) => {
  const input = createExpenseSchema.parse(req.body);
  const expense = model.create(req.userId, input);
  res.status(201).json(expense);
});

router.put('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const input = updateExpenseSchema.parse(req.body);
  const expense = model.update(req.userId, id, input);
  if (!expense) return next(new AppError(404, 'Expense not found'));
  res.json(expense);
});

router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const deleted = model.remove(req.userId, id);
  if (!deleted) return next(new AppError(404, 'Expense not found'));
  res.status(204).send();
});

export { router as expenseRoutes };
