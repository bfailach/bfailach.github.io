// A magazine made of bending sheets. Each sheet is integrated segment by segment along its width,
// so the paper curves without stretching.
import * as THREE from './vendor/three.module.min.js';
import { t } from './i18n.js';

const SEG = 36,
  ROW = 10,
  PW = 1200,
  PH = 1600;
export const ASPECT = 4 / 3;

/* ---------- printed pages ---------- */
// Chinese breaks between characters and keeps closing punctuation on the line; other text breaks at spaces.
const pieces = (text) => text.match(/[\u3000-\u9fff\uff00-\uffef][，。、；：！？）》”’]*\s*|[^\s\u3000-\u9fff\uff00-\uffef]+\s*/g) || [];
function lines(g, text, w) {
  const out = [];
  let line = '';
  for (const p of pieces(text)) {
    if (line && g.measureText((line + p).trimEnd()).width > w) {
      out.push(line.trimEnd());
      line = p;
    } else line += p;
  }
  return [...out, line.trimEnd()];
}

function printer(bg) {
  const c = document.createElement('canvas');
  c.width = PW;
  c.height = PH;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, PW, PH);
  g.textBaseline = 'alphabetic';
  const wrap = (text, x, y, w, lh) => {
    for (const line of lines(g, text, w)) {
      g.fillText(line, x, y);
      y += lh;
    }
    return y;
  };
  const fit = (text, x, y, w, end, s) => {
    // largest size that ends above the folio
    for (; s > 24; s--) {
      g.font = SANS(s);
      if (y + lines(g, text, w).length * s * 1.42 < end) break;
    }
    return wrap(text, x, y, w, s * 1.42);
  };
  return { c, g, wrap, fit };
}
const load = (src) =>
  new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = new URL('../' + src, import.meta.url);
  });
const ABRIL = (s) => `${s}px "Abril Fatface", "Noto Serif SC", serif`,
  MONO = (s, w = 400) => `${w} ${s}px "DM Mono", "Noto Sans SC", monospace`,
  SANS = (s, w = 400) => `${w} ${s}px "Archivo", "Noto Sans SC", sans-serif`,
  COND = (s) => `condensed 900 ${s}px "Archivo", "Noto Sans SC", sans-serif`;
const PAPER = '#FBF8F1',
  INK = '#161616',
  M = 96;

