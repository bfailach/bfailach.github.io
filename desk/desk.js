// The desk. Six magazines rest on the page as ordinary elements: an image each, and a canvas
// for the one cover that is running. The 3D code (hand.js) loads once the page has settled and
// draws only while a magazine is in the reader's hands.
import { lang, t } from './i18n.js?v=b0b7113f';
import { OrbishCover } from './covers/orbish.js?v=b0b7113f';
import { AuditorCover } from './covers/auditor.js?v=b0b7113f';
import { EntreLineasCover } from './covers/entrelineas.js?v=b0b7113f';
import { ChimedesCover } from './covers/chimedes.js?v=b0b7113f';
import { GuajiraguaCover } from './covers/guajiragua.js?v=b0b7113f';

// Parkway's cover is itself a 3D scene, so it comes with hand.js and rests as an image.
const COVERS = {
  orbish: OrbishCover,
  auditor: AuditorCover,
  entrelineas: EntreLineasCover,
  chimedes: ChimedesCover,
  guajiragua: GuajiraguaCover,
};
const FONTS = [
  '316px "Abril Fatface"',
  '500 20px "DM Mono"',
  '20px "DM Mono"',
  'condensed 900 80px "Archivo"',
  '600 40px "Archivo"',
  '700 50px "Caveat"',
];
const CHINESE = ['400 20px "Noto Sans SC"', '900 20px "Noto Sans SC"', '900 20px "Noto Serif SC"', '20px "Long Cang"'];

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const still = () => calm.matches || root.classList.contains('still'); // the page's own pause button counts too
const night = () => root.classList.contains('night');
const fonts = Promise.all([...FONTS, ...(lang === 'zh' ? CHINESE : [])].map((f) => document.fonts.load(f)));

const items = [...document.querySelectorAll('.slot')].map((slot) => ({ id: slot.dataset.id, slot, art: null, seen: false }));

/* ---------- the running cover ---------- */
export function cover(item) {
  if (item.art || !COVERS[item.id]) return item.art;
  item.art = new COVERS[item.id]();
  item.art.night = night();
  item.art.update(0);
  item.slot.querySelector('.mag').append(item.art.canvas);
  return item.art;
}

const TURN = 5; // seconds each cover gets before the next one starts
let star = null, // the cover that is running
  time = 0, // how long it has been running
  last = 0, // when it was last drawn
  cost = 0, // milliseconds a drawing takes, averaged
  scrolled = 0,
  over = null,
  held = false,
  timer = 0,
  ready = false;

const canRun = (i) => i.seen && COVERS[i.id];
function next() {
  const able = items.filter(canRun);
  return able[(able.indexOf(star) + 1) % able.length] || null;
}

function draw() {
  timer = 0;
  if (!ready || held || document.hidden || still()) return;
  if (over && canRun(over) && star !== over) [star, time] = [over, 0];
  if (!star || !canRun(star) || (time > TURN && star !== over)) [star, time] = [next(), 0];
  if (!star) return;
  const now = performance.now(),
    dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (now - scrolled > 180) {
    // scrolling comes first
    cover(star).update(dt);
    time += dt;
    cost += (performance.now() - now - cost) * 0.2;
  }
  timer = setTimeout(() => requestAnimationFrame(draw), Math.max(40, cost * 7)); // never more than a seventh of the time
}
const wake = () => {
  if (!timer) timer = setTimeout(draw, 0);
};

const seen = new IntersectionObserver(
  (entries) => {
    for (const e of entries) items.find((i) => i.slot === e.target).seen = e.intersectionRatio > 0.5;
    wake();
  },
  { threshold: [0, 0.5, 1] },
);
addEventListener('scroll', () => (scrolled = performance.now()), { passive: true });
document.addEventListener('visibilitychange', wake);
new MutationObserver(() => {
  for (const i of items) if (i.art) i.art.night = night();
  wake();
}).observe(root, { attributeFilter: ['class'] });

/* ---------- picking one up ---------- */
let loading = null;
const hand = () => (loading ||= import('./hand.js?v=b0b7113f').then((m) => m.create({ still, night, cover, onRest: rest })));
function rest(item) {
  held = false;
  if (COVERS[item.id]) {
    item.art.update(0); // show it reset, and let it run first
    [star, time] = [item, 0];
  }
  wake();
}
async function pickUp(item) {
  item.slot.classList.add('wait');
  try {
    const h = await hand();
    await fonts;
    held = true;
    h.pickUp(item);
  } catch {
    location.href = item.slot.href; // no 3D here: read the feature instead
  }
  item.slot.classList.remove('wait');
}

for (const item of items) {
  const { slot } = item,
    mag = slot.querySelector('.mag');
  // without scripts this is a link to the feature; from here on it is a button that picks the magazine up
  slot.setAttribute('role', 'button');
  slot.setAttribute('aria-label', t('Pick up issue {no}, {name}', slot.dataset));
  slot.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    pickUp(item);
  };
  slot.onkeydown = (e) => {
    if (e.key !== ' ') return;
    e.preventDefault();
    pickUp(item);
  };
  slot.onpointerenter = () => {
    over = item;
    hand().catch(() => {});
    wake();
  };
  slot.onpointerleave = () => {
    if (over === item) over = null;
    mag.style.transform = '';
  };
  slot.onpointermove = (e) => {
    if (e.pointerType !== 'mouse' || calm.matches) return;
    const r = slot.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    mag.style.transform = `perspective(1100px) translateZ(46px) rotateX(${-y * 13}deg) rotateY(${x * 15}deg) rotate(calc(var(--r) * .35))`;
  };
  seen.observe(slot);
}

// the editor's numbers move only while they are on screen
const numbers = document.querySelector('.numbers');
new IntersectionObserver(([e]) => numbers.classList.toggle('run', e.isIntersecting)).observe(numbers);

// Wait for the page to finish and go quiet, then start the covers and fetch the 3D code.
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
const settled = () =>
  idle(async () => {
    await fonts;
    ready = true;
    wake();
    root.classList.add('ready');
    setTimeout(() => {
      idle(() =>
        hand().catch((e) => {
          console.warn('3D is unavailable:', e.message);
          document.querySelector('.how').textContent = t('This browser can’t run the 3D covers. Each one links to its feature instead.');
          for (const { slot } of items) slot.removeAttribute('role');
        }),
      );
    }, 1200);
  });
if (document.readyState === 'complete') settled();
else addEventListener('load', settled);

window.desk = {
  items,
  hand,
  get star() {
    return star;
  },
  get cost() {
    return cost;
  },
}; // for the console and the tests
