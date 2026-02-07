import { Router, Request, Response, NextFunction } from 'express';
import * as model from '../models/specialBudgets';
import { createSpecialBudgetSchema, updateSpecialBudgetSchema, createContributionSchema } from '../validators/specialBudgets';
import { idParam } from '../validators/common';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const includeClosed = req.query.include_closed === 'true';
  const budgets = model.findAll(req.userId, includeClosed);
  res.json(budgets);
});

router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const budget = model.findById(req.userId, id);
  if (!budget) return next(new AppError(404, 'Special budget not found'));
  res.json(budget);
});

router.post('/', (req: Request, res: Response) => {
  const input = createSpecialBudgetSchema.parse(req.body);
  const budget = model.create(req.userId, input);
  res.status(201).json(budget);
});

router.put('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const input = updateSpecialBudgetSchema.parse(req.body);
  const budget = model.update(req.userId, id, input);
  if (!budget) return next(new AppError(404, 'Special budget not found'));
  res.json(budget);
});

router.post('/:id/close', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const budget = model.close(req.userId, id);
  if (!budget) return next(new AppError(404, 'Special budget not found'));
  res.json(budget);
});

router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const deleted = model.remove(req.userId, id);
  if (!deleted) return next(new AppError(404, 'Special budget not found'));
  res.status(204).send();
});

// Contributions
router.get('/:id/contributions', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const budget = model.findById(req.userId, id);
  if (!budget) return next(new AppError(404, 'Special budget not found'));
  const contributions = model.getContributions(id);
  res.json(contributions);
});

router.post('/:id/contributions', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const budget = model.findById(req.userId, id);
  if (!budget) return next(new AppError(404, 'Special budget not found'));
  if (budget.is_closed) return next(new AppError(400, 'Cannot contribute to a closed budget'));
  const input = createContributionSchema.parse(req.body);
  const contribution = model.addContribution(req.userId, id, input);
  res.status(201).json(contribution);
});

export { router as specialBudgetRoutes };
