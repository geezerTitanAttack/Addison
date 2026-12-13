const resources = {
  equipment: {
    group: "Equipment",
    title: "Equipment",
    description: "Manage rental equipment records.",
    fields: [
      ["equipment_number", "Equipment Number", "text", true],
      ["description", "Description", "textarea"],
      ["maintenance_date", "Maintenance Date", "date"],
      ["rental_rate", "Rental Rate", "money"],
      ["rental_rate_unit", "Rental Rate Unit", "select", true, ["Hourly", "Daily"]],
      ["status", "Status", "select", true, ["Available", "Rented", "Maintenance", "Retired"]]
    ]
  },
  operators: {
    group: "Operators",
    title: "Operators",
    description: "Manage operators and their current assignments.",
    fields: [
      ["operator_number", "Operator Number", "text", true],
      ["operator_name", "Operator Name", "text", true],
      ["default_equipment_number", "Default Equipment Number", "text"],
      ["current_job", "Current Job", "text"],
      ["current_status", "Current Status", "select", true, ["Available", "On Job", "Off Duty", "Unavailable"]]
    ]
  },
  customers: {
    group: "Customers",
    title: "Customers",
    description: "Manage customer contact and relationship records.",
    fields: [
      ["customer_name", "Customer Name", "text", true],
      ["customer_phone_number", "Customer Phone Number", "tel"],
      ["customer_address", "Customer Address", "textarea"],
      ["customer_main_contact_name", "Main Contact Name", "text"],
      ["customer_main_contact_number", "Main Contact Number", "tel"],
      ["years_as_customer", "Years as Customer", "number"]
    ]
  },
  customer_employees: {
    group: "Customers",
    title: "Customer Employees",
    description: "Manage contacts employed by customers.",
    fields: [
      ["customer_id", "Customer", "select", true, null, "customers", "customer_name"],
      ["customer_employee_name", "Employee Name", "text", true],
      ["customer_employee_title", "Employee Title", "text"],
      ["customer_employee_phone", "Employee Phone", "tel"]
    ]
  },
  jobs: {
    group: "Jobs",
    title: "Jobs",
    description: "Manage job descriptions and customer assignments.",
    fields: [
      ["job_number", "Job Number", "text", true],
      ["job_description", "Job Description", "textarea"],
      ["legal_description", "Legal Description", "textarea"],
      ["customer_id", "Job Customer", "select", false, null, "customers", "customer_name"]
    ]
  },
  employees: {
    group: "Administration",
    title: "Employees",
    description: "Manage company employee records.",
    fields: [
      ["employee_number", "Employee Number", "text", false],
      ["employee_first_name", "Employee First Name", "text", true],
      ["employee_last_name", "Employee Last Name", "text", true],
      ["title", "Title", "text"],
      ["phone", "Phone", "tel"],
      ["email", "Email", "email"],
      ["hire_date", "Hire Date", "date"],
      ["status", "Status", "select", true, ["Active", "Inactive", "On Leave"]]
    ]
  },
  payroll: {
    group: "Administration",
    title: "Payroll",
    description: "Manage payroll entries and pay periods.",
    fields: [
      ["payroll_number", "Payroll Number", "text", true],
      ["employee_id", "Employee", "select", false, null, "employees", "name"],
      ["pay_period_start", "Pay Period Start", "date"],
      ["pay_period_end", "Pay Period End", "date"],
      ["pay_date", "Pay Date", "date"],
      ["gross_pay", "Gross Pay", "number"],
      ["deductions", "Deductions", "number"],
      ["net_pay", "Net Pay", "number"],
      ["status", "Status", "select", true, ["Draft", "Approved", "Paid", "Voided"]]
    ]
  },
  invoices: {
    group: "Administration",
    title: "Invoices",
    description: "Manage customer invoices and job billing.",
    fields: [
      ["invoice_number", "Invoice Number", "text", true],
      ["customer_id", "Customer", "select", false, null, "customers", "customer_name"],
      ["job_id", "Job", "select", false, null, "jobs", "job_number"],
      ["invoice_date", "Invoice Date", "date"],
      ["due_date", "Due Date", "date"],
      ["amount", "Amount", "number"],
      ["status", "Status", "select", true, ["Draft", "Sent", "Paid", "Overdue", "Voided"]]
    ]
  },
  accounts_payable: {
    group: "Administration",
    title: "Accounts Payable",
    description: "Manage vendor bills and payment status.",
    fields: [
      ["payable_number", "Payable Number", "text", true],
      ["vendor_name", "Vendor Name", "text", true],
      ["invoice_number", "Vendor Invoice Number", "text"],
      ["invoice_date", "Invoice Date", "date"],
      ["due_date", "Due Date", "date"],
      ["amount", "Amount", "number"],
      ["status", "Status", "select", true, ["Pending", "Approved", "Paid", "Overdue", "Voided"]]
    ]
  },
  federal: {
    group: "Administration",
    title: "Federal",
    description: "Manage federal filings and tax deadlines.",
    fields: [
      ["filing_number", "Filing Number", "text", true],
      ["filing_name", "Filing Name", "text", true],
      ["tax_year", "Tax Year", "number"],
      ["due_date", "Due Date", "date"],
      ["amount", "Amount", "number"],
      ["status", "Status", "select", true, ["Pending", "Filed", "Paid", "Overdue"]]
    ]
  }
};

