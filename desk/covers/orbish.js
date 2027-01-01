// 009 Orbish: one word of the sentence is wrong. Tap it, and Orby puts it right
import { t } from '../i18n.js?v=b0b7113f';
import { Cover, W, INK, RED, mono, sans, clamp } from './cover.js?v=b0b7113f';

const SAY = [
  ['ITALIANO', 'Ieri sera ho andato al cinema.', 2, 'sono', 'Last night I went to the cinema.', 'Andare takes essere in the past.'],
  ['FRANÇAIS', 'Ma sœur est vingt ans.', 2, 'a', 'My sister is twenty.', 'In French you have your years: avoir.'],
  ['中文', '我 有 二 只 猫。', 2, '两', 'I have two cats.', 'Before a measure word, two is 两.'],
  ['ITALIANO', 'Ho una cane che si chiama Pepe.', 1, 'un', 'I have a dog called Pepe.', 'Cane is masculine: un cane.'],
  ['FRANÇAIS', 'Je suis mangé une pomme.', 1, 'ai', 'I ate an apple.', 'Manger takes avoir in the past.'],
].map(([tongue, line, bad, fix, means, why]) => ({ tongue, words: line.split(' '), bad, fix, means, why }));

/* Orby's face, as in the project's own stage.js: lit cells on a grid, curved with the glass */
const OPEN = [3, '..##.......##..', '..##.......##..', '..##.......##..', '..##.......##..'],
  SMILE = [10, '..#.........#..', '...##.....##...', '.....#####.....'];
const FACES = {
  calm: [OPEN, SMILE],
  shut: [[5, '..##.......##..'], SMILE],
  happy: [[4, '..##.......##..', '.#..#.....#..#.'], SMILE],
  curious: [
    [1, '..........####.', '...............', '...........##..', '..##.......##..', '..##.......##..', '..##.......##..'],
    [11, '.........##....', '......###......'],
  ],
  confused: [
    [3, '..##...........', '..##...........', '..##.......##..', '..##.......##..'],
    [10, '.........##....', '......###......', '....##.........'],
  ],
};
const TALK = [
  [11, '.....#...#.....', '......###......'],
  [10, '...#########...', '....#.....#....', '.....#####.....'],
  [10, '....#######....', '.....#####.....'],
  [9, '...#########...', '...#.......#...', '....#.....#....', '.....#####.....'],
];
const R = 1.6,
  CELL = 0.135,
  FAR = Math.hypot(11, 0.3),
  TILT = Math.atan2(0.3, 11),
  ZOOM = 95 / 36 / 0.84;
function spot(x, z) {
  const y = Math.sqrt(R ** 2 - x ** 2 - z ** 2),
    up = z * Math.cos(TILT) - y * Math.sin(TILT),
    s = (ZOOM / (FAR - y * Math.cos(TILT) - z * Math.sin(TILT))) * 1000;
  return [500 + x * s, 500 - up * s];
}
function outline([top, ...rows]) {
  const p = new Path2D(),
    h = CELL * 0.42;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '#') return;
      const cx = (x - 7) * CELL + 0.12,
        cz = (7 - top - y) * CELL;
      p.moveTo(...spot(cx - h, cz + h));
      for (const [a, b] of [
        [h, h],
        [h, -h],
        [-h, -h],
      ])
        p.lineTo(...spot(cx + a, cz + b));
      p.closePath();
    }),
  );
  return p;
}
const LOOKS = Object.fromEntries(Object.entries(FACES).map(([k, v]) => [k, v.map(outline)])),
  MOUTHS = TALK.map(outline);

