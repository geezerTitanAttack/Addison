export type ColumnType = "text" | "date" | "number" | "integer";

export type ResourceColumn = {
  name: string;
  type: ColumnType;
  required?: boolean;
  combine?: string[];
};

export type ResourceConfig = {
  table: string;
  columns: ResourceColumn[];
};

export const resources = {
  employees: {
    table: "employees",
    columns: [
      { name: "employee_number", type: "text" },
      { name: "employee_first_name", type: "text", required: true },
      { name: "employee_last_name", type: "text", required: true },
      {
        name: "name",
        type: "text",
        required: true,
        combine: ["employee_first_name", "employee_last_name"]
      },
      { name: "title", type: "text" },
      { name: "phone", type: "text" },
      { name: "email", type: "text" },
      { name: "hire_date", type: "date" },
      { name: "status", type: "text", required: true }
    ]
  },
  payroll: {
    table: "payroll",
    columns: [
      { name: "payroll_number", type: "text", required: true },
      { name: "employee_id", type: "integer" },
      { name: "pay_period_start", type: "date" },
      { name: "pay_period_end", type: "date" },
      { name: "pay_date", type: "date" },
      { name: "gross_pay", type: "number" },
      { name: "deductions", type: "number" },
      { name: "net_pay", type: "number" },
      { name: "status", type: "text", required: true }
    ]
  },
  invoices: {
    table: "invoices",
    columns: [
      { name: "invoice_number", type: "text", required: true },
      { name: "customer_id", type: "integer" },
      { name: "job_id", type: "integer" },
      { name: "invoice_date", type: "date" },
      { name: "due_date", type: "date" },
      { name: "amount", type: "number" },
      { name: "status", type: "text", required: true }
    ]
  },
  accounts_payable: {
    table: "accounts_payable",
    columns: [
      { name: "payable_number", type: "text", required: true },
      { name: "vendor_name", type: "text", required: true },
      { name: "invoice_number", type: "text" },
      { name: "invoice_date", type: "date" },
      { name: "due_date", type: "date" },
      { name: "amount", type: "number" },
      { name: "status", type: "text", required: true }
    ]
  },
  federal: {
    table: "federal",
    columns: [
      { name: "filing_number", type: "text", required: true },
      { name: "filing_name", type: "text", required: true },
      { name: "tax_year", type: "integer" },
      { name: "due_date", type: "date" },
      { name: "amount", type: "number" },
      { name: "status", type: "text", required: true }
    ]
  },
  equipment: {
    table: "equipment",
    columns: [
      { name: "equipment_number", type: "text", required: true },
      { name: "description", type: "text" },
      { name: "maintenance_date", type: "date" },
      { name: "rental_rate", type: "number" },
      { name: "rental_rate_unit", type: "text", required: true },
      { name: "status", type: "text", required: true }
    ]
  },
  operators: {
    table: "operators",
    columns: [
      { name: "operator_number", type: "text", required: true },
      { name: "operator_name", type: "text", required: true },
      { name: "password_pin", type: "text", required: true },
      { name: "operator_phone_number", type: "text" },
      { name: "default_equipment_number", type: "text" },
      { name: "current_job", type: "text" },
      { name: "current_status", type: "text", required: true }
    ]
  },
  customers: {
    table: "customers",
    columns: [
      { name: "customer_name", type: "text", required: true },
      { name: "customer_phone_number", type: "text" },
      { name: "customer_address", type: "text" },
      { name: "customer_main_contact_name", type: "text" },
      { name: "customer_main_contact_number", type: "text" },
      { name: "years_as_customer", type: "integer" }
    ]
  },
  customer_employees: {
    table: "customer_employees",
    columns: [
      { name: "customer_id", type: "integer", required: true },
      { name: "customer_employee_name", type: "text", required: true },
      { name: "customer_employee_title", type: "text" },
      { name: "customer_employee_phone", type: "text" }
    ]
  },
  jobs: {
    table: "jobs",
    columns: [
      { name: "job_number", type: "text", required: true },
      { name: "job_description", type: "text" },
      { name: "job_address", type: "text" },
      { name: "legal_description", type: "text" },
      { name: "customer_id", type: "integer" }
    ]
  },
  timesheets: {
    table: "timesheets",
    columns: [
      { name: "work_date", type: "date", required: true },
      { name: "operator_number", type: "text", required: true },
      { name: "job_number", type: "text", required: true },
      { name: "equipment_number", type: "text", required: true },
      { name: "rate", type: "number" },
      { name: "hours", type: "number" }
    ]
  }
} satisfies Record<string, ResourceConfig>;

export type ResourceName = keyof typeof resources;

export function isResourceName(value: string): value is ResourceName {
  return Object.hasOwn(resources, value);
}
