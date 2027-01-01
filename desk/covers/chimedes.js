// 004 Chimedes: shortest paths played as music
import { t } from '../i18n.js?v=b0b7113f';
import { Cover, W, H, INK, YEL, cond } from './cover.js?v=b0b7113f';

const SCALE = [
  ['A', 220],
  ['C', 261.6],
  ['D', 293.7],
  ['E', 329.6],
  ['G', 392],
  ['A', 440],
  ['C', 523.3],
  ['D', 587.3],
  ['E', 659.3],
  ['G', 784],
  ['A', 880],
  ['G', 784],
  ['E', 659.3],
  ['D', 587.3],
];
const HUES = ['#F2C230', '#F3A6B8', '#E86A2A', '#6FF0F0', '#ffffff'];
export class ChimedesCover extends Cover {
  constructor() {
    super({ no: '004', month: 'OCT 2026', name: 'Chimedes', kind: 'MUSIC MAKER', bg: '#2E5BBA', mast: '#fff', meta: '#DCE6EE' });
    this.nodes = SCALE.map(([n, f], i) => {
      const a = -Math.PI / 2 + (i / SCALE.length) * Math.PI * 2;
      return { n, f, x: 450 + Math.cos(a) * 280, y: 716 + Math.sin(a) * 280, glow: 0, c: HUES[i % 5] };
    });
    this.edges = [
      [0, 5],
      [0, 9],
      [1, 6],
      [2, 11],
      [3, 8],
      [4, 12],
      [5, 10],
      [6, 13],
      [7, 3],
      [8, 12],
      [9, 2],
      [10, 1],
      [11, 7],
      [13, 4],
      [0, 1],
      [3, 4],
      [6, 7],
      [9, 10],
      [12, 13],
    ].map(([a, b]) => ({ a, b, w: Math.round(Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].y - this.nodes[b].y) / 40) }));
    this.sound = false;
    this.from = 0;
    this.route(8);
  }
  hint = t('Tap a note: the music takes the shortest path to it. Sound starts off; switch it on at the bottom of the cover.');
  begin() {
    if (!this.playing) this.sound = false;
  }
  route(to) {
    // Dijkstra
    const D = this.nodes.map(() => Infinity),
      P = {},
      open = new Set(this.nodes.keys());
    D[this.from] = 0;
    this.seen = 0;
    while (open.size) {
      const u = [...open].reduce((a, b) => (D[b] < D[a] ? b : a));
      open.delete(u);
      this.seen++;
      if (u === to || D[u] === Infinity) break;
      for (const e of this.edges) {
        const v = e.a === u ? e.b : e.b === u ? e.a : -1;
        if (v >= 0 && D[u] + e.w < D[v]) {
          D[v] = D[u] + e.w;
          P[v] = u;
        }
      }
    }
    this.path = [to];
    while (this.path[0] !== this.from) this.path.unshift(P[this.path[0]]);
    this.to = to;
    this.cost = D[to];
    this.leg = 0;
    this.k = 0;
    this.rest = 0;
    this.ring(this.from);
  }
  ring(i) {
    this.nodes[i].glow = 1;
    this.now = i;
    if (!this.sound || !this.ac) return;
    const a = this.ac,
      t = a.currentTime,
      o = a.createOscillator(),
      v = a.createGain(),
      o2 = a.createOscillator();
    o.type = 'triangle';
    o.frequency.value = this.nodes[i].f;
    o2.type = 'sine';
    o2.frequency.value = this.nodes[i].f * 2;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.16, t + 0.008);
    v.gain.exponentialRampToValueAtTime(0.0008, t + 1.3);
    o.connect(v);
    o2.connect(v);
    v.connect(a.destination);
    o.start(t);
    o2.start(t);
    o.stop(t + 1.4);
    o2.stop(t + 1.4);
  }
  spots() {
    return [
      ...this.nodes.map((n, i) => ({
        x: n.x - 46,
        y: n.y - 46,
        w: 92,
        h: 92,
        label: t('Note {name}, {i} of 14', { name: n.n, i: i + 1 }),
      })),
      { x: 580, y: 1050, w: 266, h: 100, label: t(this.sound ? 'Sound on' : 'Sound off') },
    ];
  }
  act(i) {
    if (i === 14) {
      this.sound = !this.sound;
      if (this.sound) {
        try {
          this.ac ||= new AudioContext();
          this.ac.resume();
        } catch {
          this.sound = false;
        }
      }
      return t(this.sound ? 'Sound on' : 'Sound off');
    }
    this.from = this.now;
    if (i === this.from) {
      this.ring(i);
      return t('Already on {name}', { name: this.nodes[i].n });
    }
    this.route(i);
    return t('Shortest path: {path}, cost {n}', { path: this.path.map((p) => this.nodes[p].n).join(' '), n: this.cost });
  }
  tick(dt) {
    for (const n of this.nodes) n.glow = Math.max(0, n.glow - dt * 1.1);
    if (this.leg < this.path.length - 1) {
      this.k += dt * 2.1;
      if (this.k >= 1) {
        this.k = 0;
        this.leg++;
        this.ring(this.path[this.leg]);
      }
    } else if ((this.rest += dt) > (this.playing ? 6 : 0.9)) {
      this.from = this.to;
      let t;
      do t = Math.floor(Math.random() * 14);
      while (t === this.from);
      this.route(t);
    }
  }
  ground(g) {
    g.fillStyle = 'rgba(255,255,255,.2)';
    for (let y = 24; y < H; y += 48) for (let x = 24; x < W; x += 48) g.fillRect(x, y, 3, 3);
  }
  net(g) {
    const N = this.nodes,
      line = (a, b, w, c) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.stroke();
      };
    g.lineCap = 'round';
    for (const e of this.edges) line(N[e.a], N[e.b], 4, 'rgba(255,255,255,.34)');
    for (let i = 0; i < this.path.length - 1; i++) {
      const a = N[this.path[i]],
        b = N[this.path[i + 1]];
      line(a, b, 6, 'rgba(242,194,48,.45)');
      if (i < this.leg) line(a, b, 10, YEL);
    }
    if (this.leg < this.path.length - 1) {
      const a = N[this.path[this.leg]],
        b = N[this.path[this.leg + 1]],
        p = { x: a.x + (b.x - a.x) * this.k, y: a.y + (b.y - a.y) * this.k };
      line(a, p, 10, YEL);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(p.x, p.y, 15, 0, 7);
      g.fill();
    }
    N.forEach((n, i) => {
      if (n.glow) {
        g.strokeStyle = `rgba(255,255,255,${n.glow * 0.8})`;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(n.x, n.y, 40 + (1 - n.glow) * 60, 0, 7);
        g.stroke();
      }
      g.fillStyle = INK;
      g.beginPath();
      g.arc(n.x + 4, n.y + 5, 36, 0, 7);
      g.fill();
      g.fillStyle = n.c;
      g.beginPath();
      g.arc(n.x, n.y, 36 + n.glow * 7, 0, 7);
      g.fill();
      if (this.hot === i || i === this.to) {
        g.strokeStyle = this.hot === i ? INK : '#fff';
        g.lineWidth = 6;
        g.stroke();
      }
      g.fillStyle = INK;
      g.font = cond(42);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(n.n, n.x, n.y + 3);
    });
  }
  paint(g) {
    this.head();
    this.net(g);
    this.foot(
      '#fff',
      '#2E5BBA',
      this.playing ? t('PATH COST {n}', { n: this.cost }) : t('TAP A NOTE'),
      t(this.sound ? 'SOUND ON' : 'SOUND OFF'),
    );
    if (this.hot === 14) {
      g.strokeStyle = '#fff';
      g.lineWidth = 4;
      g.strokeRect(610, 1056, 250, 88);
    }
  }
  figure(g, w, h) {
    g.fillStyle = '#2E5BBA';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2 - 450 * 1.08, h / 2 - 716 * 1.08);
    g.scale(1.08, 1.08);
    this.net(g);
    g.restore();
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
  }
}
