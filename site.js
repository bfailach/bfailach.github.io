{
const root = document.documentElement;
const pad = (n) => String(n).padStart(2, '0');
let night;
try { night = JSON.parse(localStorage.getItem('night')); } catch (e) { night = null; }
const viewer = root.dataset.theme;
if (night === null || night === undefined) {
  const h = new Date().getHours();
  night = viewer === 'dark' ? true : viewer === 'light' ? false : (h >= 19 || h < 6);
}
const paint = () => {
  root.classList.toggle('night', night);
  document.querySelectorAll('[data-act=night]').forEach((b) => b.setAttribute('aria-pressed', String(night)));
  document.querySelectorAll('[data-theme-label]').forEach((s) => { s.textContent = night ? '☀ Day edition' : '☾ Night edition'; });
};
paint();
document.querySelectorAll('[data-act=night]').forEach((b) => b.addEventListener('click', () => {
  night = !night;
  try { localStorage.setItem('night', JSON.stringify(night)); } catch (e) {}
  paint();
}));

const tick = () => {
  const d = new Date();
  const h = d.getHours();
  const vals = {
    date: d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()),
    time: pad(h) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()),
    edition: h < 6 || h >= 19 ? 'Night edition' : h < 12 ? 'Morning edition' : 'Afternoon edition',
  };
  document.querySelectorAll('[data-clock]').forEach((s) => { s.textContent = vals[s.dataset.clock]; });
};
tick();
setInterval(tick, 1000);

document.querySelectorAll('[data-act=todo]').forEach((b) => b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('[data-mark]').textContent = on ? '✓' : '☞';
}));

const bike = document.getElementById('bike-tpl');
let riding = false;
document.querySelectorAll('[data-act=ride]').forEach((b) => b.addEventListener('click', () => {
  if (riding || !bike) return;
  riding = true;
  const r = document.createElement('div');
  r.className = 'ride';
  r.setAttribute('aria-hidden', 'true');
  r.style.color = 'var(--ink)';
  r.appendChild(bike.content.cloneNode(true));
  document.body.appendChild(r);
  setTimeout(() => { r.remove(); riding = false; }, 5200);
}));

const counts = { all: 6, business: 2, data: 1, creative: 2, security: 1 };
const fb = document.querySelectorAll('[data-filter]');
const pick = (f) => {
  fb.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filter === f)));
  document.querySelectorAll('[data-cat]').forEach((c) => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
  const n = counts[f];
  document.querySelectorAll('[data-count]').forEach((s) => { s.textContent = 'Showing ' + n + (n === 1 ? ' issue' : ' issues'); });
};
fb.forEach((x) => x.addEventListener('click', () => pick(x.dataset.filter)));

const leaf = document.getElementById('leaf');
if (leaf) {
  const ob = document.querySelector('[data-act=open]');
  const set = (open) => {
    leaf.classList.toggle('open', open);
    ob.setAttribute('aria-pressed', String(open));
    ob.querySelector('[data-open-label]').textContent = open ? '↺ Close the issue' : 'Open the issue ☞';
  };
  const auto = setTimeout(() => set(true), 900);
  ob.addEventListener('click', () => { clearTimeout(auto); set(!leaf.classList.contains('open')); });
}
}
