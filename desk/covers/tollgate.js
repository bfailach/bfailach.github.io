// 006 Tollgate: strike out what the scanners catch
import { t } from '../i18n.js?v=b0b7113f';
import { Cover, W, H, INK, RED, YEL, mono, cond, sans, clamp } from './cover.js?v=b0b7113f';

// [code, the flagged part, tool, why]
const CODE = [
  ['# settings.py'],
  ['DB_PASSWORD = "hunter2-prod"', '"hunter2-prod"', 'gitleaks', 'a password in the code'],
  ['API_KEY = "not-a-real-key-88"', '"not-a-real-key-88"', 'gitleaks', 'a key in the code'],
  ['DEBUG = False'],
  ['# notes.py'],
  ['def list_all(db, name):'],
  ['  q = f"SELECT * FROM {name}"', 'f"SELECT * FROM {name}"', 'Semgrep', 'a query open to injection'],
  ['  return db.execute(q)'],
  ['def backup(cmd):'],
  ['  run(cmd, shell=True)', 'shell=True', 'Semgrep', 'a command open to injection'],
  ['# requirements.txt'],
  ['requests==2.19.0', '2.19.0', 'pip-audit', 'a version with a known hole'],
  ['# main.tf'],
  ['cidr_blocks = ["0.0.0.0/0"]', '"0.0.0.0/0"', 'Checkov', 'a network open to everyone'],
];
const CH = 25.2,
  ROW = 47,
  TOP6 = 382; // letter width, line height, first line
