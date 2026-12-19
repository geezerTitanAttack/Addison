const dialog = document.querySelector("#entry-dialog");
const form = document.querySelector("#entry-form");
const entriesElement = document.querySelector("#entries");
const emptyState = document.querySelector("#empty-state");
const weekStrip = document.querySelector("#week-strip");
const toast = document.querySelector("#toast");
const calendarInput = document.querySelector("#calendar-input");

let timesheets = [];
let operators = [];
let jobs = [];
let equipment = [];
let customers = [];
let selectedDate = toDateKey(new Date());

initialize();

async function initialize() {
  await Promise.all([loadTimesheets(), loadLookupOptions()]);
  if (timesheets.length) {
    const latest = timesheets
      .map((entry) => entry.work_date)
      .filter(Boolean)
      .sort()
      .at(-1);
    if (latest) selectedDate = latest;
  }
  setupDialogOptions();
  bindEvents();
  render();
}

async function loadTimesheets() {
  const response = await fetch("/api/timesheets?includeArchived=false");
  if (!response.ok) throw new Error(await readError(response));
  timesheets = await response.json();
}

async function loadLookupOptions() {
  const [operatorRows, jobRows, equipmentRows, customerRows] = await Promise.all(
    ["operators", "jobs", "equipment", "customers"].map(loadResource)
  );
  operators = operatorRows;
  jobs = jobRows;
  equipment = equipmentRows;
  customers = customerRows;
}

async function loadResource(resource) {
  const response = await fetch(`/api/${resource}?includeArchived=false`);
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

function bindEvents() {
  document.querySelector("#add-entry").addEventListener("click", openDialog);
  document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
  document.querySelector("#previous-week").addEventListener("click", () => shiftWeek(-7));
  document.querySelector("#next-week").addEventListener("click", () => shiftWeek(7));
  document.querySelector("#calendar-button").addEventListener("click", () => {
    calendarInput.showPicker?.();
    calendarInput.click();
  });
  calendarInput.addEventListener("change", () => {
    if (calendarInput.value) {
      selectedDate = calendarInput.value;
      render();
    }
  });

  document.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      if (button.dataset.view !== "timesheets") {
        showToast(`${button.textContent.trim()} view is managed in the admin workspace`);
      }
    });
  });

  form.addEventListener("submit", saveEntry);
  document.querySelector("#field-equipment_number").addEventListener("change", updateRate);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

function setupDialogOptions() {
  const operatorSelect = document.querySelector("#field-operator_number");
  const jobSelect = document.querySelector("#field-job_number");
  const equipmentSelect = document.querySelector("#field-equipment_number");

  fillSelect(
    operatorSelect,
    operators,
    "operator_number",
    (operator) => `${operator.operator_number} - ${operator.operator_name}`
  );
  fillSelect(
    jobSelect,
    jobs,
    "job_number",
    (job) => `${job.job_number}${job.job_description ? ` - ${job.job_description}` : ""}`
  );
  fillSelect(
    equipmentSelect,
    equipment,
    "equipment_number",
    (item) => `${item.equipment_number}${item.description ? ` - ${item.description}` : ""}`
  );
}

function fillSelect(select, rows, valueField, labelFunction) {
  select.replaceChildren();
  const blank = new Option("Select...", "");
  select.append(blank);
  rows.forEach((row) => {
    select.append(new Option(labelFunction(row), row[valueField]));
  });
}

function openDialog() {
  form.reset();
  document.querySelector("#field-work_date").value = selectedDate;
  if (operators[0]) document.querySelector("#field-operator_number").value = operators[0].operator_number;
  if (jobs[0]) document.querySelector("#field-job_number").value = jobs[0].job_number;
  if (equipment[0]) {
    document.querySelector("#field-equipment_number").value = equipment[0].equipment_number;
  }
  document.querySelector("#field-hours").value = "";
  updateRate();
  dialog.showModal();
}

function updateRate() {
  const equipmentNumber = document.querySelector("#field-equipment_number").value;
  const item = equipment.find((row) => row.equipment_number === equipmentNumber);
  document.querySelector("#field-rate").value = item?.rental_rate ?? "";
}

