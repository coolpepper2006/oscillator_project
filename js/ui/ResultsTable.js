let stride = 'auto', latest = [], latestParams = null;
const $ = id => document.getElementById(id);
const fmt = n => (Number(n) || 0).toLocaleString('ru-RU', { maximumFractionDigits: 6 });
const q = n => (n < 0 ? `(${fmt(n)})` : fmt(n));

export function setStride(value) { stride = value; renderResults(latest, latestParams); }

export function renderResults(points, params = latestParams) {
  latest = points; latestParams = params;
  const body = $('resultsBody'), total = points.length;
  body.replaceChildren();
  const wanted = stride === 'auto' ? Math.ceil((total - 1) / 20) : Number(stride);
  const step = Math.max(1, wanted, Math.ceil((total - 1) / 3000));
  const idx = [];
  for (let i = 0; i < total; i += step) idx.push(i);
  if (idx[idx.length - 1] !== total - 1) idx.push(total - 1);
  for (const i of idx) {
    const p = points[i], tr = document.createElement('tr');
    if (i === 0) tr.className = 'row-start';
    [i, p.t, p.x, p.v, p.a, p.energy].forEach((v, k) => { const td = document.createElement('td'); td.textContent = k ? fmt(v) : v; tr.append(td); });
    body.append(tr);
  }
  $('tableMeta').textContent = `${total.toLocaleString('ru-RU')} шагов`;
  $('tableRange').textContent = `Показано ${idx.length} строк из ${total.toLocaleString('ru-RU')} — каждая ${step}-я` + (step > wanted ? ' (ограничено 3000 строк)' : '');
  renderBreakdown(points, params);
}

function renderBreakdown(points, params) {
  const box = $('stepBreakdown');
  if (!box || points.length < 2 || !params) return;
  const { alpha, beta, dt: h, method } = params, [p0, p1] = points, a0 = p0.a, x0 = p0.x, v0 = p0.v;
  const acc = x => -alpha * x - beta * x ** 3, accSub = x => `−${fmt(alpha)}·${q(x)} − ${fmt(beta)}·${q(x)}³`;
  const rows = [['a₀ = −α·x₀ − β·x₀³', accSub(x0), a0]];
  if (method === 'euler') rows.push(['x₁ = x₀ + v₀·Δt', `${fmt(x0)} + ${q(v0)}·${fmt(h)}`, p1.x], ['v₁ = v₀ + a₀·Δt', `${fmt(v0)} + ${q(a0)}·${fmt(h)}`, p1.v]);
  if (method === 'eulerCromer') rows.push(['v₁ = v₀ + a₀·Δt', `${fmt(v0)} + ${q(a0)}·${fmt(h)}`, p1.v], ['x₁ = x₀ + v₁·Δt', `${fmt(x0)} + ${q(p1.v)}·${fmt(h)}`, p1.x]);
  if (method === 'richardson') {
    const xm = x0 + v0 * h / 2, vm = v0 + a0 * h / 2;
    rows.push(['x½ = x₀ + v₀·Δt/2', `${fmt(x0)} + ${q(v0)}·${fmt(h)}/2`, xm], ['v½ = v₀ + a₀·Δt/2', `${fmt(v0)} + ${q(a0)}·${fmt(h)}/2`, vm],
      ['a½ = −α·x½ − β·x½³', accSub(xm), acc(xm)], ['x₁ = x₀ + v½·Δt', `${fmt(x0)} + ${q(vm)}·${fmt(h)}`, p1.x], ['v₁ = v₀ + a½·Δt', `${fmt(v0)} + ${q(acc(xm))}·${fmt(h)}`, p1.v]);
  }
  if (method === 'verlet') rows.push(['x₁ = x₀ + v₀·Δt + a₀·Δt²/2', `${fmt(x0)} + ${q(v0)}·${fmt(h)} + ${q(a0)}·${fmt(h)}²/2`, p1.x],
    ['a₁ = −α·x₁ − β·x₁³', accSub(p1.x), p1.a], ['v₁ = v₀ + (a₀ + a₁)·Δt/2', `${fmt(v0)} + (${q(a0)} + ${q(p1.a)})·${fmt(h)}/2`, p1.v]);
  box.innerHTML = rows.map(([f, s, r]) => `<div class="step-row"><code class="f">${f}</code><code class="s">${s}</code><b>= ${fmt(r)}</b></div>`).join('') +
    `<p>Это и есть строка <b>i = 1</b> таблицы: x = ${fmt(p1.x)}, v = ${fmt(p1.v)}. Дальше та же процедура применяется к строке 1, чтобы получить строку 2, и так далее до времени T.</p>`;
}

export function exportCsv() {
  if (!latest.length) return;
  const rows = [['index', 'time_s', 'position_x', 'velocity_v', 'acceleration_a', 'energy_per_mass'], ...latest.map((p, i) => [i, p.t, p.x, p.v, p.a, p.energy])];
  const csv = '\uFEFF' + rows.map(row => row.map(v => `"${String(v).replaceAll('"', '""')}"`).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a'); a.href = url; a.download = 'oscillator-results.csv'; a.click(); URL.revokeObjectURL(url);
}
