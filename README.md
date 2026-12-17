# Addison
AER equipment rental administration website

## Run locally

```bash
npm install
npm run build
npm start
```

Open http://localhost:3000. The app creates `addison.db` in the project directory and
stores all records in SQLite.

## Data groups

The administrator interface includes Employees, Payroll, Invoices, Accounts Payable,
Federal, Timesheets, Equipment, Operators, Customers, Customer Employees, and Jobs.
Timesheet entries use active operators, jobs, and equipment to populate related
details. Records can be added, edited, archived/restored, or permanently deleted.
