{
const root = document.documentElement;
const lang = (root.lang || 'en').slice(0, 2);
const ALL = {
  en: { night: 'Night edition', morning: 'Morning edition', afternoon: 'Afternoon edition', toDay: 'Day edition', toNight: 'Night edition', close: 'Close the issue', open: 'Open the issue', showing: (n) => 'Showing ' + n + (n === 1 ? ' issue' : ' issues'), pause: 'Pause animations', play: 'Play animations' },
  es: { night: 'Edición nocturna', morning: 'Edición matutina', afternoon: 'Edición vespertina', toDay: 'Edición diurna', toNight: 'Edición nocturna', close: 'Cerrar el número', open: 'Abrir el número', showing: (n) => 'Mostrando ' + n + (n === 1 ? ' número' : ' números'), pause: 'Pausar animaciones', play: 'Reanudar animaciones' },
  zh: { night: '夜间版', morning: '早间版', afternoon: '午后版', toDay: '日间版', toNight: '夜间版', close: '合上本期', open: '翻开本期', showing: (n) => '共 ' + n + ' 期', pause: '暂停动画', play: '播放动画' },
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
  document.querySelectorAll('[data-act=night]').forEach((b) => b.setAttribute('aria-label', night ? L.toDay : L.toNight));
};
paint();
document.querySelectorAll('[data-act=night]').forEach((b) => b.addEventListener('click', () => {
  night = !night;
  try { localStorage.setItem('night', JSON.stringify(night)); } catch (e) {}
  paint();
}));

let still = false;
try { still = localStorage.getItem('still') === '1'; } catch (e) {}
const paintStill = () => {
  root.classList.toggle('still', still);
  document.querySelectorAll('[data-act=motion]').forEach((b) => { b.setAttribute('aria-pressed', String(still)); b.setAttribute('aria-label', still ? L.play : L.pause); b.title = still ? L.play : L.pause; });
};
paintStill();
document.querySelectorAll('[data-act=motion]').forEach((b) => b.addEventListener('click', () => {
  still = !still;
  try { localStorage.setItem('still', still ? '1' : '0'); } catch (e) {}
  paintStill();
}));
const tick = () => {
  if (still && document.querySelector('[data-clock]').textContent.indexOf('-') < 0) return;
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

const drifts = [...document.querySelectorAll('.margins .drift')];
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
let ticking = false;
const drift = () => {
  ticking = false;
  if (still || calm.matches) return;
  const y = window.scrollY;
  drifts.forEach((d, i) => { const k = Number(d.dataset.depth) || 1; d.style.translate = '0 ' + (Math.sin(y / 420 + i * 1.7) * 14 * k).toFixed(1) + 'px'; });
};
window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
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
  const front = leaf.querySelector('.face.front'), back = leaf.querySelector('.face.back');
  const narrow = window.matchMedia('(max-width: 900px)');
  const hide = () => {
    const open = leaf.classList.contains('open');
    front.inert = narrow.matches || open;
    back.inert = !narrow.matches && !open;
  };
  narrow.addEventListener('change', hide);
  const set = (open) => {
    leaf.classList.toggle('open', open);
    hide();
    ob.setAttribute('aria-pressed', String(open));
    ob.querySelector('[data-open-label]').textContent = open ? L.close : L.open;
  };
  ob.querySelector('[data-open-label]').textContent = L.open;
  const auto = setTimeout(() => set(true), 900);
  ob.addEventListener('click', () => { clearTimeout(auto); set(!leaf.classList.contains('open')); });
}
}
