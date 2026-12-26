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
      ["operator_number", "Operator Number", "select", true, null, "employees", ["employee_number", "name"], "employee_number", false, ["title", "Operator"]],
      ["operator_name", "Operator Name", "text", true],
      ["password_pin", "Password PIN", "pin", true],
      ["operator_phone_number", "Operator Phone Number", "tel"],
      ["default_equipment_number", "Default Equipment Number", "select", false, null, "equipment", "equipment_number", "equipment_number"],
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
      ["job_address", "Job Address", "textarea"],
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
      ["title", "Title", "select", false, ["Executive", "Office/Dispatch", "Maintenance", "Operator"]],
      ["phone", "Employee Phone Number", "tel"],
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
  },
  timesheets: {
    group: "Administration",
    title: "Timesheets",
    description: "Track operator hours, jobs, and equipment rates.",
    fields: [
      ["work_date", "Date", "date", true],
      ["operator_number", "Operator Number", "select", true, null, "operators", "operator_number", "operator_number", true],
      ["operator_name", "Operator Name", "computed"],
      ["job_number", "Job Number/Description", "select", true, null, "jobs", ["job_number", "job_description"], "job_number", true],
      ["customer_name", "Customer Name", "computed"],
      ["equipment_number", "Equipment", "select", true, null, "equipment", ["equipment_number", "description"], "equipment_number", true],
      ["rate", "Rate", "money"],
      ["hours", "Hours", "number"]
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
const authScreen = document.querySelector("#auth-screen");
const adminLoginForm = document.querySelector("#admin-login-form");
const authError = document.querySelector("#auth-error");
const appSidebar = document.querySelector("#app-sidebar");
const appMain = document.querySelector("#app-main");

let currentResource = "equipment";
let records = [];
let optionCache = {};
let authToken = sessionStorage.getItem("addisonAdminToken") ?? "";

adminLoginForm.addEventListener("submit", signIn);
document.querySelector("#logout-button").addEventListener("click", signOut);
if (authToken) void resumeSession();

async function signIn(event) {
  event.preventDefault();
  authError.textContent = "";
  const form = new FormData(adminLoginForm);
  try {
    const response = await fetch("/api/auth/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: form.get("username"),
        password: form.get("password")
      })
    });
    if (!response.ok) throw new Error(await readError(response));
    const result = await response.json();
    authToken = result.token;
    sessionStorage.setItem("addisonAdminToken", authToken);
    await showAdmin();
  } catch (error) {
    authError.textContent = error.message;
  }
}

async function resumeSession() {
  try {
    const response = await apiFetch("/api/equipment");
    if (!response.ok) throw new Error(await readError(response));
    await showAdmin();
  } catch {
    signOut();
  }
}

async function showAdmin() {
  authScreen.hidden = true;
  appSidebar.hidden = false;
  appMain.hidden = false;
  buildNavigation();
  await selectResource("equipment");
}

function signOut() {
  authToken = "";
  sessionStorage.removeItem("addisonAdminToken");
  appSidebar.hidden = true;
  appMain.hidden = true;
  authScreen.hidden = false;
  adminLoginForm.reset();
  authError.textContent = "";
}

async function apiFetch(url, options = {}) {
  const headers = new Headers(options.headers ?? {});
  if (authToken) headers.set("Authorization", `Bearer ${authToken}`);
  const response = await fetch(url, { ...options, headers });
  if (response.status === 401) signOut();
  return response;
}

function buildNavigation() {
  navigation.replaceChildren();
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
    const response = await apiFetch(`/api/${currentResource}?includeArchived=${showArchived.checked}`);
    if (!response.ok) throw new Error(await readError(response));
    records = await response.json();
    if (currentResource === "timesheets") {
      await Promise.all(["operators", "jobs", "customers", "equipment"].map(loadOptions));
    }
    if (currentResource === "operators") {
      await Promise.all(["employees", "equipment"].map(loadOptions));
    }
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
  const [name, , type, , choices, source, label, valueField] = field;
  const value = record[name];
  if (type === "computed" && currentResource === "timesheets") {
    return getTimesheetLookupValue(record, name);
  }
  if (type === "pin" && value) return "******";
  if (value === null || value === undefined || value === "") return "—";
  if (type === "tel") return formatPhoneNumber(value);
  if (type === "number") return Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (type === "money") {
    return Number(value).toLocaleString(undefined, {
      style: "currency",
      currency: "USD"
    });
  }
  if (source) {
    const sourceRecord = (optionCache[source] ?? []).find((item) =>
      String(item[valueField] ?? item.id) === String(value)
    );
    if (sourceRecord) {
      const labels = Array.isArray(label) ? label : [label];
      return labels.map((fieldName) => sourceRecord[fieldName]).filter(Boolean).join(" - ");
    }
  }
  return String(value);
}

