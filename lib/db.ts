import 'server-only';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.env.DATA_DIR ?? path.join(process.cwd(), 'data'));
export const REPORTS_DIR = path.join(DATA_DIR, 'reports');

export interface UserRow {
  id: number;
  email: string;
  name: string;
  password_hash: string;
  is_admin: number;
  created_at: string;
}

export interface EmployeeRow {
  id: number;
  user_id: number | null;
  name: string;
  email: string;
  role: string;
  team: string;
  test_date: string | null;
  ranking: string; // JSON array of theme names
  report_file: string | null;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: number;
  userId: number | null;
  name: string;
  email: string;
  role: string;
  team: string;
  testDate: string | null;
  ranking: string[];
  hasReport: boolean;
  createdAt: string;
  updatedAt: string;
}

const g = globalThis as unknown as { __hubDb?: Database.Database };

export function db(): Database.Database {
  if (g.__hubDb) return g.__hubDb;
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const conn = new Database(path.join(DATA_DIR, 'hub.sqlite'));
  conn.pragma('journal_mode = WAL');
  conn.pragma('foreign_keys = ON');
  conn.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      is_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT '',
      team TEXT NOT NULL DEFAULT '',
      test_date TEXT,
      ranking TEXT NOT NULL,
      report_file TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  g.__hubDb = conn;
  return conn;
}

export function toEmployee(r: EmployeeRow): Employee {
  return {
    id: r.id,
    userId: r.user_id,
    name: r.name,
    email: r.email,
    role: r.role,
    team: r.team,
    testDate: r.test_date,
    ranking: JSON.parse(r.ranking) as string[],
    hasReport: !!r.report_file,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function listEmployees(): Employee[] {
  const rows = db().prepare('SELECT * FROM employees ORDER BY name COLLATE NOCASE').all() as EmployeeRow[];
  return rows.map(toEmployee);
}

export function getEmployee(id: number): EmployeeRow | undefined {
  return db().prepare('SELECT * FROM employees WHERE id = ?').get(id) as EmployeeRow | undefined;
}

export function getEmployeeForUser(userId: number): EmployeeRow | undefined {
  return db().prepare('SELECT * FROM employees WHERE user_id = ?').get(userId) as EmployeeRow | undefined;
}

export function getUserById(id: number): UserRow | undefined {
  return db().prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
}

export function getUserByEmail(email: string): UserRow | undefined {
  return db().prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
}
