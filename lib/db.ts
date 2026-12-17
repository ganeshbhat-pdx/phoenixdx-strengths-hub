import 'server-only';
import postgres from 'postgres';

// Postgres (Supabase in production). DATABASE_URL should be the Supabase "Session pooler" URI.

export interface UserRow {
  id: number;
  email: string;
  name: string;
  password_hash: string;
  is_admin: boolean;
  created_at: Date;
}

export interface EmployeeRow {
  id: number;
  user_id: number | null;
  name: string;
  email: string;
  role: string;
  team: string;
  test_date: string | null; // YYYY-MM-DD
  ranking: string[];
  report_file: string | null;
  created_at: Date;
  updated_at: Date;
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
}

type Sql = ReturnType<typeof postgres>;
const g = globalThis as unknown as { __hubSql?: Sql; __hubSchema?: Promise<void> };

function connect(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. See README → Hosting.');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  return postgres(url, {
    max: Number(process.env.DATABASE_POOL_SIZE ?? 5),
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: local ? false : 'require',
    // Supabase's transaction pooler (port 6543) can't use prepared statements; the session pooler can.
    prepare: !/:6543\//.test(url),
    onnotice: () => {},
  });
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS employees (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT '',
    team TEXT NOT NULL DEFAULT '',
    test_date TEXT,
    ranking JSONB NOT NULL,
    report_file TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  -- The app talks to Postgres directly, never through Supabase's public Data API,
  -- so lock that door: with RLS on and no policies, the public API sees nothing.
  ALTER TABLE users ENABLE ROW LEVEL SECURITY;
  ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
`;

/** The shared connection, with the tables created on first use. */
export async function sql(): Promise<Sql> {
  if (!g.__hubSql) g.__hubSql = connect();
  const conn = g.__hubSql;
  if (!g.__hubSchema) {
    g.__hubSchema = conn.unsafe(SCHEMA).then(() => undefined);
    g.__hubSchema.catch(() => {
      g.__hubSchema = undefined; // retry on the next request
    });
  }
  await g.__hubSchema;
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
    ranking: r.ranking,
    hasReport: !!r.report_file,
  };
}

export async function listEmployees(): Promise<Employee[]> {
  const db = await sql();
  const rows = await db<EmployeeRow[]>`SELECT * FROM employees ORDER BY lower(name)`;
  return rows.map(toEmployee);
}

export async function getEmployee(id: number): Promise<EmployeeRow | undefined> {
  if (!Number.isInteger(id)) return undefined;
  const db = await sql();
  const [row] = await db<EmployeeRow[]>`SELECT * FROM employees WHERE id = ${id}`;
  return row;
}

export async function getEmployeeForUser(userId: number): Promise<EmployeeRow | undefined> {
  const db = await sql();
  const [row] = await db<EmployeeRow[]>`SELECT * FROM employees WHERE user_id = ${userId}`;
  return row;
}

export async function getUserById(id: number): Promise<UserRow | undefined> {
  const db = await sql();
  const [row] = await db<UserRow[]>`SELECT * FROM users WHERE id = ${id}`;
  return row;
}

export async function getUserByEmail(email: string): Promise<UserRow | undefined> {
  const db = await sql();
  const [row] = await db<UserRow[]>`SELECT * FROM users WHERE email = ${email.toLowerCase()}`;
  return row;
}
