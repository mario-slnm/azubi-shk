// DER FILM 3D (9:16) — SHK-Werkstatt in 3D (three.js): Werkbank mit Schraubstock, Lochwand mit Werkzeug,
// Gastherme mit Leitungen, Waschbecken mit Armatur, Heizkörper, Regal; die App läuft auf einem rollbaren
// Bildschirm. Kamerafahrten wie im TV.
// Der Handwerker bleibt die 2D-Figur und wird an seiner 3D-Position (projiziert) gezeichnet.
// Jedes Bild ist eine reine Funktion von t; Texte bleiben in G.SAFE (dort liegt keine TikTok-Oberfläche).
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { T, BEAT, ev, clock } = S;
  const { clamp, lerp, ease, pulse } = U;
  const W = G.W, H = G.H, SAFE = G.SAFE;
  const F = 'Inter';

  // Farben aus dem App-Icon: dunkles Graublau, Wasser-Blau, Hebel-Rot
  const C = { navy: '#0c1626', navy2: '#16283f', blue: '#1f78d1', red: '#e2412f', sun: '#ffc531', sunCore: '#ffdf6e', ice: '#bfe9ff', ok: '#2fbf71', white: '#ffffff', ink: '#101820' };

  // Der Handwerker: Kappe, Arbeitshemd, Arbeitshose, Dreitagebart
  const HANDWERKER = {
    hairStyle: 'short', hair: '#4a3423', skin: '#E2A97E', facialHair: 'mustache',
    outfit: 'shirt', shirt: '#1f5fa8', collar: '#16477f', sleeves: 'long',
    bottoms: 'pants', pants: '#39414d', shorts: '#39414d', build: 'regular', shoes: '#2a2420',
    headwear: 'cap', headwearColor: C.red, workCap: true,
  };
  globalThis.CAST = { handwerker: HANDWERKER };

  const IMGS = {};
  const NAMES = ['heizung', 'heizung-merk', 'sanitaer', 'sanitaer-merk', 'klima', 'klima-merk', 'bauteile', 'bauteile-detail'];
  let icon = null;
  let VOX = null, SUBS = S.subtitles; // aus out/voice.json (song.js), sonst Ersatz-Untertitel

  // ---------- Hilfen ----------
  const screenAt = (t) => { let s = S.SCREENS[0]; for (const x of S.SCREENS) if (t >= x.t) s = x; return s; };
  const lineAt = (t) => SUBS.find((l) => t >= l.t && t < l.end);
  const hop = (t, amp) => (t >= T(2) && t < T(14) ? amp * Math.abs(Math.sin(Math.PI * clock.phase(t))) : 0);

  // Mund: echte Lippenbewegung aus der Stimme; ohne Stimme eine gleichmäßige "Sprech"-Bewegung
  function mouthAt(t) {
    if (VOX && VOX.engine !== 'none') return Subs.mouth(VOX, t, 'mod');
    const l = lineAt(t);
    if (!l) return { open: 0, wide: 0.5, talking: false };
    const k = (t - l.t) * 7.5;
    const open = clamp(0.25 + 0.6 * Math.abs(Math.sin(k * Math.PI * 0.5 + 0.7 * U.noise1(k * 0.6, 3))), 0, 1);
    return { open, wide: 0.4 + 0.3 * U.noise1(k * 0.4, 9), talking: true };
  }

  // Auftritt: er läuft von links ins Bild bis zu seinem Platz (Schrittlänge 0,6 m) und bremst weich ab
  const WALK = { t0: 0.05, t1: 1.9, from: -2.7, stride: 1.2 };
  function walkAt(t, to) {
    const u = clamp((t - WALK.t0) / (WALK.t1 - WALK.t0));
    const k = Math.sin(u * Math.PI / 2); // schnell los, sanft anhalten
    const x = lerp(WALK.from, to, k);
    const dist = Math.abs(x - WALK.from);
    const speed = Math.cos(u * Math.PI / 2); // 1 → 0
    return { x, walk: (dist / WALK.stride) * Math.PI * 2, amt: u >= 1 ? 0 : clamp(speed * 1.6), bob: u >= 1 ? 0 : Math.abs(Math.sin((dist / WALK.stride) * Math.PI * 2)) * clamp(speed * 1.6) };
  }

  // Gestik je Abschnitt: auf jede neue Wetterlage zeigt er zur Wand
  function acting(t) {
    const a = { gesture: null, look: 0.15, eyes: 'normal', brows: 'neutral', crossArms: false, mouthIdle: 'smile' };
    const sec = S.sectionAt(t);
    const inSec = (n, b0, b1) => t >= T(n, b0) && t < T(n, b1);
    if (t < WALK.t1) { a.gesture = 'walk'; a.look = 0.5; }
    else if (t < T(1)) { a.gesture = 'wave'; a.eyes = 'happy'; }
    else if (t < T(2)) { a.gesture = null; }
    for (const n of [2, 4, 6, 8, 10]) if (inSec(n, 0, 3)) { a.gesture = 'point'; a.look = 1; }
    if (sec === 'heizung' && t >= T(3, 2)) a.gesture = 'thumbsUp';
    if (sec === 'sanitaer' && t >= T(5)) { a.gesture = 'akimbo'; }
    if (sec === 'klima' && t >= T(7)) { a.crossArms = true; a.brows = 'worried'; }
    if (sec === 'bauteile' && t >= T(9, 1)) { a.gesture = 'point'; a.look = 1; }
    if (sec === 'offline' && t >= T(10, 3) && t < T(11)) { a.gesture = 'shrug'; a.brows = 'up'; }
    if (sec === 'offline' && t >= T(11, 2)) { a.gesture = 'thumbsUp'; a.eyes = 'happy'; }
    if (sec === 'outro' && t < T(13)) { a.gesture = 'cheer'; a.eyes = 'happy'; }
    if (sec === 'outro' && t >= T(13)) { a.gesture = 'pointUp'; a.look = 0.3; a.lookY = -0.5; }
    return a;
  }

  const WALL = { w: 600, h: 1000 };
  function drawShot(ctx, name, t, t0) {
    const img = IMGS[name]; if (!img) return;
    const w = WALL.w, h = WALL.h;
    const sc = w / img.width, ih = img.height * sc;
    const u = clamp((t - t0) / (2 * S.BAR));
    const off = (ih - h) * ease.inOutQuad(u);
    ctx.drawImage(img, 0, off / sc, img.width, h / sc, 0, 0, w, h);
  }

  // Regen und Schnee fallen über die Wand – jeder Tropfen auf seiner Note
  function weatherFX(ctx, t) {
    for (const d of S.rain) {
      const u = (t - d.t) / 0.9; if (u < 0 || u > 1) continue;
      const x = 30 + d.x * (WALL.w - 60), y = -40 + u * (WALL.h + 80);
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = C.blue; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.quadraticCurveTo(x + 18, y, x, y + 10); ctx.quadraticCurveTo(x - 18, y, x, y - 34); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    for (const f of S.snow) {
      const u = (t - f.t) / 3.2; if (u < 0 || u > 1) continue;
      const x = 40 + f.x * (WALL.w - 80) + 25 * Math.sin(u * 7 + f.k), y = -40 + u * (WALL.h + 80);
      flake(ctx, x, y, 26, u * 4 + f.k, 0.95);
    }
  }
  function flake(ctx, x, y, r, rot, alpha = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.25, -r * 0.8); ctx.moveTo(0, -r * 0.55); ctx.lineTo(-r * 0.25, -r * 0.8); ctx.stroke();
    }
    ctx.restore();
  }

  function outroWall(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, WALL.h);
    g.addColorStop(0, '#ffb43b'); g.addColorStop(1, '#e2412f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, WALL.w, WALL.h);
    G.rays(ctx, WALL.w / 2, 380, { n: 14, r0: 60, r1: 900, color: 'rgba(255,255,255,0.18)', lw: 50, spin: t * 0.15 });
    const p = U.springKick ? 1 - Math.max(0, 1 - (t - ev.sunUp) / 0.4) : 1;
    sun(ctx, WALL.w / 2, 380 + 200 * (1 - ease.outBack(clamp((t - ev.sunUp) / 0.6), 1.3)), 120 * p, t, 4);
    // App-Icon + Name ab dem Logo-Moment
    const lp = ease.outBack(clamp((t - ev.logo) / 0.4), 1.6);
    if (lp > 0 && icon) {
      ctx.save(); ctx.translate(WALL.w / 2, 760); ctx.scale(lp, lp);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.roundRect(-110, -110, 220, 220, 48); ctx.clip(); ctx.drawImage(icon, -110, -110, 220, 220); ctx.restore();
      ctx.restore();
    }
  }

  // ---------- Wettersymbole ----------
  function sun(ctx, x, y, r, t, nRays = 4, rayAt = null) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.4);
    for (let i = 0; i < 12; i++) {
      const grp = i % 4; // 4 Gruppen = 4 Schläge
      const vis = rayAt ? clamp((t - rayAt[grp]) / 0.12) : grp < nRays ? 1 : 0;
      if (vis <= 0) continue;
      ctx.save(); ctx.rotate((i / 12) * Math.PI * 2);
      ctx.fillStyle = C.sun; ctx.beginPath(); ctx.roundRect(-r * 0.11, -r * (1.25 + 0.35 * ease.outBack(vis, 2)), r * 0.22, r * 0.42, r * 0.1); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    const gr = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    gr.addColorStop(0, C.sunCore); gr.addColorStop(1, C.sun);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function cloud(ctx, x, y, s, col = '#eef4fb') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(-40, 10, 38, 0, Math.PI * 2); ctx.arc(10, -14, 52, 0, Math.PI * 2); ctx.arc(55, 12, 36, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-78, 10, 170, 40, 20); ctx.fill();
    ctx.restore();
  }
  function wrench(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    ctx.fillStyle = '#dfe6ee'; ctx.strokeStyle = '#7d8a99'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-14, -10, 28, 120, 12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -30, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6b4bd6'; ctx.beginPath(); ctx.roundRect(-16, -78, 32, 44, 6); ctx.fill();
    ctx.restore();
  }
  function signal(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (const b of S.bars) {
      const gone = t >= b.t + BEAT * 0.5 ? 1 : 0;
      const k = 3 - b.i; // höchster Balken fällt zuerst
      const shake = t >= b.t && t < b.t + 0.3 ? 4 * Math.sin((t - b.t) * 60) : 0;
      ctx.fillStyle = gone ? 'rgba(255,255,255,0.18)' : '#fff';
      ctx.beginPath(); ctx.roundRect(-75 + k * 40 + shake, 40 - (k + 1) * 26, 28, (k + 1) * 26, 6); ctx.fill();
    }
    ctx.restore();
  }

  // Wetter-Badge oben rechts an der Wand: Symbol der aktuellen Lage
  function badge(ctx, t, bx = 865, by = 360, bs = 1) {
    const sec = S.sectionAt(t);
    if (sec === 'intro' || sec === 'outro') return;
    const t0 = S.S[sec][0];
    const p = ease.outBack(clamp((t - t0) / 0.35), 1.8);
    ctx.save(); ctx.translate(bx, by); ctx.scale(p * bs, p * bs);
    const ring = { heizung: C.red, sanitaer: C.blue, klima: '#1aa3a3', bauteile: '#6b4bd6', offline: '#e8a317' }[sec];
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#0f1d30'; ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = ring; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.stroke();
    if (sec === 'heizung') sun(ctx, 0, 0, 52, t, 4, S.sunRays.map((r) => r.t));
    if (sec === 'sanitaer') {
      cloud(ctx, 0, -18, 0.8);
      for (let i = 0; i < 3; i++) { const u = ((t - T(4)) * 1.7 + i / 3) % 1; ctx.fillStyle = C.blue; ctx.beginPath(); ctx.ellipse(-36 + i * 36, 34 + u * 40, 7, 13, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    if (sec === 'klima') { cloud(ctx, 0, -22, 0.75, '#dfeefa'); for (let i = 0; i < 3; i++) flake(ctx, -38 + i * 38, 52 + 6 * Math.sin(t * 3 + i), 16, t + i); }
    if (sec === 'bauteile') {
      wrench(ctx, -52, 8, 0.5, -0.6 + 0.15 * Math.sin(t * 6));
      const n = Math.round(clamp((t - S.count.t0) / (S.count.t1 - S.count.t0)) * 52);
      const pop = 1 + 0.25 * pulse(t, S.count.t1, 6);
      ctx.save(); ctx.translate(38, 6); ctx.scale(pop, pop);
      G.text(ctx, String(n), 0, 0, { size: 70, fam: F, weight: 800, color: '#fff', align: 'center', baseline: 'middle', boil: 0 });
      ctx.restore();
    }
    if (sec === 'offline') {
      signal(ctx, 0, -10, 0.9, t);
      const cp = ease.outBack(clamp((t - ev.offlineCheck) / 0.3), 2);
      if (cp > 0) {
        ctx.save(); ctx.translate(55, 55); ctx.scale(cp, cp);
        ctx.fillStyle = C.ok; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-17, 2); ctx.lineTo(-4, 15); ctx.lineTo(19, -13); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // ---------- Grafik: Senderlogo, Titel, Bauchbinde ----------
  function stationBug(ctx, t) {
    // Großer Titel im Intro, danach klein oben links
    const stamp = ease.outBack(clamp((t - ev.jingle) / 0.3), 2.2);
    const small = ease.inOutCubic(clamp((t - T(1, 3)) / 0.5));
    const x = lerp(W / 2, SAFE.x + 10, small), y = lerp(330, SAFE.y + 40, small), s = lerp(0.9, 0.5, small) * stamp;
    if (s <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const align = small > 0.01 ? 'left' : 'center';
    const w1 = G.measure(ctx, 'SHK-LERNWETTER', 92, F, 800);
    const bx = align === 'center' ? -w1 / 2 - 34 : -10;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 24;
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.roundRect(bx, -70, w1 + 68, 116, 18); ctx.fill(); ctx.restore();
    G.text(ctx, 'SHK-LERNWETTER', bx + 34, 16, { size: 92, fam: F, weight: 800, color: '#fff', boil: 0 });
    // LIVE-Punkt
    const blink = 0.5 + 0.5 * Math.sin(t * 6);
    ctx.fillStyle = `rgba(255,255,255,${0.6 + 0.4 * blink})`; ctx.beginPath(); ctx.arc(bx + 20, 76, 10, 0, Math.PI * 2); ctx.fill();
    G.text(ctx, 'LIVE', bx + 38, 90, { size: 40, fam: F, weight: 800, color: '#fff', boil: 0 });
    ctx.restore();
  }

  function lowerThird(ctx, t) {
    const sec = S.sectionAt(t);
    const L = S.LOWER[sec];
    const t0 = sec === 'intro' ? T(1) : S.S[sec][0];
    const pIn = ease.outCubic(clamp((t - t0) / 0.3));
    if (pIn <= 0) return;
    const x = SAFE.x - 10, y = 1230;
    ctx.save(); ctx.translate(lerp(-700, 0, pIn), 0);
    const kw = G.measure(ctx, L.kicker, 34, F, 800) + 40;
    ctx.fillStyle = L.color; ctx.beginPath(); ctx.roundRect(x, y - 52, kw, 56, [12, 12, 0, 0]); ctx.fill();
    G.text(ctx, L.kicker, x + 20, y - 12, { size: 34, fam: F, weight: 800, color: '#fff', boil: 0 });
    const tw = Math.max(G.measure(ctx, L.title, 64, F, 800) + 50, kw);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x, y, tw, 92, [0, 14, 14, 14]); ctx.fill(); ctx.restore();
    ctx.fillStyle = L.color; ctx.fillRect(x, y, 10, 92);
    G.text(ctx, L.title, x + 30, y + 66, { size: 64, fam: F, weight: 800, color: C.ink, boil: 0 });
    ctx.restore();
  }

  // ================= 3D-STUDIO (three.js) =================
  let THREE = null, R = null, scene = null, cam = null, glCanvas = null;
  let screenCanvas = null, screenCtx = null, screenTex = null;
  const SCR = 1.5; // Bildschirm-Textur in 1,5-facher Auflösung (900 × 1500)
  const LIVE = { walls: [], lamps: [], display: null };
  const P = { x: -0.55, z: 1.25 }; // Standpunkt des Handwerkers (Meter)
  const PODIUM = 0.02; // steht auf einer Gummi-Arbeitsmatte
  const FIG_H = 496; // Höhe der 2D-Figur in ihren Einheiten (≈ 1,80 m)
  const WALLPOS = { x: 0.8, y: 1.72, z: -0.75, ry: -0.32, w: 1.5, h: 2.5 };
  const BACK = -2.4; // Rückwand (z)
  const LEFT = -3.2; // linke Wand (x)

  function gradTex(stops, w = 4, h = 256, radial = false) {
    const c = document.createElement('canvas'); c.width = radial ? 256 : w; c.height = h;
    const g = c.getContext('2d');
    const gr = radial ? g.createRadialGradient(128, 128, 0, 128, 128, 128) : g.createLinearGradient(0, 0, 0, h);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }
  // Textur aus einer 2D-Zeichnung
  function paintTex(w, h, fn, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = R.capabilities.getMaxAnisotropy();
    if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); }
    return tx;
  }
  const rnd = (i, k = 1) => U.hash(i, k);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
  const COPPER = () => mat('#c27a46', { roughness: 0.32, metalness: 0.85 });
  const CHROME = () => mat('#e8edf2', { roughness: 0.12, metalness: 1 });
  function box(w, h, d, m, x, y, z, parent) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; (parent || scene).add(b); return b; }
  function cyl(r, h, m, x, y, z, parent, seg = 20) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.position.set(x, y, z); c.castShadow = true; (parent || scene).add(c); return c; }
  // Rohr von A nach B (Zylinder entlang der Strecke)
  function pipe(A, B, r, m, parent) {
    const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), m);
    c.position.copy(a).add(d.multiplyScalar(0.5));
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    c.castShadow = true; (parent || scene).add(c); return c;
  }
  // Rohrleitung durch mehrere Punkte, mit Bögen (Kugel) und Pressmuffen an den Ecken
  function pipeRun(pts, r, m) {
    for (let i = 0; i < pts.length - 1; i++) pipe(pts[i], pts[i + 1], r, m);
    for (let i = 1; i < pts.length - 1; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 1.35, 16, 12), m); s.position.set(...pts[i]); scene.add(s); }
  }

  // Bildschirm mit der App auf einem rollbaren TV-Ständer
  function buildWall() {
    const g = new THREE.Group();
    const inner = new THREE.Group(); g.add(inner);
    const { w, h } = WALLPOS;
    const metal = mat('#202630', { roughness: 0.4, metalness: 0.7 });
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.09), metal);
    bezel.position.z = -0.05; bezel.castShadow = true; inner.add(bezel);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
    scr.position.z = 0.002; inner.add(scr);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.8, h * 1.4),
      new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']], 0, 256, true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.z = -0.11; inner.add(glow);
    // Ständer: Säule, Fußkreuz mit Rollen
    const poleH = WALLPOS.y - h / 2;
    box(0.09, poleH + 0.4, 0.09, metal, 0, -h / 2 - poleH / 2 + 0.2, -0.12, g);
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const leg = box(0.42, 0.05, 0.07, metal, 0, 0, 0, g);
      leg.position.set(Math.cos(a) * 0.21, -WALLPOS.y + 0.08, -0.12 + Math.sin(a) * 0.21); leg.rotation.y = -a;
      cyl(0.04, 0.04, mat('#111'), Math.cos(a) * 0.4, -WALLPOS.y + 0.03, -0.12 + Math.sin(a) * 0.4, g);
    }
    return { g, inner };
  }

  // Lochwand mit Werkzeug (als Bild gemalt)
  function pegboardTex() {
    return paintTex(1024, 512, (c, w, h) => {
      c.fillStyle = '#c9a06a'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(120,80,40,${rnd(i, 3) * 0.08})`; c.fillRect(rnd(i, 1) * w, rnd(i, 2) * h, 30, 2); }
      c.fillStyle = '#5a3f22';
      for (let y = 16; y < h; y += 26) for (let x = 16; x < w; x += 26) { c.beginPath(); c.arc(x, y, 3.6, 0, Math.PI * 2); c.fill(); }
      const sh = (fn) => { c.save(); c.translate(6, 8); c.fillStyle = 'rgba(0,0,0,0.3)'; fn(true); c.restore(); fn(false); };
      // Maulschlüssel in mehreren Größen
      for (let k = 0; k < 6; k++) {
        const x = 70 + k * 44, L = 150 + k * 22, wd = 14 + k * 2;
        sh((s) => { c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#b9c2cc'; c.fillRect(x - wd / 2, 60, wd, L); c.beginPath(); c.arc(x, 60, wd * 1.2, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(x, 60 + L, wd, 0, Math.PI * 2); c.fill(); if (!s) { c.fillStyle = '#c9a06a'; c.fillRect(x - wd * 0.45, 32, wd * 0.9, 26); } });
      }
      // Rohrzange (rote Griffe)
      sh((s) => { c.save(); c.translate(430, 70); c.rotate(0.12); c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#e2412f'; c.fillRect(-14, 60, 28, 300); c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#6d7681'; c.fillRect(-26, 0, 52, 70); c.fillRect(-40, -10, 30, 40); c.restore(); });
      // Hammer
      sh((s) => { c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#8a5a2b'; c.fillRect(540, 80, 22, 280); c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#3b4148'; c.fillRect(500, 60, 102, 44); });
      // Zange und Seitenschneider (blaue Griffe)
      for (const [x, col] of [[650, '#1f78d1'], [710, '#e8a317']]) sh((s) => { c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#6d7681'; c.fillRect(x - 10, 70, 20, 70); c.fillStyle = s ? 'rgba(0,0,0,0.3)' : col; c.save(); c.translate(x, 140); for (const r of [-0.12, 0.12]) { c.save(); c.rotate(r); c.fillRect(-9, 0, 18, 170); c.restore(); } c.restore(); });
      // Säge, Wasserwaage
      sh((s) => { c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#d5dbe2'; c.beginPath(); c.moveTo(780, 70); c.lineTo(980, 90); c.lineTo(980, 140); c.lineTo(780, 120); c.fill(); c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#e2412f'; c.fillRect(760, 60, 40, 80); });
      sh((s) => { c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#ffc531'; c.fillRect(770, 230, 230, 34); if (!s) { c.fillStyle = '#7fe0a0'; c.fillRect(870, 236, 30, 22); } });
      // Schraubendreher
      for (let k = 0; k < 5; k++) sh((s) => { const x = 790 + k * 40; c.fillStyle = s ? 'rgba(0,0,0,0.3)' : ['#e2412f', '#1f78d1', '#e2412f', '#2fbf71', '#1f78d1'][k]; c.fillRect(x - 11, 310, 22, 90); c.fillStyle = s ? 'rgba(0,0,0,0.3)' : '#b9c2cc'; c.fillRect(x - 4, 400, 8, 80); });
    });
  }
  // Fliesen (unten an der Wand)
  const tileTex = () => paintTex(512, 512, (c, w, h) => {
    c.fillStyle = '#b9c3cc'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 236 + Math.floor(rnd(x + y * 4, 5) * 12); c.fillStyle = `rgb(${v},${v + 2},${v + 4})`; c.fillRect(x * 128 + 3, y * 128 + 3, 122, 122); }
  }, [8, 2]);
  // Betonboden mit Flecken
  const floorTex = () => paintTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#7d8187'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 100 + Math.floor(rnd(i, 7) * 60); c.fillStyle = `rgba(${v},${v},${v + 4},0.25)`; c.fillRect(rnd(i, 8) * w, rnd(i, 9) * h, 2 + rnd(i, 4) * 5, 2 + rnd(i, 6) * 5); }
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(40,40,45,0.08)'; c.beginPath(); c.ellipse(rnd(i, 11) * w, rnd(i, 12) * h, 40 + rnd(i, 13) * 120, 30 + rnd(i, 14) * 80, 0, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(30,30,35,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); // Dehnfugen
  }, [3, 3]);
  // Display der Gastherme
  const boilerTex = () => paintTex(256, 128, (c) => { c.fillStyle = '#0a1a26'; c.fillRect(0, 0, 256, 128); c.font = 'bold 64px Inter'; c.fillStyle = '#5fd0ff'; c.fillText('65°', 24, 84); c.font = 'bold 30px Inter'; c.fillStyle = '#ffb52e'; c.fillText('ECO', 168, 80); c.fillStyle = '#5fd0ff'; c.fillRect(24, 100, 200, 6); });
  // Fenster-Ausblick (hell, Himmel)
  const windowTex = () => paintTex(256, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#cfe8ff'); g.addColorStop(1, '#f4f9ff'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(160,190,210,0.6)'; c.fillRect(0, 190, 256, 66); });

  function build3D() {
    glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
    R = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
    R.setPixelRatio(1); R.setSize(W, H, false);
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#2a2622');
    cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 60);

    screenCanvas = document.createElement('canvas'); screenCanvas.width = WALL.w * SCR; screenCanvas.height = WALL.h * SCR;
    screenCtx = screenCanvas.getContext('2d');
    screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = R.capabilities.getMaxAnisotropy();

    // ---- Licht: warmes Hallenlicht, Tageslicht durchs Fenster ----
    scene.add(new THREE.HemisphereLight('#fff1dc', '#4a4038', 1.6));
    const sun = new THREE.DirectionalLight('#fff4e2', 2.2);
    sun.position.set(-4, 6, 5); sun.target.position.set(0, 0.5, -1);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: 1, far: 20 }); sun.shadow.bias = -0.0015;
    scene.add(sun, sun.target);

    // ---- Raum: Betonboden, geflieste Wände, Fenster ----
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mat('#ffffff', { map: floorTex(), roughness: 0.75 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    // gelb-schwarze Sicherheitsmarkierung am Boden
    const stripe = paintTex(512, 32, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#1a1a1a' : '#f2c21b'; c.beginPath(); c.moveTo(i * 32, 32); c.lineTo(i * 32 + 32, 32); c.lineTo(i * 32 + 48, 0); c.lineTo(i * 32 + 16, 0); c.fill(); } }, [4, 1]);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.08), mat('#fff', { map: stripe })); st.rotation.x = -Math.PI / 2; st.position.set(0.8, 0.003, -1.45); st.receiveShadow = true; scene.add(st);
    // Arbeitsmatte unter dem Handwerker
    box(1.3, PODIUM, 0.9, mat('#1d1f22', { roughness: 0.95 }), P.x, PODIUM / 2, P.z);

    const wallPaint = mat('#d8d2c6', { roughness: 0.9 });
    const backWall = box(14, 5, 0.1, wallPaint, 0, 2.5, BACK - 0.05); backWall.castShadow = false;
    const tiles = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.3), mat('#fff', { map: tileTex(), roughness: 0.25 }));
    tiles.position.set(0.8, 0.65, BACK + 0.002); tiles.receiveShadow = true; scene.add(tiles);
    const leftWall = box(0.1, 5, 10, wallPaint, LEFT - 0.05, 2.5, 2.6); leftWall.castShadow = false;
    const ceiling = box(14, 0.1, 10, mat('#5a544c'), 0, 4.2, 2.6); ceiling.castShadow = false;
    // Fenster hinten links (leuchtet)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial({ map: windowTex(), toneMapped: false }));
    win.position.set(-2.2, 2.75, BACK + 0.01); scene.add(win);
    const frameM = mat('#f2f2f2', { roughness: 0.4 });
    for (const [w, h, x, y] of [[1.5, 0.06, -2.2, 3.25], [1.5, 0.08, -2.2, 2.25], [0.06, 1.06, -2.93, 2.75], [0.06, 1.06, -1.47, 2.75], [0.04, 1.0, -2.2, 2.75]]) box(w, h, 0.08, frameM, x, y, BACK + 0.04);

    // ---- Werkbank mit Schraubstock, Lochwand darüber ----
    const wood = mat('#b07a45', { roughness: 0.55 }), steel = mat('#3c5b7a', { roughness: 0.45, metalness: 0.4 });
    const BX = -1.35, BZ = BACK + 0.42;
    box(2.6, 0.06, 0.8, wood, BX, 0.92, BZ); // Platte (Buche)
    box(2.5, 0.78, 0.7, steel, BX, 0.47, BZ - 0.02); // Unterschrank
    for (let k = 0; k < 4; k++) { box(0.56, 0.16, 0.02, mat('#4c6f92', { roughness: 0.4, metalness: 0.4 }), BX - 0.93 + k * 0.62, 0.72, BZ + 0.34); box(0.2, 0.025, 0.03, CHROME(), BX - 0.93 + k * 0.62, 0.72, BZ + 0.36); }
    box(2.5, 0.42, 0.02, mat('#4c6f92', { roughness: 0.4, metalness: 0.4 }), BX, 0.34, BZ + 0.34);
    // Schraubstock
    const vise = mat('#2f5d9a', { roughness: 0.35, metalness: 0.5 });
    box(0.22, 0.12, 0.3, vise, BX + 0.95, 1.01, BZ + 0.2); box(0.24, 0.13, 0.06, vise, BX + 0.95, 1.13, BZ + 0.08); box(0.24, 0.13, 0.06, vise, BX + 0.95, 1.13, BZ + 0.3);
    pipe([BX + 0.95, 1.05, BZ + 0.33], [BX + 0.95, 1.05, BZ + 0.6], 0.012, CHROME()); pipe([BX + 0.85, 1.05, BZ + 0.6], [BX + 1.05, 1.05, BZ + 0.6], 0.01, CHROME());
    pipe([BX + 0.95, 1.13, BZ + 0.19], [BX + 0.4, 1.13, BZ + 0.19], 0.02, COPPER()); // eingespanntes Kupferrohr
    // Fittings und Presszange auf der Bank
    const cu = COPPER();
    for (let k = 0; k < 4; k++) { const el = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.014, 10, 16, Math.PI / 2), cu); el.position.set(BX - 0.8 + k * 0.13, 0.97, BZ + 0.15 + (k % 2) * 0.1); el.rotation.set(-Math.PI / 2, 0, k); el.castShadow = true; scene.add(el); }
    cyl(0.02, 0.12, cu, BX - 0.25, 0.97, BZ + 0.22).rotation.z = Math.PI / 2;
    box(0.36, 0.1, 0.12, mat('#e2412f', { roughness: 0.4 }), BX - 0.15, 1.0, BZ + 0.05); // Akku-Presszange (Koffer)
    box(0.3, 0.2, 0.18, mat('#e8a317', { roughness: 0.5 }), BX + 0.35, 1.05, BZ - 0.05); // Kiste mit Fittings
    // Armaturen auf der Bank: Einhebel-Mischer (wird gerade montiert) und ein Kugelhahn mit rotem Hebel
    { const ch = CHROME(), ax = BX + 1.12, az = BZ + 0.12;
      cyl(0.045, 0.03, ch, ax, 0.965, az);
      cyl(0.028, 0.22, ch, ax, 1.08, az);
      const sp = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 12, 24, Math.PI), ch);
      sp.position.set(ax + 0.09, 1.19, az); sp.castShadow = true; scene.add(sp);
      pipe([ax, 1.2, az], [ax - 0.02, 1.27, az + 0.07], 0.01, ch);
      cyl(0.03, 0.05, ch, ax, 1.205, az);
      pipe([ax - 0.25, 0.975, az + 0.2], [ax - 0.1, 0.975, az + 0.2], 0.022, mat('#d9b04a', { roughness: 0.3, metalness: 0.9 }));
      box(0.12, 0.018, 0.03, mat('#e2412f'), ax - 0.15, 1.01, az + 0.2); }
    // Lochwand
    const peg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), mat('#fff', { map: pegboardTex(), roughness: 0.8 }));
    peg.position.set(BX, 1.72, BACK + 0.03); peg.receiveShadow = true; scene.add(peg);
    box(2.5, 0.05, 0.05, wood, BX, 2.34, BACK + 0.04);
    // Hängelampe über der Werkbank
    for (const x of [BX - 0.5, BX + 0.6]) {
      pipe([x, 4.15, BZ], [x, 2.75, BZ], 0.006, mat('#222'));
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 24, 1, true), mat('#2f7a4a', { side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }));
      shade.position.set(x, 2.68, BZ); scene.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff3d0' })); bulb.position.set(x, 2.6, BZ); scene.add(bulb);
      const pl = new THREE.PointLight('#ffd9a0', 6, 4, 1.6); pl.position.set(x, 2.55, BZ); scene.add(pl); LIVE.lamps.push(pl);
    }

    // ---- Heizungsecke rechts: Gastherme, Leitungen, Heizkörper, Waschbecken mit Armatur ----
    const white = mat('#f4f5f6', { roughness: 0.35 });
    const TX = 2.35;
    box(0.5, 0.75, 0.32, white, TX, 2.25, BACK + 0.17); // Therme
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: boilerTex(), toneMapped: false }));
    disp.position.set(TX, 2.0, BACK + 0.335); scene.add(disp); LIVE.display = disp;
    box(0.5, 0.06, 0.3, mat('#c9ccd0'), TX, 1.85, BACK + 0.16);
    // Vorlauf (rot markiert), Rücklauf (blau), Gas (gelb), Kalt-/Warmwasser – nach unten bzw. zur Seite
    const red = mat('#e2412f'), blue = mat('#1f78d1'), gas = mat('#f2c21b');
    for (const [dx, m] of [[-0.18, cu], [-0.06, cu], [0.06, gas], [0.18, cu]]) pipe([TX + dx, 1.82, BACK + 0.12], [TX + dx, 1.1, BACK + 0.12], 0.016, m);
    cyl(0.022, 0.05, red, TX - 0.18, 1.6, BACK + 0.12); cyl(0.022, 0.05, blue, TX - 0.06, 1.6, BACK + 0.12);
    for (const [dx, m] of [[-0.18, red], [-0.06, blue]]) { const v = box(0.05, 0.05, 0.08, m, TX + dx, 1.4, BACK + 0.17); v.castShadow = true; } // Kugelhähne
    pipeRun([[TX - 0.18, 1.1, BACK + 0.12], [TX - 0.18, 0.9, BACK + 0.12], [3.6, 0.9, BACK + 0.12]], 0.016, cu);
    pipeRun([[TX - 0.06, 1.1, BACK + 0.12], [TX - 0.06, 0.8, BACK + 0.12], [3.6, 0.8, BACK + 0.12]], 0.016, cu);
    // Rohrleitungen oben entlang der Wand
    pipeRun([[LEFT + 0.05, 3.55, BACK + 0.1], [TX - 0.3, 3.55, BACK + 0.1], [TX - 0.3, 2.62, BACK + 0.1], [TX - 0.18, 2.62, BACK + 0.1]], 0.022, cu);
    pipeRun([[LEFT + 0.05, 3.7, BACK + 0.1], [TX + 0.18, 3.7, BACK + 0.1], [TX + 0.18, 2.62, BACK + 0.1]], 0.022, cu);
    for (let x = -2.8; x < 2.2; x += 0.9) for (const y of [3.55, 3.7]) box(0.04, 0.06, 0.1, mat('#8a8f96', { metalness: 0.6, roughness: 0.4 }), x, y, BACK + 0.05); // Rohrschellen
    // Heizkörper (Röhrenradiator) an der linken Wand
    for (let k = 0; k < 14; k++) cyl(0.025, 0.6, white, LEFT + 0.12, 0.55, 0.0 + k * 0.07, null, 12);
    box(0.08, 0.05, 1.0, white, LEFT + 0.12, 0.87, 0.45); box(0.08, 0.05, 1.0, white, LEFT + 0.12, 0.23, 0.45);
    cyl(0.03, 0.08, white, LEFT + 0.12, 0.93, 1.0); // Thermostatkopf
    // Waschbecken mit Einhebel-Mischer (Armatur)
    const WX = 1.9;
    const basin = box(0.55, 0.16, 0.42, white, WX, 0.86, BACK + 0.23);
    box(0.47, 0.02, 0.34, mat('#dfe3e7', { roughness: 0.15 }), WX, 0.945, BACK + 0.24);
    const chrome = CHROME();
    cyl(0.025, 0.14, chrome, WX, 1.02, BACK + 0.1);
    const spout = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 10, 20, Math.PI), chrome);
    spout.position.set(WX, 1.09, BACK + 0.18); spout.rotation.y = Math.PI / 2; spout.castShadow = true; scene.add(spout);
    pipe([WX, 1.1, BACK + 0.1], [WX, 1.12, BACK + 0.02], 0.012, chrome);
    pipe([WX, 1.1, BACK + 0.1], [WX - 0.02, 1.18, BACK + 0.03], 0.008, chrome); // Hebel
    cyl(0.018, 0.3, chrome, WX, 0.63, BACK + 0.18); // Siphon
    for (const dx of [-0.12, 0.12]) { box(0.04, 0.04, 0.05, chrome, WX + dx, 0.55, BACK + 0.04); } // Eckventile

    // ---- Regal mit Material, Rohre auf dem Boden, Werkzeugkoffer ----
    const shelfM = mat('#3d6fa8', { roughness: 0.5, metalness: 0.4 });
    for (const z of [-1.4, 0.2]) for (const x of [LEFT + 0.15, LEFT + 0.65]) box(0.04, 2.2, 0.04, shelfM, x, 1.1, z);
    for (const y of [0.3, 0.95, 1.6, 2.15]) box(0.55, 0.03, 1.65, mat('#9a9fa6', { metalness: 0.5 }), LEFT + 0.4, y, -0.6);
    const boxCols = ['#c88f52', '#e8a317', '#c88f52', '#1f78d1', '#c88f52', '#e2412f'];
    for (let k = 0; k < 9; k++) box(0.38, 0.22 + rnd(k, 3) * 0.15, 0.32, mat(boxCols[k % 6], { roughness: 0.85 }), LEFT + 0.4, [0.3, 0.95, 1.6][k % 3] + 0.14 + rnd(k, 3) * 0.07, -1.2 + Math.floor(k / 3) * 0.5);
    // Kupferrohre (Stangen) liegen im Regal
    for (let k = 0; k < 6; k++) pipe([LEFT + 0.25 + k * 0.05, 2.19, -1.45], [LEFT + 0.25 + k * 0.05, 2.19, 0.25], 0.012, cu);
    // Werkzeugkoffer + Eimer
    box(0.5, 0.28, 0.28, mat('#e2412f', { roughness: 0.45 }), -2.4, 0.14, 0.4); box(0.3, 0.03, 0.04, mat('#222'), -2.4, 0.3, 0.4);
    cyl(0.16, 0.32, mat('#1f78d1', { roughness: 0.5 }), 2.3, 0.16, -1.1, null, 24);

    // Bildschirm mit der App
    const wl = buildWall(); wl.g.position.set(WALLPOS.x, WALLPOS.y, WALLPOS.z); wl.g.rotation.y = WALLPOS.ry;
    scene.add(wl.g); LIVE.walls.push(wl);
  }

  // ---------- Kamera: feste Einstellungen je Wetterlage, harter Schnitt auf dem Taktstrich ----------
  const V = (x, y, z) => ({ x, y, z });
  const SHOTS = [
    { t: 0, ease: 'outCubic', dur: T(1, 3), from: [V(0.2, 4.6, 11.5), V(0.2, 1.2, 0)], to: [V(-0.15, 1.5, 6.3), V(0.1, 1.55, 0)] },
    { t: T(2), from: [V(-1.0, 1.55, 6.1), V(0.2, 1.5, 0)], to: [V(-0.9, 1.45, 5.8), V(0.15, 1.4, 0)] },
    { t: T(4), from: [V(-0.75, 2.3, 6.0), V(0.15, 1.35, 0)], to: [V(-0.6, 2.15, 5.9), V(0.15, 1.35, 0)] },
    { t: T(6), from: [V(-0.05, 0.8, 6.5), V(0.1, 1.7, 0)], to: [V(-0.05, 0.9, 6.2), V(0.15, 1.65, 0)] },
    { t: T(8), from: [V(-0.9, 1.45, 5.8), V(0.15, 1.4, 0)], to: [V(-1.0, 1.55, 6.1), V(0.2, 1.5, 0)] },
    { t: T(10), from: [V(-0.15, 1.5, 6.3), V(0.1, 1.55, 0)], to: [V(-0.6, 2.15, 5.9), V(0.15, 1.35, 0)] },
    { t: T(12), ease: 'inOutCubic', from: [V(-0.9, 1.45, 5.8), V(0.15, 1.4, 0)], to: [V(-0.15, 2.4, 7.9), V(0.2, 1.95, 0)] },
  ];
  function camAt(t) {
    let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t) i = k;
    const sh = SHOTS[i], end = sh.dur ? sh.t + sh.dur : (SHOTS[i + 1] ? SHOTS[i + 1].t : S.DURATION);
    const u = ease[sh.ease || 'inOutQuad'](clamp((t - sh.t) / (end - sh.t)));
    const L = (a, b) => V(lerp(a.x, b.x, u), lerp(a.y, b.y, u), lerp(a.z, b.z, u));
    const pos = L(sh.from[0], sh.to[0]), look = L(sh.from[1], sh.to[1]);
    // leichtes Handkamera-Schweben
    pos.x += 0.008 * U.noise1(t * 0.25, 1); pos.y += 0.006 * U.noise1(t * 0.2, 2);
    return { pos, look };
  }

  // ---------- Bildschirm-Inhalt (2D-Canvas → Textur) ----------
  function paintScreen(t) {
    const ctx = screenCtx;
    ctx.save(); ctx.setTransform(SCR, 0, 0, SCR, 0, 0);
    ctx.fillStyle = '#05080d'; ctx.fillRect(0, 0, WALL.w, WALL.h);
    const cur = screenAt(t);
    if (t < T(12)) {
      drawShot(ctx, cur.img, t, cur.t);
      const since = t - cur.t;
      if (cur.t > 0 && since < 0.22) {
        const p = since / 0.22;
        ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - p)})`; ctx.fillRect(0, 0, WALL.w, WALL.h);
        ctx.fillStyle = 'rgba(31,120,209,0.9)'; ctx.fillRect(WALL.w * p - 40, 0, 40, WALL.h);
      }
      weatherFX(ctx, t);
      badge(ctx, t, 470, 135, 0.82);
    } else outroWall(ctx, t);
    ctx.globalAlpha = 0.05; ctx.fillStyle = '#000';
    for (let y = 0; y < WALL.h; y += 6) ctx.fillRect(0, y, WALL.w, 2);
    ctx.restore();
    screenTex.needsUpdate = true;
  }

  function render3D(t) {
    const on = ease.outCubic(clamp((t - ev.jingle) / 0.5));
    for (const l of LIVE.lamps) l.intensity = 6 * (0.35 + 0.65 * on);
    // Bildschirm schaltet sich beim Jingle ein
    const wp = ease.outBack(clamp((t - ev.jingle - 0.15) / 0.5), 1.1);
    for (const w of LIVE.walls) w.inner.scale.setScalar(Math.max(0.001, wp));
    if (wp > 0) paintScreen(t);
    const c = camAt(t);
    cam.position.set(c.pos.x, c.pos.y, c.pos.z); cam.lookAt(c.look.x, c.look.y, c.look.z); cam.updateMatrixWorld();
    R.render(scene, cam);
  }

  // Weltpunkt → Bildpunkt
  function toScreen(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(cam);
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H };
  }

  // Gestenwechsel weich machen: wann hat sich die Armhaltung zuletzt geändert, und von welcher?
  const MOVE = 0.6; // Sekunden für einen Armwechsel
  const armKey = (a) => (a.crossArms ? 'X' : '') + (a.gesture || '-');
  function armBlend(t) {
    const k = armKey(acting(t));
    for (let i = 1; i <= Math.ceil(MOVE * 30); i++) {
      const tp = t - i / 30; if (tp < 0) break;
      if (armKey(acting(tp)) !== k) {
        let lo = tp, hi = tp + 1 / 30; // genauen Wechselzeitpunkt suchen
        for (let j = 0; j < 14; j++) { const mid = (lo + hi) / 2; if (armKey(acting(mid)) === k) hi = mid; else lo = mid; }
        const pa = acting(lo);
        return { from: { gesture: pa.gesture, crossArms: pa.crossArms }, mix: (t - hi) / MOVE };
      }
    }
    return { from: null, mix: 1 };
  }

  // ---------- Moderator (2D-Figur an ihrer 3D-Position) ----------
  function presenter(ctx, t) {
    const a = acting(t);
    const mo = mouthAt(t);
    const wk = walkAt(t, P.x);
    const wx = wk.x;
    const feet = toScreen(wx, PODIUM, P.z), head = toScreen(wx, PODIUM + 1.8, P.z);
    const s = (feet.y - head.y) / FIG_H;
    const bl = armBlend(t);
    const y = feet.y - wk.bob * 7 * s;
    const opts = {
      t, x: feet.x, y, s, pose: 'stand', from: bl.from, mix: bl.mix, walk: wk.walk, walkAmt: wk.amt, style: HANDWERKER, seed: 300,
      gesture: a.gesture, crossArms: a.crossArms, look: a.look, lookY: a.lookY || 0,
      eyes: a.eyes, brows: a.brows, blink: (t % 3.7) < 0.12 ? 1 : 0,
      mouth: mo.talking ? mo : a.mouthIdle, headRot: 0.015 * Math.sin(t * 0.9),
    };
    globalThis.Handwerker.draw(ctx, opts);
  }

  // ---------- Bild ----------
  Studio.film({
    async init() {
      THREE = await import('./vendor/three.module.min.js');
      for (const n of NAMES) IMGS[n] = await Studio.loadImage(`assets/${n}.png`);
      icon = await Studio.loadImage('assets/icon.png');
      VOX = await Studio.loadJSON('out/voice.json');
      if (VOX && VOX.lines && VOX.lines.length) SUBS = Subs.fromVoice(VOX, { maxWords: 7, hold: 0.3 });
      build3D();
    },
    draw(ctx, t) {
      render3D(t);
      ctx.drawImage(glCanvas, 0, 0, W, H);
      presenter(ctx, t);
      lowerThird(ctx, t);
      stationBug(ctx, t);
      Subs.draw(ctx, t, SUBS, { style: 'box', size: 54, y: 1462, maxW: SAFE.w * 0.98 });
    },
    post: { paper: 0, vignette: 0.35, grain: 0.03 },
    fadeOut: 0.8,
  });
})();
