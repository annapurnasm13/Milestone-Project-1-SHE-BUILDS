const STORAGE_KEY = "pennywise-transactions-v1";
const THEME_KEY = "pennywise-theme-v1";
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const form = document.querySelector("#transaction-form");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const list = document.querySelector("#transaction-list");
const emptyState = document.querySelector("#empty-state");
const listFooter = document.querySelector("#list-footer");
const filterInput = document.querySelector("#type-filter");
const searchInput = document.querySelector("#search-input");
const errors = { description: document.querySelector("#description-error"), amount: document.querySelector("#amount-error"), category: document.querySelector("#category-error"), date: document.querySelector("#date-error") };
let transactions = loadTransactions();

function loadTransactions() {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(items) ? items.filter((item) => item && typeof item.id === "string" && ["income", "expense"].includes(item.type) && Number.isFinite(Number(item.amount))) : [];
  } catch { return []; }
}
function saveTransactions() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }
  catch { document.querySelector("#form-error").textContent = "Your browser could not save changes. Check your storage settings."; }
}
function formatDate(value) {
  const date = new Date(value + "T00:00:00");
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}
function createRow(item) {
  const row = document.createElement("tr");
  const descCell = document.createElement("td");
  const descWrap = document.createElement("div");
  descWrap.className = "description-cell";
  const symbol = document.createElement("span");
  symbol.className = "transaction-symbol " + item.type;
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = item.type === "income" ? "↗" : "↙";
  const title = document.createElement("span");
  title.textContent = item.description;
  descWrap.append(symbol, title);
  descCell.append(descWrap);
  const categoryCell = document.createElement("td");
  const tag = document.createElement("span");
  tag.className = "category-tag";
  tag.textContent = item.category;
  categoryCell.append(tag);
  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(item.date);
  const amountCell = document.createElement("td");
  amountCell.className = "amount-cell " + item.type;
  amountCell.textContent = (item.type === "income" ? "+" : "−") + currency.format(Number(item.amount));
  const actionCell = document.createElement("td");
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete-button";
  remove.setAttribute("aria-label", "Delete " + item.description);
  remove.title = "Delete transaction";
  remove.textContent = "×";
  remove.addEventListener("click", () => {
    transactions = transactions.filter((transaction) => transaction.id !== item.id);
    saveTransactions();
    render();
  });
  actionCell.append(remove);
  row.append(descCell, categoryCell, dateCell, amountCell, actionCell);
  return row;
}
function render() {
  const income = transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + Number(item.amount), 0);
  const expenses = transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + Number(item.amount), 0);
  document.querySelector("#income-value").textContent = currency.format(income);
  document.querySelector("#expense-value").textContent = currency.format(expenses);
  document.querySelector("#balance-value").textContent = currency.format(income - expenses);
  const query = searchInput.value.trim().toLowerCase();
  const kind = filterInput.value;
  const visible = transactions.filter((item) => (kind === "all" || item.type === kind) && (item.description + " " + item.category).toLowerCase().includes(query));
  list.replaceChildren(...visible.map(createRow));
  emptyState.classList.toggle("visible", visible.length === 0);
  listFooter.hidden = visible.length === 0;
  const noMatch = transactions.length > 0 && visible.length === 0;
  emptyState.querySelector("h3").textContent = noMatch ? "No matches found" : "No transactions yet";
  emptyState.querySelector("p").textContent = noMatch ? "Try another search or filter to find a transaction." : "Add your first entry and your financial picture will start to take shape.";
  document.querySelector("#empty-add-button").hidden = noMatch;
  document.querySelector("#transaction-count").textContent = "Showing " + visible.length + (visible.length === 1 ? " transaction" : " transactions");
}
function clearErrors() {
  Object.entries(errors).forEach(([name, error]) => {
    error.textContent = "";
    form.elements[name].removeAttribute("aria-invalid");
  });
  document.querySelector("#form-error").textContent = "";
}
function validate() {
  clearErrors();
  const values = { description: descriptionInput.value.trim(), amount: Number(amountInput.value), category: categoryInput.value, date: dateInput.value, type: form.elements.type.value };
  let firstInvalid = null;
  function report(name, message) {
    errors[name].textContent = message;
    form.elements[name].setAttribute("aria-invalid", "true");
    if (!firstInvalid) firstInvalid = form.elements[name];
  }
  if (!values.description) report("description", "Please enter a description.");
  if (!amountInput.value.trim() || !Number.isFinite(values.amount) || values.amount <= 0) report("amount", "Enter an amount greater than zero.");
  if (!values.category) report("category", "Please choose a category.");
  if (!values.date || Number.isNaN(new Date(values.date + "T00:00:00").getTime())) report("date", "Please choose a valid date.");
  if (firstInvalid) firstInvalid.focus();
  return firstInvalid ? null : values;
}
form.addEventListener("change", (event) => {
  if (event.target.name === "type") {
    document.querySelector("#income-option").classList.toggle("selected", event.target.value === "income");
    document.querySelector("#expense-option").classList.toggle("selected", event.target.value === "expense");
  }
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = validate();
  if (!values) return;
  const id = globalThis.crypto && globalThis.crypto.randomUUID ? globalThis.crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
  transactions.unshift(Object.assign(values, { id }));
  saveTransactions();
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  document.querySelector("#income-option").classList.add("selected");
  document.querySelector("#expense-option").classList.remove("selected");
  filterInput.value = "all";
  searchInput.value = "";
  render();
  descriptionInput.focus();
});
document.querySelector("#theme-toggle").addEventListener("click", (event) => {
  document.body.classList.toggle("dark-theme");
  const dark = document.body.classList.contains("dark-theme");
  event.currentTarget.setAttribute("aria-label", "Switch to " + (dark ? "light" : "dark") + " mode");
  event.currentTarget.textContent = dark ? "☾" : "☼";
  try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch {}
});
document.querySelector("#export-button").addEventListener("click", () => {
  if (!transactions.length) {
    document.querySelector("#form-error").textContent = "Add a transaction before exporting your activity.";
    return;
  }
  const quote = (value) => '"' + String(value).replaceAll('"', '""') + '"';
  const rows = [["Description", "Type", "Category", "Date", "Amount"], ...transactions.map((item) => [item.description, item.type, item.category, item.date, Number(item.amount).toFixed(2)])];
  const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "pennywise-transactions-" + new Date().toISOString().slice(0, 10) + ".csv";
  link.click();
  URL.revokeObjectURL(url);
});
document.querySelector("#add-shortcut").addEventListener("click", () => descriptionInput.focus());
document.querySelector("#empty-add-button").addEventListener("click", () => descriptionInput.focus());
filterInput.addEventListener("change", render);
searchInput.addEventListener("input", render);
try {
  if (localStorage.getItem(THEME_KEY) === "dark") {
    document.body.classList.add("dark-theme");
    document.querySelector("#theme-toggle").setAttribute("aria-label", "Switch to light mode");
    document.querySelector("#theme-toggle").textContent = "☾";
  }
} catch {}
dateInput.value = new Date().toISOString().slice(0, 10);
document.querySelector("#welcome-date").textContent = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toUpperCase();
render();
