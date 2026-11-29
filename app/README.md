# Az app kódja

Az `index.html` csak a váz (HTML + pár apró indító szkript). A stílusok és a szkriptek itt vannak,
és az `index.html` ebben a sorrendben tölti be őket:

| Fájl | Tartalom |
|---|---|
| `stilus-1-01-alap.css` … `stilus-1-09-kontraszt-egyeb.css`, `stilus-2.css` | a fő stílusok, témakörönként (alap, ügyfelek, elemzés/prezi/csapat, tervek, naptár/feladatok, pénzügyek, mobil/téma/privát, kontraszt) |
| `00-kozos.js` | közös függvények, amelyeket több fájl már **betöltéskor** használ |
| `01-kezdolap.js` | tárolás, kezdőlap: heti terv, 3-2-1, Hívólista, INFO, oldalváltás |
| `02-prezentaciok.js` | sablonok, diaszerkesztő, prezentációk |
| `03-vizsgak.js` | IDD- és GST-vizsga |
| `04-csapat.js` | Tudástár és Control, Telefonparty, Csapatterv |
| `05-felulet.js` | oldal-hozzáférés, SZEM, menük, téma, mobil menü |
| `06-terv.js` | havi terv, aktuális hét, éves terv |
| `07-penzugyek.js` | pénzügyek (Stoa) |
| `08-negyedeves.js` | Negyedéves / Incentive, Erfolgsjournal |
| `09-ugyfelek.js` | 10 perces és 2 órás füzet, elemzőfüzet, ügyletek |
| `10-edzes.js` | edzés |
| `11-privat.js` | a privát rész (szokások, olvasás, egészség, feladatok, Ma oldal …) |
| `12-kozos-vege.js` | közös sor-megnyitás, ajánlási fa, globális kereső, képnéző, Mai nap |
| `modul.js` | Firebase-es modulszkript (bejelentkezés, adatbetöltés) – az `auth.js`-t importálja |
| `stilus-3-01-terv-tervezet.css`, `stilus-3-02-stoa.css`, `app-2.js` | tervezés és Tervezet-készítő V2, a Stoa (privát rész) dizájnja, késői szkriptek |

## Szabályok

- A CSS-fájlok sorrendje a kaszkád miatt számít: ugyanaz a szabály a későbbi fájlban felülírja a korábbit.
  Új stílus a témájához illő fájl végére kerüljön.

- A `00`–`12` fájlok **egy közös globális térben** futnak (sima `<script>`, nem modul), ezért egymás
  függvényeit szabadon hívhatják – de csak akkor, amikor a hívott fájl már betöltődött.
- **Betöltéskor** (legfelső szinten, vagy egy azonnal lefutó függvényben) csak a saját vagy egy korábbi
  fájl függvényét szabad hívni. Ha egy új funkció ezt megkívánja, a függvény kerüljön a `00-kozos.js`-be.
  Eseménykezelőben, `setTimeout`-ban stb. bármelyik fájl függvénye hívható.
- Ugyanazt a függvénynevet ne deklaráld két fájlban, és egy másik fájlban lévő függvényt csak akkor
  burkolj be (`f = function(){…}`), ha a deklarációja korábbi fájlban van.
- Az `auth.js` verziója (`?v=…`) a `modul.js`-ben és a `login.html`-ben van – az `auth.js` minden
  módosításakor mindkettőben emeld.
- A `?v=__SF_BUILD__` jelölést a deploy (GitHub Actions) a commit-azonosítóra cseréli, így kiadás után
  a böngésző és a service worker mindig az új fájlokat tölti be.
