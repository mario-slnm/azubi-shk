/* Haustechnik in 3D: Haus im Schnitt und Raum-Ansicht. Wird bei Bedarf nachgeladen. */
import * as THREE from './gas/three.module.min.js';
import {OrbitControls} from './gas/jsm/OrbitControls.js';
import {RoomEnvironment} from './gas/jsm/RoomEnvironment.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .6}, o));
const MAT = () => ({
  wall: M(0xf4f1ec), cut: M(0xd9cbb8), earth: M(0x7c6a55, {roughness: 1}),
  white: M(0xffffff, {roughness: .25}), steel: M(0xb8c0c7, {metalness: .7, roughness: .3}), brass: M(0xc9a24a, {metalness: .8, roughness: .3}),
  kw: M(0x2f6fdc, {roughness: .4}), ww: M(0xd6332a, {roughness: .4}), ab: M(0x8a8f94, {roughness: .5}), heat: M(0xe07a2a),
  glass: M(0x9cc7e8, {transparent: true, opacity: .3}), dark: M(0x2b2f33), wood: M(0xa77b50), spe: M(0xf5f5f5, {roughness: .35}),
  ghost: M(0xf4f1ec, {transparent: true, opacity: .22, depthWrite: false}),
  mv: M(0xf4f4f2, {roughness: .35}), isoB: M(0x3a6fd0, {roughness: .85}), isoR: M(0xc8352c, {roughness: .85}),
  press: M(0xd3d9de, {metalness: .9, roughness: .22}), htM: M(0x7d8187, {roughness: .45}), clamp: M(0xc9ced3, {metalness: .7, roughness: .3})
});