async function saveEntry(event) {
  event.preventDefault();
  const data = {
    work_date: document.querySelector("#field-work_date").value,
    operator_number: document.querySelector("#field-operator_number").value,
    job_number: document.querySelector("#field-job_number").value,
    equipment_number: document.querySelector("#field-equipment_number").value,
    rate: Number(document.querySelector("#field-rate").value),
    hours: Number(document.querySelector("#field-hours").value)
  };

  if (!data.operator_number || !data.job_number || !data.equipment_number) {
    showToast("Choose an operator, job, and equipment");
    return;
  }

  try {
    const response = await fetch("/api/timesheets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error(await readError(response));
    const created = await response.json();
    timesheets.unshift(created);
    selectedDate = created.work_date;
    dialog.close();
    render();
    showToast("Time entry saved");
  } catch (error) {
    showToast(error.message);
  }
}

function render() {
  renderPeriod();
  renderWeek();
  renderEntries();
  renderSummary();
}

function renderPeriod() {
  const selected = parseDate(selectedDate);
  const weekStart = startOfWeek(selected);
  const weekEnd = addDays(weekStart, 6);
  document.querySelector("#period-dates").textContent =
    `${formatShortDate(weekStart)} - ${formatShortDate(weekEnd)}`;

  const today = new Date();
  document.querySelector("#period-label").textContent =
    weekStart.getTime() === startOfWeek(today).getTime() ? "This week" : "Selected week";
  calendarInput.value = selectedDate;
}

function renderWeek() {
  weekStrip.replaceChildren();
  const start = startOfWeek(parseDate(selectedDate));
  for (let index = 0; index < 7; index++) {
    const date = addDays(start, index);
    const key = toDateKey(date);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `day-button${key === selectedDate ? " active" : ""}`;
    button.dataset.date = key;
    button.innerHTML = `<span>${date.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}</span><strong>${date.getDate()}</strong>`;
    button.addEventListener("click", () => {
      selectedDate = key;
      render();
    });
    weekStrip.append(button);
  }
}

function renderEntries() {
  const dayEntries = timesheets.filter((entry) => entry.work_date === selectedDate);
  entriesElement.replaceChildren();
  document.querySelector("#entry-count").textContent =
    `${dayEntries.length} ${dayEntries.length === 1 ? "entry" : "entries"}`;
  document.querySelector("#selected-date-label").textContent = formatSelectedDate(selectedDate);
  emptyState.hidden = dayEntries.length > 0;

  dayEntries.forEach((entry) => {
    const job = jobs.find((row) => row.job_number === entry.job_number);
    const customer = customers.find((row) => row.id === job?.customer_id);
    const item = equipment.find((row) => row.equipment_number === entry.equipment_number);
    const card = document.createElement("article");
    card.className = "entry-card";
    card.innerHTML = `
      <div class="entry-accent"></div>
      <div class="entry-main">
        <strong class="entry-job">${escapeHtml(job?.job_number ?? entry.job_number)}</strong>
        <span class="entry-description">${escapeHtml(job?.job_description || customer?.customer_name || "Timesheet entry")}</span>
        <div class="entry-meta">
          <span>${escapeHtml(item?.description || entry.equipment_number)}</span>
          <span class="entry-divider">/</span>
          <b>${formatCurrency(entry.rate)} / hr</b>
        </div>
      </div>
      <div class="entry-hours">
        <strong>${Number(entry.hours ?? 0).toFixed(1)}</strong>
        <span>hours</span>
      </div>
    `;
    entriesElement.append(card);
  });
}

function renderSummary() {
  const start = startOfWeek(parseDate(selectedDate));
  const end = addDays(start, 7);
  const weekEntries = timesheets.filter((entry) => {
    const date = parseDate(entry.work_date);
    return date >= start && date < end;
  });
  const hours = weekEntries.reduce((sum, entry) => sum + Number(entry.hours || 0), 0);
  const earnings = weekEntries.reduce(
    (sum, entry) => sum + Number(entry.hours || 0) * Number(entry.rate || 0),
    0
  );
  document.querySelector("#total-hours").textContent = hours.toFixed(1);
  document.querySelector("#total-earnings").textContent =
    earnings.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function shiftWeek(days) {
  selectedDate = toDateKey(addDays(parseDate(selectedDate), days));
  render();
}

function startOfWeek(date) {
  const result = new Date(date);
  const day = result.getDay();
  const difference = day === 0 ? -6 : 1 - day;
  result.setDate(result.getDate() + difference);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatShortDate(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatSelectedDate(value) {
  const date = parseDate(value);
  const today = toDateKey(new Date());
  if (value === today) return "Today";
  return date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  });
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = String(value);
  return element.innerHTML;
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
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("visible"), 2600);
}
