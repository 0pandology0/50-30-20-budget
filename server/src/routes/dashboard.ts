import { Router, Request, Response } from 'express';
import * as dashboardModel from '../models/dashboard';
import { monthSchema } from '../validators/common';

const router = Router();

router.get('/monthly/:month', (req: Request, res: Response) => {
  const month = monthSchema.parse(req.params.month);
  const data = dashboardModel.getMonthlyDashboard(req.userId, month);
  res.json(data);
});

router.get('/insights/purchase-method-trends', (req: Request, res: Response) => {
  const months = req.query.months ? parseInt(req.query.months as string) : 6;
  const data = dashboardModel.getPurchaseMethodTrends(req.userId, months);
  res.json(data);
});

router.get('/insights/purchase-method-buckets', (req: Request, res: Response) => {
  const months = req.query.months ? parseInt(req.query.months as string) : 6;
  const data = dashboardModel.getPurchaseMethodBucketHeatmap(req.userId, months);
  res.json(data);
});

router.get('/insights/category-breakdown', (req: Request, res: Response) => {
  const months = req.query.months ? parseInt(req.query.months as string) : 6;
  const purchaseMethodId = req.query.purchase_method_id
    ? parseInt(req.query.purchase_method_id as string)
    : undefined;
  const data = dashboardModel.getCategoryBreakdownByBucket(req.userId, months, purchaseMethodId);
  res.json(data);
});

router.get('/insights/top-vendors', (req: Request, res: Response) => {
  const months = req.query.months ? parseInt(req.query.months as string) : 6;
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  const data = dashboardModel.getTopVendors(req.userId, months, limit);
  res.json(data);
});

router.get('/insights/day-of-week', (req: Request, res: Response) => {
  const months = req.query.months ? parseInt(req.query.months as string) : 6;
  const data = dashboardModel.getDayOfWeekSpending(req.userId, months);
  res.json(data);
});

router.get('/trends', (req: Request, res: Response) => {
  const months = req.query.months ? parseInt(req.query.months as string) : 6;
  const data = dashboardModel.getMultiMonthTrends(req.userId, months);
  res.json(data);
});

export { router as dashboardRoutes };
