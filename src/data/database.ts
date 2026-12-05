import * as SQLite from 'expo-sqlite';

export type Group = { id: number; name: string; description: string; created_at: string };
export type Member = { id: number; group_id: number; name: string; avatar: string; color: string; joined_at: string; is_active: number };
export type Expense = { id: number; group_id: number; paid_by: number; item_name: string; amount_paisa: number; category: string; notes: string; expense_date: string; bs_year: number; bs_month: number; created_at: string; updated_at: string };

let database: SQLite.SQLiteDatabase | null = null;

export async function getDatabase() {
  if (!database) database = await SQLite.openDatabaseAsync('hisab.db');
  return database;
}

export async function initDatabase() {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      avatar TEXT,
      color TEXT,
      joined_at TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY(group_id) REFERENCES groups(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      paid_by INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      amount_paisa INTEGER NOT NULL CHECK(amount_paisa > 0),
      category TEXT NOT NULL,
      notes TEXT,
      expense_date TEXT NOT NULL,
      bs_year INTEGER NOT NULL,
      bs_month INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(group_id) REFERENCES groups(id) ON DELETE CASCADE,
      FOREIGN KEY(paid_by) REFERENCES members(id)
    );
    CREATE TABLE IF NOT EXISTS settlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      bs_year INTEGER NOT NULL,
      bs_month INTEGER NOT NULL,
      total_expense_paisa INTEGER NOT NULL,
      participant_count INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      confirmed_at TEXT,
      UNIQUE(group_id, bs_year, bs_month)
    );
    CREATE TABLE IF NOT EXISTS monthly_participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      settlement_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      fair_share_paisa INTEGER NOT NULL,
      contribution_paisa INTEGER NOT NULL,
      balance_paisa INTEGER NOT NULL,
      FOREIGN KEY(settlement_id) REFERENCES settlements(id) ON DELETE CASCADE,
      FOREIGN KEY(member_id) REFERENCES members(id)
    );
    CREATE TABLE IF NOT EXISTS settlement_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      settlement_id INTEGER NOT NULL,
      payer_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      amount_paisa INTEGER NOT NULL,
      is_paid INTEGER NOT NULL DEFAULT 0,
      paid_at TEXT,
      FOREIGN KEY(settlement_id) REFERENCES settlements(id) ON DELETE CASCADE,
      FOREIGN KEY(payer_id) REFERENCES members(id),
      FOREIGN KEY(receiver_id) REFERENCES members(id)
    );
    CREATE TABLE IF NOT EXISTS item_suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      usage_count INTEGER NOT NULL DEFAULT 1,
      last_used_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_expenses_month ON expenses(bs_year, bs_month);
    CREATE INDEX IF NOT EXISTS idx_expenses_member ON expenses(paid_by);
  `);
  return db;
}

export async function getActiveNepaliMonth(fallbackYear: number, fallbackMonth: number) {
  const db = await getDatabase();
  const year = await db.getFirstAsync<{ value: string }>("SELECT value FROM app_settings WHERE key = 'active_bs_year'");
  const month = await db.getFirstAsync<{ value: string }>("SELECT value FROM app_settings WHERE key = 'active_bs_month'");
  const parsedYear = year ? Number(year.value) : fallbackYear;
  const parsedMonth = month ? Number(month.value) : fallbackMonth;
  if (!Number.isInteger(parsedYear) || !Number.isInteger(parsedMonth) || parsedMonth < 0 || parsedMonth > 11) {
    return { year: fallbackYear, month: fallbackMonth };
  }
  return { year: parsedYear, month: parsedMonth };
}

export async function setActiveNepaliMonth(year: number, month: number) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("INSERT INTO app_settings (key, value) VALUES ('active_bs_year', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(year));
    await db.runAsync("INSERT INTO app_settings (key, value) VALUES ('active_bs_month', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(month));
  });
}

export async function getGroup() {
  const db = await getDatabase();
  return await db.getFirstAsync<Group>('SELECT * FROM groups ORDER BY id LIMIT 1');
}

export async function createGroup(name: string, description: string, members: { name: string; color: string }[]) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    const group = await db.runAsync('INSERT INTO groups (name, description) VALUES (?, ?)', name, description);
    for (const member of members) {
      await db.runAsync(
        'INSERT INTO members (group_id, name, avatar, color, joined_at) VALUES (?, ?, ?, ?, ?)',
        group.lastInsertRowId, member.name, member.name.slice(0, 1).toUpperCase(), member.color, gregorianToday(),
      );
    }
  });
}

export function gregorianToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function getMembers(activeOnly = false) {
  const db = await getDatabase();
  return await db.getAllAsync<Member>(activeOnly ? 'SELECT * FROM members WHERE is_active = 1 ORDER BY id' : 'SELECT * FROM members ORDER BY id');
}

export async function getExpenses(year?: number, month?: number) {
  const db = await getDatabase();
  if (year !== undefined && month !== undefined) {
    return await db.getAllAsync<Expense>('SELECT * FROM expenses WHERE bs_year = ? AND bs_month = ? ORDER BY expense_date DESC, id DESC', year, month);
  }
  return await db.getAllAsync<Expense>('SELECT * FROM expenses ORDER BY expense_date DESC, id DESC');
}

export async function addExpense(expense: Omit<Expense, 'id' | 'created_at' | 'updated_at'>) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO expenses (group_id, paid_by, item_name, amount_paisa, category, notes, expense_date, bs_year, bs_month) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      expense.group_id, expense.paid_by, expense.item_name, expense.amount_paisa, expense.category, expense.notes, expense.expense_date, expense.bs_year, expense.bs_month,
    );
    await db.runAsync(
      'INSERT INTO item_suggestions (item_name, category, usage_count, last_used_at) VALUES (?, ?, 1, datetime(\'now\')) ON CONFLICT(item_name) DO UPDATE SET usage_count = usage_count + 1, category = excluded.category, last_used_at = datetime(\'now\')',
      expense.item_name, expense.category,
    );
  });
}

export async function deleteExpense(id: number) {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
}

export async function addMember(name: string, color: string) {
  const group = await getGroup();
  if (!group) throw new Error('No group found');
  const db = await getDatabase();
  await db.runAsync('INSERT INTO members (group_id, name, avatar, color, joined_at) VALUES (?, ?, ?, ?, ?)', group.id, name, name.slice(0, 1).toUpperCase(), color, gregorianToday());
}

export async function updateMember(id: number, name: string, color: string) {
  const db = await getDatabase();
  await db.runAsync('UPDATE members SET name = ?, avatar = ?, color = ? WHERE id = ?', name, name.slice(0, 1).toUpperCase(), color, id);
}

export async function setMemberActive(id: number, active: boolean) {
  const db = await getDatabase();
  await db.runAsync('UPDATE members SET is_active = ? WHERE id = ?', active ? 1 : 0, id);
}

export async function confirmSettlement(
  groupId: number,
  bsYear: number,
  bsMonth: number,
  totalExpensePaisa: number,
  participantCount: number,
  balances: { memberId: number; fairSharePaisa: number; contributionPaisa: number; balancePaisa: number }[],
  transfers: { payerId: number; receiverId: number; amountPaisa: number }[],
) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM settlements WHERE group_id = ? AND bs_year = ? AND bs_month = ?', groupId, bsYear, bsMonth);
    if (existing) throw new Error('This month has already been settled');
    const result = await db.runAsync(
      'INSERT INTO settlements (group_id, bs_year, bs_month, total_expense_paisa, participant_count, status, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, datetime(\'now\'))',
      groupId, bsYear, bsMonth, totalExpensePaisa, participantCount, 'confirmed',
    );
    const settlementId = result.lastInsertRowId;
    for (const balance of balances) {
      await db.runAsync(
        'INSERT INTO monthly_participants (settlement_id, member_id, fair_share_paisa, contribution_paisa, balance_paisa) VALUES (?, ?, ?, ?, ?)',
        settlementId, balance.memberId, balance.fairSharePaisa, balance.contributionPaisa, balance.balancePaisa,
      );
    }
    for (const transfer of transfers) {
      await db.runAsync(
        'INSERT INTO settlement_transactions (settlement_id, payer_id, receiver_id, amount_paisa) VALUES (?, ?, ?, ?)',
        settlementId, transfer.payerId, transfer.receiverId, transfer.amountPaisa,
      );
    }
  });
}

export async function getSettlement(groupId: number, bsYear: number, bsMonth: number) {
  const db = await getDatabase();
  const settlement = await db.getFirstAsync<any>('SELECT * FROM settlements WHERE group_id = ? AND bs_year = ? AND bs_month = ?', groupId, bsYear, bsMonth);
  if (!settlement) return null;
  const [participants, transactions] = await Promise.all([
    db.getAllAsync<any>('SELECT * FROM monthly_participants WHERE settlement_id = ?', settlement.id),
    db.getAllAsync<any>('SELECT * FROM settlement_transactions WHERE settlement_id = ?', settlement.id),
  ]);
  return { ...settlement, participants, transactions };
}

export async function markTransferPaid(transactionId: number) {
  const db = await getDatabase();
  await db.runAsync("UPDATE settlement_transactions SET is_paid = 1, paid_at = datetime('now') WHERE id = ?", transactionId);
}

export async function exportBackupJson() {
  const db = await getDatabase();
  const [groups, members, expenses, settlements, participants, transactions, suggestions, appSettings] = await Promise.all([
    db.getAllAsync<any>('SELECT * FROM groups'), db.getAllAsync<any>('SELECT * FROM members'),
    db.getAllAsync<any>('SELECT * FROM expenses'), db.getAllAsync<any>('SELECT * FROM settlements'),
    db.getAllAsync<any>('SELECT * FROM monthly_participants'), db.getAllAsync<any>('SELECT * FROM settlement_transactions'),
    db.getAllAsync<any>('SELECT * FROM item_suggestions'),
    db.getAllAsync<any>('SELECT * FROM app_settings'),
  ]);
  return JSON.stringify({ app: 'Hisab', version: 1, exportedAt: new Date().toISOString(), groups, members, expenses, settlements, participants, transactions, suggestions, appSettings }, null, 2);
}

export async function resetDatabase() {
  const db = await getDatabase();
  await db.execAsync('PRAGMA foreign_keys = OFF; DELETE FROM settlement_transactions; DELETE FROM monthly_participants; DELETE FROM settlements; DELETE FROM expenses; DELETE FROM item_suggestions; DELETE FROM members; DELETE FROM groups; PRAGMA foreign_keys = ON;');
}

export async function restoreBackupJson(json: string) {
  const backup = JSON.parse(json);
  if (backup.app !== 'Hisab' || !Array.isArray(backup.groups) || !Array.isArray(backup.members) || !Array.isArray(backup.expenses)) {
    throw new Error('This is not a valid Hisab backup');
  }
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.execAsync('PRAGMA foreign_keys = OFF');
    await db.execAsync('DELETE FROM settlement_transactions; DELETE FROM monthly_participants; DELETE FROM settlements; DELETE FROM expenses; DELETE FROM item_suggestions; DELETE FROM members; DELETE FROM groups;');
    for (const group of backup.groups) await db.runAsync('INSERT INTO groups (id, name, description, created_at) VALUES (?, ?, ?, ?)', group.id, group.name, group.description ?? '', group.created_at);
    for (const member of backup.members) await db.runAsync('INSERT INTO members (id, group_id, name, avatar, color, joined_at, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)', member.id, member.group_id, member.name, member.avatar, member.color, member.joined_at, member.is_active);
    for (const expense of backup.expenses) await db.runAsync('INSERT INTO expenses (id, group_id, paid_by, item_name, amount_paisa, category, notes, expense_date, bs_year, bs_month, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', expense.id, expense.group_id, expense.paid_by, expense.item_name, expense.amount_paisa, expense.category ?? '', expense.notes ?? '', expense.expense_date, expense.bs_year, expense.bs_month, expense.created_at, expense.updated_at);
    for (const settlement of backup.settlements ?? []) await db.runAsync('INSERT INTO settlements (id, group_id, bs_year, bs_month, total_expense_paisa, participant_count, status, created_at, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', settlement.id, settlement.group_id, settlement.bs_year, settlement.bs_month, settlement.total_expense_paisa, settlement.participant_count, settlement.status, settlement.created_at, settlement.confirmed_at);
    for (const participant of backup.participants ?? []) await db.runAsync('INSERT INTO monthly_participants (id, settlement_id, member_id, fair_share_paisa, contribution_paisa, balance_paisa) VALUES (?, ?, ?, ?, ?, ?)', participant.id, participant.settlement_id, participant.member_id, participant.fair_share_paisa, participant.contribution_paisa, participant.balance_paisa);
    for (const transaction of backup.transactions ?? []) await db.runAsync('INSERT INTO settlement_transactions (id, settlement_id, payer_id, receiver_id, amount_paisa, is_paid, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?)', transaction.id, transaction.settlement_id, transaction.payer_id, transaction.receiver_id, transaction.amount_paisa, transaction.is_paid, transaction.paid_at);
    for (const suggestion of backup.suggestions ?? []) await db.runAsync('INSERT INTO item_suggestions (id, item_name, category, usage_count, last_used_at) VALUES (?, ?, ?, ?, ?)', suggestion.id, suggestion.item_name, suggestion.category, suggestion.usage_count, suggestion.last_used_at);
    await db.execAsync('DELETE FROM app_settings');
    for (const setting of backup.appSettings ?? []) await db.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', setting.key, setting.value);
    await db.execAsync('PRAGMA foreign_keys = ON');
  });
}
