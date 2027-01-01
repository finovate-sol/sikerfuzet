// A Sikerfüzet index.html-jéből kiszervezve – a betöltési sorrend az index.html-ben számít.
// ===== TERVEZET-KÉSZÍTŐ =====
// Az OVB-s kalkulációs PDF-ből (pl. „MEGTAKARÍTÁS KALKULÁCIÓ / TESZT ELEK RÉSZÉRE / GENERALI KABALA TERMÉK”)
// kiolvassa az adatokat, és ebből állít össze egy tervezetet az OVB-sablon elemeivel. A kalkuláció oldalai
// változtatás nélkül kerülnek a tervezetbe. A PDF a böngészőben olvasódik, nem töltődik fel sehova.
let tvAj = [], tvHiba = '', tvFut = '';
let tvTanSzerk = false, tvPop = '';   // 1. lépés: a tanácsadó adatai szerkesztés alatt; 2. lépés: nyitott beállító ablak
let tvLepes = 1;   // a bal oldal lépésenként: 1 kalkulációk, 2 ügyfél, 3 tartalom
// a PDF-ből kihagyott oldalak (az oldal kulcsa szerint) – új kalkuláció betöltésekor nem nullázódik, a kulcs a tartalmat követi
const tvKihagy = new Set();
let tvSorrend = [];   // az oldalak kézi sorrendje (oldalkulcsok) – az Előnézet lépésben állítható
let tvAlap = store.load('sf_tv_alap', null) || { ugyfel: '', hely: 'Budapest', tan: { nev: '', mnb: '', tel: '', email: '' },
    opc: { eloszo: true, kesobb: true, bizt: true, eszp: false, baleset: false, zarszo: true }, csomag: 'Standard' };
if(tvAlap.opc.bizt == null) tvAlap.opc.bizt = true;
// elemző (munkatárs): ha a tanácsadást ketten tartják (a vezető besegít az MT-nek) – nem kötelező
if(!tvAlap.elemzo) tvAlap.elemzo = { nev: '', mnb: '', tel: '', email: '' };
if(typeof tvAlap.fiokv !== 'string') tvAlap.fiokv = '';   // fiókvezető: csak a neve kerül a tervezetre (néma tanú, jóváhagyás nélkül)
// a második ember szerepe a tervezeten: elemző (alap) vagy gyakornok
const tvElemSzerep = () => (tvAlap.elemzo && tvAlap.elemzo.szerep) === 'gyakornok' ? 'gyakornok' : 'elemző';
if(tvAlap.opc.port == null) tvAlap.opc.port = true;
if(tvAlap.opc.osz == null) tvAlap.opc.osz = true;
if(!tvAlap.oszTema) tvAlap.oszTema = { megt: true, nyugd: true };
// összehasonlítás: témakörönként az ajánlott termék (a kalkuláció állandó azonosítója) – csak a munkamenetre
const tvOszAjanl = {};
const TV_OSZ_TEMA = { megt: 'Megtakarítás', nyugd: 'Nyugdíj' };
if(!Array.isArray(tvAlap.bankok)) tvAlap.bankok = ['raif-aktiv', 'otp', 'erste'];
// ===== Bankszámla oldal (Egyéb termékek) – OVB „Partneri online számlacsomagok”, 2026. november 1. =====
// Az adatokat az új kiadvány alapján itt kell frissíteni.
const TV_BANK_FORRAS = 'OVB – Partneri online számlacsomagok, 2026. november 1';
const TV_BANK_LEP = {
    cib: ['CIB ECO bankszámla igénylése online', 'A bankszámlaszerződés megkötése', 'A számla megtartása legalább 1 évig'],
    erste: ['Online számlanyitás net- / mobilbanki szolgáltatással – az előző 180 napban nem volt Erste lakossági számlája', 'Marketing-nyilatkozat és bankkártya igénylése a számlanyitáskor → 50 000 Ft',
        '2027.03.31-ig két egymást követő hónapban legalább havi 100 000 Ft jóváírás → +50 000 Ft', 'Havi 10 000 Ft-os Erste Future Program indítása → +50 000 Ft · a számla megtartása legalább 2 évig'],
    otp: ['Digitális számlanyitás az OTP MobilBankban (Selfie) – az előző 3 hónapban nem volt OTP lakossági számlája', 'Betéti kártya és Persely igénylése (45 napon belül)',
        '45 napon belül legalább 10 kártyás vásárlás, összesen min. 75 000 Ft értékben', '12 hónap hűségidő vállalása'],
    raif: ['Online számlanyitás – az előző 6 hónapban nem volt Raiffeisen lakossági számlája', 'Visa betéti kártya igénylése és aktiválása a 6. hónap végéig',
        'Legalább 1 csoportos beszedési megbízás a 6. hónap végéig', 'Belépés a Hűségprogramba – a számla megtartása legalább 1,5 évig'],
    uni: ['Online számlanyitás új ügyfélként (magyar állampolgár, nem UniCredit-ügyfél)', 'Havonta legalább a nettó minimálbérnyi (214 660 Ft) jóváírás átutalással',
        'Mastercard betéti kártya és mobilalkalmazás igénylése, aktiválása a 2. hónap végéig', 'A számla megtartása legalább 12 hónapig']
};
// [azonosító, bank, csomag, havidíj, feltétel, feltétel nélkül, utalás, készpénz (saját ATM), kártya éves díj, SMS, bónusz (Ft), bónusz szöveg, akció vége, hűségidő, lépések]
const TV_BANK = [
    ['cib-eco', 'CIB', 'ECO', '0 Ft', 'min. 214 662 Ft jóváírás/hó', '3 733 Ft/hó', '0 Ft 2 évig', 'havi 1. ingyenes (2 évig)', '2 évig 0 Ft, utána 7 060 Ft', '8 160 Ft/év', 30000, '30 000 Ft', '2026.12.31.', '1 év', 'cib'],
    ['cib-plusz', 'CIB', 'ECO PLUSZ', '0 Ft', 'min. 450 000 Ft jóváírás/hó', '7 677 Ft/hó', '0 Ft 5 évig', 'havi 1. ingyenes (5 évig)', '5 évig 0 Ft (Mastercard Gold)', '8 160 Ft/év', 0, '–', '–', '–', ''],
    ['erste', 'Erste', 'Privilégium 2.0 Partner', '0 Ft', 'min. 225 000 Ft egyösszegű jóváírás', '4 720 Ft/hó', '0 Ft 2030.03.01-ig', '156 Ft + 1,56%', '0 Ft 2030.03.01-ig', '0 Ft', 150000, 'akár 150 000 Ft', '2026.12.31.', '2 év', 'erste'],
    ['otp', 'OTP', 'Bázis – OTP TOP', '0 Ft (18 hónapig)', 'min. 200 000 Ft jóváírás (max. 2 részletben)', '449 Ft/hó (18 hónapig)', '400 000 Ft/hó-ig díjmentes', '172 Ft + 1,79%', '1. évben 0 Ft, utána 7 759 Ft', '0 Ft', 50000, '50 000 Ft', '2027.02.28.', '12 hónap', 'otp'],
    ['raif-aktiv', 'Raiffeisen', 'Aktív számla', '0 Ft', 'min. 214 662 Ft jóváírás (max. 2 részletben)', '2 608 Ft/hó', '50 000 Ft-ig 0 Ft (akció)', '1,25%, min. 1 033 Ft', '1. évben 0 Ft, utána 10 440 Ft', '3 132 Ft/év', 100000, '100 000 Ft', '2026.12.06.', '1,5 év', 'raif'],
    ['raif-pb', 'Raiffeisen', 'Premium Banking', '0 Ft', 'min. 400 000 Ft egyösszegű jóváírás', '16 239 Ft/hó', '1 M Ft/hó-ig díjmentes', '1,39% (havi első 2 díjmentes)', '1. évben 0 Ft, elengedhető', '2 592 Ft/év', 100000, '100 000 Ft', '2026.12.06.', '1,5 év', 'raif'],
    ['raif-pbp', 'Raiffeisen', 'Premium Banking Plus', '0 Ft', 'min. 700 000 Ft jóváírás vagy 10 M Ft megtakarítás', '23 817 Ft/hó', '1 M Ft/hó-ig díjmentes', '1,19% (havi első 3 díjmentes)', '1. évben 0 Ft, elengedhető', '2 592 Ft/év', 100000, '100 000 Ft', '2026.12.06.', '1,5 év', 'raif'],
    ['uni-nulla', 'UniCredit', 'Partner Aktív Nulla', '0 Ft', 'min. 214 662 Ft jóváírás/hó', '1 569 Ft/hó', 'mobilon díjmentes', 'havi 1. ingyenes', '1. évben 0 Ft, 2. évben 5 626 Ft', '0 Ft', 30000, '30 000 Ft', '2026.11.30.', '12 hónap', 'uni'],
    ['uni-prestige', 'UniCredit', 'Partner Prestige', '0 Ft', 'min. 600 000 Ft jóváírás/hó', '8 000 Ft/hó', 'díjmentes', 'díjmentes (belföldi ATM)', '0 Ft', '0 Ft', 30000, '30 000 Ft', '2026.11.30.', '12 hónap', 'uni']
].map(([id, bank, csomag, havi, felt, nelkul, utalas, atm, kartya, sms, bonusz, bonSz, vege, huseg, lep]) => ({ id, bank, csomag, havi, felt, nelkul, utalas, atm, kartya, sms, bonusz, bonSz, vege, huseg, lep }));
// van-e miből tervezetet készíteni: kalkuláció, vagy kalkuláció nélkül is pl. csak bankszámla / balesetvédelem / egészségpénztár
// Személybiztosítási ajánlat (PDF vagy kép) – változtatás nélkül, a tervezet keretébe téve
let tvSzb = [];   // { id, cim, tipus: 'pdf' | 'kep', bytes, meretek: [{ w, h }], kep (dataURL), _pdf }
async function tvSzbFajlok(files){
    for(const f of [...(files || [])]){
        const kep = /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|heic)$/i.test(f.name || ''), pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
        if(!kep && !pdf) continue;
        const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cim = String(f.name || 'Személybiztosítás').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        try {
            if(pdf){ const bytes = new Uint8Array(await f.arrayBuffer()), pdfjs = await regPdfJs(), d = await pdfjs.getDocument({ data: bytes.slice() }).promise, meretek = [];
                for(let n = 1; n <= d.numPages; n++){ const v = (await d.getPage(n)).getViewport({ scale: 1 }); meretek.push({ w: v.width, h: v.height }); }
                tvSzb.push({ id, cim, tipus: 'pdf', bytes, meretek, _pdf: d });
            } else {
                const url = URL.createObjectURL(f), im = await new Promise((ok, hiba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = hiba; i.src = url; });
                const k = Math.min(1, 2000 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
                cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
                tvSzb.push({ id, cim, tipus: 'kep', kep: cv.toDataURL('image/jpeg', .9), meretek: [{ w: cv.width, h: cv.height }] });
            }
        } catch(e){ tvHiba = `${f.name}: nem sikerült beolvasni (${e.message || e})`; }
    }
    renderTervezet();
}
// a feltöltött oldal helye a tervezet-oldalon (arányosan, középre igazítva)
const tvSzbHely = m => { const b = { x: 28, y: 180, w: 539, h: 842 - 180 - 54 }, k = Math.min(b.w / m.w, b.h / m.h), w = m.w * k, h = m.h * k; return { x: b.x + (b.w - w) / 2, y: b.y, w, h, s: k }; };
// ---- v2: ügyfél a nyilvántartásból (elemzőfüzet), célok, meglévő termékek felülvizsgálata, KGFB / lakásbiztosítás képek ----
let tvUgyfelI = -1;            // a kiválasztott ügyfél (registry index) – csak a munkamenetre
let tvFelulv = [];             // [{ n, regi, uj }] – éves díjak Ft-ban
const tvKepek = { kgfb: [], lakasb: [] };   // feltöltött kalkuláció-képek: { id, kep, w, h }
const TV_KEP_NEV = { kgfb: 'KGFB', lakasb: 'Lakásbiztosítás' };
const tvEfA = () => { const r = registry[tvUgyfelI]; return (r && r.elemzofuzet && r.elemzofuzet.a) || null; };
// az ügyfél céljai: előbb a két legfontosabb (★), aztán pontszám szerint (legalább 2 pont)
function tvCelokAuto(){
    const a = tvEfA(); if(!a) return [];
    const kiv = (Array.isArray(a['cel.kiv']) ? a['cel.kiv'] : []).filter(k => EF_CELOK.some(c => c[0] === k));
    const tobbi = EF_CELOK.map(c => c[0]).filter(k => !kiv.includes(k) && (parseFloat(a['cel.' + k]) || 0) >= 2).sort((x, y) => (parseFloat(a['cel.' + y]) || 0) - (parseFloat(a['cel.' + x]) || 0));
    return [...kiv, ...tobbi].slice(0, 4);
}
let tvCelSajat = [];           // a Célok kollázs képei (sorrendben): { id, kep, n (felirat), sab (sablon kulcs) }
const TV_CEL_MAX = 5;
const tvCelDb = () => tvCelSajat.length;
// sablonképek (prezi/tervezet/sablon – Unsplash, szabad felhasználás)
const TV_SABLON = [
    ['Lakás', [['sablon/lakas-1', 'Saját lakás'], ['sablon/lakas-2', 'Otthonos lakás'], ['sablon/lakas-3', 'Új lakás'], ['sablon/lakas-4', 'Tágas otthon']]],
    ['Ház', [['sablon/haz-1', 'Családi ház'], ['sablon/haz-2', 'Medencés ház'], ['sablon/haz-3', 'Ház a természetben'], ['sablon/haz-4', 'Modern ház']]],
    ['Nyaralás', [['sablon/nyaralas-1', 'Tengerparti nyaralás'], ['sablon/nyaralas-2', 'Álomnyaralás'], ['sablon/nyaralas-3', 'Utazás a hegyekbe'], ['sablon/nyaralas-4', 'Kalandos utazás']]],
    ['Autó', [['sablon/auto-1', 'Új autó'], ['sablon/auto-2', 'Prémium autó'], ['sablon/auto-3', 'Álomautó'], ['sablon/auto-4', 'Sportautó']]],
    ['Család és jövő', [['sablon/csalad-1', 'Család biztonsága'], ['sablon/gyerek-1', 'Gyerekek jövője'], ['sablon/nyugdij-1', 'Gondtalan nyugdíj'], ['sablon/megtakaritas-1', 'Megtakarítás'], ['sablon/befektetes-1', 'Befektetés'], ['sablon/otthon-1', 'Saját otthon'], ['sablon/utazas-1', 'Utazás']]]
];
const tvSabUrl = k => `prezi/tervezet/${k}.jpg`;
const tvSabNev = k => { for(const [, l] of TV_SABLON){ const x = l.find(y => y[0] === k); if(x) return x[1]; } return ''; };
const tvSabAdd = k => { if(tvCelSajat.length >= TV_CEL_MAX || tvCelSajat.some(x => x.sab === k)) return; tvCelSajat.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kep: tvSabUrl(k), n: tvSabNev(k), sab: k }); };
// ügyfél választásakor az elemzőfüzet céljaiból javasolt sablonok (ha a kollázs még üres)
const TV_CEL_SAB = { lakas: 'sablon/haz-1', gyerek: 'sablon/gyerek-1', nyugdij: 'sablon/nyugdij-1', kiadas: 'sablon/nyaralas-1', toke: 'sablon/befektetes-1', ado: 'sablon/megtakaritas-1', vedelem: 'sablon/csalad-1', egeszseg: 'sablon/csalad-1', vagyonved: 'sablon/otthon-1' };
// kép beolvasása kicsinyítve (JPEG dataURL)
async function tvKepBeolvas(f, max){
    const url = URL.createObjectURL(f), im = await new Promise((ok, hiba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = hiba; i.src = url; });
    const k = Math.min(1, (max || 2000) / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
    return { kep: cv.toDataURL('image/jpeg', .88), w: cv.width, h: cv.height };
}
async function tvCelKepFel(files){
    for(const f of [...(files || [])]){
        if(tvCelSajat.length >= TV_CEL_MAX) break;
        if(!/^image\//.test(f.type || '') && !/\.(jpe?g|png|webp)$/i.test(f.name || '')) continue;
        try { const k = await tvKepBeolvas(f, 1600);
            tvCelSajat.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...k, n: '' });   // a fájlnév (pl. „Képernyőkép 2026…”) nem kerül feliratnak – ha kell, beírható
            tvAlap.opc.celok = true;
        } catch(e){ tvHiba = `${f.name}: nem sikerült beolvasni`; }
    }
    renderTervezet();
}
// éves díj a füzet szöveges díjmezőjéből („12 000 / hó”, „45000 Ft/év”); alap: a mező saját gyakorisága
function tvEvesDij(v, alap){
    const t = String(v || '').toLowerCase(), n = parseFloat(t.replace(/(\d)[\s.](?=\d{3}\b)/g, '$1').replace(/[^\d,]/g, ' ').trim().split(/\s+/)[0]?.replace(',', '.'));
    if(!n) return null;
    const sz = /negyed/.test(t) ? 4 : /fél ?év/.test(t) ? 2 : /év|éves/.test(t) ? 1 : /hó|havi|havonta/.test(t) ? 12 : alap;
    return Math.round(n * sz);
}
// a „Banki, biztosítói kapcsolatok” oldal kitöltött sorai
const TV_FV_T = [['kb', 1, [['kgfb', 'KGFB'], ['casco', 'CASCO'], ['lakas', 'Lakásbiztosítás'], ['elet', 'Kockázati életbiztosítás'], ['baleset', 'Balesetbiztosítás'], ['kritikus', 'Kritikus betegség biztosítás'], ['felelos', 'Felelősségbiztosítás'], ['jogvedelem', 'Jogvédelem'], ['tarsashaz', 'Épület / társasház biztosítás'], ['ingosag', 'Ingóság biztosítás']]],
        ['mt', 12, [['elet', 'Életbiztosítás'], ['ul', 'UL biztosítás'], ['lakast', 'Lakástakarék'], ['nyugdij', 'Nyugdíjbiztosítás'], ['onkentes', 'Önkéntes nyugdíjpénztár'], ['nyesz', 'NYESZ'], ['egeszsegp', 'Egészségpénztár'], ['onseg', 'Önsegélyező pénztár']]],
        ['fsz', 12, [['fsz', 'Folyószámla'], ['fsz2', 'Folyószámla 2.'], ['fsz3', 'Folyószámla 3.']]]];
