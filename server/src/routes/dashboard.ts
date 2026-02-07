import { Router, Request, Response } from 'express';
import * as dashboardModel from '../models/dashboard';
import { monthSchema } from '../validators/common';

const router = Router();

router.get('/monthly/:month', (req: Request, res: Response) => {
  const month = monthSchema.parse(req.params.month);
  const data = dashboardModel.getMonthlyDashboard(req.userId, month);
  res.json(data);
});

router.get('/trends', (req: Request, res: Response) => {
  const months = req.query.months ? parseInt(req.query.months as string) : 6;
  const data = dashboardModel.getMultiMonthTrends(req.userId, months);
  res.json(data);
});

export { router as dashboardRoutes };
