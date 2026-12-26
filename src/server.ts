import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import express, { type NextFunction, type Request, type Response } from "express";
import { constantTimeEqual, createAuthToken, verifyAuthToken, type AuthClaims } from "./auth.ts";
import { closeDatabase, getDatabase } from "./database.ts";
import {
  isResourceName,
  resources,
  type ResourceColumn,
  type ResourceName
} from "./resources.ts";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const authSecret = process.env.AUTH_SECRET;
const adminUsername = process.env.ADMIN_USERNAME;
const adminPassword = process.env.ADMIN_PASSWORD;
if (!authSecret || Buffer.byteLength(authSecret) < 32) {
  throw new Error("AUTH_SECRET must be set to at least 32 bytes");
}
if (!adminUsername || !adminPassword || adminPassword.length < 12) {
  throw new Error("ADMIN_USERNAME and an ADMIN_PASSWORD of at least 12 characters are required");
}
const currentDirectory = dirname(fileURLToPath(import.meta.url));
const publicDirectory = join(currentDirectory, "..", "public");
const db = getDatabase();

app.use(express.json({ limit: "1mb" }));
app.use(express.static(publicDirectory));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.post("/api/auth/admin", (request, response, next) => {
  try {
    if (!request.body || typeof request.body !== "object" || Array.isArray(request.body)) {
      throw new HttpError(400, "A JSON object is required");
    }
    const input = request.body as Record<string, unknown>;
    const username = typeof input.username === "string" ? input.username : "";
    const password = typeof input.password === "string" ? input.password : "";
    if (
      !constantTimeEqual(username, adminUsername) ||
      !constantTimeEqual(password, adminPassword)
    ) {
      response.status(401).json({ error: "The username or password is incorrect" });
      return;
    }
    response.json({
      token: createAuthToken({ role: "admin", sub: adminUsername }, authSecret)
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/operator", (request, response, next) => {
  try {
    if (!request.body || typeof request.body !== "object" || Array.isArray(request.body)) {
      throw new HttpError(400, "A JSON object is required");
    }

    const input = request.body as Record<string, unknown>;
    const phone = normalizePhone(typeof input.phone === "string" ? input.phone : "");
    const pin = typeof input.pin === "string" ? input.pin.trim() : "";
    if (!/^\d{10}$/.test(phone) || !/^\d{6}$/.test(pin)) {
      throw new HttpError(400, "Phone number and a six-digit PIN are required");
    }

    const operators = db.prepare(
      "SELECT * FROM operators WHERE archived_at IS NULL"
    ).all() as Array<Record<string, unknown>>;
    const operator = operators.find((row) =>
      normalizePhone(String(row.operator_phone_number ?? "")) === phone &&
      String(row.password_pin ?? "") === pin
    );

    if (!operator) {
      response.status(401).json({ error: "The phone number or PIN is incorrect" });
      return;
    }

    const profile = {
      operator_number: operator.operator_number,
      operator_name: operator.operator_name,
      default_equipment_number: operator.default_equipment_number,
      current_job: operator.current_job,
      current_status: operator.current_status
    };
    response.json({
      token: createAuthToken({
        role: "operator",
        sub: String(operator.operator_number),
        operatorNumber: String(operator.operator_number)
      }, authSecret),
      operator: profile
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api", (request, response, next) => {
  const authorization = request.get("authorization") ?? "";
  const match = /^Bearer ([^\s]+)$/i.exec(authorization);
  const principal = match ? verifyAuthToken(match[1], authSecret) : undefined;
  if (!principal) {
    response.status(401).json({ error: "Authentication is required" });
    return;
  }

  response.locals.principal = principal;
  if (principal.role === "admin") {
    next();
    return;
  }
  const activeOperator = db.prepare(
    "SELECT 1 FROM operators WHERE operator_number = ? AND archived_at IS NULL"
  ).get(principal.operatorNumber);
  if (!activeOperator) {
    response.status(401).json({ error: "This operator account is no longer active" });
    return;
  }

  const apiPath = request.originalUrl.split("?")[0].replace(/^\/api\/?/, "");
  const resource = apiPath.split("/")[0];
  const allowedOperatorRead = request.method === "GET" &&
    ["operators", "jobs", "equipment", "customers"].includes(resource);
  const allowedOperatorWrite = request.method === "POST" &&
    resource === "timesheets" &&
    apiPath === "timesheets";
  if (allowedOperatorRead || allowedOperatorWrite) {
    next();
    return;
  }
  response.status(403).json({ error: "This account cannot access that API action" });
});

app.get("/api/:resource", (request, response, next) => {
  try {
    const resource = getResource(request.params.resource);
    const principal = getPrincipal(response);
    if (principal.role === "operator") {
      response.json(getOperatorLookup(request.params.resource, principal.operatorNumber));
      return;
    }
    const includeArchived = request.query.includeArchived === "true";
    const archivedClause = includeArchived ? "" : " WHERE archived_at IS NULL";
    const rows = db.prepare(
      `SELECT * FROM ${resource.table}${archivedClause} ORDER BY created_at DESC`
    ).all();
    response.json(rows);
  } catch (error) {
    next(error);
  }
});

app.post("/api/:resource", (request, response, next) => {
  try {
    const principal = getPrincipal(response);
    const resource = getResource(request.params.resource);
    let body = request.body;
    if (principal.role === "operator" && request.params.resource === "timesheets") {
      body = { ...(body as Record<string, unknown>), operator_number: principal.operatorNumber };
    }
    if (request.params.resource === "employees") {
      body = addGeneratedEmployeeNumber(body);
    } else if (request.params.resource === "operators") {
      body = addOperatorLookupValues(db, body);
    }
    const values = normalizeInput(resource.columns, body);
    validateOperatorPasswordPin(request.params.resource, values);
    const columns = Object.keys(values);
    const placeholders = columns.map(() => "?").join(", ");
    const statement = db.prepare(
      `INSERT INTO ${resource.table} (${columns.join(", ")}) VALUES (${placeholders})`
    );
    const result = statement.run(...columns.map((column) => values[column]));
    const created = db.prepare(
      `SELECT * FROM ${resource.table} WHERE id = ?`
    ).get(result.lastInsertRowid) as Record<string, unknown>;
    if (request.params.resource === "employees") {
      syncOperatorPhoneNumber(db, String(created.employee_number));
    }
    response.status(201).json(created);
  } catch (error) {
    next(error);
  }
});

app.put("/api/:resource/:id", (request, response, next) => {
  try {
    const resource = getResource(request.params.resource);
    const id = parseId(request.params.id);
    const existing = request.params.resource === "employees"
      ? db.prepare(
          "SELECT employee_number, employee_last_name FROM employees WHERE id = ?"
        ).get(id) as EmployeeNumberRecord | undefined
      : undefined;
    if (request.params.resource === "employees" && !existing) {
      response.status(404).json({ error: "Record not found" });
      return;
    }
    let body = request.body;
    if (request.params.resource === "employees") {
      body = addGeneratedEmployeeNumber(body, existing);
    } else if (request.params.resource === "operators") {
      body = addOperatorLookupValues(db, body);
    }
    const values = normalizeInput(resource.columns, body);
    validateOperatorPasswordPin(request.params.resource, values);
    const assignments = Object.keys(values).map((column) => `${column} = ?`).join(", ");
    const statement = db.prepare(
      `UPDATE ${resource.table} SET ${assignments}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    );
    const result = statement.run(
      ...Object.keys(values).map((column) => values[column]),
      id
    );
    if (result.changes === 0) {
      response.status(404).json({ error: "Record not found" });
      return;
    }
    const updated = db.prepare(
      `SELECT * FROM ${resource.table} WHERE id = ?`
    ).get(id) as Record<string, unknown>;
    if (request.params.resource === "employees") {
      syncOperatorPhoneNumber(db, String(updated.employee_number));
    }
    response.json(updated);
  } catch (error) {
    next(error);
  }
});

app.post("/api/:resource/:id/archive", (request, response, next) => {
  try {
    const resource = getResource(request.params.resource);
    const id = parseId(request.params.id);
    const result = db.prepare(
      `UPDATE ${resource.table} SET archived_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(id);
    if (result.changes === 0) {
      response.status(404).json({ error: "Record not found" });
      return;
    }
    response.json({ archived: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/:resource/:id/restore", (request, response, next) => {
  try {
    const resource = getResource(request.params.resource);
    const id = parseId(request.params.id);
    const result = db.prepare(
      `UPDATE ${resource.table} SET archived_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(id);
    if (result.changes === 0) {
      response.status(404).json({ error: "Record not found" });
      return;
    }
    response.json({ restored: true });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/:resource/:id", (request, response, next) => {
  try {
    const resource = getResource(request.params.resource);
    const id = parseId(request.params.id);
    const result = db.prepare(
      `DELETE FROM ${resource.table} WHERE id = ?`
    ).run(id);
    if (result.changes === 0) {
      response.status(404).json({ error: "Record not found" });
      return;
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  console.error(error);
  response.status(500).json({ error: "The database request could not be completed" });
});

const server = app.listen(port, () => {
  console.log(`Addison is running at http://localhost:${port}`);
});

function shutdown(): void {
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

function getResource(value: string): (typeof resources)[ResourceName] {
  if (!isResourceName(value)) {
    throw new HttpError(404, "Unknown data group");
  }
  return resources[value];
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}

function getPrincipal(response: Response): AuthClaims {
  const principal: unknown = response.locals.principal;
  if (!principal || typeof principal !== "object") {
    throw new HttpError(401, "Authentication is required");
  }
  return principal as AuthClaims;
}

function getOperatorLookup(resource: string, operatorNumber: string): unknown[] {
  if (resource === "operators") {
    return db.prepare(`
      SELECT operator_number, operator_name, default_equipment_number, current_job, current_status
      FROM operators
      WHERE operator_number = ? AND archived_at IS NULL
    `).all(operatorNumber);
  }

  const queries: Record<string, string> = {
    jobs: "SELECT job_number, job_description, customer_id FROM jobs WHERE archived_at IS NULL ORDER BY created_at DESC",
    equipment: "SELECT equipment_number, description, rental_rate, rental_rate_unit, status FROM equipment WHERE archived_at IS NULL ORDER BY created_at DESC",
    customers: "SELECT id, customer_name FROM customers WHERE archived_at IS NULL ORDER BY created_at DESC"
  };
  const query = queries[resource];
  return query ? db.prepare(query).all() : [];

}

function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, "A valid record ID is required");
  }
  return id;
}

function normalizeInput(
  columns: ResourceColumn[],
  body: unknown
): Record<string, string | number | null> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "A JSON object is required");
  }

  const input = body as Record<string, unknown>;
  const values: Record<string, string | number | null> = {};

  for (const column of columns) {
    const rawValue = column.combine
      ? column.combine
          .map((name) => input[name])
          .filter((value): value is string => typeof value === "string")
          .join(" ")
          .trim()
      : input[column.name];
    if (column.required && (rawValue === undefined || rawValue === null || rawValue === "")) {
      throw new HttpError(400, `${column.name} is required`);
    }
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      values[column.name] = null;
      continue;
    }
    values[column.name] = normalizeColumn(column, rawValue);
  }

  return values;
}

type EmployeeNumberRecord = {
  employee_number: string;
  employee_last_name: string;
};

function addOperatorLookupValues(db: DatabaseSync, body: unknown): unknown {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body;

  const input = body as Record<string, unknown>;
  const operatorNumber = typeof input.operator_number === "string"
    ? input.operator_number.trim()
    : "";
  if (!operatorNumber) return body;

  const employee = db.prepare(
    "SELECT name, phone FROM employees WHERE employee_number = ?"
  ).get(operatorNumber) as { name: string; phone: string | null } | undefined;
  if (!employee) {
    throw new HttpError(400, "The selected employee could not be found");
  }

  return {
    ...input,
    operator_name: employee.name,
    operator_phone_number: employee.phone
  };
}

function validateOperatorPasswordPin(
  resourceName: string,
  values: Record<string, string | number | null>
): void {
  if (resourceName !== "operators") return;
  const pin = values.password_pin;
  if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) {
    throw new HttpError(400, "Password PIN must be exactly six digits");
  }
}

function syncOperatorPhoneNumber(db: DatabaseSync, employeeNumber: string): void {
  db.prepare(`
    UPDATE operators
    SET operator_name = (
      SELECT name FROM employees WHERE employee_number = ?
    ),
    operator_phone_number = (
      SELECT phone FROM employees WHERE employee_number = ?
    ),
    updated_at = CURRENT_TIMESTAMP
    WHERE operator_number = ?
  `).run(employeeNumber, employeeNumber, employeeNumber);
}

function addGeneratedEmployeeNumber(
  body: unknown,
  existing?: EmployeeNumberRecord
): unknown {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body;

  const input = body as Record<string, unknown>;
  const lastName = typeof input.employee_last_name === "string"
    ? input.employee_last_name.trim()
    : "";
  if (!lastName) return body;

  const employeeNumber = existing?.employee_last_name === lastName
    ? existing.employee_number
    : generateEmployeeNumber(lastName);
  return { ...input, employee_number: employeeNumber };
}

function generateEmployeeNumber(lastName: string): string {
  const prefix = lastName
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3);
  if (!prefix) {
    throw new HttpError(400, "Employee last name must contain letters");
  }

  const rows = db.prepare(
    "SELECT employee_number FROM employees WHERE substr(upper(employee_number), 1, ?) = ?"
  ).all(prefix.length, prefix) as Array<{ employee_number: string }>;
  let nextNumber = 1;
  for (const row of rows) {
    const match = row.employee_number.match(/^([A-Z]+)-(\d+)$/);
    if (match?.[1] === prefix) {
      nextNumber = Math.max(nextNumber, Number(match[2]) + 1);
    }
  }
  return `${prefix}-${String(nextNumber).padStart(4, "0")}`;
}

function normalizeColumn(column: ResourceColumn, value: unknown): string | number {
  if (column.type === "text" || column.type === "date") {
    if (typeof value !== "string") {
      throw new HttpError(400, `${column.name} must be text`);
    }
    return value.trim();
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (column.type === "integer" && Number.isInteger(parsed)) {
      return parsed;
    }
    if (column.type === "number" && Number.isFinite(parsed)) {
      return parsed;
    }
  }

  if (typeof value === "number") {
    if (column.type === "integer" && Number.isInteger(value)) {
      return value;
    }
    if (column.type === "number" && Number.isFinite(value)) {
      return value;
    }
  }

  throw new HttpError(400, `${column.name} has an invalid value`);
}

class HttpError extends Error {
  readonly status: number;

  constructor(
    status: number,
    message: string
  ) {
    super(message);
    this.status = status;
  }
}
