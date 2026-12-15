{
const root = document.documentElement;
const lang = (root.lang || 'en').slice(0, 2);
const ALL = {
  en: { night: 'Night edition', morning: 'Morning edition', afternoon: 'Afternoon edition', toDay: 'Day edition', toNight: 'Night edition', close: 'Close the issue', open: 'Open the issue', showing: (n) => 'Showing ' + n + (n === 1 ? ' issue' : ' issues') },
  es: { night: 'Edición nocturna', morning: 'Edición matutina', afternoon: 'Edición vespertina', toDay: 'Edición diurna', toNight: 'Edición nocturna', close: 'Cerrar el número', open: 'Abrir el número', showing: (n) => 'Mostrando ' + n + (n === 1 ? ' número' : ' números') },
  zh: { night: '夜间版', morning: '早间版', afternoon: '午后版', toDay: '日间版', toNight: '夜间版', close: '合上本期', open: '翻开本期', showing: (n) => '共 ' + n + ' 期' },
};
const L = ALL[lang] || ALL.en;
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
  document.querySelectorAll('[data-theme-label]').forEach((s) => { s.textContent = night ? L.toDay : L.toNight; });
  document.querySelectorAll('[data-theme-icon]').forEach((s) => { s.textContent = night ? '\u2600' : '\u263E'; });
  document.querySelectorAll('[data-act=night]').forEach((b) => b.setAttribute('aria-label', night ? L.toDay : L.toNight));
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
    edition: h < 6 || h >= 19 ? L.night : h < 12 ? L.morning : L.afternoon,
  };
  document.querySelectorAll('[data-clock]').forEach((s) => { s.textContent = vals[s.dataset.clock]; });
};
tick();
setInterval(tick, 1000);

const counts = { all: 6, business: 2, data: 1, creative: 2, security: 1 };
const fb = document.querySelectorAll('[data-filter]');
const pick = (f) => {
  fb.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filter === f)));
  document.querySelectorAll('[data-cat]').forEach((c) => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
  document.querySelectorAll('[data-count]').forEach((s) => { s.textContent = L.showing(counts[f]); });
};
fb.forEach((x) => x.addEventListener('click', () => pick(x.dataset.filter)));
document.querySelectorAll('[data-count]').forEach((s) => { s.textContent = L.showing(6); });

const leaf = document.getElementById('leaf');
if (leaf) {
  const ob = document.querySelector('[data-act=open]');
  const set = (open) => {
    leaf.classList.toggle('open', open);
    ob.setAttribute('aria-pressed', String(open));
    ob.querySelector('[data-open-label]').textContent = open ? L.close : L.open;
  };
  ob.querySelector('[data-open-label]').textContent = L.open;
  const auto = setTimeout(() => set(true), 900);
  ob.addEventListener('click', () => { clearTimeout(auto); set(!leaf.classList.contains('open')); });
}
}
