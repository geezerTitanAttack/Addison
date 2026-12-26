const phone = document.querySelector(".phone");
const loadingScreen = document.querySelector("#loading-screen");
const signInScreen = document.querySelector("#sign-in-screen");
const formScreen = document.querySelector("#form-screen");
const reviewScreen = document.querySelector("#review-screen");
const entryForm = document.querySelector("#entry-form");
const toast = document.querySelector("#toast");
const canvas = document.querySelector("#signature-pad");
const context = canvas.getContext("2d");
const consent = document.querySelector("#authorization-consent");
const submitButton = document.querySelector("#submit-entry");

let lookup = { operators: [], jobs: [], equipment: [], customers: [] };
let signed = false;
let drawing = false;
let entry = null;
let signedOperator = null;
let lookupLinksInitialized = false;

initialize();

async function initialize() {
  showLoading();
  updateStatusTime();
  window.setInterval(updateStatusTime, 30000);
  setupSignaturePad();
  bindEvents();

  const minimumDisplayTime = new Promise((resolve) => window.setTimeout(resolve, 3000));
  const loadingPercentage = animateLoadingPercentage(3000);
  await Promise.all([minimumDisplayTime, loadingPercentage]);

  const indicator = document.querySelector(".loading-progress");
  const indicatorContainer = document.querySelector(".loading-indicator");
  indicator.classList.add("complete");
  indicatorContainer.setAttribute("aria-valuenow", "100");
  document.querySelector("#loading-percentage").textContent = "100%";
  window.setTimeout(showSignIn, 350);
}

function animateLoadingPercentage(duration) {
  const percentage = document.querySelector("#loading-percentage");
  const indicatorContainer = document.querySelector(".loading-indicator");

  return new Promise((resolve) => {
    const startedAt = performance.now();

    function update(now) {
      const elapsed = now - startedAt;
      const progress = Math.min(elapsed / duration, 1);
      const value = Math.round(progress * 100);
      percentage.textContent = `${value}%`;
      indicatorContainer.setAttribute("aria-valuenow", String(value));

      if (progress < 1) {
        window.requestAnimationFrame(update);
      } else {
        resolve();
      }
    }

    window.requestAnimationFrame(update);
  });
}

function showLoading() {
  loadingScreen.hidden = false;
  signInScreen.hidden = true;
  formScreen.hidden = true;
  reviewScreen.hidden = true;
  phone.dataset.view = "loading";
}

function updateStatusTime() {
  const time = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  document.querySelector("#status-time").textContent = time;
  document.querySelector("#loading-status-time").textContent = time;
}

async function loadLookups() {
  const [operators, jobs, equipment, customers] = await Promise.all([
    loadResource("operators"),
    loadResource("jobs"),
    loadResource("equipment"),
    loadResource("customers")
  ]);
  lookup = { operators, jobs, equipment, customers };
}

async function loadResource(resource) {
  const response = await fetch(`/api/${resource}?includeArchived=false`, {
    headers: { Authorization: `Bearer ${signedOperator.token}` }
  });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

function setupLookupLinks() {
  fillDataList("operator-options", lookup.operators, "operator_name");
  fillDataList("equipment-options", lookup.equipment, "equipment_number");
  fillJobOptions();
  if (lookupLinksInitialized) {
    updateJobDetails();
    return;
  }
  lookupLinksInitialized = true;

  document.querySelector("#operator_name").addEventListener("change", () => {
    const operator = lookup.operators.find(
      (item) => item.operator_name === document.querySelector("#operator_name").value
    );
    if (operator?.default_equipment_number) {
      document.querySelector("#equipment_number").value = operator.default_equipment_number;
      updateEquipmentDescription();
    }
  });

  document.querySelector("#equipment_number").addEventListener("change", updateEquipmentDescription);
  document.querySelector("#job_number").addEventListener("change", updateJobDetails);
  document.querySelector("#job_number").addEventListener("input", updateJobDetails);
  updateJobDetails();
}

function fillDataList(id, rows, field) {
  const list = document.querySelector(`#${id}`);
  list.replaceChildren();
  for (const row of rows) {
    if (!row[field]) continue;
    const option = document.createElement("option");
    option.value = row[field];
    list.append(option);
  }
}

function fillJobOptions() {
  const select = document.querySelector("#job_number");
  select.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select a job";
  select.append(placeholder);

  for (const job of lookup.jobs) {
    if (!job.job_number) continue;
    const option = document.createElement("option");
    option.value = job.job_number;
    option.textContent = job.job_description
      ? `${job.job_number} - ${job.job_description}`
      : job.job_number;
    select.append(option);
  }
}

function setupPinInputs() {
  const digits = Array.from(document.querySelectorAll(".pin-digit"));
  digits.forEach((digit, index) => {
    digit.addEventListener("input", () => {
      digit.value = digit.value.replace(/\D/g, "").slice(-1);
      if (digit.value && index < digits.length - 1) digits[index + 1].focus();
    });
    digit.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !digit.value && index > 0) {
        digits[index - 1].focus();
      }
    });
  });
  document.querySelector("#sign-in-phone").addEventListener("input", (event) => {
    event.target.value = formatPhoneInput(event.target.value);
  });
}

