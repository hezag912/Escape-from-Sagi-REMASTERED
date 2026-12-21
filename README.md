# Escape from Sági REMASTERED

Belső nézetes 3D-s iskolai horrorjáték, böngészőben fut. Telepíteni és fordítani semmit sem kell.

![Főmenü](icons/kepernyokep.jpg)

## Kitétel az internetre (GitHub Pages)

1. A GitHubon jobb felül **+**, majd **New repository**. Adj nevet, például `escape-from-sagi`, legyen **Public**, és **Create repository**.
2. Az új oldalon kattints az **uploading an existing file** linkre.
3. Csomagold ki a zipet, nyisd meg a mappát, és húzd be a **teljes tartalmát** (az `index.html` legyen legfelül, ne egy almappában). Alul **Commit changes**.
4. **Settings**, bal oldalt **Pages**, a *Branch* legyen `main` és `/ (root)`, majd **Save**.
5. Egy-két perc múlva ezen a címen játszható: `https://FELHASZNALONEV.github.io/escape-from-sagi/`

## Telefonon

Fektetve az igazi. iPhone-on Safariban: **Megosztás**, majd **Főképernyőhöz adás**. Onnan indítva teljes képernyős. Androidon indításkor magától teljes képernyőre vált.

## Irányítás

| | Gépen | Telefonon |
|---|---|---|
| Mozgás | W A S D | bal hüvelykujj |
| Nézelődés | egér | jobb hüvelykujj |
| Használat, labda | E | nagy gomb jobb lent, illetve a gyűrű |
| Kúszás | C | Kúszás gomb |
| Telefon | bal klikk | Telefon gomb |
| Másik kamera | Q, görgő, 1-4 | Kamera gomb |
| Átvezető kihagyása | Enter | Kihagyás |
| Szünet | Esc | szünet gomb |

## Fájlok

- `index.html`: az oldal váza és a menük
- `css/style.css`: megjelenés, a telefonos elrendezés is
- `js/game.js`: a teljes játék. A nehézség a fájl elején, a `CFG` és a `DIFF` sorban hangolható, Sági járőrözése az `AWAY` és a `PT` sorban.
- `vendor/`: three.js r128 (MIT licenc)
- `fonts/`: Cabin, Cabin Sketch, Caveat, Metal Mania (SIL Open Font License)

Kipróbálás a saját gépen: nyisd meg az `index.html` fájlt a böngészőben.

Minden szereplő kitalált.
