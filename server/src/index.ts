import express from 'express';
import cors from 'cors';
import { runMigrations } from './db/migrate';
import { seed } from './db/seed';
import { userContext } from './middleware/userContext';
import { errorHandler } from './middleware/errorHandler';
import { categoryRoutes } from './routes/categories';
import { purchaseMethodRoutes } from './routes/purchaseMethods';
import { incomeRoutes } from './routes/income';
import { expenseRoutes } from './routes/expenses';
import { dashboardRoutes } from './routes/dashboard';
import { specialBudgetRoutes } from './routes/specialBudgets';
import { monthRoutes } from './routes/months';
import { importRoutes } from './routes/import';

// Initialize database
runMigrations();
seed();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(userContext);

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/purchase-methods', purchaseMethodRoutes);
app.use('/api/v1/income', incomeRoutes);
app.use('/api/v1/expenses', expenseRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/special-budgets', specialBudgetRoutes);
app.use('/api/v1/months', monthRoutes);
app.use('/api/v1/import', importRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