// a legördülő lista csoportjai (az elemzőfüzet „Banki, biztosítói kapcsolatok” oldala szerint)
const TV_FV_CSOP = [['Kockázati biztosítások', 'kb'], ['Megtakarítások', 'mt'], ['Folyószámlák', 'fsz']];
const tvFvNev = x => (x.t || '') + (x.tars ? (x.t ? ' / ' : '') + x.tars : '');
function tvFelulvBetolt(){
    const a = tvEfA(); if(!a) return [];
    const T = TV_FV_T, L = [];
    T.forEach(([pre, alap, sorok]) => sorok.forEach(([k, n]) => { const g = f => String(a[`${pre}.${k}.${f}`] || '').trim(), tars = g('tarsasag'), dij = g('dij');
        if(!a[`${pre}.${k}.van`] && !tars && !dij) return;
        const x = { t: n, tars, regi: tvEvesDij(dij, alap), uj: null }; x.n = tvFvNev(x); L.push(x); }));
    return L;
}
// A kiválasztott ügyfél kiértékelő telefonjának eredménye (a vezető rögzítette) – ebből dolgozik a tervezet
function tvKtHtml(){
    const r = tvUgyfelI >= 0 ? registry[tvUgyfelI] : null, k = r && r.kiertekelo;
    if(!k || !k.status || k.status === 'nem_kell') return '';
    const er = k.eredmeny || {}, kesz = k.status === 'elvegezve';
    const sor = (n, v) => v ? `<div><small>${n}</small><b>${esc(v)}</b></div>` : '';
    const vez = sor('Értékelés', er.pont) + sor('Téma', er.tema) + sor('Összeg', er.osszeg), bek = sor('Téma', k.topic) + sor('Összeg', k.amount);
    return `<div class="tvc-kt${kesz ? ' kesz' : ''}"><div class="tvc-kt-f"><b>Kiértékelő telefon</b><span>${kesz ? (k.kezi && !k.advisor && !k.topic ? 'elvégezve (kézzel jelölve)' : 'elvégezve') : 'még nem volt meg'}</span></div>
        ${vez ? `<div class="tvc-kt-r"><em>A vezető eredménye${er.byName ? ' · ' + esc(er.byName) : ''}</em>${vez}</div>` : ''}
        ${k.feedback ? `<p class="tvc-kt-m">„${esc(k.feedback)}”</p>` : ''}
        ${!vez && !k.feedback && bek ? `<div class="tvc-kt-r"><em>Amit beküldtél</em>${bek}</div>` : ''}
        ${!vez && !k.feedback && !bek ? '<p class="tvc-kt-m nincs">Nincs rögzített visszajelzés.</p>' : ''}</div>`;
}
function tvUgyfelValaszt(i){
    tvUgyfelI = i; const r = registry[i]; if(!r) return;
    tvAlap.ugyfel = r.name || tvAlap.ugyfel; tvFelulv = tvFelulvBetolt(); tvFvToltve = tvFelulv.length ? i : -1;
    if(!tvCelSajat.length) tvCelokAuto().forEach(k => TV_CEL_SAB[k] && tvSabAdd(TV_CEL_SAB[k]));
    if(tvCelSajat.length) tvAlap.opc.celok = true;
    if(tvFelulv.length) tvAlap.opc.felulv = true;
    tvMent(); renderTervezet();
}
// Ha az ügyfél neve (kézzel beírva vagy a kalkulációból) egyezik egy nyilvántartott ügyféllel, azt választjuk ki
// automatikusan: így a meglévő termékek felülvizsgálata az elemzés „Banki, biztosítói kapcsolatok” oldalából töltődik.
let tvUgyfelKezi = false;   // a listában kézzel „– válassz ügyfelet –” lett: nem kapcsolunk vissza magától
let tvFvToltve = -1;        // melyik ügyfél termékeit töltöttük már be (ha utána kitörlöd a sorokat, nem jönnek vissza maguktól)
function tvUgyfelAuto(){
    if(!(tvUgyfelI >= 0 && registry[tvUgyfelI])){ if(tvUgyfelKezi) return; const i = tvUgyfelIdx(); if(i < 0) return; tvUgyfelI = i; }
    // a táblázat üres, és ennek az ügyfélnek még nem töltöttük be: az elemzés közben felvitt termékek is bekerülnek
    if(!tvFelulv.length && tvFvToltve !== tvUgyfelI){ tvFelulv = tvFelulvBetolt(); if(tvFelulv.length){ tvFvToltve = tvUgyfelI; tvAlap.opc.felulv = true; tvMent(); } }
}
async function tvKepFel(fajta, files){
    for(const f of [...(files || [])]){
        if(!/^image\//.test(f.type || '') && !/\.(jpe?g|png|webp)$/i.test(f.name || '')) continue;
        try { const url = URL.createObjectURL(f), im = await new Promise((ok, hiba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = hiba; i.src = url; });
            const k = Math.min(1, 2000 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
            cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
            tvKepek[fajta].push({ id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kep: cv.toDataURL('image/jpeg', .9), w: cv.width, h: cv.height });
            tvAlap.opc[fajta] = true;
        } catch(e){ tvHiba = `${f.name}: nem sikerült beolvasni`; }
    }
    renderTervezet();
}
// ---- v2 oldalak ----
// a fájlnévből (régebben) átvett felirat nem jelenik meg
const TV_FAJLNEV_RE = /^(screenshot|screen ?shot|képernyőkép|képernyőfotó|képernyőfelvétel|img|image|photo|foto|fotó|whatsapp|dsc|pxl|kép)[\s_-]*[\d\s._:-]*/i;
const tvCelFelirat = n => { const t = String(n || '').trim(); return !t || TV_FAJLNEV_RE.test(t) && /\d{3,}/.test(t) ? '' : t; };
// a Célok oldal megjelenése: kollázs (alap), kártyák számozva, lista (kép + szöveg soronként)
const TV_CEL_STIL = [['kollazs', 'Kollázs', 'nagy első kép, a többi mellette'], ['kartya', 'Kártyák', 'egyforma képek számozva, felirat alattuk'], ['lista', 'Lista', 'kép és cél soronként, sorszámmal']];
function tvCelokLap(lab){
    const l = tvCelSajat.slice(0, TV_CEL_MAX); if(!l.length) return '';
    const stil = TV_CEL_STIL.some(x => x[0] === tvAlap.celStil) ? tvAlap.celStil : 'kollazs';
    const bev = '<p class="cc-be">Az elemzés során közösen fogalmaztuk meg, mi fontos Önnek. A tervezet minden eleme ezeknek a céloknak az elérését szolgálja.</p>';
    let tart;
    if(stil === 'kartya') tart = `<div class="cc-kart n${l.length}">${l.map((k, i) => { const n = tvCelFelirat(k.n);
        return `<div class="cck"><div class="cck-k" style="background-image:url('${k.kep}')"><span>${i + 1}</span></div>${n ? `<b>${esc(n)}</b>` : ''}</div>`; }).join('')}</div>`;
    else if(stil === 'lista') tart = `<div class="cc-lista n${l.length}">${l.map((k, i) => { const n = tvCelFelirat(k.n);
        return `<div class="ccl"><div class="ccl-k" style="background-image:url('${k.kep}')"></div><div class="ccl-t"><span>${i + 1}. cél</span>${n ? `<b>${esc(n)}</b>` : ''}</div></div>`; }).join('')}</div>`;
    else tart = `<div class="cc-racs n${l.length}">${l.map(k => { const n = tvCelFelirat(k.n); return `<div class="cc" style="background-image:url('${k.kep}')">${n ? `<div class="cc-n">${esc(n)}</div>` : ''}</div>`; }).join('')}</div>`;
    return `<div class="tvp">${tvFej('CÉLOK', 'Az Ön céljai')}${bev}${tart}${lab}</div>`;
}
const tvFvSor = x => { const m = x.regi != null && x.uj != null ? x.regi - x.uj : null; return { ...x, m }; };
function tvFelulvLap(lab){
    const l = tvFelulv.filter(x => x.n || x.regi != null).map(tvFvSor); if(!l.length) return '';
    const ft = v => v == null ? '–' : tvFt(v) + ' Ft', ossz = l.reduce((t, x) => t + (x.m || 0), 0);
    const oR = l.reduce((t, x) => t + (x.regi || 0), 0), oU = l.reduce((t, x) => t + (x.uj != null ? x.uj : (x.regi || 0)), 0);
    return `<div class="tvp">${tvFej('KÖLTSÉGVETÉS', 'Meglévő termékek felülvizsgálata')}
        <p class="cc-be">A megismert információk alapján áttekintettük meglévő szerződéseit. Az alábbi táblázat mutatja, hogy a kiváltásukkal – azonos vagy jobb fedezet mellett – évente mennyit takaríthat meg.</p>
        <table class="fv"><thead><tr><th>Termék</th><th>Jelenlegi éves díj</th><th>Új éves díj</th><th>Megtakarítás / év</th></tr></thead><tbody>
        ${l.map(x => `<tr><td>${esc(x.n)}</td><td>${ft(x.regi)}</td><td>${ft(x.uj)}</td><td class="${x.m > 0 ? 'p' : x.m < 0 ? 'n' : ''}">${x.m == null ? '–' : (x.m > 0 ? '+' : '') + tvFt(x.m) + ' Ft'}</td></tr>`).join('')}
        <tr class="o"><td>Összesen</td><td>${tvFt(oR)} Ft</td><td>${tvFt(oU)} Ft</td><td>${(ossz > 0 ? '+' : '') + tvFt(ossz)} Ft</td></tr></tbody></table>
        <div class="fv-m"><div><small>Megspórolt összeg évente</small><b>${tvFt(Math.max(0, ossz))} Ft</b></div><div><small>Havonta</small><b>${tvFt(Math.max(0, Math.round(ossz / 12)))} Ft</b></div></div>
        <p class="fv-al">A megtakarított összeg akár céljai megvalósítására is fordítható – a szabad jövedelem növelésével a tervezetben javasolt megoldások díja részben vagy egészében fedezhető.</p>
        ${lab}</div>`;
}
const TV_KEP_SZOV = {
    kgfb: 'A kötelező gépjármű-felelősségbiztosítás (KGFB) fedezi az Ön által okozott balesetek kárát, így nem Önnek kell kifizetnie a sérült járművek vagy személyek kártérítését. Megvéd a váratlan pénzügyi terhektől, és jogszabály szerint minden járműtulajdonosnak kötelező. Az alábbiakban a piaci ajánlatok összehasonlítása látható.',
    lakasb: 'A megfelelő lakásbiztosítás anyagi védelmet nyújt váratlan károk – például tűz, vihar, betörés vagy csőtörés – esetén, és akár felelősségbiztosítást is tartalmazhat, ha Ön okoz kárt másnak. Sok esetben a hitelfelvételhez is szükséges, és nyugodtabban élhet, tudva, hogy otthona és értékei biztonságban vannak.'
};
// egy feltöltött kép oldala: az első oldalon bevezető szöveggel, a kép arányosan a maradék helyre
function tvKepLap(fajta, x, k, n, lab){
    const fent = k === 0 ? 318 : 200, b = { x: 48, y: fent, w: 499, h: 842 - 74 - fent }, s = Math.min(b.w / x.w, b.h / x.h), w = Math.round(x.w * s), h = Math.round(x.h * s);
    return `<div class="tvp">${tvFej(`EGYÉB TERMÉKEK${n > 1 ? ` · ${k + 1}/${n}` : ''}`, TV_KEP_NEV[fajta])}${k === 0 ? `<div class="szov"><p>${TV_KEP_SZOV[fajta]}</p></div>` : ''}
        <img src="${x.kep}" alt="" class="kk-kep" style="left:${b.x + Math.round((b.w - w) / 2)}px;top:${b.y}px;width:${w}px;height:${h}px">${lab}</div>`;
}
const tvVan = () => tvAj.length > 0 || tvSzb.length > 0 || tvKepek.kgfb.length > 0 || (typeof tvKgfbVan === 'function' && tvKgfbVan()) || tvKepek.lakasb.length > 0 || ['bank', 'baleset', 'eszp'].some(k => tvAlap.opc[k])
    || (tvAlap.opc.celok && tvCelDb() > 0) || (tvAlap.opc.felulv && tvFelulv.length > 0);
const tvBankVal = () => (tvAlap.bankok || []).map(id => TV_BANK.find(b => b.id === id)).filter(Boolean).slice(0, 3);
function tvBankLap(lab){
    const l = tvBankVal(); if(!l.length) return '';
    const aj = l.find(b => b.id === tvAlap.bankAj) || null, lepB = aj || l.find(b => b.lep) || null;
    const kart = l.map(b => `<div class="bk-k${aj === b ? ' aj' : ''}">${aj === b ? '<span class="bb">AJÁNLOTT</span>' : ''}<small>${esc(b.bank)}</small><h3>${esc(b.csomag)}</h3>
        <div class="big">${esc(b.havi.replace(/ \(.*\)/, ''))}/hó</div><div class="em">${esc(b.havi.includes('(') ? b.havi.match(/\((.*)\)/)[1] + ' · ' : '')}${esc(b.felt)}</div>
        ${b.bonusz ? `<div class="bon">${esc(b.bonSz)}<span>jóváírás · ${esc(b.vege)}-ig</span></div>` : '<div class="bon nincs">nincs jóváírás-akció</div>'}</div>`).join('');
    const nb = x => String(x).replace(/(\d) (?=\d)/g, '$1&nbsp;').replace(/ Ft\b/g, '&nbsp;Ft');   // a számok ne törjenek ketté
    const sor = (cim, f, cls) => `<tr${cls ? ` class="${cls}"` : ''}><td>${cim}</td>${l.map(b => `<td${aj === b ? ' class="aj"' : ''}>${nb(f(b))}</td>`).join('')}</tr>`;
    return `<div class="tvp bk bk${l.length}">${tvFej('EGYÉB TERMÉKEK – BANKSZÁMLA', l.length > 1 ? 'Díjmentes számla, bónusszal' : 'Bankszámla, ami nem kerül pénzbe')}
        <div class="bk-kk">${kart}</div>
        <table class="bk-t"><colgroup><col class="c0">${l.map(() => '<col>').join('')}</colgroup><thead><tr><th></th>${l.map(b => `<th${aj === b ? ' class="aj"' : ''}>${esc(b.bank.toUpperCase())}<small>${esc(b.csomag)}${aj === b ? ' · AJÁNLOTT' : ''}</small></th>`).join('')}</tr></thead><tbody>
        ${sor('Havidíj', b => esc(b.havi))}${sor('Feltétele', b => esc(b.felt))}${sor('Feltétel nélkül', b => esc(b.nelkul))}
        ${sor('Mobilbanki utalás', b => esc(b.utalas))}${sor('Készpénz (saját ATM)', b => esc(b.atm))}
        ${sor('Kártya éves díja', b => esc(b.kartya))}${sor('SMS értesítés', b => esc(b.sms))}
        ${sor('Jóváírás-akció', b => esc(b.bonSz), 'b')}${sor('Akció vége', b => esc(b.vege))}${sor('Hűségidő', b => esc(b.huseg))}</tbody></table>
        ${lepB && TV_BANK_LEP[lepB.lep] ? `<div class="bk-lep"><h4>${esc(lepB.bank.toUpperCase())} ${esc(lepB.csomag.toUpperCase())} – A ${esc(lepB.bonSz.replace('akár ', '').toUpperCase())}-OS JÓVÁÍRÁSHOZ</h4>
            ${TV_BANK_LEP[lepB.lep].map((x, i) => `<div><i>${i + 1}</i>${esc(x)}</div>`).join('')}</div>` : ''}
        <div class="bk-apro">A kártyás vásárlás, a mobil- és a netbank mindegyik csomagnál díjmentes. Forrás: ${TV_BANK_FORRAS}. A díjak tájékoztató jellegűek; a részletes feltételek a bank hirdetményében.</div>
        ${lab}</div>`;
}

// az azonos témakörű kalkulációk (legalább kettő) – ezek hasonlíthatók össze
// ha egy témában portálos összehasonlítás is van, az összehasonlító oldal csak annak termékeit mutatja (azonos feltételekkel számolt)
const tvOszCsop = () => { const g = { megt: [], nyugd: [] }; tvAj.forEach((a, i) => g[tvTipusK(a)].push({ a, i }));
    Object.keys(g).forEach(k => { const p = g[k].find(x => x.a.forras === 'portal'); if(p) g[k] = g[k].filter(x => x.a.pid === p.a.pid); });
    return Object.entries(g).filter(([, l]) => l.length >= 2); };
// Összehasonlító oldal: fent a termékek kártyái (B), alattuk a részletes táblázat a jobb érték kiemelésével és az előnyök pipával (A)
function tvOszLap(k, l, sorszam, lab){
    l = l.slice(0, 3);
    const ajKid = tvOszAjanl[k], n = l.length;
    const ert = l.map(({ a }) => ({ a, bef: tvBefizet(a), ado: tvAdoSorok(a).o || 0, veg: a.kifizetes || 0, hoz: a.hozam }));
    const leg = (f, max = true) => { const v = ert.map(f).filter(x => x != null && !isNaN(x)); if(v.length < 2) return null; const m = max ? Math.max(...v) : Math.min(...v); return v.filter(x => x === m).length === v.length ? null : m; };
    const vegMax = leg(x => x.veg), hozMax = leg(x => x.hoz), adoMax = leg(x => x.ado);
    const pc = v => v == null ? '–' : String(v).replace('.', ',') + '%';
    const nev = a => `${esc(a.biztosito)}<small>${esc(a.termek)}</small>`;
    const kart = ert.map(({ a, bef, ado, veg }) => `<div class="osz-k${a._kid === ajKid ? ' aj' : ''}">${a._kid === ajKid ? '<span class="bb">AJÁNLOTT</span>' : ''}
        <small>${esc(a.biztosito)}</small><h3>${esc(a.termek)}</h3><div class="s">${tvFt(a.dij)} Ft/${esc(a.gyak)} · ${a.ido || '–'} év</div>
        <div class="big">${tvFt(veg)} Ft</div><div class="em">a ${a.ido || ''}. év végén${a.hozam != null ? ` · ${pc(a.hozam)} hozammal` : ''}</div>
        <div class="sor"><span>Befizetve</span><b>${tvFt(bef)} Ft</b></div><div class="sor"><span>Adókedvezmény</span><b>+${tvFt(ado)} Ft</b></div></div>`).join('');
    const jo = (v, m) => m != null && v === m ? ' class="jobb"' : '';
    const sor = (cim, f) => `<tr><td>${cim}</td>${ert.map(f).join('')}</tr>`;
    const elonyok = [...new Set(l.flatMap(({ a }) => a.elony.filter(Boolean)))].slice(0, 7);
    const sorrend = ert.slice().sort((x, y) => y.veg - x.veg), kul = sorrend.length > 1 ? sorrend[0].veg - sorrend[1].veg : 0;
    return `<div class="tvp osz osz${n}">${tvFej(`${sorszam}. ÖSSZEHASONLÍTÁS · ${TV_OSZ_TEMA[k].toUpperCase()}`, n > 2 ? 'Három út ugyanahhoz a célhoz' : 'Két út ugyanahhoz a célhoz')}
        <div class="osz-kk">${kart}</div>
        <table class="osz-t"><thead><tr><th></th>${ert.map(({ a }) => `<th>${nev(a)}</th>`).join('')}</tr></thead><tbody>
        ${sor('Díj', ({ a }) => `<td>${tvFt(a.dij)} Ft/${esc(a.gyak)}</td>`)}
        ${sor('Futamidő', ({ a }) => `<td>${a.ido || '–'} év</td>`)}
        ${sor('Éves díjemelés', ({ a }) => `<td>${pc(a.emeles)}</td>`)}
        ${sor('Összes befizetés', ({ bef }) => `<td>${tvFt(bef)} Ft</td>`)}
        ${sor('Feltételezett hozam', ({ hoz }) => `<td${jo(hoz, hozMax)}>${pc(hoz)}</td>`)}
        ${sor('Adókedvezmény összesen', ({ ado }) => `<td${jo(ado, adoMax)}>${tvFt(ado)} Ft</td>`)}
        <tr class="f"><td>A futamidő végén</td>${ert.map(({ veg }) => `<td${jo(veg, vegMax)}>${tvFt(veg)} Ft</td>`).join('')}</tr>
        ${elonyok.map(e => sor(esc(e), ({ a }) => `<td>${a.elony.includes(e) ? '<span class="ok">✓</span>' : '<span class="nem">–</span>'}</td>`)).join('')}
        </tbody></table>
        ${kul > 0 ? `<div class="osz-kul">A futamidő végén a <b>${esc(sorrend[0].a.biztosito)} – ${esc(sorrend[0].a.termek)}</b> várhatóan <b>${tvFt(kul)} Ft-tal többet</b> ér el${sorrend[0].a.dij === sorrend[1].a.dij ? ', azonos díj mellett' : ''}.</div>` : ''}
        ${lab}</div>`;
}
const tvMent = () => store.save('sf_tv_alap', { ...tvAlap, ugyfel: '' });
const TV_BIZT = [[/^GENERALI\b/, 'Generali'], [/^SIGNAL( IDUNA)?\b/, 'Signal Iduna'], [/^ALLIANZ\b/, 'Allianz'], [/^UNION\b/, 'Union'], [/^NN\b/, 'NN'],
    [/^GROUPAMA\b/, 'Groupama'], [/^AEGON\b/, 'Aegon'], [/^METLIFE\b/, 'MetLife'], [/^UNIQA\b/, 'UNIQA'], [/^GRAWE\b/, 'Grawe'], [/^CIG( PANN[ÓO]NIA)?\b/, 'CIG Pannónia'],
    [/^K&H\b/, 'K&H'], [/^MAGYAR POSTA\b/, 'Magyar Posta'], [/^UNIVERSAL\b/, 'Universal']];
// előnyök: a típus szerinti alaplista mindig benne van, ehhez adhatók a termék javasolt előnyei és saját sorok
const TV_ELONY_ALAP = { megt: ['Szüneteltetés a 4. évtől', 'Díjcsökkentés / díjnövelés a 4. évtől', 'ESETI befizetési lehetőség', 'Örökösödési adó mentes'],
    nyugd: ['Szüneteltetés a 4. évtől', 'Díjcsökkentés / díjnövelés a 4. évtől', 'ESETI befizetési lehetőség', 'Garantáltan hozzáférhető 65. éves kortól', 'Inkasszó védett', 'Örökölhetőség'] };
const tvTipusK = a => /nyugd/i.test(a.tipus || '') ? 'nyugd' : 'megt';
const tvJavaslat = a => /premium life/i.test(a.termek) ? ['Nincs bónuszszámla – a hozam azonnal az ügyfélé', 'Alacsony költségek, kedvező TKM', '5% beépített index', 'Eseti befizetés forintban vagy euróban', 'Baleseti halál esetén +500 000 Ft']
    : /öngondoskod/i.test(a.termek) ? ['Lojalitási számla négy bónusszal', 'PortfólióFix: automatikus portfólió-visszarendezés', 'Életbiztosítási védelem a kezdetektől']
    : /kabala/i.test(a.termek) ? ['Díjarányos bónusz, hűségszámla és hűségjóváírás', 'Díjmentes átváltás az eszközalapok között (MyGenerali)', 'Választható kiegészítő élet-, baleset- és egészségbiztosítások'] : [];
// biztosítói bemutató oldalak (a Generali és a Signal adatai az eddigi tervezetből, 2024-es adatok)
const TV_BIZT_LAP = {
    'Generali': { logo: 'prezi/tervezet/logo-generali.png', szin: '#c5281c', alcim: 'Mit érdemes tudni a Generaliról?', csop: [
        ['Nemzetközi Generali Csoport', [['95,2 mrd EUR', 'díjbevétel'], ['71 millió', 'ügyfél'], ['50 ország', 'jelenlét'], ['72.', 'a világ legnagyobb vállalatai között'], ['TOP 100', 'legfenntarthatóbb vállalat (Corporate Knights)']]],
        ['Generali Investments CEE', [['500 mrd Ft', 'kezelt vagyon'], ['30+ év', 'szakmai tapasztalat'], ['15', 'befektetési alap'], ['40', 'eszközalap']]],
        ['Generali Biztosító Magyarország', [['közel 200 év', 'Magyarországon'], ['1 000 000+', 'ügyfél'], ['közel 80 000', 'OVB–Generali ügyfél'], ['MyGenerali', 'online szerződéskezelés, díjmentes átváltás']]]],
        bevezeto: 'Hol kezdődik a biztonság? A tervezésnél. A Generali hazánkban több mint 1 000 000 ügyfelét segíti élethosszig tartó partnerként, hogy életük és álmaik megóvásával biztonságosabb jövőt építhessenek.' },
    'Signal Iduna': { logo: 'prezi/tervezet/logo-signal.png', szin: '#00418a', alcim: 'Mit érdemes tudni a Signal Idunáról?',
        bevezeto: 'A SIGNAL IDUNA saját alapkezelőjének (SIGNAL IDUNA Fund Invest) alapjaival a világ teljes részvény- és kötvénypiaca elérhető – előre összeállított portfóliókkal vagy egyedi alapválasztással.', csop: [
        ['Cégcsoport', [['110+ év', 'piaci tapasztalat (alapítás: 1906)'], ['TOP 10', 'Németország legnagyobb pénzügyi vállalatai között'], ['7 mrd EUR', 'éves árbevétel (2024)'], ['13,5 millió', 'ügyfél']]],
        ['Magyarországon', [['1993 óta', 'budapesti székhellyel'], ['158 mrd Ft', 'kezelt ügyfélvagyon (2024)'], ['Év Biztosítója', 'díj, 2019'], ['7 éve dobogós', 'a magyar biztosítók szavazásán (Biztosítás.hu)']]]],
        szoveg: 'A SIGNAL IDUNA a világ egyik legnagyobb stadionjának névadó szponzora: a 80 ezer fős SIGNAL IDUNA Park Dortmundban található, a Borussia Dortmund otthona.' },
    'UNIQA': { logo: 'prezi/tervezet/logo-uniqa.png', szin: '#1b62a8', bevezeto: '„Együtt jobb irányba tartunk” – az UNIQA az OVB-vel közösen fejlesztett, egyszerűbb, átláthatóbb és alacsonyabb költségű megtakarítási és biztosítási megoldásokat kínál.', alcim: 'Mit érdemes tudni az UNIQA-ról?', csop: [
        ['Cégadatok', [['1811', 'óta működő biztosítási múlt'], ['Bécs', 'központi székhely, Ausztria'], ['1990 óta', 'Magyarországon']]],
        ['Erősségek', [['Vezető', 'biztosítócsoport Közép- és Kelet-Európában'], ['BodyGuard VIP Pro', 'magas biztosítási összegek, várakozási idő nélkül']]]] } };
// portfólió, eszközalapok, bónuszok (Generali Kabala: prospektus 2022 + termékismertető 2024.12.17.)
const TV_PORT = { 'Generali': {
    bonusz: [[0, 240000, '0%'], [240000, 300000, '1,5%'], [300000, 480000, '2,5%'], [480000, 650000, '3%'], [650000, Infinity, '5%']],
    egyeb: [['Hűségszámla', 'a 4. évtől minden rendszeres megtakarítás 10%-a külön számlára kerül'], ['Vagyonarányos bónusz', 'évente a rendszeres befizetésekből keletkezett vagyon átlagának 0,2–0,7%-a'], ['Kabala hűségjóváírás', 'a 10., 15., 20. évfordulón és lejáratkor – az éves díj átlagának akár 100%-a']],
    alapok: [['Alacsony kockázat', '#009999', ['Pénzpiaci 2016', 'Hazai kötvény']], ['Közepes kockázat', '#e08a00', ['Tallózó abszolút hozam', 'Világjáró kötvény', 'Horizont 5+ vegyes', 'Horizont 10+ vegyes']],
        ['Magas kockázat', '#FF3399', ['Hazai részvény', 'Világmárkák részvény', 'Fejlett világ részvény', 'Fejlődő világ részvény', 'Horizont 15+ vegyes', 'Innováció részvény', 'Fenntartható Világ részvény']]],
    // eszközalap-hozamok (az eddigi tervezetből): [név, kockázat A/K/M, 12 hónap, 3 éves évesített, 5 éves évesített]
    hozam: [['Hazai részvény', 'M', 27.82, 29.68, 23.19], ['Innováció részvény', 'M', 17.97, 18.46, 26.20], ['Fejlett világ részvény', 'M', 17.54, 15.79, 20.84],
        ['Fenntartható Világ részvény', 'M', 14.25, 13.68, null], ['Horizont 15+ vegyes', 'M', 14.14, 12.21, 12.14], ['Tallózó abszolút hozam', 'K', 10.74, 15.79, 12.55],
        ['Fejlődő világ részvény', 'M', 14.76, 7.14, 9.85], ['Horizont 10+ vegyes', 'K', 11.12, 10.20, 8.23], ['Világjáró kötvény', 'K', 9.01, 8.68, 6.99],
        ['Pénzpiaci 2016', 'A', 6.42, 10.39, 6.33], ['Horizont 5+ vegyes', 'K', 8.23, 9.29, 5.24], ['Hazai kötvény', 'A', 6.10, 6.64, 1.75]],
    pm: 'PortfólióMenedzser: nyugdíjbiztosításnál a lejáratig hátralévő időhöz igazodva automatikusan egyre alacsonyabb kockázatú eszközalapba kerül a megtakarítás – díjmentesen.' } };
// Signal Iduna Öngondoskodási Terv 2.0 Plusz (az eddigi tervezet és a kalkuláció alapján)
TV_PORT['Signal Iduna'] = {
    portf: [['Óvatos', '#009999', [5.3, 7.0, 8.7]], ['Mérsékelt', '#e08a00', [8.6, 8.8, 9.7]], ['Lendületes', '#FF3399', [11.9, 10.7, 10.8]]], tav: ['1 éves', '3 éves', '5 éves'],
    // választható (etikus) portfóliók összetétele – prospektus 2025.07.01.
    uj: { nevek: ['Stabilitás', 'Harmónia', 'Dinamika'], alapok: [['SIFI Kötvény', [50, 35, 0]], ['SIFI Rövid Kötvény', [30, 0, 0]], ['SIFI Nemzetközi Részvény', [20, 25, 25]], ['SIFI USA Részvény', [0, 20, 30]], ['SIFI Közép-Európai Részvény', [0, 20, 25]], ['SIFI Magyar Indexkövető Részvény', [0, 0, 20]]] },
    havi: [[0, 20000, '–'], [20000, 25000, '+3%'], [25000, 40000, '+4,5%'], [40000, Infinity, '+5%']],
    egyeb: [['Öngondoskodási bónusz', 'a szerződéskötési költség teljes egésze + az első 36 havi díj 10%-a a 4. évtől visszajár'], ['Hűségbónusz', 'a 4–8. évben a rendszeres díj 10%-a'], ['HozamPlusz bónusz', 'a 4. évtől a főszámla értékének 1%-a évente']],
    felsz: 'Felszabadítás a főszámlára: a 10. és a 15. évben 75%, a 20. évben a teljes összeg.' };
const tvPortSignal = (a, top, p, logo) => { const hd = a.gyak === 'hó' ? (a.dij || 0) : (a.dij || 0) * (a.gyakSzor || 12) / 12, mx = 13;
    const sav = p.havi.find(([t, ig]) => hd >= t && hd < ig);
    return `<div class="tvp">${tvFej(top, esc(a.termek), logo)}<div class="pt">
        <div class="pt-c">Portfóliók hozamai <small>évesített</small></div>
        <div class="ps">${p.tav.map((t, ti) => `<div class="ps-g"><div class="ps-o">${p.portf.map(([n, c, h]) => `<div class="ps-b"><em>${h[ti].toFixed(1).replace('.', ',')}%</em><span style="height:${h[ti] / mx * 100}%;background:${c}"></span></div>`).join('')}</div><b>${t}</b></div>`).join('')}</div>
        <div class="pt-lg">${p.portf.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}<span class="jo">a múltbeli hozam nem garancia a jövőbelire</span></div>
        <div class="pt-c">Választható portfóliók <small>SIGNAL IDUNA Fund Invest alapjaiból, etikus</small></div>
        <table class="pt-h pt-u"><tr><th>Alap</th>${p.uj.nevek.map(n => `<th>${n}</th>`).join('')}</tr>${p.uj.alapok.map(([n, v]) => `<tr><td>${n}</td>${v.map(x => `<td>${x ? x + '%' : '–'}</td>`).join('')}</tr>`).join('')}</table>
        <div class="pt-ket" style="margin-top:12px"><div><div class="pt-c">Díjnagyság-bónusz</div><table class="pt-b"><tr><th>Havi díj</th><th>Bónusz</th></tr>${p.havi.map(([t, ig, m]) => { const on = hd >= t && hd < ig;
            return `<tr class="${on ? 'on' : ''}"><td>${ig === Infinity ? `${tvFt(t)} Ft-tól` : t ? `${tvFt(t)} – ${tvFt(ig - 1)} Ft` : `${tvFt(ig)} Ft alatt`}${on ? ' <em>← Ön</em>' : ''}</td><td>${m}</td></tr>`; }).join('')}</table>
            <p class="pt-f">${esc(p.felsz)}</p></div>
        <div class="pt-e">${p.egyeb.map(([c, x]) => `<div><b>${c}</b><span>${x}</span></div>`).join('')}</div></div></div>`; };
// UNIQA Premium Life (OVB termékprezentáció, 2024.05.28.) – hozamadat nincs, ezért az eszközalapok, a költségek és a TKM a fókusz
TV_PORT['UNIQA'] = { uniqa: true,
    // eszközalap-hozamok (évesítve) – UNIQA hozamgrafikon; a menedzselt alapoknál a kötvény/részvény arány
    hozam: [['Menedzselt kötvénytúlsúlyos', '#1b62a8', [19.53, 3.48, 5.41], '70/30'], ['Menedzselt kiegyensúlyozott', '#d6343a', [20.72, 6.54, 9.18], '50/50'],
        ['Menedzselt részvénytúlsúlyos', '#7cb518', [23.04, 8.89, 12.17], '30/70'], ['Célpont 2040', '#8a4fbf', [21.48, 8.27, 12.68]], ['Új technológiák', '#00a5c8', [38.15, 15.99, 28.96]]], tav: ['1 év', '3 év', '5 év'],
    egyszeru: ['Forint Likviditás', 'Magyar államkötvény', 'Cél 2030', 'Cél 2035', 'Cél 2040', 'Cél 2045', 'Cél 2050', 'Hazai részvény'],
    osszetett: ['Menedzselt kötvénytúlsúlyos', 'Menedzselt kiegyensúlyozott', 'Menedzselt kiegyensúlyozott ESG', 'Menedzselt részvénytúlsúlyos', 'Fejlett piaci részvény', 'Globális ESG részvény', 'Új technológiák'],
    rendszeres: [[0, 25000, '5%'], [25000, 32000, '3%'], [32000, Infinity, '2%']],
    tkm: [['10 évre', '4,48%–6,06%'], ['15 évre', '2,70%–4,37%'], ['20 évre', '2,11%–3,6%']],
    egyeb: [['Kedvező TKM', '10 évre 4,48–6,06%, 15 évre 2,70–4,37%, 20 évre 2,11–3,6%'], ['Nincs bónuszszámla', 'több megtakarítási egység már az indulástól – a hozam azonnal az ügyfélé'], ['Alacsony kezdeti költség', '1. év 80%, 2. év 40%, 3. év csak 5% (eseti befizetésnél 1%)']] };
const tvPortUniqa = (a, top, p, logo) => { const hd = a.gyak === 'hó' ? (a.dij || 0) : (a.dij || 0) * (a.gyakSzor || 12) / 12;
    const pc = v => v.toFixed(2).replace('.', ',') + '%';
    return `<div class="tvp">${tvFej(top, esc(`${a.biztosito} – ${a.termek}`), logo)}<div class="pt">
        <div class="pt-c">Eszközalapok hozamai <small>évesítve</small></div>
        <div class="ps ps5">${p.tav.map((t, ti) => `<div class="ps-g"><div class="ps-o">${p.hozam.map(([n, c, h]) => `<div class="ps-b"><em>${pc(h[ti])}</em><span style="height:${h[ti] / 40 * 100}%;background:${c}"></span></div>`).join('')}</div><b>${t}</b></div>`).join('')}</div>
        <div class="pt-lg">${p.hozam.map(([n, c, , ar]) => `<span><i style="background:${c}"></i>${n}${ar ? ` <small>(kötvény/részvény ${ar})</small>` : ''}</span>`).join('')}<span class="jo">a múltbeli hozam nem garancia a jövőbelire</span></div>
        <div class="pt-sz"><b>Széleskörű eszközalap-választék</b><span>15 forint és 5 euró alapú eszközalap – egyszerű, menedzselt és lejáratra optimalizált (Cél 2030–2050) lehetőségekkel; befektetésarányos költség az 1–3. évben 0%.</span></div>
        <div class="pt-ket"><div><div class="pt-c">Díjarányos rendszeres költség</div><table class="pt-b"><tr><th>Havi díj</th><th>Költség</th></tr>${p.rendszeres.map(([t, ig, m]) => { const on = hd >= t && hd < ig;
            return `<tr class="${on ? 'on' : ''}"><td>${ig === Infinity ? `${tvFt(t)} Ft-tól` : t ? `${tvFt(t)} – ${tvFt(ig - 1)} Ft` : `${tvFt(ig)} Ft alatt`}${on ? ' <em>← Ön</em>' : ''}</td><td>${m}</td></tr>`; }).join('')}<tr><td>25 év után</td><td>1,5%</td></tr></table></div>
        <div class="pt-e">${p.egyeb.map(([c, x]) => `<div><b>${c}</b><span>${x}</span></div>`).join('')}</div></div></div>`; };
const tvPortLap = (a, top) => { const p = TV_PORT[a.biztosito], b = TV_BIZT_LAP[a.biztosito]; if(!p) return '';
    const ev = (a.dij || 0) * (a.gyakSzor || 12), logo = b && b.logo ? `<span class="blogo" data-kep="${b.logo}" style="background-image:url('${b.logo}')"></span>` : '';
    if(p.portf) return tvPortSignal(a, top, p, logo);
    if(p.uniqa) return tvPortUniqa(a, top, p, logo);
    // a hozamok állnak a középpontban: eszközalaponként 12 hó / 3 év / 5 év, az 5 éves sávval; a 3 legjobb 5 éves kiemelve
    const KSZ = { A: ['#009999', 'alacsony'], K: ['#e08a00', 'közepes'], M: ['#FF3399', 'magas'] }, pc = v => v == null ? 'n/a' : v.toFixed(2).replace('.', ',') + '%';
    const top3 = p.hozam.filter(h => h[4] != null).map(h => h[4]).sort((x, y) => y - x).slice(0, 3), mx = Math.max(...p.hozam.map(h => h[4] || 0));
    return `<div class="tvp">${tvFej(top, esc(`${a.biztosito} – ${a.termek}`), logo)}<div class="pt">
        <div class="pt-c">Eszközalapok hozamai <small>évesített, forint alapú eszközalapok</small></div>
        <table class="pt-h"><tr><th>Eszközalap</th><th>12 hónap</th><th>3 év</th><th>5 év</th><th></th></tr>
        ${p.hozam.slice().sort((x, y) => (y[4] ?? -99) - (x[4] ?? -99)).map(([n, k, h1, h3, h5]) => `<tr class="${top3.includes(h5) ? 'top' : ''}"><td><i style="background:${KSZ[k][0]}"></i>${esc(n)}</td><td>${pc(h1)}</td><td>${pc(h3)}</td><td><b>${pc(h5)}</b></td>
            <td class="sv"><span style="width:${h5 ? Math.max(4, h5 / mx * 100) : 0}%"></span></td></tr>`).join('')}</table>
        <div class="pt-lg">${Object.values(KSZ).map(([c, n]) => `<span><i style="background:${c}"></i>${n} kockázat</span>`).join('')}<span class="jo">a 3 legjobb 5 éves hozam kiemelve · a múltbeli hozam nem garancia a jövőbelire</span></div>
        <div class="pt-ket"><div><div class="pt-c">Díjarányos bónusz</div><table class="pt-b"><tr><th>Éves rendszeres díj</th><th>Bónusz</th></tr>${p.bonusz.map(([t, ig, m]) => { const on = ev >= t && ev < ig;
            return `<tr class="${on ? 'on' : ''}"><td>${ig === Infinity ? `${tvFt(t)} Ft felett` : t ? `${tvFt(t)} – ${tvFt(ig - 1)} Ft` : `${tvFt(ig)} Ft alatt`}${on ? ' <em>← Ön</em>' : ''}</td><td>${m}</td></tr>`; }).join('')}</table></div>
        <div class="pt-e">${p.egyeb.map(([c, x]) => `<div><b>${c}</b><span>${x}</span></div>`).join('')}</div></div></div>`; };
// A biztosítói oldal kiegészítése: díjak / elismerések és további tudnivalók – soronként, a Tartalom lépésben szerkeszthető.
// Az admin szerkesztése közös (config/tv_bizt_extra), a többieknél csak helyben módosítható.
const TV_BIZT_EXTRA_ALAP = { 'Generali': { dijak: 'Biztosításszakmai Nívódíj – 2024 és 2025 (a biztosítói összteljesítmény elismerése)', info: '' } };
let tvBiztExtra = store.load('sf_tv_bizt_extra', null) || JSON.parse(JSON.stringify(TV_BIZT_EXTRA_ALAP)), tvBiztExtraT = null, tvBiztExtraToltve = false;
async function tvBiztExtraBetolt(){
    if(tvBiztExtraToltve || typeof window.sfGetConfigDoc !== 'function') return; tvBiztExtraToltve = true;
    try { const v = await window.sfGetConfigDoc('tv_bizt_extra');
        if(v && v.adat){ const helyi = store.load('sf_tv_bizt_extra', null); if(!(window.sfIsAdmin && helyi)){ tvBiztExtra = v.adat; store.save('sf_tv_bizt_extra', tvBiztExtra); if(typeof renderTervezet === 'function') renderTervezet(); } } } catch(e){}
}
function tvBiztExtraMent(){
    store.save('sf_tv_bizt_extra', tvBiztExtra);
    if(!window.sfIsAdmin || typeof window.sfSaveConfigDoc !== 'function') return;
    clearTimeout(tvBiztExtraT); tvBiztExtraT = setTimeout(() => window.sfSaveConfigDoc('tv_bizt_extra', { adat: JSON.parse(JSON.stringify(tvBiztExtra)), frissitve: Date.now() }).catch(e => console.warn('Biztosítói kiegészítés mentése sikertelen:', e)), 1200);
}
const tvSorok = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
const tvBiztLap = (nev, top) => { const b = TV_BIZT_LAP[nev]; if(!b) return '';
    const ex = tvBiztExtra[nev] || {}, dij = tvSorok(ex.dijak), inf = tvSorok(ex.info);
    // a biztosító logója a jobb felső körben (a UNIQA-nál, amíg nincs logófájl, a név a márkaszínnel)
    const logo = b.logo ? `<span class="blogo" data-kep="${b.logo}" style="background-image:url('${b.logo}')"></span>` : `<span class="blogo szo" style="color:${b.szin}">${esc(nev)}</span>`;
    return `<div class="tvp">${tvFej(top, esc(nev), logo)}<div class="bz${dij.length || inf.length ? ' tomor' : ''}" style="--bz:${b.szin}"><div class="bz-al">${esc(b.alcim)}</div>${b.bevezeto ? `<p class="bz-be">${esc(b.bevezeto)}</p>` : ''}
        ${b.csop.map(([c, st]) => `<div class="bz-cs"><b>${esc(c)}</b><div class="bz-st">${st.map(([n, f]) => `<div><strong>${esc(n)}</strong><span>${esc(f)}</span></div>`).join('')}</div></div>`).join('')}
        ${dij.length ? `<div class="bz-cs"><b>Díjak, elismerések</b><div class="bz-dij">${dij.map(d => `<div><i>🏆</i><span>${esc(d)}</span></div>`).join('')}</div></div>` : ''}
        ${inf.length ? `<div class="bz-cs"><b>További tudnivalók</b><ul class="bz-info">${inf.map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>` : ''}
        ${b.szoveg ? `<div class="kiem"><span class="chev">»</span><p>${esc(b.szoveg)}</p></div>` : ''}</div>`; };
// UNIQA BodyGuard VIP Pro: a hivatalos csomagtábla képként, a választott csomag oszlopa keretezve
// (az oszlophatárok a kép szélességének %-ában)
const TV_BG = { csomagok: ['Standard', 'Optimum', 'Prémium', 'Szuperior', 'Gyermek'], dij: [20000, 30000, 45000, 72000, 9000],
    oszlop: [[28.75, 13.5], [42.25, 13.5], [55.75, 13.6], [69.35, 15.0], [84.35, 15.4]] };
// ===== Balesetbiztosítások tételesen: UNIQA BodyGuard VIP Pro és SIGNAL Exkluzív Védelem Plusz =====
// tételek: [kulcs, megnevezés]; értékek csomagonként (null = nincs ilyen fedezet)
const TV_BAL_TET = [['halal', 'Baleseti halál'], ['r67', 'Baleseti rokkantság (67–100%)'], ['r36', 'Baleseti rokkantság (36–66%)'], ['r10', 'Baleseti rokkantság (10/15–35%)'],
    ['rehab', 'Rehabilitációs támogatás'], ['korhaz', 'Kórházi napi térítés'], ['mutet', 'Baleseti műtéti térítés'], ['plaszt', 'Baleseti plasztikai műtét'],
    ['eges', 'Égési sérülés'], ['csont', 'Csonttörés'], ['lagy', 'Lágyrészek sérülése'], ['kereso', 'Keresőképtelenség'], ['gyogy', 'Gyógyulási támogatás'],
    ['kullancs', 'Kullancs okozta bénulás'], ['kepalk', 'Képalkotó vizsgálatok'], ['tanul', 'Tanulási támogatás']];
const TV_M = 1000000;
const TV_BAL = {
    uniqa: { nev: 'UNIQA – BodyGuard VIP Pro', rov: 'UNIQA', csomagok: ['Standard', 'Optimum', 'Prémium', 'Szuperior', 'Gyermek'], dij: [20000, 30000, 45000, 72000, 9000],
        e: { halal: [12*TV_M, 15*TV_M, 20*TV_M, 30*TV_M, 1*TV_M], r67: [24*TV_M, 40*TV_M, 60*TV_M, 90*TV_M, 40*TV_M], r36: [12*TV_M, 20*TV_M, 30*TV_M, 45*TV_M, 15*TV_M], r10: [8*TV_M, 12*TV_M, 18*TV_M, 18*TV_M, 6*TV_M],
            rehab: [null, 2*TV_M, 5*TV_M, 7.5*TV_M, 2*TV_M], korhaz: [8000, 10000, 10000, 20000, 5000], mutet: [500000, 1*TV_M, 1*TV_M, 2*TV_M, 100000], plaszt: [750000, 1.5*TV_M, 2*TV_M, 2*TV_M, 1.25*TV_M],
            eges: [500000, 750000, 750000, 1*TV_M, null], csont: [150000, 200000, 300000, 400000, 100000], lagy: [75000, 100000, 150000, 200000, 50000],
            kereso: [100000, 150000, 200000, null, null], gyogy: [null, null, null, 400000, null], kullancs: [1*TV_M, 2*TV_M, 2.5*TV_M, 2.5*TV_M, 2*TV_M], kepalk: [null, null, 150000, 250000, null], tanul: [null, null, null, null, null] } },
    signal: { nev: 'SIGNAL – Exkluzív Védelem Plusz', rov: 'SIGNAL', csomagok: ['TOP', 'TOP PLUSZ', 'TOP PRÉMIUM', 'Gyermek'], dij: [20000, 30000, 40000, 15000],
        e: { halal: [12*TV_M, 17*TV_M, 22*TV_M, null], r67: [24*TV_M, 36*TV_M, 45*TV_M, 24*TV_M], r36: [12*TV_M, 18*TV_M, 24*TV_M, 12*TV_M], r10: [8*TV_M, 12*TV_M, 16*TV_M, 8*TV_M],
            rehab: [null, null, null, null], korhaz: [12000, 15000, 20000, 12000], mutet: [250000, 350000, 500000, 250000], plaszt: [1*TV_M, 1.5*TV_M, 2*TV_M, 1*TV_M],
            eges: [500000, 750000, 1*TV_M, 500000], csont: [50000, 125000, 200000, 50000], lagy: [50000, 50000, 50000, 50000],
            kereso: [100000, 150000, 200000, null], gyogy: [null, null, null, null], kullancs: [null, null, null, null], kepalk: [null, null, null, null], tanul: [null, null, null, 100000] } }
};
const tvBalBizt = () => ['uniqa', 'signal', 'mind'].includes(tvAlap.balBizt) ? tvAlap.balBizt : 'uniqa';
const tvSigIdx = () => Math.max(0, TV_BAL.signal.csomagok.indexOf(tvAlap.sigCsomag || 'TOP PLUSZ'));
// SIGNAL Exkluzív Védelem Plusz – a csomagtábla a választott csomag kiemelésével
function tvSignalLap(lab){
    const B = TV_BAL.signal, ci = tvSigIdx(), dij = B.dij[ci];
    const sorok = TV_BAL_TET.filter(([k]) => B.e[k].some(v => v != null));
    return `<div class="tvp">${tvFej('EGYÉB TERMÉKEK – PÉNZÜGYI VÉDELEM', 'Balesetvédelem')}
        <div class="et-f" style="border-color:#FF3399"><b>${esc(B.nev)} · ${esc(B.csomagok[ci])}</b><span>${tvFt(dij)} Ft/év (${tvFt(Math.floor(dij / 12))} Ft/hó)</span></div>
        <p class="bg-be">A balesetbiztosítás a hirtelen, váratlan külső behatás következtében bekövetkező balesetekre nyújt pénzügyi védelmet – a kockázatviselés ideje alatt, előzmény nélkül bekövetkezett eseményekre.</p>
        <table class="bal-t"><colgroup><col style="width:178px">${B.csomagok.map(() => '<col>').join('')}</colgroup><thead><tr><th>Szolgáltatások (Ft)</th>${B.csomagok.map((c, j) => `<th${j === ci ? ' class="v"' : ''}>${esc(c)}</th>`).join('')}</tr></thead><tbody>
        ${sorok.map(([k, n]) => `<tr><td>${esc(n.replace('10/15', '15').replace('Baleseti rokkantság', 'Rokkantság'))}</td>${B.e[k].map((v, j) => `<td${j === ci ? ' class="v"' : ''}>${v == null ? '—' : tvFt(v)}</td>`).join('')}</tr>`).join('')}
        <tr class="d"><td>1. éves díj</td>${B.dij.map((v, j) => `<td${j === ci ? ' class="v"' : ''}>${tvFt(v)} Ft</td>`).join('')}</tr></tbody></table>
        <div class="bg-info"><div><b>Fontos tudnivalók</b><ul><li>Belépési kor: Gyermek csomag 1–15 év, a többi 1–79 év</li><li>Lejárati kor: gyermek 16 év, felnőtt 80 év</li><li>Várakozási idő: nincs</li><li>Kórházi napidíj: legalább 3 napos ápolástól</li></ul></div>
        <div><b>Többletszolgáltatás baleseti halál esetén</b><ul><li>Tömegközlekedési baleset: +50%</li><li>Szülők együttes halála: +50%</li><li>Légi katasztrófa: +100%</li></ul></div></div>
        ${lab}</div>`;
}
// UNIQA és SIGNAL tételesen, a választott csomagokkal
function tvBalOszLap(lab){
    const U = TV_BAL.uniqa, S = TV_BAL.signal, ui = tvCsomagIdx(), si = tvSigIdx();
    const sorok = TV_BAL_TET.filter(([k]) => U.e[k][ui] != null || S.e[k][si] != null);
    const cella = (v, m) => `<td${v != null && m != null && v === m ? ' class="jobb"' : ''}>${v == null ? '<span class="nem">—</span>' : tvFt(v) + ' Ft'}</td>`;
    const sor = ([k, n]) => { n = n.replace('Baleseti rokkantság', 'Rokkantság'); const a = U.e[k][ui], b = S.e[k][si], m = a != null && b != null && a !== b ? Math.max(a, b) : (a == null) !== (b == null) ? (a ?? b) : null;
        return `<tr><td>${esc(n)}</td>${cella(a, m)}${cella(b, m)}</tr>`; };
    const dU = U.dij[ui], dS = S.dij[si];
    const tobb = sorok.filter(([k]) => { const a = U.e[k][ui], b = S.e[k][si]; return a != null && (b == null || a > b); }).length,
        tobbS = sorok.filter(([k]) => { const a = U.e[k][ui], b = S.e[k][si]; return b != null && (a == null || b > a); }).length;
    return `<div class="tvp osz bal">${tvFej('ÖSSZEHASONLÍTÁS – BALESETVÉDELEM', 'UNIQA vagy SIGNAL?')}
        <div class="osz-kk">${[[U, U.csomagok[ui], dU], [S, S.csomagok[si], dS]].map(([B, c, d]) => `<div class="osz-k"><small>${esc(B.rov)}</small><h3>${esc(B.nev.split(' – ')[1])} · ${esc(c)}</h3>
            <div class="big">${tvFt(d)} Ft</div><div class="em">éves díj · ${tvFt(Math.floor(d / 12))} Ft/hó</div></div>`).join('')}</div>
        <table class="osz-t"><thead><tr><th></th><th>UNIQA<small>BodyGuard VIP Pro · ${esc(U.csomagok[ui])}</small></th><th>SIGNAL<small>Exkluzív Védelem Plusz · ${esc(S.csomagok[si])}</small></th></tr></thead><tbody>
        ${sorok.map(sor).join('')}<tr class="f"><td>Éves díj</td><td${dU < dS ? ' class="jobb"' : ''}>${tvFt(dU)} Ft</td><td${dS < dU ? ' class="jobb"' : ''}>${tvFt(dS)} Ft</td></tr></tbody></table>
        <div class="osz-kul">Tételenként magasabb térítés: UNIQA <b>${tobb}</b>, SIGNAL <b>${tobbS}</b> tételben. A ▲ a magasabb összeget jelöli; a „—” azt, hogy az adott fedezet a csomagban nem szerepel. A térítések pontos feltételei a biztosítók termékleírásában.</div>
        ${lab}</div>`;
}
const tvCsomagIdx = () => { const regi = { Premium: 'Prémium', Superior: 'Szuperior', Gyerek: 'Gyermek' }; return Math.max(0, TV_BG.csomagok.indexOf(regi[tvAlap.csomag] || tvAlap.csomag)); };
const tvFt = n => (n == null || isNaN(n)) ? '–' : Math.round(n).toLocaleString('hu-HU').replace(/\u00a0/g, ' ');
const tvSzam = s => { const m = String(s || '').replace(/\u00a0/g, ' ').match(/-?\d[\d ]*(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(/ /g, '').replace(',', '.')) : null; };
const tvCim = s => String(s || '').toLowerCase().replace(/(^|[\s\-–(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
// a befizetett díj, ha a PDF-ben nincs: kezdő éves díj évente a díjemeléssel nőve
const tvBefizet = a => { if(a.befizetett) return a.befizetett; let s = 0; for(let k = 0; k < (a.ido || 0); k++) s += (a.dij || 0) * (a.gyakSzor || 12) * Math.pow(1 + (a.emeles || 0) / 100, k); return Math.round(s); };
// adókedvezmény a hozamra: kamatadó 15%, szocho 13% (lefelé kerekítve, ahogy az eddigi tervezetekben)
// nyugdíjnál nem kamatadó/szocho, hanem 20% adójóváírás (évente max. 130 000 Ft) – a kalkuláció adataival
const tvAdoSorok = a => { if(a.adojov){ const j = a.adojov; return { sorok: [['20% adójóváírás – összesen igénybe vett', j.ossz], ['Adójóváírás-számla értéke a lejáratkor', j.zaro]].filter(x => x[1] != null), o: j.zaro ?? j.ossz }; }
    const d = tvAdo(a); return { sorok: [['Kamatadó-kedvezmény (15%)', d.k], ['Szociális hozzájárulási adó kedvezmény (13%)', d.sz]], o: d.o }; };
const tvAdo = a => { const h = Math.max(0, (a.kifizetes || 0) - tvBefizet(a)); const k = Math.floor(h * .15), sz = Math.floor(h * .13); return { k, sz, o: k + sz }; };

async function tvKalkOlvas(file){
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdfjs = await regPdfJs();
    const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise;
    // az OVB Online portál összehasonlító kalkulációja (több termék egy PDF-ben): külön beolvasó (app-2-portal.js)
    const elso = (await (await pdf.getPage(1)).getTextContent()).items.map(i => i.str).join(' ');
    if(typeof tvPortalE === 'function' && tvPortalE(elso)) return tvPortalOlvas(pdf, file);
    // a kalkulátor rejtett ékezet-mintasora („öüóúőáű…”) kimarad
    const nfc = s => String(s || '').normalize('NFKC').replace(/[\u200b\u00ad]/g, '').replace(/[öüóúőáűíéÍÉÁŰÚŐÓÜÖ]{4,}/g, '').replace(/\s+/g, ' ').trim();
    const sorok = [], vagas = [];
    let tabla = [], osszX = null;
    for(let p = 1; p <= pdf.numPages; p++){
        const page = await pdf.getPage(p);
        const tc = await page.getTextContent();
        const [vx0, vy0, vx1, vy1] = page.view;
        // előbb sorokba (közel azonos y – a darabok alapvonala néha fél ponttal eltér), azon belül balról jobbra,
        // és a közel álló darabok egy szakasszá fűzve (a nagy hézag új szakasz: felirat | érték)
        const dar = tc.items.map(i => ({ s: nfc(i.str), x: i.transform[4], y: i.transform[5], w: i.width || 0 })).filter(d => d.s && (!d.w || d.w / d.s.length >= 1.6)).sort((a, b) => b.y - a.y);   // a mikroszkopikus (rejtett) betűk nélkül
        const lapSorok = [];
        for(const d of dar){ const u = lapSorok[lapSorok.length - 1]; if(u && Math.abs(u.y - d.y) < 3) u.d.push(d); else lapSorok.push({ y: d.y, d: [d] }); }
        lapSorok.forEach(l => { l.sz = []; l.d.sort((a, b) => a.x - b.x).forEach(d => { const u = l.sz[l.sz.length - 1];
            if(u && d.x - (u.x + u.w) < 9){ u.s += (d.x - (u.x + u.w) > 1.5 ? ' ' : '') + d.s; u.w = d.x + d.w - u.x; } else l.sz.push({ ...d }); }); });
        const szak = lapSorok.flatMap(l => l.sz);
        // a tervezetben a kalkulátor saját fejléce és lábléce helyére a tervezeté kerül: az első számozott
        // szakaszcím („1. Alapadatok”) fölötti részt és a lábléc-sort („… OVB - Név”) levágjuk
        const cimSor = lapSorok.find(l => /^\d\.\s*\S/.test(l.sz[0].s));
        const labSor = lapSorok.slice().reverse().find(l => l.y - vy0 < 60 && l.sz.some(x => /\bOVB\b/.test(x.s)));
        // alul a legalsó tartalomsorig vágunk (a lábléc fölött), így az üres rész nem kicsinyíti a kalkulációt
        const tart = lapSorok.filter(l => !labSor || l.y > labSor.y + 6), legalso = tart.length ? Math.min(...tart.map(l => l.y)) : null;
        vagas.push({ felso: cimSor ? Math.min(vy1, cimSor.y + 18) : vy1 - 20, also: legalso != null ? Math.max(vy0, legalso - 10) : (labSor ? labSor.y + 12 : vy0 + 30), bal: vx0 + 34, jobb: vx1 - 34 });
        const fej = szak.find(s => /^Összesen$/i.test(s.s)); if(fej) osszX = fej.x + fej.w / 2;
        for(const l of lapSorok){
            sorok.push(l.sz.map(s => s.s));
            // számlatábla: az év (1–60), utána legalább 4 számoszlop
            const ev = /^\d{1,2}$/.test(l.sz[0].s) ? +l.sz[0].s : 0;
            const szamok = l.sz.slice(1).filter(s => /^[\d ]+$/.test(s.s));
            if(ev >= 1 && ev <= 60 && szamok.length >= 4){
                const kozel = osszX == null ? szamok[3] : szamok.reduce((m, s) => Math.abs(s.x + s.w / 2 - osszX) < Math.abs(m.x + m.w / 2 - osszX) ? s : m);
                tabla.push({ ev, ossz: tvSzam(kozel.s) });
            }
        }
    }
    const szoveg = sorok.map(l => l.join(' ')).join('\n');
    const mezo = re => { for(const l of sorok) for(let i = 0; i < l.length; i++){ if(!re.test(l[i])) continue;
        const ut = l[i].split(':').slice(1).join(':').trim(); if(ut) return ut; if(l[i + 1]) return l[i + 1]; } return ''; };
    const a = { fajl: file.name, bytes, lapok: pdf.numPages };
    const nevS = sorok.flat().find(s => /\bRÉSZÉRE$/i.test(s)); a.ugyfel = nevS ? tvCim(nevS.replace(/\s*RÉSZÉRE$/i, '')) : '';
    const tipS = sorok.flat().find(s => /KALKULÁCIÓ$/i.test(s)); a.tipus = tipS ? tvCim(tipS.replace(/\s*KALKULÁCIÓ$/i, '')) : 'Megtakarítás';
    const termS = sorok.flat().find(s => /\bTERMÉK\b/i.test(s)) || '';
    const termU = termS.replace(/\s*TERMÉK\b.*$/i, '').trim().toUpperCase();
    const bz = TV_BIZT.find(([re]) => re.test(termU));
    a.biztosito = bz ? bz[1] : tvCim(termU.split(' ')[0]);
    a.termek = tvCim(bz ? termU.replace(bz[0], '').trim() : termU.split(' ').slice(1).join(' ')).replace(/\b(\d+)\.(\d+)\b/g, '$1.$2');
    const dijS = mezo(/^Kezdő díj és gyakoriság/i); a.dij = tvSzam(dijS);
    a.gyak = /negyed/i.test(dijS) ? 'negyedév' : /fél/i.test(dijS) ? 'félév' : /\/\s*év/i.test(dijS) ? 'év' : 'hó';
    a.gyakSzor = { 'hó': 12, 'negyedév': 4, 'félév': 2, 'év': 1 }[a.gyak];
    a.fizMod = mezo(/^Díjfizetési mód/i);
    a.ido = tvSzam(mezo(/^Megtakarítási időtáv|^Futamidő|^Tartam/i));
    a.emeles = tvSzam(mezo(/^Éves díjemelés/i)) || 0;
    a.hozam = tvSzam(mezo(/^Hozam/i));
    a.befizetett = tvSzam(mezo(/^Összes (nyugdíjcélú )?foly\. díj/i));
    // az eseti befizetés a lejárati összegben benne van (eseti VV), ezért a befizetett díjhoz is hozzá kell adni
    a.esetiDij = tvSzam(mezo(/^Összes eseti (befizetett )?díj|^Összes eseti befizetés/i)) || 0;
    if(a.befizetett != null && a.esetiDij) a.befizetett += a.esetiDij;
    // nyugdíjbiztosítás: a termék nevéből (pl. „SIGNAL NYUGDÍJ TERV PLUSZ”), az adójóváírás a kalkulációból
    if(/nyugd/i.test(termU)) a.tipus = 'Nyugdíj';
    const aj = tvSzam(mezo(/^Összes adójóváírás/i)), ajz = tvSzam(mezo(/^Adójóváírás záró/i));
    if(aj != null || ajz != null) a.adojov = { ossz: aj, zaro: ajz };
    const vv = tvSzam(mezo(/^Összes foly\. VV/i)), eseti = tvSzam(mezo(/^Összes eseti VV/i));
    const kiS = szoveg.match(/kifizetés[^:\n]*:\s*([\d ]+)\s*Ft/i);
    a.kifizetes = (tabla.length ? tabla[tabla.length - 1].ossz : null) || (kiS ? tvSzam(kiS[1]) : null) || ((vv || 0) + (eseti || 0)) || null;
    a.tabla = tabla; a.vagas = vagas;
    const ks = szoveg.replace(/\n/g, ' ').match(/(\d+)\s*hónappal később.*?lejárati összeg\s*([\d ]+?)\s*Forinttal,\s*([\d,]+)\s*%-kal/i);
    a.kesobb = ks ? { ho: +ks[1], ft: tvSzam(ks[2]), pct: ks[3] } : null;
    const egy = szoveg.replace(/\n/g, ' ');
    const tn = egy.match(/kalkulációját\s+(.+?)\s*\(MNB reg\. szám:\s*([\d ]+)\)/i);
    a.tan = { nev: tn ? tn[1].trim() : '', mnb: tn ? tn[2].replace(/ /g, '') : '', tel: (egy.match(/Telefonszám:\s*([+\d][\d ]{6,})/i) || [])[1]?.trim() || '', email: (egy.match(/E-mail:\s*([^\s),]+@[^\s),]+)/i) || [])[1] || '' };
    a.elony = TV_ELONY_ALAP[tvTipusK(a)].slice();
    // a Kabala további előnyei (Generali prospektus / termékismertető)
    if(!a.termek && !a.dij && !tabla.length) throw new Error('Ez nem OVB-s kalkulációnak tűnik (nem találtam benne a díjat, a terméket és a számlatáblát).');
    return a;
}

// ---- az oldalak HTML-je ----
// width/height is kell: anélkül a html2canvas a 300×150-es alapméretből számol (elcsúszik, összemegy)
const tvSvg = (s, w, h) => { const k = Math.max(1, Math.ceil(400 / Math.max(w, h))); return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`); };
const tvLogo = c => tvSvg(`<path d="M14 14l9-3v16h-9zM26 10l9-3v20h-9zM38 6l12-5v26H38z" fill="${c}"/><text x="30" y="49" text-anchor="middle" font-family="Georgia,serif" font-size="17" fill="${c}" letter-spacing="1">OVB</text>`, 60, 52);
const TV_CHK = tvSvg('<circle cx="12" cy="12" r="10" fill="none" stroke="#009999" stroke-width="2.4"/><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#009999" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 24, 24);
const tvDat = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getFullYear()).slice(2)}`; };
// a html2canvas az SVG-<img>-et nem rajzolja ki, a háttérképet igen – ezért minden SVG háttérként
const tvKep = (src, cls, st) => `<span class="${cls}" style="background-image:url('${src}');${st || ''}"></span>`;
// az OVB-logó a PDF-ben vektorosan kerül a helyére (a képernyőn és az előnézetben SVG-háttér)
const tvOvb = c => `<span class="logo" data-ovb="${c}" style="background-image:url('${tvLogo(c)}')"></span>`;
const tvLab = n => `<div class="lab"><span>${n}&nbsp;&nbsp;&nbsp;${tvDat()}</span>${tvOvb('#003366')}</div>`;
// minden belső oldal közös feje (a fedlap stílusában): bal szélen átmenetes csík, jobb felső sarokban a célfotó körben, alatta a cím
const tvFej = (top, cim, logo) => `<div class="sav"></div>${logo ? `<div class="skor ures"></div>${logo}` : `<div class="skor" style="background-image:url('${tvKepUrl()}')"></div>`}<div class="sfej"><small>${esc(top)}</small><h2>${cim}</h2><div class="v"></div></div>`;
// fedlap: sima (színes, a pénzügyi cél képével), nyomtatási (fehér) vagy a korábbi kék fotós
const TV_CELOK = [['megtakaritas', 'Megtakarítás'], ['nyugdij', 'Nyugdíj'], ['befektetes', 'Befektetés'], ['otthon', 'Otthon, lakás'], ['gyerek', 'Gyerekek jövője'], ['utazas', 'Utazás'], ['csalad', 'Család']];
let tvSajatKep = (() => { try { return localStorage.getItem('sf_tv_kep') || ''; } catch(e){ return ''; } })(), tvCelKezi = false;
const tvFedlap = () => tvAlap.fedlap === 'nyomtatasi' || tvAlap.fedlap === 'tipo' ? 'nyomtatasi' : 'sima';
const tvKepUrl = () => tvAlap.cel === 'sajat' && tvSajatKep ? tvSajatKep : `prezi/tervezet/cel-${TV_CELOK.some(c => c[0] === tvAlap.cel) ? tvAlap.cel : 'megtakaritas'}.jpg`;
const tvCelBecsles = a => /nyugd/i.test(`${a.tipus} ${a.termek}`) ? 'nyugdij' : /lak[áa]s|otthon/i.test(`${a.tipus} ${a.termek}`) ? 'otthon' : 'megtakaritas';
// a kalkuláció eredeti oldalának (levágott) tartalma a tervezet feje alatt: hová és mekkora méretben kerül (pt, felülről mérve)
const TV_KALK_DOBOZ = { x: 28, y: 152, w: 551, h: 842 - 152 - 54 };
// egy tervezet-oldalra kerülő kalkuláció-részek (egy vagy több eredeti oldal levágott tartalma egymás alatt)
function tvKalkHely(a, lapok){
    const D = TV_KALK_DOBOZ, R = 8, vs = lapok.map(k => (a.vagas || [])[k] || { felso: 822, also: 30, bal: 28, jobb: 567 });
    const cw = Math.max(...vs.map(v => v.jobb - v.bal)), ch = vs.reduce((t, v) => t + v.felso - v.also, 0) + R * (vs.length - 1);
    const s = Math.min(1.08, D.w / cw, D.h / ch); let y = D.y;
    return lapok.map((lap, j) => { const v = vs[j], w = (v.jobb - v.bal) * s, h = (v.felso - v.also) * s, r = { lap, v, s, x: D.x + (D.w - w) / 2, y, w, h }; y += h + R * s; return r; });
}
// a nagyon rövid (pár soros) maradék oldal az előző oldalhoz kerül, hogy ne legyen szinte üres lap
function tvKalkCsop(a){
    const cs = [];
    for(let k = 0; k < a.lapok; k++){ const v = (a.vagas || [])[k], ch = v ? v.felso - v.also : 999;
        if(ch < 150 && cs.length) cs[cs.length - 1].push(k); else cs.push([k]); }
    return cs;
}
function tvLapok(){
    const nev = tvAlap.ugyfel || (tvAj[0] && tvAj[0].ugyfel) || 'Ügyfél', t = tvAlap.tan, o = tvAlap.opc, L = [];
    // az oldalszám a végén kerül a helyére: a kihagyott oldalakat a számozás átugorja
    const sz = () => '%%LAPSZAM%%';
    const csillag = c => tvSvg(`<path d="M30 4l7 17h18l-14 11 5 18-16-11-16 11 5-18L5 21h18z" fill="none" stroke="${c}" stroke-width="3"/><text x="58" y="26" fill="${c}" font-size="9" font-weight="800" font-family="Arial">EXCELLENT</text><text x="58" y="37" fill="${c}" font-size="9" font-weight="800" font-family="Arial">FOR YOU</text><text x="2" y="58" fill="${c}" font-size="6" font-family="Arial">OVB 2026</text>`, 115, 60);
    sz();
    const fl = tvFedlap(), kep = tvKepUrl();
    // fedlap: sima (színes) vagy nyomtatási – ugyanaz az elrendezés fehér alapon, kevesebb tintával
    const ny = fl === 'nyomtatasi';
    L.push({ nev: 'Borító', html: `<div class="tvp c5${ny ? ' nyo' : ''}"><div class="kor" style="background-image:url('${kep}')"></div><div class="gy"></div>
        <span class="star" style="background-image:url('${csillag(ny ? '#003366' : '#fff')}')"></span>
        <div class="tx">${o.egyedi ? '<span class="egyedi">EGYEDI AJÁNLAT</span>' : ''}<small>SZEMÉLYES</small><h1>Pénzügyi Tervezet</h1><div class="nev">${esc(nev)} részére</div></div><div class="chev">»»</div>
        <div class="ft"><span>${esc(t.nev || '')}${t.nev ? ' · pénzügyi tanácsadó' : ''}${tvAlap.elemzo && tvAlap.elemzo.nev ? `${t.nev ? '<br>' : ''}${esc(tvAlap.elemzo.nev)} · ${tvElemSzerep()}` : ''}${tvAlap.fiokv ? `<br>${esc(tvAlap.fiokv)} · fiókvezető` : ''}<br>${esc(tvAlap.hely ? tvAlap.hely + ', ' : '')}${new Date().toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' })}</span>${tvOvb(ny ? '#003366' : '#fff')}</div></div>` });
    const kiem = x => `<b class="km">${x}</b>`;
    if(o.eloszo) L.push({ nev: 'Előszó', html: `<div class="tvp eb">${tvFej('BEVEZETŐ', `Tisztelt <b>${esc(nev)}</b>!`)}<div class="szov">
        <p>Nagy örömömre szolgál, hogy az előzetes felmérés során felvett adatok alapján átnyújthatom Önnek a kiértékelésünk eredményét, személyes pénzügyi tervezetét.</p>
        <p>A pénzügyi tervezés a világ számos országában vált az elmúlt évtizedekben az egyik legsikeresebb pénzügyi szolgáltatássá, és már több nemzetközileg elismert pénzügyi tanácsadó cég és pénzintézet nyújtja az ügyfelei számára.</p>
        <p>Küldetésünk, hogy ${kiem('Semleges, piaci szereplők hatásától mentes')} Európai Vezető Pénzügyi Tanácsadó cégként a legmagasabban képzett és a Magyar Nemzeti Bank által vizsgáztatott szakértőink szolgálják Önt ki. Mivel ${kiem('nincs saját termékünk')}, kizárólag arra fókuszálunk, hogy az Ön által meghatározott pénzügyi célok és biztonság megteremtéséhez ${kiem('nem feltétlenül a legolcsóbb, hanem a legjobb ár/érték arányú megoldást')} válasszuk ki a lehetőségek közül.</p>
        <p>Úgy gondoljuk, hogy a hazánkban lezajlott társadalmi és gazdasági változások olyan környezetet teremtettek, amely során sokan várják el joggal, hogy az anyagi javaik gyarapításával, illetve nyugdíjas éveik anyagi biztonságának megőrzésével kapcsolatos döntéseiket egy szakmailag megalapozott, körültekintő és személyre szabott tervezést és tájékoztatást követően hozhassák meg.</p></div>
        <div class="harom">${[['Semleges', 'piaci szereplők hatásától mentes, európai vezető tanácsadó'], ['Nincs saját termékünk', 'csak az Ön céljaira fókuszálunk'], ['Legjobb ár/érték', 'nem feltétlenül a legolcsóbb megoldás']]
            .map(([c, x]) => `<div>${tvKep(TV_CHK, 'chk2')}<b>${c}</b><span>${x}</span></div>`).join('')}</div>
        ${tvLab(sz())}</div>` });
    if(o.celok && tvCelDb()) L.push({ nev: 'Célok', html: tvCelokLap(tvLab(sz())) });
    if(o.felulv && tvFelulv.length) L.push({ nev: 'Felülvizsgálat – megtakarítás', html: tvFelulvLap(tvLab(sz())) });
    // azonos biztosítónál a termék is a névben, hogy az előnézetben megkülönböztethető legyen
    const ajNev = a => tvAj.filter(x => x.biztosito === a.biztosito).length > 1 ? `${a.biztosito} ${a.termek}` : a.biztosito;
    tvAj.forEach((a, i) => {
        const ado = tvAdo(a), elso = L.length;
        if(!a._kid) a._kid = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);   // állandó azonosító: a kihagyás ehhez kötődik
        L.push({ nev: `Összegző – ${ajNev(a)}`, html: `<div class="tvp">${tvFej(`${i + 1}. ${tvTipusK(a) === 'nyugd' ? 'NYUGDÍJ – NYUGDÍJCÉLÚ MEGTAKARÍTÁS' : `${(a.tipus || 'Megtakarítás').toUpperCase()} – VAGYONFELÉPÍTÉS`}`, esc(`${a.biztosito} – ${a.termek}`))}
            <div class="ossz"><div class="sor1">${tvFt(a.dij)} Ft/${esc(a.gyak)}${a.emeles ? ` · ${String(a.emeles).replace('.', ',')}% éves díjemelés` : ''} · <b>${esc(a.biztosito.toUpperCase())} – ${esc(a.termek.toUpperCase())}</b></div>
            <div class="nagy"><span>${a.ido || ''}. év végén</span><b>${tvFt(a.kifizetes)} Ft</b><em>${a.hozam != null ? `${String(a.hozam).replace('.', ',')}% hozammal · ` : ''}befizetve ${tvFt(tvBefizet(a))} Ft</em></div>
            <div class="elony">${a.elony.filter(Boolean).map(e => `<div>${tvKep(TV_CHK, 'chk')}${esc(e)}</div>`).join('')}</div>
            ${(() => { const t = tvAdoSorok(a); return `<table class="adot">${t.sorok.map(([n, v]) => `<tr><td>${n}</td><td>+ ${tvFt(v)} Ft</td></tr>`).join('')}<tr class="o"><td>${a.adojov ? 'Adójóváírásból összesen' : 'Összes adókedvezmény'}</td><td>+ ${tvFt(t.o)} Ft</td></tr></table>`; })()}
            ${o.kesobb && a.kesobb ? `<div class="kesobb">Ha ${a.kesobb.ho} hónappal később indítja, a lejárati összeg <b>${tvFt(a.kesobb.ft)} Ft-tal (${a.kesobb.pct}%)</b> csökken.</div>` : ''}
            <div class="kp"><div style="background-image:url('prezi/tervezet/cel-gyerek.jpg')"></div><div style="background-image:url('prezi/tervezet/cel-befektetes.jpg')"></div></div></div>
            ${tvLab(sz())}</div>` });
        if(o.bizt && TV_BIZT_LAP[a.biztosito]) L.push({ nev: `Biztosító – ${ajNev(a)}`, html: tvBiztLap(a.biztosito, `${i + 1}. A BIZTOSÍTÓ`) + `${tvLab(sz())}</div>` });
        if(o.port && TV_PORT[a.biztosito]) L.push({ nev: `Portfólió – ${ajNev(a)}`, html: tvPortLap(a, `${i + 1}. PORTFÓLIÓ, ESZKÖZALAPOK, BÓNUSZOK`) + `${tvLab(sz())}</div>` });
        const logo = TV_BIZT_LAP[a.biztosito] && TV_BIZT_LAP[a.biztosito].logo ? `<span class="blogo" data-kep="${TV_BIZT_LAP[a.biztosito].logo}" style="background-image:url('${TV_BIZT_LAP[a.biztosito].logo}')"></span>` : '';
        const csop = a.forras === 'portal' ? [] : tvKalkCsop(a);
        if(a.forras === 'portal') L.push({ nev: `Kalkuláció – ${ajNev(a)}`, html: tvPortKalkLap(a, i, nev, logo, tvLab(sz())) });
        csop.forEach((lapok, k) => L.push({ nev: `Kalkuláció – ${ajNev(a)}${csop.length > 1 ? ` ${k + 1}/${csop.length}` : ''}`, kalk: { aj: i, reszek: tvKalkHely(a, lapok) },
            html: `<div class="tvp kalk">${tvFej(`${i + 1}. KALKULÁCIÓ${csop.length > 1 ? ` · ${k + 1}/${csop.length}` : ''}`, esc(`${a.biztosito} – ${a.termek}`), logo)}<p class="kalk-al">${esc(nev)} részére · OVB kalkulátor</p>${tvLab(sz())}</div>` }));
        L.slice(elso).forEach(l => { l.aj = a._kid; });
    });
    // személybiztosítási ajánlat(ok): oldalanként, változtatás nélkül
    tvSzb.forEach(x => x.meretek.forEach((m, k) => { const h = tvSzbHely(m), n = x.meretek.length;
        L.push({ nev: `Személybiztosítás – ${x.cim}${n > 1 ? ` ${k + 1}/${n}` : ''}`, aj: x.id, szb: { id: x.id, lap: k, ...h },
            html: `<div class="tvp kalk">${tvFej(`SZEMÉLYBIZTOSÍTÁS${n > 1 ? ` · ${k + 1}/${n}` : ''}`, esc(x.cim))}<p class="kalk-al">${esc(nev)} részére</p>
                ${x.tipus === 'kep' ? `<img src="${x.kep}" alt="" style="position:absolute;left:${h.x}px;top:${h.y}px;width:${h.w}px;height:${h.h}px;object-fit:contain">` : ''}${tvLab(sz())}</div>` }); }));
    // összehasonlítás: témakörönként egy oldal, ha legalább két azonos témakörű kalkuláció van
    if(o.osz) tvOszCsop().forEach(([k, l], j) => { if(tvAlap.oszTema[k] === false) return;
        // részletes változat, portálos számítással: bővebb összehasonlítás, utána a termékjellemzők
        if(o.reszl && l.some(x => x.a.forras === 'portal')){
            L.push({ nev: `Összehasonlítás – ${TV_OSZ_TEMA[k]}`, html: tvPortOszLap(k, l, tvAj.length + j + 1, tvLab(sz())) });
            const tl = tvPortTulLap(k, l, tvAj.length + j + 1, '%%LAB%%'); if(tl) L.push({ nev: `Termékjellemzők – ${TV_OSZ_TEMA[k]}`, html: tl.replace('%%LAB%%', tvLab(sz())) });
            return; }
        L.push({ nev: `Összehasonlítás – ${TV_OSZ_TEMA[k]}`, html: tvOszLap(k, l, tvAj.length + j + 1, tvLab(sz())) }); });
    if(o.eszp) L.push({ nev: 'Egészségpénztár', html: `<div class="tvp">${tvFej('EGYÉB TERMÉKEK', 'Prémium Egészségpénztár')}
        <div class="ket"><div><b>CÉGADATOK</b>Alapítás éve: 2002<br>Magyarország legnagyobb egészségpénztára<br>291 000 pénztártag<br>19 000 szolgáltatói partner<br>8 500 kártya-elfogadóhely<br>20% adókedvezmény</div>
        <div><b>VÉDŐHÁLÓ</b>Akár 1 500 000 Ft-os egészségbiztosítási szolgáltatás<br>VÁRÓLISTA: CT, MRI vizsgálatok 10 napon belül, ingyenesen<br>EGYNAPOS SEBÉSZET: évi 300 000 Ft keretösszegig végezhető műtétek<br>Mindössze 335 Ft-os havidíj<br>A szolgáltatáscsomag közeli hozzátartozókra is igényelhető</div></div>
        <div class="et-f"><b>Mire jó az egészségpénztári számla?</b></div>
        <div class="mire">${['Magánorvosi ellátások', 'Gyógyszer és gyógyászati segédeszközök', 'Orvostechnikai eszközök', 'Szemüveg, kontaktlencse', 'Gyógytorna, gyógymasszázs, fizioterápia', 'Kieső jövedelem pótlása', 'Csecsemőápolási termékek, pelenka, tápszerek', 'Számos más szolgáltatás'].map(x => `<div>${x}</div>`).join('')}</div>
        ${tvLab(sz())}</div>` });
    const balB = tvBalBizt(), balU = balB !== 'signal', balS = balB !== 'uniqa';
    if(o.baleset && o.bizt && balU && !tvAj.some(a => a.biztosito === 'UNIQA')) L.push({ nev: 'Biztosító – UNIQA', html: tvBiztLap('UNIQA', 'EGYÉB TERMÉKEK – A BIZTOSÍTÓ') + `${tvLab(sz())}</div>` });
    if(o.baleset && balU){ const ci = tvCsomagIdx(), dij = TV_BG.dij[ci];
        L.push({ nev: 'Balesetvédelem', html: `<div class="tvp">${tvFej('EGYÉB TERMÉKEK – PÉNZÜGYI VÉDELEM', 'Balesetvédelem')}
        <div class="et-f" style="border-color:#FF3399"><b>UNIQA – BodyGuard VIP Pro · ${esc(TV_BG.csomagok[ci])}</b><span>${tvFt(dij)} Ft/év (${tvFt(Math.floor(dij / 12))} Ft/hó)</span></div>
        <p class="bg-be">Egy baleset váratlan és kiszámíthatatlan – egy valami biztos: az anyagi teher, amivel jár. A BodyGuard VIP Pro magas biztosítási összegekkel segít, hogy a váratlan kiadások miatt ne kelljen aggódni.</p>
        <div class="bgt"><img src="prezi/tervezet/bodyguard.png" alt=""><span class="bgk" style="left:${TV_BG.oszlop[ci][0]}%;width:${TV_BG.oszlop[ci][1]}%"></span></div>
        <div class="bg-info"><div><b>Fontos tudnivalók</b><ul><li>Belépési életkor: 1–69 év (Gyermek csomag: 1–17 év)</li><li>Lejárati kor: 75 év</li><li>Várakozási idő: nincs</li><li>Területi hatály: az egész világ (képalkotó vizsgálatok: Magyarország)</li></ul></div>
        <div><b>Újdonságok 2026.10.29-től</b><ul><li>Új fedezet: lágyrészek sérülése</li><li>Csonttörésnél a térítés 50%-ra emelkedett (a súlyos csonttörés továbbra is 100%)</li><li>Magasabb biztosítási összegek: Optimum, Prémium, Gyermek</li></ul></div></div>
        <p class="bg-megj">Egyes fedezetek (pl. műtéti térítés, csonttörés, égési sérülés) a sérülés súlyosságának megfelelő %-ot térítik, a napi térítés az önrész letelte után indul – részletek a feltételekben.</p>
        ${tvLab(sz())}</div>` }); }
    if(o.baleset && balS && o.bizt && TV_BIZT_LAP['Signal Iduna'] && !tvAj.some(a => a.biztosito === 'Signal Iduna')) L.push({ nev: 'Biztosító – Signal Iduna', html: tvBiztLap('Signal Iduna', 'EGYÉB TERMÉKEK – A BIZTOSÍTÓ') + `${tvLab(sz())}</div>` });
    if(o.baleset && balS) L.push({ nev: 'Balesetvédelem – SIGNAL', html: tvSignalLap(tvLab(sz())) });
    if(o.baleset && balB === 'mind') L.push({ nev: 'Balesetvédelem – összehasonlítás', html: tvBalOszLap(tvLab(sz())) });
    if(o.bank && tvBankVal().length) L.push({ nev: 'Bankszámla', html: tvBankLap(tvLab(sz())) });
    if(o.kgfb && typeof tvKgfbVan === 'function' && tvKgfbVan()) L.push({ nev: 'KGFB – ajánlatok', html: tvKgfbLap(tvLab(sz())) });
    ['lakasb', 'kgfb'].forEach(f => { if(!o[f]) return; const l = tvKepek[f]; l.forEach((x, k) => L.push({ nev: `${TV_KEP_NEV[f]}${l.length > 1 ? ` ${k + 1}/${l.length}` : ''}`, html: tvKepLap(f, x, k, l.length, tvLab(sz())) })); });
    if(o.zarszo) L.push({ nev: 'Zárszó', html: `<div class="tvp">${tvFej('ZÁRSZÓ', 'Köszönöm a bizalmát!')}<div class="szov">
        <p>Feltételezzük, hogy korábban nem volt része hasonló tanácsadásban. Mint ahogyan az orvosi szakmában, úgy a mi szakmánkban is rendkívül fontos az egymás iránti bizalom és lojalitás.</p>
        <p>Mások pénzével foglalkozni egy rendkívül konzervatív és érzékeny szakma. Mivel Ön nyitott volt a további együttműködésünkre és segítőkész, ebből adódóan a jövőbeli munkánk biztosan sikeres lesz.</p>
        <p>E tervezet összeállítása az Ön számára természetesen díjmentes volt. Most az Ön segítőkészségét és együttműködését kérem, hogy meghozza a számára felelősségteljes döntést.</p>
        <div class="kiem"><span class="chev">»</span><p>Az én díjazásom <b>ajánlásokból</b> tevődik össze, illetve pozitív döntés esetén a jutalékból. A jutalék fogja fedezni a költségeimet, az Ön ajánlásai pedig a valódi bevételeimet.</p></div>
        <p>Az Ön elvárásai velem szemben már körvonalazódtak abban a kiértékelésben, amit jelenleg a kezében tart. Az én elvárásom Ön felé mindössze már csak a <b>döntés</b> lenne, ami innentől fogva csak Önön múlik.</p></div>
        ${(() => { const e = tvAlap.elemzo || {}, kartya = (x, szerep) => `<div class="nevk"><div class="av">${esc(x.nev.split(' ').map(y => y[0]).join('').slice(0, 2))}</div><div><b>${esc(x.nev)}</b><span>${szerep}${x.mnb ? ' · MNB ' + esc(x.mnb) : ''}</span><span>${esc([x.tel, x.email].filter(Boolean).join(' · '))}</span></div></div>`;
            const k = [t.nev ? kartya(t, 'pénzügyi tanácsadó') : '', e.nev ? kartya(e, tvElemSzerep()) : ''].filter(Boolean);
            return (k.length ? `<div class="nevj${k.length > 1 ? ' ketto' : ''}">${k.join('')}</div>` : '') + (tvAlap.fiokv ? `<div class="nevj-fv">Fiókvezető: <b>${esc(tvAlap.fiokv)}</b></div>` : ''); })()}
        ${tvLab(sz())}</div>` });
    if(tvAj.some(a => a.forras === 'portal')) L.push({ nev: 'Tájékoztató a mintaszámításról', html: tvPortTajLap(tvLab(sz())) });
    // oldalkulcs (ismétlődő név esetén sorszámmal), kihagyás jelölése, oldalszámok
    const db = {}; let n = 0;
    // ajánlat oldalainál a kulcs: azonosító + oldaltípus (a megjelenő név változhat)
    L.forEach(l => { const k0 = l.aj ? l.aj + '|' + l.nev.split(' – ')[0] : l.nev; db[k0] = (db[k0] || 0) + 1; l.kulcs = db[k0] > 1 ? `${k0} #${db[k0]}` : k0; });
    // kézi sorrend (az Előnézet lépésben áthúzással): az ismert oldalak a mentett sorrendben, az újak az eredeti szomszédjuk után
    let R = L;
    if(tvSorrend.length){
        const hely = new Map(tvSorrend.map((k, i) => [k, i]));
        R = L.filter(l => hely.has(l.kulcs)).sort((x, y) => hely.get(x.kulcs) - hely.get(y.kulcs));
        L.forEach((l, i) => { if(hely.has(l.kulcs)) return; const elotte = i > 0 ? R.indexOf(L[i - 1]) : -1; R.splice(elotte + 1, 0, l); });
    }
    R.forEach(l => { l.ki = tvKihagy.has(l.kulcs); l.html = l.html.split('%%LAPSZAM%%').join(l.ki ? '' : String(++n)); });
    return R;
}

// ---- az oldal (űrlap + élő előnézet) ----
function renderTervezet(){
    tvUgyfelAuto();
    tvBiztExtraBetolt();
    if(tvjKell()) tvjFrissit().then(tvjAllapotRajz);
    const host = document.getElementById('tervezetBody'); if(!host) return;
    if(!document.getElementById('tvBetu')){ const l = document.createElement('link'); l.id = 'tvBetu'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;500;600;700;800;900&display=swap'; document.head.appendChild(l); }
    const o = tvAlap.opc, t = tvAlap.tan;
    const kap = (k, cim, al, tilt) => `<label class="tv-kap${tilt ? ' tilt' : ''}"><div><b>${cim}</b>${al ? `<small>${al}</small>` : ''}</div><input type="checkbox" data-tvopc="${k}"${o[k] && !tilt ? ' checked' : ''}${tilt ? ' disabled' : ''}></label>`;
    const ajHtml = (a, i) => { const ado = tvAdo(a);
        // a kalkulációból kiolvasott adatok csak megjelennek (nem szerkeszthetők)
        const m = (cim, v) => `<div class="tv-adat"><small>${cim}</small><b>${v}</b></div>`, pc = v => v == null ? '–' : String(v).replace('.', ',') + '%';
        const tk = tvTipusK(a), alap = TV_ELONY_ALAP[tk], jav = tvJavaslat(a).filter(x => !a.elony.includes(x));
        // összecsukva csak a fejléc a fő számokkal; több kalkulációnál alapból csukva, egynél nyitva
        const nyit = a._nyit === true;
        return `<div class="tv-aj${nyit ? ' nyit' : ''}"><div class="tv-aj-f" data-tvajnyit="${i}" title="${nyit ? 'Összecsukás' : 'Részletek'}">${sfIkonLap('trend', ['narancs', 'teal', 'kek', 'indigo'][i % 4])}<div><b>${esc(a.biztosito)} – ${esc(a.termek)}</b><small>${tvFt(a.dij)} Ft/${esc(a.gyak)} · ${a.ido || '–'} év · a végén <b class="tv-aj-o">${tvFt(a.kifizetes)} Ft</b></small></div><span class="tv-aj-ny">${nyit ? '˄' : '˅'}</span><button type="button" class="tv-x" data-tvtorol="${i}" title="Eltávolítás">×</button></div>
        ${nyit ? `<div class="tv-aj-b"><div class="tv-aj-fajl">${a.forras === 'portal' ? `Portál-összehasonlítás · ${esc(a.fajl)} · ${a.portal.db} termék azonos feltételekkel` : `${esc(a.fajl)} · ${a.lapok} oldal · ${a.tabla.length} éves számlatábla`}</div>
        ${a.forras === 'portal' ? `<label class="tv-aj-bz"${a.biztosito ? '' : ' data-hiany'}>Biztosító${a.biztosito ? '' : ' <b>– a portál nem írja ki, válaszd ki</b>'}<select data-tvajbizt="${i}"><option value="">– válassz –</option>${TV_PORTAL_BIZT_NEVEK.map(n => `<option${a.biztosito === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}<div class="tv-mezok tv-ro">${m('Biztosító', esc(a.biztosito))}${m('Termék', esc(a.termek))}${m('Típus', esc(a.tipus || '–'))}${m(`Díj (Ft / ${esc(a.gyak)})`, tvFt(a.dij))}${m('Futamidő', `${a.ido || '–'} év`)}${m('Éves díjemelés', pc(a.emeles))}${m('Hozam', pc(a.hozam))}${a.esetiDij ? m('Ebből eseti díj', tvFt(a.esetiDij) + ' Ft') : ''}${m('Összes befizetett díj', tvFt(tvBefizet(a)) + ' Ft')}${a.portal && a.portal.vegReal ? m('Mai értéken a végén', tvFt(a.portal.vegReal) + ' Ft') : ''}${m(`A ${a.ido || ''}. év végén`, tvFt(a.kifizetes) + ' Ft')}</div>
        ${(() => { const t = tvAdoSorok(a); return `<div class="tv-ado">${t.sorok.map(([n, v]) => `<div><small>${n}</small><b>+${tvFt(v)} Ft</b></div>`).join('')}<div><small>${a.adojov ? 'Adójóváírásból összesen' : 'Összes adókedvezmény'}</small><b>+${tvFt(t.o)} Ft</b></div></div>`; })()}
        <div class="tv-el"><div class="tv-el-f"><b>Előnyök</b><span class="tv-csomag">${[['megt', 'Megtakarítás'], ['nyugd', 'Nyugdíj']].map(([k, n]) => `<button type="button" data-tvelalap="${i}" data-k="${k}" class="${tk === k ? 'on' : ''}">${n} alap</button>`).join('')}</span></div>
            <div class="tv-el-l">${a.elony.map((e, j) => `<span class="${alap.includes(e) ? 'alap' : ''}">${esc(e)}${alap.includes(e) ? '' : `<button type="button" data-tveltor="${i}" data-j="${j}" aria-label="Törlés">×</button>`}</span>`).join('')}</div>
            ${jav.length ? `<div class="tv-el-j"><small>Javasolt a termékhez:</small>${jav.map(x => `<button type="button" data-tveladd="${i}" data-x="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div>` : ''}
            <div class="tv-el-u"><input data-tvelin="${i}" placeholder="Saját előny hozzáadása…"><button type="button" class="btn" data-tveluj="${i}">Hozzáad</button></div></div>
        ${a.kesobb ? `<div style="margin-top:6px;font-size:12px;color:#64748b">„Ha később indítja”: ${a.kesobb.ho} hónap késés → −${tvFt(a.kesobb.ft)} Ft (−${a.kesobb.pct}%)</div>` : ''}</div>` : ''}</div>`; };
    const vanKesobb = tvAj.some(a => a.kesobb);
    // ---- 1. lépés: fent a termékek csempéken (nagy lejáratkori összeggel), alatta ügyfél / tanácsadó / elemző ----
    const nyitI = tvAj.findIndex(a => a._nyit === true);
    const ajCsempe = (a, i) => `<div class="tvc-cs${nyitI === i ? ' on' : ''}" data-tvajnyit="${i}" title="${nyitI === i ? 'Részletek bezárása' : 'Részletek, előnyök'}">
        <button type="button" class="tvc-x" data-tvtorol="${i}" title="Eltávolítás">×</button>${sfIkonLap('trend', ['narancs', 'teal', 'kek', 'indigo'][i % 4])}
        <small>${a.biztosito ? esc(a.biztosito) : '<span class="tvc-hiany">biztosító?</span>'}${a.forras === 'portal' ? ' · portál' : ''}</small><b>${esc(a.termek)}</b><strong>${tvFt(a.kifizetes)} Ft</strong><span>${tvFt(a.dij)} Ft/${esc(a.gyak)} · ${a.ido || '–'} év</span>
        <em>${nyitI === i ? 'Részletek ˄' : 'Részletek ˅'}</em></div>`;
    const szbCsempe = x => `<div class="tvc-cs tvc-szb"><button type="button" class="tvc-x" data-tvszbx="${x.id}" title="Eltávolítás">×</button>
        <span class="tv-szb-ik">${x.tipus === 'pdf' ? 'PDF' : 'KÉP'}</span><small>Személybiztosítás · ${x.meretek.length} oldal</small>
        <input data-tvszbcim="${x.id}" value="${esc(x.cim)}" aria-label="Cím a tervezetben" title="Cím a tervezetben"></div>`;
    const tanSz = tvTanSzerk || !t.nev;
    const el = tvAlap.elemzo || {};
    const K12 = `<div class="tv-kartya"><h3>Mit ajánlasz?</h3>
        <div class="tvc-racs">${tvAj.map(ajCsempe).join('')}${tvSzb.map(szbCsempe).join('')}${tvPortTul.map((x, i) => `<div class="tvc-cs tvc-szb"><button type="button" class="tvc-x" data-tvtulx="${i}" title="Eltávolítás">×</button><span class="tv-szb-ik">PDF</span><small>Termékjellemzők · portál</small><b>${esc(x.termekek.join(', '))}</b><span>${x.sorok.length} jellemző · a részletes változatban</span></div>`).join('')}
            <label class="tvc-cs tvc-uj" id="tvDrop"><span class="tvc-plusz">+</span><b>Kalkuláció</b><small>OVB-s PDF vagy a portál mentett oldala (HTML) – húzd ide vagy kattints · több is mehet</small><input type="file" id="tvFajl" accept="application/pdf,.pdf,text/html,.html,.htm" multiple hidden></label>
            ${['kgfb', 'lakasb'].map(f => tvKepek[f].map(x => `<div class="tvc-cs tvc-kepcs"><button type="button" class="tvc-x" data-tvkepx="${f}|${x.id}" title="Eltávolítás">×</button><span class="tvc-kk" style="background-image:url('${x.kep}')"></span><small>Kalkuláció képe</small><b>${TV_KEP_NEV[f]}</b></div>`).join('')).join('')}
            <label class="tvc-cs tvc-uj szb" id="tvSzbDrop"><span class="tvc-ik k">🛡️</span><b>Személybiztosítás</b><small>PDF vagy kép · nem kötelező</small><input type="file" id="tvSzbFajl" accept="application/pdf,.pdf,image/*" multiple hidden></label>
            ${[['kgfb', '🚗', 'KGFB'], ['lakasb', '🏠', 'Lakásbiztosítás']].map(([f, ik, n]) => `<label class="tvc-cs tvc-uj szb" data-tvkepfel="${f}"><span class="tvc-ik o">${ik}</span><b>${n}</b><small>kalkuláció képe (képernyőkép) · nem kötelező</small><input type="file" data-tvkepfajl="${f}" accept="image/*" multiple hidden></label>`).join('')}${typeof tvKgfbCsempe === 'function' ? tvKgfbCsempe() : ''}</div>
        ${tvFut ? `<div class="tv-allapot">${esc(tvFut)}</div>` : ''}${tvHiba ? `<div class="tv-hiba">${esc(tvHiba)}</div>` : ''}
        ${nyitI >= 0 ? `<div class="tvc-reszl"><div class="tvc-reszl-f"><b>${esc(tvAj[nyitI].biztosito)} – ${esc(tvAj[nyitI].termek)}</b><button type="button" class="btn" data-tvajnyit="${nyitI}">Bezárás</button></div>${ajHtml(tvAj[nyitI], nyitI)}</div>` : ''}
        ${!tvAj.length ? `<div class="tv-nelkul">Kalkuláció nem kötelező: ha csak <b>személybiztosítást</b>, <b>bankszámlát</b>, <b>balesetvédelmet</b> vagy <b>egészségpénztárat</b> viszel, töltsd ki lent az adatokat, és a Tartalom lépésben kapcsold be őket.</div>` : ''}</div>
    <div class="tv-kartya"><h3>Kinek és ki készíti?</h3><div class="tvc-kik">
        <div class="tvc-szem ugyf"><div class="tvc-szc">Ügyfél</div><div class="tv-mezok egy">
            <label>A nyilvántartásból <small>– célok és meglévő termékek az elemzőfüzetből</small><select data-tvugyf><option value="-1">– válassz ügyfelet –</option>${(() => { const l = registry.map((r, i) => ({ r, i })).filter(x => x.r && x.r.name), ef = x => !!(x.r.elemzofuzet && x.r.elemzofuzet.a), opt = x => `<option value="${x.i}"${tvUgyfelI === x.i ? ' selected' : ''}>${esc(x.r.name)}</option>`, nevr = (x, y) => String(x.r.name).localeCompare(String(y.r.name), 'hu');
                const v = l.filter(ef).sort(nevr), m = l.filter(x => !ef(x)).sort(nevr);
                return (v.length ? `<optgroup label="Kitöltött elemzőfüzettel">${v.map(opt).join('')}</optgroup>` : '') + (m.length ? `<optgroup label="Többi ügyfél">${m.map(opt).join('')}</optgroup>` : ''); })()}</select></label>
            <label>Név<input data-tvalap="ugyfel" value="${esc(tvAlap.ugyfel || (tvAj[0] && tvAj[0].ugyfel) || '')}"></label>
            <label>Helyszín<input data-tvalap="hely" value="${esc(tvAlap.hely)}"></label></div>${tvKtHtml()}</div>
        <div class="tvc-szem"><div class="tvc-szc">Tanácsadó</div>${tanSz ? `<div class="tv-mezok egy">
            <label>Név<input data-tvtan="nev" value="${esc(t.nev)}"></label><label>MNB reg. szám<input data-tvtan="mnb" value="${esc(t.mnb)}"></label>
            <label>Telefon<input data-tvtan="tel" value="${esc(t.tel)}"></label><label>E-mail<input data-tvtan="email" value="${esc(t.email)}"></label></div>
            ${t.nev ? '<button type="button" class="tvc-link" data-tvtanszerk="0">✓ Kész</button>' : ''}`
            : `<b class="tvc-nev">${esc(t.nev)}</b><div class="tvc-adat">${[t.mnb && 'MNB ' + esc(t.mnb), esc(t.tel || ''), esc(t.email || '')].filter(Boolean).join('<br>') || '<i>nincs elérhetőség</i>'}</div>
            <button type="button" class="tvc-link" data-tvtanszerk="1">✎ Módosítás</button>`}</div>
        <div class="tvc-szem opc${el.nev ? ' van' : ''}"><div class="tvc-szc">${el.szerep === 'gyakornok' ? 'Gyakornok' : 'Elemző'} <small>· nem kötelező</small></div>
            <div class="tvc-szerep">${[['elemző', 'Elemző'], ['gyakornok', 'Gyakornok']].map(([k, n]) => `<button type="button" class="${tvElemSzerep() === k ? 'on' : ''}" data-tvelemsz="${k}">${n}</button>`).join('')}</div><div class="tv-mezok egy">
            <label>${el.nev ? 'Név' : ''}<input data-tvelem="nev" value="${esc(el.nev || '')}" placeholder="Válassz munkatársat…" list="tvElemzoLista"></label>
            ${el.nev ? `<label>MNB reg. szám<input data-tvelem="mnb" value="${esc(el.mnb || '')}"></label><label>Telefon<input data-tvelem="tel" value="${esc(el.tel || '')}"></label><label>E-mail<input data-tvelem="email" value="${esc(el.email || '')}"></label>` : ''}</div>
            ${el.nev ? '' : '<div class="tvc-adat">Ha ketten tartjátok a tanácsadást – a munkatárs e-mail címét a listából kitöltjük.</div>'}
            <div class="tv-mezok egy tvc-fv"><label>Fiókvezető <small>– csak a neve kerül a tervezetre, jóváhagyás nélkül</small><input data-tvalap="fiokv" value="${esc(tvAlap.fiokv || '')}" placeholder="nem kötelező" list="tvElemzoLista"></label></div></div></div>
        <datalist id="tvElemzoLista">${(window.sfEmployeesList || window.sfViewAsEmployees || []).map(x => `<option value="${esc(x.name || '')}">`).join('')}</datalist></div>`;
    // ---- 2. lépés: fent a borító, alatta a részek csempéken; a beállítások felugró ablakban (⚙) ----
    const celKep = c => c === 'sajat' ? tvSajatKep : `prezi/tervezet/cel-${c}.jpg`, cel = tvAlap.cel || 'megtakaritas';
    const oszCs = tvOszCsop(), bankV = tvBankVal();
    const oszAjNev = k => { const a = tvAj.find(x => x._kid && x._kid === tvOszAjanl[k]); return a ? a.biztosito : 'nincs'; };
    const RESZEK = [
        ['egyedi', '✨', 'k', 'Egyedi ajánlat', 'kiemelt jelölés a borítón'],
        ['eloszo', '📝', 'l', 'Előszó', 'a fő üzenetek kiemelve'],
        ['celok', '🎯', 't', 'Célok', tvCelDb() ? `${tvCelDb()} kép: ` + tvCelSajat.map(x => x.n || 'saját kép').join(' · ') : 'válassz sablonképeket vagy tölts fel sajátot', 'celok', 'Képek kiválasztása'],
        ['felulv', '💰', 'y', 'Meglévő termékek felülvizsgálata', tvFelulv.length ? `${tvFelulv.length} szerződés · ${tvFt(Math.max(0, tvFelulv.map(tvFvSor).reduce((t, x) => t + (x.m || 0), 0)))} Ft/év megtakarítás` : 'az elemzőfüzet banki, biztosítói oldaláról', 'felulv', 'Táblázat szerkesztése'],
        oszCs.length ? ['osz', '⚖️', 't', 'Összehasonlítás', oszCs.filter(([k]) => tvAlap.oszTema[k] !== false).map(([k, l]) => `${TV_OSZ_TEMA[k]} · ${l.length} termék${l.some(x => x.a.forras === 'portal') ? ' (portál)' : tvOszElteres(l).length ? ' · ⚠ eltérő feltételek' : ''}`).join(', ') || 'nincs téma kiválasztva', 'osz', 'Ajánlott: ' + oszCs.map(([k]) => oszAjNev(k)).join(', ')] : null,
        ['reszl', '🔍', 'k', 'Részletes változat', tvAj.some(a => a.forras === 'portal') ? `bővebb összehasonlítás${tvPortTul.length ? ' + termékjellemzők' : ' · a termékjellemzőkhöz töltsd fel a portál Tulajdonságok fülét is (a mentett HTML-ben már benne van)'}` : 'portálos összehasonlításnál', '', '', !tvAj.some(a => a.forras === 'portal')],
        ['kesobb', '⏳', 'y', '„Ha később indítja”', vanKesobb ? 'a kalkulációból' : 'nincs a kalkulációban', '', '', !vanKesobb],
        ['bizt', '🏢', 'o', 'Biztosító bemutatása', 'Generali, Signal Iduna, UNIQA', 'bizt', '+ díjak, tudnivalók'],
        ['port', '📊', 'k', 'Portfólió, bónuszok', 'eszközalapok, bónuszok'],
        ['eszp', '💚', 't', 'Egészségpénztár', 'Prémium Egészségpénztár'],
        ['baleset', '🛡️', 'r', 'Balesetvédelem', { uniqa: 'UNIQA BodyGuard · ' + TV_BG.csomagok[tvCsomagIdx()], signal: 'SIGNAL · ' + TV_BAL.signal.csomagok[tvSigIdx()], mind: 'UNIQA és SIGNAL összehasonlítás' }[tvBalBizt()], 'baleset', 'Csomag módosítása'],
        ['bank', '🏦', 'k', 'Bankszámla', bankV.length ? bankV.map(b => b.bank).join(', ') + (bankV.some(b => b.id === tvAlap.bankAj) ? ' · ajánlott: ' + bankV.find(b => b.id === tvAlap.bankAj).bank : '') : 'válassz számlacsomagot', 'bank', 'Csomagok módosítása'],
        ['lakasb', '🏠', 'k', 'Lakásbiztosítás', tvKepek.lakasb.length ? `${tvKepek.lakasb.length} kép a kalkulációról` : 'tölts fel képet az 1. lépésben', '', '', !tvKepek.lakasb.length],
        (() => { const kv = typeof tvKgfbVan === 'function' && tvKgfbVan(), n = tvKepek.kgfb.length;
            return ['kgfb', '🚗', 'o', 'KGFB', [kv ? `${tvKgfb.eredmeny.ajanlatok.length} ajánlat a kalkulátorból` : '', n ? `${n} kép a kalkulációról` : ''].filter(Boolean).join(' + ') || 'KGFB kalkuláció vagy kép az 1. lépésben', '', '', !n && !kv]; })(),
        ['zarszo', '👋', 'l', 'Zárszó', 'a neveddel és az elérhetőségeddel']
    ].filter(Boolean);
    const reszCsempe = ([k, ik, sz, cim, al, pop, popSz, tilt]) => { const on = !!o[k] && !tilt;
        return `<label class="tvc-resz${on ? ' on' : ''}${tilt ? ' tilt' : ''}"><span class="tvc-rf"><span class="tvc-ik ${sz}">${ik}</span><input type="checkbox" class="tvc-sw" data-tvopc="${k}"${on ? ' checked' : ''}${tilt ? ' disabled' : ''}></span>
            <b>${cim}</b><small>${esc(al)}</small>${pop && on ? `<button type="button" class="tvc-link" data-tvpop="${pop}">⚙ ${popSz}</button>` : ''}</label>`; };
    const bekapcs = RESZEK.filter(r => o[r[0]] && !r[7]).length;
    const POP = {
        celok: ['Célok – a kollázs képei', `<p class="tvc-pop-al"><b>Megjelenés</b></p><div class="tvc-celstil">${TV_CEL_STIL.map(([k, n, al]) => `<button type="button" class="${(tvAlap.celStil || 'kollazs') === k ? 'on' : ''}" data-tvcelstil="${k}"><b>${n}</b><small>${al}</small></button>`).join('')}</div>
            <p class="tvc-pop-al"><b>A kollázs képei (${tvCelDb()} / ${TV_CEL_MAX})</b> – a sorrend az oldalon is ez; az első kép a legnagyobb. A felirat a kép alján jelenik meg.</p>
            <div class="tvc-celv sajat">${tvCelSajat.map(x => `<div class="tvc-cs-s"><button type="button" class="tvc-x" data-tvcelsx="${x.id}" title="Eltávolítás">×</button><span style="background-image:url('${x.kep}')"></span><input data-tvcelsn="${x.id}" value="${esc(tvCelFelirat(x.n))}" placeholder="Felirat (nem kötelező)"></div>`).join('')}
                ${tvCelSajat.length < TV_CEL_MAX ? `<label class="tvc-celfel" data-tvcelfel><span>+</span><b>Saját kép feltöltése</b><small>húzd ide vagy kattints · több is mehet</small><input type="file" data-tvcelfajl accept="image/*" multiple hidden></label>` : ''}</div>
            <p class="tvc-pop-al" style="margin-top:16px"><b>Sablon képek</b> – kattints a kép hozzáadásához${tvCelDb() >= TV_CEL_MAX ? ' (elérted a legfeljebb 5 képet)' : ''}.</p>
            ${TV_SABLON.map(([cs, l]) => `<div class="tvc-sabcs">${cs}</div><div class="tvc-sab">${l.map(([k, n]) => { const on = tvCelSajat.some(x => x.sab === k);
                return `<button type="button" data-tvsab="${k}" class="${on ? 'on' : ''}"${!on && tvCelDb() >= TV_CEL_MAX ? ' disabled' : ''} title="${on ? 'Kivétel a kollázsból' : 'Hozzáadás a kollázshoz'}"><span style="background-image:url('${tvSabUrl(k)}')">${on ? '<i>✓</i>' : ''}</span><b>${esc(n)}</b></button>`; }).join('')}</div>`).join('')}`],
        felulv: ['Meglévő termékek felülvizsgálata', `<p class="tvc-pop-al">Éves díjak forintban. Az „Új éves díj” a kiváltó ajánlat díja – ebből számolja a megtakarítást.</p>
            <table class="tvc-fv"><thead><tr><th>Termék</th><th>Társaság</th><th>Jelenlegi díj / év</th><th>Új díj / év</th><th></th></tr></thead><tbody>
            ${tvFelulv.map((x, i) => { if(x.t == null){ x.t = x.n || ''; x.tars = ''; }
                const ism = TV_FV_T.some(([, , l]) => l.some(([, n]) => n === x.t));
                return `<tr><td><select data-tvfv="${i}|t">${ism || !x.t ? '' : `<option selected>${esc(x.t)}</option>`}${TV_FV_CSOP.map(([cs, pre]) => `<optgroup label="${cs}">${TV_FV_T.find(y => y[0] === pre)[2].map(([, n]) => `<option${x.t === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Egyéb"><option${x.t === 'Egyéb' ? ' selected' : ''}>Egyéb</option></optgroup></select></td>
                <td><input data-tvfv="${i}|tars" value="${esc(x.tars || '')}" placeholder="pl. Allianz"></td><td><input data-tvfv="${i}|regi" inputmode="numeric" value="${x.regi != null ? tvFt(x.regi) : ''}"></td><td><input data-tvfv="${i}|uj" inputmode="numeric" value="${x.uj != null ? tvFt(x.uj) : ''}" placeholder="pl. 38 000"></td><td><button type="button" class="tv-x" data-tvfvx="${i}" title="Sor törlése">×</button></td></tr>`; }).join('')}
            </tbody></table><div class="tvc-fv-l"><select class="tvc-fv-uj" data-tvfvuj aria-label="Termék hozzáadása"><option value="">+ Termék hozzáadása…</option>${TV_FV_CSOP.map(([cs, pre]) => `<optgroup label="${cs}">${TV_FV_T.find(y => y[0] === pre)[2].map(([, n]) => `<option>${esc(n)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Egyéb"><option>Egyéb</option></optgroup></select>${tvEfA() ? '<button type="button" class="btn" data-tvfvtolt>↺ Újratöltés az elemzőfüzetből</button>' : '<span class="tvc-pop-al">Ügyfél kiválasztásával (1. lépés) az elemzőfüzetből töltődik.</span>'}</div>`],
        osz: ['Összehasonlítás', oszCs.map(([k, l]) => `<div class="tv-osz-sor">
                <button type="button" class="tv-osz-tema${tvAlap.oszTema[k] !== false ? ' on' : ''}" data-tvosz="${k}">${tvAlap.oszTema[k] !== false ? '✓ ' : ''}${TV_OSZ_TEMA[k]} · ${l.length} termék</button>
                ${tvAlap.oszTema[k] !== false ? `<span class="tv-osz-aj">Ajánlott:</span><span class="tv-csomag">${l.slice(0, 3).map(({ a, i }) => `<button type="button" data-tvoszaj="${k}" data-i="${i}" class="${tvOszAjanl[k] && tvOszAjanl[k] === a._kid ? 'on' : ''}">${esc(tvAj.filter(x => x.biztosito === a.biztosito).length > 1 ? a.biztosito + ' ' + a.termek : a.biztosito)}</button>`).join('')}<button type="button" data-tvoszaj="${k}" data-i="-1" class="${!tvOszAjanl[k] ? 'on' : ''}">nincs</button></span>` : ''}</div>
                ${(() => { if(l.some(x => x.a.forras === 'portal')){ const kim = tvAj.filter(a => tvTipusK(a) === k && !l.some(x => x.a === a)).length;
                    return `<div class="tv-osz-info">✓ Portálos összehasonlítás: minden termék ugyanazokkal a feltételekkel számolva.${kim ? ` A többi ${kim} kalkuláció saját oldalain szerepel, az összehasonlításba nem kerül.` : ''}</div>`; }
                    const e = tvOszElteres(l); return e.length ? `<div class="tv-osz-figy">⚠ A kalkulációk eltérő feltételekkel készültek (${e.join(', ')}), ezért a számok nem egymáshoz mérhetők. Készíts összehasonlítást az OVB Online portálon, és töltsd fel azt – vagy kapcsold ki ezt a témát.</div>` : ''; })()}`).join('')],
        bizt: ['Biztosítói oldal kiegészítése', `<p class="tvc-pop-al">Díjak, elismerések, további tudnivalók${window.sfIsAdmin ? ' – <b>közös: mindenkinél megjelenik</b>' : ''}</p>` + Object.keys(TV_BIZT_LAP).map(n => { const ex = tvBiztExtra[n] || {}; return `<div class="tv-bx-b"><b>${esc(n)}</b>
                <label>Díjak, elismerések <small>soronként egy – pl. „Az Év Biztosítója – 2024”</small><textarea rows="3" data-tvbx="${esc(n)}|dijak">${esc(ex.dijak || '')}</textarea></label>
                <label>További tudnivalók <small>soronként egy pont</small><textarea rows="3" data-tvbx="${esc(n)}|info">${esc(ex.info || '')}</textarea></label></div>`; }).join('')],
        baleset: ['Balesetvédelem', `<div class="tv-bank"><small>Biztosító</small><div class="tv-csomag">${[['uniqa', 'UNIQA BodyGuard'], ['signal', 'SIGNAL Exkluzív Védelem Plusz'], ['mind', 'Mindkettő – összehasonlítás']].map(([k, n]) => `<button type="button" data-tvbalb="${k}" class="${tvBalBizt() === k ? 'on' : ''}">${n}</button>`).join('')}</div>
            ${tvBalBizt() !== 'signal' ? `<small>UNIQA BodyGuard VIP Pro csomag</small><div class="tv-csomag">${TV_BG.csomagok.map((c, j) => `<button type="button" data-tvcsomag="${c}" class="${tvCsomagIdx() === j ? 'on' : ''}">${c} · ${tvFt(TV_BG.dij[j])} Ft/év</button>`).join('')}</div>` : ''}
            ${tvBalBizt() !== 'uniqa' ? `<small>SIGNAL Exkluzív Védelem Plusz csomag</small><div class="tv-csomag">${TV_BAL.signal.csomagok.map((c, j) => `<button type="button" data-tvsigcs="${c}" class="${tvSigIdx() === j ? 'on' : ''}">${c} · ${tvFt(TV_BAL.signal.dij[j])} Ft/év</button>`).join('')}</div>` : ''}</div>`],
        bank: ['Bankszámla', `<div class="tv-bank"><small>Számlacsomagok (legfeljebb 3)</small><div class="tv-csomag">${TV_BANK.map(b => { const on = tvAlap.bankok.includes(b.id);
                return `<button type="button" data-tvbank="${b.id}" class="${on ? 'on' : ''}"${!on && tvAlap.bankok.length >= 3 ? ' disabled' : ''}>${on ? '✓ ' : ''}${esc(b.bank)} ${esc(b.csomag)}${b.bonusz ? ` · ${esc(b.bonSz.replace('akár ', ''))}` : ''}</button>`; }).join('')}</div>
            ${bankV.length ? `<small>Ajánlott</small><div class="tv-csomag">${bankV.map(b => `<button type="button" data-tvbankaj="${b.id}" class="${tvAlap.bankAj === b.id ? 'on aj' : ''}">${esc(b.bank)} ${esc(b.csomag)}</button>`).join('')}<button type="button" data-tvbankaj="" class="${!bankV.some(b => b.id === tvAlap.bankAj) ? 'on' : ''}">nincs</button></div>` : ''}
            <small style="font-weight:500">Adatok: ${TV_BANK_FORRAS}</small></div>`]
    };
    if(tvPop && (!POP[tvPop] || !o[tvPop])) tvPop = '';
    const K3 = `<div class="tv-kartya tvc-bor"><div class="tvc-bor-kep" style="background-image:url('${celKep(cel)}')"><span>Borító</span></div>
        <div class="tvc-bor-j"><div class="tvc-bor-f"><b>Borító</b><div class="tv-csomag">${[['sima', 'Sima'], ['nyomtatasi', 'Nyomtatási']].map(([k, n]) => `<button type="button" data-tvfedlap="${k}" class="${tvFedlap() === k ? 'on' : ''}" title="${k === 'nyomtatasi' ? 'fehér alap, kevesebb tinta' : 'színes, teljes képpel'}">${n}</button>`).join('')}</div><small>a kép az ügyfél pénzügyi célja szerint</small></div>
        <div class="tv-kepek tvc-kepek">${TV_CELOK.map(([k, n]) => `<button type="button" data-tvcel="${k}" class="${cel === k ? 'on' : ''}"><span class="kk" style="background-image:url('prezi/tervezet/cel-${k}.jpg')"></span>${n}</button>`).join('')}
            ${tvSajatKep ? `<button type="button" data-tvcel="sajat" class="${cel === 'sajat' ? 'on' : ''}"><span class="kk" style="background-image:url('${tvSajatKep}')"></span>Saját kép</button>` : ''}
            <label title="Saját kép feltöltése"><span class="kk">+</span>Feltöltés<input type="file" id="tvKepFajl" accept="image/*" hidden></label></div></div></div>
    <div class="tvc-mi"><b>Mi kerüljön a tervezetbe?</b><small>${bekapcs} rész bekapcsolva${tvVan() ? ` · ${tvLapok().filter(l => !l.ki).length} oldal` : ''}</small></div>
    <div class="tvc-reszek">${RESZEK.map(reszCsempe).join('')}</div>
    ${tvPop ? `<div class="tvc-pop-hatter" data-tvpop=""><div class="tvc-pop" role="dialog" aria-label="${POP[tvPop][0]}"><div class="tvc-pop-f"><b>${POP[tvPop][0]}</b><button type="button" class="tv-x" data-tvpop="" title="Bezárás">×</button></div>
        <div class="tvc-pop-b">${POP[tvPop][1]}</div><div class="tvc-pop-l"><button type="button" class="btn primary" data-tvpop="">Kész</button></div></div></div>` : ''}`;
    // lépésenként: fent a három fül (állapottal), alattuk csak az aktív lépés kártyája
    if(tvLepes > 3) tvLepes = 3;
    const lapDb = tvVan() ? tvLapok().filter(l => !l.ki).length : 0;
    const allapot = [`${tvAj.length ? tvAj.length + ' kalkuláció' : 'kalkuláció nélkül'} · ${esc(tvAlap.ugyfel || (tvAj[0] && tvAj[0].ugyfel) || '–')}`, tvVan() ? `${lapDb} oldal` : '–', tvVan() ? 'sorrend, ki / be' : '–'];
    const tovabb = n => n < 3 ? `<div class="tv-tovabb"><button type="button" class="btn" data-tvlepes="${n + 1}">Tovább: ${['', 'Tartalom', 'Előnézet'][n]} ›</button></div>` : '';
    const fulek = `<div class="tv-lepesek">${[['1', 'Kalkulációk és ügyfél'], ['2', 'Tartalom'], ['3', 'Előnézet']].map(([n, c], j) => `<button type="button" data-tvlepes="${n}" class="${tvLepes === +n ? 'on' : ''}"><i>${n}</i><span><b>${c}</b><small>${allapot[j]}</small></span></button>`).join('')}</div>`;
    const eloLepes = tvLepes === 3;
    const bal = eloLepes ? '' : `${fulek}<div class="tvc-lepes">${[K12, K3][tvLepes - 1]}</div>${tovabb(tvLepes)}`;
    host.innerHTML = `<div class="pg-hero"><div class="pg-hero-txt"><h2>Tervezet-készítő V3</h2><p>OVB-s kalkulációból személyes pénzügyi tervezet PDF-ben</p></div></div>
    ${eloLepes ? `<div class="tv-lay tv-n-lepes tv-elo-lepes"><div>${fulek}</div>
    <div class="tv-elo"><div class="tv-elo-fej"><div><h3>Előnézet</h3><p>${tvVan() ? `${lapDb} oldal kerül a PDF-be. Húzd az oldalakat a sorrend módosításához; a ✕ gombbal kihagyhatod őket. A kalkuláció oldalai változtatás nélkül kerülnek bele.` : 'Tölts fel egy kalkulációt az 1. lépésben – vagy kalkuláció nélkül a Tartalom lépésben kapcsold be a Bankszámlát, a Balesetvédelmet vagy az Egészségpénztárat.'}</p></div>
        ${tvSorrend.length ? '<button type="button" class="btn" data-tvsorvissza>↺ Eredeti sorrend</button>' : ''}</div>
      <div class="tv-lapok tv-racs" id="tvLapok"></div>` : `<div class="tv-lay tv-n-lepes tv-egy"><div>${bal}</div>
    <div class="tv-elo" hidden><div class="tv-lapok" id="tvLapok"></div>`}
      <div id="tvjAll">${tvjAllapotHtml()}</div>${''}
      <div class="tv-gombok"><button type="button" class="btn" id="tvMegnez"${tvVan() ? '' : ' disabled'}>Előnézet</button><button type="button" class="btn primary" id="tvLetolt"${tvVan() ? '' : ' disabled'}>PDF letöltése</button></div><div class="tv-allapot" id="tvAllapot"></div></div></div>`;
    tvElonezet(); tvEloMeret();
}
// Nagy képernyőn a Tervezet-készítő pontosan kitölti az ablakot – az oldal maga nem görget:
// a bal oldalon a fülek fent maradnak, alattuk a lépés kártyája, jobbra az előnézet görget magán belül.
function tvEloMeret(){
    const lay = document.querySelector('#tervezetBody .tv-lay'); if(!lay || !lay.offsetParent) return;
    const bal = lay.firstElementChild, elo = lay.querySelector('.tv-elo');
    if(matchMedia('(max-width:1100px)').matches){ [lay, bal, elo].forEach(e => { if(e) e.style.height = e.style.maxHeight = ''; }); return; }
    // az oldal alsó belső margója (a tervezet alatt): a szülők alsó paddingje
    let alul = 0; for(let e = lay; e && e !== document.body; e = e.parentElement){ const cs = getComputedStyle(e); alul += (parseFloat(cs.paddingBottom) || 0) + (e === lay ? 0 : parseFloat(cs.borderBottomWidth) || 0); }
    const h = Math.max(380, Math.floor(innerHeight - (lay.getBoundingClientRect().top + scrollY) - alul - 2));
    lay.style.height = h + 'px'; if(bal) bal.style.maxHeight = h + 'px'; if(elo) elo.style.maxHeight = h + 'px';
}
addEventListener('resize', tvEloMeret);
function tvElonezet(){
    const host = document.getElementById('tvLapok'); if(!host) return;
    if(!tvVan()){ host.innerHTML = ''; return; }
    let n = 0;
    if(tvLepes !== 3){ host.innerHTML = ''; return; }
    host.innerHTML = tvLapok().map((l, i) => `<div class="tv-lk${l.ki ? ' ki' : ''}" draggable="true" data-tvlk="${esc(l.kulcs)}" title="Húzd a sorrend módosításához"><div class="tv-sk" data-tvsk="${i}">${l.html || ''}</div>
        <span class="tv-lk-mozg"><button type="button" data-tvmozg="-1" data-k="${esc(l.kulcs)}" title="Előrébb">‹</button><button type="button" data-tvmozg="1" data-k="${esc(l.kulcs)}" title="Hátrébb">›</button></span>
        <button type="button" class="tv-lk-ki" data-tvkihagy="${esc(l.kulcs)}" title="${l.ki ? 'Visszakerül a PDF-be' : 'Ez az oldal nem kerül a PDF-be'}">${l.ki ? '↺ Visszarakás' : '✕ Kihagyás'}</button>
        <span>${l.ki ? '<s>' + esc(l.nev) + '</s> · kihagyva' : `${++n}. ${esc(l.nev)}`}</span></div>`).join('');
    const sk = host.querySelector('.tv-sk'); const sc = sk ? sk.clientWidth / 595 : .25;
    host.querySelectorAll('.tv-sk > .tvp').forEach(p => p.style.transform = `scale(${sc})`);
    // a személybiztosítási PDF oldalai
    tvLapok().forEach(async (l, i) => { if(!l.szb) return; const x = tvSzb.find(y => y.id === l.szb.id); if(!x || x.tipus !== 'pdf') return;
        try { const pdf = x._pdf || (x._pdf = await (await regPdfJs()).getDocument({ data: x.bytes.slice() }).promise);
            const cel = host.querySelector(`[data-tvsk="${i}"]`); if(!cel) return;
            const page = await pdf.getPage(l.szb.lap + 1), k = cel.clientWidth / 595 * 2, vp = page.getViewport({ scale: l.szb.s * k });
            const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
            await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            cv.style.cssText = `position:absolute;left:${l.szb.x / 5.95}%;top:${l.szb.y / 8.42}%;width:${l.szb.w / 5.95}%;height:${l.szb.h / 8.42}%`;
            cel.appendChild(cv);
        } catch(e){} });
    // a kalkuláció oldalai: a PDF-ből kirajzolva
    tvLapok().forEach(async (l, i) => { if(!l.kalk) return;
        try { const a = tvAj[l.kalk.aj], pdfjs = await regPdfJs();
            const pdf = a._pdf || (a._pdf = await pdfjs.getDocument({ data: a.bytes.slice() }).promise);
            const cel = host.querySelector(`[data-tvsk="${i}"]`); if(!cel) return;
            for(const h of l.kalk.reszek){
                const page = await pdf.getPage(h.lap + 1), k = cel.clientWidth / 595 * 2, [, , , vy1] = page.view, vp = page.getViewport({ scale: k });
                const teljes = document.createElement('canvas'); teljes.width = vp.width; teljes.height = vp.height;
                await page.render({ canvasContext: teljes.getContext('2d'), viewport: vp }).promise;
                const cv = document.createElement('canvas'); cv.width = (h.v.jobb - h.v.bal) * k; cv.height = (h.v.felso - h.v.also) * k;
                cv.getContext('2d').drawImage(teljes, h.v.bal * k, (vy1 - h.v.felso) * k, cv.width, cv.height, 0, 0, cv.width, cv.height);
                cv.style.cssText = `position:absolute;left:${h.x / 5.95}%;top:${h.y / 8.42}%;width:${h.w / 5.95}%;height:${h.h / 8.42}%`;
                cel.appendChild(cv);
            }
        } catch(e){} });
}
// Előnézet: egy oldalra kattintva nagyban (lapozható ‹ ›, Esc / háttér: bezárás)
function tvNagy(i){
    const lapok = [...document.querySelectorAll('#tvLapok .tv-sk')]; let ov = document.getElementById('tvNagy');
    if(i == null || !lapok[i]){ if(ov) ov.remove(); return; }
    const sk = lapok[i], lk = sk.closest('.tv-lk'), nev = lk ? (lk.querySelector(':scope > span:last-child')?.textContent || '') : '';
    const W = Math.floor(Math.min((innerHeight - 110) * 595 / 842, innerWidth - 140, 900)), H = Math.round(W * 842 / 595);
    if(!ov){ ov = document.createElement('div'); ov.id = 'tvNagy'; document.body.appendChild(ov); }
    ov.dataset.i = i;
    ov.innerHTML = `<div class="tvn-fej"><b>${esc(nev)}</b><small>${i + 1} / ${lapok.length}</small><button type="button" class="tvn-x" data-tvnagy="x" title="Bezárás (Esc)">×</button></div>
        <button type="button" class="tvn-ny bal" data-tvnagy="${i - 1}" title="Előző oldal"${i ? '' : ' disabled'}>‹</button>
        <div class="tvn-lap" style="width:${W}px;height:${H}px"></div>
        <button type="button" class="tvn-ny jobb" data-tvnagy="${i + 1}" title="Következő oldal"${i < lapok.length - 1 ? '' : ' disabled'}>›</button>`;
    const cel = ov.querySelector('.tvn-lap'), klon = sk.cloneNode(true);
    // a vásznak tartalma nem klónozódik – átmásoljuk
    const reg = sk.querySelectorAll('canvas'); klon.querySelectorAll('canvas').forEach((c, j) => { c.width = reg[j].width; c.height = reg[j].height; c.getContext('2d').drawImage(reg[j], 0, 0); });
    [...klon.childNodes].forEach(n => cel.appendChild(n));
    cel.querySelectorAll(':scope > .tvp').forEach(p => p.style.transform = `scale(${W / 595})`);
}
document.addEventListener('click', e => {
    const n = e.target.closest && e.target.closest('[data-tvnagy]');
    if(n){ tvNagy(n.dataset.tvnagy === 'x' ? null : +n.dataset.tvnagy); return; }
    if(e.target.id === 'tvNagy'){ tvNagy(null); return; }
    const sk = e.target.closest && e.target.closest('#tvLapok .tv-sk'); if(!sk) return;
    tvNagy([...document.querySelectorAll('#tvLapok .tv-sk')].indexOf(sk));
});
document.addEventListener('keydown', e => { const ov = document.getElementById('tvNagy'); if(!ov) return; const i = +ov.dataset.i;
    if(e.key === 'Escape') tvNagy(null); else if(e.key === 'ArrowLeft' && i > 0) tvNagy(i - 1); else if(e.key === 'ArrowRight') tvNagy(i + 1); else return; e.preventDefault(); });
let tvPdfLibP = null;
const tvPdfLib = () => window.PDFLib ? Promise.resolve(window.PDFLib) : (tvPdfLibP || (tvPdfLibP = new Promise((ok, hiba) => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
    s.onload = () => ok(window.PDFLib); s.onerror = () => { tvPdfLibP = null; hiba(new Error('A PDF-készítő nem töltődött be (nincs internet?).')); }; document.head.appendChild(s); })));
// OVB-logó vektorosan (a tvLogo SVG-jével azonos rajz: három oszlop + „OVB” felirat), a megadott dobozba
let tvBetuT = null;
async function tvOvbRajz(PDFLib, doc, p, o){
    const sz = o.w / 60, H = 841.89, x0 = o.x, y0 = H - o.y, c = PDFLib.rgb(...[1, 3, 5].map(i => parseInt((o.c.length === 4 ? o.c.replace(/(\w)/g, '$1$1') : o.c).slice(i, i + 2), 16) / 255));
    p.drawSvgPath('M14 14l9-3v16h-9zM26 10l9-3v20h-9zM38 6l12-5v26H38z', { x: x0, y: y0, scale: sz, color: c, borderWidth: 0 });
    if(!tvBetuT || tvBetuT.doc !== doc) tvBetuT = { doc, f: await doc.embedFont(PDFLib.StandardFonts.TimesRoman) };
    const meret = 17 * sz, w = tvBetuT.f.widthOfTextAtSize('OVB', meret);
    p.drawText('OVB', { x: x0 + 30 * sz - w / 2 - 0.4 * sz, y: y0 - 49 * sz, size: meret, font: tvBetuT.f, color: c, characterSpacing: 1 * sz });
}
// képes logó (biztosító) az eredeti felbontásában, „contain” illesztéssel a dobozba
async function tvKepRajz(doc, p, k, tar){
    try {
        if(!tar[k.src]){ const b = await (await fetch(k.src)).arrayBuffer(); tar[k.src] = /\.png$/i.test(k.src) ? await doc.embedPng(b) : await doc.embedJpg(b); }
        const im = tar[k.src], ar = im.width / im.height, w = Math.min(k.w, k.h * ar), h = w / ar;
        p.drawImage(im, { x: k.x + (k.w - w) / 2, y: 841.89 - k.y - (k.h + h) / 2, width: w, height: h });
    } catch(e){}
}
// megnez: a kész PDF új lapon nyílik meg (letöltés nélkül) – így pontosan az látszik, ami kigenerálódik
// oldalak sorrendje az Előnézet lépésben: áthúzás vagy ‹ › gombok
function tvLapMozgat(kulcs, d, ele){
    const l = tvLapok().map(x => x.kulcs), i = l.indexOf(kulcs); if(i < 0) return;
    l.splice(i, 1);
    let j = ele != null ? l.indexOf(ele) : i + d;
    if(ele != null && j < 0) j = l.length;
    l.splice(Math.max(0, Math.min(l.length, j)), 0, kulcs);
    tvSorrend = l; renderTervezet();
}
(function(){
    let huz = null;
    document.addEventListener('dragstart', e => { const lk = e.target.closest && e.target.closest('#tvLapok [data-tvlk]'); if(!lk) return;
        huz = lk.dataset.tvlk; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', huz); } catch(_){} lk.classList.add('huzva'); });
    document.addEventListener('dragover', e => { if(!huz) return; const lk = e.target.closest && e.target.closest('#tvLapok [data-tvlk]'); if(!lk) return;
        e.preventDefault(); document.querySelectorAll('#tvLapok .cel').forEach(x => x !== lk && x.classList.remove('cel')); lk.classList.add('cel'); });
    document.addEventListener('drop', e => { if(!huz) return; const lk = e.target.closest && e.target.closest('#tvLapok [data-tvlk]'); e.preventDefault();
        const k = huz; huz = null; if(lk && lk.dataset.tvlk !== k){ const r = lk.getBoundingClientRect(), utana = e.clientX > r.left + r.width / 2;
            const l = tvLapok().map(x => x.kulcs).filter(x => x !== k), j = l.indexOf(lk.dataset.tvlk) + (utana ? 1 : 0);
            tvLapMozgat(k, 0, l[j] != null ? l[j] : null); } else renderTervezet(); });
    document.addEventListener('dragend', () => { huz = null; document.querySelectorAll('#tvLapok .huzva, #tvLapok .cel').forEach(x => x.classList.remove('huzva', 'cel')); });
})();
// a kész PDF megjelenítése az oldalon belül (modál), innen le is tölthető
function tvPdfMegjelenit(blob, fajlnev, db, letolt){
    const url = URL.createObjectURL(blob);
    const ov = document.createElement('div'); ov.className = 'modal-overlay tv-pdf-ov';
    ov.innerHTML = `<div class="tv-pdf-d" role="dialog" aria-modal="true" aria-label="Tervezet előnézete">
        <div class="tv-pdf-f"><b>${esc(fajlnev)}</b><span>${db} oldal</span>
            ${letolt ? `<a class="btn" href="${url}" target="_blank" rel="noopener">Megnyitás új lapon</a>
            <button type="button" class="btn primary" data-tvpdfle>PDF letöltése</button>` : '<span class="tvj-zar-c">🔒 Letöltés a vezetői jóváhagyás után</span>'}<button type="button" class="tv-pdf-x" data-tvpdfx title="Bezárás">✕</button></div>
        <div class="tv-pdf-lapok"><div class="tv-pdf-tolt"><div class="tv-spin"></div>Oldalak betöltése…</div></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('ugy-m-nyitva');
    // az oldalak kirajzolása a beépített PDF-olvasóval (minden böngészőben, telefonon is egyformán)
    (async () => { try {
        const pdfjs = await regPdfJs(), pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        const host = ov.querySelector('.tv-pdf-lapok'); if(!host) return; host.innerHTML = '';
        const szel = Math.min(host.clientWidth - 32, 720), dpr = Math.min(2, window.devicePixelRatio || 1);
        for(let n = 1; n <= pdf.numPages; n++){
            if(!ov.isConnected) return;
            const page = await pdf.getPage(n), v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: szel / v0.width * dpr });
            const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; cv.style.width = szel + 'px';
            const lap = document.createElement('div'); lap.className = 'tv-pdf-lap'; lap.appendChild(cv);
            const sz = document.createElement('span'); sz.textContent = `${n} / ${pdf.numPages}`; lap.appendChild(sz);
            host.appendChild(lap);
            await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        }
    } catch(e){ const host = ov.querySelector('.tv-pdf-lapok'); if(host) host.innerHTML = `<iframe src="${url}" title="Tervezet PDF"></iframe>`; } })();
    const zar = () => { ov.remove(); document.body.classList.remove('ugy-m-nyitva'); document.removeEventListener('keydown', esc_); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    function esc_(e){ if(e.key === 'Escape') zar(); }
    document.addEventListener('keydown', esc_);
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-tvpdfx]')) zar(); else if(e.target.closest('[data-tvpdfle]')) letolt(); });
}
// ===== VEZETŐI JÓVÁHAGYÁS =====
// Szintek: MT (jóváhagyás kell) · Tanácsadó (nem kell, nem hagy jóvá) · Vezető (nem kell, jóváhagyhat).
// Az MT (van felettese) tervezetét PDF-be csak akkor töltheti le, ha egy, a láncában
// fölötte álló vezető az adott változatot jóváhagyta. Változtatás után új jóváhagyás kell (a változatot a lapok
// tartalmából számolt ujjlenyomat azonosítja). Tárolás: activity_timers – kérés {uid}_tvjk_{hash} (+ oldalképek
// {uid}_tvjkp_{hash}_{n}), döntés {vezető}_tvjd_{mt}_{hash}; mindenki csak a saját kulcsa alá ír.
let tvjKuldes = false, tvjDontesek = [], tvjKeresek = [], tvjToltve = 0, tvjFut = null;
// a csapatokon átívelő (összefésült) térkép: a felettes lehet másik csapatban
const tvjMap = () => window.sfLathatoMap || window.sfAccessMap || {};
const tvjSzint = uid => { const sz = ((window._admCfg && window._admCfg.szintek) || {})[uid]; return sz || (Object.values(tvjMap()).includes(uid) ? 'vezeto' : 'mt'); };
const tvjLanc = uid => { const m = tvjMap(), l = []; let f = m[uid], n = 0; while(f && !l.includes(f) && n++ < 20){ l.push(f); f = m[f]; } return l; };
const tvjEn = () => (window.sfCurrentUser || {}).uid;
const tvjKell = () => { const u = tvjEn(); return !!(u && tvjMap()[u] && tvjSzint(u) === 'mt'); };
const tvjJovahagyok = uid => tvjLanc(uid).filter(l => tvjSzint(l) === 'vezeto' || !tvjMap()[l]);
function tvjHash(){
    // a mai dátum (borító, lábléc) nem számít változtatásnak – a jóváhagyás másnap is érvényes marad
    const ma1 = tvDat(), ma2 = new Date().toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' }), datTelen = x => String(x).split(ma1).join('').split(ma2).join('');
    const lapok = tvLapok().filter(l => !l.ki), sz = JSON.stringify([lapok.map(l => datTelen(l.html)), tvAj.map(a => [a.nev || a.fajl || '', (a.bytes && (a.bytes.byteLength || a.bytes.length)) || 0]), (typeof tvSzb !== 'undefined' ? tvSzb : []).map(x => [x.id, x.meretek && x.meretek.length])]);
    let h = 5381; for(let i = 0; i < sz.length; i++) h = ((h << 5) + h + sz.charCodeAt(i)) >>> 0;
    let h2 = 52711; for(let i = sz.length - 1; i >= 0; i--) h2 = ((h2 << 5) + h2 ^ sz.charCodeAt(i)) >>> 0;
    return h.toString(36) + h2.toString(36);
}
const tvjNev = uid => { const e = (window.sfEmployeesList || window.sfViewAsEmployees || []).find(x => x.uid === uid); return e ? (e.name || e.email) : (uid === tvjEn() ? ((window.sfCurrentUser || {}).name || '') : ''); };
async function tvjFrissit(eroltet){
    if(typeof window.sfTvjLista !== 'function') return;
    if(!eroltet && Date.now() - tvjToltve < 30000) return;
    if(tvjFut) return tvjFut;
    tvjFut = (async () => { try { [tvjDontesek, tvjKeresek] = await Promise.all([window.sfTvjLista('tvjd'), window.sfTvjLista('tvjk')]); tvjToltve = Date.now(); } catch(e){ console.warn('Jóváhagyások betöltése:', e); } finally { tvjFut = null; } })();
    return tvjFut;
}
// az aktuális változat állapota: null (nem kell) | { all: 'nincs'|'var'|'ok'|'vissza', d, h }
function tvjAllapot(){
    if(!tvjKell()) return null;
    const u = tvjEn(), h = tvjHash(), kr = tvjKeresek.find(x => x.uid === u && x.hash === h), jo = new Set(tvjJovahagyok(u).concat((kr && kr.jo) || []));
    const d = tvjDontesek.filter(x => x.mt === u && x.hash === h && jo.has(x.uid)).sort((a, b) => (b.ido || 0) - (a.ido || 0))[0];
    if(d) return { all: d.ok ? 'ok' : 'vissza', d, h };
    if(tvjKeresek.some(x => x.uid === u && x.hash === h)) return { all: 'var', h };
    return { all: 'nincs', h };
}
const tvjZarolt = () => { const a = tvjAllapot(); return !!(a && a.all !== 'ok'); };
function tvjAllapotHtml(){
    if(!tvjKell()) return '';
    const a = tvjAllapot(); if(!a) return '';
    const nap = t => t ? new Date(t).toLocaleString('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    if(a.all === 'ok') return `<div class="tvj ok"><b>✓ Jóváhagyva</b><span>${esc(tvjNev(a.d.uid) || 'a vezetőd')} · ${nap(a.d.ido)} – a PDF letölthető.</span></div>`;
    if(a.all === 'var') return `<div class="tvj var"><b>⏳ Jóváhagyásra vár</b><span>A vezetőd (${esc(tvjJovahagyok(tvjEn()).map(tvjNev).filter(Boolean).join(', '))}) még nem nézte meg ezt a változatot.</span><button type="button" class="btn" data-tvjfrissit>Frissítés</button></div>`;
    if(a.all === 'vissza') return `<div class="tvj vissza"><b>↩ Visszaküldve</b><span>${esc(tvjNev(a.d.uid) || 'A vezetőd')}: „${esc(a.d.megj || 'nincs megjegyzés')}” – javítsd, majd küldd újra.</span><button type="button" class="btn primary" data-tvjkuld>Újraküldés</button></div>`;
    return `<div class="tvj nincs"><b>🔒 Vezetői jóváhagyás szükséges</b><span>A PDF-et a vezetőd jóváhagyása után töltheted le. Ha a tervezet kész, küldd el neki – az előnézetet közben is megnézheted.</span><button type="button" class="btn primary" data-tvjkuld>Jóváhagyásra küldés</button></div>`;
}
function tvjAllapotRajz(){ const h = document.getElementById('tvjAll'); if(h) h.innerHTML = tvjAllapotHtml();
    const g = document.getElementById('tvLetolt'); if(g) g.textContent = (tvjZarolt() ? '🔒 ' : '') + 'PDF letöltése'; }
function tvjFigyelmeztet(){ tvjAllapotRajz(); const h = document.getElementById('tvjAll'); if(h){ h.scrollIntoView({ block: 'center', behavior: 'smooth' }); h.classList.remove('rezeg'); void h.offsetWidth; h.classList.add('rezeg'); } }
async function tvjKuld(){ tvjKuldes = true; try { await tvLetolt(true); } finally { tvjKuldes = false; } }
// a kész PDF oldalait képként (pdf.js) feltöltjük, hogy a vezető pontosan azt lássa, ami a PDF-be kerül
// a kész PDF oldalai JPEG-képként (pdf.js) – a Firestore-ba oldalanként egy dokumentum (≤ ~900 kB)
async function tvPdfKepek(blob, ir){
    const pdfjs = await regPdfJs(), pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise, L = [];
    for(let n = 1; n <= pdf.numPages; n++){
        if(ir) ir(n, pdf.numPages);
        const page = await pdf.getPage(n), v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 1100 / v0.width });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
        await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        let q = .72, kep = cv.toDataURL('image/jpeg', q); while(kep.length > 900000 && q > .3){ q -= .12; kep = cv.toDataURL('image/jpeg', q); }
        L.push(kep);
    }
    return L;
}
async function tvjFeltolt(blob, db){
    const all = document.getElementById('tvAllapot'); const ir = t => { if(all) all.textContent = t; };
    try {
        const h = tvjHash(), kepek = await tvPdfKepek(blob, (n, m) => ir(`Küldés a vezetődnek… ${n} / ${m}`));
        for(let n = 1; n <= kepek.length; n++){ ir(`Küldés a vezetődnek… ${n} / ${kepek.length}`); await window.sfTvjIr(`tvjkp_${h}_${n}`, { col: 'tvjkp', hash: h, n, kep: kepek[n - 1] }); }
        const ugyfel = tvAlap.ugyfel || (tvAj[0] && tvAj[0].ugyfel) || '';
        // a jóváhagyók listája a kérésben: a vezető oldalán így nem kell újra kiszámolni (ott más csapat-beállítás /
        // térkép lehet érvényben – emiatt előfordult, hogy a vezetőnél nem jelent meg a jóváhagyás)
        await window.sfTvjIr(`tvjk_${h}`, { col: 'tvjk', hash: h, db: kepek.length, ugyfel, nev: (window.sfCurrentUser || {}).name || '', ido: Date.now(), jo: tvjJovahagyok(tvjEn()) });
        ir('Elküldve jóváhagyásra.');
        await tvjFrissit(true); tvjAllapotRajz();
    } catch(e){ ir(''); alert('Nem sikerült elküldeni: ' + (e.message || e)); }
}
// ---- a letöltött tervezet mentése az ügyfélhez (10 perces füzet: T lépés + „Tervezet” fül) ----
// Az oldalak képként kerülnek a Firestore-ba ({uid}_tvu_{hash}_{n}), az ügyfélrekordba csak a lista
// (r.tervezetek: [{ h, db, ido, uid, nev }], legfeljebb 5, a legújabb elöl) és a lépés pipája (r.tervezet).
const tvNevNorm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
function tvUgyfelIdx(){
    if(tvUgyfelI >= 0 && registry[tvUgyfelI]) return tvUgyfelI;
    const n = tvNevNorm(tvAlap.ugyfel || (tvAj[0] && tvAj[0].ugyfel)); if(!n) return -1;
    return registry.findIndex(r => r && r.name && tvNevNorm(r.name) === n);
}
let tvMentveHash = '';
async function tvUgyfelhezMent(blob){
    const all = document.getElementById('tvAllapot'); const ir = t => { if(all) all.textContent = t; };
    const idx = tvUgyfelIdx();
    if(idx < 0){ ir('A PDF elkészült. Ügyfélhez nincs mentve: válaszd ki az ügyfelet az 1. lépésben (A nyilvántartásból).'); return; }
    const r = registry[idx], h = tvjHash(), en = (window.sfCurrentUser || {}).uid || '';
    if(typeof window.sfTvjIr !== 'function' || !en){ ir(''); return; }
    try {
        const volt = (r.tervezetek || []).find(x => x.h === h && x.uid === en);
        let db = volt ? volt.db : 0;
        if(!volt && tvMentveHash !== h){
            const kepek = await tvPdfKepek(blob, (n, m) => ir(`Mentés az ügyfélhez (${r.name})… ${n} / ${m}`));
            for(let n = 1; n <= kepek.length; n++) await window.sfTvjIr(`tvu_${h}_${n}`, { col: 'tvu', hash: h, n, kep: kepek[n - 1] });
            db = kepek.length; tvMentveHash = h;
        }
        r.tervezetek = [{ h, db, ido: Date.now(), uid: en, nev: (window.sfCurrentUser || {}).name || '' }].concat((r.tervezetek || []).filter(x => !(x.h === h && x.uid === en))).slice(0, 5);
        r.tervezet = true;
        store.save('sf_registry', registry); if(typeof persistReg === 'function') persistReg(idx);
        if(typeof renderRegistry === 'function') try { renderRegistry(); } catch(e){}
        ir(`Mentve az ügyfélhez: ${r.name} (10 perces füzet → Tervezet).`);
    } catch(e){ ir('A PDF elkészült, de az ügyfélhez mentés nem sikerült: ' + (e.message || e)); }
}
// utólag feltöltött (máshol elkészült) tervezet-PDF mentése az ügyfélhez – ugyanúgy oldalképekként
async function tvuFeltolt(i, fajl){
    const r = registry[i], en = (window.sfCurrentUser || {}).uid || '';
    if(!r || !fajl) return;
    if(!/pdf$/i.test(fajl.type) && !/\.pdf$/i.test(fajl.name)){ alert('Csak PDF tölthető fel.'); return; }
    if(typeof window.sfTvjIr !== 'function' || !en){ alert('A feltöltéshez be kell jelentkezni.'); return; }
    const tolt = document.createElement('div'); tolt.className = 'modal-overlay tv-tolt';
    tolt.innerHTML = '<div class="tv-tolt-d"><div class="tv-spin"></div><b>Tervezet feltöltése…</b><span class="tv-tolt-sz">Előkészítés</span><div class="tv-tolt-sav"><i></i></div></div>';
    document.body.appendChild(tolt);
    const ir = (n, m) => { const sz = tolt.querySelector('.tv-tolt-sz'); if(sz) sz.textContent = `${n} / ${m} oldal`; const b = tolt.querySelector('.tv-tolt-sav i'); if(b) b.style.width = Math.round(n / m * 100) + '%'; };
    try {
        const buf = new Uint8Array(await fajl.arrayBuffer());
        let h1 = 5381, h2 = 52711; for(let k = 0; k < buf.length; k += 7){ h1 = ((h1 << 5) + h1 + buf[k]) >>> 0; h2 = ((h2 << 5) + h2 ^ buf[k]) >>> 0; }
        const h = 'f' + h1.toString(36) + h2.toString(36) + buf.length.toString(36);
        const kepek = await tvPdfKepek(new Blob([buf], { type: 'application/pdf' }), ir);
        for(let n = 1; n <= kepek.length; n++) await window.sfTvjIr(`tvu_${h}_${n}`, { col: 'tvu', hash: h, n, kep: kepek[n - 1] });
        r.tervezetek = [{ h, db: kepek.length, ido: Date.now(), uid: en, nev: (window.sfCurrentUser || {}).name || '', fajl: fajl.name, feltoltve: true }]
            .concat((r.tervezetek || []).filter(x => !(x.h === h && x.uid === en))).slice(0, 5);
        r.tervezet = true;
        store.save('sf_registry', registry); if(typeof persistReg === 'function') persistReg(i);
        if(typeof renderRegistry === 'function') try { renderRegistry(); } catch(e){}
    } catch(e){ alert('Nem sikerült feltölteni: ' + (e.message || e)); }
    finally { tolt.remove(); }
}
document.addEventListener('change', e => { const t = e.target; if(!t.matches || !t.matches('input[data-tvufel]')) return; const f = t.files && t.files[0]; const i = +t.dataset.tvufel; t.value = ''; if(f) tvuFeltolt(i, f); });
// mentett tervezet megnyitása az ügyfél adatlapjáról: oldalak képként + letöltés PDF-ként
async function tvuNezo(i, h){
    const r = registry[i], t = r && (r.tervezetek || []).find(x => x.h === h); if(!t) return;
    const ov = document.createElement('div'); ov.className = 'modal-overlay tv-pdf-ov';
    const datum = new Date(t.ido).toLocaleString('hu-HU', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    ov.innerHTML = `<div class="tv-pdf-d" role="dialog" aria-modal="true"><div class="tv-pdf-f"><b>${esc(r.name || 'Tervezet')}</b><span>Tervezet · ${datum} · ${t.db || ''} oldal</span>
        <button type="button" class="btn primary" data-tvuletolt disabled>PDF letöltése</button><button type="button" class="tv-pdf-x" data-tvuzar title="Bezárás">✕</button></div>
        <div class="tv-pdf-lapok"><div class="tv-pdf-tolt"><div class="tv-spin"></div>Oldalak betöltése…</div></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('ugy-m-nyitva');
    const zar = () => { ov.remove(); document.body.classList.remove('ugy-m-nyitva'); };
    const kepek = [];
    ov.addEventListener('click', async e => {
        if(e.target.closest('[data-tvuzar]')) return zar();
        const g = e.target.closest('[data-tvuletolt]'); if(!g || !kepek.length) return;
        g.disabled = true; g.textContent = 'PDF készül…';
        try { const PDFLib = await tvPdfLib(), doc = await PDFLib.PDFDocument.create();
            for(const k of kepek){ const im = await doc.embedJpg(k), p = doc.addPage([595.28, 595.28 * im.height / im.width]); p.drawImage(im, { x: 0, y: 0, width: p.getWidth(), height: p.getHeight() }); }
            const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await doc.save()], { type: 'application/pdf' }));
            a.download = `${String(r.name || 'Ugyfel').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_')}_Tervezet.pdf`;
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } catch(err){ alert('Nem sikerült a PDF: ' + (err.message || err)); }
        g.disabled = false; g.textContent = 'PDF letöltése';
    });
    const host = ov.querySelector('.tv-pdf-lapok');
    for(let n = 1; n <= (t.db || 40); n++){ const d = await window.sfAktivitasOlvas(`${t.uid}_tvu_${h}_${n}`).catch(() => null); if(!d){ if(!t.db) break; continue; } kepek.push(d.kep); }
    if(!ov.isConnected) return;
    host.innerHTML = kepek.length ? kepek.map((src, j) => `<div class="tv-pdf-lap"><img src="${src}" alt="" style="width:min(720px, 100%);display:block"><span>${j + 1} / ${kepek.length}</span></div>`).join('') : '<p class="sb-tipp" style="padding:20px;color:#fff">Az oldalak nem tölthetők be.</p>';
    const g = ov.querySelector('[data-tvuletolt]'); if(g) g.disabled = !kepek.length;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-tvunyit]'); if(!b) return; e.preventDefault(); e.stopPropagation(); const [i, h] = b.dataset.tvunyit.split('|'); tvuNezo(+i, h); }, true);
// ---- vezetői oldal: kezdőlapi sáv + jóváhagyó ablak ----
function tvjVaroLista(){
    const u = tvjEn(); if(!u) return [];
    // a kérésben tárolt jóváhagyók (új kérések); régi kérésnél a saját térkép / szintek alapján
    const joK = k => Array.isArray(k.jo) && k.jo.length ? k.jo : (tvjSzint(k.uid) === 'mt' ? tvjJovahagyok(k.uid) : []);
    return tvjKeresek.filter(k => k.uid !== u && joK(k).includes(u)
        && !tvjDontesek.some(d => d.mt === k.uid && d.hash === k.hash && joK(k).includes(d.uid)))
        .sort((a, b) => (b.ido || 0) - (a.ido || 0));
}
async function tvjSav(){
    const u = tvjEn(); if(!u) return;
    // a felettes-térkép később töltődik be – ha még nincs meg, pár másodperc múlva újra (különben csak 5 perc múlva jelenne meg)
    if(!window.sfLathatoMap){ clearTimeout(tvjSav._t); tvjSav._t = setTimeout(tvjSav, 4000); return; }
    if(!Object.values(tvjMap()).includes(u)) return;
    await tvjFrissit();
    const l = tvjVaroLista(), h = document.getElementById('page-home');
    let sv = document.getElementById('tvjSav');
    if(!l.length || !h){ if(sv) sv.remove(); return; }
    if(!sv){ sv = document.createElement('div'); sv.id = 'tvjSav'; sv.className = 'card hv-sav tvj-sav'; h.prepend(sv); }
    sv.innerHTML = `<i>${typeof sfIkon === 'function' ? sfIkon('pipa') : '✓'}</i><span><b>${l.length} tervezet vár jóváhagyásra</b><small>${esc(l.slice(0, 3).map(k => `${k.nev || tvjNev(k.uid)} – ${k.ugyfel || 'ügyfél'}`).join(' · '))}${l.length > 3 ? ' …' : ''}</small></span><button type="button" class="btn primary" data-tvjlista>Megnézem</button>`;
}
setTimeout(function tvjIdozit(){ try { tvjSav(); } catch(e){} setTimeout(tvjIdozit, 300000); }, 6000);
document.addEventListener('visibilitychange', () => { if(!document.hidden) { tvjToltve = 0; tvjSav(); } });
function tvjListaAblak(){
    const l = tvjVaroLista();
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal tvj-m"><div class="modal-head">Jóváhagyásra váró tervezetek</div><div class="modal-body">${l.length ? l.map(k => `<button type="button" class="tvj-elem" data-tvjnyit="${esc(k.uid)}|${esc(k.hash)}"><b>${esc(k.ugyfel || 'Ügyfél')}</b><span>${esc(k.nev || tvjNev(k.uid))} · ${k.db || '?'} oldal · ${k.ido ? new Date(k.ido).toLocaleString('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</span><em>Megnyitás ›</em></button>`).join('') : '<p class="sb-tipp">Nincs jóváhagyásra váró tervezet.</p>'}</div>
        <div class="modal-foot"><button type="button" class="btn" data-tvjx>Bezárás</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-tvjx]')) return ov.remove();
        const b = e.target.closest('[data-tvjnyit]'); if(b){ const [mt, h] = b.dataset.tvjnyit.split('|'); ov.remove(); tvjNezo(mt, h); } });
}
async function tvjNezo(mt, h){
    const k = tvjKeresek.find(x => x.uid === mt && x.hash === h) || {};
    const ov = document.createElement('div'); ov.className = 'modal-overlay tv-pdf-ov';
    ov.innerHTML = `<div class="tv-pdf-d" role="dialog" aria-modal="true"><div class="tv-pdf-f"><b>${esc(k.ugyfel || 'Tervezet')}</b><span>${esc(k.nev || tvjNev(mt))} · ${k.db || ''} oldal</span>
        <button type="button" class="btn" data-tvjnem>↩ Visszaküldés</button><button type="button" class="btn primary" data-tvjok>✓ Jóváhagyás</button><button type="button" class="tv-pdf-x" data-tvjzar title="Bezárás">✕</button></div>
        <div class="tv-pdf-lapok"><div class="tv-pdf-tolt"><div class="tv-spin"></div>Oldalak betöltése…</div></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('ugy-m-nyitva');
    const zar = () => { ov.remove(); document.body.classList.remove('ugy-m-nyitva'); };
    (async () => { const host = ov.querySelector('.tv-pdf-lapok'); const db = k.db || 0, kepek = [];
        for(let n = 1; n <= (db || 40); n++){ const d = await window.sfAktivitasOlvas(`${mt}_tvjkp_${h}_${n}`); if(!d){ if(!db) break; continue; } kepek.push(d.kep); }
        if(!ov.isConnected) return;
        host.innerHTML = kepek.length ? kepek.map((src, i) => `<div class="tv-pdf-lap"><img src="${src}" alt="" style="width:min(720px, 100%);display:block"><span>${i + 1} / ${kepek.length}</span></div>`).join('') : '<p class="sb-tipp" style="padding:20px">Az oldalak nem tölthetők be.</p>'; })();
    const dont = async (ok) => {
        let megj = '';
        if(!ok){ megj = prompt('Mit javítson a munkatárs? (megjegyzés a visszaküldéshez)', ''); if(megj === null) return; }
        try { await window.sfTvjIr(`tvjd_${mt}_${h}`, { col: 'tvjd', mt, hash: h, ok, megj, ugyfel: k.ugyfel || '', ido: Date.now() });
            await tvjFrissit(true); zar(); tvjSav(); }
        catch(e){ alert('Nem sikerült menteni: ' + (e.message || e)); }
    };
    ov.addEventListener('click', e => { if(e.target.closest('[data-tvjzar]')) return zar(); if(e.target.closest('[data-tvjok]')) return dont(true); if(e.target.closest('[data-tvjnem]')) return dont(false); });
}
document.addEventListener('click', e => {
    if(e.target.closest('[data-tvjlista]')){ tvjFrissit(true).then(tvjListaAblak); return; }
    if(e.target.closest('[data-tvjfrissit]')){ tvjFrissit(true).then(tvjAllapotRajz); return; }
});
async function tvLetolt(megnez){
    const all = document.getElementById('tvAllapot'), gomb = document.getElementById(megnez ? 'tvMegnez' : 'tvLetolt');
    // töltőképernyő: a PDF összeállítása alatt (oldalanként haladásjelzővel)
    const tolt = document.createElement('div'); tolt.className = 'modal-overlay tv-tolt';
    tolt.innerHTML = `<div class="tv-tolt-d"><div class="tv-spin"></div><b>${megnez ? 'Előnézet készül…' : 'A PDF készül…'}</b><span class="tv-tolt-sz">Előkészítés</span><div class="tv-tolt-sav"><i></i></div></div>`;
    document.body.appendChild(tolt);
    const ir = (s, k, n) => { if(all) all.textContent = s; const sz = tolt.querySelector('.tv-tolt-sz'); if(sz) sz.textContent = n ? `${k} / ${n} oldal` : s;
        const i = tolt.querySelector('.tv-tolt-sav i'); if(i && n) i.style.width = Math.round(k / n * 100) + '%'; };
    try {
        gomb.disabled = true; ir('PDF készül…');
        const [PDFLib, h2c] = await Promise.all([tvPdfLib(), window.sfH2C()]);
        try { await document.fonts.ready; } catch(e){}
        const doc = await PDFLib.PDFDocument.create(), forras = {}, kepTar = {};
        const munka = document.createElement('div'); munka.style.cssText = 'position:fixed;left:-10000px;top:0;width:595px;z-index:-1';
        document.body.appendChild(munka);
        const lapok = tvLapok().filter(l => !l.ki);
        if(!lapok.length) throw new Error('Minden oldal ki van hagyva – legalább egy oldalt rakj vissza.');
        for(let i = 0; i < lapok.length; i++){
            const l = lapok[i]; ir(`PDF készül… ${i + 1} / ${lapok.length}`, i + 1, lapok.length);
            munka.innerHTML = l.html; const el = munka.firstElementChild;
            await Promise.all([...el.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
            // a logók élesen, külön rajzolva kerülnek a PDF-be: a képből kihagyjuk, a helyüket megjegyezzük
            const pr = el.getBoundingClientRect(), hely = e => { const r = e.getBoundingClientRect(); return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; };
            const ovbk = [...el.querySelectorAll('[data-ovb]')].map(e => ({ c: e.dataset.ovb, ...hely(e) }));
            const kepek = [...el.querySelectorAll('[data-kep]')].map(e => ({ src: e.dataset.kep, ...hely(e) }));
            el.querySelectorAll('[data-ovb], [data-kep]').forEach(e => e.style.visibility = 'hidden');
            const cv = await h2c(el, { scale: 3, backgroundColor: '#ffffff', useCORS: true, logging: false });
            const kep = await doc.embedJpg(cv.toDataURL('image/jpeg', .95));
            const p = doc.addPage([595.28, 841.89]); p.drawImage(kep, { x: 0, y: 0, width: 595.28, height: 841.89 });
            for(const o of ovbk) await tvOvbRajz(PDFLib, doc, p, o);
            for(const k of kepek) await tvKepRajz(doc, p, k, kepTar);
            // a személybiztosítási PDF oldala vektorosan, arányosan a keretbe
            if(l.szb){ const x = tvSzb.find(y => y.id === l.szb.id);
                if(x && x.tipus === 'pdf'){ if(!forras[x.id]) forras[x.id] = await PDFLib.PDFDocument.load(x.bytes.slice());
                    const [emb] = await doc.embedPages([forras[x.id].getPage(l.szb.lap)]);
                    p.drawPage(emb, { x: l.szb.x, y: 841.89 - l.szb.y - l.szb.h, xScale: l.szb.s, yScale: l.szb.s }); } }
            // a kalkuláció eredeti oldala (vektorosan, a saját fejléce és lábléce nélkül) a tervezet keretébe
            if(l.kalk){
                const k = l.kalk.aj; if(!forras[k]) forras[k] = await PDFLib.PDFDocument.load(tvAj[k].bytes.slice());
                for(const h of l.kalk.reszek){
                    const [emb] = await doc.embedPages([forras[k].getPage(h.lap)], [{ left: h.v.bal, bottom: h.v.also, right: h.v.jobb, top: h.v.felso }]);
                    p.drawPage(emb, { x: h.x, y: 841.89 - h.y - h.h, xScale: h.s, yScale: h.s });
                }
            }
        }
        munka.remove();
        const nev = (tvAlap.ugyfel || (tvAj[0] && tvAj[0].ugyfel) || 'Ugyfel').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_');
        const blob = new Blob([await doc.save()], { type: 'application/pdf' });
        const letolt = () => { tvUgyfelhezMent(blob); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${nev}_Tervezet.pdf`; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
        tolt.remove(); ir(`Kész: ${lapok.length} oldal`);
        if(tvjKuldes){ tolt.remove(); await tvjFeltolt(blob, lapok.length); return; }
        if(megnez){ tvPdfMegjelenit(blob, `${nev}_Tervezet.pdf`, lapok.length, tvjZarolt() ? null : letolt); return; }
        letolt();
    } catch(e){ ir(''); tolt.remove(); alert('Nem sikerült a PDF: ' + (e.message || e)); }
    finally { if(gomb) gomb.disabled = false; tolt.remove(); }
}
async function tvFajlok(files){
    files = [...files].filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) || /html?$/i.test(f.type) || /\.html?$/i.test(f.name)); if(!files.length) return;
    tvHiba = ''; tvFut = 'Kalkuláció olvasása…'; renderTervezet();
    for(const f of files){
        try { let r;
            // a portál eredményoldala HTML-ben (pontosabb, mint a PDF): ajánlatok + termékjellemzők egyszerre
            if(/html?$/i.test(f.type) || /\.html?$/i.test(f.name)){ const h = await f.text();
                if(typeof tvPortalHtmlE !== 'function' || !tvPortalHtmlE(h)) throw new Error('ez nem az OVB portál kalkulációs oldala');
                r = tvPortalHtmlOlvas(h, f); }
            else r = await tvKalkOlvas(f);
            // a portál termékjellemzői (Tulajdonságok összehasonlítása): a részletes változat oldalához
            if(r && r.portalTul){ tvPortTul = tvPortTul.filter(x => !(r.portalTul.id && x.id === r.portalTul.id)).concat(r.portalTul); }
            if(r && r.aj) r = r.aj; else if(r && r.portalTul) continue;
            const lista = [].concat(r), a = lista[0]; tvAj.push(...lista);
            if(a.tan.nev && !tvAlap.tan.nev) tvAlap.tan = { ...a.tan };
            else if(a.tan.nev === tvAlap.tan.nev) ['mnb', 'tel', 'email'].forEach(k => { if(!tvAlap.tan[k]) tvAlap.tan[k] = a.tan[k]; });
            if(!tvAlap.ugyfel && a.ugyfel) tvAlap.ugyfel = a.ugyfel;
            if(!tvCelKezi && tvAj.length === lista.length) tvAlap.cel = tvCelBecsles(a);
            tvMent();
        } catch(e){ tvHiba = `${f.name}: ${e.message || e}`; }
    }
    tvFut = ''; renderTervezet();
}
window.sfShowTervezet = function(){ renderTervezet(); };
document.addEventListener('change', e => {
    if(e.target.id === 'tvFajl'){ tvFajlok(e.target.files); e.target.value = ''; return; }
    if(e.target.dataset && e.target.dataset.tvajbizt != null){ const a = tvAj[+e.target.dataset.tvajbizt]; if(a){ a.biztosito = e.target.value; renderTervezet(); } return; }
    if(e.target.id === 'tvSzbFajl'){ tvSzbFajlok(e.target.files); e.target.value = ''; return; }
    if(e.target.id === 'tvKepFajl'){ const f = e.target.files[0]; e.target.value = ''; if(!f) return;
        // a saját kép kicsinyítve (900 px), hogy elférjen a böngészőben és gyors legyen a PDF
        const im = new Image(); im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
            cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
            tvSajatKep = cv.toDataURL('image/jpeg', .85); try { localStorage.setItem('sf_tv_kep', tvSajatKep); } catch(err){}
            URL.revokeObjectURL(im.src); tvAlap.cel = 'sajat'; tvCelKezi = true; tvMent(); renderTervezet(); };
        im.src = URL.createObjectURL(f); return; }
    if(e.target.matches && e.target.matches('[data-tvelem="nev"]')){ renderTervezet(); return; }
    if(e.target.matches && e.target.matches('[data-tvugyf]')){ const i = +e.target.value; tvUgyfelKezi = i < 0; if(i >= 0) tvUgyfelValaszt(i); else { tvUgyfelI = -1; tvFelulv = []; renderTervezet(); } return; }
    if(e.target.dataset && /\|(regi|uj)$/.test(e.target.dataset.tvfv || '')){ const x = tvFelulv[+e.target.dataset.tvfv.split('|')[0]], k = e.target.dataset.tvfv.split('|')[1]; if(x && x[k] != null) e.target.value = tvFt(x[k]); return; }
    if(e.target.matches && e.target.matches('select[data-tvfvuj]')){ const t = e.target.value; if(!t) return; const x = { t, tars: '', regi: null, uj: null }; x.n = tvFvNev(x); tvFelulv.push(x); tvAlap.opc.felulv = true; renderTervezet();
        setTimeout(() => { const l = document.querySelectorAll('[data-tvfv$="|tars"]'); l[l.length - 1]?.focus(); }, 0); return; }
    if(e.target.dataset && e.target.dataset.tvcelfajl != null){ tvCelKepFel(e.target.files); e.target.value = ''; return; }
    if(e.target.dataset && e.target.dataset.tvkepfajl){ tvKepFel(e.target.dataset.tvkepfajl, e.target.files); e.target.value = ''; return; }
    if(e.target.matches && e.target.matches('[data-tvopc]')){ tvAlap.opc[e.target.dataset.tvopc] = e.target.checked; tvMent(); renderTervezet(); }
});
document.addEventListener('input', e => {
    const t = e.target; if(!t.closest || !t.closest('#tervezetBody')) return;
    if(t.dataset.tvcelsn != null){ const x = tvCelSajat.find(y => y.id === t.dataset.tvcelsn); if(x) x.n = t.value; clearTimeout(tvElonezet._t); tvElonezet._t = setTimeout(tvElonezet, 350); return; }
    if(t.dataset.tvfv != null){ const [i, k] = t.dataset.tvfv.split('|'), x = tvFelulv[+i]; if(!x) return;
        if(k === 'n') x.n = t.value; else if(k === 't' || k === 'tars'){ x[k] = t.value; x.n = tvFvNev(x); } else { const v = t.value.replace(/[^\d-]/g, ''); x[k] = v === '' ? null : +v; }
        clearTimeout(tvElonezet._t); tvElonezet._t = setTimeout(tvElonezet, 350); return; }
    if(t.dataset.tvszbcim != null){ const x = tvSzb.find(y => y.id === t.dataset.tvszbcim); if(x){ x.cim = t.value; clearTimeout(window.__tvSzbT); window.__tvSzbT = setTimeout(() => { if(tvLepes === 3) tvElonezet(); }, 400); } return; }
    if(t.dataset.tvaj != null){ const a = tvAj[+t.dataset.tvaj], k = t.dataset.k;
        a[k] = ['dij', 'ido', 'emeles', 'hozam', 'befizetett', 'kifizetes'].includes(k) ? tvSzam(t.value) : t.value;
        const ado = tvAdo(a), box = t.closest('.tv-aj').querySelectorAll('.tv-ado b');
        if(box.length === 3){ box[0].textContent = `+${tvFt(ado.k)} Ft`; box[1].textContent = `+${tvFt(ado.sz)} Ft`; box[2].textContent = `+${tvFt(ado.o)} Ft`; } }

    else if(t.dataset.tvalap) { tvAlap[t.dataset.tvalap] = t.value; tvMent(); }
    else if(t.dataset.tvtan) { tvAlap.tan[t.dataset.tvtan] = t.value; tvMent(); }
    else if(t.dataset.tvbx) { const [n, k] = t.dataset.tvbx.split('|'); (tvBiztExtra[n] = tvBiztExtra[n] || {})[k] = t.value; tvBiztExtraMent(); }
    else if(t.dataset.tvelem) {
        tvAlap.elemzo[t.dataset.tvelem] = t.value;
        // munkatárs kiválasztásakor az e-mail címét kitöltjük
        if(t.dataset.tvelem === 'nev'){ const m = (window.sfEmployeesList || window.sfViewAsEmployees || []).find(x => (x.name || '') === t.value);
            if(m && m.email && !tvAlap.elemzo.email){ tvAlap.elemzo.email = m.email; const em = document.querySelector('[data-tvelem="email"]'); if(em) em.value = m.email; } }
        tvMent(); }
    else return;
    clearTimeout(tvElonezet._t); tvElonezet._t = setTimeout(tvElonezet, 350);
});
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('#tervezetBody')) return;
    const tr = e.target.closest('[data-tvtorol]'); if(tr){ tvAj.splice(+tr.dataset.tvtorol, 1); renderTervezet(); return; }
    const an = e.target.closest('[data-tvajnyit]'); if(an && !e.target.closest('[data-tvtorol]')){ const a = tvAj[+an.dataset.tvajnyit];
        const most = a._nyit === true; tvAj.forEach(x => x._nyit = false); a._nyit = !most; renderTervezet(); return; }
    const tz = e.target.closest('[data-tvtanszerk]'); if(tz){ tvTanSzerk = tz.dataset.tvtanszerk === '1'; renderTervezet(); return; }
    const pp = e.target.closest('[data-tvpop]'); if(pp){ if(pp.classList.contains('tvc-pop-hatter') && e.target !== pp) { /* az ablakon belüli kattintás */ } else { e.preventDefault(); tvPop = pp.dataset.tvpop; renderTervezet(); return; } }
    const lp = e.target.closest('[data-tvlepes]'); if(lp){ tvLepes = +lp.dataset.tvlepes; renderTervezet(); return; }
    if(e.target.closest('[data-tvsorvissza]')){ tvSorrend = []; renderTervezet(); return; }
    const mz = e.target.closest('[data-tvmozg]'); if(mz){ tvLapMozgat(mz.dataset.k, +mz.dataset.tvmozg); return; }
    const kh = e.target.closest('[data-tvkihagy]'); if(kh){ const k = kh.dataset.tvkihagy; if(tvKihagy.has(k)) tvKihagy.delete(k); else tvKihagy.add(k);
        const lp = document.getElementById('tvLapok'), poz = lp ? lp.scrollTop : 0; tvElonezet(); if(lp) lp.scrollTop = poz; return; }
    const ce = e.target.closest('[data-tvcel]'); if(ce){ tvAlap.cel = ce.dataset.tvcel; tvCelKezi = true; tvMent(); renderTervezet(); return; }
    const ea = e.target.closest('[data-tvelalap]'); if(ea){ const a = tvAj[+ea.dataset.tvelalap], regi = TV_ELONY_ALAP[tvTipusK(a)];
        a.tipus = ea.dataset.k === 'nyugd' ? 'Nyugdíj' : 'Megtakarítás'; a.elony = [...TV_ELONY_ALAP[ea.dataset.k], ...a.elony.filter(x => !regi.includes(x) && !TV_ELONY_ALAP[ea.dataset.k].includes(x))]; renderTervezet(); return; }
    const et = e.target.closest('[data-tveltor]'); if(et){ tvAj[+et.dataset.tveltor].elony.splice(+et.dataset.j, 1); renderTervezet(); return; }
    const ed = e.target.closest('[data-tveladd]'); if(ed){ tvAj[+ed.dataset.tveladd].elony.push(ed.dataset.x); renderTervezet(); return; }
    const eu = e.target.closest('[data-tveluj]'); if(eu){ const inp = document.querySelector(`[data-tvelin="${eu.dataset.tveluj}"]`), v = inp && inp.value.trim(); if(v){ tvAj[+eu.dataset.tveluj].elony.push(v); renderTervezet(); } return; }
    const fl = e.target.closest('[data-tvfedlap]'); if(fl){ tvAlap.fedlap = fl.dataset.tvfedlap; tvMent(); renderTervezet(); return; }
    const cs = e.target.closest('[data-tvcsomag]'); if(cs){ tvAlap.csomag = cs.dataset.tvcsomag; tvMent(); renderTervezet(); return; }
    const bb = e.target.closest('[data-tvbalb]'); if(bb){ tvAlap.balBizt = bb.dataset.tvbalb; tvMent(); renderTervezet(); return; }
    const sc = e.target.closest('[data-tvsigcs]'); if(sc){ tvAlap.sigCsomag = sc.dataset.tvsigcs; tvMent(); renderTervezet(); return; }
    const bk = e.target.closest('[data-tvbank]'); if(bk){ const id = bk.dataset.tvbank, l = tvAlap.bankok, i = l.indexOf(id);
        if(i >= 0) l.splice(i, 1); else if(l.length < 3) l.push(id); tvMent(); renderTervezet(); return; }
    const ba = e.target.closest('[data-tvbankaj]'); if(ba){ tvAlap.bankAj = ba.dataset.tvbankaj; tvMent(); renderTervezet(); return; }
    const ot = e.target.closest('[data-tvosz]'); if(ot){ const k = ot.dataset.tvosz; tvAlap.oszTema[k] = tvAlap.oszTema[k] === false; tvMent(); renderTervezet(); return; }
    const oa = e.target.closest('[data-tvoszaj]'); if(oa){ const k = oa.dataset.tvoszaj, a = tvAj[+oa.dataset.i]; if(a && !a._kid) a._kid = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        tvOszAjanl[k] = a ? a._kid : ''; renderTervezet(); return; }
    const esz = e.target.closest('[data-tvelemsz]'); if(esz){ tvAlap.elemzo.szerep = esz.dataset.tvelemsz; tvMent(); renderTervezet(); return; }
    const cst = e.target.closest('[data-tvcelstil]'); if(cst){ tvAlap.celStil = cst.dataset.tvcelstil; tvMent(); renderTervezet(); return; }
    const csx = e.target.closest('[data-tvcelsx]'); if(csx){ tvCelSajat = tvCelSajat.filter(x => x.id !== csx.dataset.tvcelsx); renderTervezet(); return; }
    const kx = e.target.closest('[data-tvkepx]'); if(kx){ e.preventDefault(); const [f, id] = kx.dataset.tvkepx.split('|'); tvKepek[f] = tvKepek[f].filter(x => x.id !== id); if(!tvKepek[f].length) tvAlap.opc[f] = false; renderTervezet(); return; }
    const sb = e.target.closest('[data-tvsab]'); if(sb){ const k = sb.dataset.tvsab; if(tvCelSajat.some(x => x.sab === k)) tvCelSajat = tvCelSajat.filter(x => x.sab !== k); else { tvSabAdd(k); tvAlap.opc.celok = true; } renderTervezet(); return; }
    const fx = e.target.closest('[data-tvfvx]'); if(fx){ tvFelulv.splice(+fx.dataset.tvfvx, 1); renderTervezet(); return; }
    if(e.target.closest('[data-tvfvtolt]')){ tvFelulv = tvFelulvBetolt(); renderTervezet(); return; }
    const tx = e.target.closest('[data-tvtulx]'); if(tx){ tvPortTul.splice(+tx.dataset.tvtulx, 1); renderTervezet(); return; }
    const sx = e.target.closest('[data-tvszbx]'); if(sx){ tvSzb = tvSzb.filter(x => x.id !== sx.dataset.tvszbx); renderTervezet(); return; }
    if(e.target.closest('#tvLetolt')){ if(tvjZarolt()){ tvjFigyelmeztet(); return; } tvLetolt(); }
    if(e.target.closest('[data-tvjkuld]')){ tvjKuld(); return; }
    if(e.target.closest('#tvMegnez')) tvLetolt(true);
});
document.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.matches && e.target.matches('[data-tvelin]')){ e.preventDefault(); document.querySelector(`[data-tveluj="${e.target.dataset.tvelin}"]`)?.click(); } });
['dragover', 'dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => {
    const d = e.target.closest && e.target.closest('#tvDrop, #tvSzbDrop, [data-tvkepfel], [data-tvcelfel]'); if(!d) return;
    e.preventDefault(); d.classList.toggle('over', ev === 'dragover');
    if(ev === 'drop' && d.dataset.tvcelfel != null){ tvCelKepFel(e.dataTransfer.files); return; }
    if(ev === 'drop' && d.dataset.tvkepfel){ tvKepFel(d.dataset.tvkepfel, e.dataTransfer.files); return; }
    if(ev === 'drop'){ if(d.id === 'tvSzbDrop') tvSzbFajlok(e.dataTransfer.files); else tvFajlok(e.dataTransfer.files); }
}));
