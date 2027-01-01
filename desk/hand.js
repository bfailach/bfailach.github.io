// One magazine in the reader's hands: lifts off the page, plays, bends its pages and flies back.
// One world unit is one CSS pixel on the page plane (z = 0), so it leaves from its exact place.
// Nothing here runs, or is even on the page, while every magazine is resting.
import * as THREE from './vendor/three.module.min.js';
import { lang, t } from './i18n.js?v=b0b7113f';
import { Magazine, printPages, ASPECT } from './paper.js?v=b0b7113f';
import { ParkwayCover } from './covers/parkway.js?v=b0b7113f';

const $ = (s) => document.querySelector(s),
  root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const LOOK = {
  orbish: { bg: '#C4257E', big: '#FFF0E2', text: '#ffffff', edge: '#86175a' },
  auditor: { bg: '#4A2DC9', big: '#FFE14D', text: '#ffffff', edge: '#33208c' },
  entrelineas: { bg: '#1F3FA8', big: '#F4EEDD', text: '#ffffff', edge: '#cfc7b0' },
  tollgate: { bg: '#F2C230', big: '#D42A1A', text: '#161616', edge: '#b98f12' },
  cyberdeck: { bg: '#161616', big: '#F2C230', text: '#F4F1EA', edge: '#2a2a2a' },
  chimedes: { bg: '#2E5BBA', big: '#ffffff', text: '#ffffff', edge: '#1f4088' },
  parkway: { bg: '#E86A2A', big: '#161616', text: '#161616', edge: '#b84d18' },
  guajiragua: { bg: '#1F6E45', big: '#ffffff', text: '#ffffff', edge: '#144a2e' },
  battiolab: { bg: '#DCE6EE', big: '#2E5BBA', text: '#161616', edge: '#9fb0be' },
};
// what the first link of an issue does, and its icon
const GO = {
  Live: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  Play: '<path d="M7 4.5v15l12-7.5z"/>',
  Download: '<path d="M12 4v11M7 10.5l5 5 5-5M4.5 20h15"/>',
  Site: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5s1.2-6.1 3.8-8.5z"/>',
  Code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
};
const VERB = { Live: 'Open the app', Play: 'Play it', Download: 'Download', Site: 'Visit the site', Code: 'See the code' };

// a soft shadow is a blurred picture of a rectangle, stretched to fit
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    im = g.createImageData(128, 128),
    edge = (x) => THREE.MathUtils.smootherstep(Math.min(x, 127 - x), 0, 40);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) im.data[(y * 128 + x) * 4 + 3] = 255 * edge(x) * edge(y);
  g.putImageData(im, 0, 0);
  return new THREE.CanvasTexture(c);
}

