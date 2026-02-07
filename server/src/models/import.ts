import { parse } from 'ofx-js';
import db from '../db/connection';
import { CreateExpenseInput } from '../validators/expenses';

export interface ParsedTransaction {
  date: string;
  vendor: string;
  amount_cents: number;
  note: string | null;
  fitid: string;
  is_likely_duplicate: boolean;
}

export function parseOFXDate(ofxDate: string): string {
  // OFX dates are YYYYMMDDHHMMSS[.XXX[:tz]] — we only need YYYY-MM-DD
  const y = ofxDate.substring(0, 4);
  const m = ofxDate.substring(4, 6);
  const d = ofxDate.substring(6, 8);
  return `${y}-${m}-${d}`;
}

export async function parseOFXFile(ofxString: string): Promise<ParsedTransaction[]> {
  const data = await parse(ofxString);

  // Find transaction list — bank or credit card path
  let transactions: any[];
  const bankMsgs = data.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS?.BANKTRANLIST?.STMTTRN;
  const ccMsgs = data.OFX?.CREDITCARDMSGSRSV1?.CCSTMTTRNRS?.CCSTMTRS?.BANKTRANLIST?.STMTTRN;
  const raw = bankMsgs || ccMsgs;

  if (!raw) {
    throw new Error('No transactions found in file');
  }

  // Normalize single-transaction edge case (ofx-js returns object instead of array)
  transactions = Array.isArray(raw) ? raw : [raw];

  const parsed: ParsedTransaction[] = [];

  for (const txn of transactions) {
    const amount = parseFloat(txn.TRNAMT);

    // Only include debits (negative amounts in OFX = money spent)
    if (amount >= 0) continue;

    const name = (txn.NAME || '').trim();
    const memo = (txn.MEMO || '').trim();

    parsed.push({
      date: parseOFXDate(txn.DTPOSTED),
      vendor: name || memo || 'Unknown',
      amount_cents: Math.round(Math.abs(amount) * 100),
      note: name && memo ? memo : null,
      fitid: txn.FITID || '',
      is_likely_duplicate: false,
    });
  }

  return parsed;
}

export function checkDuplicates(userId: number, transactions: ParsedTransaction[]): ParsedTransaction[] {
  if (transactions.length === 0) return transactions;

  // Build a set of existing (date, amount_cents) pairs for this user
  const existing = db.prepare(
    'SELECT date, amount_cents FROM expenses WHERE user_id = ?'
  ).all(userId) as { date: string; amount_cents: number }[];

  const existingSet = new Set(
    existing.map(e => `${e.date}|${e.amount_cents}`)
  );

  return transactions.map(txn => ({
    ...txn,
    is_likely_duplicate: existingSet.has(`${txn.date}|${txn.amount_cents}`),
  }));
}

export function commitExpenses(userId: number, expenses: CreateExpenseInput[]): number {
  const insert = db.prepare(`
    INSERT INTO expenses (user_id, date, vendor, amount_cents, category_id, purchase_method_id, special_budget_id, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const batchInsert = db.transaction((items: CreateExpenseInput[]) => {
    for (const exp of items) {
      insert.run(
        userId,
        exp.date,
        exp.vendor,
        exp.amount_cents,
        exp.category_id,
        exp.purchase_method_id,
        exp.special_budget_id ?? null,
        exp.note ?? null
      );
    }
    return items.length;
  });

  return batchInsert(expenses);
}