function base(container, bg) {
  const r = new THREE.WebGLRenderer({antialias: true, alpha: true});
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
  r.domElement.className = 'h3d-canvas';
  container.appendChild(r.domElement);
  const tagsEl = document.createElement('div'); tagsEl.className = 'h3d-tags'; container.appendChild(tagsEl);
  const scene = new THREE.Scene(); if (bg != null) scene.background = new THREE.Color(bg);
  try { const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45; pm.dispose(); } catch (e) {}
  const cam = new THREE.PerspectiveCamera(45, 1, .02, 200);
  const ctl = new OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * .495;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(6, 10, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8}); scene.add(sun);
  const tags = [];
  const self = {
    r, scene, cam, ctl, sun, tags, tagsEl, alive: true, fly: null,
    box(w, h, d, mat, x, y, z, p = scene) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; },
    cyl(rad, h, mat, x, y, z, p = scene, s = 24) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, s), mat); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; },
    pipe(pts, rad, mat, p = scene, o = {}) {
      const v = pts.map(a => new THREE.Vector3(...a)).filter((q, i, a) => i === 0 || q.distanceTo(a[i - 1]) > 1e-4);
      if (v.length < 2) return null;
      const ab = o.kind ? o.kind === 'ab' : rad >= .028;
      const core = o.core || mat;
      // Bogenradius: Trinkwasser ca. 3,5×d, HT-Formstück enger
      const R0 = ab ? rad * 1.6 : Math.max(rad * 2.6, .03);
      const path = new THREE.CurvePath(), corners = [], segs = []; let last = v[0].clone();
      for (let i = 1; i < v.length; i++) {
        const a = v[i], nx = v[i + 1];
        if (nx) {
          const d1 = a.clone().sub(last).normalize(), d2 = nx.clone().sub(a).normalize();
          const R = Math.min(R0, a.distanceTo(last) * .45, a.distanceTo(nx) * .45);
          const p1 = a.clone().addScaledVector(d1, -R), p2 = a.clone().addScaledVector(d2, R);
          if (p1.distanceTo(last) > 1e-4) { path.add(new THREE.LineCurve3(last, p1)); segs.push([last.clone(), p1.clone(), d1]); }
          path.add(new THREE.QuadraticBezierCurve3(p1, a, p2)); corners.push({p1, p2, d1, d2, a}); last = p2;
        } else { path.add(new THREE.LineCurve3(last, a)); segs.push([last.clone(), a.clone(), a.clone().sub(last).normalize()]); last = a; }
      }
      const L = path.getLength(), n = Math.max(24, Math.ceil(L * 90));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(path, n, ab ? rad : (o.iso ? rad * .55 : rad), 14), ab ? mat : core); tube.castShadow = true; p.add(tube);
      if (!ab && o.iso) { const iso = new THREE.Mesh(new THREE.TubeGeometry(path, n, rad, 14), mat); iso.castShadow = true; p.add(iso); }
      const ring = (q, d, rr, len, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, len, 20), m); c.position.copy(q); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); p.add(c); return c; };
      if (ab) {
        // HT-Rohr: Muffe am Anfang jeder Geraden, Formstück-Muffen an den Bögen
        const mu = o.muffe || mat;
        segs.forEach(([s0, s1, d]) => { if (s0.distanceTo(s1) > rad * 3) ring(s0.clone().addScaledVector(d, rad * 1.1), d, rad * 1.16, rad * 2.2, mu); });
        corners.forEach(c => { ring(c.p2.clone().addScaledVector(c.d2, rad * .9), c.d2, rad * 1.16, rad * 1.8, mu); });
      } else {
        // Pressfittings an jedem Bogen (Pressringe), Rohrschellen auf langen Geraden
        const fit = o.fit;
        if (fit) corners.forEach(c => { [[c.p1, c.d1], [c.p2, c.d2]].forEach(([q, d]) => ring(q, d, rad * (o.iso ? 1.08 : 1.35), rad * 1.1, fit)); });
        if (o.clamp) segs.forEach(([s0, s1, d]) => { const l = s0.distanceTo(s1); for (let t = .35; t < l - .15; t += .55) { const q = s0.clone().addScaledVector(d, t);
          const tor = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.12, rad * .14, 6, 18), o.clamp); tor.position.copy(q); tor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); p.add(tor);
          if (o.wallZ != null) { const st = new THREE.Mesh(new THREE.CylinderGeometry(rad * .18, rad * .18, Math.max(.005, q.z - o.wallZ), 6), o.clamp); st.rotation.x = Math.PI / 2; st.position.set(q.x, q.y, (q.z + o.wallZ) / 2); p.add(st); } } });
      }
      return tube;
    },
    tag(pos, html, cls = '', onClick) {
      const d = document.createElement(onClick ? 'button' : 'div'); d.className = 'h3d-tag ' + cls; d.innerHTML = html; tagsEl.appendChild(d);
      if (onClick) d.addEventListener('click', e => { e.stopPropagation(); onClick(); });
      const t = {p: new THREE.Vector3(...pos), d}; tags.push(t); return t;
    },
    flyTo(p, t) { self.fly = {p0: cam.position.clone(), t0: ctl.target.clone(), p: new THREE.Vector3(...p), t: new THREE.Vector3(...t), k: 0}; },
    resize() {
      const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
      r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 55 : 42; cam.updateProjectionMatrix();
    },
    dispose() {
      self.alive = false; r.setAnimationLoop(null); ro.disconnect(); ctl.dispose();
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
      r.dispose(); r.domElement.remove(); tagsEl.remove();
    }
  };
  const ro = new ResizeObserver(() => self.resize()); ro.observe(container); self.resize();
  const clock = new THREE.Clock(); let tp = 0;
  r.setAnimationLoop(() => {
    const t = clock.getElapsedTime(), dt = Math.min(.1, t - tp); tp = t;
    if (!container.offsetParent) return;
    if (self.fly) { const f = self.fly; f.k = Math.min(1, f.k + dt * 1.8); const e = 1 - Math.pow(1 - f.k, 3); cam.position.lerpVectors(f.p0, f.p, e); ctl.target.lerpVectors(f.t0, f.t, e); if (f.k >= 1) self.fly = null; }
    if (self.tick) self.tick(t);
    ctl.update(); r.render(scene, cam);
    const w = container.clientWidth, h = container.clientHeight;
    tags.forEach(tg => { const p = tg.p.clone().project(cam); const vis = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; tg.d.style.display = vis ? '' : 'none'; tg.d.style.left = (p.x + 1) / 2 * w + 'px'; tg.d.style.top = (1 - p.y) / 2 * h + 'px'; });
  });
  return self;
}

