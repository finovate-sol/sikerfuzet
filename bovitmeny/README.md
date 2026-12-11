# Sikerfüzet Chrome-bővítmény (Erfolgsjournal, KGFB)

A `chrome/` mappa egy Chrome / Edge bővítmény (Manifest V3). Az Erfolgsjournal oldalán fut:

- A Sikerfüzet Havi tervének **„Kitöltés az Erfolgsjournalban”** gombja megnyitja a hónapot, a számokat a cím `#sfej=…`
  részében adja át (a `korai.js` elmenti a bővítmény tárhelyére és kiveszi a címből).
- A havi oldalon középen (modalként) megjelenik a Sikerfüzet ablaka – **magától nem indul semmi**, választani kell:
  - *Heti átvitel*: a lezárandó hét (szombat 22:00-tól a folyó, előtte az előző hét) kitöltése és validálása,
    valamint a következő hét előkészítése (Cél, 3-2-1, időpontok);
  - *Egész hónap*: minden hét kitöltése (+ a havi célok és a képlet), a lezárt heteknél validálással – lemaradás pótlására;
  - *Csak a havi célok és a képlet*.
- A validálás (*Hét lezárása*) előtt mindig rákérdez; a háttérre kattintva a panel a sarokba áll, hogy a hetet át lehessen nézni.
- A heti oldalak *Heti tervezés* naptárába az ügyfél-időpontokat (címben `(E)`, `(TA)`, `(SZ)`) is beírja az *Új időpont*
  ablakon át; az átvitteket megjegyzi (`sfejKesz`), így nem duplikál.
- Belépőoldalon magától belép a Sikerfüzet *Beállítások → Kapcsolatok* részében megadott e-maillel és jelszóval
  (a Sikerfüzet csak az adott eszközön tárolja; a bővítmény a `sfejBelep` kulcson). Hibás adatokkal nem próbálkozik újra.
- A panel jobb felül látszik; a heti oldalon egy kiválasztott hét kézzel is kitölthető.

A mezőket a feliratuk alapján keresi, nem az Erfolgsjournal belső kódja alapján.

## KGFB / Casco kalkulátor (`kgfb.js`)
- A tanácsadó saját kalkulátor-linkje (biztositasbazis.net) a Sikerfüzet *Beállítások → Kapcsolatok* részében adható meg.
- A Tervezet-készítő *KGFB kalkuláció* ablakában a forgalmi és a jogosítvány fotójából szövegfelismeréssel (a böngészőben)
  kitöltjük az adatokat; a *Kalkuláció indítása* átadja őket a bővítménynek (`jelzo.js` → `sfkgfbAdat`) és megnyitja a linket.
- A `kgfb.js` a kalkulátor oldalán a mezők **felirata** alapján tölt ki (szövegmező, dátum, lenyíló, Igen/Nem, csempe),
  és a *TOVÁBB* gombbal halad; a **nyilatkozatoknál megáll** (azokat a tanácsadó fogadja el), és ahol nem tud kitölteni
  egy kötelező mezőt, pirossal keretezi és vár. A panelen ki lehet kapcsolni az automatikus továbblépést.
- A *Tarifálás eredménye* oldalról kiolvassa az indexdíjat, a bónuszt és az ajánlatokat (biztosító, éves díj, logó),
  és visszaküldi (`sfkgfbEredmeny` → `jelzo.js` → a Sikerfüzet lapja) – ebből készül a tervezet KGFB-oldala.
- *Napló másolása*: mit töltött ki és milyen feliratokat látott az oldalon – ha valami nem illeszkedik, ezzel javítható.

## Terjesztés
A GitHub Pages kiadás (`.github/workflows/deploy-pages.yml`) minden alkalommal `bovitmeny/sikerfuzet-ej.zip`-be
csomagolja a `chrome/` mappát. A Havi terv „Kitöltés az Erfolgsjournalban” gombja magától letölti, ha a bővítmény
nincs telepítve vagy régi (a `jelzo.js` a Sikerfüzet lapján jelzi a verziót, és ott veszi át a számokat is).

## Telepítés
1. ZIP kicsomagolása egy maradandó mappába.
2. `chrome://extensions` (Edge: `edge://extensions`) → *Fejlesztői mód* be.
3. *Kicsomagolt bővítmény betöltése* → a kicsomagolt mappa.

Frissítéskor: új ZIP kicsomagolása ugyanabba a mappába, majd a bővítmény kártyáján az ↻ (Újratöltés) gomb.
