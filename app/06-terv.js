// Sikerfüzet – Havi terv, aktuális hét, heti TP-ciklus, éves terv
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== HAVI TERV =====
const HAVI_METRICS = ["Kontaktus","EL időpont","Elemzés","TA időpont","Tanácsadás","Lezárt ÜF","Egység","Ajánlások"];
const HU_MONTHS_FULL = ["Január","Február","Március","Április","Május","Június","Július","Augusztus","Szeptember","Október","November","December"];
let haviAnchor = new Date();
let haviData = null;

// Az uid rész a jelenleg megtekintett munkatársé (vezetői "ránézés" esetén az
// övé, egyébként a sajátunk) – így a helyi cache és a felhő-kulcs is mindig a
// megfelelő emberhez tartozik.
function haviViewedUid(){ return window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid) || 'local'; }
function haviKey(d){ return `sf_havi_${haviViewedUid()}_${d.getFullYear()}_${d.getMonth()}`; }
function blankHavi(){
    return { nev:"", rang:"", celPenz:"", celES:"", csapatFt:"", csapatEH:"", note:"", rogzitve:"",
        formula: Array(8).fill(""),
        weeks: Array.from({length:6}, () => ({ cel:Array(8).fill(""), van:Array(8).fill(""), szv:"" })),
        clients: [] };
}
function loadHavi(d){
    const raw = store.load(haviKey(d), null);
    const b = blankHavi();
    if(!raw) return b;
    b.nev=raw.nev||""; b.rang=raw.rang||""; b.celPenz=String(raw.celPenz||"").replace(/\D/g,""); b.celES=raw.celES||"";
    b.csapatFt=raw.csapatFt||""; b.csapatEH=raw.csapatEH||""; b.note=raw.note||""; b.rogzitve=raw.rogzitve||"";
    if(Array.isArray(raw.formula)) for(let i=0;i<8;i++) b.formula[i]=raw.formula[i]??"";
    if(Array.isArray(raw.weeks)) for(let w=0;w<6 && w<raw.weeks.length;w++){
        const rw=raw.weeks[w]||{};
        for(let i=0;i<8;i++){ b.weeks[w].cel[i]=(rw.cel&&rw.cel[i])??""; b.weeks[w].van[i]=(rw.van&&rw.van[i])??""; }
        b.weeks[w].szv = rw.szv ?? "";
    }
    if(Array.isArray(raw.clients)) b.clients = raw.clients.map(c=>({ name:(c&&c.name)||"", units:(c&&c.units)||"" }));
    if(!b.nev) b.nev = (window.sfUserName || "");
    haviCelOsztas(b, d);
    return b;
}
// Az Erfolgsjournal szerint a heti cél nem beírt érték, hanem a havi képlet
// egyenletes szétosztása a hónap hetei között; a maradék az első hetekre kerül
// (pl. 25 kontaktus 4 hétre: 7, 6, 6, 6). Ahol a képletben nincs szám, ott a
// korábban kézzel beírt heti cél marad meg.
function haviCelOszt(ossz, n, w){
    const t = Math.round(haviNum(ossz));
    if(!t || !n || w >= n) return '';
    return String(Math.floor(t / n) + (w < t % n ? 1 : 0));
}
function haviCelOsztas(h, d){
    const n = haviWeekRanges(d).length;
    for(let i = 0; i < 8; i++){
        if(String(h.formula[i] ?? '').trim() === '') continue;
        for(let w = 0; w < 6; w++) h.weeks[w].cel[i] = haviCelOszt(h.formula[i], n, w);
    }
    return h;
}
function haviRate(){ const r=(window.sfRankRates)||{R1:225,R2:425,R3:675,GST:1012}; return haviNum(r[haviData.rang]); }
let haviSaveTimer = null;
function saveHavi(){
    const key = haviKey(haviAnchor);
    store.save(key, haviData);
    ejBovnekAd();
    if(window.sfIsConfigured && typeof window.sfSaveHaviTerv === 'function'){
        clearTimeout(haviSaveTimer);
        const cloudKey = key.replace(/^sf_havi_/, '');
        const snapshot = JSON.parse(JSON.stringify(haviData));
        haviSaveTimer = setTimeout(()=>{
            window.sfSaveHaviTerv(cloudKey, snapshot).catch(e=>console.warn('Havi terv mentése a felhőbe sikertelen:', e));
        }, 800);
    }
}
function haviNum(v){ const n=parseFloat(v); return isNaN(n)?0:n; }
// pénzösszeg ponttal tagolva: 1000000 → „1.000.000” (a tárolt érték csak számjegy)
const haviPenzFmt = v => { const n = String(v ?? '').replace(/\D/g, ''); return n ? n.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; };
// gépelés közben tagol, a kurzor a helyén marad (a kurzor előtti számjegyek száma szerint)
function haviPenzMezo(t){
    const elotte = t.value.slice(0, t.selectionStart || 0).replace(/\D/g, '').length, f = haviPenzFmt(t.value);
    t.value = f; let i = 0, db = 0; while(i < f.length && db < elotte){ if(/\d/.test(f[i])) db++; i++; }
    try { t.setSelectionRange(i, i); } catch(e){}
    return f.replace(/\D/g, '');
}
let haviWeekCount = 5;
// Az adott hónap első keddje (OVB heti rendszer)
function firstTuesday(y, m){ const d=new Date(y, m, 1); d.setDate(1 + ((2 - d.getDay() + 7) % 7)); return d; }
// A hetek hétfőtől vasárnapig tartanak (ISO-hét, pl. KW 49 = 2026.11.30. – 12.06.), és a hét ahhoz a
// hónaphoz tartozik, amelyikbe a keddje esik. A hónap első hete tehát az első keddet tartalmazó hét –
// ugyanazok a hetek (sorszám, KW), mint korábban, így a már beírt heti adatok a helyükön maradnak.
function haviKezdet(y, m){ const d = firstTuesday(y, m); d.setDate(d.getDate() - 1); return d; }
// KW-szám: a hét keddjének ISO hete
function haviKW(start){
    const t = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    const cs = new Date(t); cs.setDate(t.getDate() + 2);   // a kedd hetének csütörtökje
    const jan1 = new Date(cs.getFullYear(), 0, 1);
    return 1 + Math.floor(Math.round((cs - jan1) / 86400000) / 7);
}
// A havi terv időszaka: az első keddet tartalmazó héttől a következő hónap ilyen hetéig (4-6 hét)
function haviPeriod(d){
    const start = haviKezdet(d.getFullYear(), d.getMonth());
    const nextStart = haviKezdet(d.getFullYear(), d.getMonth() + 1);
    const weeks = Math.round((nextStart - start) / (7 * 86400000));
    return { start, weeks: Math.max(4, Math.min(6, weeks)) };
}
function haviWeekRanges(d){
    const { start, weeks } = haviPeriod(d);
    const f = x => `${String(x.getMonth()+1).padStart(2,'0')}.${String(x.getDate()).padStart(2,'0')}.`;
    const out = [];
    for(let i=0;i<weeks;i++){ const s=new Date(start); s.setDate(start.getDate()+i*7); const e=new Date(s); e.setDate(s.getDate()+6); out.push(`${f(s)} – ${f(e)}`); }
    return out;
}
function haviWeekKW(d, w){ const s = haviKezdet(d.getFullYear(), d.getMonth()); s.setDate(s.getDate() + w*7); return haviKW(s); }

const HAVI_ICONS = [
    '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z"/>',
    '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 21c0-3 3-5 6.5-5"/><circle cx="17" cy="10" r="2.4"/><path d="M14 21c0-2.4 2-4 4.5-4"/>',
    '<path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2z"/>',
    '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3 3-5 6-5"/><path d="M18 8v6M15 11h6"/>'
];
let haviCurWeek = 0;
// ===== SZÁMOLT VAN-ÉRTÉKEK =====
// Amit a Sikerfüzet a saját adataiból tud, azt hetente kiszámolja, és az üres Van
// mezőben javaslatként felkínálja (Enter írja be, a hét „Számok felvitele” gombja pedig a már kitöltötteket is frissíti –
// a füzet a tiéd, nem írunk felül semmit):
//   Kontaktus – a hét telefonpartyján (Heti terv, a hét előtti csütörtök 12:00-tól induló TP-ciklus) elért
//               ügyfelek: akinél van eredmény (✓ lebeszélve vagy ✕ nem sikerült)
//   EL időpont / TA időpont – a naptárban ERRE a hétre szóló Elemzés (E) / Tanácsadás (TA) események,
//               megvalósulástól függetlenül (a ❌ elmaradt is időpont volt)
//   Elemzés / Tanácsadás / Szerviz – ezen a héten ✓-val megtörténtnek jelölt E / TA / SZ események
//               (a jelöletlen és a ❌-os csak időpont)
//   Lezárt ÜF / ES – az ügyfelek lezárás-naplója (09-ugyfelek.js, regSetStatus): kötés → lezárt + ES;
//               Szerviz után 0 ES → lezárt, ha a Szervizre nyitás óta legalább 2 ajánlás jött
//   Ajánlások – ezen a héten felvett, ajánlóval rögzített új ügyfelek
const HAVI_AUTO_FORRAS = ['a hét telefonpartyján elért ügyfelek (✓ lebeszélve + ✕ nem sikerült)', 'a naptár szerint erre a hétre szóló Elemzés-időpontok (az elmaradtak is)', 'a naptár szerint ezen a héten ✓-val megtörténtnek jelölt Elemzések',
    'a naptár szerint erre a hétre szóló Tanácsadás-időpontok (az elmaradtak is)', 'a naptár szerint ezen a héten ✓-val megtörténtnek jelölt Tanácsadások',
    'a héten Lezárt – Ügyfél státuszba tett ügyfelek (kötéssel, vagy Szerviz után legalább 2 ajánlással)', 'a héten lezárt ügyfelek kötött egységei (az Egység mező a lezáráskor)',
    'az ügyféllistád szerint ezen a héten felvett ajánlott ügyfelek', 'a naptár szerint ezen a héten ✓-val megtörténtnek jelölt Szervizek'];
