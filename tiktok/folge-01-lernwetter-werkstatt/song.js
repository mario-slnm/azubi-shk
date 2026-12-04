// DER SOUNDTRACK — jeder Klang kommt aus einem Ereignis in score.js.   node song.js   (STEMS=1 schreibt Stems)
// Bewusst zurückhaltend gemischt: später kommt noch die eigene Stimme (oder TikTok-Sprachausgabe) darüber.
const path = require('path');
const fs = require('fs');
// Stimme: Piper mit dem deutschen Modell "Thorsten" (voices/, siehe README). length_scale 0.9 = etwas flotter.
if (!process.env.PIPER_MODEL) process.env.PIPER_MODEL = path.join(__dirname, 'voices', 'de_DE-thorsten-high.onnx');
if (!fs.existsSync(process.env.PIPER_MODEL)) console.warn('Stimmmodell fehlt: ' + process.env.PIPER_MODEL + ' (siehe README) – Sprecher bleibt stumm');
const Voice = require('./engine/audio/voice');
const { SR, Bus, reverb, pingpong } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const { mtof } = require('./engine/music');
const Genre = require('./engine/audio/genres');
const sc = require('./score');
// Musikstil: MUSIK=keine (Standard: nur die Stimme) | nachrichten (TV-Wetter-Groove) | lofi | hiphop | kino | sommer
const MUSIK = process.env.MUSIK || 'keine';
const GENRE = { lofi: 'lofi', hiphop: 'boombap', kino: 'orchestral', sommer: 'afrobeats' }[MUSIK] || null;
const FANFARE = !GENRE || GENRE === 'orchestral';
const { T, BEAT, DURATION, m, ev, clock } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const drums = bus(), bass = bus(), pad = bus(), keys = bus(), lead = bus(), brass = bus(), fx = bus();
const verb = bus(), dly = bus();
const pan = (x) => Math.max(-1, Math.min(1, x));

// ---------- JINGLE: Nachrichten-Fanfare + Pauke, Titel stempelt ----------
const fan = [['C4', 0, 0.5], ['G4', 0.5, 0.5], ['C5', 1, 1.2], ['E5', 2, 0.4], ['D5', 2.5, 0.4], ['G5', 3, 2.2]];
for (const [n, b, d] of FANFARE ? fan : []) {
  const t = ev.jingle + b * BEAT;
  const a = I.brassNote(m(n), d * BEAT, { bright: 0.9 }), lo = I.brassNote(m(n) - 12, d * BEAT, { bright: 0.7, seed: 5 });
  brass.addStereo(a.L, a.R, t, 0.28); brass.addStereo(lo.L, lo.R, t, 0.14); verb.addStereo(a.L, a.R, t, 0.12);
}
if (FANFARE) drums.addMono(I.timpani(m('C2'), { decay: 1.2 }), ev.jingle, 0.6);
if (FANFARE) drums.addMono(I.timpani(m('G1'), { decay: 1.6 }), ev.jingle + 3 * BEAT, 0.5);
drums.addMono(I.crash(3), ev.jingle, 0.25, 0.2);
for (let i = 0; i < 8; i++) drums.addMono(I.timpani(m('C2'), { decay: 0.3 }), T(1, 2) + i * BEAT / 4, 0.12 + i * 0.03); // Wirbel in die erste Wetterlage