async function signIn(event) {
  event.preventDefault();
  const phone = document.querySelector("#sign-in-phone").value;
  const pin = Array.from(document.querySelectorAll(".pin-digit"))
    .map((digit) => digit.value)
    .join("");
  if (!/^\d{10}$/.test(phone.replace(/\D/g, "")) || !/^\d{6}$/.test(pin)) {
    showToast("Enter a 10-digit phone number and 6-digit PIN");
    return;
  }

  const signInButton = document.querySelector("#sign-in-button");
  signInButton.disabled = true;
  signInButton.textContent = "Signing in...";
  try {
    const response = await fetch("/api/auth/operator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, pin })
    });
    if (!response.ok) throw new Error(await readError(response));
    const result = await response.json();
    signedOperator = { ...result.operator, token: result.token };
    await loadLookups();
    setupLookupLinks();
    document.querySelector("#operator_name").value = signedOperator.operator_name ?? "";
    if (signedOperator.default_equipment_number) {
      document.querySelector("#equipment_number").value =
        signedOperator.default_equipment_number;
      updateEquipmentDescription();
    }
    if (signedOperator.current_job) {
      document.querySelector("#job_number").value = signedOperator.current_job;
      updateJobDetails();
    }
    showForm();
    showToast(`Welcome, ${signedOperator.operator_name}`);
  } catch (error) {
    signedOperator = null;
    showToast(error.message);
  } finally {
    signInButton.disabled = false;
    signInButton.textContent = "Sign in";
  }
}

function showSignIn() {
  loadingScreen.hidden = true;
  signInScreen.hidden = false;
  formScreen.hidden = true;
  reviewScreen.hidden = true;
  phone.dataset.view = "signin";
}

function updateEquipmentDescription() {
  const equipmentNumber = document.querySelector("#equipment_number").value.trim();
  const item = lookup.equipment.find((row) => row.equipment_number === equipmentNumber);
  if (item?.description) {
    document.querySelector("#equipment_description").value = item.description;
  }
}

function updateJobDetails() {
  const jobNumber = document.querySelector("#job_number").value.trim();
  const item = lookup.jobs.find((row) => row.job_number === jobNumber);
  if (item?.job_description) {
    document.querySelector("#job_description").value = item.job_description;
  } else {
    document.querySelector("#job_description").value = "";
  }
  const customer = lookup.customers.find(
    (row) => row.id === item?.customer_id
  );
  document.querySelector("#customer_name").value = customer?.customer_name ?? "";
}

function bindEvents() {
  setupPinInputs();
  document.querySelector("#sign-in-form").addEventListener("submit", signIn);
  document.querySelector("#forgot-pin").addEventListener("click", () => {
    showToast("Call Corey at 909.822.8282");
  });
  entryForm.onsubmit = (event) => {
    event.preventDefault();
    prepareReview();
  };
  document.querySelector("#edit-details").addEventListener("click", showForm);
  document.querySelector("#clear-signature").addEventListener("click", clearSignature);
  consent.addEventListener("change", updateSubmitState);
  submitButton.addEventListener("click", submitEntry);
}

