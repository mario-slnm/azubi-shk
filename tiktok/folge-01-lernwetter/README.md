# Folge 01 – Das SHK-Lernwetter (TikTok, 9:16, ca. 35 s)

Ein Handwerker moderiert wie beim Wetterbericht im Studio. Versetzt hinter ihm steht eine Videowand mit der Azubi-SHK-App.
Heizung = sonnig, Sanitär = Regen, Klima = Frost, dazu 52 Bauteile, Offline-Modus und „Prüfung: sonnig“.

Gebaut mit dem Animation-Studio-Skill: Bild und Musik werden komplett im Code erzeugt, ohne npm-Pakete.

## Dateien
- `score.js`: Zeitplan (Abschnitte, Sprechertext, Ereignisse). Gilt für Musik und Bild.
- `film.js`: Bild (Studio, Videowand, Moderator, Bauchbinden, Untertitel)
- `song.js`: Musik (Fanfare, Groove, Klänge für Sonne, Regen und Schnee)
- `assets/`: Screenshots der App (Version 20) + App-Icon
- `screenshots.js`: erzeugt die Screenshots neu aus `../../index.html` (Playwright)
- `Sprechertext.txt`: Text mit Zeitmarken zum Einsprechen

## Video neu erzeugen
Voraussetzungen: Node 22+, ffmpeg, Chrome/Chromium.

```bash
cd tiktok/folge-01-lernwetter
node song.js                    # Musik    -> out/music.wav
node engine/render.js video     # Bild     -> out/video.mp4 (dauert ein paar Minuten)
node engine/render.js mux       # fertig   -> out/folge-01-lernwetter.mp4
node engine/render.js verify    # Ton/Bild synchron prüfen
```

Das Video enthält noch keine Stimme. Den Sprechertext in TikTok selbst einsprechen oder per Text-zu-Sprache einfügen.
`out/` wird nicht eingecheckt.
