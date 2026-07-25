/* ================================================================
   Expense & Budget Visualizer — script.js
   Covers tasks 3-10:
     3.  Data layer (LocalStorage + in-memory array)
     4.  Input form validation & add-transaction logic
     5.  Transaction list rendering & delete
     6.  Total balance display (auto-update)
     7.  Pie chart (canvas, auto-update)
     8.  Sort by amount (asc / desc toggle)
     9.  Budget limit highlight
     10. Dark / light mode toggle (persisted)
   ================================================================ */

'use strict';

/* ================================================================
   TASK 3 — DATA LAYER
   ================================================================ */

const STORAGE_KEY_TRANSACTIONS = 'ebv_transactions';
const STORAGE_KEY_BUDGET        = 'ebv_budget';
const STORAGE_KEY_THEME         = 'ebv_theme';

/** Category display config (emoji + CSS colour token) */
const CATEGORIES = {
  Food:      { emoji: '🍔', color: '#f97316' },
  Transport: { emoji: '🚌', color: '#3b82f6' },
  Fun:       { emoji: '🎉', color: '#a855f7' },
};

/**
 * Load transactions array from LocalStorage.
 * Returns a plain JS array; falls back to [] on parse error.
 * @returns {Array<{id:string, name:string, amount:number, category:string, createdAt:number}>}
 */
function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Persist the current transactions array to LocalStorage.
 * @param {Array} transactions
 */
function saveTransactions(transactions) {
  localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
}

/**
 * Load budget limit from LocalStorage.
 * Returns a positive number, or null if not set.
 * @returns {number|null}
 */
function loadBudget() {
  const raw = localStorage.getItem(STORAGE_KEY_BUDGET);
  const val = parseFloat(raw);
  return raw !== null && !isNaN(val) && val > 0 ? val : null;
}

/**
 * Persist budget limit.
 * @param {number|null} value
 */
function saveBudget(value) {
  if (value === null || value <= 0) {
    localStorage.removeItem(STORAGE_KEY_BUDGET);
  } else {
    localStorage.setItem(STORAGE_KEY_BUDGET, String(value));
  }
}

/**
 * Generate a simple unique ID.
 * @returns {string}
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* In-memory working state */
let transactions = loadTransactions();   // full master list
let sortOrder    = null;                 // null | 'asc' | 'desc'
let budgetLimit  = loadBudget();         // number | null


/* ================================================================
   TASK 4 — INPUT FORM: VALIDATION & ADD TRANSACTION
   ================================================================ */

const form         = document.getElementById('transaction-form');
const inputName    = document.getElementById('item-name');
const inputAmount  = document.getElementById('item-amount');
const inputCat     = document.getElementById('item-category');
const errorName    = document.getElementById('name-error');
const errorAmount  = document.getElementById('amount-error');
const errorCat     = document.getElementById('category-error');

/**
 * Show or clear a validation error on a field.
 * @param {HTMLElement} field   - the input / select element
 * @param {HTMLElement} errEl  - the error span
 * @param {string}      msg    - empty string = valid
 */
function setFieldError(field, errEl, msg) {
  errEl.textContent = msg;
  if (msg) {
    field.classList.add('invalid');
    field.setAttribute('aria-invalid', 'true');
  } else {
    field.classList.remove('invalid');
    field.removeAttribute('aria-invalid');
  }
}

/**
 * Validate all form fields.
 * Returns true if valid, false otherwise.
 * @returns {boolean}
 */
function validateForm() {
  let valid = true;

  const name = inputName.value.trim();
  if (!name) {
    setFieldError(inputName, errorName, 'Item name is required.');
    valid = false;
  } else if (name.length > 60) {
    setFieldError(inputName, errorName, 'Name must be 60 characters or fewer.');
    valid = false;
  } else {
    setFieldError(inputName, errorName, '');
  }

  const amount = parseFloat(inputAmount.value);
  if (inputAmount.value.trim() === '' || isNaN(amount)) {
    setFieldError(inputAmount, errorAmount, 'Amount is required.');
    valid = false;
  } else if (amount <= 0) {
    setFieldError(inputAmount, errorAmount, 'Amount must be greater than 0.');
    valid = false;
  } else if (amount > 1_000_000) {
    setFieldError(inputAmount, errorAmount, 'Amount is too large (max $1,000,000).');
    valid = false;
  } else {
    setFieldError(inputAmount, errorAmount, '');
  }

  if (!inputCat.value) {
    setFieldError(inputCat, errorCat, 'Please select a category.');
    valid = false;
  } else {
    setFieldError(inputCat, errorCat, '');
  }

  return valid;
}

/* Clear field errors on input so the user gets immediate feedback */
inputName.addEventListener('input', () => setFieldError(inputName, errorName, ''));
inputAmount.addEventListener('input', () => setFieldError(inputAmount, errorAmount, ''));
inputCat.addEventListener('change', () => setFieldError(inputCat, errorCat, ''));

