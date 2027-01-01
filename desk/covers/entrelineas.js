// 007 Entre líneas: margin notes write themselves
import { lang, t } from '../i18n.js?v=b0b7113f';
import { Cover, W, INK, RED, YEL, mono, clamp } from './cover.js?v=b0b7113f';

const BOOK = {
  en: [
    'In a village of La Mancha, the',
    'name of which I have no desire',
    'to call to mind, there lived not',
    'long since one of those gentle-',
    'men that keep a lance in the',
    'lance-rack, an old buckler, a',
    'lean hack, and a greyhound',
    'for coursing.',
  ],
  es: [
    'En un lugar de la Mancha,',
    'de cuyo nombre no quiero',
    'acordarme, no ha mucho',
    'tiempo que vivía un hidalgo',
    'de los de lanza en astillero,',
    'adarga antigua, rocín flaco',
    'y galgo corredor.',
    '',
  ],
  zh: [
    '在拉曼恰的一个村庄，',
    '村名我不想提起，',
    '不久以前住着一位绅士。',
    '他这类人的家里，',
    '架上总有一支长矛，',
    '还有一面旧盾牌、',
    '一匹瘦马、',
    '一只跑得快的猎犬。',
  ],
};
const MARGIN = {
  en: [
    [
      ['why hide', 'the name?'],
      ['start here,', 'read slowly'],
    ],
    [
      ['a gentleman', 'of habit'],
      ['not long since?', 'say when!'],
    ],
    [
      ['the lance', 'never moves'],
      ['old buckler =', 'old stories'],
    ],
    [
      ['poor horse,', 'lucky dog'],
      ['already', 'running!'],
    ],
  ],
  es: [
    [
      ['¿cuál lugar?', '¡dilo ya!'],
      ['empieza aquí,', 'sin prisa'],
    ],
    [
      ['no ha mucho:', '¿cuánto?'],
      ['un hidalgo de', 'costumbres'],
    ],
    [
      ['esa lanza ya', 'ni se mueve'],
      ['adarga vieja,', 'historia vieja'],
    ],
    [
      ['pobre rocín,', 'galgo feliz'],
      ['¡ya va', 'corriendo!'],
    ],
  ],
  zh: [
    [
      ['为什么', '不说村名？'],
      ['从这里', '慢慢读'],
    ],
    [
      ['一位讲究', '的绅士'],
      ['不久以前？', '到底多久！'],
    ],
    [
      ['长矛', '从没动过'],
      ['旧盾牌，', '旧故事'],
    ],
    [
      ['可怜的马，', '幸运的狗'],
      ['已经', '跑起来了！'],
    ],
  ],
};
const TEXT = BOOK[lang] || BOOK.en,
  NOTES = MARGIN[lang] || MARGIN.en;
