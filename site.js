{
const root = document.documentElement;
const lang = (root.lang || 'en').slice(0, 2);
const ALL = {
  en: { close: 'Close the issue', open: 'Open the issue', showing: (n) => 'Showing ' + n + (n === 1 ? ' issue' : ' issues'), pause: 'Pause animations', play: 'Play animations' },
  es: { close: 'Cerrar el número', open: 'Abrir el número', showing: (n) => 'Mostrando ' + n + (n === 1 ? ' número' : ' números'), pause: 'Pausar animaciones', play: 'Reanudar animaciones' },
  zh: { close: '合上本期', open: '翻开本期', showing: (n) => '共 ' + n + ' 期', pause: '暂停动画', play: '播放动画' },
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
  document.querySelectorAll('[data-act=night]').forEach((b) => b.setAttribute('aria-checked', String(night)));
};
paint();
document.querySelectorAll('[data-act=night]').forEach((b) => b.addEventListener('click', () => {
  night = !night;
  try { localStorage.setItem('night', JSON.stringify(night)); } catch (e) {}
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return paint();
  // the new colours open in a circle from the switch
  const r = b.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('theming');
  const change = document.startViewTransition(paint);
  change.ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 700, easing: 'cubic-bezier(.45,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
  change.finished.finally(() => root.classList.remove('theming'));
}));
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('moves'))); // no sliding while the page loads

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
  const clock = document.querySelector('[data-clock=time]');
  if (still && clock && !clock.textContent.includes('-')) return;
  const d = new Date();
  const h = d.getHours();
  const vals = {
    date: d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()),
    time: pad(h) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()),
  };
  document.querySelectorAll('[data-clock]').forEach((s) => { s.textContent = vals[s.dataset.clock]; });
};
tick();
setInterval(tick, 1000);

const counts = { all: 8, business: 3, data: 1, creative: 2, security: 2 };
const fb = document.querySelectorAll('[data-filter]');
const pick = (f) => {
  fb.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filter === f)));
  document.querySelectorAll('[data-cat]').forEach((c) => c.classList.toggle('hide', f !== 'all' && c.dataset.cat !== f));
  document.querySelectorAll('[data-count]').forEach((s) => { s.textContent = L.showing(counts[f]); });
};
fb.forEach((x) => x.addEventListener('click', () => pick(x.dataset.filter)));
document.querySelectorAll('[data-count]').forEach((s) => { s.textContent = L.showing(counts.all); });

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
