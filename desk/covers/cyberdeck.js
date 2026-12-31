// The Cyberdeck cover: a playable breach puzzle drawn on a 2D canvas.
// Rules: pick from the top row, then alternate column / row. Upload both daemons before the buffer fills.
import { t } from '../i18n.js';

const W = 900,
  H = 1200,
  N = 5,
  BUF = 6,
  SECONDS = 30;
const CODES = ['1C', '55', 'BD', 'E9', '7A', 'FF'];
const YEL = '#F2C230',
  INK = '#161616',
  ORA = '#E86A2A',
  DIM = '#8d8a80';
const GX = 70,
  GY = 498,
  CW = 152,
  CH = 78; // matrix origin and cell size

const pick = (a) => a[Math.floor(Math.random() * a.length)];

function makePuzzle() {
  const grid = Array.from({ length: N }, () => Array.from({ length: N }, () => pick(CODES)));
  // walk a legal path first, then cut the daemons out of it: always solvable
  for (;;) {
    const path = [],
      used = new Set();
    let line = 0,
      isRow = true;
    for (let i = 0; i < 5; i++) {
      const free = [];
      for (let k = 0; k < N; k++) {
        const c = isRow ? [line, k] : [k, line];
        if (!used.has(c.join())) free.push(c);
      }
      if (!free.length) break;
      const c = pick(free);
      used.add(c.join());
      path.push(c);
      line = isRow ? c[1] : c[0];
      isRow = !isRow;
    }
    if (path.length < 5) continue;
    const code = path.map(([r, c]) => grid[r][c]);
    return { grid, path, daemons: [code.slice(0, 2), code.slice(2, 5)] };
  }
}