export class EntreLineasCover extends Cover {
  constructor() {
    super({ no: '007', month: 'DEC 2026', name: 'Entre líneas', kind: 'BOOK MARKET', bg: '#F4EEDD', mast: '#1F3FA8', meta: '#4A4433' });
    this.begin();
  }
  hint = t('Tap a line of the book and a margin note writes itself.');
  begin() {
    this.notes = [];
    this.wait = 0.4;
  }
  ground(g) {
    g.strokeStyle = 'rgba(31,63,168,.2)';
    g.lineWidth = 2;
    g.beginPath();
    for (let y = 412; y < 1040; y += 70) {
      g.moveTo(0, y);
      g.lineTo(W, y);
    }
    g.stroke();
    g.strokeStyle = 'rgba(212,42,26,.55)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(304, 330);
    g.lineTo(304, 1040);
    g.stroke();
  }
  opens(u) {
    return u > 0.5; // the lines reach across the page: the margin side writes, the other side opens
  }
  spots() {
    return NOTES.map((n, i) => ({
      x: 40,
      y: 350 + i * 140,
      w: 820,
      h: 138,
      label: t('Lines {a} and {b}', { a: i * 2 + 1, b: i * 2 + 2 }),
    }));
  }
  write(i) {
    const old = this.notes.find((n) => n.i === i),
      v = old ? (old.v + 1) % 2 : 0;
    this.notes = this.notes.filter((n) => n.i !== i);
    this.notes.push({ i, v, k: 0, red: (i + v) % 2 });
    return NOTES[i][v];
  }
  act(i) {
    return t('Note: {text}', { text: this.write(i).join(lang === 'zh' ? '' : ' ') });
  }
  tick(dt) {
    for (const n of this.notes) n.k += dt * 0.85;
    if (!this.playing && (this.wait -= dt) < 0) {
      if (this.notes.length > 3) {
        this.notes = [];
        this.wait = 1;
      } else {
        this.write(this.notes.length);
        this.wait = this.notes.length > 3 ? 5 : 1.7;
      }
    }
  }
  paint(g) {
    this.head();
    if (this.hot >= 0) {
      g.fillStyle = 'rgba(242,194,48,.35)';
      g.fillRect(312, 350 + this.hot * 140, 548, 138);
    }
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = INK;
    g.font = '35px Georgia, "Times New Roman", "Noto Serif SC", serif';
    TEXT.forEach((l, i) => g.fillText(l, 330, 400 + i * 70, 520));
    for (const n of this.notes) {
      const ink = n.red ? '#C42617' : '#1F3FA8',
        y = 400 + n.i * 140,
        a = clamp(n.k * 2.2),
        b = clamp(n.k * 2.2 - 0.9);
      g.strokeStyle = ink;
      g.lineWidth = 4;
      g.lineCap = 'round';
      const wob = (x0, x1, yy, k) => {
        g.beginPath();
        for (let x = x0; x <= x0 + (x1 - x0) * k; x += 8) {
          const q = yy + Math.sin(x * 0.045 + n.i) * 3;
          x === x0 ? g.moveTo(x, q) : g.lineTo(x, q);
        }
        g.stroke();
      };
      wob(332, 600 + n.i * 40, y + 14, a);
      if (n.i < 3) wob(332, 700 - n.i * 50, y + 84, b);
      g.font = '700 52px "Caveat", "Long Cang", cursive';
      let tip = null;
      NOTES[n.i][n.v].forEach((line, j) => {
        const k = clamp(n.k * 1.5 - 0.6 - j * 0.7),
          w = Math.min(256, g.measureText(line).width);
        if (!k) return;
        g.save();
        g.translate(40, y - 4 + j * 50);
        g.rotate(-0.05);
        g.beginPath();
        g.rect(-6, -60, (w + 12) * k, 90);
        g.clip();
        g.fillStyle = ink;
        g.fillText(line, 0, 0, 256);
        g.restore();
        if (k < 1) tip = [40 + w * k, y - 4 + j * 50 - w * k * 0.05];
      });
      if (tip) {
        g.save();
        g.translate(...tip);
        g.rotate(-0.75);
        g.fillStyle = YEL;
        g.fillRect(14, -9, 96, 18);
        g.fillStyle = RED;
        g.fillRect(110, -9, 18, 18);
        g.fillStyle = INK;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(16, -9);
        g.lineTo(16, 9);
        g.fill();
        g.restore();
      }
    }
    g.textBaseline = 'middle';
    g.fillStyle = '#4A4433';
    g.font = mono(19);
    g.textAlign = 'right';
    g.fillText(t('DON QUIXOTE, TR. ORMSBY, 1885'), 846, 1012);
    this.foot(
      '#1F3FA8',
      '#fff',
      this.notes.length === 1 && lang === 'en' ? '1 NOTE IN THIS COPY' : t('{n} NOTES IN THIS COPY', { n: this.notes.length }),
      t(this.playing ? 'YOUR PEN' : 'TAP A LINE'),
    );
  }
}