const kicks = [];
if (!GENRE) {
// ---------- Groove ab Takt 2: leichter Beat, Shaker, Clap auf 2 und 4 ----------
const K = I.kick({ tail: 0.22 }), CL = I.clap(), HC = [I.hat(false, 11), I.hat(false, 12)], CR = I.crash(18);
const SH = [I.shaker(1, 15), I.shaker(0.6, 16)];
clock.eachStep(2, 14, 16, (t, b, s) => {
  if (s % 8 === 0) { drums.addMono(K, t, 0.65); kicks.push(t); }
  if (s === 10) drums.addMono(K, t, 0.35);
  if (s % 8 === 4) { drums.addMono(CL, t, 0.32); verb.addMono(CL, t, 0.15); }
  if (s % 2 === 0) drums.addMono(SH[s % 4 === 0 ? 1 : 0], t, 0.12, 0.35);
  if (s % 4 === 2) drums.addMono(HC[(s / 2) % 2], t, 0.1, -0.3);
});
for (const t of ev.cuts) { drums.addMono(CR, t, 0.22, -0.2); fx.addMono(I.noiseSweep(0.5, 6000, 900, { q: 0.7, pink: true }), t, 0.18); }

// ---------- Bass ----------
clock.eachStep(2, 14, 8, (t) => {
  const c = sc.chordAt(t); if (!c) return;
  const s = Math.round(clock.beatPos(t) * 2) % 8;
  const R = c.bass + 12;
  if (s === 0 || s === 3 || s === 4 || s === 6) bass.addMono(I.bass(s === 6 ? R + 7 : R, BEAT / 2 * (s === 0 ? 1.4 : 0.8), { sub: 0.7 }), t, 0.45);
});
bass.addMono(I.bass(m('C2'), 2.6, { bright: 0.3, sub: 1 }), T(14), 0.45);

// ---------- Flächen ----------
for (const c of sc.chords) {
  for (const n of c.notes) { const { L, R } = I.padNote(n, c.t1 - c.t0 + (c.t0 >= T(14) ? 1.2 : 0.2), { cutoff: 1300, attack: 0.3, release: 1.2 }); pad.addStereo(L, R, c.t0, 0.06); }
}
// E-Piano-Akkorde auf den Offbeats (Moderations-Feeling)
clock.eachStep(2, 12, 8, (t) => {
  const s = Math.round(clock.beatPos(t) * 2) % 8;
  if (s !== 1 && s !== 5) return;
  const c = sc.chordAt(t); if (!c) return;
  for (const n of c.notes) keys.addMono(I.epiano(n + 12, 0.25), t, 0.035, 0.15);
});

} else {
  // Genre-Paket: Takt 0–2 nur Akkorde + Bass (Intro), ab Takt 2 mit Schlagzeug
  const buses = { drums, bass, pad, keys };
  Genre.play(GENRE, { clock, from: 0, to: 2, chordAt: sc.chordAt, buses, drums: false, gain: 0.8 });
  Genre.play(GENRE, { clock, from: 2, to: 14, chordAt: sc.chordAt, buses, kicks, fill: [3, 5, 7, 9, 11] });
  Genre.play(GENRE, { clock, from: 14, to: 15, chordAt: sc.chordAt, buses, drums: false, bassline: false });
  if (GENRE === 'lofi') fx.addMono(I.vinyl(DURATION), 0, 0.35); // Plattenknistern (Tape-Effekt nicht, sonst leiert die Stimme)
  for (const t of ev.cuts) fx.addMono(I.noiseSweep(0.5, 6000, 900, { q: 0.7, pink: true }), t, 0.12);
  if (!FANFARE) { // statt Fanfare: ein Akkord im Stil des Genres auf dem Jingle
    const L = Genre.lead(GENRE);
    for (const [i, n] of ['C4', 'E4', 'G4', 'C5'].entries()) { const x = L(m(n), 2.4); if (x.L) keys.addStereo(x.L, x.R, ev.jingle + i * 0.07, 0.12); else keys.addMono(x, ev.jingle + i * 0.07, 0.12); }
  }
}
// ---------- HEIZUNG: Sonnenstrahlen, je einer pro Schlag, Marimba aufwärts ----------
for (const r of sc.sunRays) { const x = I.marimba(r.midi); lead.addMono(x, r.t, 0.16, pan(-0.3 + r.i * 0.2)); verb.addMono(x, r.t, 0.1); }
// ---------- SANITÄR: Tropfen auf jeder Achtel, Pizzicato ----------
for (const d of sc.rain) { const x = I.pizz(d.midi); lead.addMono(x, d.t, 0.7, pan(d.x * 1.2 - 0.6)); fx.addMono(I.pop(2600 + d.x * 900, 20 + d.k), d.t + 0.05, 0.05, pan(d.x - 0.5)); }
// ---------- KLIMA: Schneeflocken, Spieluhr ----------
for (const f of sc.snow) { const x = I.musicBox(f.midi); keys.addMono(x, f.t, 0.09, pan(f.x * 1.2 - 0.6)); verb.addMono(x, f.t, 0.16); dly.addMono(x, f.t, 0.07); }
// ---------- BAUTEILE: Zähler 0 → 52, Holz-Ticks, Ankunft mit Stab ----------
for (const [i, t] of sc.count.ticks.entries()) drums.addMono(I.woodTick(1 + i * 0.07), t, 0.25, 0.2);
{ const st = I.brassNote(m('G4'), 0.35, { stab: true }); brass.addStereo(st.L, st.R, sc.count.t1, 0.3); fx.addMono(I.pop(1200, 77), sc.count.t1, 0.2); }
// ---------- OFFLINE: Empfangsbalken fallen (Blips abwärts), dann der Haken ----------
for (const b of sc.bars) fx.addMono(I.pulse(b.midi, 0.12, { duty: 0.25, decay: 0.08 }), b.t, 0.5, 0.25);
for (const [i, f] of ['C5', 'E5', 'G5', 'C6'].entries()) { const x = I.bell(mtof(m(f)), 0.9, 1.4, 3.5); keys.addMono(x, ev.offlineCheck + i * 0.04, 0.09, pan(-0.2 + i * 0.15)); }
fx.addMono(I.pop(1500, 91), ev.offlineCheck, 0.25);