/* ---------- Einrichtungsgegenstände (Meter) ---------- */
function F(B, m) {
  return {
    wc(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); B.box(.38, .36, .5, m.white, 0, .4, .05, g); B.box(.38, .08, .52, m.white, 0, .62, .06, g); B.box(.36, .06, .5, m.white, 0, .67, .06, g); B.box(.5, .45, .14, m.white, 0, .95, -.27, g); return g; },
    basin(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); B.box(.6, .14, .45, m.white, 0, .85, 0, g); B.box(.5, .02, .33, M(0xdbe3e8), 0, .92, .02, g); B.cyl(.012, .12, m.steel, 0, .98, -.15, g); B.cyl(.03, .25, m.white, 0, .65, -.12, g); return g; },
    shower(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); B.box(.9, .06, .9, m.white, 0, .03, 0, g); const gl = B.box(.9, 1.9, .01, m.glass, 0, 1.0, .45, g); gl.castShadow = false; B.cyl(.012, 1.1, m.steel, -.4, 1.5, -.42, g); return g; },
    tub(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); B.box(1.7, .55, .75, m.white, 0, .275, 0, g); B.box(1.55, .02, .6, M(0xdbe3e8), 0, .56, 0, g); return g; },
    sink(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); B.box(1.8, .86, .6, m.wood, 0, .43, 0, g); B.box(1.8, .04, .62, M(0x444a50), 0, .88, 0, g); B.box(.5, .02, .4, m.steel, -.3, .9, 0, g); B.cyl(.012, .25, m.steel, -.3, 1.02, -.22, g); return g; },
    spe(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); B.cyl(.3, 1.6, m.spe, 0, .8, 0, g, 32); B.cyl(.31, .05, M(0xd6332a), 0, 1.45, 0, g, 32); return g; },
    heater(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); B.box(.6, .9, .45, M(0xe8e8e8), 0, 1.4, 0, g); return g; }
  };
}

