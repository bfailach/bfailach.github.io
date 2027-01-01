// What the canvas covers share. Each cover lists its spots (things you can press) and this class
// turns them into hover, click and keyboard control. Covers are drawn in 900 by 1200 units.
import { t } from '../i18n.js?v=b0b7113f';

export const W = 900,
  H = 1200,
  INK = '#161616',
  RED = '#D42A1A',
  YEL = '#F2C230',
  CYAN = '#6FF0F0';
export const mono = (s, w = 500) => `${w} ${s}px "DM Mono", "Noto Sans SC", monospace`,
  cond = (s) => `condensed 900 ${s}px "Archivo", "Noto Sans SC", sans-serif`,
  sans = (s, w = 600) => `${w} ${s}px "Archivo", "Noto Sans SC", sans-serif`;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  pick = (a) => a[Math.floor(Math.random() * a.length)];

// The project's name across the top, as large as the page allows.
export function masthead(g, name, color) {
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = '200px "Abril Fatface", serif';
  const size = Math.min(236, (200 * 800) / g.measureText(name).width);
  g.font = `${size}px "Abril Fatface", serif`;
  g.fillStyle = color;
  g.fillText(name, 54 - size * 0.03, 208 + size * 0.34);
  g.textBaseline = 'middle';
}

// The box at the bottom says what the project is.
export function label(g, text, box, ink, room = 724) {
  g.font = cond(88);
  const size = Math.min(88, (88 * room) / g.measureText(text).width);
  g.font = cond(size);
  const w = g.measureText(text).width;
  g.fillStyle = box;
  g.fillRect(54, 1050, w + 44, 100);
  g.fillStyle = ink;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(text, 76, 1100 + size * 0.055);
}

export class Cover {
  constructor(o) {
    Object.assign(this, { playing: false, night: false, t: 0, sel: -1, hot: -1 }, o);
    const c = (this.canvas = document.createElement('canvas')),
      k = 0.8;
    c.width = W * k;
    c.height = H * k;
    this.g = c.getContext('2d');
    this.g.scale(k, k);
  }
  head(g = this.g) {
    g.fillStyle = this.bg;
    g.fillRect(0, 0, W, H);
    this.ground?.(g);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = mono(25);
    g.fillStyle = this.meta;
    g.fillText(t('NO. {n}', { n: this.no }), 54, 52);
    g.textAlign = 'right';
    g.fillText(t(this.month), W - 54, 52);
    masthead(g, this.name, this.mast);
  }
  foot(box, ink, a, b, col = this.meta) {
    const g = this.g;
    g.font = mono(23);
    const note = Math.max(g.measureText(a).width, g.measureText(b).width);
    label(g, t(this.kind), box, ink, 724 - note);
    g.fillStyle = col;
    g.font = mono(23);
    g.textAlign = 'right';
    g.fillText(a, W - 54, 1084);
    g.fillText(b, W - 54, 1118);
  }
  spots() {
    return [];
  }
  at(u, v) {
    const x = u * W,
      y = (1 - v) * H;
    return this.spots().findIndex((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
  }
  move(u, v) {
    this.hot = this.at(u, v);
    return this.hot >= 0;
  }
  leave() {
    this.hot = -1;
  }
  take() {
    if (!this.playing) {
      this.playing = true;
      this.begin?.();
    }
  }
  press(i) {
    const l = this.spots()[i];
    if (!l) return null;
    this.take();
    return this.act(i);
  }
  click(u, v) {
    return this.press(this.at(u, v));
  }
  key(k) {
    const n = this.spots().length,
      d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[k];
    if (d) {
      this.sel = this.hot = this.sel < 0 ? 0 : (this.sel + d + n) % n;
      return this.spots()[this.sel].label;
    }
    return (k === 'Enter' || k === ' ') && this.sel >= 0 ? this.press(this.sel) : null;
  }
  // the right side opens the issue, except where there is something to press
  opens(u, v) {
    return u > 0.94 || (u > 0.5 && this.at(u, v) < 0);
  }
  release() {
    this.playing = false;
    this.sel = this.hot = -1;
    this.begin?.();
  }
  update(dt) {
    this.t += dt;
    this.tick(dt);
    this.paint(this.g);
  }
}