// A hét telefonpartyjának elért ügyfelei (Pénzem lista). A lezárt ciklusé az elmentett listából, a folyóé az élő
// jelölésekből. Csak a saját fiókban (a TP-lista a saját privát adatod); ha nincs adat, null.
function haviTpKontakt(ho, w){ const r = haviTpReszlet(ho, w); return r ? r.db : null; }
// a TP-lista sorai a forrás megnevezésével (a részletező ablakhoz is)
function haviTpReszlet(ho, w){
    if(haviViewedUid() !== ezUid() || typeof PRV === 'undefined') return null;
    const d = PRV.tp_hetek; if(!d) return null;
    const ck = tpHetCiklus(ho, w), most = tpCiklusKulcs(), m = HET_MEZO.penz;
    const elert = e => e === 'ok' || e === 'no';
    let sorok, honnan;
    if(ck === most || d.ciklus === ck){ sorok = hetSorok('penz').map(({ r }) => ({ name: r.name, c: r[m.c] || '', e: r[m.e] || 'pending' })); honnan = 'élő lista (a folyó TP-ciklus)'; }
    else if(ck > most) return null;
    else { const pill = d.hetek && d.hetek[ck]; if(!pill) return null; sorok = (pill.penz || []).map(x => ({ name: x.name, c: x.c || '', e: x.e || 'pending' })); honnan = 'elmentett lista'; }
    return { ck, honnan, sorok, db: sorok.filter(x => elert(x.e)).length };
}
const haviEsemCache = {}, haviEsemIdo = {};
const haviEsemKulcs = ho => `${haviViewedUid()}|${ho.getFullYear()}-${ho.getMonth()}`;
// A hónap eseményei egyszer, a hónap végétől még 4 hónappal (a héten felvett időpont későbbre is szólhat).
async function haviEsemTolt(ho, friss){
    const k = haviEsemKulcs(ho);
    // 2 percnél régebbi naptár-adatot újrakérünk (utólag ✓-zott események), a gomb mindig frissen kér
    if(k in haviEsemCache && Array.isArray(haviEsemCache[k]) && (friss || Date.now() - (haviEsemIdo[k] || 0) > 120000)) delete haviEsemCache[k];
    if(k in haviEsemCache) return;
    // a naptárat csak a saját fiókunkból érjük el
    if(haviViewedUid() !== ezUid() || typeof window.sfEsemenyekKozott !== 'function'){ haviEsemCache[k] = null; return; }
    haviEsemCache[k] = 'tolt';
    const kezd = haviKezdet(ho.getFullYear(), ho.getMonth()), vege = haviKezdet(ho.getFullYear(), ho.getMonth() + 1);
    const meddig = new Date(vege); meddig.setMonth(meddig.getMonth() + 4);
    let l = null;
    try { l = await window.sfEsemenyekKozott(kezd, meddig, true); /* csak a saját naptáraid, a munkatársakéi nem */ } catch(e){}
    haviEsemCache[k] = Array.isArray(l) ? l : null; haviEsemIdo[k] = Date.now();
    if(!l) { delete haviEsemCache[k]; return; }   // pl. még nincs token – később újra megpróbáljuk
    haviAutoFrissit();
}
// A hét számolt Van-értékei a forrásaikkal együtt: f[i] = [{ t: szöveg, be: beleszámít-e, ok: miért (nem) }]
function haviForrasok(ho, w){
    const s = hetKezd(ho, w), e = new Date(s); e.setDate(s.getDate() + 7);
    const most = new Date(), uid = haviViewedUid(), ki = Array(9).fill(0), f = Array.from({ length: 9 }, () => []);
    const benne = d => d && !isNaN(d) && d >= s && d < e;
    const sajat = r => r && !r.mt && (!r.ownerUid || r.ownerUid === uid);
    const dt = d => d && !isNaN(d) ? `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}.` : '?';
    // Kontaktus – telefonparty
    const tp = haviTpReszlet(ho, w), EREDM = { ok: '✓ lebeszélve', no: '✕ nem sikerült', pending: '– még nincs eredmény' };
    if(tp) ki[0] = tp.db;
    // Lezárt ÜF / ES / Ajánlás – ügyféllista
    // Lezárt ÜF / ES – a lezárás-napló (lásd regSetStatus) héten belüli bejegyzései:
    //   kötés (ES > 0) → lezárt + ES; Szerviz után 0 ES → csak akkor lezárt, ha a Szervizre nyitás óta
    //   legalább 2 ajánlást vettél fel tőle; egyéb 0 ES-es lezárás nem számít (hiányzó Egység?)
    const nk = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    const ajDb = (r, tol, ig) => registry.filter(a => a && a !== r && nk(a.ajanlo) && nk(a.ajanlo) === nk(r.name) && (!tol || new Date(a.created) >= tol) && new Date(a.created) <= ig).length;
    registry.forEach((r, ri) => {
        if(!sajat(r)) return;
        const n = typeof regLezNaplo === 'function' ? regLezNaplo(r) : [], elo = regStatusNorm(r.status) === 'Lezárt – Ügyfél';
        n.forEach((x, j) => {
            const d = new Date(x.d); if(!benne(d)) return;
            const es = j === n.length - 1 && elo && x.es == null ? ctUfEH(r) : (+x.es || 0);
            const elotte = x.honnan ? ` · előtte: ${x.honnan}` : '', nev = r.name || '(névtelen)', tor = { ri, d: x.d };
            if(es > 0){
                ki[5]++; ki[6] += es;
                f[5].push({ t: nev, be: true, ok: `kötés ${es} ES · lezárva ${dt(d)}${elotte}`, tor });
                f[6].push({ t: nev, be: true, ok: `${es} ES · lezárva ${dt(d)}${elotte}`, tor });
            } else if(x.honnan === 'Szerviz'){
                const ig = new Date(d); ig.setDate(ig.getDate() + 7);
                const db = ajDb(r, x.szTol ? new Date(x.szTol) : null, ig), jo = db >= 2;
                if(jo) ki[5]++;
                f[5].push({ t: nev, be: jo, ok: `Szerviz után 0 ES · ${db} ajánlás a Szervizre nyitás óta${jo ? ' (≥ 2)' : ' – kell legalább 2'} · lezárva ${dt(d)}`, figy: !jo, tor });
            } else f[5].push({ t: nev, be: false, figy: true, ok: `⚠ 0 ES – Lezárt – Ügyfél, de üres az Egység mező · lezárva ${dt(d)}${elotte}`, tor });
        });
    });
    ki[6] = Math.round(ki[6]);
    const aj = registry.filter(r => sajat(r) && String(r.ajanlo || '').trim() && benne(new Date(r.created)));
    // ajánlónként csoportosítva: kitől hány ajánlott került a héten a 10 percesbe
    ki[7] = aj.length;
    const ajCs = {}; aj.forEach(r => { const k = String(r.ajanlo).trim(); (ajCs[k] = ajCs[k] || []).push(r); });
    Object.entries(ajCs).sort((a, b) => b[1].length - a[1].length).forEach(([k, l]) => l.forEach(r =>
        f[7].push({ t: `${k} → ${r.name || '(névtelen)'}`, be: true, ok: `${l.length} ajánlás tőle · felvéve ${dt(new Date(r.created))}` })));
    // naptár: időpont = minden erre a hétre szóló esemény; megvalósult = csak a ✓-val jelölt, elmúlt
    const l = haviEsemCache[haviEsemKulcs(ho)], egyeb = [];
    if(Array.isArray(l)){
        const ALL = { yes: '✅ megtörtént', no: '❌ elmaradt', '': 'jelöletlen (nincs ✅ a cím elején)' };
        l.filter(x => benne(x.nap)).forEach(x => {
            const t = `${dt(x.nap)} ${x.cim}${x.naptar ? ` · ${x.naptar}` : ''}`, all = ALL[x.all || ''] ?? x.all, volt = x.all === 'yes' && x.nap <= most;
            const miert = volt ? all : x.all === 'yes' ? '✓, de még jövőbeli' : all + ' – csak időpont';
            if(x.tip === 'E'){ ki[1]++; f[1].push({ t, be: true, ok: all }); if(volt) ki[2]++; f[2].push({ t, be: volt, ok: miert }); }
            else if(x.tip === 'TA'){ ki[3]++; f[3].push({ t, be: true, ok: all }); if(volt) ki[4]++; f[4].push({ t, be: volt, ok: miert }); }
            else if(x.tip === 'SZ'){ if(volt) ki[8]++; f[8].push({ t, be: volt, ok: miert }); }
            else egyeb.push({ t, be: false, ok: x.tip ? `típus: ${x.tip}` : 'nincs OVB-típus a címben' });
        });
    }
    // Lebeszélt időpont ↔ naptár: a TP-n ✓-zott ügyfélnek van-e eseménye a naptárban a TP-ciklus kezdete óta
    // (név a címben; a típus a „mire” szerint). Ha nincs: figyelmeztetés – nem lett beírva, vagy más a cím.
    const hiany = [];
    if(tp){
        const norm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const tol = new Date(tp.ck + 'T00:00:00');
        tp.sorok.forEach(x => {
            let ok = EREDM[x.e] || x.e, figy = false;
            if(x.e === 'ok' && Array.isArray(l)){
                const n = norm(x.name), talal = n ? l.filter(ev => ev.nap >= tol && (' ' + norm(ev.cim) + ' ').includes(' ' + n + ' ')) : [];
                const jo = talal.filter(ev => !x.c || ev.tip === x.c);
                if(jo.length) ok += ` · 📅 naptárban: ${jo.map(ev => `${dt(ev.nap)} ${ev.tip || ''}`.trim()).join(', ')}`;
                else if(talal.length){ figy = true; ok += ` · ⚠ a naptárban más típussal: ${talal.map(ev => `${dt(ev.nap)} ${ev.tip || 'típus nélkül'}`).join(', ')} (lebeszélve: ${x.c})`; }
                else { figy = true; ok += ' · ⚠ nincs a naptárban'; }
                if(figy) hiany.push({ name: x.name || '(névtelen)', c: x.c, mas: talal.length > 0 });
            }
            f[0].push({ t: `${x.name || '(névtelen)'}${x.c ? ' · mire: ' + x.c : ''}`, be: x.e === 'ok' || x.e === 'no', ok, figy });
        });
    }
    return { ki, f, egyeb, tp, hiany, naptar: Array.isArray(l), naptarDb: Array.isArray(l) ? l.length : 0, s, e };
}
function haviAutoErtek(ho, w){ return haviForrasok(ho, w).ki; }
const haviAutoHint = (v, i) => v ? ` placeholder="${v}" title="Számolt: ${v} – ${HAVI_AUTO_FORRAS[i]}. Kattints a mezőbe és nyomj Entert a beírásához." data-hauto="${v}"` : '';
// Az üres Van mezők kitöltése a számolt értékekkel (egy hét).
function haviAutoBeir(w){
    const a = haviAutoErtek(haviAnchor, w), wk = haviData.weeks[w]; let db = 0;
    for(let i = 0; i < 8; i++) if(a[i] && String(wk.van[i] ?? '').trim() === ''){ wk.van[i] = String(a[i]); db++; }
    if(a[8] && String(wk.szv ?? '').trim() === ''){ wk.szv = String(a[8]); db++; }
    if(db){ saveHavi(); updateHaviEgysegCard(); renderPlan(); }
    return db;
}
// „Számok felvitele”: a naptárat frissen lekéri, majd ablakban megmutatja a hét minden számát a forrásaival
// (mi számít bele és mi nem, miért). Felvitelkor a Van mezőket a számolt értékre állítja – a kitöltötteket is –,
// de csak azt, aminek a forrása elérhető (naptár, TP-lista).
async function haviSzamokFelvitele(w){
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal hv-szf" role="dialog" aria-modal="true"><div class="modal-head"><span>${w + 1}. hét – számok felvitele</span></div><div class="modal-body"><p class="hv-szf-tolt">Naptár frissítése…</p></div></div>`;
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    ov.addEventListener('mousedown', e => { if(e.target === ov) zar(); });
    const ho = haviAnchor;
    await haviEsemTolt(ho, true);
    if(typeof PRV !== 'undefined' && !PRV.tp_hetek && typeof prvBetolt === 'function' && haviViewedUid() === ezUid()) { try { await prvBetolt('tp_hetek'); } catch(e){} }
    if(!document.body.contains(ov) || ho !== haviAnchor) return;
    const F = haviForrasok(ho, w), wk = haviData.weeks[w];
    const elerheto = i => i === 0 ? !!F.tp : [1, 2, 3, 4, 8].includes(i) ? F.naptar : true;
    const NEV = [...HAVI_METRICS, 'Szerviz'], FORRAS = i => i === 0 ? 'telefonparty' : [1, 2, 3, 4, 8].includes(i) ? 'naptár' : 'ügyféllista';
    const sorok = NEV.map((n, i) => { const regi = String((i < 8 ? wk.van[i] : wk.szv) ?? '').trim(), uj = String(F.ki[i] || 0);
        const valt = elerheto(i) && !(regi === '' && !F.ki[i]) && regi !== uj; return { i, n, regi, uj, valt, el: elerheto(i) }; });
    const valtDb = sorok.filter(x => x.valt).length;
    const fmt = d => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}.`;
    const veg = new Date(F.e); veg.setDate(veg.getDate() - 1);
    const fej = [`Hét: ${fmt(F.s)} – ${fmt(veg)} (KW ${haviWeekKW(ho, w)})`,
        F.naptar ? `Naptár: betöltve most, ${F.naptarDb} esemény a hónap elejétől` : `Naptár: nem érhető el${haviViewedUid() !== ezUid() ? ' (más nézetében csak a saját naptárad látszik)' : ' (nincs Google-bejelentkezés?)'}`,
        F.tp ? `Telefonparty: a ${F.tp.ck} csütörtökön induló TP-ciklus, ${F.tp.honnan}, ${F.tp.sorok.length} fő` : 'Telefonparty: nincs adat erre a hétre'];
    // a lezárás-bejegyzés (véletlen státuszváltás) innen törölhető – csak a saját füzetben
    const torolhet = !(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid);
    const tetel = x => `<li class="${x.be ? 'be' : 'ki'}${x.figy ? ' figy' : ''}"><span>${x.be ? '✔' : '○'}</span><b>${esc(x.t)}</b><em>${esc(x.ok)}${x.tor && torolhet ? `<button type="button" class="hv-szf-tor" data-szftor="${x.tor.ri}|${esc(x.tor.d)}" title="Lezárás-bejegyzés törlése (pl. véletlen státuszváltás)">✕</button>` : ''}</em></li>`;
    const blokk = x => `<details class="hv-szf-m${x.valt ? ' valt' : ''}"${x.valt ? ' open' : ''}><summary><b>${esc(x.n)}</b><small>${FORRAS(x.i)}</small>
        <span class="hv-szf-sz">${x.el ? `${x.regi === '' ? '–' : esc(x.regi)} → <strong>${x.uj}</strong>` : '<i>forrás nem elérhető – nem változik</i>'}</span></summary>
        ${F.f[x.i].length ? `<ul>${F.f[x.i].map(tetel).join('')}</ul>` : '<p class="hv-szf-ures">Nincs tétel ezen a héten.</p>'}</details>`;
    const szoveg = () => [...fej, ...(F.hiany.length ? ['', `FIGYELEM: ${F.hiany.length} lebeszélt időpont nincs a naptárban: ` + F.hiany.map(h => `${h.name}${h.c ? ' (' + h.c + ')' : ''}${h.mas ? ' – más típussal' : ''}`).join(', ')] : []), '', ...sorok.map(x => `${x.n}: van ${x.regi || '–'} → számolt ${x.el ? x.uj : 'n/a'}${x.valt ? '  (változik)' : ''}\n` + F.f[x.i].map(t => `   ${t.be ? '[+]' : '[ ]'} ${t.t} — ${t.ok}`).join('\n')),
        F.egyeb.length ? 'Egyéb események a héten (nem számítanak):\n' + F.egyeb.map(t => `   ${t.t} — ${t.ok}`).join('\n') : ''].join('\n');
    ov.querySelector('.modal').innerHTML = `<div class="modal-head"><span>${w + 1}. hét – számok felvitele</span></div>
        <div class="modal-body"><ul class="hv-szf-fej">${fej.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            ${F.hiany.length ? `<div class="hv-szf-figy"><b>⚠ ${F.hiany.length} lebeszélt időpont nem látszik a naptárban</b>
                <ul>${F.hiany.map(h => `<li>${esc(h.name)}${h.c ? ` (${esc(h.c)})` : ''} – ${h.mas ? 'van eseménye, de más típussal: ellenőrizd a típust a címben' : 'nincs eseménye: nem lett beírva a naptárba, vagy a cím nem a TP-n szereplő nevet tartalmazza'}</li>`).join('')}</ul></div>` : ''}
            ${sorok.map(blokk).join('')}
            ${F.egyeb.length ? `<details class="hv-szf-m"><summary><b>Egyéb események a héten</b><small>nem számítanak</small></summary><ul>${F.egyeb.map(tetel).join('')}</ul></details>` : ''}</div>
        <div class="modal-foot"><button type="button" class="btn" data-szf="masol" title="A teljes kimutatás vágólapra – teszteléshez">Másolás</button><span style="flex:1"></span>
            <button type="button" class="btn" data-szf="megse">Mégse</button><button type="button" class="btn primary" data-szf="ok"${valtDb ? '' : ' disabled'}>${valtDb ? `Felvitel (${valtDb} változás)` : 'Nincs változás'}</button></div>`;
    ov.querySelector('[data-szf="megse"]').onclick = zar;
    ov.querySelectorAll('[data-szftor]').forEach(b => b.onclick = e => {
        e.preventDefault(); e.stopPropagation();
        const [ri, d] = b.dataset.szftor.split('|'), r = registry[+ri]; if(!r) return;
        const z = regLezNaplo(r).find(x => x.d === d); if(!z) return;
        const nap = new Date(d), es = z.es != null ? ` (${z.es} ES)` : '';
        if(!confirm(`Törlöd ezt a lezárás-bejegyzést?\n\n${r.name || '(névtelen)'}${es} – lezárva ${nap.getMonth() + 1}.${nap.getDate()}.${z.honnan ? ', előtte: ' + z.honnan : ''}\n\nA Lezárt ÜF és az Egység számából is kikerül. Az ügyfél státusza nem változik.`)) return;
        r.lezarasok = regLezNaplo(r).filter(x => x.d !== d);
        store.save('sf_registry', registry); if(typeof persistReg === 'function') persistReg(+ri);
        if(typeof refreshMoneyCareer === 'function') refreshMoneyCareer();
        zar(); haviSzamokFelvitele(w);
    });
    ov.querySelector('[data-szf="masol"]').onclick = async e => { try { await navigator.clipboard.writeText(szoveg()); e.target.textContent = 'Kimásolva ✓'; } catch(_){ prompt('Másold ki:', szoveg()); } };
    ov.querySelector('[data-szf="ok"]').onclick = () => {
        sorok.filter(x => x.valt).forEach(x => { if(x.i < 8) wk.van[x.i] = x.uj; else wk.szv = x.uj; });
        saveHavi(); updateHaviEgysegCard(); renderPlan(); zar(); haviTablaFrissit();
    };
}
// Megjött a naptár: a javaslatok frissítése (gépelés közben nem rajzolunk újra).
function haviAutoFrissit(){
    if(document.querySelector('#haviBody input:focus')) return;
    const havi = document.getElementById('page-havi');
    if(havi && !havi.hidden && haviNezet === 'ho') haviTablaFrissit();
}
function haviCurWeekIndex(){
    const ft=haviKezdet(haviAnchor.getFullYear(), haviAnchor.getMonth());
    const today=new Date(); today.setHours(0,0,0,0);
    const diff=Math.floor((today-ft)/(7*86400000));
    return (diff>=0 && diff<haviWeekCount) ? diff : null;
}
function renderHaviBody(){
    const body=document.getElementById('haviBody'); if(!body) return;
    hetNezetGomb();
    if(haviNezet === 'het'){ renderHet(); return; }
    haviData=loadHavi(haviAnchor);
    document.getElementById('haviMonthLabel').textContent=`${haviAnchor.getFullYear()}. ${HU_MONTHS_FULL[haviAnchor.getMonth()]}`;
    { const hk = `${haviViewedUid()}_${haviAnchor.getFullYear()}_${haviAnchor.getMonth()}`; if(haviGorgHo !== hk){ haviGorgHo = hk; haviGorgNyit.clear(); } }
    const ranges=haviWeekRanges(haviAnchor);
    haviWeekCount = ranges.length;
    const haviFt = haviKezdet(haviAnchor.getFullYear(), haviAnchor.getMonth());
    const weekStartOf = w => { const d = new Date(haviFt); d.setDate(d.getDate()+w*7); return d; };
    const cwIdx = haviCurWeekIndex();
    haviCurWeek = cwIdx===null ? 0 : cwIdx;

    const ic=(p)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${p}</svg>`;
    const zarva = !!haviData.rogzitve;
    const dis = zarva ? ' disabled' : '';
    const rogzNap = zarva ? haviData.rogzitve.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1. $2. $3.') : '';

    // --- Havi célok (Erfolgsjournal: rögzíthető) ---
    const rankOpts=['R1','R2','R3','GST'].map(r=>`<option value="${r}"${haviData.rang===r?' selected':''}>${r}</option>`).join('');
    const celok=`<section class="card hv-k hv-celok${zarva?' zarva':''}">
        <div class="hv-k-fej"><h3>Havi célok</h3>
            ${zarva ? `<button type="button" class="hv-link" data-hvszerk>Szerkesztés</button><span class="hv-rogz">${ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>')}Rögzítve: ${rogzNap}</span>`
                    : `<button type="button" class="btn hv-rogzit" data-hvrogzit>Rögzítés</button>`}</div>
        <div class="hv-celok-r">
            <label><span>Rang</span><select data-hf="rang"${dis}><option value="">—</option>${rankOpts}</select></label>
            <label><span>Célom pénzben</span><div class="hv-mezo"><input type="text" inputmode="numeric" data-hf="celPenz" value="${esc(haviPenzFmt(haviData.celPenz))}"${dis}><em>Ft</em></div></label>
            <label><span>Célom ES-ben</span><div class="hv-mezo"><input type="text" inputmode="numeric" data-hf="celES" value="${esc(haviData.celES)}"${dis}><em>EH</em></div></label>
        </div>
        <div class="hv-k-fej hv-k-al"><h3>Havi képlet</h3><span class="hv-megj" id="hvTortMegj">${haviTortMegj()}</span></div>
        <div class="hv-keplet">`+HAVI_METRICS.map((m,i)=>`<label class="hv-kb">${hvKbFej(i)}<input type="text" inputmode="numeric" data-hformula="${i}" value="${esc(haviData.formula[i])}"${dis}><small class="hv-kb-tort" id="hvtort-${i}">${haviTortErtek(i)}</small></label>`).join('')+`</div></section>`;

    // --- Heti áttekintés · CÉL / VAN / Diff ---
    const tabla=`<div class="card havi-weekscard" id="haviTabla">${haviTablaHtml(ranges, weekStartOf, cwIdx)}</div>`;

    // --- Történelmi teljesítményképlet + alakulás (számolt) ---
    const tort='';   // a Történelmi teljesítményképlet a Havi képlet csempéiben látszik (⌀ sor)

    // Erfolgsjournal gomb a fejlécben: jelzi, ha új bővítmény érhető el
    document.querySelectorAll('.hv-ej-g').forEach(g => { const uj = !!(ejBovVerzio() && ejVerzioRegi(ejBovVerzio())); g.classList.toggle('uj', uj); g.title = uj ? 'Új bővítmény érhető el – a gombra nyomva frissítheted.' : 'Megnyitja az Erfolgsjournalt Chrome-ban, és a bővítmény beírja a hónap összes számát'; });
    body.innerHTML = `${hvNavNyit ? `<aside class="card hv-nav hv-nav-pop">${haviNavHtml()}</aside>` : ''}<div class="havi-layout hv-lay"><div class="hl-left">${celok}${tabla}${tort}</div></div>`;
    recomputeHavi();
    ejBovnekAd();
    recomputeHaviClients();
    haviTortBetolt();
    haviEsemTolt(haviAnchor);
    // a Kontaktus a telefonparty mentett heteiből jön – ha még nincs betöltve, betöltjük és frissítünk
    if(typeof PRV !== 'undefined' && !PRV.tp_hetek && typeof prvBetolt === 'function' && window.sfCurrentUser && haviViewedUid() === ezUid())
        prvBetolt('tp_hetek').then(() => haviAutoFrissit()).catch(() => {});
    requestAnimationFrame(haviSorMagassag);
}
// ===== Nincs havi terv → teljes képernyős zár, „Havi terv beállítása” varázslóval =====
// Csak a saját fiókra, az aktuális (OVB) hónapra és a Sikerfüzet részre vonatkozik; csak akkor zár,
// ha sem itt, sem a felhőben nincs terv (így új eszközön sem zár le tévesen).
const hzVanTerv = h => !!(h && (String(h.celES || '').trim() || h.rogzitve || String(h.rang || '').trim() || (Array.isArray(h.formula) && h.formula.some(v => String(v ?? '').trim()))));
let hzOk = {}, hzFut = false, hzLep = 0, hzAdat = null;
// A kezdőlap teendő-sávjai (havi terv, Erfolgsjournal, naptár, jóváhagyás…) egy összecsukható „Teendők” dobozba kerülnek
(function sfTeendok(){
    const h = document.getElementById('page-home'); if(!h) return;
    let doboz = null, fut = false;
    const rendez = () => {
        if(fut) return; fut = true;
        try {
            const savok = [...h.children].filter(x => x.classList && x.classList.contains('hv-sav'));
            if(!doboz){ doboz = document.createElement('section'); doboz.id = 'sfTeendok'; doboz.className = 'card sf-teendok' + (store.load('sf_teendok_csuk', false) ? ' csukva' : '');
                doboz.innerHTML = '<button type="button" class="sf-teendok-f" data-teendokcsuk><b>Teendők</b><em></em><small></small><i>▾</i></button><div class="sf-teendok-l"></div>'; }
            const lista = doboz.querySelector('.sf-teendok-l');
            savok.forEach(x => lista.appendChild(x));
            const n = lista.children.length;
            // lebegő elrendezésben (gépen) a jobb panel tetejére kerül, egyébként a kezdőlap tetejére
            const cel = document.documentElement.classList.contains('sf-lebego') && innerWidth > 1000 && document.getElementById('sideViewSikerfuzet') || h;
            if(n){ if(doboz.parentElement !== cel || cel.firstElementChild !== doboz) cel.prepend(doboz); }
            else if(doboz.parentElement) doboz.remove();
            doboz.querySelector('em').textContent = n;
            doboz.querySelector('small').textContent = [...lista.children].map(x => (x.querySelector('b') || x).textContent.trim()).join(' · ');
        } finally { fut = false; }
    };
    new MutationObserver(() => rendez()).observe(h, { childList: true });
    // a dobozban lévő sávok eltűnése (remove) is frissítse a számot
    const figyel = () => { if(doboz) new MutationObserver(() => rendez()).observe(doboz.querySelector('.sf-teendok-l'), { childList: true }); };
    rendez(); figyel(); window.sfTeendokRendez = rendez; addEventListener('resize', () => rendez());
    document.addEventListener('click', e => { if(!e.target.closest('[data-teendokcsuk]')) return; doboz.classList.toggle('csukva'); store.save('sf_teendok_csuk', doboz.classList.contains('csukva')); });
})();
// ===== Oldalhasználat mérése (Control → „Oldalak használata”) =====
// Minden menüből megnyitott Sikerfüzet-oldal +1 aznapra; a privát (SZEM) oldalakat nem mérjük. Percenként / a fül elhagyásakor küldjük.
(function(){
    let buf = {}, nap = todayKey(), kuldes = false;
    const kuld = () => {
        if(kuldes || !Object.keys(buf).length || typeof window.sfLapKuld !== 'function' || !window.sfCurrentUser) return;
        const d = buf, n = nap; buf = {}; kuldes = true;
        window.sfLapKuld(n.slice(0, 7), n, d).catch(() => { if(n === nap) for(const k in d) buf[k] = (buf[k] || 0) + d[k]; }).finally(() => { kuldes = false; });
    };
    let utolso = '', utolsoIdo = 0;
    document.addEventListener('click', e => {
        const a = e.target.closest && e.target.closest('.nav a[data-page]'); if(!a) return;
        const p = a.dataset.page; if(!p || a.dataset.ter === 'priv' || document.body.classList.contains('sf-privat')) return;
        if(p === utolso && Date.now() - utolsoIdo < 3000) return;   // dupla kattintás
        utolso = p; utolsoIdo = Date.now();
        const n = todayKey(); if(n !== nap){ kuld(); nap = n; }
        buf[p] = (buf[p] || 0) + 1;
    }, true);
    setInterval(kuld, 60000);
    document.addEventListener('visibilitychange', () => { if(document.hidden) kuld(); });
    addEventListener('pagehide', kuld);
})();
// Havonta egyszer: az előző hónap számait át kell vinni az Erfolgsjournalba – sáv a kezdőlapon, amíg „Kész”-re nem nyomod
// (a jelölés eszközönként, a böngészőben marad meg).
function ejSavEllenoriz(){
    const cu = window.sfCurrentUser, h = document.getElementById('page-home');
    const le = () => { const x = document.getElementById('ejSav'); if(x) x.remove(); };
    if(!cu || !cu.uid || !h || document.body.classList.contains('sf-privat') || (window.sfBlockedPages && window.sfBlockedPages.has('havi')) || (window.sfViewedUid && window.sfViewedUid !== cu.uid)) return le();
    const hat = ejHatralek(); if(!hat.length) return le();
    const ho = hat[0], uts = hat[hat.length - 1];
    const kulcs = hat.map(x => `sf_ej_kesz_${cu.uid}_${x.getFullYear()}_${x.getMonth()}`).join('|');
    let sv = document.getElementById('ejSav');
    if(!sv){ sv = document.createElement('div'); sv.id = 'ejSav'; sv.className = 'card hv-sav ej-sav';
        const elo = document.getElementById('hvSav') || document.getElementById('sfNincsHozz'); if(elo && elo.parentElement === h) elo.after(sv); else h.prepend(sv); }
    const hoNev = HU_MONTHS_FULL[ho.getMonth()].toLowerCase(), utsNev = HU_MONTHS_FULL[uts.getMonth()].toLowerCase();
    const nevek = hat.length > 1 ? `${esc(hoNev)}–${esc(utsNev)}i (${hat.length} hónap)` : `${esc(hoNev)}i`;
    sv.dataset.ho = `${ho.getFullYear()}-${ho.getMonth()}`; sv.dataset.kulcs = kulcs; sv.dataset.sor = hat.map(x => `${x.getFullYear()}-${x.getMonth() + 1}`).join(',');
    sv.innerHTML = `<i>${sfIkon('trend')}</i><span><b>Vidd át ${/^[aáeéiíoóöőuúüű]/i.test(hoNev) ? "az" : "a"} ${nevek} számokat az Erfolgsjournalba</b><small>A Chrome-bővítmény hónapról hónapra, a legrégebbitől végigmegy: képlet, a hetek Cél / Van számai és az összes időpont a megvalósulással.</small></span>
        <button type="button" class="btn primary" data-ejsavnyit>Megnyitás ›</button><button type="button" class="btn" data-ejsavkesz title="Átvittem – a sáv eltűnik">Kész ✓</button>`;
}
document.addEventListener('click', e => {
    const sv = e.target.closest && e.target.closest('#ejSav'); if(!sv) return;
    if(e.target.closest('[data-ejsavnyit]')){ const [y, m] = sv.dataset.ho.split('-').map(Number), ho = new Date(y, m, 1);
        ejSor = (sv.dataset.sor || '').split(',').filter(Boolean); ejEsemFut = false; ejIndit(ho); return; }
    if(e.target.closest('[data-ejsavkesz]')){ sv.dataset.kulcs.split('|').forEach(k => store.save(k, 1)); sv.remove(); }
});
// ===== Heti Erfolgsjournal-átvitel: minden szombaton 22:00-tól feladat a kezdőlapon, amíg „Kész”-re nem nyomod =====
const EJ_HET_KEZDET = new Date(2026, 10, 30);   // az ennél korábbi hetek nem számítanak lemaradásnak (a funkció indulása)
const ejYmd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function ejHetHatralek(){
    const cu = window.sfCurrentUser; if(!cu || !cu.uid) return [];
    const l = [], z = ejHetLezarando();
    for(let d = new Date(z); d >= EJ_HET_KEZDET && l.length < 8; d.setDate(d.getDate() - 7))
        if(!store.load(`sf_ejhet_kesz_${cu.uid}_${ejYmd(d)}`, 0)) l.unshift(new Date(d));
    return l;
}
function ejHetSavEllenoriz(){
    const cu = window.sfCurrentUser, h = document.getElementById('page-home');
    const le = () => { const x = document.getElementById('ejHetSav'); if(x) x.remove(); };
    if(!cu || !cu.uid || !h || document.body.classList.contains('sf-privat') || (window.sfBlockedPages && window.sfBlockedPages.has('havi')) || (window.sfViewedUid && window.sfViewedUid !== cu.uid)) return le();
    const hat = ejHetHatralek(); if(!hat.length) return le();
    const z = hat[hat.length - 1], e = new Date(z); e.setDate(e.getDate() + 7);
    const a = ejHetInfo(z), b = ejHetInfo(e), regi = hat.length - 1;
    let sv = document.getElementById('ejHetSav');
    if(!sv){ sv = document.createElement('div'); sv.id = 'ejHetSav'; sv.className = 'card hv-sav ej-sav ej-het-sav';
        const elo = document.getElementById('ejSav') || document.getElementById('hvSav') || document.getElementById('sfNincsHozz'); if(elo && elo.parentElement === h) elo.after(sv); else h.prepend(sv); }
    sv.dataset.kulcs = hat.map(d => `sf_ejhet_kesz_${cu.uid}_${ejYmd(d)}`).join('|');
    sv.dataset.ho = `${a.hoD.getFullYear()}-${a.hoD.getMonth()}`;
    sv.dataset.elso = `${ejHetInfo(hat[0]).hoD.getFullYear()}-${ejHetInfo(hat[0]).hoD.getMonth()}`;
    sv.innerHTML = `<i>${sfIkon('trend')}</i><span><b>Heti feladat: vidd át a hetet az Erfolgsjournalba</b><small>A ${a.kw}. hét lezárása (Van, időpontok, validálás) és a ${b.kw}. hét előkészítése (Cél, 3-2-1, időpontok). Megnyitáskor választod ki, mit futtasson, és az Erfolgsjournalban magától elindul.${regi ? ` <b>Még ${regi} korábbi hét sincs átvive</b> – az „Egész hónap” pótolja.` : ''}</small></span>
        <button type="button" class="btn primary" data-ejhetnyit>Megnyitás ›</button><button type="button" class="btn" data-ejhetkesz title="Átvittem és validáltam – a feladat eltűnik">Kész ✓</button>`;
}
document.addEventListener('click', e => {
    const sv = e.target.closest && e.target.closest('#ejHetSav'); if(!sv) return;
    if(e.target.closest('[data-ejhetnyit]')){ ejHetNyit(); return; }
    if(e.target.closest('[data-ejhetkesz]')){ sv.dataset.kulcs.split('|').forEach(k => store.save(k, 1)); sv.remove(); try { ejHetZarEllenoriz(); } catch(_){} }
});
// ha több hét is hátra van, a legrégebbi hét hónapjától nyitjuk (onnan az „Egész hónap” pótol); a heti átvitel ott is választható
function ejHetNyit(){
    const hat = ejHetHatralek(); if(!hat.length) return;
    const tol = ejHetInfo(hat[0]).hoD, ig = ejHetInfo(hat[hat.length - 1]).hoD; ejSor = [];
    for(let d = new Date(tol); d <= ig; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) ejSor.push(`${d.getFullYear()}-${d.getMonth() + 1}`);
    if(ejSor.length < 2) ejSor = [];
    ejEsemFut = false; ejIndit(tol);
}
// ===== Zár: amíg a heti átvitel nincs kész, az egész app le van takarva =====
// Kihagyni csak szándékosan lehet (indok + megerősítés), és csak 3 órára – utána újra előjön.
const EJ_ZAR_SKIP = 3 * 3600000;
function ejHetZarEllenoriz(){
    const cu = window.sfCurrentUser, le = () => { const x = document.getElementById('ejZar'); if(x){ x.remove(); document.documentElement.classList.remove('sf-ejzar'); } };
    if(!cu || !cu.uid || (window.sfBlockedPages && window.sfBlockedPages.has('havi')) || (window.sfViewedUid && window.sfViewedUid !== cu.uid)) return le();
    const hat = ejHetHatralek(); if(!hat.length) return le();
    const sk = store.load(`sf_ejhet_skip_${cu.uid}`, null); if(sk && sk.ig > Date.now()) return le();
    if(document.getElementById('ejZar')) return;
    const z = hat[hat.length - 1], e = new Date(z); e.setDate(e.getDate() + 7);
    const a = ejHetInfo(z), b = ejHetInfo(e), regi = hat.length - 1;
    const tel = matchMedia('(max-width:760px)').matches;
    const ov = document.createElement('div'); ov.id = 'ejZar'; ov.className = 'ej-zar'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `<div class="ej-zar-m">
        <div class="ej-zar-ik">${sfIkon('trend')}</div>
        <h2>Előbb vidd át a hetet az Erfolgsjournalba</h2>
        <p>Amíg ez nincs kész, a Sikerfüzet zárolva van.</p>
        <ul><li><b>${a.kw}. hét lezárása</b> – Van számok, időpontok, 3-2-1, validálás (Hét lezárása)</li><li><b>${b.kw}. hét előkészítése</b> – Cél, 3-2-1, időpontok</li>
            ${regi ? `<li class="lej"><b>Még ${regi} korábbi hét sincs átvive</b> – az Erfolgsjournalban az „Egész hónap” pótolja</li>` : ''}</ul>
        ${tel ? '<p class="ej-zar-tel">Az átvitel gépen, Chrome-ban megy (a Sikerfüzet bővítményével).</p>' : ''}
        <div class="ej-zar-g"><button type="button" class="btn primary" data-ejzarnyit>Megnyitás az Erfolgsjournalban ›</button>
            <button type="button" class="btn" data-ejzarkesz>Átvittem és validáltam ✓</button></div>
        <button type="button" class="ej-zar-skip" data-ejzarskip>Most nem tudom megcsinálni…</button>
        <div class="ej-zar-sk" hidden>
            <b>Biztosan kihagyod?</b><p>A heti átvitel kötelező. A zár 3 óra múlva újra megjelenik.</p>
            <select class="ev-input" data-ejzarok><option value="">Miért most nem? – válassz</option><option>Nincs nálam gép / Chrome</option><option>Úton vagyok, este megcsinálom</option><option>Az Erfolgsjournal nem elérhető</option><option>Egyéb</option></select>
            <label><input type="checkbox" data-ejzarert> Tudom, hogy ma még át kell vinnem</label>
            <button type="button" class="btn" data-ejzarskipok disabled>Kihagyás 3 órára</button></div>
    </div>`;
    document.body.appendChild(ov); document.documentElement.classList.add('sf-ejzar');
    const okG = ov.querySelector('[data-ejzarskipok]'), okEll = () => { okG.disabled = !(ov.querySelector('[data-ejzarok]').value && ov.querySelector('[data-ejzarert]').checked); };
    ov.querySelector('[data-ejzarok]').addEventListener('change', okEll); ov.querySelector('[data-ejzarert]').addEventListener('change', okEll);
    ov.querySelector('[data-ejzarnyit]').addEventListener('click', ejHetNyit);
    ov.querySelector('[data-ejzarskip]').addEventListener('click', () => { ov.querySelector('.ej-zar-sk').hidden = false; ov.querySelector('[data-ejzarskip]').hidden = true; });
    okG.addEventListener('click', () => { const r = store.load(`sf_ejhet_skip_${cu.uid}`, null) || {};
        store.save(`sf_ejhet_skip_${cu.uid}`, { ig: Date.now() + EJ_ZAR_SKIP, db: (r.db || 0) + 1, ok: ov.querySelector('[data-ejzarok]').value, ido: Date.now() }); le(); });
    ov.querySelector('[data-ejzarkesz]').addEventListener('click', () => {
        if(!confirm(`Biztosan átvitted a ${a.kw}. hetet az Erfolgsjournalba, és validáltad (Hét lezárása)${regi ? `, a korábbi ${regi} héttel együtt` : ''}?`)) return;
        hat.forEach(d => store.save(`sf_ejhet_kesz_${cu.uid}_${ejYmd(d)}`, 1)); le(); try { ejHetSavEllenoriz(); } catch(_){} });
}
setInterval(() => { try { ejHetSavEllenoriz(); ejHetZarEllenoriz(); } catch(_){} }, 60000);   // szombat 22:00-kor nyitva hagyott appban is megjelenik   // szombat 22:00-kor nyitva hagyott appban is megjelenik
async function sfHaviZarEllenoriz(){
    try { ejSavEllenoriz(); } catch(e){}
    try { ejHetSavEllenoriz(); ejHetZarEllenoriz(); } catch(e){}
    const cu = window.sfCurrentUser; if(!cu || !cu.uid || hzFut) return;
    if(document.body.classList.contains('sf-privat') || window.sfTer === 'priv' || (window.sfViewedUid && window.sfViewedUid !== cu.uid)) return hzLevesz();
    // akinek a Havi terv nincs engedélyezve (pl. új munkatárs a bedolgozás elején), annak nem kérjük
    if(window.sfBlockedPages && window.sfBlockedPages.has('havi')){ hzSavLe(); return hzLevesz(); }
    const akt = document.querySelector('.page:not([hidden])'); if(!akt || akt.id === 'page-admin') return hzLevesz();
    const ho = currentHaviWeek().monthDate, kulcs = `${cu.uid}_${ho.getFullYear()}_${ho.getMonth()}`;
    if(hzOk[kulcs]){ hzSavLe(); return hzLevesz(); }
    if(hzVanTerv(store.load('sf_havi_' + kulcs, null))){ hzOk[kulcs] = 1; hzSavLe(); return hzLevesz(); }
    if(!(window.sfIsConfigured && typeof window.sfGetHaviTerv === 'function')) return;
    hzFut = true;
    try { const r = await window.sfGetHaviTerv(kulcs);
        if(hzVanTerv(r)){ store.save('sf_havi_' + kulcs, r); hzOk[kulcs] = 1; hzLevesz(); hzSavLe(); }
        // nem ugrik fel magától: a kezdőlap tetején egy sáv kínálja fel (nem állja el az utat)
        else hzSav(ho, kulcs);
    } catch(e){} finally { hzFut = false; }
}
window.sfHaviZarEllenoriz = sfHaviZarEllenoriz;
function hzLevesz(){ const z = document.getElementById('hvZar'); if(z){ z.classList.add('ki'); setTimeout(() => z.remove(), 260); document.documentElement.classList.remove('hv-zar-nyitva'); } }
// a kezdőlap tetején: „Még nincs havi terved … Beállítás ›” – rákattintva nyílik a beállító
function hzSav(ho, kulcs){
    const h = document.getElementById('page-home'); if(!h) return;
    let sv = document.getElementById('hvSav');
    if(!sv){ sv = document.createElement('button'); sv.type = 'button'; sv.id = 'hvSav'; sv.className = 'card hv-sav';
        const nh = document.getElementById('sfNincsHozz'); if(nh && nh.parentElement === h) nh.after(sv); else h.prepend(sv); }
    sv.dataset.kulcs = kulcs; sv.dataset.ho = `${ho.getFullYear()}-${ho.getMonth()}`;
    sv.innerHTML = `<i>${sfIkon('celkereszt')}</i><span><b>Még nincs havi terved</b><small>${esc(`${ho.getFullYear()}. ${HU_MONTHS_FULL[ho.getMonth()].toLowerCase()}`)} – 1 perc, és a Sikerfüzet ebből számolja a heti célokat és a napi teendőket.</small></span><em>Beállítás ›</em>`;
}
function hzSavLe(){ const sv = document.getElementById('hvSav'); if(sv) sv.remove(); }
document.addEventListener('click', e => { const sv = e.target.closest && e.target.closest('#hvSav'); if(!sv) return;
    const [y, m] = sv.dataset.ho.split('-').map(Number); hzMutat(new Date(y, m, 1), sv.dataset.kulcs); });
function hzMutat(ho, kulcs){
    let z = document.getElementById('hvZar');
    if(!z){ z = document.createElement('div'); z.id = 'hvZar'; z.className = 'hv-zar'; document.body.appendChild(z); document.documentElement.classList.add('hv-zar-nyitva'); hzLep = 0; }
    z.dataset.kulcs = kulcs; z.dataset.ho = `${ho.getFullYear()}-${ho.getMonth()}`;
    hzRajz();
}
// a havi képlet javaslata: az elmúlt hónapok tényleges (Van) számainak aránya az ES-hez, a megadott EH-célra vetítve
function hzKepletJavaslat(ho, es){
    const elozo = []; for(let k = 1; k <= 12; k++){ const s = haviHoVan(new Date(ho.getFullYear(), ho.getMonth() - k, 1)); if(s && s[6] > 0) elozo.push(s); }
    if(!elozo.length || !es){ const f = Array(8).fill(''); if(es) f[6] = String(es); return f; }
    const atl = i => elozo.reduce((a, s) => a + s[i], 0) / elozo.length, esA = atl(6);
    return HAVI_METRICS.map((m, i) => i === 6 ? String(es) : String(Math.max(0, Math.round(atl(i) / esA * es))));
}
function hzRajz(){
    const z = document.getElementById('hvZar'); if(!z) return;
    const [y, m] = z.dataset.ho.split('-').map(Number), ho = new Date(y, m, 1), hoNev = `${y}. ${HU_MONTHS_FULL[m].toLowerCase()}`;
    if(!hzAdat) hzAdat = { rang: '', celES: '', celPenz: '', formula: Array(8).fill('') };
    const pont = `<div class="hz-pontok">${[0, 1, 2, 3].map(i => `<i class="${i <= hzLep ? 'on' : ''}"></i>`).join('')}</div>`;
    let t;
    if(hzLep === 0) t = `<div class="hz-ik">${sfIkon('celkereszt')}</div><h2>Még nincs havi terved</h2><p>${esc(hoNev)} – a Sikerfüzet a havi tervből számolja a heti célokat, a napi teendőket és a csapatterv számait. Állítsd be most, 1 perc.</p>
        <button type="button" class="hz-fo" data-hz="tovabb">Havi terv beállítása</button><button type="button" class="hz-masod hz-kesobb" data-hz="kesobb">Később</button>`;
    else if(hzLep === 1) t = `${pont}<h2>Mi a rangod?</h2><p>A rang a havi célok alapja.</p>
        <div class="hz-rangok">${['R1', 'R2', 'R3', 'GST'].map(r => `<button type="button" class="${hzAdat.rang === r ? 'on' : ''}" data-hzrang="${r}">${r}</button>`).join('')}</div>
        <div class="hz-gombok"><button type="button" class="hz-masod" data-hz="vissza">Vissza</button><button type="button" class="hz-fo" data-hz="tovabb"${hzAdat.rang ? '' : ' disabled'}>Tovább</button></div>`;
    else if(hzLep === 2) t = `${pont}<h2>Mennyi a célod ebben a hónapban?</h2><p>Egységben (EH) – ebből bontjuk le a heti célokat.</p>
        <label class="hz-mezo"><input type="text" inputmode="decimal" data-hzf="celES" value="${esc(hzAdat.celES)}" placeholder="pl. 120" autofocus><em>EH</em></label>
        <label class="hz-mezo kicsi"><input type="text" inputmode="numeric" data-hzf="celPenz" value="${esc(haviPenzFmt(hzAdat.celPenz))}" placeholder="Célom pénzben (nem kötelező)"><em>Ft</em></label>
        <div class="hz-gombok"><button type="button" class="hz-masod" data-hz="vissza">Vissza</button><button type="button" class="hz-fo" data-hz="tovabb"${haviNum(hzAdat.celES) > 0 ? '' : ' disabled'}>Tovább</button></div>`;
    else t = `${pont}<h2>A havi képleted</h2><p>${hzAdat.javasolt ? 'Az elmúlt hónapjaid arányai alapján javasoltuk – írd át nyugodtan.' : 'Add meg, hány kontaktra, időpontra… van szükséged a célhoz.'} A heti célok ebből számolódnak, egyenletesen elosztva.</p>
        <div class="hz-keplet">${HAVI_METRICS.map((mm, i) => `<label><span>${mm === 'Egység' ? 'ES' : mm}</span><input type="text" inputmode="numeric" data-hzk="${i}" value="${esc(hzAdat.formula[i])}"></label>`).join('')}</div>
        <div class="hz-gombok"><button type="button" class="hz-masod" data-hz="vissza">Vissza</button><button type="button" class="hz-fo" data-hz="ment">Mentés és rögzítés</button></div>`;
    z.innerHTML = `<div class="hz-lap">${t}</div>`;
    if(hzLep === 3 && !hzAdat.formula.some(v => v)) { hzAdat.formula = hzKepletJavaslat(ho, haviNum(hzAdat.celES)); hzAdat.javasolt = hzAdat.formula.filter(v => v).length > 1; if(hzAdat.formula.some(v => v)) hzRajz(); }
}
document.addEventListener('input', e => {
    const z = e.target.closest && e.target.closest('#hvZar'); if(!z || !hzAdat) return;
    if(e.target.dataset.hzf){ hzAdat[e.target.dataset.hzf] = e.target.dataset.hzf === 'celPenz' ? haviPenzMezo(e.target) : e.target.value; const g = z.querySelector('[data-hz="tovabb"]'); if(g && e.target.dataset.hzf === 'celES') g.disabled = !(haviNum(e.target.value) > 0); if(e.target.dataset.hzf === 'celES') hzAdat.formula = Array(8).fill(''); }
    if(e.target.dataset.hzk !== undefined) hzAdat.formula[+e.target.dataset.hzk] = e.target.value;
});
document.addEventListener('click', e => {
    const z = e.target.closest && e.target.closest('#hvZar'); if(!z) return;
    const r = e.target.closest('[data-hzrang]'); if(r){ hzAdat.rang = r.dataset.hzrang; hzRajz(); return; }
    const g = e.target.closest('[data-hz]'); if(!g || g.disabled) return;
    if(g.dataset.hz === 'kesobb'){ hzLevesz(); hzLep = 0; return; }
    if(g.dataset.hz === 'tovabb'){ hzLep = Math.min(3, hzLep + 1); hzRajz(); return; }
    if(g.dataset.hz === 'vissza'){ hzLep = Math.max(0, hzLep - 1); hzRajz(); return; }
    if(g.dataset.hz === 'ment'){
        const [y, m] = z.dataset.ho.split('-').map(Number), ho = new Date(y, m, 1);
        const elozoA = haviAnchor, elozoD = haviData;
        haviAnchor = ho; haviData = loadHavi(ho);
        haviData.rang = hzAdat.rang; haviData.celES = String(hzAdat.celES).trim(); haviData.celPenz = String(hzAdat.celPenz || '').trim();
        haviData.formula = hzAdat.formula.map(v => String(v ?? '').trim());
        haviCelOsztas(haviData, haviAnchor);
        const d = new Date(); haviData.rogzitve = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        saveHavi();
        hzOk[z.dataset.kulcs] = 1; hzAdat = null; hzLep = 0; hzSavLe();
        const hvLap = document.getElementById('page-havi');
        if(hvLap && !hvLap.hidden) renderHavi(); else { haviAnchor = elozoA; haviData = elozoD; }
        if(typeof renderPlan === 'function') renderPlan();
        z.querySelector('.hz-lap').innerHTML = '<div class="hz-ik ok">' + sfIkon('pipa') + '</div><h2>Kész a havi terved!</h2><p>A heti célok kiszámolva. Jó munkát ebben a hónapban!</p>';
        setTimeout(hzLevesz, 1300);
    }
});
// ellenőrzés: belépés után, oldalváltáskor és az appba visszatérve
(function hzIndit(n = 0){ if(!window.sfCurrentUser){ if(n < 200) setTimeout(() => hzIndit(n + 1), 500); return; } setTimeout(sfHaviZarEllenoriz, 1500); })();
document.addEventListener('visibilitychange', () => { if(!document.hidden) sfHaviZarEllenoriz(); });
// Bal oldali navigátor, mint az Erfolgsjournalban: negyedév-választó, alatta a
// negyedév hónapjai a KW-hetekkel. A hét kiválasztja a hetet, a "Havi terv →" a hónapot.
let hvNegyed = null, haviValHet = null, hvNavNyit = false;
// a fejléc gombjai: „Hetek” (negyedév-navigátor felugró panelben) és az Erfolgsjournal
document.addEventListener('click', e => {
    if(e.target.closest('[data-hvnavnyit]')){ hvNavNyit = !hvNavNyit; renderHavi(); return; }
    if(e.target.closest('[data-ejnyitfej]')){ ejIndit(haviAnchor); return; }
    { const qf = e.target.closest('tr[data-evcsuk]');
      if(qf){ const k = `${evesAnchor}-${qf.dataset.evcsuk}`, csuk = !evCsuk.has(k);
        csuk ? evCsuk.add(k) : evCsuk.delete(k);
        try { localStorage.setItem('sf_ev_csuk', JSON.stringify([...evCsuk].slice(-40))); } catch(_) {}
        qf.classList.toggle('csuk', csuk);
        let r = qf.nextElementSibling; while(r && r.classList.contains('ev-qsor')){ r.classList.toggle('ev-rejt', csuk); r = r.nextElementSibling; }
        return; } }
    { const fs = e.target.closest('tr[data-hvcsuk]');
      if(fs && !e.target.closest('button, input, a')){
        const k = haviCsukKulcs(+fs.dataset.hvcsuk), csuk = !haviCsuk.has(k);
        csuk ? haviCsuk.add(k) : haviCsuk.delete(k);
        try { localStorage.setItem('sf_hv_csuk', JSON.stringify([...haviCsuk].slice(-60))); } catch(_) {}
        fs.classList.toggle('csuk', csuk);
        let r = fs.nextElementSibling; while(r && r.classList.contains('hv-het-sor')){ r.classList.toggle('hv-rejt', csuk); r = r.nextElementSibling; }
        haviSorMagassag(); return; } }
    if(hvNavNyit && !e.target.closest('.hv-nav-pop') && document.querySelector('.hv-nav-pop')){ hvNavNyit = false; document.querySelectorAll('.hv-nav-pop').forEach(x => x.remove()); }
});
const HV_NEGYED_HO = ['jan – márc', 'ápr – jún', 'júl – szept', 'okt – dec'];
function haviNavHtml(){
    const ma = new Date(); ma.setHours(0, 0, 0, 0);
    const nq = hvNegyed || { y: haviAnchor.getFullYear(), q: Math.floor(haviAnchor.getMonth() / 3) };
    const opts = [];
    for(let y = ma.getFullYear() - 1; y <= ma.getFullYear() + 1; y++) for(let q = 0; q < 4; q++)
        opts.push(`<option value="${y}-${q}"${y === nq.y && q === nq.q ? ' selected' : ''}>Q${q + 1} ${y} (${HV_NEGYED_HO[q]})</option>`);
    const dm = d => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
    let honapok = '';
    for(let m = nq.q * 3; m < nq.q * 3 + 3; m++){
        const d = new Date(nq.y, m, 1), n = haviWeekRanges(d).length, k = haviKezdet(nq.y, m);
        const aktHo = d.getFullYear() === haviAnchor.getFullYear() && d.getMonth() === haviAnchor.getMonth();
        let hetek = '';
        for(let w = 0; w < n; w++){
            const s = new Date(k); s.setDate(k.getDate() + w * 7);
            const e = new Date(s); e.setDate(s.getDate() + 6);
            const most = ma >= s && ma <= e, akt = aktHo && haviValHet === w;
            hetek += `<button type="button" class="hv-nav-het${most ? ' most' : ''}${akt ? ' akt' : ''}" data-hvhet="${nq.y}-${m}-${w}"><b>KW ${haviKW(s)}</b><span>${dm(s)} – ${dm(e)}</span>${most ? '<em>Most</em>' : ''}</button>`;
        }
        honapok += `<div class="hv-nav-ho${aktHo ? ' akt' : ''}"><div class="hv-nav-hofej"><b>${HU_MONTHS_FULL[m]} ${nq.y}</b><button type="button" data-hvho="${nq.y}-${m}">Havi terv →</button></div>${hetek}</div>`;
    }
    return `<label class="hv-nav-q"><span>Negyedév</span><select data-hvnegyed>${opts.join('')}</select></label>${honapok}`;
}
// Egy hónap tényleges (Van) számai mutatónként – a történeti képlethez és az alakuláshoz.
function haviHoVan(d){
    const raw = store.load(haviKey(d), null); if(!raw) return null;
    const h = loadHavi(d), n = haviWeekRanges(d).length, s = Array(8).fill(0);
    let van = false;
    for(let w = 0; w < n; w++) for(let i = 0; i < 8; i++){ const v = haviNum(h.weeks[w].van[i]); if(v){ s[i] += v; van = true; } }
    return van ? s : null;
}
// Történelmi teljesítményképlet: az előző (legfeljebb 12) hónap tényleges
// számainak átlaga, csak azokból a hónapokból, ahol van rögzített érték.
let haviTortMetr = 6;
// Alakulás · utolsó 12 hónap – a Beállítások → Statisztika → Control fülön (a mostani hónapig)
function haviAlakHtml(anc){
    const y = anc.getFullYear(), m = anc.getMonth();
    const nev = i => HAVI_METRICS[i] === 'Egység' ? 'ES' : HAVI_METRICS[i];
    const ho = [];
    for(let k = 11; k >= 0; k--){ const d = new Date(y, m - k, 1), s = haviHoVan(d); ho.push({ d, v: s ? s[haviTortMetr] : 0, van: !!s }); }
    const max = Math.max(0, ...ho.map(x => x.v));
    const chips = HAVI_METRICS.map((x, i) => `<button type="button" class="fbtn${i === haviTortMetr ? ' on' : ''}" data-hvtm="${i}">${nev(i)}</button>`).join('');
    let grafikon;
    if(!max) grafikon = `<p class="hv-ures-sz">Még nincs adat a(z) ${nev(haviTortMetr)} kategóriához az elmúlt 12 hónapban.</p>`;
    else {
        const W = 720, H = 120, alja = 98, bw = 26, lep = W / 12;
        const oszl = ho.map((x, k) => {
            const h = x.v ? Math.max(3, Math.round(x.v / max * 76)) : 0, cx = lep * k + lep / 2, akt = k === 11;
            const cim = `${x.d.getFullYear()}. ${HU_MONTHS_FULL[x.d.getMonth()].toLowerCase()}: ${x.v}`;
            return `<g class="hv-osz${akt ? ' akt' : ''}"><title>${cim}</title><rect class="hv-osz-hit" x="${cx - lep / 2}" y="0" width="${lep}" height="${H}"/>`
                + (h ? `<path d="M${cx - bw / 2} ${alja} V${alja - h + 4} q0 -4 4 -4 h${bw - 8} q4 0 4 4 V${alja} z"/>` : '')
                + (akt || x.v === max ? `<text class="hv-osz-ert" x="${cx}" y="${alja - h - 6}">${x.v}</text>` : '')
                + `<text class="hv-osz-ho" x="${cx}" y="${alja + 15}">${HU_MONTHS_FULL[x.d.getMonth()].slice(0, 3)}</text></g>`;
        }).join('');
        grafikon = `<svg class="hv-grafikon" viewBox="0 0 ${W} ${H}" role="img" aria-label="${nev(haviTortMetr)} havonta, utolsó 12 hónap"><line x1="0" x2="${W}" y1="${alja}" y2="${alja}" class="hv-osz-alap"/>${oszl}</svg>`;
    }
    return `<div class="hv-k-fej hv-alak"><h3>Alakulás · utolsó 12 hónap</h3><span class="hv-megj">VAN havonta</span></div>
        <div class="chips hv-tm">${chips}</div>${grafikon}`;
}
// Történelmi teljesítményképlet – a Havi terven (a megnyitott hónap előtti 12 hónap átlaga)
// Történelmi teljesítményképlet: az elmúlt (max. 12) hónap tényleges Van-átlaga, metrikánként
function haviTortAtl(){
    const y = haviAnchor.getFullYear(), m = haviAnchor.getMonth(), elozo = [];
    for(let k = 1; k <= 12; k++){ const s = haviHoVan(new Date(y, m - k, 1)); if(s) elozo.push(s); }
    return elozo.length ? { n: elozo.length, a: HAVI_METRICS.map((x, i) => Math.round(elozo.reduce((a, s) => a + s[i], 0) / elozo.length)) } : null;
}
function haviTortErtek(i){ const t = haviTortAtl(); return t ? `<span>Történelmi</span><b>${t.a[i]}</b>` : ''; }
function haviTortMegj(){ const t = haviTortAtl(); return t ? `Alattuk a történelmi képlet: az elmúlt ${t.n} hónap tényleges (Van) átlaga.` : 'A heti célok ebből számolódnak, egyenletesen elosztva a hetekre.'; }
function haviTortFrissit(){
    HAVI_METRICS.forEach((x, i) => { const el = document.getElementById(`hvtort-${i}`); if(el) el.innerHTML = haviTortErtek(i); });
    const mj = document.getElementById('hvTortMegj'); if(mj) mj.innerHTML = haviTortMegj();
    haviSorMagassag();
}
function haviTortHtml(){
    const y = haviAnchor.getFullYear(), m = haviAnchor.getMonth();
    const elozo = [];
    for(let k = 1; k <= 12; k++){ const s = haviHoVan(new Date(y, m - k, 1)); if(s) elozo.push(s); }
    const nev = i => HAVI_METRICS[i] === 'Egység' ? 'ES' : HAVI_METRICS[i];
    const tort = elozo.length
        ? `<div class="hv-keplet hv-tort">${HAVI_METRICS.map((x, i) => `<div class="hv-kb">${hvKbFej(i)}<b>${Math.round(elozo.reduce((a, s) => a + s[i], 0) / elozo.length)}</b></div>`).join('')}</div>
           <p class="hv-megj">Az elmúlt ${elozo.length} hónap tényleges (Van) számainak átlaga.</p>`
        : '<p class="hv-ures-sz">Még nincsenek korábbi adatok. Rögzíts értékeket a korábbi heteknél.</p>';
    return `<div class="hv-k-fej"><h3>Történelmi teljesítményképlet</h3></div>${tort}`;
}
// A korábbi hónapok adata lehet, hogy csak a felhőben van meg – egyszer lekérjük, és ha jött valami, újrarajzoljuk.
const haviTortKert = new Set();
async function haviTortBetolt(){
    if(!(window.sfIsConfigured && typeof window.sfGetHaviTerv === 'function')) return;
    const uid = haviViewedUid(), anc = haviAnchor, kerek = [];
    for(let k = 1; k <= 12; k++){
        const key = haviKey(new Date(anc.getFullYear(), anc.getMonth() - k, 1));
        if(store.load(key, null) || haviTortKert.has(key)) continue;
        haviTortKert.add(key);
        kerek.push(window.sfGetHaviTerv(key.replace(/^sf_havi_/, '')).then(r => { if(r){ store.save(key, r); return true; } return false; }).catch(() => false));
    }
    if(!kerek.length) return;
    const jott = await Promise.all(kerek);
    if(!jott.some(Boolean) || uid !== haviViewedUid() || anc !== haviAnchor) return;
    haviTortFrissit();
}
// a heti sorok magassága: amennyire a képernyő engedi (az alsó kártyák is beférjenek), 44–96 px között
function haviSorMagassag(){
    const t = document.querySelector('#page-havi table.hv-ev'); if(!t || matchMedia('(max-width:1000px)').matches) return;
    t.style.setProperty('--hv-sor', '36px');
    const sorok = t.querySelectorAll('tbody tr.hv-sor-van:not(.hv-rejt)'); if(!sorok.length) return;
    const pg = document.getElementById('page-havi'), alja = pg.getBoundingClientRect().bottom + window.scrollY;
    const tobblet = window.innerHeight - (alja - window.scrollY) - 18;   // ennyi hely maradt a képernyő aljáig
    const uj = Math.max(36, Math.min(72, 36 + tobblet / sorok.length));
    t.style.setProperty('--hv-sor', Math.round(uj) + 'px');
}
addEventListener('resize', () => { const hv = document.getElementById('page-havi'); if(hv && !hv.hidden && haviNezet === 'ho') haviSorMagassag(); });
function haviTablaFrissit(){
    const host = document.getElementById('haviTabla'); if(!host) return;
    const ranges = haviWeekRanges(haviAnchor), k = haviKezdet(haviAnchor.getFullYear(), haviAnchor.getMonth());
    host.innerHTML = haviTablaHtml(ranges, w => { const d = new Date(k); d.setDate(d.getDate() + w * 7); return d; }, haviCurWeekIndex());
    recomputeHavi(); haviSorMagassag();
}
// ===== AKTUÁLIS HÉT (az Erfolgsjournal hetes oldala) =====
// A hét fejléce, alatta a 3-2-1: ugyanaz a Pénzem / Karrierem lista, ami a
// kezdőlapon (a 10 perces füzet TP-s ügyfelei és a 2 órás füzet TP-s
// karrier-jelöltjei), kiegészítve az Erfolgsjournal mezőivel (jegyzet, típus, eredmény).
let haviNezet = 'ho', hetHo = null, hetIdx = 0;
function hetKezd(ho, w){ const k = haviKezdet(ho.getFullYear(), ho.getMonth()); k.setDate(k.getDate() + w * 7); return k; }
function hetKulcsResz(ho, w){
    const s = hetKezd(ho, w), cs = new Date(s); cs.setDate(s.getDate() + 3);   // a hét csütörtökje → ISO-év
    return `${cs.getFullYear()}_${String(haviKW(s)).padStart(2, '0')}`;
}
window.sfHetMutat = function(ho, w){
    haviNezet = 'het'; hetHo = new Date(ho.getFullYear(), ho.getMonth(), 1); hetIdx = w;
    haviAnchor = new Date(hetHo); haviValHet = w;
    const l = document.querySelector('.nav a[data-page="havi"]');
    if(l && !l.classList.contains('active')) l.click(); else renderHavi();
    window.scrollTo({ top: 0 });
};
function hetLep(d){
    let ho = hetHo, w = hetIdx + d;
    if(w < 0){ ho = new Date(ho.getFullYear(), ho.getMonth() - 1, 1); w = haviWeekRanges(ho).length - 1; }
    else if(w >= haviWeekRanges(ho).length){ ho = new Date(ho.getFullYear(), ho.getMonth() + 1, 1); w = 0; }
    window.sfHetMutat(ho, w);
}
// ===== Heti TP-ciklus: csütörtök 20:00-kor a hét 3-2-1 listája elmentődik, a TP-jelölések lenullázódnak =====
// Így az „Aktuális hét” (és a 3-2-1) mindig csak az adott ciklusban felvezetett embereket mutatja; a korábbi hetek
// listája a Havi terv „Aktuális hét” nézetében visszalapozva olvasható. Tárolás: privat/{uid}_tp_hetek.
const TP_RESET_ORA = 12;   // csütörtök 12:00 (a szerdától jelöltek már a következő héthez tartoznak, nem törlődnek)
const TP_IDO = { penz: 'tpIdo', karr: 'karrierTpIdo' };
function tpCiklusKezd(d){ const x = new Date(d || Date.now()); const k = new Date(x); k.setHours(TP_RESET_ORA, 0, 0, 0);
    k.setDate(k.getDate() - ((k.getDay() - 4 + 7) % 7)); if(k > x) k.setDate(k.getDate() - 7); return k; }
const tpCiklusKulcs = d => { const k = tpCiklusKezd(d); return `${k.getFullYear()}-${String(k.getMonth() + 1).padStart(2, '0')}-${String(k.getDate()).padStart(2, '0')}`; };
// egy (múltbeli) OVB-hét (hétfőtől) ciklusa: amelyikbe a hét szerdája esik
const tpHetCiklus = (ho, w) => { const s = hetKezd(ho, w), sze = new Date(s); sze.setDate(s.getDate() + 2); sze.setHours(12); return tpCiklusKulcs(sze); };
let tpCiklusFut = false;
window.sfTpCiklusEllenoriz = async function(){
    if(tpCiklusFut || typeof prvBetolt !== 'function' || !window.sfCurrentUser) return;
    if(window.sfViewedUid && window.sfViewedUid !== window.sfCurrentUser.uid) return;   // ránézésben nem nyúlunk más listájához
    tpCiklusFut = true;
    try {
        const d = await prvBetolt('tp_hetek'); if(prvNemFriss('tp_hetek')) return;
        d.hetek = d.hetek || {};
        const most = tpCiklusKulcs();
        // egyszeri átállás: a korábban jelöltek „régi” jelölésnek számítanak
        if(!d.idoMig){ ['penz', 'karr'].forEach(l => hetSorok(l).forEach(({ r, gi }) => { if(!r[TP_IDO[l]]){ r[TP_IDO[l]] = 1; persistReg(gi); } })); d.idoMig = 1; prvMent('tp_hetek'); }
        if(!d.ciklus){ d.ciklus = most; prvMent('tp_hetek'); return; }   // első indulás: a mostani lista marad a ciklus végéig
        if(d.ciklus === most) return;
        // lezárult ciklus: mentés, majd a jelölések törlése
        // a lezárt ciklus vége előtti szerda 0:00 után jelöltek már a következő hétre szólnak: ők maradnak
        const veg = new Date(d.ciklus + 'T12:00:00'); veg.setDate(veg.getDate() + 7); veg.setHours(TP_RESET_ORA, 0, 0, 0);
        const hatar = new Date(veg); hatar.setDate(hatar.getDate() - 1); hatar.setHours(0, 0, 0, 0);
        const uj = (l, r) => (r[TP_IDO[l]] || 0) >= hatar.getTime();
        const sor = (l, r) => { const m = HET_MEZO[l]; return { id: r.id || '', name: r.name || '', phone: r.phone || '', c: r[m.c] || '', t: r[m.t] || '', j: r[m.j] || '', e: r[m.e] || 'pending' }; };
        // a maradók közül akinek már van eredménye vagy jegyzete, az is bekerül a lezárt hét listájába (ne vesszen el)
        const ertek = (l, r) => { const m = HET_MEZO[l]; return (r[m.e] && r[m.e] !== 'pending') || !!r[m.j]; };
        const menti = (l, r) => !uj(l, r) || ertek(l, r);
        const pill = { penz: hetSorok('penz').filter(({ r }) => menti('penz', r)).map(({ r }) => sor('penz', r)), karr: hetSorok('karr').filter(({ r }) => menti('karr', r)).map(({ r }) => sor('karr', r)), mentve: Date.now() };
        if(pill.penz.length || pill.karr.length) d.hetek[d.ciklus] = pill;
        // Új hét: az eredmény (✓ / ✕) és a hívás-jegyzet mindenkinél törlődik – a következő hétre átmenő jelölteknél is.
        // A jegyzet nem vész el: a lezárt hét listájában és az ügyfél adatlapjának jegyzetei között megmarad; a
        // jegyzet-azonosító (…jId) törlésével a következő heti jegyzet új bejegyzés lesz, nem írja felül a régit.
        ['penz', 'karr'].forEach(l => { const m = HET_MEZO[l];
            hetSorok(l).forEach(({ r, gi }) => {
                if(uj(l, r)){ if(!ertek(l, r) && !r[m.j + 'Id']) return; delete r[m.e]; delete r[m.j]; delete r[m.j + 'Id']; persistReg(gi); return; }
                r[m.tp] = false; delete r[m.e]; delete r[m.j]; delete r[m.j + 'Id']; delete r[m.t]; delete r[m.c]; persistReg(gi); });
            // a hét közben levett (már nem jelölt) emberek ottmaradt eredménye / jegyzete se jöjjön vissza egy újabb felvételkor
            registry.forEach((r, gi) => { if(!r || r[m.tp] || (r[m.e] == null && r[m.j] == null && r[m.j + 'Id'] == null)) return;
                delete r[m.e]; delete r[m.j]; delete r[m.j + 'Id']; delete r[m.t]; delete r[m.c]; persistReg(gi); }); });
        store.save('sf_registry', registry);
        d.ciklus = most; prvMent('tp_hetek');
        if(typeof renderMoney === 'function'){ renderMoney(); renderCareer(); }
        if(typeof renderRegistry === 'function') renderRegistry();
        const hv = document.getElementById('page-havi'); if(hv && !hv.hidden && haviNezet === 'het') renderHet();
    } catch(e){ console.warn('TP-ciklus:', e); }
    finally { tpCiklusFut = false; }
};
setInterval(() => { try { window.sfTpCiklusEllenoriz(); } catch(e){} }, 10 * 60000);
// előző hétről áthozás: a kiválasztott (vagy az összes) ember újra TP-jelölést kap a mostani hétre
document.addEventListener('click', e => {
    const b = e.target.closest('[data-tpat]'); if(!b) return;
    const [l, id, ...nr] = b.dataset.tpat.split(':'), nev = nr.join(':'), m = HET_MEZO[l];
    const ck = tpHetCiklus(hetHo, hetIdx), pill = ((PRV.tp_hetek || {}).hetek || {})[ck]; if(!pill) return;
    const cel = id === '*' ? pill[l] : pill[l].filter(x => (id && x.id === id) || (!id && x.name === nev));
    let db = 0;
    cel.forEach(x => { const gi = registry.findIndex(r => r && ((x.id && r.id === x.id) || (!x.id && regNevKulcs(r.name) === regNevKulcs(x.name))));
        if(gi < 0 || registry[gi][m.tp]) return; const r = registry[gi]; r[m.tp] = true; r[TP_IDO[l]] = Date.now(); delete r[m.e]; delete r[m.j]; delete r[m.j + 'Id']; if(x.c) r[m.c] = x.c; persistReg(gi); db++; });
    if(!db) return;
    store.save('sf_registry', registry); if(typeof renderMoney === 'function'){ renderMoney(); renderCareer(); }
    renderHet();
});
document.addEventListener('visibilitychange', () => { if(!document.hidden) try { window.sfTpCiklusEllenoriz(); } catch(e){} });
// egy korábbi hét elmentett listája (csak olvasható)
function hetMultHtml(l, cim, pill){
    const lista = (pill && pill[l]) || [], db = { ok: 0, no: 0 }; lista.forEach(x => { if(x.e === 'ok') db.ok++; else if(x.e === 'no') db.no++; });
    const jel = { ok: '<span class="s3m ok">✓</span>', no: '<span class="s3m no">✕</span>', pending: '<span class="s3m">–</span>' };
    const m = HET_MEZO[l], talal = x => registry.findIndex(r => r && ((x.id && r.id === x.id) || (!x.id && regNevKulcs(r.name) === regNevKulcs(x.name))));
    const athozhato = x => { const gi = talal(x); return gi >= 0 && !registry[gi][m.tp]; };
    const vanAt = pill && lista.some(athozhato);
    return `<section class="card hv-k het-lista sav-321 s3-havi s3-mult"><div class="hv-k-fej"><h3>${cim}</h3><span class="het-db">${lista.length} fő · ✓ ${db.ok} · ✕ ${db.no}</span>${vanAt ? `<button type="button" class="s3-at mind" data-tpat="${l}:*">Mind áthozása</button>` : ''}</div>
        <div class="het-tbl-w"><table class="het-tbl"><tbody>${lista.length ? lista.map(x => `<tr><td><div class="s3-sor"><div class="s3-n"><strong>${esc(x.name || '(névtelen)')}</strong>
            <div class="s3-al">${x.phone ? `<span class="s3-tel">${esc(x.phone)}</span>` : ''}${x.c ? `<span class="chip">${esc(x.c)}</span>` : ''}${x.t ? `<span class="chip tip">${esc(x.t)}</span>` : ''}${x.j ? `<em>${esc(x.j)}</em>` : ''}</div></div>${pill && athozhato(x) ? `<button type="button" class="s3-at" data-tpat="${l}:${esc(x.id || '')}:${esc(x.name || '')}" title="Felvétel a mostani hét listájára">Áthozás</button>` : (pill && talal(x) >= 0 && registry[talal(x)][m.tp] ? '<span class="s3-at-k">a mostani listán</span>' : '')}${jel[x.e] || jel.pending}</div></td></tr>`).join('')
            : `<tr><td class="hv-ures-sz" style="padding:14px 6px">${pill ? 'Ezen a héten nem volt TP-vel jelölt.' : 'Erről a hétről nincs mentett lista (a mentés 2026. novemberében indult).'}</td></tr>`}</tbody></table></div></section>`;
}
function hetListaHtml(l, cim){
    // múltbeli hét: az elmentett lista; jövőbeli: üres; a folyó ciklus: az élő lista
    // a folyó OVB-hét mindig az élő listát mutatja
    // a TP-ciklus dönt (csütörtök 12:00): a lezárt ciklus hetén az elmentett lista + eredmények maradnak láthatók,
    // akkor is, ha az OVB-hét (péntekig) még tart; az élő lista a folyó ciklus hetén látszik
    const ck = tpHetCiklus(hetHo, hetIdx), most = tpCiklusKulcs(), d = (typeof PRV !== 'undefined' && PRV.tp_hetek) || null;
    // ha a ciklusváltás még nem futott le (pl. offline), a „lezárt” hét még az élő listát mutatja
    const elo = ck === most || (ck < most && d && d.ciklus === ck);
    if(!elo && ck < most) return hetMultHtml(l, cim, d && d.hetek ? d.hetek[ck] : null);
    if(!elo) return hetMultHtml(l, cim, { penz: [], karr: [] }).replace('Ezen a héten nem volt TP-vel jelölt.', 'Ez a hét még nem kezdődött el – csütörtök 12:00-kor indul.');
    const lista = hetSorok(l), f = sav321Fej(l, lista);
    const sorok = f.lat.map(({ r, gi }) => het321SorHtml(l, r, gi, false)).join('');
    const ures = l === 'penz' ? 'Nincs TP-vel jelölt ügyfél – a 10 perces füzetben jelölhető.' : 'Nincs TP-vel jelölt karrier-jelölt – a 2 órás füzetben jelölhető.';
    // ugyanaz a kompakt lista, mint a Sikerfüzet oldalsávjában
    return `<section class="card hv-k het-lista sav-321 s3-havi"><div class="hv-k-fej"><h3>${cim}</h3><span class="het-db">${lista.length} / ${HET_SOR[l]}</span></div>
        <div class="s3-fej">${f.html}</div>
        <div class="het-tbl-w"><table class="het-tbl eves het-ev"><thead><tr><th class="ev-month">Név</th><th class="ev-sh" style="--gc:#1f5fd0">Jegyzet</th><th class="ev-sh" style="--gc:#1f5fd0">Típus</th><th class="ev-sh" style="--gc:#1f5fd0">Eredmény</th></tr></thead><tbody>${sorok || `<tr><td colspan="4" class="hv-ures-sz" style="padding:14px 6px">${ures}</td></tr>`}</tbody></table></div></section>`;
}
function hetFejHtml(){
    const s = hetKezd(hetHo, hetIdx), kw = haviKW(s);
    const e = new Date(s); e.setDate(s.getDate() + 6);
    const ev = +hetKulcsResz(hetHo, hetIdx).slice(0, 4);
    // az év ISO-heteinek száma: december 28. mindig az utolsó hétre esik
    const evHetei = (() => { const t = new Date(ev, 11, 28); t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7)); return 1 + Math.floor(Math.round((t - new Date(t.getFullYear(), 0, 1)) / 86400000) / 7); })();
    const ho = d => HU_MONTHS_FULL[d.getMonth()].toLowerCase();
    const sav = Array.from({ length: evHetei }, (x, i) => `<i class="${i + 1 < kw ? 'mult' : i + 1 === kw ? 'most' : ''}"></i>`).join('');
    return `<div class="het-fej-k"><span class="het-fej-q">Q${Math.floor(hetHo.getMonth() / 3) + 1} ${hetHo.getFullYear()} · ${HU_MONTHS_FULL[hetHo.getMonth()]} · ${kw}. hét / ${evHetei}</span>
        <div class="het-fej-c"><button type="button" class="btn icon-btn" data-hetlep="-1" aria-label="Előző hét">‹</button><h2>KW ${kw}</h2><span>${ho(s)} ${s.getDate()}. – ${ho(e)} ${e.getDate()}.</span><button type="button" class="btn icon-btn" data-hetlep="1" aria-label="Következő hét">›</button></div>
        <div class="het-sav">${sav}</div>${(() => { const ck = tpHetCiklus(hetHo, hetIdx), most = tpCiklusKulcs(), d = (typeof PRV !== 'undefined' && PRV.tp_hetek) || null;
            return ck < most && (!d || d.ciklus !== ck) && e >= new Date(new Date().setHours(0, 0, 0, 0)) ? `<div class="het-lezart">🔒 Ez a hét csütörtök 12:00-kor lezárult – az ügyfelek és az eredmények elmentve, itt maradnak. Az új jelölések a következő héten látszanak <button type="button" class="hv-mini" data-hetlep="1">Következő hét ›</button></div>` : ''; })()}</div>`;
}
function renderHet(){
    const body = document.getElementById('haviBody'); if(!body) return;
    if(typeof PRV !== 'undefined' && !PRV.tp_hetek && typeof prvBetolt === 'function' && window.sfCurrentUser){ prvBetolt('tp_hetek').then(() => { if(haviNezet === 'het') renderHet(); }).catch(() => {}); }
    if(!hetHo){ const m = currentHaviWeek(); hetHo = new Date(m.monthDate.getFullYear(), m.monthDate.getMonth(), 1); hetIdx = m.weekIdx; }
    haviAnchor = new Date(hetHo); haviValHet = hetIdx;
    haviData = loadHavi(haviAnchor); haviWeekCount = haviWeekRanges(haviAnchor).length;
    document.getElementById('haviMonthLabel').textContent = `${haviAnchor.getFullYear()}. ${HU_MONTHS_FULL[haviAnchor.getMonth()]} · KW ${haviKW(hetKezd(hetHo, hetIdx))}`;
    body.innerHTML = `<div class="havi-layout hv-lay hv-lay-het"><div class="hl-left hv-het-fo"><section class="card hv-k het-fej">${hetFejHtml()}</section>
            <div class="het-ket">${hetListaHtml('penz', '3-2-1 · Saját PÉNZEM')}${hetListaHtml('karr', '3-2-1 · Saját KARRIEREM')}</div></div>
        </div>${hvNavNyit ? `<aside class="card hv-nav hv-nav-pop">${haviNavHtml()}</aside>` : ''}`;
    recomputeHavi();
    hetListaMagassag();
}
// az „Aktuális hét” listái a képernyő aljáig érnek, a további sorok a dobozon belül görgethetők
function hetListaMagassag(){
    const l = [...document.querySelectorAll('.hv-lay-het .het-lista .het-tbl-w')]; if(!l.length) return;
    const tel = matchMedia('(max-width:760px)').matches;
    l.forEach(w => { if(tel){ w.style.maxHeight = ''; w.style.overflowY = ''; return; }
        w.style.maxHeight = Math.max(220, window.innerHeight - (w.getBoundingClientRect().top + window.scrollY) - 28) + 'px'; w.style.overflowY = 'auto'; });
}
addEventListener('resize', () => { const hv = document.getElementById('page-havi'); if(hv && !hv.hidden && haviNezet === 'het') hetListaMagassag(); });
function hetNezetGomb(){
    const h2 = document.querySelector('#page-havi .cal-h2'); if(h2){ const t = [...h2.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim()); if(t) t.textContent = haviNezet === 'het' ? 'Heti terv' : 'Havi terv'; }
    document.querySelectorAll('#haviNezetSeg [data-hvnezet]').forEach(b => b.classList.toggle('active', b.dataset.hvnezet === haviNezet));
}
// A heti táblák a megszokott, hetenkénti kártyás formában (csukhatók). A Cél a havi
// képletből számolt (ahol a képletben van szám, csak olvasható), a Van írható, az
// üres Van mezőben a Sikerfüzetből számolt javaslat látszik.
// A Havi terv táblája az Éves terv stílusában: sorokban a hetek (+ összesen), oszloponként mutató (Cél · Van),
// a Van értéke a célhoz képest színeződik. A görgetett cél az aktuális hét Cél cellájában jelenik meg (↻ Görgetés).
// Havi képlet / Történelmi képlet csempéinek fejléce – az Éves terv tábla oszlopfejeinek stílusában
function hvKbFej(i){
    const m = HAVI_METRICS[i], nev = ({ 'Egység': 'ES', 'EL időpont': 'EL időp.', 'TA időpont': 'TA időp.', 'Tanácsadás': 'Tanácsad.', 'Lezárt ÜF': 'Lezárt', 'Ajánlások': 'Ajánlás', 'Kontaktus': 'Kontakt' })[m] || m;
    return `<span class="hv-kb-fej"><span class="hv-kb-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${HAVI_IKON[i]}</svg></span>${esc(nev)}<button type="button" class="hv-kb-info" data-hvinfo="${i}" aria-label="Mi számít bele?" title="Mi számít bele?">i</button></span>`;
}
// Mi számít bele az egyes mutatók Van értékébe (a csempék ⓘ gombja) – ugyanaz a szabály, mint a haviForrasok-ban
const HAVI_INFO = [
    ['Kontaktus', 'A hét telefonpartyján <b>elért ügyfelek</b>: a Heti terv Pénzem listájában <b>✓ lebeszélve</b> vagy <b>✕ nem sikerült</b> jelölésű sorok. A „– még nincs eredmény” nem számít.',
        'A TP-ciklus csütörtök 12:00-tól csütörtök 12:00-ig tart: a hét előtti péntek–szombati hívások ehhez a héthez tartoznak (pl. KW49-hez a 11.27–28-i hívások).',
        'Ha egy lebeszélt időpont nem található a naptárban, a „Számok felvitele” ⚠-tel jelzi.'],
    ['EL időpont', '<b>Minden erre a hétre szóló Elemzés (E)</b> esemény a saját naptáradban – a megtörtént (✅), a jelöletlen és az elmaradt (❌) is, hiszen időpont volt.',
        'A munkatársak megosztott naptárai nem számítanak. Az esemény címében szerepelnie kell az (E) típusnak.'],
    ['Elemzés', 'Csak a <b>✅-val megtörténtnek jelölt</b>, már elmúlt Elemzés (E) események a héten.',
        'A jelöletlen és a ❌ elmaradt esemény csak EL időpontnak számít. Utólag pipáltál? Nyomd meg a hét „Számok felvitele” gombját.'],
    ['TA időpont', '<b>Minden erre a hétre szóló Tanácsadás (TA)</b> esemény a saját naptáradban – a megtörtént, a jelöletlen és az elmaradt is.'],
    ['Tanácsadás', 'Csak a <b>✅-val megtörténtnek jelölt</b>, már elmúlt Tanácsadás (TA) események a héten. A jelöletlen és a ❌ csak TA időpont.'],
    ['Lezárt', 'A héten <b>Lezárt – Ügyfél</b> státuszba tett ügyfelek, ha:',
        '• <b>kötött</b> (az Egység mező nagyobb mint 0) – Elemzés/TA után, vagy Szervizre visszanyitva és újra lezárva;',
        '• vagy <b>Szerviz után 0 egységgel</b> zártad, de a Szervizre nyitás óta <b>legalább 2 ajánlást</b> vettél fel tőle (Ajánló személy = ő).',
        'A Lezárt – Nem ügyfél nem számít. Minden lezárás külön számít: ha egy ügyfelet Szervizre nyitsz és újra lezársz, az új lezárás az új hetén jelenik meg, a korábbi a régin marad.'],
    ['ES', 'A héten lezárt ügyfelek <b>Egység</b> mezője a lezáráskor.',
        'Szerviz utáni kötésnél írd át az Egység mezőt az új kötés egységére – a korábbi lezárás egysége a visszanyitáskor elmentődik, nem vész el.',
        'Ha egy lezárt ügyfélnél üres az Egység, a „Számok felvitele” ⚠-tel jelzi.'],
    ['Ajánlás', 'A héten a 10 percesbe felvett <b>új ügyfelek, akiknél ki van töltve az Ajánló személy</b>. A munkatárs-jelöltek (2 órás füzet) nem számítanak.'],
];
function haviInfoNyit(btn){
    document.querySelectorAll('.hv-info-pop').forEach(x => x.remove());
    const i = +btn.dataset.hvinfo, inf = HAVI_INFO[i]; if(!inf) return;
    const pop = document.createElement('div'); pop.className = 'hv-info-pop'; pop.setAttribute('role', 'dialog');
    pop.innerHTML = `<b class="hv-info-c">${esc(inf[0])} – mi számít bele?</b>${inf.slice(1).map(t => `<p>${t}</p>`).join('')}
        <p class="hv-info-m">A számokat a heti táblában a hét „Számok felvitele” gombja írja be; ott tételesen látod, mi számított bele és mi nem.</p>`;
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.top = (r.bottom + window.scrollY + 6) + 'px';
    pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + window.scrollX + 'px';
}
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-hvinfo]');
    if(b){ e.preventDefault(); e.stopPropagation(); const nyitott = document.querySelector('.hv-info-pop'); if(nyitott && nyitott.dataset.i === b.dataset.hvinfo){ nyitott.remove(); return; } haviInfoNyit(b); const p = document.querySelector('.hv-info-pop'); if(p) p.dataset.i = b.dataset.hvinfo; return; }
    if(!(e.target.closest && e.target.closest('.hv-info-pop'))) document.querySelectorAll('.hv-info-pop').forEach(x => x.remove());
}, true);
document.addEventListener('keydown', e => { if(e.key === 'Escape') document.querySelectorAll('.hv-info-pop').forEach(x => x.remove()); });
const HAVI_IKON = ['<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/>',
    '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M9 15l2 2 4-4"/>',
    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3 3-5 6-5"/><path d="M18 8v6M15 11h6"/>'];
// összecsukott hetek (havi terv), böngészőnként megjegyezve
const haviCsuk = (() => { try { return new Set(JSON.parse(localStorage.getItem('sf_hv_csuk') || '[]')); } catch(_) { return new Set(); } })();
function haviCsukKulcs(w){ return `${haviAnchor.getFullYear()}-${haviAnchor.getMonth()}-${w}`; }
function haviTablaHtml(ranges, weekStartOf, cwIdx){
    const n = ranges.length, C = '#1f5fd0', alt = i => i % 2 ? ' ev-alt' : '';
    const ik = p => `<svg viewBox="0 0 24 24" fill="none" stroke="${C}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const nev = m => ({ 'Egység': 'ES', 'EL időpont': 'EL időp.', 'TA időpont': 'TA időp.', 'Tanácsadás': 'Tanácsad.', 'Lezárt ÜF': 'Lezárt', 'Ajánlások': 'Ajánlás', 'Kontaktus': 'Kontakt' })[m] || m;
    let h1 = `<tr><th class="ev-month">Hét</th>${HAVI_METRICS.map((m, i) => `<th class="ev-grp${alt(i)}" style="--gc:${C}"><span class="ev-grp-in"><span class="ev-grp-ic">${ik(HAVI_IKON[i])}</span>${esc(nev(m))}</span></th>`).join('')}<th class="ev-grp hv-szv-h" style="--gc:#b7791f">Szerviz</th></tr>`;
    let sorok = '';
    for(let w = 0; w < n; w++){
        const cur = w === cwIdx, wk = haviData.weeks[w], hF = haviForrasok(haviAnchor, w), auto = hF.ki, hHiany = hF.hiany.length;
        const ures = auto.some((v, i) => v && String((i < 8 ? wk.van[i] : wk.szv) ?? '').trim() === '');
        // görgetés: az aktuális héten (a 2. héttől) mindig látszik, nem kell gombbal bekapcsolni
        const gorg = w >= 1 && cur; if(gorg) haviGorgNyit.add(w);
        // a hét saját fejléce (mint régen): név, KW, dátum, Aktuális jelölés és a hét gombjai
        const csuk = haviCsuk.has(haviCsukKulcs(w)), rejt = csuk ? ' hv-rejt' : '';
        if(w > 0) sorok += `<tr class="hv-het-koz" aria-hidden="true"><td colspan="${HAVI_METRICS.length + 2}"></td></tr>`;
        sorok += `<tr class="hv-het-fejsor${cur ? ' cur' : ''}${csuk ? ' csuk' : ''}" data-hvcsuk="${w}"><td colspan="${HAVI_METRICS.length + 2}"><div class="hv-het-fej"><span class="hv-csuk-ny">▾</span><b>${w + 1}. hét</b><span class="hv-kw">KW ${haviWeekKW(haviAnchor, w)}</span><span>${esc(ranges[w])}</span>
                <span class="hv-het-fej-g">${weekStartOf(w) <= new Date() ? `<button type="button" class="hv-mini${ures ? ' on' : ''}" data-hvauto="${w}"${hHiany ? ` data-figy="${hHiany}"` : ''} title="${hHiany ? `⚠ ${hHiany} lebeszélt időpont nem látszik a naptárban. ` : ''}A hét Van mezőit a Sikerfüzetből számolt értékekre állítja – a már kitöltötteket is (pl. ha utólag pipáltál be egy eseményt). Előtte megmutatja, mi változik.">${hHiany ? `⚠ ${hHiany} · ` : ''}Számok felvitele</button>` : ''}${cur ? '<span class="ev-most-c">Aktuális</span>' : ''}</span></div></td></tr>`;
        // Cél és Van egymás alatt: egy hét = két sor, metrikánként egy oszlop
        sorok += `<tr class="hv-het-sor hv-sor-cel${cur ? ' ev-most' : ''}${rejt}"><td class="ev-month"><span class="hv-het-kis">Cél</span></td>`
            + HAVI_METRICS.map((m, i) => { const szamolt = String(haviData.formula[i] ?? '').trim() !== '';
                return `<td class="ev-td-e${alt(i)}"><input type="text" inputmode="numeric" data-hw="${w}" data-hrow="cel" data-hm="${i}" value="${esc(wk.cel[i])}" placeholder="–"${szamolt ? ' readonly class="hcel-szamolt" title="A havi képletből számolva"' : ''}>${gorg ? `<span class="hgor" id="hgor-${w}-${i}"></span>` : ''}</td>`; }).join('')
            + `<td class="hv-szv-c hv-szv-ures"></td></tr>`;
        sorok += `<tr class="hv-het-sor hv-sor-van${cur ? ' ev-most' : ''}${rejt}"><td class="ev-month"><span class="hv-het-kis">Van</span></td>`
            + HAVI_METRICS.map((m, i) => `<td class="ev-td-e${alt(i)}" id="hvvan-${w}-${i}"><input type="text" inputmode="numeric" class="ev-val" data-hw="${w}" data-hrow="van" data-hm="${i}" value="${esc(wk.van[i])}" placeholder="–"${haviAutoHint(auto[i], i)}></td>`).join('')
            + `<td class="hv-szv-c"><input type="text" inputmode="numeric" data-hszv="${w}" value="${esc(wk.szv)}" placeholder="–"${haviAutoHint(auto[8], 8)}></td></tr>`;
    }
    sorok += `<tr class="hv-het-koz" aria-hidden="true"><td colspan="${HAVI_METRICS.length + 2}"></td></tr>`;
    sorok += `<tr class="ev-tot hv-tot-b"><td class="ev-month">Összesen <span class="hv-info" title="A Van a célhoz képest színeződik: zöld = megvan, sárga = 80% felett, piros = alatta. Dőlt szám = a Sikerfüzetből számolt javaslat (Enterrel kerül be).">ⓘ</span></td>${HAVI_METRICS.map((m, i) => `<td class="ev-td-e${alt(i)}" id="hvtotvan-${i}"><span class="ev-val" id="htotvan-${i}"></span><span class="hv-tot-per"> / <span id="htotcel-${i}"></span></span></td>`).join('')}<td class="hv-szv-c"><span id="htotszv"></span></td></tr>`;
    return `<div class="hv-ev-w"><table class="eves hv-ev"><thead>${h1}</thead><tbody>${sorok}</tbody></table></div>
`;
}
// Teljesítés szerinti árnyalat (Van / Cél): halványtól a telt kékig, 100%-tól a legsötétebb.
function haviArnyal(td, van, cel){
    if(!td) return;
    // Éves stílus: a Van értéke színeződik a célhoz képest (zöld ≥ 100%, sárga ≥ 80%, piros alatta)
    if(td.id && /^hv(tot)?van-/.test(td.id)){
        const el = td.querySelector('.ev-val'); if(!el) return;
        const cls = (van == null) ? '' : evesDiffClass(cel, van);
        el.classList.remove('pos', 'warn', 'neg'); if(cls) el.classList.add(cls); return;
    }
    if(!cel){ td.style.removeProperty('--hv-a'); td.classList.add('hv-nincs'); return; }
    td.classList.remove('hv-nincs');
    const p = Math.max(0, Math.min(1, van / cel));
    td.style.setProperty('--hv-a', (0.06 + p * 0.34).toFixed(3));
}

// Helyi (localStorage) adatból azonnal renderel, majd a felhőből esetlegesen
// frissebb adatot kér – "ránézés" váltásnál is ez fut le, a megtekintett uid-dal.
let haviCloudReqId = 0;
function renderHavi(){
    renderHaviBody();
    refreshHaviFromCloud();
}
async function refreshHaviFromCloud(){
    if(!(window.sfIsConfigured && typeof window.sfGetHaviTerv === 'function')) return;
    const reqId = ++haviCloudReqId;
    const anchorAtRequest = haviAnchor;
    const uidAtRequest = haviViewedUid();
    const key = haviKey(anchorAtRequest);
    const cloudKey = key.replace(/^sf_havi_/, '');
    try {
        const remote = await window.sfGetHaviTerv(cloudKey);
        if(!remote) return;
        // Ha közben másik hónapra/emberre váltottak, ez a válasz már elavult.
        if(reqId !== haviCloudReqId) return;
        if(haviViewedUid() !== uidAtRequest) return;
        if(anchorAtRequest.getFullYear()!==haviAnchor.getFullYear() || anchorAtRequest.getMonth()!==haviAnchor.getMonth()) return;
        store.save(key, remote);
        renderHaviBody();
    } catch(e){ console.warn('Havi terv frissítése a felhőből sikertelen:', e); }
}
function recomputeHaviClients(){
    const el=document.getElementById('haviClientTotal'); if(!el) return;
    let sum=0; (haviData.clients||[]).forEach(c=>sum+=haviNum(c.units));
    el.textContent=sum+' EH';
}
// ===== Görgetés: a hét „↻ Görgetés” gombja az előző hetek tényleges (Van) számaival újraszámolja,
// mennyi kell ezen a héten, hogy a havi terv tartható legyen (a hiány a hátralévő hetekre oszlik).
let haviGorgNyit = new Set(), haviGorgHo = '';
function haviGorgHet(w){
    const n = haviWeekCount, mar = n - w;
    return HAVI_METRICS.map((m, i) => {
        let cel = 0, eddig = 0;
        for(let x = 0; x < n; x++){ cel += haviNum(haviData.weeks[x].cel[i]); if(x < w) eddig += haviNum(haviData.weeks[x].van[i]); }
        return cel ? haviNum(haviCelOszt(Math.max(0, cel - eddig), mar, 0)) : null;
    });
}
function haviGorgRajz(){
    haviGorgNyit.forEach(w => {
        if(w >= haviWeekCount) return;
        const g = haviGorgHet(w);
        g.forEach((v, i) => {
            const el = document.getElementById(`hgor-${w}-${i}`); if(!el) return;
            const c = haviNum(haviData.weeks[w].cel[i]);
            el.textContent = v === null ? '' : v;
            el.className = 'hgor' + (v === null ? '' : v > c ? ' fel' : v < c ? ' le' : '');
            el.title = v === null ? '' : `Eredeti heti cél: ${c} · az előző hetek után: ${v}`;
        });
    });
}
document.getElementById('haviBody').addEventListener('click', e => {
    const g = e.target.closest('[data-hvgorg]'); if(!g) return;
    e.stopPropagation();
    const w = +g.dataset.hvgorg; haviGorgNyit.has(w) ? haviGorgNyit.delete(w) : haviGorgNyit.add(w);
    haviTablaFrissit();
}, true);
function recomputeHavi(){
    let egyVan=0, weeksWithData=0;
    for(let i=0;i<8;i++){
        let tc=0, tv=0;
        for(let w=0;w<haviWeekCount;w++){
            const c=haviNum(haviData.weeks[w].cel[i]), v=haviNum(haviData.weeks[w].van[i]);
            tc+=c; tv+=v;
            const d=v-c, el=document.getElementById(`hdiff-${w}-${i}`);
            if(el){ el.textContent=(d>0?'+':'')+d; el.className='havi-diff '+(d<0?'neg':'pos'); }
            haviArnyal(document.getElementById(`hvvan-${w}-${i}`), String(haviData.weeks[w].van[i] ?? '').trim() === '' ? null : v, c);
        }
        const dc=document.getElementById(`htotcel-${i}`); if(dc) dc.textContent=tc;
        const dv=document.getElementById(`htotvan-${i}`); if(dv) dv.textContent=tv;
        const dd=document.getElementById(`htotdiff-${i}`); if(dd){ const d=tv-tc; dd.textContent=(d>0?'+':'')+d; dd.className='havi-diff '+(d<0?'neg':'pos'); }
        haviArnyal(document.getElementById(`hvtotvan-${i}`), tv, tc);
    }
    for(let w=0;w<haviWeekCount;w++){ egyVan+=haviNum(haviData.weeks[w].van[6]); if(haviData.weeks[w].van.some(x=>haviNum(x)>0)) weeksWithData++; }
    try { haviGorgRajz(); } catch(e){ console.warn(e); }
    let szv=0; for(let w=0;w<haviWeekCount;w++) szv+=haviNum(haviData.weeks[w].szv);
    const szvEl=document.getElementById('htotszv'); if(szvEl) szvEl.textContent=szv;
    // Havi cél teljesítése (Egység VAN / Célom ES-ben)
    const celES=haviNum(haviData.celES);
    const pct=celES?Math.min(100,Math.round(egyVan/celES*100)):0;
    const pctEl=document.getElementById('hcelPct'); if(pctEl) pctEl.textContent=pct+'%';
    const barEl=document.getElementById('hcelBar'); if(barEl) barEl.style.width=pct+'%';
    const fracEl=document.getElementById('hcelFrac'); if(fracEl) fracEl.textContent=`${weeksWithData} / ${haviWeekCount} hét teljesítve`;
    // Aktuális teljesítmény (az aktuális hét)
    const cw=haviData.weeks[haviCurWeek]||{cel:[],van:[]};
    for(let i=0;i<8;i++){
        const c=haviNum(cw.cel[i]), v=haviNum(cw.van[i]);
        const p=c?Math.min(100,Math.round(v/c*100)):0;
        const fr=document.getElementById(`hact-frac-${i}`); if(fr) fr.textContent=`${v} / ${c}`;
        const bb=document.getElementById(`hact-bar-${i}`); if(bb) bb.style.width=p+'%';
        const pp=document.getElementById(`hact-pct-${i}`); if(pp) pp.textContent=p+'%';
    }
}
document.getElementById('haviBody').addEventListener('input', e=>{
    const t=e.target;
    if(t.dataset.hf!==undefined){
        const f=t.dataset.hf;
        haviData[f] = f==='celPenz' ? haviPenzMezo(t) : t.value;
        const rate=haviRate();
        if(f==='celES' && rate>0){ haviData.celPenz=String(Math.round(haviNum(t.value)*rate)); const pe=document.querySelector('#haviBody [data-hf="celPenz"]'); if(pe) pe.value=haviPenzFmt(haviData.celPenz); }
        else if(f==='celPenz' && rate>0){ haviData.celES=Math.round(haviNum(haviData.celPenz)/rate); const ee=document.querySelector('#haviBody [data-hf="celES"]'); if(ee) ee.value=haviData.celES; }
        else if(f==='rang' && rate>0){ haviData.celPenz=String(Math.round(haviNum(haviData.celES)*rate)); const pe=document.querySelector('#haviBody [data-hf="celPenz"]'); if(pe) pe.value=haviPenzFmt(haviData.celPenz); }
        saveHavi(); return;
    }
    if(t.id==='haviNote'){ haviData.note=t.value; saveHavi(); return; }
    if(t.dataset.hszv!==undefined){ haviData.weeks[+t.dataset.hszv].szv=t.value; saveHavi(); recomputeHavi(); return; }
    if(t.dataset.hformula!==undefined){ haviData.formula[+t.dataset.hformula]=t.value; haviCelOsztas(haviData, haviAnchor); saveHavi(); haviTablaFrissit(); updateHaviEgysegCard(); renderPlan(); return; }
    if(t.dataset.hw!==undefined){ haviData.weeks[+t.dataset.hw][t.dataset.hrow][+t.dataset.hm]=t.value; saveHavi(); recomputeHavi(); updateHaviEgysegCard(); renderPlan(); return; }
    if(t.dataset.cl!==undefined){ haviData.clients[+t.dataset.cl][t.dataset.clf]=t.value; saveHavi(); recomputeHaviClients(); return; }
});
// Üres "Lezárt ÜF" mezőben Enter → a számolt érték beírása. Szándékos, hogy
// kézzel kell megerősíteni: a hét közben még változhat, és a füzet a tiéd.
document.getElementById('haviBody').addEventListener('keydown', e=>{
    const t=e.target;
    if(e.key!=='Enter' || t.dataset.hauto===undefined || t.value.trim()!=='') return;
    e.preventDefault();
    t.value = t.dataset.hauto;
    if(t.dataset.hszv!==undefined) haviData.weeks[+t.dataset.hszv].szv = t.value;
    else haviData.weeks[+t.dataset.hw][t.dataset.hrow][+t.dataset.hm] = t.value;
    saveHavi(); recomputeHavi(); updateHaviEgysegCard(); renderPlan();
});
document.getElementById('haviNezetSeg').addEventListener('click', e=>{
    const b=e.target.closest('[data-hvnezet]'); if(!b || b.dataset.hvnezet===haviNezet) return;
    if(b.dataset.hvnezet==='eves'){ sfBelsoLap('eves', 'havi'); return; }
    if(b.dataset.hvnezet==='het'){ const m=currentHaviWeek(); const most=m.monthDate.getFullYear()===haviAnchor.getFullYear() && m.monthDate.getMonth()===haviAnchor.getMonth();
        window.sfHetMutat(haviAnchor, haviValHet!=null ? haviValHet : most ? m.weekIdx : 0); }
    else { haviNezet='ho'; renderHavi(); }
});
// Aktuális hét: a 3-2-1 mezői a nyilvántartás rekordján mentődnek (mint az eredmény a kezdőlapon).
function het321Ment(gi){ store.save('sf_registry', registry); persistReg(gi); renderMoney(); renderCareer(); }
document.getElementById('haviBody').addEventListener('input', e=>{
    if(haviNezet!=='het') return;
    const t=e.target.closest('[data-h321]'); if(!t) return;
    const [l, gi, f]=t.dataset.h321.split(':'); const r=registry[+gi]; if(!r) return;
    r[HET_MEZO[l][f]]=t.value; if(t.classList.contains('h321-cel') || t.classList.contains('s3-tip')) t.dataset.v=t.value;
    clearTimeout(window.__h321T); window.__h321T=setTimeout(()=>het321Ment(+gi), t.tagName==='SELECT' ? 0 : 600);
});
document.getElementById('haviBody').addEventListener('click', e=>{
    if(haviNezet!=='het') return;
    const lep=e.target.closest('[data-hetlep]'); if(lep){ hetLep(+lep.dataset.hetlep); return; }
    const rb=e.target.closest('[data-h321r]');
    if(rb){ const [l, gi, v]=rb.dataset.h321r.split(':'); const r=registry[+gi]; if(!r) return; r[HET_MEZO[l].e]=v; het321Ment(+gi); renderHavi(); return; }
    const sz=e.target.closest('[data-s3sz]');
    if(sz){ const [l, k]=sz.dataset.s3sz.split(':'); sav321Szuro[l]=k; renderHavi(); renderMoney(); renderCareer(); return; }
    const nv=e.target.closest('.s3-n');
    if(nv && !e.target.closest('input, select, a, button')){ const tr=nv.closest('tr[data-regidx]'); if(tr && typeof ugyModalNyit === 'function') ugyModalNyit(+tr.dataset.regidx); return; }
    const ee=e.target.closest('[data-h321e]');
    if(ee){ const [l, gi]=ee.dataset.h321e.split(':'); const r=registry[+gi]; if(!r) return; const k=HET_MEZO[l].e;
        r[k]=cycleRes(r[k]||'pending'); ee.innerHTML=resBadge(r[k]); het321Ment(+gi); return; }
});
document.getElementById('haviBody').addEventListener('change', e=>{
    const q=e.target.closest('[data-hvnegyed]');
    if(q){ const [y, n]=q.value.split('-').map(Number); hvNegyed={ y, q:n }; const nav=document.querySelector('#haviBody .hv-nav'); if(nav) nav.innerHTML=haviNavHtml(); }
});
document.getElementById('haviBody').addEventListener('click', e=>{
    if(e.target.closest('[data-hvrogzit]')){
        const d=new Date(); haviData.rogzitve=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        saveHavi(); renderHaviBody(); return;
    }
    const au=e.target.closest('[data-hvauto]');
    if(au){ e.stopPropagation(); haviSzamokFelvitele(+au.dataset.hvauto); haviTablaFrissit(); return; }
    if(e.target.closest('[data-hvszerk]')){ haviData.rogzitve=''; saveHavi(); renderHaviBody(); return; }
    const tm=e.target.closest('[data-hvtm]');

    const ho=e.target.closest('[data-hvho]');
    if(ho){ const [y, m]=ho.dataset.hvho.split('-').map(Number); haviAnchor=new Date(y, m, 1); haviValHet=null; haviNezet='ho'; hvNavNyit=false; renderHavi(); window.scrollTo({ top:0, behavior:'smooth' }); return; }
    const het=e.target.closest('[data-hvhet]');
    if(het){
        const [y, m, w]=het.dataset.hvhet.split('-').map(Number);
        hvNavNyit = false;
        if(typeof window.sfHetMutat === 'function'){ window.sfHetMutat(new Date(y, m, 1), w); return; }
        haviAnchor=new Date(y, m, 1); haviValHet=w; renderHavi();
        const sor=document.querySelectorAll('#haviTabla tr.hv-cel')[w];
        if(sor){ sor.scrollIntoView({ block:'center', behavior:'smooth' }); sor.classList.add('hv-villan'); setTimeout(()=>sor.classList.remove('hv-villan'), 1600); }
        return;
    }
    const ejB=e.target.closest('[data-ejnyit]');
    if(ejB){ ejIndit(haviAnchor); return; }
    if(e.target.closest('[data-ejinfo]')){ ejInfo(); return; }
    const formToggle=e.target.closest('[data-hform-toggle]');
    if(formToggle){ formToggle.closest('.havi-formcard').classList.toggle('collapsed'); return; }
    const wkToggle=e.target.closest('[data-wk-toggle]');
    if(wkToggle){ wkToggle.closest('.hweek-block').classList.toggle('collapsed'); return; }
    const del=e.target.closest('[data-cldel]');
    const add=e.target.closest('#haviClientAdd');
    if(del){ haviData.clients.splice(+del.dataset.cldel,1); saveHavi(); renderHavi(); return; }
    if(add){ if(!Array.isArray(haviData.clients)) haviData.clients=[]; haviData.clients.push({name:'',units:''}); saveHavi(); renderHavi(); return; }
});
// Hónapváltáskor a navigátor a hónap negyedévére áll.
document.getElementById('haviPrev').addEventListener('click', ()=>{ haviAnchor=new Date(haviAnchor.getFullYear(), haviAnchor.getMonth()-1, 1); hvNegyed=null; haviValHet=null; haviNezet='ho'; renderHavi(); });
document.getElementById('haviNext').addEventListener('click', ()=>{ haviAnchor=new Date(haviAnchor.getFullYear(), haviAnchor.getMonth()+1, 1); hvNegyed=null; haviValHet=null; haviNezet='ho'; renderHavi(); });
document.getElementById('haviToday').addEventListener('click', ()=>{ const m=currentHaviWeek(); haviAnchor=new Date(m.monthDate); hvNegyed=null; haviValHet=null; haviNezet='ho'; renderHavi(); });

// ===== ÉVES TERV =====
const EVES_GROUP_COLOR = '#1f5fd0';
const EVES_GROUPS = [
    {key:'csapat',    label:'Csapat összesen', color:EVES_GROUP_COLOR, icon:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'},
    {key:'dircsapat', label:'dir. Csapat',     color:EVES_GROUP_COLOR, icon:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>'},
    {key:'sajat',     label:'Saját',           color:EVES_GROUP_COLOR, icon:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'},
    {key:'gst',       label:'dir. GST',        color:EVES_GROUP_COLOR, icon:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'},
    {key:'rep2',      label:'dir. Rep 2',      color:EVES_GROUP_COLOR, icon:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'},
    {key:'mt',        label:'dir. MT',         color:EVES_GROUP_COLOR, icon:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3 3-5 6-5"/><path d="M18 8v6M15 11h6"/>'},
    {key:'mtcsapat',  label:'MT dir. Csapat',  color:EVES_GROUP_COLOR, icon:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>'},
];
const EVES_MONTHS = ['Jan.','Feb.','Már.','Ápr.','Máj.','Jún.','Júl.','Aug.','Szept.','Okt.','Nov.','Dec.'];
const evCsuk = (() => { try { return new Set(JSON.parse(localStorage.getItem('sf_ev_csuk') || '[]')); } catch(_) { return new Set(); } })();
const EVES_QUARTERS = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]];
let evesAnchor = new Date().getFullYear();
let evesData = null;
function evesViewedUid(){ return window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid) || 'local'; }
function evesKey(y){ return `sf_eves_${evesViewedUid()}_${y}`; }
function blankEves(){ return { months: Array.from({length:12}, ()=>{ const o={}; EVES_GROUPS.forEach(g=>o[g.key]={t:'',e:''}); return o; }) }; }
function loadEves(y){
    const raw = store.load(evesKey(y), null);
    const b = blankEves();
    if(raw && Array.isArray(raw.months)) for(let m=0;m<12 && m<raw.months.length;m++){ EVES_GROUPS.forEach(g=>{ const c=(raw.months[m]||{})[g.key]||{}; b.months[m][g.key]={t:c.t||'',e:c.e||''}; }); }
    return b;
}
let evesSaveTimer = null;
function saveEves(){
    const key = evesKey(evesAnchor);
    store.save(key, evesData);
    if(window.sfIsConfigured && typeof window.sfSaveEvesTerv === 'function'){
        clearTimeout(evesSaveTimer);
        const cloudKey = key.replace(/^sf_eves_/, '');
        const snapshot = JSON.parse(JSON.stringify(evesData));
        evesSaveTimer = setTimeout(()=>{
            window.sfSaveEvesTerv(cloudKey, snapshot).catch(e=>console.warn('Éves terv mentése a felhőbe sikertelen:', e));
        }, 800);
    }
}
function renderEvesBody(){
    const body=document.getElementById('evesBody'); if(!body) return;
    evesData=loadEves(evesAnchor);
    document.getElementById('evesYearLabel').textContent = evesAnchor + '.';
    const evIc=(p,c)=>`<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    // Kategóriánként (Terv+Elért) egy "ev-alt" osztály felváltva emeli ki, melyik
    // 2 oszlop tartozik egy címke alá – lásd a CSS-t.
    const altCls = gi => gi%2 ? ' ev-alt' : '';
    let h1 = `<tr><th rowspan="2" class="ev-month">Hónap</th>` + EVES_GROUPS.map((g,gi)=>`<th colspan="2" class="ev-grp${altCls(gi)}" style="--gc:${g.color};"><span class="ev-grp-in"><span class="ev-grp-ic">${evIc(g.icon,g.color)}</span>${g.label}</span></th>`).join('') + `</tr>`;
    let h2 = `<tr>` + EVES_GROUPS.map((g,gi)=>`<th class="ev-sh ev-sh-t${altCls(gi)}" style="--gc:${g.color};">Terv</th><th class="ev-sh ev-sh-e${altCls(gi)}" style="--gc:${g.color};">Elért</th>`).join('') + `</tr>`;
    const cell=(m,g,gi)=>`<td class="ev-td-t${altCls(gi)}"><input type="text" inputmode="numeric" data-em="${m}" data-eg="${g}" data-ef="t" placeholder="–" value="${esc(evesData.months[m][g].t)}"></td><td class="ev-td-e${altCls(gi)}"><input type="text" inputmode="numeric" class="ev-val" id="eve-${m}-${g}" data-em="${m}" data-eg="${g}" data-ef="e" placeholder="–" value="${esc(evesData.months[m][g].e)}"></td>`;
    const comp=(id,gi)=>`<td class="ev-td-t${altCls(gi)}"><span id="${id}-t"></span></td><td class="ev-td-e${altCls(gi)}"><span class="ev-val" id="${id}-e"></span></td>`;
    let rows='';
    const ncol = EVES_GROUPS.length * 2 + 1, QN = ['jan. – márc.', 'ápr. – jún.', 'júl. – szept.', 'okt. – dec.'];
    const most = new Date(), mostM = most.getFullYear() === evesAnchor ? most.getMonth() : -1, mostQ = mostM >= 0 ? Math.floor(mostM / 3) : -1;
    EVES_QUARTERS.forEach((q,qi)=>{
        const csuk = evCsuk.has(`${evesAnchor}-${qi}`), cur = qi === mostQ, rejt = csuk ? ' ev-rejt' : '';
        if(qi > 0) rows+=`<tr class="ev-koz" aria-hidden="true"><td colspan="${ncol}"></td></tr>`;
        rows+=`<tr class="ev-qfej${cur ? ' cur' : ''}${csuk ? ' csuk' : ''}" data-evcsuk="${qi}"><td colspan="${ncol}"><div class="ev-qfej-in"><span class="hv-csuk-ny">▾</span><b>${qi + 1}. negyedév</b><span class="hv-kw">Q${qi + 1}</span><span class="ev-qfej-d">${QN[qi]}</span>${cur ? '<span class="ev-most-c ev-q-akt">Aktuális</span>' : ''}</div></td></tr>`;
        q.forEach(m=>{ rows+=`<tr class="ev-qsor${m === mostM ? ' ev-most' : ''}${rejt}${cur ? ' qcur' : ''}"><td class="ev-month">${EVES_MONTHS[m]}${m === mostM ? ' <span class="ev-most-c">Most</span>' : ''}</td>`+EVES_GROUPS.map((g,gi)=>cell(m,g.key,gi)).join('')+`</tr>`; });
        rows+=`<tr class="ev-sub${cur ? ' qcur' : ''}"><td class="ev-month">Negyedév</td>`+EVES_GROUPS.map((g,gi)=>comp(`evq-${qi}-${g.key}`,gi)).join('')+`</tr>`;
    });
    rows+=`<tr class="ev-koz" aria-hidden="true"><td colspan="${ncol}"></td></tr>`;
    rows+=`<tr class="ev-tot"><td class="ev-month">Összesen</td>`+EVES_GROUPS.map((g,gi)=>comp(`evtot-${g.key}`,gi)).join('')+`</tr>`;
    body.innerHTML=`<table class="eves"><thead>${h1}${h2}</thead><tbody>${rows}</tbody></table>${evesMobHtml()}`;
    recomputeEves();
}
// ---- Telefonon: csapat-választó chipek + negyedévenként összecsukható kártyák (havonta Terv · Elért · sáv) ----
let evesMobCsop = store.load('sf_eves_mob', 'sajat');
function evesMobHtml(){
    const g = EVES_GROUPS.find(x => x.key === evesMobCsop) || EVES_GROUPS[2];
    const most = new Date(), mostM = most.getFullYear() === evesAnchor ? most.getMonth() : -1, mostQ = mostM >= 0 ? Math.floor(mostM / 3) : 0;
    const QN = ['jan. – márc.', 'ápr. – jún.', 'júl. – szept.', 'okt. – dec.'];
    return `<div class="ev-mob"><div class="ev-mob-chipek">${EVES_GROUPS.map(x => `<button type="button" class="sb-chip ${x.key === g.key ? 'on' : ''}" data-evmcsop="${x.key}">${esc(x.label)}</button>`).join('')}</div>
        ${EVES_QUARTERS.map((q, qi) => `<details class="card ev-q"${qi === mostQ ? ' open' : ''}><summary><span class="t"><b>Q${qi + 1}</b><em>${QN[qi]}</em></span>
            <span class="ev-q-ossz"><b id="evm-q${qi}-e">–</b> / <span id="evm-q${qi}-t">–</span></span><span class="ev-q-sav"><i id="evm-q${qi}-bar"></i></span></summary>
            ${q.map(m => `<div class="ev-m-sor${m === mostM ? ' most' : ''}"><span class="n">${EVES_MONTHS[m]}${m === mostM ? '<em>most</em>' : ''}</span>
                <label><small>Terv</small><input type="text" inputmode="numeric" placeholder="–" data-em="${m}" data-eg="${g.key}" data-ef="t" value="${esc(evesData.months[m][g.key].t)}"></label>
                <label><small>Elért</small><input type="text" inputmode="numeric" placeholder="–" data-em="${m}" data-eg="${g.key}" data-ef="e" value="${esc(evesData.months[m][g.key].e)}"></label>
                <span class="ev-m-sav"><i id="evm-${m}-bar"></i></span><b class="ev-m-pct" id="evm-${m}-pct">–</b></div>`).join('')}</details>`).join('')}
        <div class="card ev-q ev-q-ev"><span class="t"><b>${evesAnchor}</b><em>összesen</em></span><span class="ev-q-ossz"><b id="evm-tot-e">–</b> / <span id="evm-tot-t">–</span></span><span class="ev-q-sav"><i id="evm-tot-bar"></i></span></div></div>`;
}
function evesMobFrissit(){
    const g = evesMobCsop, N = v => haviNum(v), szin = (t, e) => { const c = evesDiffClass(t, e); return c === 'pos' ? '#16a34a' : c === 'warn' ? '#eab308' : c === 'neg' ? '#ef4444' : '#cbd5e1'; };
    const sav = (id, t, e) => { const el = document.getElementById(id); if(el){ el.style.width = (t > 0 ? Math.min(100, e / t * 100) : 0) + '%'; el.style.background = szin(t, e); } };
    let tt = 0, te = 0;
    EVES_QUARTERS.forEach((q, qi) => { let qt = 0, qe = 0;
        q.forEach(m => { const t = N(evesData.months[m][g].t), e = N(evesData.months[m][g].e); qt += t; qe += e; sav(`evm-${m}-bar`, t, e);
            const p = document.getElementById(`evm-${m}-pct`); if(p) p.textContent = t > 0 ? Math.round(e / t * 100) + '%' : '–'; });
        tt += qt; te += qe;
        const a = document.getElementById(`evm-q${qi}-e`), b = document.getElementById(`evm-q${qi}-t`); if(a) a.textContent = qe || '–'; if(b) b.textContent = qt || '–'; sav(`evm-q${qi}-bar`, qt, qe); });
    const a = document.getElementById('evm-tot-e'), b = document.getElementById('evm-tot-t'); if(a) a.textContent = te || '–'; if(b) b.textContent = tt || '–'; sav('evm-tot-bar', tt, te);
}
document.getElementById('evesBody').addEventListener('click', e => { const c = e.target.closest('[data-evmcsop]'); if(c){ evesMobCsop = c.dataset.evmcsop; store.save('sf_eves_mob', evesMobCsop); renderEvesBody(); } });
let evesCloudReqId = 0;
function renderEves(){
    renderEvesBody();
    refreshEvesFromCloud();
}
async function refreshEvesFromCloud(){
    if(!(window.sfIsConfigured && typeof window.sfGetEvesTerv === 'function')) return;
    const reqId = ++evesCloudReqId;
    const anchorAtRequest = evesAnchor;
    const uidAtRequest = evesViewedUid();
    const key = evesKey(anchorAtRequest);
    const cloudKey = key.replace(/^sf_eves_/, '');
    try {
        const remote = await window.sfGetEvesTerv(cloudKey);
        if(!remote) return;
        if(reqId !== evesCloudReqId) return;
        if(evesViewedUid() !== uidAtRequest) return;
        if(anchorAtRequest !== evesAnchor) return;
        store.save(key, remote);
        renderEvesBody();
    } catch(e){ console.warn('Éves terv frissítése a felhőből sikertelen:', e); }
}
// Teljesítés-szín: zöld a terv felett, sárga a 80%-án belül, piros az alatt.
// Terv nélkül (0) nincs mihez viszonyítani – nincs se szín, se eltérés.
function evesDiffClass(terv, elert){
    if(!(terv>0)) return '';
    const ratio = elert/terv;
    return ratio>=1 ? 'pos' : ratio>=0.8 ? 'warn' : 'neg';
}
// Csak a színt állítjuk az "Elért" mezőn – külön eltérés-érték nem jelenik meg.
// hőtérkép az Elért cellákon (mint a Havi terv Van sorában)
function evesHeat(td, terv, elert){
    if(!td) return; td.classList.remove('hh0', 'hh1', 'hh2', 'hh3');
    if(elert == null || !(terv > 0)) return;
    const p = elert / terv; td.classList.add(p >= 1 ? 'hh0' : p >= .8 ? 'hh1' : p >= .5 ? 'hh2' : 'hh3');
}
function evesSetDiff(el, terv, elert){
    if(!el) return;
    const cls = evesDiffClass(terv, elert);
    el.className = 'ev-val' + (cls ? ' '+cls : '');
}
function recomputeEves(){
    EVES_GROUPS.forEach(g=>{
        let totT=0, totE=0;
        // Havi eltérés: a tervhez képest mennyi jött össze abban a hónapban.
        for(let m=0;m<12;m++){
            const mt=haviNum(evesData.months[m][g.key].t), me=haviNum(evesData.months[m][g.key].e);
            evesSetDiff(document.getElementById(`eve-${m}-${g.key}`), mt, me);
        }
        EVES_QUARTERS.forEach((q,qi)=>{
            let qt=0, qe=0;
            q.forEach(m=>{ qt+=haviNum(evesData.months[m][g.key].t); qe+=haviNum(evesData.months[m][g.key].e); });
            totT+=qt; totE+=qe;
            const et=document.getElementById(`evq-${qi}-${g.key}-t`); if(et) et.textContent=qt || '–';
            const ee=document.getElementById(`evq-${qi}-${g.key}-e`);
            if(ee){ ee.textContent=qe || '–'; evesSetDiff(ee, qt, qe); }
        });
        const tt=document.getElementById(`evtot-${g.key}-t`); if(tt) tt.textContent=totT || '–';
        const te=document.getElementById(`evtot-${g.key}-e`);
        if(te){ te.textContent=totE || '–'; evesSetDiff(te, totT, totE); }
    });
    evesMobFrissit();
}
document.getElementById('evesBody').addEventListener('input', e=>{
    const t=e.target;
    if(t.dataset.em===undefined) return;
    evesData.months[+t.dataset.em][t.dataset.eg][t.dataset.ef]=t.value;
    saveEves(); recomputeEves();
});
document.getElementById('evesPrev').addEventListener('click', ()=>{ evesAnchor--; renderEves(); });
document.getElementById('evesNext').addEventListener('click', ()=>{ evesAnchor++; renderEves(); });
document.getElementById('evesToday').addEventListener('click', ()=>{ evesAnchor=new Date().getFullYear(); renderEves(); });
// A Csendes PG-nek: egy nap OVB-hetének Cél / Van számai a Havi tervből (HAVI_METRICS sorrendben, + Szerviz).
window.sfHaviHetSzamok = function(datum){
    try {
        const m = haviWeekForDate(datum), h = loadHavi(m.monthDate), wk = h.weeks[m.weekIdx] || { cel: [], van: [], szv: '' };
        const s = hetKezd(m.monthDate, m.weekIdx);
        return { kw: haviKW(s), nevek: HAVI_METRICS.slice(), cel: HAVI_METRICS.map((x, i) => haviNum(wk.cel[i])),
            van: HAVI_METRICS.map((x, i) => haviNum(wk.van[i])), vanKit: HAVI_METRICS.map((x, i) => String(wk.van[i] ?? '').trim() !== ''), szv: haviNum(wk.szv) };
    } catch(e){ return null; }
};