/** Handle form submission */
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const transaction = {
    id:        generateId(),
    name:      inputName.value.trim(),
    amount:    parseFloat(parseFloat(inputAmount.value).toFixed(2)),
    category:  inputCat.value,
    createdAt: Date.now(),
  };

  transactions.push(transaction);
  saveTransactions(transactions);

  // Reset form
  form.reset();
  setFieldError(inputName,   errorName,   '');
  setFieldError(inputAmount, errorAmount, '');
  setFieldError(inputCat,    errorCat,    '');

  render();
});


/* ================================================================
   TASK 5 — TRANSACTION LIST: RENDER, DELETE, SCROLLABLE
   ================================================================ */

const listEl      = document.getElementById('transaction-list');
const emptyState  = document.getElementById('empty-state');

/**
 * Delete a transaction by id, persist, and re-render.
 * @param {string} id
 */
function deleteTransaction(id) {
  transactions = transactions.filter((t) => t !== null && t.id !== id);
  saveTransactions(transactions);
  render();
}

/**
 * Return the display list — sorted if sortOrder is active,
 * otherwise in insertion order (newest last).
 * @returns {Array}
 */
function getSortedTransactions() {
  const copy = [...transactions];
  if (sortOrder === 'asc')  copy.sort((a, b) => a.amount - b.amount);
  if (sortOrder === 'desc') copy.sort((a, b) => b.amount - a.amount);
  return copy;
}

/**
 * Render the transaction list section.
 * Shows empty-state message when there are no transactions.
 */