export async function create({ still, night, cover, onRest }) {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const ISSUES = await (await fetch(new URL(`./issues.${lang}.json${new URL(import.meta.url).search}`, import.meta.url))).json();
  renderer.shadowMap.enabled = true; // only Parkway's little car park casts real shadows
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(28, 1, 10, 9000);
  scene.add(new THREE.AmbientLight('#fff', Math.PI * 0.44));
  const sun = new THREE.DirectionalLight('#fff', Math.PI * 0.56);
  sun.position.set(-0.42, 0.6, 1.9);
  scene.add(sun);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.3 }),
  );
  scene.add(shadow);
  const mag = new Magazine();
  scene.add(mag.root);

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
    fresh = true;
  }

  /* ---------- holding one ---------- */
  let item = null, // the magazine in the air
    held = null, // the same, while the reader has it; null once it is on its way back
    coverMap = null,
    step = 0,
    down = null,
    fresh = true; // something changed that the loop cannot see
  const ptr = { x: 0, y: 0 },
    spin = { x: 0, y: 0 },
    hold = $('#hold');
  const single = () => w / h < 1.05,
    steps = () => (single() ? 5 : 3),
    leaves = () => (single() ? [0, 1, 1, 2, 2][step] : step);
  const say = (text) => {
    if (text) $('#say').textContent = text;
  };

  const printed = new Map(); // the last two issues stay printed
  function print({ id, art }) {
    if (printed.has(id)) return mag.setPages(printed.get(id), LOOK[id].edge);
    const pages = [];
    printed.set(id, pages);
    mag.setPages(pages, LOOK[id].edge);
    for (const old of [...printed.keys()].slice(0, -2)) {
      printed.get(old).forEach((p) => p.dispose());
      printed.delete(old);
    }
    // one page at a time, so that no frame has to wait for the whole issue
    printPages(ISSUES[id], LOOK[id], art, single() ? 0.75 : 1, (i, page) => {
      if (printed.get(id) !== pages) return false;
      pages[i] = mag.pageTexture(page, i);
      renderer.initTexture(pages[i]);
      if (item?.id === id) mag.setPages(pages, LOOK[id].edge);
      fresh = true;
      return true;
    });
  }

  function pickUp(it) {
    if (item) land(); // the last one is still in the air
    if (it.id === 'parkway') it.art ||= new ParkwayCover(renderer);
    else cover(it);
    item = held = it;
    item.art.night = night();
    item.art.update(0);
    coverMap = item.art.canvas ? new THREE.CanvasTexture(item.art.canvas) : null;
    if (coverMap) {
      coverMap.colorSpace = THREE.SRGBColorSpace;
      coverMap.generateMipmaps = false;
      coverMap.minFilter = THREE.LinearFilter;
    }
    mag.setCover(coverMap || item.art.texture);
    print(item);
    step = 0;
    spin.x = spin.y = 0;
    clock = 0;
    const g = where();
    mag.pos.set(g.x, g.y, 1);
    mag.rot.set(0, 0, g.r);
    mag.body.position.x = -0.5;

    root.classList.add('held');
    $('.site').inert = true;
    hold.setAttribute('aria-label', t('{name}, issue {no}', ISSUES[item.id]));
    const [label, url] = ISSUES[item.id].links[0];
    $('#live').setAttribute('aria-label', t(VERB[label]));
    $('#live svg').innerHTML = GO[label];
    $('#live').href = url;
    $('#read').href = item.slot.href;
    turn(0);
    hold.focus({ preventScroll: true });
    fresh = true;
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function putBack() {
    if (!held) return;
    held = null;
    mag.drag = down = null;
    mag.go(0);
    root.classList.remove('held');
    $('.site').inert = false;
    item.art.release();
    item.slot.focus({ preventScroll: true });
  }
  function land() {
    // back on the page: the element takes over again
    cancelAnimationFrame(raf);
    raf = 0;
    item.slot.classList.remove('out');
    canvas.style.display = 'none';
    coverMap?.dispose();
    const done = item;
    item = null;
    mag.close();
    onRest(done);
  }
  function turn(to) {
    step = THREE.MathUtils.clamp(to, 0, steps() - 1);
    mag.go(leaves());
    $('#prev').disabled = step === 0;
    $('#next').disabled = step === steps() - 1;
    $('#next').setAttribute('aria-label', t(step ? 'Next page' : 'Open the issue'));
    if (!step) say(held.art.hint);
    else say(single() ? t('Page {n} of 5', { n: step + 1 }) : t('Pages {a} and {b} of 5', { a: step * 2, b: step * 2 + 1 }));
  }
  $('#back').onclick = putBack;
  $('#next').onclick = () => turn(step + 1);
  $('#prev').onclick = () => turn(step - 1);

  const ray = new THREE.Raycaster();
  function hit(e, meshes) {
    ray.setFromCamera(new THREE.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2), cam);
    return ray.intersectObjects(meshes, false)[0];
  }
  const beside = (e) => e.clientX > w / 2 && Math.abs(e.clientY - h / 2) < (mag.pagePx * ASPECT) / 2;
  const pageMeshes = () => mag.sheets.flatMap((s) => [s.front, s.back]);
  addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / w) * 2 - 1;
    ptr.y = (e.clientY / h) * 2 - 1;
  });
  hold.addEventListener('pointerdown', (e) => {
    if (!held || e.target.closest('.bar')) return;
    const p = hit(e, pageMeshes());
    down = { x: e.clientX, y: e.clientY, last: e.clientX, v: 0, p, moved: false, sx: spin.x, sy: spin.y };
    if (p && !single()) {
      // take hold of a sheet by its outer part
      const i = mag.sheets.findIndex((s) => s.front === p.object || s.back === p.object),
        isBack = p.object === mag.sheets[i].back;
      if (isBack) down.sheet = mag.sheets[i];
      else if (i < 2 && (step > 0 || p.uv.x > 0.94)) down.sheet = mag.sheets[i];
      if (down.sheet) down.t0 = down.sheet.t;
    }
    if (p && step === 0 && !down.sheet && p.object === mag.cover && held.art.rubs?.(p.uv.x, p.uv.y)) {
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
      const p = step === 0 && hit(e, [mag.cover]);
      const opens = p ? held.art.opens(p.uv.x, p.uv.y) : beside(e);
      const on = p ? held.art.move(p.uv.x, p.uv.y) : (held.art.leave(), false);
      if (on && held.art.said) say(held.art.said);
      hold.classList.toggle('hit', !!on || opens || step > 0);
      return;
    }
    if (down.rub) {
      // a drag that starts on the picture belongs to the picture, not to the magazine
      const p = hit(e, [mag.cover]);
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
      mag.drag = down.sheet;
      down.sheet.t = THREE.MathUtils.clamp(down.t0 - dx / (mag.pagePx * 1.9), 0, 1);
    } else if (step === 0) {
      spin.y = down.sy + dx * 0.0085;
      spin.x = THREE.MathUtils.clamp(down.sx + dy * 0.005, -0.7, 0.7);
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
    const forward = () => (step < steps() - 1 ? turn(step + 1) : putBack());
    if (q.rub && (q.moved || held.art.said)) {
      if (e.pointerType !== 'mouse') held.art.leave();
      return;
    }
    if (q.sheet && q.moved) {
      const s = q.sheet;
      mag.drag = null;
      s.v = -q.v / 60;
      const over = q.v < -4 ? 1 : q.v > 4 ? 0 : s.t > 0.5 ? 1 : 0,
        i = mag.sheets.indexOf(s);
      turn(over ? i + 1 : i);
      return;
    }
    if (q.moved) {
      if (single() && Math.abs(e.clientX - q.x) > 50 && step > 0) turn(step + (e.clientX < q.x ? 1 : -1));
      else ((spin.y = Math.round(spin.y / (Math.PI * 2)) * Math.PI * 2), (spin.x = 0));
      return;
    }
    if (!q.p) {
      // beside the magazine: the right side goes on, anywhere else puts it back
      if (beside(e)) forward();
      else putBack();
      return;
    }
    if (step === 0) {
      if (q.p.object !== mag.cover) return;
      const { x, y } = q.p.uv;
      if (held.art.opens(x, y)) {
        held.art.leave();
        forward();
      } else say(held.art.click(x, y));
    } else turn(step + (single() ? (e.clientX > w / 2 ? 1 : -1) : q.sheet && q.sheet.goal ? -1 : e.clientX > w / 2 ? 1 : -1));
  };
  hold.addEventListener('pointerup', up);
  hold.addEventListener('pointercancel', () => {
    mag.drag = null;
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
  function where() {
    const r = item.slot.getBoundingClientRect();
    return {
      s: r.width,
      x: r.left + r.width / 2 - w / 2,
      y: h / 2 - r.top - r.height / 2,
      r: -parseFloat(item.slot.style.getPropertyValue('--r')) * (Math.PI / 180),
    };
  }
  const goal = new THREE.Vector3(),
    was = new THREE.Vector3(),
    turned = new THREE.Vector3();
  function place(dt, now) {
    const home = where(),
      away = held || mag.sheets[0].t > 0.35; // it closes before it goes home
    let pan = -0.5,
      rx = 0,
      ry = 0,
      rz = home.r;
    if (away) {
      const one = single(),
        opened = held ? step > 0 : true;
      mag.pagePx = !opened || one ? Math.min(w - 28, (h - 156) / ASPECT) : Math.min((w - 48) / 2, (h - 164) / ASPECT);
      goal.z = Math.max(60, d - (home.s * d) / mag.pagePx);
      goal.x = 0;
      goal.y = (24 * (d - goal.z)) / d;
      if (opened) pan = one ? (step % 2 ? 0.5 : -0.5) : 0;
      const sway = calm.matches ? 0 : opened ? 0.16 : 1,
        drift = opened || calm.matches ? 0 : 1; // an open issue holds still, so nothing needs drawing while you read
      rx = ptr.y * 0.16 * sway + spin.x * !opened + Math.sin(now * 0.9) * 0.012 * drift;
      ry = ptr.x * 0.24 * sway + spin.y * !opened;
      rz = Math.sin(now * 0.7) * 0.006 * drift;
    } else goal.set(home.x, home.y, 1);
    const a = calm.matches ? 1 : 1 - Math.exp(-dt * (held ? 6.5 : 9)),
      b = calm.matches ? 1 : 1 - Math.exp(-dt * (down?.moved ? 30 : 7));
    mag.pos.lerp(goal, a);
    mag.rot.x += (rx - mag.rot.x) * b;
    mag.rot.y += (ry - mag.rot.y) * b;
    mag.rot.z += (rz - mag.rot.z) * (away ? b : a);
    const x = mag.body.position.x + (pan - mag.body.position.x) * a,
      slid = Math.abs(x - mag.body.position.x);
    mag.body.position.x = x;
    mag.root.scale.setScalar(home.s);
    mag.root.position.copy(mag.pos);
    mag.tilt.rotation.set(mag.rot.x, mag.rot.y, mag.rot.z);

    // the shadow spreads and fades as the magazine rises
    const up = THREE.MathUtils.clamp(mag.pos.z / (d * 0.35), 0, 1),
      open = mag.open,
      soft = 1.06 + up * 0.34;
    shadow.scale.set(home.s * (1 + open) * soft, home.s * ASPECT * soft, 1);
    shadow.position.set(
      mag.pos.x + home.s * (x + 0.5 - open * 0.5 + 0.02 + up * 0.13),
      mag.pos.y - home.s * (0.02 + up * 0.2),
      mag.pos.z * 0.8 - home.s * 0.12 * up,
    );
    shadow.rotation.z = mag.rot.z;
    shadow.material.opacity = 0.42 - up * 0.16;

    const moving = was.distanceTo(mag.pos) > 0.02 || turned.distanceTo(mag.rot) > 0.00006 || slid > 0.00005;
    was.copy(mag.pos);
    turned.copy(mag.rot);
    return { moving, home: !away && mag.pos.distanceTo(goal) < 0.6 && Math.abs(mag.rot.z - home.r) < 0.004 };
  }

  let raf = 0,
    last = 0,
    clock = 0,
    slow = 0;
  function frame(stamp) {
    raf = requestAnimationFrame(frame);
    const now = performance.now(),
      raw = (now - last) / 1000,
      dt = Math.min(raw, 0.05);
    last = now;
    if (document.hidden) return;
    const bending = mag.update(dt, calm.matches),
      { moving, home } = place(dt, stamp / 1000);
    if (home && !bending) return land();
    clock += dt;
    let drew = false;
    if (held && mag.sheets[0].t < 0.5 && clock > 1 / 32 && !(still() && !item.art.playing)) {
      item.art.update(Math.min(clock, 0.1));
      if (coverMap) coverMap.needsUpdate = true;
      clock = 0;
      drew = true;
    }
    if (moving || bending || drew || fresh) {
      renderer.render(scene, cam);
      fresh = false;
      slow = raw > 0.028 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40 && dpr > 1) {
        // too slow for a while: draw fewer pixels
        dpr = Math.max(1, dpr - 0.5);
        slow = 0;
        resize();
      }
    }
    if (!item.slot.classList.contains('out')) {
      // the picture is on screen in the same place: now the page's copy can go
      canvas.style.display = 'block';
      renderer.render(scene, cam);
      item.slot.classList.add('out');
    }
  }

  addEventListener('resize', resize);
  resize();
  await renderer.compileAsync(scene, cam); // so that the first pick-up does not wait for the graphics card
  renderer.render(scene, cam);
  window.desk.mag = mag;
  return {
    pickUp,
    get held() {
      return held;
    },
  };
}