const navigation = document.querySelector("#navigation");
const pageTitle = document.querySelector("#page-title");
const pageDescription = document.querySelector("#page-description");
const addButton = document.querySelector("#add-button");
const showArchived = document.querySelector("#show-archived");
const recordCount = document.querySelector("#record-count");
const tableHead = document.querySelector("#table-head");
const tableBody = document.querySelector("#table-body");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#record-dialog");
const recordForm = document.querySelector("#record-form");
const dialogTitle = document.querySelector("#dialog-title");
const formFields = document.querySelector("#form-fields");
const closeDialog = document.querySelector("#close-dialog");
const cancelDialog = document.querySelector("#cancel-dialog");
const toast = document.querySelector("#toast");

let currentResource = "equipment";
let records = [];
let optionCache = {};

buildNavigation();
selectResource("equipment");

function buildNavigation() {
  const groups = ["Administration", "Equipment", "Operators", "Customers", "Jobs"];
  for (const group of groups) {
    const heading = document.createElement("p");
    heading.className = "nav-group";
    heading.textContent = group;
    navigation.append(heading);
    for (const [key, config] of Object.entries(resources)) {
      if (config.group !== group) continue;
      const button = document.createElement("button");
      button.className = "nav-button";
      button.dataset.resource = key;
      button.textContent = config.title;
      button.addEventListener("click", () => selectResource(key));
      navigation.append(button);
    }
  }
}

async function selectResource(key) {
  currentResource = key;
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.resource === key);
  });
  const config = resources[key];
  pageTitle.textContent = config.title;
  pageDescription.textContent = config.description;
  await loadRecords();
}

async function loadRecords() {
  try {
    const response = await fetch(`/api/${currentResource}?includeArchived=${showArchived.checked}`);
    if (!response.ok) throw new Error(await readError(response));
    records = await response.json();
    renderTable();
  } catch (error) {
    showToast(error.message);
  }
}

function renderTable() {
  const config = resources[currentResource];
  tableHead.replaceChildren();
  tableBody.replaceChildren();

  const headerRow = document.createElement("tr");
  for (const field of config.fields) {
    const heading = document.createElement("th");
    heading.textContent = field[1];
    headerRow.append(heading);
  }
  const actionHeading = document.createElement("th");
  actionHeading.textContent = "Actions";
  headerRow.append(actionHeading);
  tableHead.append(headerRow);

  recordCount.textContent = `${records.length} record${records.length === 1 ? "" : "s"}`;
  emptyState.hidden = records.length > 0;

  for (const record of records) {
    const row = document.createElement("tr");
    if (record.archived_at) row.className = "archived-row";
    for (const field of config.fields) {
      const cell = document.createElement("td");
      cell.textContent = formatValue(record, field);
      row.append(cell);
    }
    const actions = document.createElement("td");
    actions.className = "actions";
    const edit = actionButton("Edit", () => openDialog(record));
    actions.append(edit);
    if (record.archived_at) {
      actions.append(actionButton("Restore", () => changeArchive(record.id, "restore")));
    } else {
      actions.append(actionButton("Archive", () => changeArchive(record.id, "archive")));
    }
    actions.append(actionButton("Delete", () => deleteRecord(record.id), true));
    row.append(actions);
    tableBody.append(row);
  }
}

function formatValue(record, field) {
  const [name, , type, , choices, source, label] = field;
  const value = record[name];
  if (value === null || value === undefined || value === "") return "—";
  if (type === "number") return Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (type === "money") {
    return Number(value).toLocaleString(undefined, {
      style: "currency",
      currency: "USD"
    });
  }
  if (source) {
    const sourceRecord = (optionCache[source] ?? []).find((item) => item.id === value);
    return sourceRecord?.[label] ?? String(value);
  }
  return String(value);
}

