// 001 Battiolab: a sale fills itself in
import { lang, t } from '../i18n.js?v=b0b7113f';
import { Cover, INK, mono, cond, sans } from './cover.js?v=b0b7113f';

const GOODS = [
  ['Batería 72 V', 2450000, 'BATTERY'],
  ['Cargador rápido', 380000, 'CHARGER'],
  ['Controlador', 690000, 'CONTROLLER'],
  ['Llanta 10"', 145000, 'TIRE'],
];
const U = [
  '',
  'UN',
  'DOS',
  'TRES',
  'CUATRO',
  'CINCO',
  'SEIS',
  'SIETE',
  'OCHO',
  'NUEVE',
  'DIEZ',
  'ONCE',
  'DOCE',
  'TRECE',
  'CATORCE',
  'QUINCE',
  'DIECISÉIS',
  'DIECISIETE',
  'DIECIOCHO',
  'DIECINUEVE',
  'VEINTE',
  'VEINTIÚN',
  'VEINTIDÓS',
  'VEINTITRÉS',
  'VEINTICUATRO',
  'VEINTICINCO',
  'VEINTISÉIS',
  'VEINTISIETE',
  'VEINTIOCHO',
  'VEINTINUEVE',
];
const TENS = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'],
  HUN = [
    '',
    'CIENTO',
    'DOSCIENTOS',
    'TRESCIENTOS',
    'CUATROCIENTOS',
    'QUINIENTOS',
    'SEISCIENTOS',
    'SETECIENTOS',
    'OCHOCIENTOS',
    'NOVECIENTOS',
  ];
const under1000 = (n) => {
  if (n === 100) return 'CIEN';
  const r = n % 100;
  return [HUN[Math.floor(n / 100)], r < 30 ? U[r] : TENS[Math.floor(r / 10)] + (r % 10 ? ' Y ' + U[r % 10] : '')].filter(Boolean).join(' ');
};
export const inWords = (n) => {
  if (!n) return 'CERO PESOS';
  const m = Math.floor(n / 1e6),
    k = Math.floor((n % 1e6) / 1000),
    r = n % 1000;
  return (
    [m && (m === 1 ? 'UN MILLÓN' : under1000(m) + ' MILLONES'), k && (k === 1 ? 'MIL' : under1000(k) + ' MIL'), r && under1000(r)]
      .filter(Boolean)
      .join(' ') + (m && !k && !r ? ' DE PESOS' : ' PESOS')
  );
};
const cop = (n) => '$ ' + Math.round(n).toLocaleString('es-CO');
export class BattiolabCover extends Cover {
  constructor() {
    super({ no: '001', month: 'AUG 2025', name: 'Battiolab', kind: 'STORE ERP', bg: '#DCE6EE', mast: '#2E5BBA', meta: '#3C4A57' });
    this.doc = 1023;
    this.begin();
  }
  hint = t('Tap a product to add it to the sale. VAT and the total in words follow. Sample data.');
  begin() {
    this.rows = [];
    this.shown = 0;
    this.wait = 0.5;
    this.doc++;
  }
  spots() {
    return GOODS.map((p, i) => ({
      x: 54 + i * 200,
      y: 940,
      w: 190,
      h: 84,
      label: t('Add {item}, {price}', { item: t(p[2]).toLowerCase(), price: cop(p[1]) }),
    }));
  }
  get total() {
    return Math.round(this.rows.reduce((s, r) => s + r.p, 0) * 1.19);
  }
  add(i) {
    if (this.rows.length > 3) this.begin();
    const [n, p] = GOODS[i];
    this.rows.push({ n, p, k: 0 });
  }
  act(i) {
    this.add(i);
    return t('{item} added. Total {price}.', { item: lang === 'zh' ? t(GOODS[i][2]) : GOODS[i][0], price: cop(this.total) });
  }
  tick(dt) {
    for (const r of this.rows) r.k = Math.min(1, r.k + dt * 1.8);
    this.shown += (this.total - this.shown) * Math.min(1, dt * 7);
    if (Math.abs(this.total - this.shown) < 1) this.shown = this.total;
    if (!this.playing && (this.wait -= dt) < 0) {
      this.wait = this.rows.length > 2 ? 3.6 : 1.3;
      this.rows.length > 3 ? this.begin() : this.add([0, 3, 1, 2][this.rows.length]);
    }
  }
  paint(g) {
    this.head();
    g.fillStyle = 'rgba(60,74,87,.25)';
    g.fillRect(66, 362, 792, 562);
    g.fillStyle = '#fff';
    g.fillRect(54, 350, 792, 562);
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.font = cond(46);
    g.fillText('DOCUMENTO DE VENTA', 84, 392);
    g.textAlign = 'right';
    g.font = mono(27);
    g.fillText('No. ' + this.doc, 816, 392);
    g.fillStyle = '#C42617';
    g.font = mono(20);
    g.textAlign = 'left';
    g.fillText('MUESTRA, NO ES FACTURA ELECTRÓNICA', 84, 430);
    g.fillStyle = INK;
    g.fillRect(84, 452, 732, 4);
    this.rows.forEach((r, i) => {
      const y = 488 + i * 50;
      g.fillStyle = INK;
      g.font = sans(30);
      g.textAlign = 'left';
      g.fillText(r.n.slice(0, Math.ceil(r.n.length * r.k)), 84, y);
      g.textAlign = 'right';
      g.font = mono(29, 400);
      if (r.k > 0.6) g.fillText(cop(r.p), 816, y);
      g.fillStyle = '#c9d3dc';
      g.fillRect(84, y + 25, 732, 2);
    });
    const net = this.shown / 1.19;
    g.fillStyle = '#3C4A57';
    g.font = mono(26, 400);
    g.textAlign = 'left';
    g.fillText('Subtotal', 84, 712);
    g.fillText('IVA 19 %', 84, 748);
    g.textAlign = 'right';
    g.fillText(cop(net), 816, 712);
    g.fillText(cop(this.shown - net), 816, 748);
    g.fillStyle = '#2E5BBA';
    g.fillRect(54, 774, 792, 72);
    g.fillStyle = '#fff';
    g.font = cond(48);
    g.textAlign = 'left';
    g.fillText('TOTAL', 84, 813);
    g.textAlign = 'right';
    g.fillText(cop(this.shown), 816, 813);
    g.fillStyle = INK;
    g.font = mono(20);
    g.textAlign = 'left';
    const words = inWords(this.total);
    g.fillText('SON: ' + words, 84, 880, 732);
    this.spots().forEach((s, i) => {
      const h = this.hot === i;
      g.fillStyle = h ? '#2E5BBA' : '#fff';
      g.fillRect(s.x, s.y, s.w, s.h);
      g.strokeStyle = '#2E5BBA';
      g.lineWidth = 5;
      g.strokeRect(s.x, s.y, s.w, s.h);
      g.fillStyle = h ? '#fff' : '#2E5BBA';
      g.textAlign = 'center';
      g.font = cond(34);
      g.fillText('+ ' + t(GOODS[i][2]), s.x + s.w / 2, s.y + 45, 176);
    });
    this.foot('#2E5BBA', '#fff', t('SAMPLE DATA'), t(this.playing ? 'YOUR SALE' : 'TAP A PRODUCT'));
  }
}
