import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { parseOFXFile, checkDuplicates, commitExpenses } from '../models/import';
import { commitImportSchema } from '../validators/import';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const ext = file.originalname.toLowerCase();
    if (ext.endsWith('.ofx') || ext.endsWith('.qfx')) {
      cb(null, true);
    } else {
      cb(new AppError(400, 'Only .ofx and .qfx files are accepted'));
    }
  },
});

router.post('/parse', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      throw new AppError(400, 'No file uploaded');
    }

    const ofxString = req.file.buffer.toString('utf-8');
    const transactions = await parseOFXFile(ofxString);

    if (transactions.length === 0) {
      throw new AppError(400, 'No debit transactions found in file');
    }

    const withDuplicates = checkDuplicates(req.userId, transactions);

    res.json({
      transactions: withDuplicates,
      total: withDuplicates.length,
      duplicates: withDuplicates.filter(t => t.is_likely_duplicate).length,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/commit', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { expenses } = commitImportSchema.parse(req.body);
    const imported = commitExpenses(req.userId, expenses);
    res.status(201).json({ imported });
  } catch (err) {
    next(err);
  }
});

export { router as importRoutes };