function formatPhoneNumber(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return "";

  const countryCode = digits.length > 10 ? digits.slice(0, -10) : "";
  const nationalNumber = digits.length > 10 ? digits.slice(-10) : digits;
  const areaCode = nationalNumber.slice(0, 3);
  const exchange = nationalNumber.slice(3, 6);
  const lineNumber = nationalNumber.slice(6, 10);

  let formatted = "";
  if (countryCode) formatted = `${countryCode} `;
  if (areaCode) formatted += `(${areaCode}`;
  if (nationalNumber.length >= 3) formatted += ") ";
  if (exchange) formatted += exchange;
  if (lineNumber) formatted += `-${lineNumber}`;
  return formatted;
}

function actionButton(label, handler, danger = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `action-button${danger ? " danger" : ""}`;
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}

async function openDialog(record = null) {
  const config = resources[currentResource];
  recordForm.dataset.id = record?.id ?? "";
  dialogTitle.textContent = record ? `Edit ${config.title}` : `Add ${config.title}`;
  formFields.replaceChildren();

  for (const field of config.fields) {
    const [name, label, type, required, choices, source, optionLabel] = field;
    if (!record && currentResource === "employees" && name === "employee_number") {
      continue;
    }
    const wrapper = document.createElement("div");
    wrapper.className = `field${type === "textarea" ? " full" : ""}`;
    const labelElement = document.createElement("label");
    labelElement.htmlFor = `field-${name}`;
    labelElement.textContent = label;
    wrapper.append(labelElement);

    let input;
    if (type === "textarea") {
      input = document.createElement("textarea");
    } else if (type === "select") {
      input = document.createElement("select");
      const blank = document.createElement("option");
      blank.value = "";
      blank.textContent = "Select...";
      input.append(blank);
      if (source) {
        await loadOptions(source);
        for (const option of optionCache[source]) {
          const optionElement = document.createElement("option");
          optionElement.value = option.id;
          optionElement.textContent = option[optionLabel] ?? `#${option.id}`;
          input.append(optionElement);
        }
      } else {
        for (const choice of choices) {
          const optionElement = document.createElement("option");
          optionElement.value = choice;
          optionElement.textContent = choice;
          input.append(optionElement);
        }
      }
    } else {
      input = document.createElement("input");
      input.type = type;
      if (type === "number") input.step = "1";
      if (type === "money") {
        input.type = "text";
        input.inputMode = "decimal";
      }
    }

    input.id = `field-${name}`;
    input.name = name;
    input.required = Boolean(required);
    input.readOnly = currentResource === "employees" && name === "employee_number";
    if (record) input.value = record[name] ?? "";
    if (type === "tel") {
      input.value = formatPhoneNumber(input.value);
      input.addEventListener("input", () => {
        input.value = formatPhoneNumber(input.value);
      });
    }
    wrapper.append(input);
    formFields.append(wrapper);
  }

  dialog.showModal();
}

async function loadOptions(source) {
  if (optionCache[source]) return;
  const response = await fetch(`/api/${source}?includeArchived=true`);
  if (!response.ok) throw new Error(await readError(response));
  optionCache[source] = await response.json();
}

recordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = recordForm.dataset.id;
  const data = {};
  for (const field of resources[currentResource].fields) {
    const [name, , type] = field;
    if (!id && currentResource === "employees" && name === "employee_number") {
      continue;
    }
    const input = recordForm.elements.namedItem(name);
    const raw = input.value.trim();
    if (raw === "") data[name] = null;
    else if (type === "number") data[name] = Number(raw);
    else if (type === "money") data[name] = Number(raw);
    else if (type === "tel") data[name] = formatPhoneNumber(raw);
    else data[name] = raw;
  }

  try {
    const response = await fetch(
      `/api/${currentResource}${id ? `/${id}` : ""}`,
      {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }
    );
    if (!response.ok) throw new Error(await readError(response));
    dialog.close();
    await loadRecords();
    showToast(id ? "Record updated" : "Record added");
  } catch (error) {
    showToast(error.message);
  }
});

async function changeArchive(id, action) {
  try {
    const response = await fetch(`/api/${currentResource}/${id}/${action}`, { method: "POST" });
    if (!response.ok) throw new Error(await readError(response));
    await loadRecords();
    showToast(action === "archive" ? "Record archived" : "Record restored");
  } catch (error) {
    showToast(error.message);
  }
}

async function deleteRecord(id) {
  if (!window.confirm("Delete this record permanently? This cannot be undone.")) return;
  try {
    const response = await fetch(`/api/${currentResource}/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error(await readError(response));
    await loadRecords();
    showToast("Record deleted");
  } catch (error) {
    showToast(error.message);
  }
}

async function readError(response) {
  try {
    const body = await response.json();
    return body.error ?? "Request failed";
  } catch {
    return "Request failed";
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

addButton.addEventListener("click", () => openDialog());
showArchived.addEventListener("change", loadRecords);
closeDialog.addEventListener("click", () => dialog.close());
cancelDialog.addEventListener("click", () => dialog.close());
