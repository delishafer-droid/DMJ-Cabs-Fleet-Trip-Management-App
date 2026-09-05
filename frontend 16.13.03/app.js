// ---- Setup & access gate ----
let SERVER = localStorage.getItem('fl_server') || '';
let ACCESS_CODE = localStorage.getItem('fl_code') || '';

const gate = document.getElementById('gate');
const app = document.getElementById('app');

document.getElementById('gateServer').value = SERVER;

async function tryUnlock() {
  const code = document.getElementById('gateInput').value.trim();
  const server = document.getElementById('gateServer').value.trim().replace(/\/$/, '');
  if (!server) {
    document.getElementById('gateError').textContent = 'Enter the server address.';
    return;
  }
  try {
    const res = await fetch(`${server}/api/dashboard`, { headers: { 'x-access-code': code } });
    if (!res.ok) throw new Error('bad code');
    ACCESS_CODE = code;
    SERVER = server;
    localStorage.setItem('fl_code', code);
    localStorage.setItem('fl_server', server);
    gate.classList.add('hidden');
    app.classList.remove('hidden');
    initApp();
  } catch (e) {
    document.getElementById('gateError').textContent = 'Could not connect. Check the code and server address.';
  }
}
document.getElementById('gateSubmit').addEventListener('click', tryUnlock);

// Auto-unlock if we already have saved credentials
if (SERVER && ACCESS_CODE) {
  gate.classList.add('hidden');
  app.classList.remove('hidden');
  initApp();
}

// ---- API helper ----
async function api(path, opts = {}) {
  const res = await fetch(`${SERVER}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'x-access-code': ACCESS_CODE,
      ...(opts.headers || {})
    }
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed');
  return res.json();
}

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

// ---- Tab navigation ----
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('view-' + btn.dataset.view).classList.add('active');
  });
});

document.getElementById('refreshBtn').addEventListener('click', () => initApp());

// ---- Init: load everything ----
let clientsCache = [];
let driversCache = [];

async function initApp() {
  try {
    const [dashboard, trips, clients, drivers, expenses] = await Promise.all([
      api('/api/dashboard'), api('/api/trips'), api('/api/clients'),
      api('/api/drivers'), api('/api/expenses')
    ]);
    clientsCache = clients;
    driversCache = drivers;

    renderDashboard(dashboard, trips);
    renderTrips(trips);
    renderClients(clients);
    renderDrivers(drivers);
    renderExpenses(expenses);
    fillSelect('tripClientSelect', clients, 'ID', 'Name');
    fillSelect('tripDriverSelect', drivers, 'ID', 'Name');
  } catch (e) {
    alert('Could not load data: ' + e.message);
  }
}

function fillSelect(id, items, valueKey, labelKey) {
  const el = document.getElementById(id);
  el.innerHTML = items.map(i => `<option value="${i[valueKey]}">${i[labelKey]}</option>`).join('')
    || '<option value="">None yet — add one first</option>';
}

// ---- Renderers ----
function renderDashboard(d, trips) {
  document.getElementById('statIncome').textContent = money(d.totalIncome);
  document.getElementById('statExpense').textContent = money(d.totalExpense);
  document.getElementById('statProfit').textContent = money(d.profit);
  document.getElementById('statMargin').textContent = d.marginPct + '%';
  document.getElementById('statFuel').textContent = money(d.totalFuel);
  document.getElementById('statKM').textContent = Number(d.totalKM || 0).toLocaleString('en-IN') + ' km';

  const recent = [...trips].reverse().slice(0, 5);
  document.getElementById('recentTrips').innerHTML = recent.length
    ? recent.map(tripItemHTML).join('')
    : '<div class="empty-state">No trips logged yet. Add one from the Trips tab.</div>';
}

function tripItemHTML(t) {
  const profitClass = Number(t.Profit) >= 0 ? 'pill-profit' : 'pill-loss';
  return `<div class="list-item">
    <div class="list-item-top">
      <span>${t.ClientName || 'Client'} · ${t.DriverName || 'Driver'}</span>
      <span class="${profitClass}">${money(t.Profit)}</span>
    </div>
    <div class="list-item-sub">${t.Date} · ${t.KMRun} km · ${t.CarLabel || ''} · margin ${t.MarginPct}%</div>
  </div>`;
}

function renderTrips(trips) {
  document.getElementById('tripsList').innerHTML = trips.length
    ? [...trips].reverse().map(tripItemHTML).join('')
    : '<div class="empty-state">No trips yet.</div>';
}

function renderClients(clients) {
  document.getElementById('clientsList').innerHTML = clients.length
    ? clients.map(c => `<div class="list-item">
        <div class="list-item-top">${c.Name}</div>
        <div class="list-item-sub">${c.Phone || ''} ${c.Email ? '· ' + c.Email : ''}</div>
      </div>`).join('')
    : '<div class="empty-state">No clients yet.</div>';
}

function renderDrivers(drivers) {
  document.getElementById('driversList').innerHTML = drivers.length
    ? drivers.map(d => `<div class="list-item">
        <div class="list-item-top">${d.Name}</div>
        <div class="list-item-sub">${d.Phone || ''} · ${d.PayType || ''} ${d.BaseAmount ? '· ' + money(d.BaseAmount) : ''}</div>
      </div>`).join('')
    : '<div class="empty-state">No drivers yet.</div>';
}

function renderExpenses(expenses) {
  document.getElementById('expensesList').innerHTML = expenses.length
    ? [...expenses].reverse().map(e => `<div class="list-item">
        <div class="list-item-top"><span>${e.Category}</span><span>${money(e.Amount)}</span></div>
        <div class="list-item-sub">${e.Date} · ${e.Description || ''}</div>
      </div>`).join('')
    : '<div class="empty-state">No business expenses logged yet.</div>';
}

// ---- Forms ----
function formToObject(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  return data;
}

document.getElementById('tripForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = formToObject(e.target);
  const client = clientsCache.find(c => c.ID === data.ClientID);
  const driver = driversCache.find(d => d.ID === data.DriverID);
  data.ClientName = client ? client.Name : '';
  data.DriverName = driver ? driver.Name : '';
  await api('/api/trips', { method: 'POST', body: JSON.stringify(data) });
  e.target.reset();
  initApp();
});

document.getElementById('clientForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await api('/api/clients', { method: 'POST', body: JSON.stringify(formToObject(e.target)) });
  e.target.reset();
  initApp();
});

document.getElementById('driverForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await api('/api/drivers', { method: 'POST', body: JSON.stringify(formToObject(e.target)) });
  e.target.reset();
  initApp();
});

document.getElementById('expenseForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await api('/api/expenses', { method: 'POST', body: JSON.stringify(formToObject(e.target)) });
  e.target.reset();
  initApp();
});

// ---- Register service worker ----
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