/* ================= Haus im Schnitt ================= */
export function house(container, opts) {
  const B = base(container, null), m = MAT(), f = F(B, m), {box, pipe} = B;
  const W = 7, D = 5, H = 2.7, K = -2.5;
  box(14, .1, 12, m.earth, 0, K - .3, 0);
  [K, 0, H, 2 * H].forEach(y => box(W + .04, .2, D + .04, m.cut, 0, y - .1, 0));
  B.cam.near = .1; B.cam.updateProjectionMatrix();
  [[K, -K], [0, H], [H, H]].forEach(([y, h0]) => { const h = h0 - .2;
    box(W, h, .2, m.wall, 0, y + h / 2, -D / 2 + .1); box(.2, h, D, m.wall, -W / 2 + .1, y + h / 2, 0);
    const rw = box(.2, h, D, m.ghost, W / 2 - .1, y + h / 2, 0); rw.castShadow = false;
    const pw = box(.12, h, D - .2, m.ghost, .4, y + h / 2, 0); pw.castShadow = false;
  });
  const roof = new THREE.Shape(); roof.moveTo(-W / 2 - .3, 0); roof.lineTo(0, 2.2); roof.lineTo(W / 2 + .3, 0); roof.lineTo(-W / 2 - .3, 0);
  const rf = new THREE.Mesh(new THREE.ExtrudeGeometry(roof, {depth: D + .4, bevelEnabled: false}), M(0x8e3b2e, {transparent: true, opacity: .55, side: THREE.DoubleSide}));
  rf.position.set(0, 2 * H, -D / 2 - .2); B.scene.add(rf);
  const done = id => opts.rooms.find(r => r.id === id && r.done);
  // Möbel und Objekte erscheinen, wenn der Raum fertig ist (sonst blass)
  const og = new THREE.Group(); og.position.y = H; B.scene.add(og);
  f.wc(og, -2.6, -1.8); f.basin(og, -1.4, -2.15); f.shower(og, -2.8, 1.4); f.tub(og, -1.2, 1.4);
  box(1.6, .45, 2, M(0x9aa7b5), 2.2, H + .22, -.8); box(1.6, .2, .4, M(0xffffff), 2.2, H + .55, -1.6);
  const eg = new THREE.Group(); B.scene.add(eg); f.sink(eg, -1.9, -2.1); box(.6, .85, .6, m.white, -.7, .43, -2.1);
  f.wc(eg, 2.4, -2.0); f.basin(eg, 1.4, -2.15);
  const kg = new THREE.Group(); kg.position.y = K; B.scene.add(kg); f.spe(kg, -1.6, -1.7); f.heater(kg, 2.0, -2.2);
  box(.3, .4, .15, m.steel, -2.9, K + .6, -2.35);
  const sx = -.25, sz = -2.25;
  const dim = mat => { const c = mat.clone(); c.transparent = true; c.opacity = .28; return c; };
  const pm = (id, mat) => done(id) ? mat : dim(mat);
  // Fallleitung DN 100 mit Lüftung über Dach (gehört zum Bad)
  pipe([[-2.6, H + .15, -2.25], [-2.6, H - .05, -2.25], [sx - .3, H - .05, sz]], .055, pm('bad', m.ab));
  pipe([[sx - .3, 2 * H - .2, sz], [sx - .3, 2 * H + 2.25, sz]], .05, pm('bad', m.ab));
  pipe([[sx - .3, 2 * H, sz], [sx - .3, K - .15, sz]], .055, pm('bad', m.ab));
  pipe([[-1.4, H + .45, -2.25], [-1.4, H + .1, -2.25], [sx - .3, H + .1, sz]], .028, pm('bad', m.ab));
  pipe([[-1.9, .45, -2.3], [-1.9, .15, -2.3], [sx - .3, .15, sz]], .028, pm('kue', m.ab));
  pipe([[2.4, .35, -2.3], [2.4, .12, -2.3], [sx - .3, .12, sz]], .05, pm('gwc', m.ab));
  // Kaltwasser vom Hausanschluss, Warmwasser vom Speicher
  pipe([[-2.9, K + .6, -2.2], [-2.9, K + 1.9, -2.2], [sx, K + 1.9, sz], [sx, 2 * H - .3, sz]], .022, m.kw);
  pipe([[sx, H + .5, sz], [-2.6, H + .5, sz]], .016, pm('bad', m.kw)); pipe([[sx, H + .6, sz], [-1.3, H + .6, sz]], .016, pm('bad', m.kw));
  pipe([[sx, .6, sz], [-1.8, .6, sz]], .016, pm('kue', m.kw)); pipe([[sx, .55, sz], [2.4, .55, sz]], .016, pm('gwc', m.kw));
  pipe([[sx, K + 1.9, sz], [-1.6, K + 1.9, sz], [-1.6, K + .3, -1.4]], .02, pm('spe', m.kw));
  pipe([[-1.6, K + 1.65, -1.7], [-1.6, K + 2.1, -2.25], [sx + .12, K + 2.1, sz], [sx + .12, 2 * H - .3, sz]], .022, pm('spe', m.ww));
  pipe([[sx + .12, H + .7, sz], [-1.5, H + .7, sz]], .016, pm('bad', m.ww)); pipe([[sx + .12, .7, sz], [-2.0, .7, sz]], .016, pm('kue', m.ww));
  pipe([[2.0, K + .95, -2.2], [2.0, K + .4, -2.2], [1.0, K + .4, -2.2]], .018, m.heat);
  const pos = {og: [[-1.8, H + 1.9, .3], [2, H + 1.9, .3]], eg: [[-1.8, 1.9, .3], [2, 1.9, .3]], kg: [[-1.8, K + 2.05, .3], [2, K + 2.05, .3]]};
  const cnt = {og: 0, eg: 0, kg: 0};
  opts.rooms.forEach(rm => {
    const p = pos[rm.floor][cnt[rm.floor]++];
    const st = !rm.id ? '' : rm.done ? '✓ fertig' : rm.next ? 'als Nächstes' : 'offen';
    B.tag(p, rm.name + (st ? '<small>' + st + '</small>' : ''), 'room' + (rm.done ? ' ok' : '') + (rm.next ? ' nx' : '') + (rm.id ? '' : ' off'), rm.id ? () => opts.onPick(rm.id) : null);
  });
  B.tag([sx, K + 1.25, sz + .2], 'Kalt', 'kw'); B.tag([sx + .12, K + 2.4, sz + .25], 'Warm', 'ww');
  const VIEW = {
    all: [[5.6, 5.2, 12.8], [.2, 1.5, 0]],
    og: [[3.2, H + 3.2, 8.5], [0, H + 1.2, -.5]],
    eg: [[3.2, 3.0, 8.5], [0, 1.1, -.5]],
    kg: [[3.2, K + 3.0, 8.5], [0, K + 1.2, -.5]]
  };
  B.cam.position.set(...VIEW.all[0]); B.ctl.target.set(...VIEW.all[1]); B.ctl.minDistance = 2; B.ctl.maxDistance = 30;
  return {setFloor(fl) { const v = VIEW[fl] || VIEW.all; B.flyTo(v[0], v[1]); }, dispose: B.dispose};
}