function prepareReview() {
  if (!entryForm.reportValidity()) return;
  const operatorName = document.querySelector("#operator_name").value.trim();
  const operator = signedOperator ??
    lookup.operators.find((item) => item.operator_name === operatorName);
  entry = {
    work_date: toDateKey(new Date()),
    operator_number: operator?.operator_number ?? operatorName,
    job_number: document.querySelector("#job_number").value.trim(),
    equipment_number: document.querySelector("#equipment_number").value.trim(),
    rate: lookup.equipment.find(
      (item) => item.equipment_number === document.querySelector("#equipment_number").value.trim()
    )?.rental_rate ?? 0,
    hours: Number(document.querySelector("#hours").value)
  };

  document.querySelector("#review-hours").textContent =
    `${Number(entry.hours).toFixed(2)} hrs`;
  document.querySelector("#review-equipment-number").textContent = entry.equipment_number;
  document.querySelector("#review-operator").textContent = operatorName;
  document.querySelector("#review-job-number").textContent = entry.job_number;
  document.querySelector("#review-customer-name").textContent =
    document.querySelector("#customer_name").value.trim() || "Not entered";
  document.querySelector("#review-equipment-description").textContent =
    document.querySelector("#equipment_description").value.trim();
  document.querySelector("#review-job-description").textContent =
    document.querySelector("#job_description").value.trim();

  showReview();
}

function showReview() {
  signInScreen.hidden = true;
  formScreen.hidden = true;
  reviewScreen.hidden = false;
  phone.dataset.view = "review";
  consent.checked = false;
  clearSignature();
  window.scrollTo(0, 0);
}

function showForm() {
  signInScreen.hidden = true;
  reviewScreen.hidden = true;
  formScreen.hidden = false;
  phone.dataset.view = "form";
  window.scrollTo(0, 0);
}

function setupSignaturePad() {
  context.strokeStyle = "#1f2633";
  context.lineWidth = 2;
  context.lineCap = "round";
  context.lineJoin = "round";
  drawBaseline();

  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    const source = event.touches?.[0] ?? event;
    return {
      x: (source.clientX - rect.left) * (canvas.width / rect.width),
      y: (source.clientY - rect.top) * (canvas.height / rect.height)
    };
  };

  canvas.addEventListener("pointerdown", (event) => {
    drawing = true;
    canvas.setPointerCapture?.(event.pointerId);
    const start = point(event);
    context.beginPath();
    context.moveTo(start.x, start.y);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const next = point(event);
    context.lineTo(next.x, next.y);
    context.stroke();
  });
  canvas.addEventListener("pointerup", () => {
    drawing = false;
    signed = hasSignature();
    updateSubmitState();
  });
  canvas.addEventListener("pointerleave", () => { drawing = false; });
}

function drawBaseline() {
  context.beginPath();
  context.moveTo(16, 98);
  context.lineTo(canvas.width - 16, 98);
  context.strokeStyle = "#c9cfd9";
  context.lineWidth = 1;
  context.stroke();
  context.strokeStyle = "#1f2633";
  context.lineWidth = 2;
}

function clearSignature() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  drawBaseline();
  signed = false;
  updateSubmitState();
}

function hasSignature() {
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] !== 0 && !(pixels[index] > 190 && pixels[index + 1] > 190 && pixels[index + 2] > 190)) {
      return true;
    }
  }
  return false;
}

function updateSubmitState() {
  submitButton.disabled = !(consent.checked && signed);
}

function formatPhoneInput(value) {
  const digits = String(value).replace(/\D/g, "").slice(0, 10);
  if (digits.length < 4) return digits;
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

async function submitEntry() {
  if (!entry || submitButton.disabled) return;
  if (!signedOperator) {
    showSignIn();
    showToast("Sign in before submitting time");
    return;
  }
  submitButton.disabled = true;
  submitButton.textContent = "Saving...";

  try {
    const response = await fetch("/api/timesheets", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${signedOperator.token}`
      },
      body: JSON.stringify(entry)
    });
    if (!response.ok) throw new Error(await readError(response));
    showToast("Time entry recorded");
    entryForm.reset();
    consent.checked = false;
    clearSignature();
    window.setTimeout(showForm, 700);
  } catch (error) {
    showToast(error.message);
  } finally {
    submitButton.textContent = "Submit";
    updateSubmitState();
  }
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
