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
| `stilus-3-15-penzugyek-uj.css` | Pénzügyek: Áttekintés (a korábbi Összkép + Hónap · keretek), Vagyon, Tranzakciók, Tervező felülete (`.pu-` előtag). A „még elkölthető” összeget a `pzKoltheto` számolja; a tárcák, vagyonelemek, kintlévőségek és tartozások egy oldalon vannak (`renderPzStNetto`) |
| `08-negyedeves.js` | Negyedéves / Incentive, Erfolgsjournal |
| `09-ugyfelek.js` | 10 perces és 2 órás füzet, elemzőfüzet, ügyletek |
| `10-edzes.js` | edzés |
| `11-privat.js` | a privát rész (szokások, olvasás, egészség, feladatok, Ma oldal …) |
| `12-kozos-vege.js` | közös sor-megnyitás, ajánlási fa, globális kereső, képnéző, Mai nap |
| `13-statisztika.js` | Statisztika → Mutatók: az elemzés-találkozó időmérése, havi pillanatkép a vezetőnek, csapat-mátrix és munkatárs-nézet |
| `14-iroda.js`, `stilus-3-13-iroda.css` | Iroda beosztás: a közös IRODABEOSZTÁS Google-táblázat heti nézete (fülenként egy hét, irodánként órás sorok); Forgách utcai naptáreseménynél mentés után irodaválasztó, és „Keresztnév (E)” beírása; a vezető kézzel is beírhat/törölhet. A táblázat-jog külön, gombnyomásra kérve (`connectSheets`, `auth.js`) |
| `modul.js` | Firebase-es modulszkript (bejelentkezés, adatbetöltés) – az `auth.js`-t importálja |
| `stilus-3-01-terv-tervezet.css`, `stilus-3-02-stoa.css`, `app-2.js` | tervezés és Tervezet-készítő V2, a Stoa (privát rész) dizájnja, késői szkriptek |
| `stilus-3-05-komponensek.css` | **közös komponensek** (oldalfejléc, fülválasztó, kapcsoló) – utolsóként töltődik be, felülírja a régi, oldalankénti változatokat |

## Szabályok

- **Közös komponensek** – új vagy átdolgozott oldalon ezeket használd, ne saját változatot:
  - oldalfejléc: `sfLapFej(cim, alcim, jobbOldal)` (`00-kozos.js`) – bal oldalt a 24px-es cím és az alcím,
    jobb oldalt a gombok, a **fülválasztó / kapcsoló mindig a jobb szélen** (sosem a cím fölött);
  - fülválasztó: `<div class="sf-seg"><button class="on">…</button>…</div>`;
  - be/ki kapcsoló: `<label class="sf-kapcs"><input type="checkbox"><i></i><span>Felirat</span></label>`.
  Átállítva eddig: a Vezetői rész (IDD, GST, Tudásbázis/Bedolgozás, Telefonparty, Kiértékelő telefon) és a Control/Elemzések.

- **Elemzőfüzet PDF** (`efPdfKitolt`, `09-ugyfelek.js`): nem új PDF-et rajzol, hanem a szabványos, kitölthető
  OVB „Pénzügyi elemzés” űrlap (`elemzo/penzugyi-elemzes.pdf`) mezőibe írja az online füzet adatait, ugyanazzal a
  megfeleltetéssel (`EFP_TX`, `EFP_TABLA`, `EFP_JEL`), amellyel a PDF beolvasása dolgozik. Ha a sablon mezői változnak,
  ott kell javítani. Az ékezetek (ő, ű) miatt a `fonts/LiberationSans-Bold.ttf` (Arial-kompatibilis, OFL) van beágyazva.
- **Ügyféladat-védelem** (`09-ugyfelek.js` vége, `vd*`): a „Törlés” csak Kukába tesz (`clients.torolve`);
  visszaállítani a vezető / csapat-admin / admin, véglegesen törölni csak az admin tud (firestore.rules). Mentés előtt
  (`sfVedelemMentes`, a modul.js `sfSaveClient`-jéből) az előző állapot a `client_verziok`-ba kerül, ha mező ürül,
  lista rövidül, státusz / kezelő változik – egyébként szerkesztésenként legfeljebb 30 percenként. A fontos műveletek a
  `naplo`-ba. Felület: Beállítások → Vezetői → Kuka / Napló, a kartonon „Verziók” fül. A szabályokat kézzel kell élesíteni.
- **Házi feladat PDF** (`hfKeszit` / `hfPdf`, `09-ugyfelek.js`): „Termék-felülvizsgálathoz szükséges adatok,
  dokumentumok” – a Tervezet-készítő oldalstílusával (`.tvp.hf`, html2canvas + pdf-lib), a jelölt meglévő szerződések
  témaköreiből (`HF_TEMAK`). A tételek a Beállítások → Vezetői → „Házi feladat – bekérendő adatok” pontban
  (`config/hazifeladat`, csak admin menti). Határidő: `lp.datum` előtti nap. A pillanatkép az ügyfélrekordba kerül
  (`r.hazifeladat`), a kartonon a „Házi feladat” fülön újra letölthető, a beérkezett tételek kipipálhatók.

- **Ajánláskérő** (`ak*`, `09-ugyfelek.js`): a kártya közepén mindig egy kérdés (`akLep`), a válasz a kártya rekeszébe
  repül (`akValasz`). Rekesz csak a már elhangzott kérdésnek van – előre nem látszik, mennyi kérdés jön még. A rekeszre
  kattintva a kérdés újra középre kerül. Az alsó „Kész” előbb az összesítő listát mutatja (`akLista`), onnan a „Kész” veszi fel
  az ajánlottakat a 10 perces füzetbe (`akKesz`).

- **Karrierterv** (`kt*`, `modul.js`): a Karrier-létra (pipák `done_*`, a szintek dátuma)
  itt szerkeszthető, a Struktúra oldalon már nincs panel. A „Miért akarom?” (`miert.*`) a Csendes PG oldalsávjából (`pgMiertAblak`). Mentés: `saveKarrierLetraMezok` (merge, csak a megadott kulcsok),
  a terv: `saveKarrierTerv`. A célszint dátuma és a terv célnapja egy és ugyanaz (`ktCelDatum`). A szintek kritériumai a
  `KARRIER_TIERS` listában (a Csendes PG is innen olvassa).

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
