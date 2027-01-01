// 002 Guajiragua: a pool with real ripples
import { t } from '../i18n.js?v=b0b7113f';
import { Cover, W, H, clamp, pick } from './cover.js?v=b0b7113f';

const GW = 225,
  GH = 178,
  TOP = 326; // simulation grid; one cell is 4 cover units
export class GuajiraguaCover extends Cover {
  constructor() {
    super({ no: '002', month: 'MAY 2026', name: 'Guajiragua', kind: 'GROUNDWATER', bg: '#1F6E45', mast: '#fff', meta: '#D7EBDD' });
    this.a = new Float32Array(GW * GH);
    this.b = new Float32Array(GW * GH);
    this.wait = 0;
    this.points = Array.from({ length: 15 }, (_, i) => ({ x: 95 + ((i * 317) % 720), y: 470 + ((i * 211) % 500) }));
    // still water, drawn once and then refracted every frame
    const s = document.createElement('canvas');
    s.width = GW * 2;
    s.height = GH * 2;
    const g = s.getContext('2d', { willReadFrequently: true });
    g.scale(0.5, 0.5);
    g.translate(0, -TOP);
    this.head(g);
    const shore = (x) => 396 + Math.sin(x * 0.011) * 22 + Math.sin(x * 0.027 + 2) * 9;
    const line = (d) => {
      g.beginPath();
      g.moveTo(0, shore(0) + d);
      for (let x = 0; x <= W; x += 10) g.lineTo(x, shore(x) + d);
    };
    line(-16);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.closePath();
    g.fillStyle = '#e9d9a6';
    g.fill();
    line(0);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.closePath();
    const q = g.createLinearGradient(0, 390, 0, 1040);
    q.addColorStop(0, '#3fb39a');
    q.addColorStop(0.35, '#17806f');
    q.addColorStop(1, '#0a4a46');
    g.fillStyle = q;
    g.fill();
    const f = (x, y) => Math.sin(x * 0.008 + 1) + Math.cos(y * 0.011) + Math.sin((x + y) * 0.006) + Math.cos((x - y) * 0.004);
    g.fillStyle = 'rgba(215,250,238,.5)';
    for (let y = 440; y < 1040; y += 2)
      for (let x = 0; x < W; x += 2) {
        const v = f(x, y) * 2.2;
        if (Math.floor(v) !== Math.floor(f(x + 3, y) * 2.2) || Math.floor(v) !== Math.floor(f(x, y + 3) * 2.2)) g.fillRect(x, y, 2.5, 2.5);
      }
    for (const p of this.points) {
      g.fillStyle = '#0a3a36';
      g.beginPath();
      g.arc(p.x, p.y, 19, 0, 7);
      g.fill();
      g.fillStyle = '#F3A6B8';
      g.beginPath();
      g.arc(p.x, p.y, 13, 0, 7);
      g.fill();
    }
    this.src = g.getImageData(0, 0, s.width, s.height);
    this.buf = document.createElement('canvas');
    this.buf.width = s.width;
    this.buf.height = s.height;
    this.bg2 = this.buf.getContext('2d');
    this.out = this.bg2.createImageData(s.width, s.height);
    this.src32 = new Uint32Array(this.src.data.buffer);
    this.out32 = new Uint32Array(this.out.data.buffer);
  }
  hint = t('Run your finger or cursor through the water.');
  drop(x, y, r, p) {
    const cx = x / 4,
      cy = (y - TOP) / 4;
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const X = Math.round(cx + i),
          Y = Math.round(cy + j),
          d = Math.hypot(i, j);
        if (d <= r && X > 0 && Y > 18 && X < GW - 1 && Y < GH - 1) this.a[Y * GW + X] -= p * (0.5 + 0.5 * Math.cos((d / r) * Math.PI));
      }
  }
  spots() {
    return this.points.map((p, i) => ({ x: p.x - 28, y: p.y - 28, w: 56, h: 56, label: t('Water point {i} of 15', { i: i + 1 }) }));
  }
  act(i) {
    const p = this.points[i];
    this.drop(p.x, p.y, 7, 60);
    return t('Drop on water point {i} of 15', { i: i + 1 });
  }
  move(u, v) {
    const x = u * W,
      y = (1 - v) * H;
    if (this.lx !== undefined && y > TOP + 80 && y < 1036) {
      const n = Math.min(8, Math.ceil(Math.hypot(x - this.lx, y - this.ly) / 14));
      for (let i = 1; i <= n; i++) this.drop(this.lx + ((x - this.lx) * i) / n, this.ly + ((y - this.ly) * i) / n, 3, 9);
    }
    this.lx = x;
    this.ly = y;
    super.move(u, v);
    return y > TOP + 80 && y < 1036;
  }
  leave() {
    super.leave();
    this.lx = undefined;
  }
  rubs(u, v) {
    const y = (1 - v) * H;
    return y > TOP + 80 && y < 1036;
  }
  click(u, v) {
    const x = u * W,
      y = (1 - v) * H;
    if (y < TOP + 80 || y > 1036) return null;
    this.take();
    this.drop(x, y, 8, 75);
    return t('Splash.');
  }
  tick(dt) {
    if ((this.wait -= dt) < 0) {
      this.wait = this.playing ? 2.6 : 0.8;
      const p = pick(this.points);
      this.drop(p.x, p.y, 5, 34);
    }
    const steps = Math.max(1, Math.min(4, Math.round(dt * 60)));
    for (let s = 0; s < steps; s++) {
      const { a, b } = this;
      for (let y = 19; y < GH - 1; y++)
        for (let i = y * GW + 1, e = i + GW - 2; i < e; i++) b[i] = ((a[i - 1] + a[i + 1] + a[i - GW] + a[i + GW]) * 0.5 - b[i]) * 0.982;
      this.a = b;
      this.b = a;
    }
    const { a, src32, out32 } = this,
      w = GW * 2,
      h = GH * 2;
    for (let y = 0; y < h; y++) {
      const gy = y >> 1;
      for (let x = 0; x < w; x++) {
        const gx = x >> 1,
          i = gy * GW + gx,
          k = y * w + x;
        if (gy < 18 || gx < 1 || gx > GW - 2 || gy > GH - 2) {
          out32[k] = src32[k];
          continue;
        }
        const dx = a[i - 1] - a[i + 1],
          dy = a[i - GW] - a[i + GW];
        if (dx * dx + dy * dy < 0.002) {
          out32[k] = src32[k];
          continue;
        }
        const c = src32[clamp(y + Math.round(dy * 0.9), 0, h - 1) * w + clamp(x + Math.round(dx * 0.9), 0, w - 1)],
          l = clamp((dx + dy) * 7, -70, 110) | 0,
          r = clamp((c & 255) + l, 0, 255),
          gg = clamp(((c >> 8) & 255) + l, 0, 255),
          bb = clamp(((c >> 16) & 255) + l, 0, 255);
        out32[k] = (255 << 24) | (bb << 16) | (gg << 8) | r;
      }
    }
    this.bg2.putImageData(this.out, 0, 0);
  }
  paint(g) {
    this.head();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.buf, 0, TOP, GW * 4, GH * 4);
    if (this.hot >= 0) {
      const p = this.points[this.hot];
      g.strokeStyle = '#fff';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(p.x, p.y, 27, 0, 7);
      g.stroke();
    }
    this.foot('#fff', '#1F6E45', t('1,735 MEASUREMENTS'), t('15 MUNICIPALITIES'));
  }
}
