import { Router, Request, Response, NextFunction } from 'express';
import * as model from '../models/categories';
import { createCategorySchema, updateCategorySchema } from '../validators/categories';
import { idParam } from '../validators/common';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const categories = model.findAll(req.userId);
  res.json(categories);
});

router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const category = model.findById(req.userId, id);
  if (!category) return next(new AppError(404, 'Category not found'));
  res.json(category);
});

router.post('/', (req: Request, res: Response) => {
  const input = createCategorySchema.parse(req.body);
  const category = model.create(req.userId, input);
  res.status(201).json(category);
});

router.put('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  const input = updateCategorySchema.parse(req.body);
  const category = model.update(req.userId, id, input);
  if (!category) return next(new AppError(404, 'Category not found'));
  res.json(category);
});

router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
  const { id } = idParam.parse(req.params);
  if (model.hasExpenses(id)) {
    return next(new AppError(409, 'Cannot delete category with existing expenses. Deactivate it instead.'));
  }
  const deleted = model.remove(req.userId, id);
  if (!deleted) return next(new AppError(404, 'Category not found'));
  res.status(204).send();
});

export { router as categoryRoutes };
