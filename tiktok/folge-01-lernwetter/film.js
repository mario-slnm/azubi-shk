// DER FILM (9:16) — Wetterstudio: Handwerker links, Videowand rechts versetzt dahinter, darauf die echte App.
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

  // Auftritt: er läuft von links ins Bild bis zu seinem Platz und bremst weich ab (Schritt ≈ 0,6 m ≈ 345 px)
  const WALK = { t0: 0.05, t1: 1.9, from: -320, stride: 690 };
  function walkAt(t, to) {
    const u = clamp((t - WALK.t0) / (WALK.t1 - WALK.t0));
    const k = Math.sin(u * Math.PI / 2);
    const x = lerp(WALK.from, to, k), dist = Math.abs(x - WALK.from), speed = Math.cos(u * Math.PI / 2);
    const amt = u >= 1 ? 0 : clamp(speed * 1.6), walk = (dist / WALK.stride) * Math.PI * 2;
    return { x, walk, amt, bob: Math.abs(Math.sin(walk)) * amt };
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

  // ---------- Studio ----------
  function studio(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1220'); g.addColorStop(0.55, C.navy2); g.addColorStop(1, '#09111d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Lichtkegel von oben
    const on = ease.outCubic(clamp((t - ev.jingle) / 0.5));
    for (const [x, col] of [[250, 'rgba(120,180,255,'], [820, 'rgba(255,170,140,']]) {
      ctx.save(); ctx.globalAlpha = 0.16 * on;
      const lg = ctx.createLinearGradient(0, 0, 0, 1700);
      lg.addColorStop(0, col + '1)'); lg.addColorStop(1, col + '0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - 60, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x + 360, 1700); ctx.lineTo(x - 360, 1700); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // LED-Leisten an der Rückwand, pulsieren auf dem Schlag
    const beat = t >= T(2) && t < T(14) ? pulse(t, Math.floor(clock.beatPos(t)) * BEAT + clock.OFFSET, 6) : 0;
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 125, col = i % 3 === 1 ? C.red : C.blue;
      ctx.save(); ctx.globalAlpha = (0.22 + 0.25 * beat) * on; ctx.fillStyle = col;
      ctx.fillRect(x, 230, 6, 1330); ctx.restore();
    }
    // Boden mit Spiegelung
    const fy = 1560;
    const fg = ctx.createLinearGradient(0, fy, 0, H);
    fg.addColorStop(0, '#1d3352'); fg.addColorStop(1, '#070d17');
    ctx.fillStyle = fg; ctx.fillRect(0, fy, W, H - fy);
    ctx.strokeStyle = 'rgba(140,190,255,0.25)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
    ctx.save(); ctx.globalAlpha = 0.12; ctx.strokeStyle = '#8fb8ff'; ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 70, fy); ctx.lineTo(W / 2 + i * 260, H); ctx.stroke(); }
    ctx.restore();
  }

  // ---------- Videowand (versetzt, leicht schräg zum Moderator gedreht) ----------
  const WALL = { x: 400, y: 330, w: 600, h: 1000 };
  function wallTransform(ctx) { ctx.translate(WALL.x, WALL.y); ctx.transform(1, -0.035, 0, 1, 0, 0); }

  function drawShot(ctx, name, t, t0) {
    const img = IMGS[name]; if (!img) return;
    const w = WALL.w, h = WALL.h;
    const sc = w / img.width, ih = img.height * sc;
    // langsames Scrollen innerhalb eines Bildes
    const u = clamp((t - t0) / (2 * S.BAR));
    const off = (ih - h) * ease.inOutQuad(u);
    ctx.drawImage(img, 0, off / sc, img.width, h / sc, 0, 0, w, h);
  }

  function wall(ctx, t) {
    const on = ease.outBack(clamp((t - ev.jingle - 0.15) / 0.5), 1.1);
    if (on <= 0) return;
    ctx.save(); wallTransform(ctx);
    ctx.translate(WALL.w / 2, WALL.h / 2); ctx.scale(on, on); ctx.translate(-WALL.w / 2, -WALL.h / 2);
    // Rahmen + Leuchten
    ctx.save(); ctx.shadowColor = 'rgba(80,160,255,0.55)'; ctx.shadowBlur = 60;
    ctx.fillStyle = '#05080d'; ctx.beginPath(); ctx.roundRect(-18, -18, WALL.w + 36, WALL.h + 36, 26); ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, WALL.w, WALL.h, 12); ctx.clip();
    const cur = screenAt(t);
    if (t < T(12)) {
      drawShot(ctx, cur.img, t, cur.t);
      // Wechsel: kurzer heller Wisch auf dem Taktstrich
      const since = t - cur.t;
      if (cur.t > 0 && since < 0.22) {
        const p = since / 0.22;
        ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - p)})`; ctx.fillRect(0, 0, WALL.w, WALL.h);
        ctx.fillStyle = 'rgba(31,120,209,0.9)'; ctx.fillRect(WALL.w * p - 40, 0, 40, WALL.h);
      }
      weatherFX(ctx, t);
    } else outroWall(ctx, t);
    // Scanlines für den "Bildschirm"-Look
    ctx.globalAlpha = 0.06; ctx.fillStyle = '#000';
    for (let y = 0; y < WALL.h; y += 6) ctx.fillRect(0, y, WALL.w, 2);
    ctx.restore();
    ctx.restore();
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
  function badge(ctx, t) {
    const sec = S.sectionAt(t);
    if (sec === 'intro' || sec === 'outro') return;
    const t0 = S.S[sec][0];
    const p = ease.outBack(clamp((t - t0) / 0.35), 1.8);
    const bx = 865, by = 360;
    ctx.save(); ctx.translate(bx, by); ctx.scale(p, p);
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

  // ---------- Moderator ----------
  function presenter(ctx, t) {
    const a = acting(t);
    const mo = mouthAt(t);
    const wk = walkAt(t, 265);
    const y = 1700 - wk.bob * 7 * 2.1;
    const bl = armBlend(t);
    globalThis.Handwerker.draw(ctx, {
      t, x: wk.x, y, s: 2.1, pose: 'stand', from: bl.from, mix: bl.mix, walk: wk.walk, walkAmt: wk.amt, style: HANDWERKER, seed: 300,
      gesture: a.gesture, crossArms: a.crossArms, look: a.look, lookY: a.lookY || 0,
      eyes: a.eyes, brows: a.brows, blink: (t % 3.7) < 0.12 ? 1 : 0,
      mouth: mo.talking ? mo : a.mouthIdle, headRot: 0.015 * Math.sin(t * 0.9),
    });
  }

  // ---------- Bild ----------
  Studio.film({
    async init() {
      for (const n of NAMES) IMGS[n] = await Studio.loadImage(`assets/${n}.png`);
      icon = await Studio.loadImage('assets/icon.png');
      VOX = await Studio.loadJSON('out/voice.json');
      if (VOX && VOX.lines && VOX.lines.length) SUBS = Subs.fromVoice(VOX, { maxWords: 7, hold: 0.3 });
    },
    draw(ctx, t) {
      studio(ctx, t);
      wall(ctx, t);
      badge(ctx, t);
      presenter(ctx, t);
      lowerThird(ctx, t);
      stationBug(ctx, t);
      Subs.draw(ctx, t, SUBS, { style: 'box', size: 54, y: 1462, maxW: SAFE.w * 0.98 });
    },
    post: { paper: 0, vignette: 0.35, grain: 0.03 },
    fadeOut: 0.8,
  });
})();
