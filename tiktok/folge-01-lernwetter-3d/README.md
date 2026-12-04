# Folge 01 – Das SHK-Lernwetter · 3D-Studio (Vorschlag)

Dieselbe Folge wie `../folge-01-lernwetter/` (gleicher Text, gleiche Stimme „Liam“, gleiche Musik), aber in einem
**echten 3D-Studio**, gebaut mit [three.js](https://threejs.org) (r170, MIT-Lizenz, liegt in `vendor/`):

- glänzender Boden mit Spiegelung, gebogene Rückwand mit LED-Leisten, die im Takt pulsieren und je Wetterlage die Farbe wechseln
- Scheinwerfer an Traversen mit sichtbaren Lichtkegeln, leuchtender Ring am Moderatorenpodest
- die Videowand ist ein 3D-Bildschirm mit Rahmen und Standfuß; darauf läuft die echte App (Regen, Schnee, Wetter-Symbol inklusive)
- Kameraarbeit wie im TV: Kranfahrt zum Start, pro Wetterlage ein neuer Kamerawinkel mit langsamer Fahrt
  (harter Schnitt auf dem Taktstrich), am Ende Rückfahrt in die Totale
- der Handwerker ist dieselbe 2D-Figur, steht aber an einem festen Punkt im Raum und wird mit der Kamera richtig skaliert

Die 2D-Fassung bleibt unverändert im Nachbarordner.

## Unterschiede zur 2D-Fassung
- `film.js`: Studio, Videowand und Kamera in 3D (`build3D`, `SHOTS`, `render3D`); Bauchbinde, Senderlogo und Untertitel wie gehabt
- `vendor/three.module.min.js` + `vendor/three-LICENSE`
- alles andere (`score.js`, `song.js`, `handwerker.js`, `voices/elevenlabs/`, `assets/`) ist eine Kopie

## Video neu erzeugen
```bash
cd tiktok/folge-01-lernwetter-3d
LUFS=-14 node song.js           # Stimme + Musik -> out/music.wav, out/voice.json
node engine/render.js video     # Bild (WebGL im Chrome) -> out/video.mp4
node engine/render.js mux       # fertig -> out/folge-01-lernwetter-3d.mp4
node engine/render.js verify    # Ton/Bild synchron prüfen
```

**KI-Stimme:** Beim Posten in TikTok als KI-generiert kennzeichnen (siehe README der 2D-Fassung zur ElevenLabs-Lizenz).

## Musikstil wählen
`song.js` kennt fünf Stile, alle im Takt des Bildes (80 BPM), die Klangeffekte zu Sonne, Regen und Schnee bleiben:

| `MUSIK=` | Stil |
|---|---|
| `keine` (Standard) | keine Musik, nur der Sprecher |
| `nachrichten` | TV-Wetter-Groove mit Fanfare |
| `lofi` | ruhiger Lo-Fi-Beat mit E-Piano und Plattenknistern |
| `hiphop` | Boom-Bap-Beat |
| `kino` | Orchester: Streicher, Pauke, Fanfare |
| `sommer` | lockerer Afrobeats-Groove mit Gitarre |

```bash
MUSIK=lofi LUFS=-14 node song.js && node engine/render.js mux   # das Bild muss dafür nicht neu gerendert werden
```
