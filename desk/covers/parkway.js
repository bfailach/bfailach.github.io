// The Parkway cover: a small 3D parking lot rendered into a texture.
// Click a bay: a parked car leaves, or a new one arrives and parks.
import * as THREE from '../vendor/three.module.min.js';
import { t } from '../i18n.js';

const W = 900,
  H = 1200,
  ROWS = 5,
  PITCH = 3.1,
  BAYX = 6.1,
  KEEP = 3.3;
const ORANGE = '#E86A2A',
  INK = '#161616';
const PAINT = ['#ffffff', '#F2C230', '#2E5BBA', '#D42A1A', '#26262a', '#1F6E45', '#dce6ee'];
const smooth = (x) => x * x * (3 - 2 * x);

function sheet(draw) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false })));
  const redraw = (...a) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, W, H);
    draw(g, ...a);
    map.needsUpdate = true;
  };
  return { scene, redraw };
}

function box(w, h, d, r = 0.18) {
  // box with bevelled vertical edges
  const s = new THREE.Shape(),
    x = w / 2,
    z = d / 2;
  s.moveTo(-x + r, -z);
  s.lineTo(x - r, -z);
  s.quadraticCurveTo(x, -z, x, -z + r);
  s.lineTo(x, z - r);
  s.quadraticCurveTo(x, z, x - r, z);
  s.lineTo(-x + r, z);
  s.quadraticCurveTo(-x, z, -x, z - r);
  s.lineTo(-x, -z + r);
  s.quadraticCurveTo(-x, -z, -x + r, -z);
  const b = Math.min(0.1, h / 4);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: h - 2 * b,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  return g;
}

const GEO = {
  body: box(1.9, 0.75, 4.2, 0.35),
  cab: box(1.6, 0.62, 2.1, 0.3),
  roof: box(1.45, 0.08, 1.6, 0.25),
  wheel: new THREE.CylinderGeometry(0.36, 0.36, 0.24, 18).rotateZ(Math.PI / 2),
  lamp: new THREE.BoxGeometry(0.42, 0.18, 0.08),
};
const glass = new THREE.MeshStandardMaterial({ color: '#1b2229', roughness: 0.25 });
const rubber = new THREE.MeshStandardMaterial({ color: '#0f0f10', roughness: 0.9 });