export async function printPages(d, look, art) {
  let [a, b] = await Promise.all([d.img && load(d.img), d.img2 && load(d.img2)]);
  if (!a) {
    a = document.createElement('canvas');
    a.width = 1000;
    a.height = 740;
    const k = art.canvas.width / 900,
      undo = art.pose?.();
    a.getContext('2d').drawImage(art.canvas, 0, 340 * k, 900 * k, 666 * k, 0, 0, 1000, 740);
    undo?.();
  }
  if (!b && art.figure) {
    b = document.createElement('canvas');
    b.width = PW;
    b.height = 760;
    art.figure(b.getContext('2d'), PW, 760);
  }
  const folio = (p, n, col = INK) => {
    p.g.fillStyle = col;
    p.g.font = MONO(24, 500);
    p.g.textAlign = n % 2 ? 'right' : 'left';
    p.g.fillText(n % 2 ? `${d.name.toUpperCase()}   ${n}` : `${n}   BRYAN ${t('NO. {n}', { n: d.no })}`, n % 2 ? PW - M : M, PH - 60);
    p.g.textAlign = 'left';
  };

  // 2: opening picture
  const p2 = printer(look.bg);
  {
    const { g, wrap } = p2;
    g.fillStyle = look.big;
    g.font = ABRIL(760);
    g.textAlign = 'center';
    g.fillText(d.no.slice(1), PW / 2, 700);
    g.textAlign = 'left';
    if (a) {
      const w = PW - 150,
        h = (w * a.height) / a.width;
      g.save();
      g.translate(PW / 2, 930);
      g.rotate(-0.045);
      g.shadowColor = 'rgba(0,0,0,.45)';
      g.shadowBlur = 50;
      g.shadowOffsetY = 26;
      g.fillStyle = '#fff';
      g.fillRect(-w / 2 - 20, -h / 2 - 20, w + 40, h + 40);
      g.shadowColor = 'transparent';
      g.drawImage(a, -w / 2, -h / 2, w, h);
      g.restore();
    }
    g.fillStyle = look.text;
    g.font = SANS(34, 500);
    wrap(d.cap1, M, 1440, PW - 2 * M, 44);
    folio(p2, 2, look.text);
  }

  // 3: headline
  const p3 = printer(PAPER);
  {
    const { g, wrap, fit } = p3;
    g.fillStyle = '#C42617';
    g.font = MONO(28, 500);
    g.fillText(`${t('FEATURE')}   ${d.meta[0].split(' · ')[0].toUpperCase()}   ${d.meta[1].toUpperCase()}`, M, 130);
    g.fillStyle = INK;
    let s = 260;
    g.font = ABRIL(s);
    while (g.measureText(d.name).width > PW - 2 * M) g.font = ABRIL((s -= 4));
    g.fillText(d.name, M - 6, 350);
    g.fillRect(M, 410, PW - 2 * M, 8);
    g.font = SANS(43, 600);
    let y = wrap(d.standfirst, M, 492, PW - 2 * M, 57);
    y += 44;
    g.font = COND(64);
    y = wrap(d.steps[0][0].toUpperCase(), M, y + 26, PW - 2 * M, 66);
    fit(d.steps[0][1], M, y + 6, PW - 2 * M, 1500, 43);
    folio(p3, 3);
  }

  // 4: how it works
  const p4 = printer(PAPER);
  {
    const { g, wrap, fit } = p4;
    const h = b ? (PW * b.height) / b.width : 0;
    if (b) g.drawImage(b, 0, 0, PW, h);
    g.fillStyle = '#5a564c';
    g.font = MONO(25);
    let y = wrap(d.cap2, M, h + 50, PW - 2 * M, 34);
    g.fillStyle = INK;
    g.font = COND(64);
    y = wrap(d.steps[1][0].toUpperCase(), M, y + 56, PW - 2 * M, 66);
    fit(d.steps[1][1], M, y, PW - 2 * M, 1510, 38);
    folio(p4, 4);
  }

  // 5: results
  const p5 = printer(PAPER);
  {
    const { g, wrap, fit } = p5;
    g.fillStyle = look.bg;
    g.fillRect(0, 0, PW, 520);
    g.fillStyle = look.text;
    g.font = ABRIL(d.quote[0].length > 62 ? 68 : 84);
    wrap(`“${d.quote[0]}”`, M, 170, PW - 2 * M, d.quote[0].length > 62 ? 78 : 96);
    g.font = MONO(25);
    wrap(d.quote[1], M, lines(g, d.quote[1], PW - 2 * M).length > 1 ? 440 : 466, PW - 2 * M, 34);
    d.stats.forEach(([n, l], i) => {
      const x = M + i * 345;
      g.fillStyle = '#C42617';
      g.font = ABRIL(100);
      g.fillText(n, x, 650, 320);
      g.fillStyle = INK;
      g.font = SANS(27, 600);
      wrap(l, x, 696, 300, 34);
    });
    g.font = COND(60);
    let y = wrap(d.steps[2][0].toUpperCase(), M, 850, PW - 2 * M, 62);
    y = fit(d.steps[2][1], M, y, PW - 2 * M, 1262, 34);
    y = Math.max(y + 6, 1240);
    g.fillRect(M, y - 8, PW - 2 * M, 4);
    for (const [k, v] of d.specs.slice(0, 5)) {
      if (y > 1470) break;
      y += 42;
      g.font = MONO(23, 500);
      g.fillText(k.toUpperCase(), M, y, 236);
      g.font = SANS(29, 600);
      g.fillText(v, M + 250, y, PW - 2 * M - 250);
    }
    folio(p5, 5);
  }

  // back cover
  const p6 = printer(look.bg);
  {
    const { g, wrap } = p6;
    g.fillStyle = look.big;
    g.font = ABRIL(300);
    g.fillText('Bryan', M - 6, 360);
    g.fillStyle = look.text;
    g.font = SANS(48, 600);
    wrap(d.line, M, 500, PW - 2 * M, 62);
    g.font = MONO(28, 500);
    g.fillText(d.built.toUpperCase(), M, 1480);
  }
  return [p2, p3, p4, p5, p6].map((p) => p.c);
}

