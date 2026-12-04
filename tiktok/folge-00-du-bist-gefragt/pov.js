// POV-EINSCHNITTE — Folge 00: „Du kannst sie überall nutzen: auf dem Klo, im Keller oder im Flugzeug.“
// Blick von oben aufs eigene Handy in den eigenen Händen (blaue Arbeitshemd-Ärmel), das Handy zeigt die App.
// Jeder Ort ist eine 2D-Zeichnung im Vollbild; alles ist eine reine Funktion von t.
//   POV.draw(ctx, t, clip, t0, t1, img)  clip = { place, label }, t0/t1 = Anfang/Ende des Einschnitts
(function () {
  const U = globalThis.U, G = globalThis.G;
  const { clamp, lerp, ease, noise1 } = U;
  const W = G.W, H = G.H, SAFE = G.SAFE;
  const F = 'Inter';
  const SKIN = '#E2A97E', SKIN_D = '#c98c62', SKIN_L = '#efc19c', SLEEVE = '#1f5fa8', SLEEVE_D = '#16477f', PANTS = '#39414d';

  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const vgrad = (ctx, y0, y1, stops) => { const g = ctx.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; };
  const rgrad = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); for (const [o, c] of stops) g.addColorStop(o, c); return g; };

  // ---------- Orte ----------
  function klo(ctx, t) {
    // Wandfliesen oben, Bodenfliesen unten (Blick schräg nach unten)
    ctx.fillStyle = '#e9eef1'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c9d3d9'; ctx.lineWidth = 4;
    for (let x = -40; x < W; x += 150) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 900); ctx.stroke(); }
    for (let y = 0; y < 900; y += 150) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // Fliesenspiegel-Kante und Boden in Perspektive
    ctx.fillStyle = vgrad(ctx, 900, H, [[0, '#9fb1bd'], [1, '#7c8f9c']]); ctx.fillRect(0, 900, W, H - 900);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 120, 900); ctx.lineTo(W / 2 + i * 420, H); ctx.stroke(); }
    for (const y of [960, 1060, 1210, 1430, 1750]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.fillStyle = '#d7dfe4'; ctx.fillRect(0, 880, W, 22);
    // Toilettenpapierhalter rechts an der Wand
    ctx.save(); ctx.translate(930, 640);
    ctx.fillStyle = '#b9c2c8'; rr(ctx, -110, -14, 220, 26, 12); ctx.fill();
    ctx.fillStyle = '#fbfbf7'; rr(ctx, -90, -4, 180, 120, 26); ctx.fill();
    ctx.fillStyle = '#ecece4'; ctx.fillRect(-60, 70, 120, 120);
    ctx.strokeStyle = '#dcdcd2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-60, 130); ctx.lineTo(60, 130); ctx.stroke();
    ctx.restore();
    // Spülkasten-Drücker links
    ctx.save(); ctx.translate(120, 380);
    ctx.fillStyle = '#ffffff'; rr(ctx, -90, -60, 180, 120, 18); ctx.fill();
    ctx.strokeStyle = '#cfd8de'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#e6ecef'; rr(ctx, -70, -40, 80, 80, 12); ctx.fill(); rr(ctx, 16, -40, 54, 80, 12); ctx.fill();
    ctx.restore();
    // eigene Knie in Arbeitshose (unten links/rechts) und heruntergelassene Hose ganz unten
    ctx.fillStyle = 'rgba(255,248,230,0.12)'; ctx.fillRect(0, 0, W, H);
  }

  function keller(ctx, t) {
    // Beton und Ziegel, dunkel, eine nackte Glühbirne
    ctx.fillStyle = '#3a3633'; ctx.fillRect(0, 0, W, H);
    for (let r = 0; r < 14; r++) for (let c = -1; c < 8; c++) {
      const x = c * 170 + (r % 2) * 85, y = r * 72;
      const k = U.hash(r, c, 7);
      ctx.fillStyle = `rgb(${110 + k * 30 | 0},${62 + k * 18 | 0},${48 + k * 12 | 0})`;
      rr(ctx, x + 4, y + 4, 162, 64, 6); ctx.fill();
    }
    // Boden
    ctx.fillStyle = vgrad(ctx, 1000, H, [[0, '#55504b'], [1, '#2f2c29']]); ctx.fillRect(0, 1000, W, H - 1000);
    // Kupferrohre waagrecht an der Wand
    for (const [y, d] of [[170, 30], [240, 22]]) {
      ctx.fillStyle = vgrad(ctx, y - d / 2, y + d / 2, [[0, '#f2a46b'], [0.4, '#c8743d'], [1, '#7a4220']]);
      ctx.fillRect(0, y - d / 2, W, d);
      for (const x of [140, 520, 900]) { ctx.fillStyle = '#9a9a9a'; ctx.fillRect(x, y - d / 2 - 6, 18, d + 12); }
    }
    // Gas-Brennwertkessel links
    ctx.save(); ctx.translate(40, 330);
    ctx.fillStyle = '#e8e8e4'; rr(ctx, 0, 0, 300, 470, 18); ctx.fill();
    ctx.fillStyle = '#cfd0cc'; ctx.fillRect(0, 400, 300, 70);
    ctx.fillStyle = '#1c2a36'; rr(ctx, 90, 120, 120, 70, 10); ctx.fill();
    ctx.fillStyle = '#4fd18a'; G.text(ctx, '1,8 bar', 150, 168, { size: 28, fam: F, weight: 800, color: '#4fd18a', align: 'center', boil: 0 });
    ctx.fillStyle = '#c8743d'; for (const x of [60, 120, 180, 240]) ctx.fillRect(x, 470, 16, 120);
    ctx.restore();
    // Glühbirne oben rechts mit Lichtkegel
    const fl = 0.92 + 0.08 * noise1(t * 9, 4);
    ctx.save();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(840, 0); ctx.lineTo(840, 260); ctx.stroke();
    ctx.fillStyle = rgrad(ctx, 840, 300, 0, 700, [[0, `rgba(255,214,140,${0.55 * fl})`], [0.3, `rgba(255,190,110,${0.18 * fl})`], [1, 'rgba(0,0,0,0)']]);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff3c9'; ctx.beginPath(); ctx.arc(840, 300, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b6b6b'; ctx.fillRect(822, 250, 36, 26);
    ctx.restore();
    // Staub im Licht
    for (let i = 0; i < 26; i++) {
      const x = (U.hash(i, 1) * W + t * 20 * (U.hash(i, 2) - 0.5)) % W, y = (U.hash(i, 3) * 900 + t * 14) % 900;
      ctx.fillStyle = `rgba(255,230,180,${0.25 * U.hash(i, 4)})`; ctx.beginPath(); ctx.arc(x, y, 2 + 3 * U.hash(i, 5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(10,8,6,0.28)'; ctx.fillRect(0, 0, W, H);
  }

  function flugzeug(ctx, t) {
    // Kabine: Seitenwand mit ovalem Fenster links, Vordersitz mit Klapptisch
    ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#d9dde2'], [1, '#b8bec6']]); ctx.fillRect(0, 0, W, H);
    // Fenster
    ctx.save(); ctx.translate(170, 520);
    ctx.fillStyle = '#c3c9d0'; ctx.beginPath(); ctx.ellipse(0, 0, 170, 250, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 130, 205, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = vgrad(ctx, -205, 205, [[0, '#4d9be6'], [0.6, '#a8d4f7'], [1, '#eaf5ff']]); ctx.fillRect(-140, -210, 280, 420);
    const drift = (t * 60) % 300;
    for (let i = 0; i < 5; i++) {
      const cx = -180 + ((i * 130 + drift) % 420), cy = 40 + i * 30 - (i % 2) * 70;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (const [dx, dy, r] of [[0, 0, 40], [35, 8, 32], [-35, 10, 30], [10, -22, 30]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill(); }
    }
    // Tragfläche
    ctx.fillStyle = '#e9edf1'; ctx.beginPath(); ctx.moveTo(-140, 120); ctx.lineTo(140, 40); ctx.lineTo(140, 80); ctx.lineTo(-140, 190); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e2412f'; ctx.beginPath(); ctx.moveTo(100, 50); ctx.lineTo(140, 40); ctx.lineTo(140, 55); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#a9b0b8'; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(170, 520, 150, 228, 0, 0, Math.PI * 2); ctx.stroke();
    // Vordersitz (Rückenlehne) mit Bildschirm und Klapptisch
    ctx.fillStyle = '#2b3a55'; rr(ctx, 380, -60, 760, 980, 80); ctx.fill();
    ctx.fillStyle = '#22304a'; rr(ctx, 380, -60, 760, 120, 40); ctx.fill();
    ctx.fillStyle = '#0d1420'; rr(ctx, 600, 160, 300, 190, 16); ctx.fill();
    ctx.fillStyle = '#1b2a3e'; rr(ctx, 616, 176, 268, 158, 10); ctx.fill();
    ctx.fillStyle = '#4a5a74'; rr(ctx, 690, 420, 120, 20, 10); ctx.fill(); // Tischverriegelung
    // Klapptisch (heruntergeklappt), Perspektive
    ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.moveTo(300, 960); ctx.lineTo(1080, 960); ctx.lineTo(1080, 1380); ctx.lineTo(160, 1380); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#868f99'; ctx.fillRect(160, 1380, 920, 30);
    // Becher auf dem Tisch
    ctx.save(); ctx.translate(950, 1080);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-50, -60); ctx.lineTo(50, -60); ctx.lineTo(40, 60); ctx.lineTo(-40, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b3d1f'; ctx.beginPath(); ctx.ellipse(0, -60, 50, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Teppich unter dem Klapptisch
    ctx.fillStyle = vgrad(ctx, 1410, H, [[0, '#3c4658'], [1, '#262d3a']]); ctx.fillRect(0, 1410, W, H - 1410);
    // kühles Kabinenlicht von oben
    ctx.fillStyle = 'rgba(190,215,255,0.10)'; ctx.fillRect(0, 0, W, H);
  }

  // ---------- Statuszeile des Handys ----------
  function statusBar(ctx, x, y, w, place) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fillRect(x, y, w, 46);
    G.text(ctx, '9:41', x + 34, y + 33, { size: 26, fam: F, weight: 800, color: '#101820', boil: 0 });
    const rx = x + w - 34;
    // Akku
    ctx.strokeStyle = '#101820'; ctx.lineWidth = 3; rr(ctx, rx - 44, y + 14, 40, 20, 5); ctx.stroke();
    ctx.fillStyle = '#101820'; ctx.fillRect(rx - 40, y + 18, 26, 12); ctx.fillRect(rx - 2, y + 20, 4, 8);
    const ix = rx - 70;
    if (place === 'flugzeug') {
      // Flugmodus-Symbol
      ctx.save(); ctx.translate(ix, y + 24); ctx.rotate(-Math.PI / 4); ctx.fillStyle = '#e28a17';
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(3, -2); ctx.lineTo(14, 4); ctx.lineTo(14, 7); ctx.lineTo(3, 4); ctx.lineTo(2, 11); ctx.lineTo(6, 14); ctx.lineTo(-6, 14); ctx.lineTo(-2, 11); ctx.lineTo(-3, 4); ctx.lineTo(-14, 7); ctx.lineTo(-14, 4); ctx.lineTo(-3, -2); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (place === 'keller') {
      // kein Netz: leere Balken mit Strich
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 2; ctx.strokeRect(ix - 18 + i * 9, y + 32 - (i + 1) * 5, 6, (i + 1) * 5); }
      ctx.strokeStyle = '#e2412f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ix - 22, y + 34); ctx.lineTo(ix + 20, y + 10); ctx.stroke();
    } else {
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#101820'; ctx.fillRect(ix - 18 + i * 9, y + 32 - (i + 1) * 5, 6, (i + 1) * 5); }
    }
    ctx.restore();
  }

  // ---------- Handy mit App ----------
  const PH = { w: 540, h: 1100 };
  function phone(ctx, t, u, img, place) {
    const w = PH.w, h = PH.h, x = -w / 2, y = -h / 2;
    // Leuchten des Bildschirms auf die Umgebung
    ctx.fillStyle = rgrad(ctx, 0, 0, 100, 760, [[0, 'rgba(220,240,255,0.22)'], [1, 'rgba(220,240,255,0)']]);
    ctx.fillRect(-900, -1100, 1800, 2200);
    // Gehäuse
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#16181c'; rr(ctx, x, y, w, h, 72); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#3b3f47'; ctx.lineWidth = 6; rr(ctx, x + 3, y + 3, w - 6, h - 6, 70); ctx.stroke();
    // Bildschirm
    const b = 20, sx = x + b, sy = y + b, sw = w - 2 * b, sh = h - 2 * b;
    ctx.save(); rr(ctx, sx, sy, sw, sh, 54); ctx.clip();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy, sw, sh);
    if (img) {
      const sc = sw / img.width, ih = img.height * sc;
      const scroll = Math.max(0, ih - sh + 46) * ease.inOutQuad(clamp((u - 0.15) / 0.7));
      ctx.drawImage(img, sx, sy + 46 - scroll, sw, ih);
    }
    statusBar(ctx, sx, sy, sw, place);
    // Dynamic Island
    ctx.fillStyle = '#000'; rr(ctx, -70, sy + 10, 140, 34, 17); ctx.fill();
    // Spiegelung
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + sw * 0.55, sy); ctx.lineTo(sx, sy + sh * 0.45); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Eine Hand hält das Handy: liegt ganz HINTER dem Handy, nur Finger, Daumen und Handballen schauen am Rand hervor.
  // Formen mit Kurven, Licht von oben links (helle Mitte, dunkle Ränder), Gelenkfalten und Fingernägel.
  const SK = { base: '#e3a982', light: '#f2c3a0', mid: '#d39771', dark: '#b4765a', crease: 'rgba(140,80,55,0.45)', nail: '#f4d2c2', nailTip: '#fbe9df' };

  // ein Finger als Kapsel von (x0,y0) nach (x1,y1) mit Breite w; Nagel am Ende, Falten an den Gelenken
  function finger(ctx, x0, y0, x1, y1, w, { nail = true, joints = [0.45, 0.75], flip = false } = {}) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(ang); if (flip) ctx.scale(1, -1);
    // leicht verjüngt: an der Spitze 88 % breit
    const r0 = w / 2, r1 = w * 0.44;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(0, -r0);
      ctx.bezierCurveTo(len * 0.5, -r0 * 1.04, len - r1 * 1.2, -r1, len - r1, -r1);
      ctx.arc(len - r1, 0, r1, -Math.PI / 2, Math.PI / 2);
      ctx.bezierCurveTo(len - r1 * 1.2, r1, len * 0.5, r0 * 1.04, 0, r0);
      ctx.closePath();
    };
    const g = ctx.createLinearGradient(0, -r0, 0, r0);
    g.addColorStop(0, SK.mid); g.addColorStop(0.3, SK.light); g.addColorStop(0.6, SK.base); g.addColorStop(1, SK.dark);
    path(); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(150,90,60,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    // Gelenkfalten
    ctx.strokeStyle = SK.crease; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const j of joints) {
      const x = len * j;
      ctx.beginPath(); ctx.moveTo(x - 3, -r0 * 0.55); ctx.quadraticCurveTo(x + 4, 0, x - 3, r0 * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 5, -r0 * 0.35); ctx.quadraticCurveTo(x + 10, 0, x + 5, r0 * 0.35); ctx.stroke();
    }
    if (nail) {
      const nl = r1 * 1.9, nx = len - r1 * 0.35 - nl;
      ctx.fillStyle = SK.nail; ctx.beginPath(); ctx.roundRect(nx, -r1 * 0.62, nl, r1 * 1.24, [r1 * 0.3, r1 * 0.62, r1 * 0.62, r1 * 0.3]); ctx.fill();
      ctx.fillStyle = SK.nailTip; ctx.beginPath(); ctx.roundRect(nx + nl - r1 * 0.35, -r1 * 0.55, r1 * 0.32, r1 * 1.1, r1 * 0.16); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(nx + nl * 0.45, -r1 * 0.25, nl * 0.28, r1 * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(150,90,60,0.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(nx, -r1 * 0.62, nl, r1 * 1.24, [r1 * 0.3, r1 * 0.62, r1 * 0.62, r1 * 0.3]); ctx.stroke();
    }
    ctx.restore();
  }

  // Die Hand liegt HINTER dem Handy und ist nur leicht zu sehen: rechts ein schmaler Rand von Handfläche und
  // Fingerspitzen, unten der Daumen knapp unter der Unterkante und das Handgelenk mit dem Ärmel.
  // Linke Hand passgenau nach der Vorlage (Vektorgrafik 612×612, hier in 2-fach-Koordinaten abgenommen):
  // Daumen links mit Lücke zum Handy, dunklere Handfläche unten links, vier Fingerkuppen rechts, Ärmel von unten links.
  // Punkte werden vom Handy der Vorlage (x 543–913, y 293–995) auf unser Handy umgerechnet.
  function smoothPath(ctx, pts) {
    const n = pts.length;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    ctx.closePath();
  }
  function hand(ctx) {
    const hw = PH.w / 2, hh = PH.h / 2;
    const M = (X, Y) => [(X - 728) / 185 * hw, (Y - 644) / 351 * hh];
    const P = (arr) => arr.map(([X, Y]) => M(X, Y));
    const LIGHT = '#F2946E', DARK = '#D9774F';
    ctx.fillStyle = LIGHT;
    // vier Fingerkuppen rechts
    for (const [top, bot, tip, tipY] of [[528, 595, 962, 550], [604, 660, 957, 630], [676, 727, 953, 697], [742, 800, 956, 757]]) {
      smoothPath(ctx, P([[880, top + 2], [930, top], [tip - 10, top + 4], [tip, tipY], [tip - 14, tipY + (bot - tipY) * 0.55], [935, bot - 4], [915, bot], [880, bot - 2]]));
      ctx.fill();
    }
    // Hand mit Daumen (Lücke zwischen Daumen und Handy bleibt frei)
    smoothPath(ctx, P([
      [527, 470], [538, 476], [541, 520], [536, 580], [524, 640], [518, 672], [530, 688], [560, 690],
      [680, 700], [690, 980], [630, 1000], [585, 1032], [535, 1062], [505, 1090], [420, 1075], [330, 1000],
      [345, 958], [385, 895], [396, 810], [402, 728], [425, 670], [462, 600], [492, 530], [510, 485],
    ]));
    ctx.fill();
    // dunklere Handfläche unten links neben dem Handy
    ctx.fillStyle = DARK;
    smoothPath(ctx, P([[560, 692], [520, 702], [497, 735], [492, 790], [500, 860], [497, 930], [508, 975], [535, 1002], [570, 1012], [610, 1002], [650, 985], [650, 700]]));
    ctx.fill();
    // Ärmel (flach), schräg von unten links
    ctx.fillStyle = SLEEVE;
    smoothPath(ctx, P([[318, 970], [340, 960], [370, 975], [495, 1070], [512, 1100], [505, 1125], [380, 1340], [200, 1420], [-150, 1400], [-60, 1300], [190, 1080], [300, 975]]));
    ctx.fill();
  }

  // Ort als Schild oben rechts (links oben steht das Senderlogo)
  function placeLabel(ctx, t, t0, label) {
    const p = ease.outBack(clamp((t - t0 - 0.08) / 0.3), 1.6);
    if (p <= 0) return;
    const size = 50, tw = G.measure(ctx, label, size, F, 800);
    const w = tw + 110, h = 88, x = SAFE.x + SAFE.w - w + 40, y = SAFE.y + 10;
    ctx.save(); ctx.translate(x + w, y + h / 2); ctx.scale(p, p); ctx.translate(-w, -h / 2);
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff'; rr(ctx, 0, 0, w, h, 44); ctx.fill(); ctx.shadowBlur = 0;
    // Ortsnadel
    ctx.fillStyle = '#e2412f'; ctx.beginPath(); ctx.arc(52, 36, 20, Math.PI, 0); ctx.lineTo(52, 70); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(52, 36, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(52, 36, 8, 0, Math.PI * 2); ctx.fill();
    G.text(ctx, label, 88, 62, { size, fam: F, weight: 800, color: '#101820', boil: 0 });
    ctx.restore();
  }

  const PLACES = { klo, keller, flugzeug };

  function draw(ctx, t, clip, t0, t1, img) {
    const u = clamp((t - t0) / Math.max(0.1, t1 - t0));
    const inP = ease.outCubic(clamp((t - t0) / 0.28)); // schneller Schwenk hinein
    // Handkamera: leichtes Wackeln aus Rauschen
    const sx = 10 * noise1(t * 1.3, 11), sy = 8 * noise1(t * 1.1, 12), rot = 0.012 * noise1(t * 0.9, 13);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(lerp(1.08, 1, inP), lerp(1.08, 1, inP)); ctx.translate(-W / 2 + lerp(90, 0, inP) + sx * 0.5, -H / 2 + sy * 0.5);
    PLACES[clip.place](ctx, t);
    ctx.restore();
    // Handy mit Händen (bewegt sich etwas stärker als der Hintergrund: Nähe)
    ctx.save();
    ctx.translate(W / 2 - 30 + sx + lerp(-60, 0, inP), 800 + sy + lerp(140, 0, inP)); ctx.rotate(-0.03 + rot); ctx.scale(0.9, 0.9);
    hand(ctx);
    phone(ctx, t, u, img, clip.place);
    ctx.restore();
    // Blick aus dem Augenwinkel: weiche dunkle Ränder
    ctx.fillStyle = rgrad(ctx, W / 2, H * 0.46, H * 0.32, H * 0.75, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]);
    ctx.fillRect(0, 0, W, H);
    placeLabel(ctx, t, t0, clip.label);
    // weißer Blitz beim Schnitt
    const fl = 1 - clamp((t - t0) / 0.12);
    if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * fl})`; ctx.fillRect(0, 0, W, H); }
  }

  globalThis.POV = { draw };
})();
