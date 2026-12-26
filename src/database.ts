import { DatabaseSync } from "node:sqlite";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

let database: DatabaseSync | undefined;

export function getDatabase(): DatabaseSync {
  if (database) {
    return database;
  }

  const projectDirectory = join(dirname(fileURLToPath(import.meta.url)), "..");
  const databasePath = process.env.ADDISON_DB_PATH ??
    join(projectDirectory, "addison.db");
  database = new DatabaseSync(databasePath);
  database.exec("PRAGMA foreign_keys = ON;");
  initializeSchema(database);
  return database;
}

export function closeDatabase(): void {
  database?.close();
  database = undefined;
}

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_number TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      employee_first_name TEXT NOT NULL,
      employee_last_name TEXT NOT NULL,
      title TEXT,
      phone TEXT,
      email TEXT,
      hire_date TEXT,
      status TEXT NOT NULL DEFAULT 'Active',
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS payroll (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payroll_number TEXT NOT NULL UNIQUE,
      employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      pay_period_start TEXT,
      pay_period_end TEXT,
      pay_date TEXT,
      gross_pay REAL,
      deductions REAL,
      net_pay REAL,
      status TEXT NOT NULL DEFAULT 'Draft',
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
      invoice_date TEXT,
      due_date TEXT,
      amount REAL,
      status TEXT NOT NULL DEFAULT 'Draft',
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS accounts_payable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payable_number TEXT NOT NULL UNIQUE,
      vendor_name TEXT NOT NULL,
      invoice_number TEXT,
      invoice_date TEXT,
      due_date TEXT,
      amount REAL,
      status TEXT NOT NULL DEFAULT 'Pending',
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS federal (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filing_number TEXT NOT NULL UNIQUE,
      filing_name TEXT NOT NULL,
      tax_year INTEGER,
      due_date TEXT,
      amount REAL,
      status TEXT NOT NULL DEFAULT 'Pending',
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_number TEXT NOT NULL UNIQUE,
      description TEXT,
      maintenance_date TEXT,
      rental_rate REAL,
      rental_rate_unit TEXT NOT NULL DEFAULT 'Hourly',
      status TEXT NOT NULL DEFAULT 'Available',
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS operators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      operator_number TEXT NOT NULL UNIQUE,
      operator_name TEXT NOT NULL,
      password_pin TEXT,
      operator_phone_number TEXT,
      default_equipment_number TEXT,
      current_job TEXT,
      current_status TEXT NOT NULL DEFAULT 'Available',
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_phone_number TEXT,
      customer_address TEXT,
      customer_main_contact_name TEXT,
      customer_main_contact_number TEXT,
      years_as_customer INTEGER,
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customer_employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      customer_employee_name TEXT NOT NULL,
      customer_employee_title TEXT,
      customer_employee_phone TEXT,
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_number TEXT NOT NULL UNIQUE,
      job_description TEXT,
      job_address TEXT,
      legal_description TEXT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS timesheets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      work_date TEXT NOT NULL,
      operator_number TEXT NOT NULL,
      job_number TEXT NOT NULL,
      equipment_number TEXT NOT NULL,
      rate REAL,
      hours REAL,
      archived_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_payroll_employee ON payroll(employee_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_job ON invoices(job_id);
    CREATE INDEX IF NOT EXISTS idx_customer_employees_customer ON customer_employees(customer_id);
    CREATE INDEX IF NOT EXISTS idx_jobs_customer ON jobs(customer_id);
  `);

  ensureColumn(db, "employees", "employee_first_name", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "employees", "employee_last_name", "TEXT NOT NULL DEFAULT ''");
  migrateEmployeeNames(db);
  ensureColumn(db, "equipment", "rental_rate", "REAL");
  ensureColumn(db, "equipment", "rental_rate_unit", "TEXT NOT NULL DEFAULT 'Hourly'");
  ensureColumn(db, "jobs", "job_address", "TEXT");
  ensureColumn(db, "operators", "password_pin", "TEXT");
  ensureColumn(db, "operators", "operator_phone_number", "TEXT");
  db.exec(`
    UPDATE operators
    SET operator_phone_number = (
      SELECT employees.phone
      FROM employees
      WHERE employees.employee_number = operators.operator_number
    )
    WHERE EXISTS (
      SELECT 1
      FROM employees
      WHERE employees.employee_number = operators.operator_number
    );
  `);
}

function migrateEmployeeNames(db: DatabaseSync): void {
  db.exec(`
    UPDATE employees
    SET
      employee_first_name = trim(substr(name, 1, instr(name || ' ', ' ') - 1)),
      employee_last_name = trim(substr(name, instr(name || ' ', ' ') + 1))
    WHERE employee_first_name = '' OR employee_last_name = '';
  `);
}

function ensureColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string
): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (columns.some((item) => item.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}
