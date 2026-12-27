# Szemed a pályán, játsszunk vasutat!

Stratégiai vasutas társasjáték Magyarország vasúttérképén, 2–6 játékosnak.
Ötlet és szabályok: Sebestyénné Fehérvári Márta.

- Egyszerű és összetett (gazdasági) nehézségi fokozat
- Gépi ellenfelek, egy gépen felváltva is játszható
- Többjátékos mód kóddal (a hiányzó helyekre botok kerülnek)
- Három nézet: 2D térkép, 3D térkép és 3D asztal az Escape from Sági tantermében, ahol a játékosok és a botok körbeülik a játéktáblát
- Követő kamera: ráközelít a lehetséges lépésekre és a mozgó vonatokra
- Valósághű magyar mozdonyok (Szili, Szergej, Nohab…) 2D-ben és 3D-ben is
- Saját avatar: bőrszín, frizura, hajszín, sapka (forgalmista, kalauz, baseball), szemüveg
- Beállítások: nézet, téma, térképstílus, ikonok, színek, tempó

Az egész játék egyetlen fájl (`index.html`), nem kell hozzá szerver vagy telepítés. A 3D nézetek a [three.js](https://threejs.org) könyvtárat töltik be a netről, ezért azokhoz internetkapcsolat kell; a 2D nézet anélkül is megy.

## Futtatás a saját gépen

Kattints duplán az `index.html` fájlra, és megnyílik a böngészőben.

## Többjátékos mód

A házigazda a **Többjátékos → Szoba létrehozása** gombbal kap egy 5 betűs kódot.
A többiek ugyanezt az oldalt nyitják meg, és a **Csatlakozás kóddal** mezőbe beírják a kódot.

A gépek közvetlenül kapcsolódnak egymáshoz (WebRTC, [PeerJS](https://peerjs.com)). Ehhez a PeerJS ingyenes nyilvános közvetítő szerverét használja a játék, ezért:
- internetkapcsolat kell hozzá;
- néhány céges vagy iskolai wifi tiltja az ilyen kapcsolatot – ilyenkor mobilnettel általában megy;
- a játék a házigazda böngészőjében fut: ha ő bezárja az oldalt, a parti véget ér.