function renderList() {
  const list = getSortedTransactions();

  if (list.length === 0) {
    listEl.innerHTML      = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  listEl.innerHTML = list.map((t) => {
    const cat    = CATEGORIES[t.category] || { emoji: '💰', color: '#6b7280' };
    const isOver = budgetLimit !== null && t.amount > budgetLimit;
    return `
      <li class="transaction-item${isOver ? ' over-limit' : ''}" data-id="${t.id}">
        <span class="category-dot ${t.category}" aria-hidden="true"></span>
        <div class="item-info">
          <p class="item-name">${escapeHtml(t.name)}</p>
          <p class="item-category">${cat.emoji} ${t.category}</p>
        </div>
        <span class="item-amount">$${t.amount.toFixed(2)}</span>
        <button
          class="btn-delete"
          aria-label="Delete ${escapeHtml(t.name)}"
          title="Delete transaction"
          data-id="${t.id}"
        >✕</button>
      </li>`;
  }).join('');

  /* Attach delete handlers */
  listEl.querySelectorAll('.btn-delete').forEach((btn) => {
    btn.addEventListener('click', () => deleteTransaction(btn.dataset.id));
  });
}

/**
 * Minimal HTML escaping to prevent XSS via item names.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


/* ================================================================
   TASK 6 — TOTAL BALANCE: COMPUTE & DISPLAY
   ================================================================ */

const totalSpendingEl = document.getElementById('total-spending');
const balanceCard     = document.getElementById('balance-card');

/**
 * Sum all transaction amounts and update the balance card.
 * Also triggers budget-status update.
 */
function renderBalance() {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  totalSpendingEl.textContent = `$${total.toFixed(2)}`;

  // Tint the card red when over budget
  if (budgetLimit !== null && total > budgetLimit) {
    balanceCard.classList.add('over-budget');
  } else {
    balanceCard.classList.remove('over-budget');
  }
}


/* ================================================================
   TASK 7 — PIE CHART (CANVAS)
   ================================================================ */

const canvas      = document.getElementById('pie-chart');
const ctx         = canvas.getContext('2d');
const legendEl    = document.getElementById('chart-legend');
const chartEmpty  = document.getElementById('chart-empty');

/**
 * Draw a pie chart on the canvas from category totals.
 * Shows an empty-state message when there are no transactions.
 */
function renderChart() {
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  if (transactions.length === 0) {
    canvas.style.display    = 'none';
    legendEl.style.display  = 'none';
    chartEmpty.style.display = 'block';
    return;
  }

  canvas.style.display    = 'block';
  legendEl.style.display  = 'flex';
  chartEmpty.style.display = 'none';

  /* Aggregate totals per category */
  const totals = {};
  for (const cat of Object.keys(CATEGORIES)) totals[cat] = 0;
  for (const t of transactions) {
    if (totals[t.category] !== undefined) totals[t.category] += t.amount;
  }

  const grand       = Object.values(totals).reduce((s, v) => s + v, 0);
  const cx          = W / 2;
  const cy          = H / 2;
  const radius      = Math.min(cx, cy) - 20;
  const innerRadius = radius * 0.52;  // donut hole

  let startAngle = -Math.PI / 2; // start at 12 o'clock

  /* Draw slices */
  for (const [cat, value] of Object.entries(totals)) {
    if (value <= 0) continue;
    const slice = (value / grand) * 2 * Math.PI;
    const endAngle = startAngle + slice;
    const midAngle = startAngle + slice / 2;

    /* Slice fill */
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = CATEGORIES[cat].color;
    ctx.fill();

    /* Thin white separator */
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 2;
    ctx.stroke();

    /* Percentage label inside slice (only if slice is big enough) */
    const pct = (value / grand) * 100;
    if (pct >= 8) {
      const labelR = innerRadius + (radius - innerRadius) * 0.55;
      const lx = cx + Math.cos(midAngle) * labelR;
      const ly = cy + Math.sin(midAngle) * labelR;
      ctx.fillStyle   = '#fff';
      ctx.font        = `bold ${Math.round(radius * 0.13)}px sans-serif`;
      ctx.textAlign   = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(pct)}%`, lx, ly);
    }

    startAngle = endAngle;
  }

  /* Donut hole */
  ctx.beginPath();
  ctx.arc(cx, cy, innerRadius, 0, 2 * Math.PI);
  ctx.fillStyle = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-surface').trim() || '#fff';
  ctx.fill();

  /* Centre label */
  ctx.fillStyle    = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-text-primary').trim() || '#1a1d23';
  ctx.font         = `bold ${Math.round(radius * 0.17)}px sans-serif`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`$${grand.toFixed(0)}`, cx, cy);

  /* Legend */
  legendEl.innerHTML = Object.entries(totals)
    .filter(([, v]) => v > 0)
    .map(([cat, value]) => {
      const pct = ((value / grand) * 100).toFixed(1);
      return `
        <li class="legend-item">
          <span class="legend-swatch" style="background:${CATEGORIES[cat].color}"></span>
          <span class="legend-label">${CATEGORIES[cat].emoji} ${cat}</span>
          <span class="legend-value">$${value.toFixed(2)}</span>
          <span class="legend-pct">${pct}%</span>
        </li>`;
    }).join('');
}


/* ================================================================
   TASK 8 — SORT BY AMOUNT (ASC / DESC TOGGLE)
   ================================================================ */

const sortBtn = document.getElementById('sort-btn');

sortBtn.addEventListener('click', () => {
  if (sortOrder === null || sortOrder === 'desc') {
    sortOrder = 'asc';
    sortBtn.textContent = 'Sort by Amount ↑';
    sortBtn.setAttribute('aria-label', 'Sort ascending');
  } else {
    sortOrder = 'desc';
    sortBtn.textContent = 'Sort by Amount ↓';
    sortBtn.setAttribute('aria-label', 'Sort descending');
  }
  renderList();  // only the list re-renders; balance & chart are unaffected
});


/* ================================================================
   TASK 9 — BUDGET LIMIT: INPUT, HIGHLIGHT OVER-LIMIT ITEMS
   ================================================================ */

const budgetInput  = document.getElementById('budget-input');
const budgetStatus = document.getElementById('budget-status');

/**
 * Compute total spending, compare to budget, and update
 * the status message + balance card tint + list highlights.
 */
function renderBudgetStatus() {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);

  if (budgetLimit === null || budgetLimit <= 0) {
    budgetStatus.textContent = '';
    budgetStatus.className   = 'budget-status';
    balanceCard.classList.remove('over-budget');
    return;
  }

  const remaining = budgetLimit - total;

  if (remaining < 0) {
    budgetStatus.textContent = `⚠️ Over budget by $${Math.abs(remaining).toFixed(2)}`;
    budgetStatus.className   = 'budget-status danger';
    balanceCard.classList.add('over-budget');
  } else if (remaining / budgetLimit <= 0.15) {
    budgetStatus.textContent = `Almost at limit — $${remaining.toFixed(2)} left`;
    budgetStatus.className   = 'budget-status warn';
    balanceCard.classList.remove('over-budget');
  } else {
    budgetStatus.textContent = `✓ Within budget — $${remaining.toFixed(2)} remaining`;
    budgetStatus.className   = 'budget-status ok';
    balanceCard.classList.remove('over-budget');
  }
}

/* Initialise budget input from storage */
if (budgetLimit !== null) {
  budgetInput.value = budgetLimit;
}

budgetInput.addEventListener('input', () => {
  const val = parseFloat(budgetInput.value);
  budgetLimit = (!isNaN(val) && val > 0) ? val : null;
  saveBudget(budgetLimit);
  render();  // re-render everything so highlights update immediately
});


/* ================================================================
   TASK 10 — DARK / LIGHT MODE TOGGLE (PERSISTED)
   ================================================================ */

const themeToggle = document.getElementById('theme-toggle');
const themeIcon   = document.getElementById('theme-icon');

/**
 * Apply a theme ('light' | 'dark') to the document root
 * and update the toggle button icon.
 * @param {string} theme
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  localStorage.setItem(STORAGE_KEY_THEME, theme);
  // Pie chart needs redraw because it reads CSS vars for colours
  renderChart();
}

/** Load persisted theme; fall back to system preference */
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEY_THEME);
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved);
    return;
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(prefersDark ? 'dark' : 'light');
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});


/* ================================================================
   MASTER RENDER — calls all rendering helpers in order
   ================================================================ */

/**
 * Full re-render: balance, budget status, list, chart.
 * Call this after any data change.
 */
function render() {
  renderBalance();
  renderBudgetStatus();
  renderList();
  renderChart();
}


/* ================================================================
   INIT — run on page load
   ================================================================ */
initTheme();
render();