const FLAGS = CODE.flatMap(([l, bad, tool, why], row) =>
  bad ? [{ row, x: 54 + l.indexOf(bad) * CH, w: bad.length * CH, tool, why }] : [],
);
const PIPE = [
  ['gitleaks', 'leaked secrets'],
  ['Semgrep', 'insecure code'],
  ['pip-audit', 'vulnerable packages'],
  ['Checkov', 'infrastructure'],
  ['zizmor', 'workflows'],
  ['Trivy', 'container image'],
  ['Syft', 'bill of materials'],
  ['cosign', 'signature'],
];
function inkStamp() {
  // a round rubber stamp, drawn once at double size, then worn
  const c = document.createElement('canvas');
  c.width = c.height = 800;
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.translate(200, 200);
  g.strokeStyle = g.fillStyle = '#C4200F';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const ring = (r, w) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
  };
  ring(148, 9);
  ring(136, 3);
  ring(94, 3);
  const arc = (text, size, r, up, gap) => {
    g.font = cond(size);
    const ws = [...text].map((ch) => g.measureText(ch).width + gap),
      sum = ws.reduce((x, y) => x + y);
    let a = -sum / 2 / r;
    [...text].forEach((ch, i) => {
      a += ws[i] / 2 / r;
      g.save();
      g.rotate(up ? a : -a);
      g.translate(0, up ? -r : r);
      g.fillText(ch, 0, 0);
      g.restore();
      a += ws[i] / 2 / r;
    });
  };
  arc('TOLLGATE', 36, 114, true, 8);
  arc(t('DO NOT MERGE'), 32, 116, false, 1.5);
  g.globalCompositeOperation = 'destination-out';
  g.fillRect(-170, -48, 340, 96);
  g.globalCompositeOperation = 'source-over'; // room for the band
  g.fillRect(-168, -40, 336, 80);
  g.globalCompositeOperation = 'destination-out';
  g.font = cond(84);
  g.fillText(t('BLOCKED'), 0, 5, 312);
  let q = 7;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const r = rnd() ** 4 * 3.2 + 0.35;
    g.globalAlpha = 0.5 + rnd() * 0.5;
    g.beginPath();
    g.arc(rnd() * 400 - 200, rnd() * 400 - 200, r, 0, 7);
    g.fill();
  }
  g.globalAlpha = 0.3;
  const fade = g.createRadialGradient(120, 110, 10, 120, 110, 130);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, 'transparent');
  g.fillStyle = fade;
  g.fillRect(-200, -200, 400, 400);
  return c;
}
export class TollgateCover extends Cover {
  constructor() {
    super({ no: '006', month: 'DEC 2026', name: 'Tollgate', kind: 'SECURITY GATE', bg: YEL, mast: RED, meta: INK });
    this.begin();
  }
  hint = t('Something in this commit is dangerous. Rub the code to find it.');
  begin() {
    this.bars = FLAGS.map(() => 0);
    this.found = FLAGS.map(() => false);
    this.beam = -1;
    this.idle = 0;
    this.done = 0;
    this.py = null;
  }
  get n() {
    return this.found.filter(Boolean).length;
  }
  spots() {
    return FLAGS.map((f, i) => ({
      x: f.x,
      y: TOP6 + f.row * ROW - ROW / 2,
      w: f.w,
      h: ROW,
      label: this.found[i] ? t('{tool} caught {why}.', { tool: f.tool, why: t(f.why) }) : t('Something on line {n}', { n: f.row + 1 }),
    }));
  }
  strike(i) {
    this.found[i] = true;
    this.idle = 0;
    const f = FLAGS[i];
    return `${t('{tool} caught {why}.', { tool: f.tool, why: t(f.why) })} ${this.n === FLAGS.length ? t('Merge blocked.') : t('{n} of {m} found.', { n: this.n, m: FLAGS.length })}`;
  }
  act(i) {
    if (this.n === FLAGS.length) {
      this.begin();
      return t('A fresh commit. Rub the code again.');
    }
    return this.strike(i);
  }
  inCode(y) {
    return y > TOP6 - ROW / 2 && y < TOP6 + CODE.length * ROW - ROW / 2;
  }
  rubs(u, v) {
    return this.inCode((1 - v) * H);
  }
  move(u, v) {
    // everything between the last point and this one gets rubbed
    const x = u * W,
      y = (1 - v) * H,
      on = this.inCode(y),
      from = this.last || [x, y];
    this.last = [x, y];
    this.py = on ? y : null;
    if (!on) {
      this.hot = -1;
      return false;
    }
    this.take();
    this.idle = 0;
    if (this.n === FLAGS.length) return true;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / 16));
    this.said = null;
    for (let k = 1; k <= steps; k++) {
      const i = this.at((from[0] + ((x - from[0]) * k) / steps) / W, 1 - (from[1] + ((y - from[1]) * k) / steps) / H);
      if (i >= 0 && !this.found[i]) this.said = this.strike(i);
    }
    return true;
  }
  leave() {
    super.leave();
    this.last = this.py = null;
  }
  click(u, v) {
    if (!this.rubs(u, v)) return null;
    const full = this.n === FLAGS.length && this.playing;
    if (full) return this.act(0);
    this.move(u, v);
    return this.said || t('Nothing dangerous there.');
  }
  tick(dt) {
    this.bars = this.bars.map((b, i) => (this.found[i] ? Math.min(1, b + dt * 4.5) : 0));
    this.done = this.n === FLAGS.length ? this.done + dt : 0;
    if (this.playing) {
      if ((this.idle += dt) > 12) {
        this.playing = false;
        this.begin();
      }
      return;
    }
    if (this.done > 4) this.begin();
    else if (!this.done) {
      this.beam += dt * 2.6;
      FLAGS.forEach((f, i) => {
        if (this.beam > f.row) this.found[i] = true;
      });
    }
  }
  paint(g) {
    this.head();
    const y = this.playing ? this.py : this.done ? null : TOP6 + this.beam * ROW;
    if (y !== null && this.inCode(y)) {
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.fillRect(0, y - ROW / 2, W, ROW);
    }
    g.textAlign = 'left';
    g.font = mono(CH / 0.6);
    CODE.forEach(([l], i) => {
      g.fillStyle = l[0] === '#' ? '#6A4E00' : INK;
      g.fillText(l, 54, TOP6 + i * ROW, l.length * CH);
    });
    FLAGS.forEach((f, i) => {
      const t = TOP6 + f.row * ROW - 23,
        w = (f.w + 12) * (1 - (1 - this.bars[i]) ** 3);
      if (this.hot === i && !this.found[i]) {
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.strokeRect(f.x - 6, t, f.w + 12, 46);
      }
      if (!w) return;
      g.save();
      g.beginPath();
      g.rect(f.x - 6, t, w, 46);
      g.clip();
      g.fillStyle = INK;
      g.fillRect(f.x - 6, t, f.w + 12, 46);
      g.fillStyle = YEL;
      g.font = mono(27);
      g.fillText(f.tool.toUpperCase(), f.x + 8, t + 25, f.w - 16);
      g.restore();
    });
    if (this.done > 0.35) {
      // the stamp drops, squashes a little and settles
      const t = this.done - 0.35,
        k = clamp(t / 0.14),
        z = k < 1 ? 1.9 - 0.95 * k * k : 1 - 0.05 * Math.exp(-(t - 0.14) * 14);
      this.stamp ||= inkStamp();
      g.save();
      g.globalAlpha = 0.25 + 0.75 * k;
      g.translate(724, 830);
      g.rotate(-0.2);
      g.scale(z, z);
      g.drawImage(this.stamp, -200, -200, 400, 400);
      g.restore();
    }
    this.foot(INK, YEL, t('{n} OF {m} FOUND', { n: this.n, m: FLAGS.length }), t(this.playing ? 'YOUR SCAN' : 'RUB THE CODE'));
  }
  pose() {
    // figure 1 always shows the finished page
    const old = [this.bars, this.found, this.done, this.hot, this.playing, this.py];
    const set = (v) => {
      [this.bars, this.found, this.done, this.hot, this.playing, this.py] = v;
      this.paint(this.g);
    };
    set([FLAGS.map(() => 1), FLAGS.map(() => true), 0.01, -1, true, null]);
    return () => set(old);
  }
  figure(g, w, h) {
    // page 4: the pipeline
    g.fillStyle = INK;
    g.fillRect(0, 0, w, h);
    const top = 60,
      step = (h - 90) / PIPE.length;
    g.strokeStyle = YEL;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(140, top + 20);
    g.lineTo(140, top + step * 7 + 20);
    g.stroke();
    g.textBaseline = 'middle';
    PIPE.forEach(([n, d], i) => {
      const y = top + i * step + 20;
      g.fillStyle = i > 4 ? '#fff' : YEL;
      g.beginPath();
      g.arc(140, y, 22, 0, 7);
      g.fill();
      g.textAlign = 'left';
      g.font = sans(46, 700);
      g.fillStyle = '#fff';
      g.fillText(n, 200, y);
      g.font = mono(30, 400);
      g.fillStyle = '#c9c6bc';
      g.textAlign = 'right';
      g.fillText(t(d), w - 100, y);
    });
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
  }
}