function getTimesheetLookupValue(record, name) {
  if (name === "operator_name") {
    return optionCache.operators?.find(
      (operator) => operator.operator_number === record.operator_number
    )?.operator_name ?? "—";
  }
  if (name === "customer_name") {
    const job = optionCache.jobs?.find((item) => item.job_number === record.job_number);
    return optionCache.customers?.find(
      (customer) => customer.id === job?.customer_id
    )?.customer_name ?? "—";
  }
  return "—";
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
    const [name, label, type, required, choices, source, optionLabel, valueField, activeOnly, optionFilter] = field;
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
        const options = optionCache[source].filter((option) =>
          (!activeOnly || !option.archived_at ||
            String(option[valueField] ?? option.id) === String(record?.[name])) &&
          (!optionFilter || option[optionFilter[0]] === optionFilter[1])
        );
        for (const option of options) {
          const optionElement = document.createElement("option");
          optionElement.value = option[valueField] ?? option.id;
          const labels = Array.isArray(optionLabel) ? optionLabel : [optionLabel];
          optionElement.textContent = labels.map((fieldName) => option[fieldName])
            .filter(Boolean).join(" - ") || `#${option.id}`;
          input.append(optionElement);
        }
        if (
          currentResource === "operators" &&
          name === "operator_number" &&
          record &&
          !options.some((option) =>
            String(option[valueField] ?? option.id) === String(record[name])
          )
        ) {
          const legacyOption = document.createElement("option");
          legacyOption.value = record[name];
          legacyOption.textContent = record[name];
          input.append(legacyOption);
        }
      } else {
        for (const choice of choices) {
          const optionElement = document.createElement("option");
          optionElement.value = choice;
          optionElement.textContent = choice;
          input.append(optionElement);
        }
        if (record?.[name] && !choices.includes(record[name])) {
          const legacyOption = document.createElement("option");
          legacyOption.value = record[name];
          legacyOption.textContent = record[name];
          input.append(legacyOption);
        }
      }
    } else {
      input = document.createElement("input");
      input.type = type === "computed" ? "text" : type;
      if (type === "pin") {
        input.type = "password";
        input.inputMode = "numeric";
        input.pattern = "[0-9]{6}";
        input.maxLength = 6;
      }
      if (type === "number") {
        input.step = currentResource === "timesheets" && name === "hours" ? "0.01" : "1";
      }
      if (type === "money") {
        input.type = "text";
        input.inputMode = "decimal";
      }
    }

    input.id = `field-${name}`;
    input.name = name;
    input.required = Boolean(required);
    input.readOnly = type === "computed" ||
      (currentResource === "timesheets" && type === "money") ||
      (currentResource === "operators" && ["operator_name", "operator_phone_number"].includes(name)) ||
      (currentResource === "employees" && name === "employee_number");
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

  if (currentResource === "timesheets") {
    setupTimesheetLookups(Boolean(record));
  }
  if (currentResource === "operators") {
    setupOperatorLookups(Boolean(record));
  }
  dialog.showModal();
}

function setupOperatorLookups(isEditing) {
  const operatorNumber = document.querySelector("#field-operator_number");
  const operatorName = document.querySelector("#field-operator_name");
  const operatorPhone = document.querySelector("#field-operator_phone_number");
  const updateOperator = (preserveExisting = false) => {
    const employee = optionCache.employees?.find((item) =>
      item.title === "Operator" && item.employee_number === operatorNumber.value
    );
    if (employee) {
      operatorName.value = employee.name ?? "";
      operatorPhone.value = formatPhoneNumber(employee.phone);
    } else if (!preserveExisting) {
      operatorName.value = "";
      operatorPhone.value = "";
    }
  };

  operatorNumber.addEventListener("change", () => updateOperator());
  updateOperator(isEditing);
}

function setupTimesheetLookups(isEditing) {
  const operatorNumber = document.querySelector("#field-operator_number");
  const operatorName = document.querySelector("#field-operator_name");
  const jobNumber = document.querySelector("#field-job_number");
  const customerName = document.querySelector("#field-customer_name");
  const equipmentNumber = document.querySelector("#field-equipment_number");
  const rate = document.querySelector("#field-rate");

  const updateOperator = () => {
    operatorName.value = optionCache.operators?.find(
      (operator) => operator.operator_number === operatorNumber.value
    )?.operator_name ?? "";
  };
  const updateCustomer = () => {
    const job = optionCache.jobs?.find((item) => item.job_number === jobNumber.value);
    customerName.value = optionCache.customers?.find(
      (customer) => customer.id === job?.customer_id
    )?.customer_name ?? "";
  };
  const updateRate = () => {
    const equipment = optionCache.equipment?.find(
      (item) => item.equipment_number === equipmentNumber.value
    );
    rate.value = equipment?.rental_rate ?? "";
  };

  operatorNumber.addEventListener("change", updateOperator);
  jobNumber.addEventListener("change", updateCustomer);
  equipmentNumber.addEventListener("change", updateRate);
  updateOperator();
  updateCustomer();
  if (!isEditing) updateRate();
}

async function loadOptions(source) {
  if (optionCache[source]) return;
  const response = await apiFetch(`/api/${source}?includeArchived=true`);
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
    const response = await apiFetch(
      `/api/${currentResource}${id ? `/${id}` : ""}`,
      {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }
    );
    if (!response.ok) throw new Error(await readError(response));
    dialog.close();
    optionCache = {};
    await loadRecords();
    showToast(id ? "Record updated" : "Record added");
  } catch (error) {
    showToast(error.message);
  }
});

async function changeArchive(id, action) {
  try {
    const response = await apiFetch(`/api/${currentResource}/${id}/${action}`, { method: "POST" });
    if (!response.ok) throw new Error(await readError(response));
    optionCache = {};
    await loadRecords();
    showToast(action === "archive" ? "Record archived" : "Record restored");
  } catch (error) {
    showToast(error.message);
  }
}

async function deleteRecord(id) {
  if (!window.confirm("Delete this record permanently? This cannot be undone.")) return;
  try {
    const response = await apiFetch(`/api/${currentResource}/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error(await readError(response));
    optionCache = {};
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
