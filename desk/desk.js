// Puts the 3D magazines on the page. One world unit is one CSS pixel on the page plane (z = 0),
// so each magazine can rest exactly on its place in the layout.
import * as THREE from './vendor/three.module.min.js';
import { lang, t } from './i18n.js';
import { Magazine, printPages, ASPECT } from './magazine.js';
import { CyberdeckCover } from './covers/cyberdeck.js';
import { ParkwayCover } from './covers/parkway.js';
import { AuditorCover } from './covers/auditor.js';
import { EntreLineasCover } from './covers/entrelineas.js';
import { TollgateCover } from './covers/tollgate.js';
import { ChimedesCover } from './covers/chimedes.js';
import { GuajiraguaCover } from './covers/guajiragua.js';
import { BattiolabCover } from './covers/battiolab.js';

const $ = (s) => document.querySelector(s),
  root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const LOOK = {
  auditor: { bg: '#4A2DC9', big: '#FFE14D', text: '#ffffff', edge: '#33208c' },
  entrelineas: { bg: '#1F3FA8', big: '#F4EEDD', text: '#ffffff', edge: '#cfc7b0' },
  tollgate: { bg: '#F2C230', big: '#D42A1A', text: '#161616', edge: '#b98f12' },
  cyberdeck: { bg: '#161616', big: '#F2C230', text: '#F4F1EA', edge: '#2a2a2a' },
  chimedes: { bg: '#2E5BBA', big: '#ffffff', text: '#ffffff', edge: '#1f4088' },
  parkway: { bg: '#E86A2A', big: '#161616', text: '#161616', edge: '#b84d18' },
  guajiragua: { bg: '#1F6E45', big: '#ffffff', text: '#ffffff', edge: '#144a2e' },
  battiolab: { bg: '#DCE6EE', big: '#2E5BBA', text: '#161616', edge: '#9fb0be' },
};
const REST = [-0.05, 0.035, -0.02, 0.06, 0.03, -0.045, 0.055, -0.03];

let covers = [],
  mags = [];