export class ParkwayCover {
  constructor(renderer) {
    this.r = renderer;
    this.target = new THREE.WebGLRenderTarget(W, H, {
      samples: 4,
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.texture = this.target.texture;
    this.texture.anisotropy = 8;
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    this.playing = false;
    this.night = false;
    this.queue = [];
    this.moving = null;
    this.wait = 1;
    this.sel = -1;
    this.hover = -1;
    this.t = 0;
    this.back = sheet((g) => {
      g.fillStyle = ORANGE;
      g.fillRect(0, 0, W, H);
      g.fillStyle = INK;
      g.textBaseline = 'middle';
      g.font = '500 25px "DM Mono", "Noto Sans SC", monospace';
      g.fillText(t('NO. {n}', { n: '003' }), 54, 52);
      g.textAlign = 'right';
      g.fillText(t('SEP 2026'), W - 54, 52);
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.font = '330px "Abril Fatface", serif';
      g.font = `${Math.floor((330 * 806) / g.measureText('Bryan').width)}px "Abril Fatface", serif`;
      g.fillText('Bryan', 44, 296);
    });
    this.front = sheet((g, free, playing) => {
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.fillStyle = INK;
      g.fillRect(54, 1050, 398, 100);
      g.fillStyle = '#fff';
      g.font = 'condensed 900 88px "Archivo", "Noto Sans SC", sans-serif';
      g.fillText('PARKWAY', 76, 1105, 354);
      g.fillStyle = '#fff';
      g.fillRect(606, 880, 240, 270);
      g.strokeStyle = INK;
      g.lineWidth = 8;
      g.strokeRect(618, 892, 216, 246);
      g.textAlign = 'center';
      g.fillStyle = INK;
      g.font = 'condensed 900 150px "Archivo", "Noto Sans SC", sans-serif';
      g.fillText(free, 726, 980);
      g.font = '500 25px "DM Mono", "Noto Sans SC", monospace';
      g.fillText(t(free === 1 ? 'SPACE FREE' : 'SPACES FREE'), 726, 1072);
      g.fillText(t(playing ? 'YOUR LOT' : 'TAP A SPACE'), 726, 1106);
    });
    this.build();
    this.back.redraw();
    this.count();
  }

  build() {
    const s = (this.scene = new THREE.Scene());
    this.cam = new THREE.OrthographicCamera(-12.6, 12.6, 16.8, -16.8, 0.1, 120);
    this.cam.position.set(-7.5, 34, 27);
    this.cam.lookAt(0.6, 0, -0.6);
    this.amb = new THREE.HemisphereLight('#ffffff', '#ffd9c2', 1.7);
    s.add(this.amb);
    const sun = (this.sun = new THREE.DirectionalLight('#fff3e0', 2.5));
    sun.position.set(-16, 26, -6);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.04;
    s.add(sun);
    const add = (geo, color, x, y, z, o = {}) => {
      const m = new THREE.Mesh(geo, color.isMaterial ? color : new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }));
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      s.add(m);
      return m;
    };
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ color: '#5a1c00', opacity: 0.32 }),
    );
    sh.position.y = -0.5;
    sh.receiveShadow = true;
    s.add(sh);
    const L = ROWS * PITCH;
    add(box(17.6, 0.5, L + 2.2, 0.9), '#3a3a40', 0, -0.5, 0);
    add(new THREE.BoxGeometry(6.4, 0.1, 36), '#2e2e33', 0, -0.52, 7);
    const white = new THREE.MeshBasicMaterial({ color: '#f4efe4' });
    const flat = (w, d, x, z, m = white) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
      p.position.set(x, 0.02, z);
      s.add(p);
      return p;
    };
    for (const side of [-1, 1]) {
      for (let i = 0; i <= ROWS; i++) flat(4.9, 0.12, side * BAYX, (i - ROWS / 2) * PITCH);
      flat(0.12, L + 0.12, side * 8.55, 0);
    }
    for (let z = -L / 2 + 1; z < L / 2 + 4; z += 3) flat(0.14, 1.4, 0, z);
    this.bays = [];
    for (let i = 0; i < ROWS; i++)
      for (const side of [-1, 1]) {
        const z = (i - (ROWS - 1) / 2) * PITCH,
          mat = new THREE.MeshBasicMaterial({ color: '#43d17a', transparent: true, opacity: 0.5 });
        const pad = flat(4.7, PITCH - 0.3, side * BAYX, z, mat);
        this.bays.push({ side, z, pad, car: null, busy: false });
      }
    // booth, barrier, lamps, planters
    add(box(1.7, 2.3, 1.9), '#f4efe4', -4.6, 0, L / 2 + 3);
    add(box(2.1, 0.22, 2.3), INK, -4.6, 2.3, L / 2 + 3);
    add(new THREE.BoxGeometry(1.75, 0.8, 1.3), glass, -4.6, 1.5, L / 2 + 3);
    add(box(0.5, 1.2, 0.5, 0.1), INK, -3.1, 0, L / 2 + 1.7);
    this.arm = new THREE.Group();
    this.arm.position.set(-3.1, 1.05, L / 2 + 1.7);
    s.add(this.arm);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.16, 0.12),
        new THREE.MeshStandardMaterial({ color: i % 2 ? '#D42A1A' : '#ffffff' }),
      );
      m.position.x = 0.5 + i;
      m.castShadow = true;
      this.arm.add(m);
    }
    this.bulbs = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffdf8a', emissiveIntensity: 0 });
    this.lampLights = [];
    for (const [x, z] of [
      [-8.3, -L / 2 - 0.5],
      [8.3, L / 2 + 0.5],
    ]) {
      add(new THREE.CylinderGeometry(0.09, 0.13, 6, 10), INK, x, 3, z);
      add(box(1.9, 0.18, 0.6), INK, x - Math.sign(x) * 0.7, 6, z);
      add(new THREE.BoxGeometry(1.5, 0.06, 0.45), this.bulbs, x - Math.sign(x) * 0.7, 5.95, z);
      const l = new THREE.PointLight('#ffd98a', 0, 26, 1.4);
      l.position.set(x - Math.sign(x) * 1.5, 5.4, z - Math.sign(z) * 2);
      s.add(l);
      this.lampLights.push(l);
    }
    const leaf = new THREE.MeshStandardMaterial({ color: '#1F6E45', roughness: 0.9, flatShading: true });
    for (const [x, z, k] of [
      [10.3, -5, 1.2],
      [10.6, -1.5, 0.9],
      [-10.4, 5.4, 1.1],
      [-10.2, 1.7, 0.8],
    ]) {
      add(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 8), '#6b3a1c', x, 0.2, z);
      add(new THREE.IcosahedronGeometry(k, 1), leaf, x, 1.3 + k * 0.7, z);
    }
    [0, 1, 3, 4, 6, 7, 8].forEach((i) => {
      this.bays[i].car = this.makeCar();
      this.place(this.bays[i].car, this.path(this.bays[i], 'in'), 1, 1);
    });
  }

  makeCar() {
    const g = new THREE.Group(),
      color = PAINT[(this.n = (this.n || 0) + 1) % PAINT.length];
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.05 });
    const head = new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff0b0', emissiveIntensity: 0 }),
      tail = new THREE.MeshStandardMaterial({ color: '#a3140a', emissive: '#ff2a12', emissiveIntensity: 0 });
    const m = (geo, mat, x, y, z) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    };
    m(GEO.body, paint, 0, 0.3, 0);
    m(GEO.cab, glass, 0, 1.03, -0.25);
    m(GEO.roof, paint, 0, 1.63, -0.25);
    for (const x of [-0.86, 0.86]) {
      for (const z of [-1.3, 1.3]) m(GEO.wheel, rubber, x, 0.36, z);
      m(GEO.lamp, head, x * 0.72, 0.78, 2.09);
      m(GEO.lamp, tail, x * 0.72, 0.78, -2.09);
    }
    g.userData = { head, tail };
    this.scene.add(g);
    return g;
  }

  path(b, dir) {
    // straight, turn, straight
    const v = (x, z) => new THREE.Vector3(x, 0, z),
      c = new THREE.CurvePath(),
      end = v(b.side * BAYX, b.z),
      mid = v(b.side * KEEP, b.z),
      lane = v(0, b.z + KEEP);
    if (dir === 'in') {
      c.add(new THREE.LineCurve3(v(0, 21), lane));
      c.add(new THREE.QuadraticBezierCurve3(lane, v(0, b.z), mid));
      c.add(new THREE.LineCurve3(mid, end));
    } else if (dir === 'back') {
      c.add(new THREE.LineCurve3(end, mid));
      c.add(new THREE.QuadraticBezierCurve3(mid, v(0, b.z), lane));
    } else c.add(new THREE.LineCurve3(lane, v(0, -10.6)));
    return c;
  }
  place(car, curve, k, sign) {
    const p = curve.getPointAt(k),
      d = curve.getTangentAt(Math.min(k, 0.999)).multiplyScalar(sign);
    car.position.copy(p);
    car.rotation.y = Math.atan2(d.x, d.z);
  }
  count() {
    this.free = this.bays.filter((b) => !b.car && !b.busy).length;
    this.front.redraw(this.free, this.playing);
  }

  toggle(i) {
    const b = this.bays[i];
    if (b.busy || this.queue.length > 3) return t('That space is busy.');
    b.busy = true;
    const out = !!b.car;
    this.queue.push(i);
    this.count();
    return t(out ? 'Space {i}: the car is leaving. {n} free.' : 'Space {i}: a car is on its way. {n} free.', { i: i + 1, n: this.free });
  }
  step(dt) {
    const m = this.moving;
    if (!m) {
      if (this.queue.length) {
        const b = this.bays[this.queue.shift()];
        this.moving = b.car ? { b, legs: ['back', 'out'], k: 0 } : { b, legs: ['in'], k: 0, car: this.makeCar() };
        this.moving.car ||= b.car;
        this.moving.curve = this.path(b, this.moving.legs[0]);
      } else if (!this.playing && (this.wait -= dt) < 0) {
        this.wait = 0.7;
        const full = this.bays.filter((b) => b.car).length;
        const pool = this.bays.map((b, i) => i).filter((i) => !!this.bays[i].car === (full > 7 || (full > 4 && Math.random() < 0.5)));
        if (pool.length) this.toggle(pool[Math.floor(Math.random() * pool.length)]);
      }
      return;
    }
    const leg = m.legs[0],
      len = m.curve.getLength();
    m.k = Math.min(1, m.k + (dt * (leg === 'back' ? 6.5 : 13)) / len);
    const e = leg === 'back' ? smooth(m.k) : leg === 'in' ? 1 - (1 - m.k) ** 1.7 : m.k ** 1.5;
    this.place(m.car, m.curve, e, leg === 'back' ? -1 : 1);
    const edge = leg === 'in' ? e : leg === 'out' ? 1 - e : 1;
    m.car.scale.setScalar(Math.min(1, 0.001 + edge * 9));
    m.car.userData.tail.emissiveIntensity = leg === 'back' || (leg === 'in' && e > 0.8) ? 3 : 0;
    this.gate = leg === 'in' && Math.abs(m.car.position.z - ((ROWS * PITCH) / 2 + 2)) < 6;
    if (m.k >= 1) {
      m.legs.shift();
      if (m.legs.length) {
        m.k = 0;
        m.curve = this.path(m.b, m.legs[0]);
      } else {
        if (leg === 'out') {
          this.scene.remove(m.car);
          m.b.car = null;
        } else m.b.car = m.car;
        m.car.userData.tail.emissiveIntensity = 0;
        m.b.busy = false;
        this.gate = false;
        this.moving = null;
        this.count();
      }
    }
  }

  hint = t('Tap a green space to park a car, or a parked car to send it off.');
  release() {
    this.playing = false;
    this.hover = this.sel = -1;
    this.count();
  }
  leave() {
    this.hover = -1;
  }

  /* ---- input ---- */
  bayAt(u, v) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(u * 2 - 1, v * 2 - 1), this.cam);
    const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4), new THREE.Vector3());
    return p ? this.bays.findIndex((b) => Math.abs(p.x - b.side * BAYX) < 2.5 && Math.abs(p.z - b.z) < PITCH / 2) : -1;
  }
  take() {
    if (!this.playing) {
      this.playing = true;
      this.queue.length &&
        this.queue.splice(0).forEach((i) => {
          this.bays[i].busy = false;
        });
      this.count();
    }
  }
  move(u, v) {
    this.hover = this.bayAt(u, v);
    return this.hover >= 0;
  }
  click(u, v) {
    const i = this.bayAt(u, v);
    if (i < 0) return null;
    this.take();
    return this.toggle(i);
  }
  key(k) {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[k];
    if (d) {
      this.take();
      this.sel = this.hover = this.sel < 0 ? 0 : (this.sel + d + this.bays.length) % this.bays.length;
      const b = this.bays[this.sel];
      return t(`Space {i}, ${b.busy ? 'busy' : b.car ? 'taken' : 'free'}`, { i: this.sel + 1 });
    }
    if ((k === 'Enter' || k === ' ') && this.sel >= 0) return this.toggle(this.sel);
    return null;
  }

  update(dt) {
    this.t += dt;
    this.step(dt);
    this.arm.rotation.z += ((this.gate ? 1.25 : 0) - this.arm.rotation.z) * Math.min(1, dt * 7);
    this.bays.forEach((b, i) => {
      const on = i === this.hover;
      b.pad.material.color.set(on ? '#ffffff' : b.car || b.busy ? '#3a3a40' : '#43d17a');
      b.pad.material.opacity = on ? 0.75 : b.car || b.busy ? 0 : 0.42 + 0.12 * Math.sin(this.t * 3 + i);
    });
    const n = this.night;
    this.amb.intensity = n ? 0.55 : 1.7;
    this.sun.intensity = n ? 0.5 : 2.5;
    this.sun.color.set(n ? '#9db4ff' : '#fff3e0');
    this.bulbs.emissiveIntensity = n ? 2.5 : 0;
    this.lampLights.forEach((l) => {
      l.intensity = n ? 70 : 0;
    });
    for (const b of this.bays) if (b.car) b.car.userData.head.emissiveIntensity = 0;
    if (this.moving) this.moving.car.userData.head.emissiveIntensity = n ? 5 : 1;
    const r = this.r,
      prev = r.getRenderTarget(),
      ac = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(this.target);
    r.clear();
    r.render(this.back.scene, this.quadCam);
    r.clearDepth();
    r.render(this.scene, this.cam);
    r.clearDepth();
    r.render(this.front.scene, this.quadCam);
    r.setRenderTarget(prev);
    r.autoClear = ac;
  }
}
