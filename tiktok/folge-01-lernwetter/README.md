# Folge 01 – Das SHK-Lernwetter (TikTok, 9:16, ca. 44 s)

Ein Handwerker moderiert wie beim Wetterbericht im Studio. Versetzt hinter ihm steht eine Videowand mit der Azubi-SHK-App.
Heizung = sonnig, Sanitär = Regen, Klima = Frost, dazu 52 Bauteile, Offline-Modus und „Prüfung: sonnig“.

Gebaut mit dem Animation-Studio-Skill: Bild und Musik werden komplett im Code erzeugt, ohne npm-Pakete.
Der Moderator spricht mit der ElevenLabs-Stimme **„Liam“** (Modell Eleven v3, mit Regieanweisungen wie *fröhlich* und *begeistert*).
Mund und Untertitel folgen der Stimme Wort für Wort, die Musik wird unter der Sprache leiser.
Falls die ElevenLabs-Aufnahme fehlt, spricht ersatzweise die Piper-Stimme „Thorsten“.

**KI-Stimme:** Das Video beim Posten in TikTok als KI-generiert kennzeichnen. Mit dem kostenlosen ElevenLabs-Plan ist keine
kommerzielle Nutzung erlaubt und ElevenLabs muss genannt werden; für Monetarisierung braucht es einen bezahlten Plan.

## Dateien
- `score.js`: Zeitplan (Abschnitte, Sprechertext, Ereignisse). Gilt für Musik und Bild.
- `film.js`: Bild (Studio, Videowand, Moderator, Bauchbinden, Untertitel)
- `song.js`: Musik (Fanfare, Groove, Klänge für Sonne, Regen und Schnee)
- `assets/`: Screenshots der App (Version 20) + App-Icon
- `screenshots.js`: erzeugt die Screenshots neu aus `../../index.html` (Playwright)
- `Sprechertext.txt`: der gesprochene Text mit Zeitmarken
- `elevenlabs.js`: nimmt den Sprechertext bei ElevenLabs auf → `voices/elevenlabs/take.mp3` + `take.json` (Zeitmarken), eingecheckt
- `voices/`: Piper-Stimmmodell als Ersatz (die `.onnx`-Datei ist 114 MB groß und nicht eingecheckt, siehe unten)

## Video neu erzeugen
Voraussetzungen: Node 22+, ffmpeg, Chrome/Chromium, Piper (`pip install piper-tts`) und das Stimmmodell:

```bash
cd tiktok/folge-01-lernwetter/voices
curl -L -O https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/high/de_DE-thorsten-high.onnx
# die eingecheckte .onnx.json gehört dazu (length_scale 0.9 = etwas flotter gesprochen)
```

```bash
cd tiktok/folge-01-lernwetter
LUFS=-14 node song.js           # Stimme + Musik -> out/music.wav, out/voice.json
node engine/render.js video     # Bild     -> out/video.mp4 (dauert ein paar Minuten)
node engine/render.js mux       # fertig   -> out/folge-01-lernwetter.mp4
node engine/render.js verify    # Ton/Bild synchron prüfen
```

Texte ändern: in `score.js` unter `VO`, danach neu aufnehmen:

```bash
NODE_USE_ENV_PROXY=1 ELEVENLABS_API_KEY=… node elevenlabs.js   # ca. 630 Zeichen = 630 Credits
```

Die Regieanweisungen je Zeile stehen in `elevenlabs.js` (`TAGS`). Aussprache: in `score.js` (`sayA`/`sayB` = abweichende Aussprache, z. B. „Es Ha Ka“ für SHK).
Ohne Stimmmodell läuft alles weiter, der Moderator bleibt dann aber stumm.
`out/` wird nicht eingecheckt.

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