const still = () => calm.matches || root.classList.contains('still'); // the page's own pause button counts too

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), alpha: true, antialias: true, powerPreference: 'high-performance' });
  const ISSUES = await (await fetch(new URL(`./issues.${lang}.json`, import.meta.url))).json();
  const chinese =
    lang === 'zh' ? ['400 20px "Noto Sans SC"', '900 20px "Noto Sans SC"', '900 20px "Noto Serif SC"', '20px "Long Cang"'] : [];
  await Promise.all(
    [
      ...chinese,
      '316px "Abril Fatface"',
      '500 20px "DM Mono"',
      '20px "DM Mono"',
      'condensed 900 80px "Archivo"',
      '600 40px "Archivo"',
      '700 50px "Caveat"',
    ].map((f) => document.fonts.load(f)),
  );
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(28, 1, 10, 9000);
  scene.add(new THREE.AmbientLight('#fff', Math.PI * 0.44));
  const sun = new THREE.DirectionalLight('#fff', Math.PI * 0.56);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 820 ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.5;
  sun.shadow.blurSamples = 20;
  scene.add(sun, sun.target);
  const glare = new THREE.PointLight('#fff', 0.22, 0, 0);
  scene.add(glare);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.34 }));
  desk.receiveShadow = true;
  scene.add(desk);

  let w,
    h,
    d,
    dpr = Math.min(devicePixelRatio || 1, 2);
  function resize() {
    w = innerWidth;
    h = innerHeight;
    d = h / 2 / Math.tan(THREE.MathUtils.degToRad(14));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.position.z = d;
    cam.far = d * 2;
    cam.updateProjectionMatrix();
    desk.scale.set(w * 3, h * 3, 1);
    const m = Math.max(w, h);
    sun.position.set(-m * 0.42, m * 0.6, m * 1.9);
    Object.assign(sun.shadow.camera, { left: -m * 0.8, right: m * 0.8, top: m * 0.8, bottom: -m * 0.8, near: 10, far: m * 4 });
    sun.shadow.camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  /* ---------- the eight issues ---------- */
  covers = [
    new AuditorCover(),
    new EntreLineasCover(),
    new TollgateCover(),
    new CyberdeckCover(),
    new ChimedesCover(),
    new ParkwayCover(renderer),
    new GuajiraguaCover(),
    new BattiolabCover(),
  ];
  const night = () =>
    covers.forEach((c) => {
      c.night = root.classList.contains('night');
    });
  night();
  new MutationObserver(night).observe(root, { attributeFilter: ['class'] });
  for (const c of covers)
    if (c.canvas) {
      c.texture = new THREE.CanvasTexture(c.canvas);
      c.texture.colorSpace = THREE.SRGBColorSpace;
      c.texture.anisotropy = 8;
    }
  mags = Object.entries(ISSUES).map(([id, data], i) => {
    const m = new Magazine(id, covers[i].texture, LOOK[id].edge);
    Object.assign(m, {
      data,
      art: covers[i],
      slot: $(`.slot[data-id=${id}]`),
      restZ: REST[i],
      pos: null,
      rot: new THREE.Vector3(),
      lift: 0,
      clock: 0,
      spin: { x: 0, y: 0 },
    });
    // without 3D this is a link to the feature; from here on it is a button that picks the magazine up
    m.slot.setAttribute('role', 'button');
    m.slot.setAttribute('aria-label', t('Pick up issue {no}, {name}', data));
    m.slot.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      pickUp(m);
    };
    m.slot.onkeydown = (e) => {
      if (e.key === ' ') {
        e.preventDefault();
        pickUp(m);
      }
    };
    m.slot.onpointerenter = () => {
      m.over = true;
    };
    m.slot.onpointerleave = () => {
      m.over = false;
    };
    m.slot.onfocus = () => {
      m.over = m.slot.matches(':focus-visible');
    };
    m.slot.onblur = () => {
      m.over = false;
    };
    scene.add(m.root);
    return m;
  });

  /* ---------- holding one ---------- */
  let held = null,
    step = 0,
    down = null;
  const ptr = { x: 0, y: 0 },
    hold = $('#hold');
  const single = () => w / h < 1.05,
    steps = () => (single() ? 5 : 3),
    leaves = () => (single() ? [0, 1, 1, 2, 2][step] : step);
  const say = (t) => {
    if (t) $('#say').textContent = t;
  };
  const VERB = { Live: 'Open the app', Play: 'Play it', Download: 'Download', Site: 'Visit the site', Code: 'See the code' },
    printed = [];
  async function print(m) {
    // keep the last two issues printed
    const k = printed.indexOf(m);
    if (k >= 0) {
      printed.splice(k, 1);
      printed.push(m);
      return;
    }
    printed.push(m);
    while (printed.length > 2) printed.shift().setPages(null, LOOK[m.id].edge);
    const pages = await printPages(m.data, LOOK[m.id], m.art);
    if (printed.includes(m)) m.setPages(pages);
  }
  function pickUp(m) {
    held = m;
    step = 0;
    m.spin.x = m.spin.y = 0;
    root.classList.add('held');
    $('.site').inert = true;
    hold.setAttribute('aria-label', t('{name}, issue {no}', m.data));
    const [label, url] = m.data.links[0];
    $('#live').textContent = t(VERB[label]);
    $('#live').href = url;
    $('#read').href = m.slot.href;
    print(m);
    say(m.art.hint);
    turn(0);
    hold.focus({ preventScroll: true });
  }
  function putBack() {
    if (!held) return;
    const m = held;
    held = null;
    m.go(0);
    down = null;
    root.classList.remove('held');
    $('.site').inert = false;
    m.art.release();
    m.slot.focus({ preventScroll: true });
    m.over = false;
  }
  function turn(to) {
    step = THREE.MathUtils.clamp(to, 0, steps() - 1);
    held.go(leaves());
    $('.bar').classList.toggle('in', step > 0);
    $('.bar').classList.toggle('end', step === steps() - 1);
    $('#prev').disabled = step === 0;
    $('#next').disabled = step === steps() - 1;
    $('#next').textContent = t(step ? 'Next page' : 'Open the issue');
    if (step)
      (say(''),
        ($('#say').textContent = single()
          ? t('Page {n} of 5', { n: step + 1 })
          : t('Pages {a} and {b} of 5', { a: step * 2, b: step * 2 + 1 })));
    else say(held.art.hint);
  }
  $('#back').onclick = putBack;
  $('#next').onclick = () => turn(step + 1);
  $('#prev').onclick = () => turn(step - 1);

  const ray = new THREE.Raycaster();
  function hit(e, meshes) {
    ray.setFromCamera(new THREE.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2), cam);
    return ray.intersectObjects(meshes, false)[0];
  }
  const pageMeshes = () => held.sheets.flatMap((s) => [s.front, s.back]);
  addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / w) * 2 - 1;
    ptr.y = (e.clientY / h) * 2 - 1;
  });
  hold.addEventListener('pointerdown', (e) => {
    if (!held || e.target.closest('.bar')) return;
    const p = hit(e, pageMeshes());
    down = { x: e.clientX, y: e.clientY, last: e.clientX, v: 0, p, moved: false, sx: held.spin.x, sy: held.spin.y };
    if (p && !single()) {
      // take hold of a sheet by its outer part
      const i = held.sheets.findIndex((s) => s.front === p.object || s.back === p.object),
        isBack = p.object === held.sheets[i].back;
      if (isBack) down.sheet = held.sheets[i];
      else if (i < 2 && (step > 0 || p.uv.x > 0.94)) down.sheet = held.sheets[i];
      if (down.sheet) down.t0 = down.sheet.t;
    }
    if (p && step === 0 && !down.sheet && p.object === held.cover && held.art.rubs?.(p.uv.x, p.uv.y)) {
      down.rub = true;
      held.art.leave();
      held.art.move(p.uv.x, p.uv.y);
      if (held.art.said) say(held.art.said);
    }
    hold.setPointerCapture(e.pointerId);
  });
  hold.addEventListener('pointermove', (e) => {
    if (!held) return;
    if (!down) {
      const p = step === 0 && hit(e, [held.cover]);
      const on = p ? held.art.move(p.uv.x, p.uv.y) : (held.art.leave(), false);
      if (on && held.art.said) say(held.art.said);
      hold.classList.toggle('hit', !!on || step > 0);
      return;
    }
    if (down.rub) {
      // a drag that starts on the picture belongs to the picture, not to the magazine
      const p = hit(e, [held.cover]);
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) down.moved = true;
      if (p) {
        held.art.move(p.uv.x, p.uv.y);
        if (held.art.said) say(held.art.said);
      }
      return;
    }
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 7) down.moved = true;
    if (!down.moved) return;
    hold.classList.add('dragging');
    down.v = e.clientX - down.last;
    down.last = e.clientX;
    if (down.sheet) {
      held.drag = down.sheet;
      down.sheet.t = THREE.MathUtils.clamp(down.t0 - dx / (held.pagePx * 1.9), 0, 1);
    } else if (step === 0) {
      held.spin.y = down.sy + dx * 0.0085;
      held.spin.x = THREE.MathUtils.clamp(down.sx + dy * 0.005, -0.7, 0.7);
    }
  });
  const up = (e) => {
    if (!down || !held) {
      down = null;
      return;
    }
    const q = down;
    down = null;
    hold.classList.remove('dragging');
    if (q.rub && (q.moved || held.art.said)) {
      if (e.pointerType !== 'mouse') held.art.leave();
      return;
    }
    if (q.sheet && q.moved) {
      const s = q.sheet;
      held.drag = null;
      s.v = -q.v / 60;
      const over = q.v < -4 ? 1 : q.v > 4 ? 0 : s.t > 0.5 ? 1 : 0,
        i = held.sheets.indexOf(s);
      turn(over ? i + 1 : i);
      return;
    }
    if (q.moved) {
      if (single() && Math.abs(e.clientX - q.x) > 50 && step > 0) turn(step + (e.clientX < q.x ? 1 : -1));
      else ((held.spin.y = Math.round(held.spin.y / (Math.PI * 2)) * Math.PI * 2), (held.spin.x = 0));
      return;
    }
    if (!q.p) {
      if (e.type === 'pointerup') putBack();
      return;
    }
    if (step === 0) {
      if (q.p.object === held.cover) say(held.art.click(q.p.uv.x, q.p.uv.y));
    } else turn(step + (single() ? (e.clientX > w / 2 ? 1 : -1) : q.sheet && q.sheet.goal ? -1 : e.clientX > w / 2 ? 1 : -1));
  };
  hold.addEventListener('pointerup', up);
  hold.addEventListener('pointercancel', () => {
    if (held) held.drag = null;
    down = null;
  });
  addEventListener('keydown', (e) => {
    if (!held) return;
    if (e.key === 'Escape') return putBack();
    if (e.key === 'Tab') {
      const f = [...hold.querySelectorAll('.bar .btn:not([disabled])')].filter((b) => b.offsetParent),
        i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      return;
    }
    if (e.key === 'PageDown' || (step && e.key === 'ArrowRight')) {
      e.preventDefault();
      return turn(step + 1);
    }
    if (e.key === 'PageUp' || (step && e.key === 'ArrowLeft')) {
      e.preventDefault();
      return turn(step - 1);
    }
    if (step === 0 && !(document.activeElement.closest('.bar') && (e.key === 'Enter' || e.key === ' '))) {
      const m = held.art.key(e.key);
      if (m) {
        e.preventDefault();
        say(m);
      }
    }
  });

  /* ---------- the loop ---------- */
  const goal = new THREE.Vector3();
  function place(m, dt, t) {
    const r = m.slot.getBoundingClientRect(),
      s = r.width,
      mine = held === m,
      closing = !mine && m.sheets[0].t > 0.35;
    let panX = -0.5,
      tx,
      ty,
      tz,
      rx,
      ry,
      rz;
    if (mine || closing) {
      const one = single(),
        opened = mine ? step > 0 : true;
      const pw = !opened || one ? Math.min(w - 28, (h - 156) / ASPECT) : Math.min((w - 48) / 2, (h - 164) / ASPECT);
      m.pagePx = pw;
      tz = Math.max(60, d - (s * d) / pw);
      tx = 0;
      ty = (24 * (d - tz)) / d;
      if (opened) panX = one ? (step % 2 ? 0.5 : -0.5) : 0;
      const k = opened ? 0.16 : 1,
        bob = calm.matches ? 0 : 1;
      rx = ptr.y * 0.16 * k * bob + m.spin.x + Math.sin(t * 0.9) * 0.012 * bob;
      ry = ptr.x * 0.24 * k * bob + (opened ? 0 : m.spin.y);
      rz = Math.sin(t * 0.7) * 0.006 * bob;
    } else {
      const o = m.over && !calm.matches;
      tx = r.left + r.width / 2 - w / 2;
      ty = h / 2 - r.top - r.height / 2;
      tz = o ? s * 0.16 : 1;
      rz = m.restZ * (o ? 0.35 : 1);
      if (held) tx += (tx < 0 ? -1 : 1) * w; // clear the desk while another issue is held
      rx = o ? (((ptr.y * h) / 2 + ty) / r.height) * 0.3 : 0;
      ry = o ? (((ptr.x * w) / 2 - tx) / r.width) * 0.34 : 0;
    }
    m.root.scale.setScalar(s);
    goal.set(tx, ty, tz);
    if (!m.pos) m.pos = goal.clone();
    const resting = !mine && !closing && !held && m.pos.z < s * 0.2 && Math.abs(m.pos.x - tx) < 40,
      a = calm.matches ? 1 : 1 - Math.exp(-dt * (mine ? 6.5 : 8));
    m.pos.z += (goal.z - m.pos.z) * a;
    if (resting) {
      m.pos.x = tx;
      m.pos.y = ty;
    } else {
      m.pos.x += (tx - m.pos.x) * a;
      m.pos.y += (ty - m.pos.y) * a;
    }
    const b = calm.matches ? 1 : 1 - Math.exp(-dt * (down && down.moved ? 30 : 7));
    m.rot.x += (rx - m.rot.x) * b;
    m.rot.y += (ry - m.rot.y) * b;
    m.rot.z += (rz - m.rot.z) * b;
    m.root.position.copy(m.pos);
    m.tilt.rotation.set(m.rot.x, m.rot.y, m.rot.z);
    m.body.position.x += (panX - m.body.position.x) * a;
    m.root.visible = (r.bottom > -200 && r.top < h + 200) || mine || closing;
  }
  let prev = performance.now(),
    lift = 0,
    slow = 0,
    first = true;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - prev) / 1000,
      dt = Math.min(raw, 0.05);
    prev = now;
    if (document.hidden) return;
    renderer.info.reset();
    const wait = mags.filter((m) => m.root.visible && held !== m && !m.over),
      next = wait.length ? wait.reduce((a, b) => (b.clock > a.clock ? b : a)) : null;
    for (const m of mags) {
      m.update(dt, calm.matches);
      place(m, dt, now / 1000);
      m.clock += dt;
      const live = held === m || m.over;
      // the issue in hand runs at full speed; the others take turns, one per frame
      if (
        first ||
        (m.root.visible &&
          (live ? m.clock >= 1 / 45 : !held && m === next && m.clock >= 1 / 15) &&
          !(still() && !m.art.playing && held !== m))
      ) {
        m.art.update(first ? 0 : still() && !m.art.playing ? 0 : Math.min(m.clock, 0.16));
        m.clock = 0;
        if (m.art.canvas) m.art.texture.needsUpdate = true;
      }
    }
    const up = held ? Math.min(1, held.pos.z / (d * 0.35)) : 0;
    lift += (up - lift) * Math.min(1, dt * 8);
    sun.shadow.radius = 2 + lift * 20;
    desk.material.opacity = 0.36 - lift * 0.16;
    glare.position.set((ptr.x * w) / 2, (-ptr.y * h) / 2, d * 0.85);
    if (mags.some((m) => m.root.visible)) renderer.render(scene, cam);
    else renderer.clear();
    slow = raw > 0.03 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 1); // too slow for a while: draw fewer pixels
    if (slow > 90 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.5);
      slow = 0;
      resize();
    }
    if (first) {
      first = false;
      root.classList.add('ready');
    }
  }
  requestAnimationFrame(frame);
  window.desk = {
    mags,
    covers,
    get held() {
      return held;
    },
  }; // for the console and the tests
}
start().catch((e) => {
  // no WebGL: the posters stay, and each one links to its feature
  console.warn('3D covers are unavailable:', e.message);
  $('.how').textContent = t('This browser can’t run the 3D covers. Each one links to its feature instead.');
});