/* ---------- a sheet ---------- */
class Sheet {
  constructor(front, back, gloss = '#050505') {
    const geo = (this.geo = new THREE.PlaneGeometry(1, ASPECT, SEG, ROW));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
    const paper = (map, side) => new THREE.MeshPhongMaterial({ map, side, specular: gloss, shininess: 45 });
    this.front = new THREE.Mesh(geo, paper(front, THREE.FrontSide));
    this.back = new THREE.Mesh(geo, paper(back, THREE.BackSide));
    this.front.material.shadowSide = THREE.DoubleSide;
    this.front.castShadow = true;
    this.front.receiveShadow = this.back.receiveShadow = true;
    this.group = new THREE.Group();
    this.group.add(this.front, this.back);
    this.t = 0;
    this.v = 0;
    this.goal = 0;
    this.key = '';
  }
  shape(open, z) {
    const key = this.t.toFixed(4) + open.toFixed(3) + z.toFixed(4);
    if (key === this.key) return;
    this.key = key;
    const p = this.geo.attributes.position,
      ds = 1 / SEG,
      flex = Math.sin(Math.PI * THREE.MathUtils.clamp(this.t, 0, 1));
    for (let j = 0; j <= ROW; j++) {
      const v = 0.5 - j / ROW,
        t = THREE.MathUtils.clamp(this.t - 0.09 * flex * v, 0, 1),
        a = Math.PI * t,
        c = Math.cos(a);
      let x = 0,
        h = z;
      for (let i = 0; i <= SEG; i++) {
        p.setXYZ(j * (SEG + 1) + i, x, v * ASPECT, h);
        const s = (i + 0.5) / SEG,
          ang = a + flex * (0.55 - 1.5 * s) + open * c * (0.62 * Math.exp(-7 * s) - 0.075);
        x += Math.cos(ang) * ds;
        h += Math.sin(ang) * ds;
      }
    }
    p.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

export class Magazine {
  constructor(id, coverTex, edge) {
    this.id = id;
    this.step = 0;
    this.open = 0;
    this.sheets = [new Sheet(coverTex, null, '#0c0c0c'), new Sheet(null, null), new Sheet(null, null)];
    this.pages = null;
    this.root = new THREE.Group();
    this.tilt = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.tilt);
    this.tilt.add(this.body);
    this.sheets.forEach((s) => this.body.add(s.group));
    // the block of remaining pages, with paper-coloured edges and a printed back cover
    const T = (this.T = 0.022),
      side = new THREE.MeshLambertMaterial({ color: '#e9e3d5' });
    this.block = new THREE.Mesh(new THREE.BoxGeometry(1, ASPECT, T), [
      side,
      new THREE.MeshLambertMaterial({ color: edge }),
      side,
      side,
      side,
      new THREE.MeshLambertMaterial({ color: edge }),
    ]);
    this.block.position.set(0.5, 0, T / 2);
    this.block.castShadow = this.block.receiveShadow = true;
    this.body.add(this.block);
    this.body.position.x = -0.5;
    this.drag = null;
    this.shape();
  }
  setPages(canvases, edge) {
    // printed when picked up, thrown away later: eight full issues would not fit in a phone's graphics memory
    this.pages?.forEach((t) => t.dispose());
    this.pages =
      canvases &&
      canvases.map((c, i) => {
        const p = new THREE.CanvasTexture(c);
        p.colorSpace = THREE.SRGBColorSpace;
        p.anisotropy = 8;
        if (i === 0 || i === 2) {
          p.wrapS = THREE.RepeatWrapping;
          p.repeat.x = -1;
          p.offset.x = 1;
        }
        return p;
      });
    const [p2, p3, p4, p5, back] = this.pages || [],
      [a, b, c] = this.sheets,
      put = (m, t, bare = '#fff') => {
        m.map = t || null;
        m.color.set(t ? '#fff' : bare);
        m.needsUpdate = true;
      };
    put(a.back.material, p2);
    put(b.front.material, p3);
    put(b.back.material, p4);
    put(c.front.material, p5);
    put(this.block.material[5], back, edge);
  }
  get cover() {
    return this.sheets[0].front;
  }
  go(leaves) {
    this.sheets[0].goal = leaves > 0 ? 1 : 0;
    this.sheets[1].goal = leaves > 1 ? 1 : 0;
  }
  shape() {
    const n = this.sheets.length,
      e = 0.0035;
    this.open = THREE.MathUtils.smoothstep(this.sheets[0].t, 0, 1);
    this.sheets.forEach((s, i) =>
      s.shape(this.open, this.T + 0.001 + THREE.MathUtils.lerp((n - i) * e, (i + 1) * e, THREE.MathUtils.clamp(s.t, 0, 1))),
    );
  }
  update(dt, instant) {
    const inner = this.sheets[0].t > 0.001;
    this.sheets[1].group.visible = this.sheets[2].group.visible = inner;
    let busy = false;
    for (const s of this.sheets) {
      if (this.drag === s) {
        busy = true;
        continue;
      }
      if (instant) {
        s.t = s.goal;
        s.v = 0;
        continue;
      }
      const f = (s.goal - s.t) * 34 - s.v * 9.5;
      s.v += f * dt;
      s.t += s.v * dt;
      if (Math.abs(s.goal - s.t) < 0.0004 && Math.abs(s.v) < 0.002) {
        s.t = s.goal;
        s.v = 0;
      } else busy = true;
      if (s.t < 0) {
        s.t = 0;
        s.v *= -0.2;
      }
      if (s.t > 1) {
        s.t = 1;
        s.v *= -0.2;
      }
    }
    this.shape();
    return busy;
  }
}
