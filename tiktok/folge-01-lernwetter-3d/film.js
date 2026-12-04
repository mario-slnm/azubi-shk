// DER FILM 3D (9:16) — echtes 3D-Studio (three.js): spiegelnder Boden, gebogene Rückwand mit LED-Leisten,
// Scheinwerfer mit Lichtkegeln, Videowand als 3D-Objekt mit der echten App, Kamerafahrten wie im TV.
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
    headwear: 'cap', headwearColor: C.red,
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

  // Gestik je Abschnitt: auf jede neue Wetterlage zeigt er zur Wand
  function acting(t) {
    const a = { gesture: null, look: 0.15, eyes: 'normal', brows: 'neutral', crossArms: false, mouthIdle: 'smile' };
    const sec = S.sectionAt(t);
    const inSec = (n, b0, b1) => t >= T(n, b0) && t < T(n, b1);
    if (t < T(1)) { a.gesture = 'wave'; a.eyes = 'happy'; }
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
  const LIVE = { leds: [], ring: [], walls: [], cones: [], cove: [], spots: [] };
  const P = { x: -0.55, z: 1.25 }; // Standpunkt des Moderators (Meter)
  const PODIUM = 0.08;
  const FIG_H = 496; // Höhe der 2D-Figur in ihren Einheiten (≈ 1,80 m)
  const WALLPOS = { x: 0.8, y: 1.72, z: -0.75, ry: -0.32, w: 1.5, h: 2.5 };

  function gradTex(stops, w = 4, h = 256, radial = false) {
    const c = document.createElement('canvas'); c.width = radial ? 256 : w; c.height = h;
    const g = c.getContext('2d');
    const gr = radial ? g.createRadialGradient(128, 128, 0, 128, 128, 128) : g.createLinearGradient(0, 0, 0, h);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }

  // Videowand: Bildschirm + Rahmen + Standfuß + Glühen. Zweimal gebaut: echt und als Spiegelung im Boden.
  function buildWall() {
    const g = new THREE.Group();
    const inner = new THREE.Group(); g.add(inner);
    const { w, h } = WALLPOS;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.1, h * 1.7),
      new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(70,150,255,0.55)'], [1, 'rgba(70,150,255,0)']], 0, 256, true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.z = -0.12; inner.add(glow);
    const metal = new THREE.MeshStandardMaterial({ color: '#0b0f16', roughness: 0.35, metalness: 0.8 });
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.12), metal);
    bezel.position.z = -0.065; inner.add(bezel);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.025, 0.13), new THREE.MeshBasicMaterial({ color: '#4fa3ff' }));
    edge.position.set(0, -h / 2 - 0.07, -0.06); inner.add(edge);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
    scr.position.z = 0.002; inner.add(scr);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, WALLPOS.y - h / 2, 0.16), metal);
    foot.position.set(0, -(WALLPOS.y - h / 2) / 2 - h / 2, -0.12); g.add(foot);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.5), metal);
    base.position.set(0, -WALLPOS.y + 0.025, -0.12); g.add(base);
    return { g, inner, edge };
  }

  function buildPodium() {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, PODIUM, 48), new THREE.MeshStandardMaterial({ color: '#16243a', roughness: 0.3, metalness: 0.5 }));
    top.position.y = PODIUM / 2; g.add(top);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.645, 0.014, 8, 64), new THREE.MeshBasicMaterial({ color: '#4fa3ff' }));
    ring.rotation.x = Math.PI / 2; ring.position.y = PODIUM * 0.6; g.add(ring);
    g.position.set(P.x, 0, P.z);
    return { g, ring };
  }

  function buildLEDs() {
    // gebogene Rückwand: Kreisbogen um (0, 4.6), Radius 7 → Rückseite bei z ≈ -2.4
    const g = new THREE.Group(), leds = [];
    const RAD = 6.95, CZ = 4.6;
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + (i - 6) * 0.13;
      const red = i % 4 === 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.6, 0.03), new THREE.MeshBasicMaterial({ color: red ? '#e2412f' : '#2f8cff' }));
      m.position.set(RAD * Math.sin(a), 2.0, CZ + RAD * Math.cos(a)); m.rotation.y = a;
      g.add(m); leds.push({ m, red, i });
    }
    const cove = new THREE.Mesh(new THREE.TorusGeometry(RAD, 0.025, 6, 96, 1.9), new THREE.MeshBasicMaterial({ color: '#2f8cff' }));
    cove.rotation.x = Math.PI / 2; cove.rotation.z = Math.PI / 2 - 0.95; cove.position.set(0, 0.06, CZ);
    g.add(cove);
    return { g, leds, cove };
  }

  function build3D() {
    glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
    R = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
    R.setPixelRatio(1); R.setSize(W, H, false);
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.5;
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#070d18');
    scene.fog = new THREE.Fog('#070d18', 7, 16);
    cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 60);

    screenCanvas = document.createElement('canvas'); screenCanvas.width = WALL.w * SCR; screenCanvas.height = WALL.h * SCR;
    screenCtx = screenCanvas.getContext('2d');
    screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = R.capabilities.getMaxAnisotropy();

    // Licht
    scene.add(new THREE.HemisphereLight('#8fb0e0', '#16202e', 2.2));
    for (const [x, col, ang] of [[-2.2, '#7fb4ff', 0.33], [2.4, '#ffb08a', 0.3], [P.x, '#ffffff', 0.22]]) {
      const s = new THREE.SpotLight(col, 0, 0, ang, 0.6, 1.2);
      s.position.set(x, 4.6, x === P.x ? P.z + 0.6 : 0.6);
      s.target.position.set(x === P.x ? P.x : x * 0.6, 0, x === P.x ? P.z : 0.2);
      scene.add(s, s.target); LIVE.spots.push({ s, base: x === P.x ? 420 : 300 });
    }

    // Boden: dunkel, glänzend, halbtransparent → darunter liegt die gespiegelte Welt
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#0e1d33', roughness: 0.28, metalness: 0.35, transparent: true, opacity: 0.91 }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    // Bodenfugen
    const lines = new THREE.Group();
    const lm = new THREE.MeshBasicMaterial({ color: '#29507f', transparent: true, opacity: 0.35 });
    for (let i = -8; i <= 8; i++) {
      const a = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 16), lm); a.rotation.x = -Math.PI / 2; a.position.set(i * 0.8, 0.002, 2); lines.add(a);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.012), lm); b.rotation.x = -Math.PI / 2; b.position.set(0, 0.002, -2 + (i + 8) * 0.8); lines.add(b);
    }
    scene.add(lines);

    // Rückwand (gebogen) + Decke mit Traversen
    const back = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 7, 96, 1, true, Math.PI - 1.0, 2.0),
      new THREE.MeshStandardMaterial({ color: '#1d3557', roughness: 0.8, metalness: 0.1, side: THREE.BackSide }));
    back.position.set(0, 3.5, 4.6); scene.add(back);
    const truss = new THREE.MeshStandardMaterial({ color: '#1a1f27', roughness: 0.5, metalness: 0.7 });
    for (const z of [-0.2, 2.4]) { const tb = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 0.12), truss); tb.position.set(0, 4.75, z); scene.add(tb); }
    for (const x of [-2.2, 2.4, P.x]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.32, 16), truss);
      can.position.set(x, 4.55, x === P.x ? P.z + 0.6 : 0.6); scene.add(can);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: '#fff6e0' }));
      lens.rotation.x = Math.PI / 2; lens.position.set(x, 4.385, can.position.z); scene.add(lens);
    }

    // Lichtkegel (sichtbarer Dunst)
    const coneTex = gradTex([[0, 'rgba(255,255,255,1)'], [0.7, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]);
    for (const [x, col, tx, tz, z] of [[-2.2, '#6ea8ff', -1.4, 0.4, 0.6], [2.4, '#ffaa80', 1.6, 0.4, 0.6]]) {
      const hgt = 4.6;
      const geo = new THREE.ConeGeometry(1.5, hgt, 40, 1, true); geo.translate(0, -hgt / 2, 0);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, map: coneTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(x, 4.5, z); m.lookAt(tx, 0, tz); m.rotateX(-Math.PI / 2);
      scene.add(m); LIVE.cones.push(m);
    }

    // Spiegelwelt (unter dem Boden, gespiegelt) + echte Welt
    const mirror = new THREE.Group(); mirror.scale.y = -1; scene.add(mirror);
    for (const parent of [scene, mirror]) {
      const wl = buildWall(); wl.g.position.set(WALLPOS.x, WALLPOS.y, WALLPOS.z); wl.g.rotation.y = WALLPOS.ry;
      parent.add(wl.g); LIVE.walls.push(wl);
      const pd = buildPodium(); parent.add(pd.g); LIVE.ring.push(pd.ring);
      const ld = buildLEDs(); parent.add(ld.g); LIVE.leds.push(...ld.leds); LIVE.cove.push(ld.cove);
    }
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
    const beat = t >= T(2) && t < T(14) ? pulse(t, Math.floor(clock.beatPos(t)) * BEAT + clock.OFFSET, 6) : 0;
    const sec = S.sectionAt(t);
    const tint = { intro: '#2f8cff', heizung: '#ff5a3c', sanitaer: '#2f8cff', klima: '#5fe3e3', bauteile: '#8b6bff', offline: '#ffb52e', outro: '#ffb52e' }[sec];
    for (const l of LIVE.leds) {
      const wave = 0.5 + 0.5 * Math.sin(t * 2.2 - l.i * 0.5);
      const k = on * (0.25 + 0.35 * wave + 0.6 * beat);
      l.m.material.color.set(l.red ? '#e2412f' : tint).multiplyScalar(k);
    }
    for (const c of LIVE.cove) c.material.color.set(tint).multiplyScalar(on * (0.6 + 0.6 * beat));
    for (const r of LIVE.ring) r.material.color.set(tint).multiplyScalar(on * (0.8 + 1.2 * beat));
    for (const s of LIVE.spots) s.s.intensity = s.base * on;
    for (const c of LIVE.cones) c.material.opacity = 0.09 * on;
    // Videowand fährt beim Jingle auf
    const wp = ease.outBack(clamp((t - ev.jingle - 0.15) / 0.5), 1.1);
    for (const w of LIVE.walls) { w.inner.scale.setScalar(Math.max(0.001, wp)); w.edge.material.color.set(tint).multiplyScalar(0.7 + 0.8 * beat); }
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
  const MOVE = 0.5; // Sekunden für einen Armwechsel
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
    const enter = ease.outCubic(clamp((t - 0.1) / 0.7));
    const wx = lerp(-3.4, P.x, enter);
    const feet = toScreen(wx, PODIUM, P.z), head = toScreen(wx, PODIUM + 1.8, P.z);
    const s = (feet.y - head.y) / FIG_H;
    const bl = armBlend(t);
    const y = feet.y;
    const opts = {
      t, x: feet.x, y, s, pose: 'stand', from: bl.from, mix: bl.mix, style: HANDWERKER, seed: 300,
      gesture: a.gesture, crossArms: a.crossArms, look: a.look, lookY: a.lookY || 0,
      eyes: a.eyes, brows: a.brows, blink: (t % 3.7) < 0.12 ? 1 : 0,
      mouth: mo.talking ? mo : a.mouthIdle, headRot: 0.015 * Math.sin(t * 0.9),
    };
    // Spiegelung im glänzenden Boden
    const fl = toScreen(wx, 0, P.z);
    ctx.save(); ctx.globalAlpha = 0.16;
    ctx.translate(0, 2 * fl.y); ctx.scale(1, -1);
    globalThis.Handwerker.draw(ctx, { ...opts, y: feet.y });
    ctx.restore();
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
