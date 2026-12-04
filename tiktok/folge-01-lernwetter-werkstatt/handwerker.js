// DER HANDWERKER — eigene Figur für das Lernwetter: Latzhose, Arbeitsschuhe, Arme mit Ellbogen, Hände mit Fingern.
// Der Kopf (Gesicht, Mütze, Lippen) kommt von Ch.person (auf den Kopfbereich zugeschnitten), alles darunter wird
// hier gezeichnet. Koordinaten wie bei Ch.person: Ursprung zwischen den Füßen, Hüfte y = -150, Schultern y = -322.
(function () {
  const G = globalThis.G, Ch = globalThis.Ch, U = globalThis.U;
  const HIP = -150, SH = -322;

  const COL = {
    shirt: '#1f5fa8', shirtDark: '#174a85', shirtLight: '#2c72c2',
    pants: '#3b4552', pantsDark: '#2c343f', pantsLight: '#4a5666', stitch: '#e8862a',
    knee: '#262c35', boot: '#6b4a2f', bootDark: '#4f3622', toe: '#86603f', sole: '#1e1a17', lace: '#d9c7a8',
    skin: '#E2A97E', skinDark: '#c98d63', nail: '#f0c4a2', pen: '#e2412f',
  };

  // --------- kleine Zeichenhelfer (glatt, flacher Look wie der Rest des Films) ---------
  const poly = (ctx, pts, fill) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
  const rr = (ctx, x, y, w, h, r, fill) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); };
  const ell = (ctx, x, y, rx, ry, rot, fill) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };
  const seg = (ctx, pts, lw, col) => { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); ctx.restore(); };
  const dash = (ctx, pts, col) => { ctx.save(); ctx.setLineDash([7, 6]); seg(ctx, pts, 2.2, col); ctx.restore(); };
  // ein sich verjüngendes Glied (Ärmel, Hosenbein) als Viereck mit runden Enden
  function taper(ctx, A, B, wA, wB, fill) {
    const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    poly(ctx, [[A[0] + nx * wA / 2, A[1] + ny * wA / 2], [B[0] + nx * wB / 2, B[1] + ny * wB / 2], [B[0] - nx * wB / 2, B[1] - ny * wB / 2], [A[0] - nx * wA / 2, A[1] - ny * wA / 2]], fill);
    ell(ctx, A[0], A[1], wA / 2, wA / 2, 0, fill); ell(ctx, B[0], B[1], wB / 2, wB / 2, 0, fill);
  }

  // --------- Beine: Latzhose mit Kniepolster, Arbeitsschuhe mit Stahlkappe ---------
  // Gehen: Bein schwingt um das Hüftgelenk (im Bild nach links/rechts, Laufrichtung = +x), der Fuß hebt sich
  // beim Vorschwingen. walk = Phase (Radiant), amt = 0…1 (Stärke, läuft beim Anhalten aus).
  const legSwing = (sd, walk, amt) => amt * 0.34 * Math.sin(walk + (sd > 0 ? 0 : Math.PI));
  const footLift = (sd, walk, amt) => amt * 16 * Math.max(0, Math.cos(walk + (sd > 0 ? 0 : Math.PI)));
  function legs(ctx, t, walk = 0, amt = 0) {
    // das hintere (gerade abstoßende) Bein zuerst, damit das vordere darüber liegt
    const order = amt > 0 && legSwing(1, walk, amt) > legSwing(-1, walk, amt) ? [-1, 1] : [1, -1];
    for (const sd of (amt > 0 ? order : [-1, 1])) {
      ctx.save();
      if (amt > 0) { const hx = sd * 40, hy = HIP; ctx.translate(hx, hy - footLift(sd, walk, amt)); ctx.rotate(-legSwing(sd, walk, amt)); ctx.translate(-hx, -hy); }
      const top = [sd * 40, HIP + 6], knee = [sd * 50, -92], ank = [sd * 50, -30];
      // Hosenbein: oben weit, unten gerade geschnitten
      poly(ctx, [[sd * 4, HIP - 4], [sd * 82, HIP - 4], [sd * 80, -96], [sd * 76, -26], [sd * 22, -26], [sd * 20, -96]], COL.pants);
      // Schatten zur Innenseite + Bügelfalte
      poly(ctx, [[sd * 4, HIP - 4], [sd * 20, HIP - 4], [sd * 22, -26], [sd * 20, -26], [sd * 20, -96]], COL.pantsDark);
      seg(ctx, [[sd * 52, HIP + 40], [sd * 50, -122]], 2.5, COL.pantsDark);
      // Kniepolster-Tasche (typisch Arbeitshose)
      rr(ctx, sd * 50 - 28, -128, 56, 58, 10, COL.knee);
      dash(ctx, [[sd * 50 - 22, -122], [sd * 50 + 22, -122]], COL.stitch);
      dash(ctx, [[sd * 50 - 22, -76], [sd * 50 + 22, -76]], COL.stitch);
      // Aufschlag
      rr(ctx, sd * 49 - 30, -38, 60, 14, 4, COL.pantsDark);
      // Schuh: Schaft, Fuß nach vorn-außen, Stahlkappe, Sohle, Schnürung – für beide Seiten gespiegelt gezeichnet
      ctx.save(); ctx.translate(sd * 54, 0); ctx.scale(sd, 1);
      rr(ctx, -26, -34, 52, 26, 8, COL.boot);
      ctx.beginPath();
      ctx.moveTo(-26, -14); ctx.lineTo(-28, 2); ctx.lineTo(40, 2);
      ctx.quadraticCurveTo(46, 2, 44, -8);
      ctx.quadraticCurveTo(38, -22, 10, -22);
      ctx.lineTo(-26, -22); ctx.closePath(); ctx.fillStyle = COL.boot; ctx.fill();
      ell(ctx, 30, -7, 15, 10, 0, COL.toe); // Stahlkappe
      rr(ctx, -30, -2, 78, 10, 4, COL.sole); // Profilsohle
      for (let k = 0; k < 3; k++) seg(ctx, [[-8, -30 + k * 7], [12, -27 + k * 7]], 2.5, COL.lace);
      ctx.restore();
      ctx.restore();
    }
  }

  // --------- Oberkörper: Hemd + Latz der Latzhose ---------
  function torso(ctx) {
    // Hemd
    poly(ctx, [[-78, SH + 4], [78, SH + 4], [84, SH + 40], [74, HIP + 4], [-74, HIP + 4], [-84, SH + 40]], COL.shirt);
    ell(ctx, -76, SH + 26, 24, 26, 0, COL.shirt); ell(ctx, 76, SH + 26, 24, 26, 0, COL.shirt);
    // Kragen
    poly(ctx, [[-30, SH - 8], [-4, SH + 26], [-36, SH + 20]], COL.shirtLight);
    poly(ctx, [[30, SH - 8], [4, SH + 26], [36, SH + 20]], COL.shirtLight);
    // Latz
    rr(ctx, -50, SH + 70, 100, HIP - SH - 60, 10, COL.pants);
    rr(ctx, -30, SH + 92, 60, 44, 6, COL.pantsDark); // Brusttasche
    rr(ctx, 12, SH + 80, 7, 30, 3, COL.pen);          // Stift in der Tasche
    dash(ctx, [[-44, SH + 78], [44, SH + 78]], COL.stitch);
    // Träger über die Schultern
    for (const sd of [-1, 1]) {
      poly(ctx, [[sd * 34, SH + 72], [sd * 52, SH + 72], [sd * 64, SH + 2], [sd * 46, SH + 2]], COL.pants);
      ell(ctx, sd * 42, SH + 76, 8, 8, 0, COL.stitch); // Knopf
    }
    // Bund der Hose
    rr(ctx, -84, HIP - 14, 168, 26, 8, COL.pants);
    dash(ctx, [[-78, HIP - 2], [78, HIP - 2]], COL.stitch);
  }

  // --------- Hände ---------
  // dir = Richtung vom Handgelenk zur Hand (Radiant), sd = Seite (-1 links, 1 rechts vom Betrachter)
  function finger(ctx, x0, y0, ang, len, w) { seg(ctx, [[x0, y0], [x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len]], w, COL.skin); }
  function hand(ctx, H, dir, type, sd) {
    const [x, y] = H;
    ctx.save(); ctx.translate(x, y);
    const c = Math.cos(dir), s = Math.sin(dir);
    const along = (a, b) => [c * a - s * b, s * a + c * b]; // a entlang der Hand, b quer
    if (type === 'open') {
      // offene Hand (Winken): Handfläche + 4 gespreizte Finger + Daumen
      ell(ctx, 0, 0, 22, 20, dir, COL.skin);
      for (let k = 0; k < 4; k++) { const a = dir - 0.45 + k * 0.3, [bx, by] = along(12, -12 + k * 8); finger(ctx, bx, by, a, 26 - Math.abs(k - 1.5) * 3, 10); }
      const [tx, ty] = along(2, sd * 18); finger(ctx, tx, ty, dir + sd * 1.1, 18, 11);
    } else if (type === 'point') {
      // Faust mit ausgestrecktem Zeigefinger
      ell(ctx, 0, 0, 21, 18, dir, COL.skin);
      for (let k = 0; k < 3; k++) { const [kx, ky] = along(14, 2 + k * 7 * -sd + 4 * sd); ell(ctx, kx, ky, 7, 6, dir, COL.skinDark); }
      const [ix, iy] = along(12, -8 * sd); finger(ctx, ix, iy, dir, 34, 10);
      ell(ctx, ix + Math.cos(dir) * 34, iy + Math.sin(dir) * 34, 3.5, 3, dir, COL.nail);
      const [tx, ty] = along(4, -14 * sd); finger(ctx, tx, ty, dir - sd * 0.5, 12, 10);
    } else if (type === 'thumb') {
      // Faust, Daumen nach oben
      rr(ctx, -20, -16, 40, 36, 12, COL.skin);
      for (let k = 0; k < 4; k++) seg(ctx, [[-6 * sd, -10 + k * 9], [16 * sd, -10 + k * 9]], 2, COL.skinDark);
      seg(ctx, [[-10 * sd, -10], [-12 * sd, -42]], 13, COL.skin);
      ell(ctx, -12 * sd, -42, 4, 3.5, 0, COL.nail);
    } else if (type === 'fist') {
      ell(ctx, 0, 0, 21, 19, dir, COL.skin);
      for (let k = 0; k < 4; k++) { const [kx, ky] = along(12, -12 + k * 8); ell(ctx, kx, ky, 6, 5, dir, COL.skinDark); }
    } else {
      // locker hängende Hand: Handfläche, geschlossene Finger, Daumen nach vorn
      ell(ctx, 0, 0, 18, 21, dir - Math.PI / 2, COL.skin);
      const [fx, fy] = along(16, 0); ell(ctx, fx, fy, 14, 10, dir, COL.skin);
      seg(ctx, [along(8, -4), along(26, -5)], 1.8, COL.skinDark);
      seg(ctx, [along(8, 4), along(26, 5)], 1.8, COL.skinDark);
      const [tx, ty] = along(0, sd * 13); finger(ctx, tx, ty, dir + sd * 0.45, 15, 10); // Daumen zum Körper hin
    }
    ctx.restore();
  }

  // --------- Arme: Schulter → Ellbogen → Handgelenk, Hemdärmel mit Bündchen ---------
  const UPPER = 96, FORE = 92;
  function arm(ctx, sd, target, bend, type, joints, wrist = 0) {
    const S = [sd * 74, SH + 24];
    const { E, H } = joints || Ch.ik(S, target, UPPER, FORE, bend);
    const dir = Math.atan2(H[1] - E[1], H[0] - E[0]);
    const hdir = dir + wrist; // Handgelenk: die Hand kann gegenüber dem Unterarm abknicken
    const W = [H[0] - Math.cos(dir) * 18, H[1] - Math.sin(dir) * 18]; // Handgelenk
    taper(ctx, S, E, 46, 40, COL.shirt);
    taper(ctx, E, W, 40, 34, COL.shirt);
    // Ellbogen-Falte: zwei kurze Knitterlinien an der Innenseite statt eines Rings
    { const ux = (W[0] - E[0]), uy = (W[1] - E[1]), d = Math.hypot(ux, uy) || 1, nx = -uy / d, ny = ux / d;
      for (const k of [-1, 1]) seg(ctx, [[E[0] + nx * 6 * k, E[1] + ny * 6 * k], [E[0] + ux / d * 16 + nx * 10 * k, E[1] + uy / d * 16 + ny * 10 * k]], 2.5, COL.shirtDark); }
    // Bündchen
    const Cf = [W[0] - Math.cos(dir) * 4, W[1] - Math.sin(dir) * 4];
    taper(ctx, Cf, W, 36, 36, COL.shirtLight);
    hand(ctx, [W[0] + Math.cos(hdir) * 16, W[1] + Math.sin(hdir) * 16], hdir, type, sd);
    return { S, E, H };
  }

  // Gesten → Zielpunkt der Hand, Knickrichtung des Ellbogens, Handform
  // Vorwärtskinematik: Winkel für den rechten Arm (0 = nach außen, -π/2 = nach oben), links gespiegelt
  function fk(sd, a1, a2) {
    const m = (a) => (sd > 0 ? a : Math.PI - a);
    const S = [sd * 74, SH + 24];
    const E = [S[0] + Math.cos(m(a1)) * UPPER, S[1] + Math.sin(m(a1)) * UPPER];
    const H = [E[0] + Math.cos(m(a2)) * FORE, E[1] + Math.sin(m(a2)) * FORE];
    return { p: H, bend: -sd, joints: { E, H } };
  }
  let WALK = { walk: 0, amt: 0 };
  function pose(g, sd, t) {
    const rest = { p: [sd * 100, HIP + 6], bend: -sd, type: 'relax' };
    if (g === 'walk') { // Arm schwingt gegen das Bein derselben Seite
      const sw = -Math.sin(WALK.walk + (sd > 0 ? 0 : Math.PI)) * WALK.amt;
      // vorschwingender Arm: Hand ein Stück nach vorn (in Laufrichtung) und hoch; Arme bleiben neben dem Körper
      return { p: [sd * 98 + sw * 30, HIP + 32 - Math.max(0, sw) * 18], bend: -sd, type: 'relax' };
    }
    if (sd < 0) {
      if (g === 'cheer') return { p: [-150, SH - 150 - Math.abs(Math.sin(t * 4)) * 8], bend: 1, type: 'fist' };
      if (g === 'akimbo') return { p: [-84, HIP - 18], bend: 1, type: 'fist' };
      if (g === 'shrug') return { ...fk(sd, Math.PI / 2 - 0.6, -0.95), type: 'open', wrist: sd * 0.45 }; // Ellbogen am Körper, Unterarme schräg nach außen-oben, Handflächen offen
      return rest;
    }
    switch (g) {
      case 'wave': {
        // richtig winken: Oberarm seitlich leicht angehoben, Unterarm steht nach oben und pendelt im Ellbogen,
        // die Hand schwingt im Handgelenk etwas später mit (Nachschwung)
        const w = t * 5.2;
        const a1 = -0.28, a2 = -Math.PI / 2 + 0.15 + 0.3 * Math.sin(w);
        return { ...fk(sd, a1, a2), type: 'open', wrist: sd * 0.32 * Math.sin(w - 1.0) };
      }
      case 'point': return { p: [240, SH + 20], bend: 1, type: 'point' };
      case 'pointUp': return { p: [128, SH - 170], bend: -1, type: 'point' };
      case 'thumbsUp': return { p: [124, SH + 40], bend: 1, type: 'thumb' };
      case 'cheer': return { p: [150, SH - 150 - Math.abs(Math.sin(t * 4)) * 8], bend: -1, type: 'fist' };
      case 'akimbo': return { p: [84, HIP - 18], bend: -1, type: 'fist' };
      case 'shrug': return { ...fk(sd, Math.PI / 2 - 0.6, -0.95), type: 'open', wrist: sd * 0.45 };
      default: return rest;
    }
  }

  // Ziel für einen Arm, auch für "Arme verschränken" (dann Hand zum anderen Ellbogen)
  function target(g, cross, sd, t) {
    if (cross) return { p: [-sd * 40, SH + 112], bend: sd, type: 'fist' };
    return pose(g, sd, t);
  }
  // Gestenwechsel wie ein echter Arm: in Gelenkwinkeln statt auf einer Bahn der Hand.
  // Zuerst dreht der Oberarm aus der Schulter, der Unterarm klappt im Ellbogen etwas später nach
  // und schwingt am Ende ein kleines Stück über das Ziel hinaus, bevor er sich setzt.
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const backOut = (x, o = 1.5) => { x = Math.max(0, Math.min(1, x)); const c = o + 1; return 1 + c * Math.pow(x - 1, 3) + o * Math.pow(x - 1, 2); };
  function anglesOf(sd, P) {
    const S = [sd * 74, SH + 24];
    const { E, H } = P.joints || Ch.ik(S, P.p, UPPER, FORE, P.bend);
    const a1 = Math.atan2(E[1] - S[1], E[0] - S[0]);
    return { a1, r: wrapA(Math.atan2(H[1] - E[1], H[0] - E[0]) - a1) };
  }
  function blendArm(A, B, u, sd) {
    if (u >= 1) return B;
    const ja = anglesOf(sd, A), jb = anglesOf(sd, B);
    const k1 = smooth(u / 0.75);                    // Schulter führt
    const k2 = backOut((u - 0.18) / 0.82, 1.2);      // Ellbogen folgt, leicht überschwingend
    const a1 = ja.a1 + wrapA(jb.a1 - ja.a1) * k1;
    const r = ja.r + (jb.r - ja.r) * k2;
    const S = [sd * 74, SH + 24];
    const E = [S[0] + Math.cos(a1) * UPPER, S[1] + Math.sin(a1) * UPPER];
    const H = [E[0] + Math.cos(a1 + r) * FORE, E[1] + Math.sin(a1 + r) * FORE];
    return { p: H, bend: B.bend, type: k2 < 0.5 ? A.type : B.type, joints: { E, H }, wrist: (A.wrist || 0) * (1 - k2) + (B.wrist || 0) * k2 };
  }

  // verschränkte Arme (frösteln): Unterarme quer vor der Brust, Hände unter den Oberarmen
  function crossed(ctx) {
    for (const sd of [-1, 1]) {
      const S = [sd * 74, SH + 24], E = [sd * 92, SH + 118];
      taper(ctx, S, E, 46, 40, COL.shirt);
    }
    taper(ctx, [-92, SH + 118], [70, SH + 96], 40, 36, COL.shirtDark);
    hand(ctx, [86, SH + 92], -0.3, 'fist', 1);
    taper(ctx, [92, SH + 126], [-70, SH + 104], 40, 36, COL.shirt);
    hand(ctx, [-86, SH + 100], Math.PI + 0.3, 'fist', -1);
  }

  // --------- die ganze Figur ---------
  function draw(ctx, o) {
    const { x, y, s = 1, gesture = null, crossArms = false, t = 0, style } = o;
    // Schatten
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 4 * s, 130 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    WALK = { walk: o.walk || 0, amt: o.walkAmt || 0 };
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    legs(ctx, t, WALK.walk, WALK.amt);
    // hinterer Arm hinter dem Körper? (nur bei Gesten, die nach hinten gehen – hier nicht nötig)
    torso(ctx);
    ctx.restore();

    // Kopf von Ch.person, nur oberhalb des Kragens (Arme dort in Ruhe, damit nichts hineinragt)
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 260 * s, y - 760 * s, 520 * s, (760 + SH - 6) * s); ctx.clip();
    Ch.person(ctx, { ...o, gesture: null, crossArms: false, shadow: false, handL: undefined, handR: undefined, style });
    ctx.restore();

    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // Kragen vor den Hals
    poly(ctx, [[-30, SH - 8], [-4, SH + 26], [-36, SH + 20]], COL.shirtLight);
    poly(ctx, [[30, SH - 8], [4, SH + 26], [36, SH + 20]], COL.shirtLight);
    const u = o.from ? Math.max(0, Math.min(1, o.mix ?? 1)) : 1;
    if (crossArms && u >= 1) crossed(ctx);
    else for (const sd of [-1, 1]) {
      const B = target(gesture, crossArms, sd, t);
      const p = u < 1 ? blendArm(target(o.from.gesture, o.from.crossArms, sd, t), B, u, sd) : B;
      arm(ctx, sd, p.p, p.bend, p.type, p.joints, p.wrist || 0);
    }
    ctx.restore();
  }

  // --------- Arbeitsmütze von vorn (ersetzt die Seiten-Kappe aus Ch.headwear) ---------
  // Kopf-Koordinaten wie in Ch.headwear: Ursprung = Kopfmitte, Stirn ≈ y -34, Scheitel ≈ y -92
  const shadeC = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(Math.min(255, v * k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function workCap(ctx, col) {
    const dark = shadeC(col, 0.78), darker = shadeC(col, 0.62), light = shadeC(col, 1.12);
    ctx.save(); ctx.translate(0, -24); // sitzt über den Augenbrauen
    // Krone (sechs Bahnen, von vorn: Mitte + zwei Seiten sichtbar)
    ctx.beginPath(); ctx.moveTo(-69, -30);
    ctx.bezierCurveTo(-72, -78, -40, -100, 0, -100);
    ctx.bezierCurveTo(40, -100, 72, -78, 69, -30);
    ctx.quadraticCurveTo(0, -42, -69, -30); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    // Licht oben links, Schatten zu den Seiten
    ctx.save(); ctx.clip();
    const g = ctx.createRadialGradient(-22, -84, 4, -10, -70, 80); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-80, -110, 160, 90);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-80, -110, 18, 90); ctx.fillRect(62, -110, 18, 90);
    ctx.restore();
    // Nähte der Bahnen
    ctx.strokeStyle = dark; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -99); ctx.quadraticCurveTo(sx * 30, -82, sx * 34, -38); ctx.stroke(); }
    ctx.setLineDash([4, 5]); ctx.lineWidth = 1.6; ctx.strokeStyle = light;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 5, -97); ctx.quadraticCurveTo(sx * 35, -80, sx * 40, -38); ctx.stroke(); }
    ctx.setLineDash([]);
    // Luftlöcher + Knopf oben
    ctx.fillStyle = darker; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 46, -74, 3.2, 2.6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(0, -99, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Aufnäher vorn: kleines SHK-Logo
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-25, -74, 50, 26, 7); ctx.fill();
    ctx.font = `900 19px Inter`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    [['S', '#e2412f', -13], ['H', '#1f78d1', 0], ['K', '#1aa3a3', 13]].forEach(([c, f, x]) => { ctx.fillStyle = f; ctx.fillText(c, x, -60); });
    // Schattenkante auf der Stirn unter dem Schirm
    ctx.fillStyle = 'rgba(60,25,10,0.18)'; ctx.beginPath(); ctx.ellipse(0, -22, 56, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Schirm: zeigt zum Betrachter, leicht gewölbt; Oberseite + dunklere Kante
    ctx.beginPath(); ctx.moveTo(-74, -34);
    ctx.quadraticCurveTo(0, -46, 74, -34);
    ctx.quadraticCurveTo(80, -24, 66, -18);
    ctx.quadraticCurveTo(0, -4, -66, -18);
    ctx.quadraticCurveTo(-80, -24, -74, -34); ctx.closePath();
    ctx.fillStyle = dark; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-70, -22); ctx.quadraticCurveTo(0, -6, 70, -22); ctx.quadraticCurveTo(0, -12, -70, -22);
    ctx.fillStyle = darker; ctx.fill();
    // Steppnähte auf dem Schirm
    ctx.strokeStyle = light; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]);
    for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(-60 + k * 6, -27 + k * 3); ctx.quadraticCurveTo(0, -14 + k * 3, 60 - k * 6, -27 + k * 3); ctx.stroke(); }
    ctx.restore();
  }
  const baseHeadwear = Ch.headwear;
  Ch.headwear = (ctx, st, seed) => (st && st.headwear === 'cap' && st.workCap ? workCap(ctx, st.headwearColor || '#e2412f') : baseHeadwear(ctx, st, seed));

  globalThis.Handwerker = { draw, COL };
})();
