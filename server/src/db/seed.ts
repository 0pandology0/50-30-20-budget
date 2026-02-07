import db from './connection';

export function seed(): void {
  const userExists = db.prepare('SELECT id FROM users WHERE id = 1').get();
  if (userExists) return;

  console.log('Seeding database...');

  db.transaction(() => {
    db.prepare('INSERT INTO users (id, name, email) VALUES (?, ?, ?)').run(
      1, 'Default User', 'user@budget.app'
    );

    const insertCategory = db.prepare(
      'INSERT INTO categories (user_id, name, bucket) VALUES (1, ?, ?)'
    );

    // Needs
    insertCategory.run('Rent/Mortgage', 'needs');
    insertCategory.run('Utilities', 'needs');
    insertCategory.run('Groceries', 'needs');
    insertCategory.run('Insurance', 'needs');
    insertCategory.run('Transportation', 'needs');
    insertCategory.run('Healthcare', 'needs');
    insertCategory.run('Minimum Debt Payments', 'needs');

    // Wants
    insertCategory.run('Dining Out', 'wants');
    insertCategory.run('Entertainment', 'wants');
    insertCategory.run('Shopping', 'wants');
    insertCategory.run('Subscriptions', 'wants');
    insertCategory.run('Hobbies', 'wants');
    insertCategory.run('Travel', 'wants');

    // Savings
    insertCategory.run('Emergency Fund', 'savings');
    insertCategory.run('Retirement', 'savings');
    insertCategory.run('Investments', 'savings');
    insertCategory.run('Extra Debt Payments', 'savings');

    const insertMethod = db.prepare(
      'INSERT INTO purchase_methods (user_id, name, type) VALUES (1, ?, ?)'
    );

    insertMethod.run('Primary Checking', 'checking');
    insertMethod.run('Main Credit Card', 'credit_card');
    insertMethod.run('Cash', 'cash');
  })();

  console.log('Seed complete');
}
