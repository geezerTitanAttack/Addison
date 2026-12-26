# Addison
AER equipment rental administration website

## Run locally

```bash
npm install
npm run build
export AUTH_SECRET="$(openssl rand -hex 32)"
export ADMIN_USERNAME="admin"
export ADMIN_PASSWORD="replace-with-a-long-unique-password"
npm start
```

Open http://localhost:3000. The app creates `addison.db` in the project directory and
stores all records in SQLite.

Set `AUTH_SECRET`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` as environment variables in
your hosting provider before starting the app. `AUTH_SECRET` must be at least 32 bytes;
keep it private and persistent between restarts. The admin password must be at least
12 characters. Do not commit these values to the repository. Use HTTPS in production
so passwords, PINs, and bearer tokens are encrypted in transit.

The admin website at `/admin` requires the configured admin credentials. API access
uses expiring bearer tokens: operators sign in with their phone number and PIN and can
read limited time-entry lookups and submit timesheets; the administrator token grants
access to the management API. The health endpoint and sign-in endpoints remain public.

## Data groups

The administrator interface includes Employees, Payroll, Invoices, Accounts Payable,
Federal, Timesheets, Equipment, Operators, Customers, Customer Employees, and Jobs.
Timesheet entries use active operators, jobs, and equipment to populate related
details. Records can be added, edited, archived/restored, or permanently deleted.
