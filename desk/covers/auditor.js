// 008 The auditor: really audits the page it lies on
import { t } from '../i18n.js?v=b0b7113f';
import { Cover, W, H, INK, RED, CYAN, mono, cond, sans, clamp } from './cover.js?v=b0b7113f';
import { face } from './face.js?v=b0b7113f';

const lum = (c) => {
  const [r, g, b] = (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const all = (s) => [...document.querySelectorAll(s)],
  one = (s) => document.querySelector(s);
const swap = (el, attr) => {
  let old = null;
  return (on) => {
    if (on) {
      old = el().getAttribute(attr);
      el().removeAttribute(attr);
    } else el().setAttribute(attr, old);
  };
};
const CHECKS = [
  {
    name: 'Readable contrast',
    run: () =>
      all('.mast-row p,.how,.desk h3,.desk p').filter((e) => {
        const a = lum(getComputedStyle(e).color),
          b = lum(getComputedStyle(document.body).backgroundColor);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5;
      }),
    plant: (on) => {
      one('.how').style.color = !on ? '' : lum(getComputedStyle(document.body).backgroundColor) < 0.2 ? '#4a4740' : '#9a968c';
    },
  },
  {
    name: 'Images described',
    run: () => all('.site img').filter((e) => !e.hasAttribute('alt')),
    plant: swap(() => one('.mag img'), 'alt'),
  },
  {
    name: 'Controls named',
    run: () => all('.site a:not([aria-hidden=true]),.site button').filter((e) => !e.textContent.trim() && !e.getAttribute('aria-label')),
    plant: swap(() => one('[data-act=night]'), 'aria-label'),
  },
  {
    name: 'One main heading',
    run: () => (all('h1:not([role])').length === 1 ? [] : [one('h1')]),
    plant: (on) => (on ? one('h1').setAttribute('role', 'presentation') : one('h1').removeAttribute('role')),
  },
  {
    name: 'Language declared',
    run: () => (document.documentElement.lang ? [] : [one('#top')]),
    plant: swap(() => document.documentElement, 'lang'),
  },
  {
    name: 'Page titled',
    run: () => (document.title ? [] : [one('#top')]),
    plant: (() => {
      let t;
      return (on) => {
        if (on) {
          t = document.title;
          document.title = '';
        } else document.title = t;
      };
    })(),
  },
];
export class AuditorCover extends Cover {
  constructor() {
    super({ no: '008', month: 'DEC 2026', name: 'The auditor', kind: 'WEBSITE CHECKER', bg: '#4A2DC9', mast: '#FFE14D', meta: '#E4DDFF' });
    this.bad = new Set();
    this.dark = null;
    one('.site')
      .getAnimations()
      .forEach((a) => a.finish());
    this.scan();
  }
  hint = t('This cover audits the page behind it, for real. Tap a check to break it, tap again to fix it.');
  ground(g) {
    g.strokeStyle = 'rgba(255,255,255,.09)';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i <= W; i += 45) {
      g.moveTo(i, 0);
      g.lineTo(i, H);
    }
    for (let i = 0; i <= H; i += 45) {
      g.moveTo(0, i);
      g.lineTo(W, i);
    }
    g.stroke();
  }
  scan() {
    this.k = 0;
    this.found = CHECKS.map((c) => c.run());
    // the map covers the page from its top to the end of the desk
    const page = one('.wrap').getBoundingClientRect(),
      fail = new Set(this.found.flat()),
      s = Math.min(330 / page.width, 340 / (one('.desk').getBoundingClientRect().bottom - page.top));
    this.count = all('.site *').length;
    this.map = all('#top,h1,.mast-row p,.how,.slot,.desk h3,.desk p').map((e) => {
      const r = e.getBoundingClientRect();
      return {
        x: (r.left - page.left) * s + (330 - page.width * s) / 2,
        y: (r.top - page.top) * s,
        w: r.width * s,
        h: Math.max(3, r.height * s),
        slot: e.className === 'slot',
        h1: e.tagName === 'H1',
        bad: fail.has(e) || (e.className === 'slot' && [...fail].some((f) => e.contains(f))),
      };
    });
    this.score = 100 - 16 * this.found.filter((f) => f.length).length;
  }
  begin() {
    if (!this.playing) {
      this.bad.forEach((i) => CHECKS[i].plant(false));
      this.bad.clear();
    }
    this.scan();
  }
  spots() {
    return CHECKS.map((c, i) => ({
      x: 54,
      y: 716 + i * 51,
      w: 792,
      h: 49,
      label: t(this.bad.has(i) ? '{name}: broken, press to fix' : '{name}: passing, press to break', { name: t(c.name) }),
    }));
  }
  act(i) {
    const on = !this.bad.has(i);
    CHECKS[i].plant(on);
    on ? this.bad.add(i) : this.bad.delete(i);
    this.scan();
    return t(on ? '{name} broken. The page now scores {n}.' : '{name} fixed. The page now scores {n}.', {
      name: t(CHECKS[i].name),
      n: this.score,
    });
  }
  tick(dt) {
    // the page fades between day and night: scan again once its colours have settled
    if (this.dark !== this.night) {
      if (this.dark !== null) this.settle = 0.9;
      this.dark = this.night;
    }
    if (this.settle > 0 && (this.settle -= dt) <= 0) this.scan();
    this.look = ((this.look || 0) + dt) % 3.4;
    this.k += dt / 2.2;
    if (!this.playing && this.k > 4) this.scan();
  }
  paint(g) {
    this.head();
    const k = clamp(this.k),
      done = k >= 1,
      grade = (s) => (s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 65 ? 'C' : s >= 45 ? 'D' : 'F');
    g.fillStyle = '#fff';
    g.fillRect(54, 350, 340, 340);
    g.save();
    g.beginPath();
    g.rect(54, 350, 340, 340);
    g.clip();
    g.translate(59, 355);
    for (const r of this.map) {
      const seen = r.y < k * 340;
      g.fillStyle = seen && r.bad ? RED : r.h1 ? '#b9b0dd' : r.slot ? '#4A2DC9' : '#d5cfeb';
      g.fillRect(r.x, r.y, r.w, r.h);
    }
    if (!done) {
      g.fillStyle = 'rgba(111,240,240,.45)';
      g.fillRect(-5, k * 340 - 40, 340, 40);
      g.fillStyle = '#00a9b3';
      g.fillRect(-5, k * 340, 340, 5);
    }
    g.restore();
    g.textAlign = 'left';
    g.fillStyle = '#E4DDFF';
    g.font = mono(24);
    g.textAlign = 'right';
    g.fillText(t('THIS PAGE'), 846, 368);
    g.textAlign = 'left';
    g.fillText(done ? t('{n} ELEMENTS READ', { n: this.count }) : t('SCANNING'), 432, 672);
    const shown = done ? this.score : Math.round(100 - (100 - this.score) * k);
    g.textBaseline = 'alphabetic';
    g.fillStyle = shown >= 80 ? CYAN : shown >= 45 ? '#FFE14D' : '#FF9C8A';
    g.font = '268px "Abril Fatface", serif';
    g.fillText(grade(shown), 420, 616);
    g.textBaseline = 'middle';
    // the auditor keeps a straight face while it reads, then reacts to the grade
    face(g, done ? grade(shown) : 'neutral', this.look > 3.25, 639.75, 417.5, 6.25);
    g.fillStyle = shown >= 80 ? CYAN : shown >= 45 ? '#FFE14D' : '#FF9C8A';
    g.font = cond(64);
    g.textAlign = 'right';
    g.fillText(shown, 846, 668);
    CHECKS.forEach((c, i) => {
      const y = 716 + i * 51,
        on = k > (i + 0.5) / 6,
        f = on && this.found[i].length,
        hot = this.hot === i;
      g.fillStyle = hot ? '#FFE14D' : f ? RED : 'rgba(18,8,64,.55)';
      g.fillRect(54, y, 792, 46);
      g.fillStyle = hot ? INK : '#fff';
      g.textAlign = 'left';
      g.font = sans(27, 700);
      g.fillText(t(c.name), 74, y + 25);
      g.textAlign = 'right';
      g.font = mono(23);
      g.fillText(
        hot ? t(this.bad.has(i) ? 'FIX IT' : 'BREAK IT') : !on ? '...' : f ? t('{n} FOUND', { n: this.found[i].length }) : t('PASS'),
        826,
        y + 25,
      );
    });
    this.foot(
      '#FFE14D',
      INK,
      t(this.playing ? 'YOUR AUDIT' : 'LIVE AUDIT'),
      this.playing ? t('SCORE {n}', { n: this.score }) : t('TAP A CHECK'),
    );
  }
}
