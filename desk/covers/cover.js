// What the canvas covers share. Each cover lists its spots (things you can press) and this class
// turns them into hover, click and keyboard control. Covers are drawn in 900 by 1200 units.
import { t } from '../i18n.js';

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

export class Cover {
  constructor(o) {
    Object.assign(this, { playing: false, night: false, t: 0, sel: -1, hot: -1 }, o);
    const c = (this.canvas = document.createElement('canvas')),
      k = 0.8;
    c.width = W * k;
    c.height = H * k;
    this.g = c.getContext('2d');
    this.g.scale(k, k);
    this.g.font = '330px "Abril Fatface", serif';
    this.mastSize = Math.floor((330 * 806) / this.g.measureText('Bryan').width);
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
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.font = `${this.mastSize}px "Abril Fatface", serif`;
    g.fillStyle = this.mast;
    g.fillText('Bryan', 44, 296);
    g.textBaseline = 'middle';
  }
  foot(box, ink, a, b, col = this.meta) {
    const g = this.g;
    g.font = mono(23);
    const note = Math.max(g.measureText(a).width, g.measureText(b).width);
    g.font = cond(88);
    const w = Math.min(724 - note, g.measureText(this.name).width);
    g.fillStyle = box;
    g.fillRect(54, 1050, w + 44, 100);
    g.fillStyle = ink;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(this.name, 76, 1105, w);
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