export class CyberdeckCover {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.playing = false;
    this.wins = 0;
    this.rain = Array.from({ length: 13 }, (_, i) => ({ x: i * 72 + 18, y: Math.random() * H, v: 30 + Math.random() * 60 }));
    this.reset();
  }
  reset() {
    Object.assign(this, makePuzzle());
    this.picked = [];
    this.t = 0;
    this.left = SECONDS;
    this.end = null;
    this.endT = 0;
    this.hover = null;
    this.cursor = 0;
  }
  // which line is live: the first row, then the column / row of the last pick
  line() {
    const n = this.picked.length;
    if (!n) return { row: 0 };
    const [r, c] = this.picked[n - 1];
    return n % 2 ? { col: c } : { row: r };
  }
  legal(r, c) {
    const l = this.line();
    return !this.end && this.picked.length < BUF && (l.row === r || l.col === c) && !this.picked.some((p) => p[0] === r && p[1] === c);
  }
  done(d) {
    const s = this.picked.map(([r, c]) => this.grid[r][c]).join(' ');
    return s.includes(d.join(' '));
  }
  choose(r, c) {
    if (!this.legal(r, c)) return false;
    this.picked.push([r, c]);
    if (this.daemons.every((d) => this.done(d))) this.finish('win');
    else {
      const free = [...Array(N).keys()].some((k) => {
        const l = this.line();
        return l.row !== undefined ? this.legal(l.row, k) : this.legal(k, l.col);
      });
      if (!free || this.picked.length >= BUF) this.finish('full');
    }
    return true;
  }
  finish(how) {
    this.end = how;
    this.endT = 0;
    if (how === 'win' && this.playing) this.wins++;
  }

  hint = t('Tap a code in the lit row to break in. Arrow keys and Enter work too.');
  release() {
    this.playing = false;
    this.hover = null;
    this.reset();
  }
  leave() {
    this.hover = null;
  }

  /* ---- input ---- */
  cellAt(u, v) {
    const x = u * W,
      y = (1 - v) * H,
      c = Math.floor((x - GX) / CW),
      r = Math.floor((y - GY) / CH);
    return r >= 0 && r < N && c >= 0 && c < N ? [r, c] : null;
  }
  takeOver() {
    if (!this.playing) {
      this.playing = true;
      this.reset();
      return true;
    }
    return false;
  }
  move(u, v) {
    this.hover = this.cellAt(u, v);
    return !!(this.hover && (!this.playing || this.legal(...this.hover)));
  }
  click(u, v) {
    const cell = this.cellAt(u, v);
    if (!cell) return null;
    if (this.takeOver()) return t('Your turn.') + ' ' + this.status();
    if (this.end) {
      this.reset();
      return t('New puzzle.') + ' ' + this.status();
    }
    return this.choose(...cell) ? this.status() : t('That code is not on the highlighted line.');
  }
  key(k) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(k)) return null;
    if (this.takeOver()) return t('Your turn.') + ' ' + this.status();
    if (this.end) {
      this.reset();
      return t('New puzzle.') + ' ' + this.status();
    }
    const l = this.line(),
      at = () => (l.row !== undefined ? [l.row, this.cursor] : [this.cursor, l.col]);
    if (k === 'Enter' || k === ' ') {
      const ok = this.choose(...at());
      this.hover = null;
      return ok ? this.status() : t('Already used.');
    }
    this.cursor = (this.cursor + (k === 'ArrowLeft' || k === 'ArrowUp' ? N - 1 : 1)) % N;
    this.hover = at();
    const code = this.grid[this.hover[0]][this.hover[1]];
    return this.legal(...this.hover) ? code : t('{code}, used', { code });
  }
  status() {
    if (this.end === 'win') return t('Breached. Both daemons uploaded.');
    if (this.end) return t('Breach failed. Press any code for a new puzzle.');
    const l = this.line();
    const where = l.row !== undefined ? t('Pick from row {n}.', { n: l.row + 1 }) : t('Pick from column {n}.', { n: l.col + 1 });
    const daemons = this.daemons.map((d, i) =>
      t(this.done(d) ? 'Daemon {i}: {code}, uploaded' : 'Daemon {i}: {code}', { i: i + 1, code: d.join(' ') }),
    );
    return `${t('Buffer {n} of {m}.', { n: this.picked.length, m: BUF })} ${where} ${daemons.join('; ')}`;
  }

  /* ---- time ---- */
  update(dt) {
    this.t += dt;
    for (const r of this.rain) {
      r.y += r.v * dt;
      if (r.y > H + 200) r.y = -200;
    }
    if (this.end) {
      this.endT += dt;
      if (this.endT > (this.playing ? 5 : 2.2)) this.reset();
    } else if (this.playing) {
      if (this.picked.length) this.left -= dt;
      if (this.left <= 0) {
        this.left = 0;
        this.finish('time');
      }
    } else {
      this.left = Math.max(0, this.left - dt);
      if (this.t > 1.1 * (this.picked.length + 1)) this.choose(...this.path[this.picked.length]);
    }
    this.draw();
  }

  draw() {
    const g = this.ctx,
      mono = (s, w = 400) => `${w} ${s}px "DM Mono", "Noto Sans SC", monospace`;
    g.fillStyle = INK;
    g.fillRect(0, 0, W, H);
    g.font = mono(22);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    this.rain.forEach((r, i) => {
      for (let k = 0; k < 9; k++) {
        g.fillStyle = `rgba(242,194,48,${0.13 - k * 0.013})`;
        g.fillText(CODES[(i * 7 + k * 3) % 6], r.x, r.y - k * 34);
      }
    });
    // masthead
    g.font = mono(25, 500);
    g.fillStyle = '#c9c6bc';
    g.textAlign = 'left';
    g.fillText(t('NO. {n}', { n: '005' }), 54, 52);
    g.textAlign = 'right';
    g.fillText(t('NOV 2026'), W - 54, 52);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.font = '330px "Abril Fatface", serif';
    g.font = `${Math.floor((330 * 806) / g.measureText('Bryan').width)}px "Abril Fatface", serif`;
    g.fillStyle = YEL;
    g.fillText('Bryan', 44, 296);

    // buffer and clock
    g.textBaseline = 'middle';
    g.font = mono(22, 500);
    for (let i = 0; i < BUF; i++) {
      const x = GX + i * 88;
      const p = this.picked[i];
      g.strokeStyle = p ? YEL : '#5b594f';
      g.lineWidth = 3;
      g.strokeRect(x, 404, 76, 54);
      if (p) {
        g.fillStyle = YEL;
        g.textAlign = 'center';
        g.font = mono(30, 500);
        g.fillText(this.grid[p[0]][p[1]], x + 38, 433);
      }
    }
    g.font = mono(40, 500);
    g.textAlign = 'right';
    g.fillStyle = this.left < 8 ? ORA : '#fff';
    g.fillText(this.left.toFixed(1), W - 70, 433);
    g.fillStyle = '#34332d';
    g.fillRect(GX, 474, W - GX * 2, 6);
    g.fillStyle = this.left < 8 ? ORA : YEL;
    g.fillRect(GX, 474, ((W - GX * 2) * this.left) / SECONDS, 6);

    // matrix
    const l = this.line();
    if (!this.end) {
      g.fillStyle = 'rgba(242,194,48,.17)';
      if (l.row !== undefined) g.fillRect(GX, GY + l.row * CH, CW * N, CH);
      else g.fillRect(GX + l.col * CW, GY, CW, CH * N);
    }
    g.textAlign = 'center';
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const x = GX + c * CW + CW / 2,
          y = GY + r * CH + CH / 2 + 2;
        const used = this.picked.some((p) => p[0] === r && p[1] === c),
          ok = this.legal(r, c);
        const hot = this.hover && this.hover[0] === r && this.hover[1] === c;
        if (hot) {
          g.strokeStyle = ok ? YEL : '#77746a';
          g.lineWidth = 4;
          g.strokeRect(x - CW / 2 + 8, y - CH / 2 + 6, CW - 16, CH - 16);
        }
        if (hot && ok) {
          g.fillStyle = YEL;
          g.fillRect(x - CW / 2 + 8, y - CH / 2 + 6, CW - 16, CH - 16);
        }
        g.font = mono(42, 500);
        g.fillStyle = hot && ok ? INK : used ? '#55534a' : ok ? YEL : DIM;
        g.fillText(used ? '[ ]' : this.grid[r][c], x, y);
      }
    // daemons
    this.daemons.forEach((d, i) => {
      const y = 930 + i * 54,
        ok = this.done(d);
      g.textAlign = 'left';
      g.font = mono(32, 500);
      g.fillStyle = ok ? YEL : '#fff';
      g.fillText(d.join('  '), GX, y);
      g.textAlign = 'right';
      g.font = mono(24, 500);
      g.fillStyle = ok ? YEL : DIM;
      g.fillText(ok ? t('UPLOADED') : `DAEMON_0${i + 1}`, W - GX, y);
    });
    // title block
    g.fillStyle = YEL;
    g.fillRect(54, 1050, 476, 100);
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.font = 'condensed 900 88px "Archivo", "Noto Sans SC", sans-serif';
    g.fillText('CYBERDECK', 76, 1105, 432);
    g.fillStyle = '#c9c6bc';
    g.font = mono(22);
    g.textAlign = 'right';
    g.fillText(t(this.playing ? 'YOUR BREACH' : 'DEMO RUNNING'), W - 54, 1086);
    g.fillText(this.playing ? t('WON {n}', { n: this.wins }) : t('TAP TO PLAY'), W - 54, 1118);

    if (this.end) {
      const k = Math.min(1, this.endT * 5),
        win = this.end === 'win',
        h = 210 * k;
      g.fillStyle = win ? YEL : ORA;
      g.fillRect(0, 690 - h / 2, W, h);
      if (k > 0.8) {
        g.fillStyle = INK;
        g.textAlign = 'center';
        g.font = 'condensed 900 150px "Archivo", "Noto Sans SC", sans-serif';
        g.fillText(t(win ? 'BREACHED' : this.end === 'time' ? 'TIME OUT' : 'LOCKED OUT'), W / 2, 700, 820);
      }
    }
  }
}