export class OrbishCover extends Cover {
  constructor() {
    super({
      no: '009',
      month: 'DEC 2026',
      name: 'Orbish',
      kind: 'LANGUAGE TUTOR',
      bg: '#C4257E',
      mast: '#FFF0E2',
      meta: '#fff',
      ring: 'rgba(255,255,255,.2)',
      dark: '#1B1060',
      light: '#fff',
      slip: RED,
    });
    this.orb = new Image();
    this.orb.src = new URL('../../assets/orb.webp', import.meta.url);
    this.loaded = this.orb.decode().catch(() => {});
    this.begin();
  }
  hint = t('One word in the sentence is wrong. Tap it, and Orby puts it right.');
  ground(g) {
    // rings of sound around the orb
    g.strokeStyle = this.ring;
    g.lineWidth = 3;
    for (let r = 250; r < 900; r += 62) {
      g.beginPath();
      g.arc(450, 530, r, 0, 7);
      g.stroke();
    }
  }
  begin() {
    this.n = 0;
    this.fixed = 0;
    this.line(0);
  }
  line(n) {
    this.n = n % SAY.length;
    this.s = SAY[this.n];
    this.k = 0;
    this.done = false;
    this.miss = -1;
    this.lay();
  }
  // the words as tiles, in as many centred rows as they need
  lay() {
    const g = this.g,
      rows = [[]];
    g.font = sans(44, 700);
    const all = this.s.words.reduce((a, x) => a + g.measureText(x).width + 44, this.done ? g.measureText(this.s.fix).width + 44 : 0),
      room = all > 792 ? Math.max(all * 0.62, 480) : 792; // two rows of about the same length
    let w = 0;
    this.s.words.forEach((text, i) => {
      const add = (tile) => {
        tile.w = g.measureText(tile.text).width + 34;
        if (w + tile.w > room) {
          rows.push([]);
          w = 0;
        }
        tile.x = w;
        w += tile.w + 10;
        rows.at(-1).push(tile);
      };
      const end = i === this.s.bad && /[.。]$/.test(text) ? text.at(-1) : '';
      add({ text, i, bad: this.done && i === this.s.bad });
      if (this.done && i === this.s.bad) add({ text: this.s.fix + end, i, fix: true });
    });
    this.tiles = rows.flatMap((row, r) => {
      const last = row.at(-1),
        x = (W - last.x - last.w) / 2;
      return row.map((c) => ({ ...c, x: x + c.x, y: (rows.length > 1 ? 798 : 832) + r * 74, h: 64 }));
    });
  }
  spots() {
    if (this.done) return [{ x: 54, y: 790, w: 792, h: 220, label: t('Next sentence') }];
    return this.tiles.map((c) => ({ ...c, label: t('{word}: press if this is the wrong word', { word: c.text }) }));
  }
  act(i) {
    if (this.done) {
      this.line(this.n + 1);
      this.sel = this.hot = -1;
      return this.s.words.join(' ');
    }
    if (i !== this.s.bad) {
      this.miss = i;
      this.wait = 1.1;
      return t('{word} is right. Try another word.', { word: this.s.words[i] });
    }
    this.solve();
    return `${this.s.fix}. ${t(this.s.why)}`;
  }
  solve() {
    this.done = true;
    this.fixed++;
    this.miss = this.sel = this.hot = -1;
    this.k = 0;
    this.lay();
  }
  tick(dt) {
    this.k += dt;
    if (this.miss >= 0 && (this.wait -= dt) <= 0) this.miss = -1;
    if (this.done && this.k > (this.playing ? 5 : 3.2)) this.line(this.n + 1);
    else if (!this.done && !this.playing && this.k > 2.8) this.solve();
  }
  paint(g) {
    this.head();
    const s = this.s,
      talking = this.k < 1.5,
      size = 470,
      bob = Math.sin(this.t * 1.5) * 6,
      look = this.hot >= 0 && !this.done ? this.tiles[this.hot] : null,
      lean = look ? clamp((look.x + look.w / 2 - 450) / 400, -1, 1) * 26 : 0;
    g.save();
    g.translate(450 - size / 2, 530 - size / 2 + bob);
    g.scale(size / 1000, size / 1000);
    if (this.orb.complete && this.orb.naturalWidth) g.drawImage(this.orb, 0, 0, 1000, 1000);
    else {
      g.fillStyle = '#0d0d12';
      g.beginPath();
      g.arc(500, 500, 460, 0, 7);
      g.fill();
    }
    const blink = this.t % 3.7 > 3.58,
      mood = this.miss >= 0 ? 'confused' : this.done ? 'happy' : look ? 'curious' : blink ? 'shut' : 'calm',
      [eyes, mouth] = LOOKS[mood];
    g.translate(lean, look ? 14 : 0);
    g.fillStyle = '#fff';
    g.fill(eyes);
    g.fill(talking && this.miss < 0 ? MOUTHS[Math.floor(this.k * 9) % MOUTHS.length] : mouth);
    g.restore();

    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = this.meta;
    g.font = mono(24);
    g.fillText(s.tongue, 54, 350);
    g.textAlign = 'right';
    g.fillText(`${this.n + 1}/${SAY.length}`, 846, 350);

    this.tiles.forEach((c, i) => {
      const hot = !this.done && this.hot === i;
      g.fillStyle = c.fix || hot ? this.dark : this.miss === c.i ? '#FFD9DF' : '#fff';
      g.fillRect(c.x, c.y, c.w, c.h);
      g.textAlign = 'center';
      g.font = sans(44, 700);
      g.fillStyle = c.fix || hot ? this.light : c.bad ? this.slip : INK;
      g.fillText(c.text, c.x + c.w / 2, c.y + c.h / 2 + 2);
      if (c.bad) {
        const k = clamp(this.k * 4);
        g.strokeStyle = this.slip;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(c.x + 8, c.y + c.h - 14);
        g.lineTo(c.x + 8 + (c.w - 16) * k, c.y + c.h - 14 - (c.h - 28) * k);
        g.stroke();
      }
    });
    g.fillStyle = this.meta;
    g.textAlign = 'center';
    g.font = sans(30, 600);
    g.fillText(t(this.done ? s.why : s.means), 450, 984);
    this.foot(
      this.dark,
      this.light,
      t(this.done ? 'PUT RIGHT' : 'FIND THE SLIP'),
      this.playing ? t('{n} FIXED', { n: this.fixed }) : t('TAP A WORD'),
    );
  }
}