// ---------- SCHLUSS: Fanfare wieder, Sonne geht auf, Logo-Glocken ----------
for (const [n, b, d] of FANFARE ? [['C5', 0, 0.5], ['E5', 0.5, 0.5], ['G5', 1, 1.5]] : []) {
  const t = ev.sunUp + b * BEAT; const a = I.brassNote(m(n), d * BEAT); brass.addStereo(a.L, a.R, t, 0.22); verb.addStereo(a.L, a.R, t, 0.1);
}
fx.addMono(I.subBoom(1.2), ev.sunUp, 0.3);
for (const [i, f] of ['G5', 'C6', 'E6', 'G6'].entries()) keys.addMono(I.bell(mtof(m(f)), 1.4, 1.6, 3.5), ev.logo + i * 0.06, 0.07, pan(-0.3 + i * 0.2));
if (FANFARE) for (const f of ['C4', 'E4', 'G4', 'C5']) { const a = I.brassNote(m(f), BEAT * 2.5); brass.addStereo(a.L, a.R, T(14), 0.1); }

// ---------- SPRECHER ----------
// Vorrang: die ElevenLabs-Aufnahme (voices/elevenlabs/, erzeugt mit `node elevenlabs.js`). Sonst Piper.
const outDir = path.join(__dirname, 'out');
const TAKE = path.join(__dirname, 'voices', 'elevenlabs', 'take.json');
const voice = new Bus(N);
let VOX;
if (fs.existsSync(TAKE)) {
  // Je Wetterlage beide Zeilen als ein Block aus der Aufnahme (die natürliche Pause dazwischen bleibt),
  // Start kurz nach dem Taktstrich. Wortzeiten kommen aus den Zeitmarken je Buchstabe.
  const tk = JSON.parse(fs.readFileSync(TAKE, 'utf8'));
  const src = Voice.decode(path.join(path.dirname(TAKE), 'take.mp3'));
  let s2 = 0, c = 0; for (let i = 0; i < src.length; i++) if (Math.abs(src[i]) > 0.01) { s2 += src[i] * src[i]; c++; }
  const g = Math.min(6, 0.12 / Math.sqrt(s2 / Math.max(1, c))); // gleiche Sprachlautstärke wie bei Piper
  const PRE = 0.06, POST = 0.15, lines = [];
  for (const v of sc.VO) {
    const A = tk.lines.find((l) => l.bar === v.bar && l.slot === 'a'), B = tk.lines.find((l) => l.bar === v.bar && l.slot === 'b');
    const from = Math.max(0, A.t - PRE), to = Math.min(src.length / SR, B.end + POST);
    const at = sc.VO_START(v.bar), shift = at - from;
    const limit = v.bar >= 12 ? DURATION - 1.2 : T(v.bar + 2) - 0.05;
    if (at + (to - from) > limit) console.warn(`Achtung: Sprecher in Takt ${v.bar} endet bei ${(at + to - from).toFixed(2)}s, Abschnitt endet ${limit.toFixed(2)}s`);
    const seg = src.slice(Math.round(from * SR), Math.round(to * SR));
    for (let i = 0; i < 240 && i < seg.length; i++) { seg[i] *= i / 240; seg[seg.length - 1 - i] *= i / 240; } // 5 ms Blenden
    voice.addMono(seg.map((x) => x * g), at, 1);
    for (const l of [A, B]) lines.push({
      t: +(l.t + shift).toFixed(3), end: +(l.end + shift).toFixed(3), text: l.say, who: 'mod',
      ...(l.say !== l.display ? { display: l.display } : {}),
      words: l.words.map((w) => ({ w: w.w, t: +(w.t + shift).toFixed(3), end: +(w.end + shift).toFixed(3) })),
    });
  }
  VOX = { engine: 'elevenlabs', voice: tk.voice, model: tk.model, lines, mouth: Voice.mouthTrack(voice, 30) };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'voice.json'), JSON.stringify(VOX));
} else {
  const ENGINE = fs.existsSync(process.env.PIPER_MODEL) ? 'piper' : 'none';
  // 1. Durchgang: Länge jeder Zeile messen (wird zwischengespeichert)
  const sayA = (v) => v.sayA || v.a, sayB = (v) => v.sayB || v.b;
  const probe = Voice.speak(sc.VO.flatMap((v) => [{ at: 0, text: sayA(v) }, { at: 0, text: sayB(v) }]), { out: outDir, engine: ENGINE, save: false });
  const durOf = (text) => { const l = probe.lines.find((x) => x.text === text.replace(/\s+/g, ' ').trim()) || probe.lines.find((x) => x.text.startsWith(text.slice(0, 12))); return l ? l.end - l.t : 2.5; };
  const lines = [];
  for (const v of sc.VO) {
    const a = sc.VO_START(v.bar), b = a + durOf(sayA(v)) + sc.VO_GAP, end = b + durOf(sayB(v));
    const limit = v.bar >= 12 ? DURATION - 1.2 : T(v.bar + 2) - 0.05;
    if (end > limit) console.warn(`Achtung: Sprecher in Takt ${v.bar} endet bei ${end.toFixed(2)}s, Abschnitt endet ${limit.toFixed(2)}s`);
    lines.push({ at: a, text: sayA(v), who: 'mod', ...(v.sayA ? { display: v.a } : {}) }, { at: b, text: sayB(v), who: 'mod', ...(v.sayB ? { display: v.b } : {}) });
  }
  // 2. Durchgang: platzieren, out/voice.json schreiben (Wortzeiten + Mundbewegung)
  VOX = Voice.speak(lines, { out: outDir, engine: ENGINE, length: DURATION });
  VOX.bus.mixInto(voice, 1);
}
console.log(`Sprecher: ${VOX.engine}, ${VOX.lines.length} Zeilen, letzte endet bei ${VOX.lines[VOX.lines.length - 1].end.toFixed(2)}s`);

// ---------- Mix ----------
MIX.sidechain([pad, bass], kicks, { depth: 0.35 });
MIX.duck([drums, bass, pad, keys, lead, brass, fx, verb, dly], voice, { depth: 0.5, attack: 0.02, release: 0.35, threshold: 0.03 });
const stems = {
  voice, drums, bass, pad, keys, lead, brass, fx,
  verb: reverb(verb, { room: 0.8, damp: 0.4 }),
  dly: pingpong(dly, BEAT * 0.75, 0.3, 3500),
};
const GAIN = { voice: 2.2, drums: 0.45, bass: 0.7, pad: 2.2, keys: 1.2, lead: 1.6, brass: 1.6, fx: 0.8, verb: 1, dly: 1 };
if (MUSIK === 'keine') for (const k of Object.keys(GAIN)) if (k !== 'voice') GAIN[k] = 0; // ohne Musik: nur der Sprecher
const out = outDir;
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 25);
MIX.fadeOut(mix, DURATION - 1.2, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : null });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`Musik: ${MUSIK}`);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''})`);