/* ================= Raum aus der 2D-Zeichnung ================= */
// data: {parts:[{t,x,y,box}], pipes:[{pts:[[x,y],..], m, dn}], fixed:[{x,y,lbl,m}], floor}
// 2D-Einheiten ≈ cm, y nach unten. Wand bei z=0, Rohre in der Vorwand bei z=0.07, Objekte davor.
export function room(container, data) {
  const B = base(container, 0x20262e), m = MAT(), {box, cyl, pipe} = B;
  const all = [];
  data.parts.forEach(p => all.push([p.x + p.box[0], p.y + p.box[1]], [p.x + p.box[2], p.y + p.box[3]]));
  data.fixed.forEach(f => all.push([f.x, f.y]));
  data.pipes.forEach(p => p.pts.forEach(q => all.push(q)));
  if (!all.length) all.push([0, 0], [360, 300]);
  const minX = Math.min(...all.map(a => a[0])) - 20, maxX = Math.max(...all.map(a => a[0])) + 20;
  const minY = Math.min(...all.map(a => a[1])) - 20;
  const fl = data.floor;
  const X = x => (x - (minX + maxX) / 2) / 100, Y = y => (fl - y) / 100;
  const Wd = (maxX - minX) / 100, Ht = Math.max(2.5, (fl - minY) / 100);
  const lowest = Math.max(...all.map(a => a[1]));
  // Wand, Boden, Vorwand
  box(Wd, Ht, .12, m.wall, 0, Ht / 2, -.06);
  const tex = document.createElement('canvas'); tex.width = tex.height = 128; const c = tex.getContext('2d');
  c.fillStyle = '#d9dee2'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#b8c0c6'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(tex); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Wd / .3, 1.6 / .3); t.colorSpace = THREE.SRGBColorSpace;
  const floorM = new THREE.Mesh(new THREE.PlaneGeometry(Wd, 1.6), M(0xffffff, {map: t, roughness: .4, transparent: true, opacity: .6, depthWrite: false}));
  floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, .001, .8); floorM.receiveShadow = true; B.scene.add(floorM);
  box(Wd, .14, 1.6, M(0xb9a07e, {transparent: true, opacity: .35}), 0, -.08, .8).castShadow = false;
  const vw = box(Wd, 1.15, .15, m.ghost, 0, .575, .075); vw.castShadow = false;
  const Z = .07; // Rohrebene
  const col = {kw: m.kw, ww: m.ww, ab: m.ab};
  data.pipes.forEach(p => {
    const P = p.pts.map(q => [X(q[0]), Y(q[1]), Z]);
    if (p.m === 'ab') pipe(P, Math.max(.02, (p.dn || 50) / 2000 + .002), m.ab, B.scene, {kind: 'ab', muffe: m.htM});
    else pipe(P, .016, p.m === 'ww' ? m.isoR : m.isoB, B.scene, {kind: 'tw', iso: true, core: m.mv, fit: m.press, clamp: m.clamp, wallZ: 0});
  });
  const f = F(B, m);
  data.parts.forEach(p => {
    const x = X(p.x), y = Y(p.y), w = (p.box[2] - p.box[0]) / 100, h = (p.box[3] - p.box[1]) / 100;
    const cx = X(p.x + (p.box[0] + p.box[2]) / 2), top = Y(p.y + p.box[1]), bot = Y(p.y + p.box[3]);
    const g = new THREE.Group(); B.scene.add(g);
    switch (p.t) {
      case 'wc': { f.wc(g, cx, .3); break; }
      case 'wt': { const b = f.basin(g, cx, .34); b.position.y = top - .85 + .14; break; }
      case 'du': { f.shower(g, cx, .6); break; }
      case 'spl': { f.sink(g, cx, .45); g.children[0].scale.x = Math.max(.4, w / 1.8); break; }
      case 'gs': { box(w, Math.max(.6, top), .6, M(0xe8e8e8), cx, Math.max(.6, top) / 2, .45, g); box(w * .8, .05, .01, m.dark, cx, Math.max(.6, top) - .06, .755, g); break; }
      case 'fall': { cyl(.055, top - bot, m.ab, cx, (top + bot) / 2, Z, g); break; }
      case 'haube': { const cone = new THREE.Mesh(new THREE.ConeGeometry(.12, .12, 16), m.ab); cone.position.set(cx, y + .02, Z); g.add(cone); break; }
      case 'spe': { cyl(.3, h, m.spe, cx, (top + bot) / 2, .38, g, 32); cyl(.31, .05, M(0xd6332a), cx, top - .1, .38, g, 32); break; }
      case 'abs': case 'rv': { const b = cyl(.025, .12, m.brass, x, y, Z, g); b.rotation.z = Math.PI / 2; if (p.t === 'abs') box(.02, .08, .02, M(0xd6332a), x, y + .06, Z, g); break; }
      case 'sv': { cyl(.03, .1, m.brass, x, y, Z, g); box(.05, .03, .03, M(0xd6332a), x, y + .07, Z, g); break; }
      case 'zap': { const b = cyl(.012, .14, m.steel, x, y, Z + .06, g); b.rotation.x = Math.PI / 2; break; }
      default: box(w, h, .1, m.white, cx, (top + bot) / 2, .2, g);
    }
  });
  data.fixed.forEach(fx => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshBasicMaterial({color: fx.m === 'kw' ? 0x2f6fdc : fx.m === 'ww' ? 0xd6332a : 0x8a8f94}));
    s.position.set(X(fx.x), Y(fx.y), Z); B.scene.add(s);
    B.tag([X(fx.x), Y(fx.y) + .08, Z + .05], fx.lbl, fx.m || '');
  });
  if (lowest > fl) box(Wd, .02, .4, m.cut, 0, Y(lowest) - .05, .2);
  const asp = (container.clientWidth / container.clientHeight) || .5, vf = (asp < 1 ? 55 : 42) * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
  const d = Math.max((Wd / 2) / Math.tan(hf / 2), (Ht / 2) / Math.tan(vf / 2)) * .85 + .6;
  B.cam.position.set(Wd * .12, Ht * .62, d); B.ctl.target.set(0, Ht * .42, .2); B.ctl.minDistance = .4; B.ctl.maxDistance = 12;
  return {dispose: B.dispose};
}
