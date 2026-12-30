// Sikerfüzet – Statisztika (Mutatók): a teljes folyamat mérőszámai munkatársanként és csapatra,
// a beállított jó tartományhoz és a csapatátlaghoz képest. Három rész:
//   1. Időmérés: az elemzés-találkozó (bemutató → elemzőfüzet → ABS → értékelés → ajánlások) szakaszai
//      időbélyeggel az ügyfél rekordján (elemzofuzet.ulesek), 2 perc tétlenség után szünet.
//   2. Pillanatkép: mindenki a saját naptárából és telefonparty-listájából havonta közzéteszi, ami a
//      vezetőnek kell (activity_timers/{uid}_stat_{YYYY-MM}) – a más naptárát ugyanis nem olvashatjuk.
//   3. A Statisztika → Mutatók oldal: csapat-mátrix, munkatárs-nézet, találkozók, jó tartományok.
// (Sima szkript, a többi fájllal közös globális térben; a 09-ugyfelek.js és a 02-prezentaciok.js hívja az
// időmérést – csak futás közben, ezért nem baj, hogy ez a fájl később töltődik be.)

// ===== 1. IDŐMÉRÉS =====
const IM_TETLEN = 2 * 60000;          // ennyi mozdulatlanság után szünet
const IM_ULES_RES = 30 * 60000;       // ha ennél hosszabb a szünet, új találkozó kezdődik
const IM_MIN = 5000;                  // ennél rövidebb szakaszt nem mentünk (átlapozás)
let im = null, imAktiv = Date.now(), imUtolso = null, imMentT = 0;
const imMas = () => !!(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid);
function imUles(r, t0){
    const ef = r.elemzofuzet, l = ef.ulesek = Array.isArray(ef.ulesek) ? ef.ulesek : [];
    let u = l[l.length - 1];
    if(!u || t0 - (u.t1 || u.t0) > IM_ULES_RES){ u = { t0, t1: t0, sz: [] }; l.push(u); if(l.length > 30) l.splice(0, l.length - 30); }
    return u;
}
function imMent(r){
    clearTimeout(imMentT);
    imMentT = setTimeout(() => {
        let i = registry.indexOf(r);
        // ha közben újratöltődött a lista, az új rekordra írjuk át a méréseket
        if(i < 0 && r.id){ i = registry.findIndex(x => x && x.id === r.id); if(i >= 0 && registry[i].elemzofuzet) registry[i].elemzofuzet.ulesek = r.elemzofuzet.ulesek; }
        if(i < 0) return;
        store.save('sf_registry', registry); persistReg(i);
    }, 1500);
}
function imZar(t1){
    if(!im || !im.t0) return;
    const r = im.r; t1 = t1 || Date.now();
    if(t1 - im.t0 >= IM_MIN && r && r.elemzofuzet && typeof r.elemzofuzet === 'object'){
        const u = imUles(r, im.t0);
        u.sz.push([im.kulcs, im.nev, im.resz, im.t0, t1]); u.t1 = Math.max(u.t1 || 0, t1);
        imMent(r);
    }
    im.t0 = 0;
}
// r: az ügyfél rekordja; kulcs: a szakasz azonosítója; resz: 'fuzet' | 'prezi' | 'ajanlas'
function imJel(r, kulcs, nev, resz){
    if(!r || imMas()) return;
    const most = Date.now();
    imUtolso = { r, t: most };
    if(im && im.r === r && im.kulcs === kulcs){ if(!im.t0) im.t0 = most; imAktiv = most; return; }
    imZar(most);
    im = { r, kulcs, nev, resz, t0: most }; imAktiv = most;
}
// elotag: csak akkor zár, ha a futó szakasz ehhez tartozik ('ef:', 'ak:', 'p:')
function imKi(elotag){ if(!im || (elotag && !String(im.kulcs).startsWith(elotag))) return; imZar(Date.now()); im = null; }
// prezentáció-dia: a futó találkozó ügyfeléhez, vagy ahhoz, akinek az elemzése az elmúlt fél órában nyitva volt
function imDia(p, i, cim){
    const r = (typeof talI !== 'undefined' && talI != null && registry[talI]) || (imUtolso && Date.now() - imUtolso.t < IM_ULES_RES ? imUtolso.r : null);
    if(!r) return;
    imJel(r, 'p:' + (p.id || p.n || 'prezi') + ':' + i, String(cim || '').trim().slice(0, 60) || `${p.n || 'Prezentáció'} · ${i + 1}. dia`, 'prezi');
}
['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(t => addEventListener(t, () => {
    imAktiv = Date.now();
    if(im && !im.t0 && !document.hidden) im.t0 = imAktiv;   // folytatás a szünet után
}, { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => { if(document.hidden) imZar(Date.now()); else if(im && !im.t0){ im.t0 = Date.now(); imAktiv = im.t0; } });
setInterval(() => { if(im && im.t0 && Date.now() - imAktiv > IM_TETLEN) imZar(imAktiv); }, 10000);
addEventListener('pagehide', () => { imZar(Date.now()); });

// ===== 2. PILLANATKÉP (saját naptár + telefonparty → a vezetőnek) =====
const stYm = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const stYmd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
async function stTpSorok(){
    const ki = {};
    try {
        if(typeof prvBetolt === 'function'){ const d = await prvBetolt('tp_hetek');
            Object.entries((d && d.hetek) || {}).forEach(([ck, h]) => { ki[ck] = ((h && h.penz) || []).map(x => ({ id: x.id || '', n: x.name || '', e: x.e || 'pending' })); }); }
    } catch(e){}
    try {
        if(typeof hetSorok === 'function' && typeof tpCiklusKulcs === 'function'){
            const ck = tpCiklusKulcs(), m = HET_MEZO.penz;
            ki[ck] = hetSorok('penz').map(({ r }) => ({ id: r.id || '', n: r.name || '', e: r[m.e] || 'pending' }));
        }
    } catch(e){}
    return ki;
}
// Időfelhasználás a naptárból, naponként (percben): OVB, főállás, sport, egyéb – és a szabad idő
// (ST_IDO_ABLAK órái között, amikor nincs semmi a naptárban: ekkor lehetett volna OVB-zni).
// Egymást átfedő eseményeknél egy negyedóra egyszer számít (OVB > főállás > sport > egyéb).
// Csak a már lezárult napok számítanak (a mai nap holnaptól).
const ST_IDO_KAT = [['ovb', 'OVB', '#1f5fd0'], ['munka', 'Főállás', '#64748b'], ['sport', 'Sport', '#8b5cf6'], ['egyeb', 'Egyéb', '#f59e0b'], ['szabad', 'Szabad idő', '#86efac']];
const ST_IDO_ABLAK = [7, 21];
function stIdoNapok(esem, tol, ig){
    const PRI = { ovb: 4, munka: 3, sport: 2, egyeb: 1 }, ki = {};
    // a mai nap is benne van, a mostani időpontig (a Quick „ma” kérdéseihez); a mai bejegyzés eddig: 'HH:MM'
    const hatar = new Date();
    const vege = new Date(Math.min(+ig, +hatar));
    for(let d = new Date(tol.getFullYear(), tol.getMonth(), tol.getDate()); d < vege; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)){
        const n0 = d, n1 = new Date(Math.min(+new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), +hatar)), slot = new Array(96).fill(''), slotT = new Array(96).fill('');
        const elm = {};   // elmaradt (❌) OVB-időpontok típusonként: negyedóra-indexek (a tervezett, de meg nem valósult idő)
        esem.forEach(x => {
            if(x.egesz || !x.tol || !x.ig) return;
            if(x.all === 'no'){   // elmaradt (❌) időpont: nem töltött idő – szabad időnek számít, csak „elmaradt”-ként jegyezzük
                if(x.kat !== 'ovb') return;
                const a = Math.max(+x.tol, +n0), b = Math.min(+x.ig, +n1); if(b <= a) return;
                const t = elm[x.tip || '-'] || (elm[x.tip || '-'] = new Set());
                for(let i = Math.floor((a - n0) / 900000), i1 = Math.min(96, Math.ceil((b - n0) / 900000)); i < i1; i++) t.add(i);
                return;
            }
            const a = Math.max(+x.tol, +n0), b = Math.min(+x.ig, +n1); if(b <= a) return;
            const k = PRI[x.kat] ? x.kat : 'egyeb';
            for(let i = Math.floor((a - n0) / 900000), i1 = Math.min(96, Math.ceil((b - n0) / 900000)); i < i1; i++){
                if(!slot[i] || PRI[k] > PRI[slot[i]]) slot[i] = k;
                // az OVB-n belül a típus (E, TA, Felvételi 1…): a típussal jelölt esemény elsőbbséget kap a jelöletlennel szemben
                if(k === 'ovb' && (!slotT[i] || slotT[i] === '-')) slotT[i] = x.tip || '-';
            }
        });
        const o = { ovb: 0, munka: 0, sport: 0, egyeb: 0, szabad: 0 }, ot = {};
        const iMax = Math.ceil((n1 - n0) / 900000);
        slot.forEach((k, i) => { if(k) o[k] += 15; else if(i < iMax && i >= ST_IDO_ABLAK[0] * 4 && i < ST_IDO_ABLAK[1] * 4) o.szabad += 15;
            if(k === 'ovb'){ const tp = slotT[i] || '-'; ot[tp] = (ot[tp] || 0) + 15; } });
        if(Object.keys(ot).length) o.ot = ot;
        const om = {}; Object.entries(elm).forEach(([tp, l]) => { if(l.size) om[tp] = l.size * 15; });
        if(Object.keys(om).length) o.om = om;
        if(n1 >= hatar) o.eddig = String(hatar.getHours()).padStart(2, '0') + ':' + String(hatar.getMinutes()).padStart(2, '0');
        ki[stYmd(n0)] = o;
    }
    return ki;
}
// napi bontás (legfeljebb 31 nap): OVB, főállás, sport, egyéb oszlopokban – a szabad idő nélkül
function stIdoNapiHtml(o){
    const l = Object.entries(o.napok || {}).sort((a, b) => a[0] < b[0] ? -1 : 1); if(l.length < 2 || l.length > 31) return '';
    const K = ST_IDO_KAT.filter(([k]) => k !== 'szabad'), ossz = v => K.reduce((t, [k]) => t + (+v[k] || 0), 0), mx = Math.max(60, ...l.map(([, v]) => ossz(v)));
    const NAP = ['V', 'H', 'K', 'Sze', 'Cs', 'P', 'Szo'];
    return `<div class="st-ido-napi">${l.map(([d, v]) => { const t = ossz(v), dt = new Date(d + 'T12:00:00');
        return `<div class="st-in-o" title="${esc(dt.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric', weekday: 'long' }))}${v.eddig ? ' (' + v.eddig + '-ig)' : ''}: ${K.filter(([k]) => v[k]).map(([k, n]) => n + ' ' + stOraSz(v[k])).join(', ') || 'üres'}">
            <b>${t ? stOraSz(t).replace(' ó', '') : ''}</b><span style="height:${t / mx * 100}%">${K.slice().reverse().map(([k, , c]) => v[k] ? `<i style="flex:${v[k]};background:${c}"></i>` : '').join('')}</span><small>${l.length > 8 ? dt.getDate() : NAP[dt.getDay()]}</small></div>`; }).join('')}</div>`;
}
// ===== Időpontok darabra: típusonként hány volt, hány valósult meg (✅), maradt el (❌), jelöletlen (elmúlt) és még előtte (jövőbeli) =====
const ST_IDOP = [['E', 'Elemzés'], ['TA', 'Tanácsadás'], ['SZ', 'Szerviz'], ['F1', 'Felvételi 1'], ['F2', 'Felvételi 2']];
function stIdopOssz(pill, s, e){
    const most = Date.now(), o = {}; ST_IDOP.forEach(([k]) => { o[k] = { db: 0, ok: 0, no: 0, jel: 0, elo: 0 }; });
    stTomb(pill).forEach(p => stTomb(p && p.naptar).forEach(x => { if(!x || !x.nap || !o[x.tip]) return;
        const d = new Date(x.nap); if(d < s || d >= e) return; const t = o[x.tip]; t.db++;
        if(x.all === 'yes') t.ok++; else if(x.all === 'no') t.no++; else if(+d > most) t.elo++; else t.jel++; }));
    const cs = l => l.reduce((t, k) => { Object.keys(t).forEach(z => t[z] += o[k][z]); return t; }, { db: 0, ok: 0, no: 0, jel: 0, elo: 0 });
    o.ugyfel = cs(['E', 'TA', 'SZ']); o.felv = cs(['F1', 'F2']);
    return o;
}
function stMtIdop(o){
    const fej = stMkFej('▣', '#0f766e', 'Időpontok', 'a naptár alapján · ✅ megvalósult · ❌ elmaradt', '');
    if(!o.ugyfel.db && !o.felv.db) return `<div class="st2-mk egy mt2-blokk">${fej}<p class="mt2-ures">Ebben az időszakban nincs Elemzés, Tanácsadás, Szerviz vagy Felvételi időpont a naptárban.</p></div>`;
    const sor = (n, t, f) => `<tr${f ? ' class="st-idop-o"' : ''}><th>${n}</th><td><b>${t.db}</b></td><td class="ok">${t.ok}</td><td class="no">${t.no || ''}</td><td>${t.jel || ''}</td><td>${t.elo || ''}</td></tr>`;
    return `<div class="st2-mk egy mt2-blokk">${fej}
        <div class="st-ido-kpi"><div><b>${o.ugyfel.ok}<small> / ${o.ugyfel.db}</small></b><small>ügyfél-időpont megvalósult</small></div><div><b class="st-idop-no">${o.ugyfel.no}</b><small>ügyfél-időpont elmaradt</small></div><div><b>${o.felv.ok}<small> / ${o.felv.db}</small></b><small>felvételi megvalósult</small></div></div>
        <table class="st-ido-t st-idop-t"><thead><tr><th></th><th>Időpont</th><th>✅</th><th>❌</th><th>Jelöletlen</th><th>Még előtte</th></tr></thead><tbody>
        ${ST_IDOP.slice(0, 3).map(([k, n]) => sor(n, o[k])).join('')}${sor('Ügyfél összesen', o.ugyfel, 1)}${ST_IDOP.slice(3).map(([k, n]) => sor(n, o[k])).join('')}${sor('Felvételi összesen', o.felv, 1)}</tbody></table>
        <div class="mt2-jav">A cím elején lévő ✅ / ❌ jel szerint. Jelöletlen: elmúlt, de nincs jelölve. A felvételi időpontok 2026. december végétől gyűlnek (amikor a munkatárs megnyitja az új verziót).</div></div>`;
}
function stIdopCsapat(emb, l){
    const sorok = emb.map((x, i) => ({ x, o: l[i] })).filter(y => y.o && (y.o.ugyfel.db || y.o.felv.db));
    if(!sorok.length) return '<p class="ctrl-megj">Ebben az időszakban még nincs időpont-adat a naptárakból.</p>';
    const cella = t => t.db ? `<b>${t.ok}</b><small> / ${t.db}</small>${t.no ? `<small class="st-idop-no"> · ${t.no}❌</small>` : ''}` : '<small>—</small>';
    const ossz = k => sorok.reduce((t, y) => { Object.keys(t).forEach(z => t[z] += y.o[k][z]); return t; }, { db: 0, ok: 0, no: 0, jel: 0, elo: 0 });
    const osz = [...ST_IDOP.slice(0, 3), ['ugyfel', 'Ügyfél össz.'], ...ST_IDOP.slice(3), ['felv', 'Felvételi össz.']];
    return `<div class="st2-mk-tk"><table class="st-ido-t st-cs st-idop-t"><thead><tr><th>Munkatárs</th>${osz.map(([, n]) => `<th>${n}<small>✅ / időpont</small></th>`).join('')}</tr></thead><tbody>
        ${sorok.sort((a, b) => b.o.ugyfel.db + b.o.felv.db - a.o.ugyfel.db - a.o.felv.db).map(({ x, o }) => `<tr data-stmt="${esc(x.uid)}" title="Részletek: ${esc(x.name)}"><th>${esc(x.name)}</th>${osz.map(([k]) => `<td>${cella(o[k])}</td>`).join('')}</tr>`).join('')}
        <tr class="st-idop-o"><th>Csapat</th>${osz.map(([k]) => `<td>${cella(ossz(k))}</td>`).join('')}</tr></tbody></table></div>
        <div class="mt2-jav">Megvalósult (✅) / az összes naptárba írt időpont, ❌ = elmaradt. A felvételi időpontok 2026. december végétől gyűlnek.</div>`;
}
// egy munkatárs időfelhasználása az [s, e) időszakra, a havi pillanatképekből
function stIdoOssz(pill, s, e){
    const o = { ovb: 0, munka: 0, sport: 0, egyeb: 0, szabad: 0, nap: 0, ot: {}, om: {}, otNap: 0, napok: {} };
    (pill || []).forEach(p => Object.entries((p && p.ido) || {}).forEach(([nap, v]) => {
        const d = new Date(nap + 'T12:00:00'); if(d < s || d >= e) return;
        o.nap++; ST_IDO_KAT.forEach(([k]) => { o[k] += +(v && v[k]) || 0; }); o.napok[nap] = v || {};
        // OVB-bontás: csak az új pillanatképekben van (a régiekben nincs ot mező)
        if(v && (v.ot || !v.ovb)){ o.otNap++; Object.entries(v.ot || {}).forEach(([tp, m]) => { o.ot[tp] = (o.ot[tp] || 0) + (+m || 0); });
            Object.entries(v.om || {}).forEach(([tp, m]) => { o.om[tp] = (o.om[tp] || 0) + (+m || 0); }); }
    }));
    return o;
}
const stOraSz = perc => { const h = perc / 60; return (h >= 10 ? Math.round(h) : Math.round(h * 10) / 10).toLocaleString('hu-HU') + ' ó'; };
const stIdoSav = (o, ossz) => `<div class="st-ido-sav">${ST_IDO_KAT.map(([k, n, c]) => o[k] ? `<i style="width:${o[k] / ossz * 100}%;background:${c}" title="${n}: ${stOraSz(o[k])} (${Math.round(o[k] / ossz * 100)}%)"></i>` : '').join('')}</div>`;
function stMtIdo(o){
    const fej = stMkFej('◔', '#1f5fd0', 'Időfelhasználás', `a naptár alapján · szabad idő = ${ST_IDO_ABLAK[0]}–${ST_IDO_ABLAK[1]} óra között üres`, '');
    if(!o.nap) return `<div class="st2-mk egy mt2-blokk">${fej}<p class="mt2-ures">Ebben az időszakban még nincs naptár-adat. Akkor jön meg, amikor a munkatárs megnyitja a Sikerfüzetet összekötött naptárral (az adat 2026. decembertől gyűlik).</p></div>`;
    const ossz = ST_IDO_KAT.reduce((s, [k]) => s + o[k], 0) || 1, tev = o.ovb + o.munka + o.sport + o.egyeb, het = v => stOraSz(v / o.nap * 7);
    const ovbTev = tev ? Math.round(o.ovb / tev * 100) : 0, lehet = o.szabad + o.ovb ? Math.round(o.ovb / (o.szabad + o.ovb) * 100) : 0;
    return `<div class="st2-mk egy mt2-blokk">${fej}
        <div class="st-ido-kpi"><div><b>${ovbTev}%</b><small>OVB a naptárban lévő idő arányában</small></div><div><b>${het(o.ovb)}</b><small>OVB hetente átlagosan</small></div><div><b class="sz">${het(o.szabad)}</b><small>szabad idő hetente – itt lehetett volna OVB-zni</small></div></div>
        ${stIdoSav(o, ossz)}
        <table class="st-ido-t"><thead><tr><th></th><th>Összesen</th><th>Hetente</th><th>Arány</th></tr></thead><tbody>${ST_IDO_KAT.map(([k, n, c]) =>
            `<tr><th><i style="background:${c}"></i>${n}</th><td>${stOraSz(o[k])}</td><td>${het(o[k])}</td><td>${Math.round(o[k] / ossz * 100)}%</td></tr>`).join('')}</tbody></table>
        ${stIdoNapiHtml(o)}
        <div class="mt2-jav">${o.nap} nap adatából. A szabad és az OVB-re fordított időből ${lehet}% ment OVB-re – a többi kihasználatlan lehetőség volt. Az átfedő eseményeknél az OVB számít. Csak a megtörtént idő számít: az elmaradt (❌) időpont szabad időnek számít${(() => { const m = Object.values(o.om || {}).reduce((a, v) => a + v, 0); return m ? ` (ebben az időszakban ${stOraSz(m)} OVB-időpont maradt el)` : ''; })()}.</div></div>`;
}
// OVB-idő tevékenységenként: a naptár-esemény típusa szerint, a naptár színeinek csoportjaiban
const ST_OVB_CSOP = [
    ['ugyfel', 'Ügyfélmunka', '#33b679', [['E', 'Elemzés'], ['TA', 'Tanácsadás'], ['SZ', 'Szerviz'], ['Telefonparty', 'Telefonparty']]],
    ['csapat', 'Csapatépítés', '#f4511e', [['F1', 'Felvételi 1'], ['F2', 'Felvételi 2'], ['Munkatársnyerő', 'Munkatársnyerő']]],
    ['kepzes', 'Képzés és vezetés', '#039be5', [['PG', 'PG'], ['Oktatás', 'Oktatás'], ['Training', 'Training'], ['Vezetőségi', 'Vezetőségi'], ['Rendezvény', 'Rendezvény']]],
    ['egyeb', 'Típus nélkül', '#9aa6bd', [['-', 'Jelöletlen OVB-esemény']]]
];
function stOvbBontas(o){
    const ismert = new Set(ST_OVB_CSOP.flatMap(c => c[3].map(([k]) => k)));
    const egy = src => { const ot = Object.assign({}, src || {}); Object.keys(ot).forEach(k => { if(!ismert.has(k)){ ot['-'] = (ot['-'] || 0) + ot[k]; delete ot[k]; } }); return ot; };
    const ot = egy(o.ot), om = egy(o.om);
    // p = megvalósult (✅ vagy jelöletlen), m = elmaradt (❌) – a tervezett idő p + m
    return ST_OVB_CSOP.map(([k, n, c, tipusok]) => ({ k, n, c, sorok: tipusok.map(([tk, tn]) => ({ tk, tn, p: ot[tk] || 0, m: om[tk] || 0 })).filter(x => x.p || x.m),
        p: tipusok.reduce((s, [tk]) => s + (ot[tk] || 0), 0), m: tipusok.reduce((s, [tk]) => s + (om[tk] || 0), 0) })).filter(x => x.p || x.m);
}
const stOvbSav = (cs, ossz) => `<div class="st-ido-sav">${cs.map(x => `<i style="width:${x.p / ossz * 100}%;background:${x.c}" title="${esc(x.n)}: ${stOraSz(x.p)} (${Math.round(x.p / ossz * 100)}%)"></i>`).join('')}</div>`;
function stMtOvb(o){
    const fej = stMkFej('◑', '#33b679', 'OVB-idő tevékenységenként', 'csak az OVB-s naptár-események, a típusuk szerint', '');
    if(!o.otNap) return `<div class="st2-mk egy mt2-blokk">${fej}<p class="mt2-ures">Ehhez az időszakhoz még nincs bontás. Az adat akkor jön meg, amikor a munkatárs legközelebb megnyitja a Sikerfüzetet összekötött naptárral (az előző és a mostani hónapra visszamenőleg is).</p></div>`;
    const cs = stOvbBontas(o), ossz = cs.reduce((s, x) => s + x.p, 0);
    const elmOssz = cs.reduce((s, x) => s + x.m, 0);
    if(!ossz && !elmOssz) return `<div class="st2-mk egy mt2-blokk">${fej}<p class="mt2-ures">Ebben az időszakban nem volt OVB-s esemény a naptárban.</p></div>`;
    const het = v => stOraSz(v / o.otNap * 7), ugyf = (cs.find(x => x.k === 'ugyfel') || { p: 0 }).p;
    const ar = v => ossz ? Math.round(v / ossz * 100) + '%' : '–';
    // tervezett → megvalósult: ahol volt elmaradt (❌) időpont, áthúzva a tervezett, mellette a ténylegesen megvalósult
    const tenyCella = x => x.m ? `<span class="st-ovb-terv" title="Tervezett: ${stOraSz(x.p + x.m)}, ebből elmaradt: ${stOraSz(x.m)}">${stOraSz(x.p + x.m)}</span> ${stOraSz(x.p)}<small class="st-ovb-elm">−${stOraSz(x.m)} elmaradt</small>` : stOraSz(x.p);
    return `<div class="st2-mk egy mt2-blokk">${fej}
        <div class="st-ido-kpi"><div><b>${stOraSz(ossz)}</b><small>OVB összesen (megvalósult)</small></div><div><b>${het(ossz)}</b><small>hetente átlagosan</small></div><div><b>${ossz ? Math.round(ugyf / ossz * 100) : 0}%</b><small>ügyfélmunka az OVB-időből</small></div>${elmOssz ? `<div class="st-ovb-elmk"><b>${stOraSz(elmOssz)}</b><small>elmaradt (❌) – tervezett, de nem valósult meg (${stOraSz(ossz + elmOssz)}-ból)</small></div>` : ''}</div>
        ${ossz ? stOvbSav(cs.filter(x => x.p), ossz) : ''}
        <table class="st-ido-t st-ovb-t"><thead><tr><th></th><th>Megvalósult${elmOssz ? '<small>tervezett → tényleges</small>' : ''}</th><th>Hetente</th><th>Arány</th></tr></thead><tbody>${cs.map(x =>
            `<tr class="st-ovb-cs"><th><i style="background:${x.c}"></i>${esc(x.n)}</th><td>${tenyCella(x)}</td><td>${het(x.p)}</td><td>${ar(x.p)}</td></tr>`
            + (x.k === 'egyeb' ? '' : x.sorok.map(y => `<tr class="st-ovb-al${y.p ? '' : ' st-ovb-0'}"><th>${esc(y.tn)}</th><td>${tenyCella(y)}</td><td>${het(y.p)}</td><td>${ar(y.p)}</td></tr>`).join(''))).join('')}</tbody></table>
        <div class="mt2-jav">${o.otNap} nap adatából. A típust az esemény címéből (pl. „Név (TA)”) vagy a típusválasztóból veszi; a típus nélküli, csak színnel OVB-snek jelölt események a „Típus nélkül” sorba kerülnek. Csak a megvalósult idő számít: az elmaradt (❌) időpontoknál áthúzva a tervezett, mellette a tényleges idő.</div></div>`;
}
function stOvbCsapat(emb, idoL){
    const sorok = emb.map((x, i) => ({ x, o: idoL[i] })).filter(y => y.o && y.o.otNap);
    if(!sorok.length) return `<p class="ctrl-megj">Még nincs OVB-bontás. Az adat akkor jön meg, amikor a munkatársak legközelebb megnyitják a Sikerfüzetet összekötött naptárral.</p>`;
    const csopok = ST_OVB_CSOP;
    return `<div class="st2-mk-tk"><table class="st-ido-t st-cs"><thead><tr><th>Munkatárs</th><th class="sv">Megoszlás</th>${csopok.map(([, n, c]) => `<th><i style="background:${c}"></i>${esc(n)}<small>hetente</small></th>`).join('')}<th>Ügyfélmunka</th></tr></thead><tbody>${sorok.map(({ x, o }) => {
        const cs = stOvbBontas(o), ossz = cs.reduce((s, y) => s + y.p, 0), p = k => (cs.find(y => y.k === k) || { p: 0 }).p;
        return `<tr data-stmt="${esc(x.uid)}" title="Részletek: ${esc(x.name)}"><th>${esc(x.name)}</th><td class="sv">${ossz ? stOvbSav(cs, ossz) : ''}</td>${csopok.map(([k]) => `<td>${stOraSz(p(k) / o.otNap * 7)}</td>`).join('')}<td><b>${ossz ? Math.round(p('ugyfel') / ossz * 100) : 0}%</b></td></tr>`; }).join('')}</tbody></table></div>
        <div class="mt2-jav">Csak az OVB-s naptár-események, a típusuk szerint. Ügyfélmunka: elemzés, tanácsadás, szerviz, Telefonparty. Csapatépítés: felvételi, munkatársnyerő. Képzés és vezetés: PG, oktatás, training, vezetőségi, rendezvény.</div>`;
}
function stIdoCsapat(emb, idoL){
    const sorok = emb.map((x, i) => ({ x, o: idoL[i] })).filter(y => y.o && y.o.nap);
    if(!sorok.length) return `<p class="ctrl-megj">Még nincs naptár-adat az időfelhasználáshoz. Akkor jön meg, amikor a munkatársak megnyitják a Sikerfüzetet összekötött naptárral (az adat 2026. decembertől gyűlik).</p>`;
    return `<div class="st2-mk-tk"><table class="st-ido-t st-cs"><thead><tr><th>Munkatárs</th><th class="sv">Megoszlás</th>${ST_IDO_KAT.map(([, n, c]) => `<th><i style="background:${c}"></i>${n}<small>hetente</small></th>`).join('')}<th>OVB arány</th></tr></thead><tbody>${sorok.map(({ x, o }) => {
        const ossz = ST_IDO_KAT.reduce((s, [k]) => s + o[k], 0) || 1, tev = o.ovb + o.munka + o.sport + o.egyeb;
        return `<tr data-stmt="${esc(x.uid)}" title="Részletek: ${esc(x.name)}"><th>${esc(x.name)}</th><td class="sv">${stIdoSav(o, ossz)}</td>${ST_IDO_KAT.map(([k]) => `<td>${stOraSz(o[k] / o.nap * 7)}</td>`).join('')}<td><b>${tev ? Math.round(o.ovb / tev * 100) : 0}%</b></td></tr>`; }).join('')}</tbody></table></div>
        <div class="mt2-jav">A naptár alapján. Szabad idő: ${ST_IDO_ABLAK[0]}–${ST_IDO_ABLAK[1]} óra között, amikor nincs semmi a naptárban. OVB arány: az OVB a naptárban lévő összes idő arányában.</div>`;
}
// ===== Oktatás és tréning részvétel (a naptár alapján) =====
// [kulcs, név, szín, „…-on vett részt”]
const ST_KEPZES = [['O', 'Oktatás', '#039be5', 'oktatáson'], ['T', 'Tréning', '#7c3aed', 'tréningen'],
    ['P', 'Telefonparty', '#16a34a', 'telefonpartyn'], ['N', 'MT nyerő nap', '#f97316', 'MT nyerő napon']];
const stKepzesNev = t => (ST_KEPZES.find(x => x[0] === t) || [, ''])[1];
// kapcsoló: Oktatás és tréning | Telefonparty és MT nyerő nap (eszközönként megjegyezve, a dobozkapcsolók mintájára)
// stKepzFix: ha be van állítva ('ot' / 'pn'), a doboz kapcsoló nélkül, fixen azt a csoportot mutatja (két külön doboz)
let stKepzFix = '';
const stKepzPn = () => stKepzFix ? stKepzFix === 'pn' : (stDobozNezet.kepzcsop || 'ot') === 'pn';
const stKepzKetto = fn => ['ot', 'pn'].map(k => { stKepzFix = k; try { return fn(); } finally { stKepzFix = ''; } });
const stKepzAkt = () => ST_KEPZES.filter(x => (stKepzPn() ? 'PN' : 'OT').includes(x[0]));
const stKepzCim = () => stKepzPn() ? 'Telefonparty és MT nyerő nap' : 'Oktatás és tréning';
const stKepzTog = () => stKepzFix ? '' : `<span class="mt2-tog st-kepz-tog" role="tablist" aria-label="Részvétel"><button type="button" data-sttog="kepzcsop" data-v="ot" class="${stKepzPn() ? '' : 'on'}">Oktatás és tréning</button><button type="button" data-sttog="kepzcsop" data-v="pn" class="${stKepzPn() ? 'on' : ''}">Telefonparty és MT nyerő</button></span>`;
function stKepzesTip(x){
    const tip = String(x.tip || ''), cim = String(x.cim || '');
    // ha az eseménynek van típusa, az dönt (utólag más típusra állított esemény a címe miatt se számítson); cím csak típus nélkül
    if(tip) return /^oktatás$/i.test(tip) ? 'O' : /^(training|tréning)$/i.test(tip) ? 'T' : /^telefonparty$/i.test(tip) ? 'P' : /^munkatársnyerő$/i.test(tip) ? 'N' : '';
    if(/nyerő\s*nap|munkatársnyerő|\bmt[\s-]*nyerő/i.test(cim)) return 'N';
    if(/telefon\s*party|\btp\b/i.test(cim)) return 'P';
    if(/oktatás/i.test(cim)) return 'O';
    if(/training|tréning/i.test(cim)) return 'T';
    return '';
}
// [s, e) időszak: típusonként hányszor vett részt (✅), hány maradt el (❌), és hány elmúlt jelöletlen
function stKepzesOssz(pill, s, e){
    const o = { van: false, l: [] }, most = Date.now(), latott = new Set();
    ST_KEPZES.forEach(([k]) => { o[k] = { ok: 0, no: 0, ny: 0 }; });
    (pill || []).forEach(p => { if(p && Array.isArray(p.kepzes)) o.van = true; ((p && p.kepzes) || []).forEach(k => {
        const d = new Date(k.nap); if(!(d >= s && d < e) || !o[k.t]) return;
        const kul = k.nap + '|' + k.cim; if(latott.has(kul)) return; latott.add(kul);
        if(k.all === 'yes') o[k.t].ok++; else if(k.all === 'no') o[k.t].no++; else if(+d < most) o[k.t].ny++; else return;
        o.l.push(k); }); });
    o.l.sort((a, b) => a.nap < b.nap ? -1 : 1);
    return o;
}
// részvételi arány: a megtartott / elmúlt alkalmak közül hányon vett részt (✅) – a jelöletlen elmúltak nem-részvételnek számítanak
const stKepzesArany = v => { const n = v.ok + v.no + v.ny; return n ? Math.round(v.ok / n * 100) : null; };
const stKepzesOsszeg = (...l) => l.reduce((a, v) => ({ ok: a.ok + v.ok, no: a.no + v.no, ny: a.ny + v.ny }), { ok: 0, no: 0, ny: 0 });
const stKepzesMind = o => stKepzesOsszeg(...stKepzAkt().map(([k]) => o[k]));
const stKepzesSzin = p => p == null ? '#cbd5e1' : p >= 80 ? '#16a34a' : p >= 50 ? '#d97706' : '#dc2626';
const stKepzesPct = v => { const p = stKepzesArany(v); return p == null ? '' : `<span class="st-kepz-p" style="color:${stKepzesSzin(p)}">${p}%</span><span class="st-kepz-bar"><i style="width:${p}%;background:${stKepzesSzin(p)}"></i></span>`; };
const stKepzesCella = v => `<b>${v.ok}</b>${v.ok + v.no + v.ny ? `<small> / ${v.ok + v.no + v.ny}</small>` : ''}${stKepzesPct(v)}${v.no || v.ny ? `<small class="st-kepz-r">${v.no ? `${v.no} elmaradt` : ''}${v.no && v.ny ? ' · ' : ''}${v.ny ? `${v.ny} jelöletlen` : ''}</small>` : ''}`;
function stKepzesCsapat(emb, kl){
    const sorok = emb.map((x, i) => ({ x, o: kl[i] })).filter(y => y.o && y.o.van);
    if(!sorok.length) return `<div class="st-kepz-togw">${stKepzTog()}</div><p class="ctrl-megj">Még nincs adat az oktatásokról és tréningekről. Akkor jön meg, amikor a munkatársak legközelebb megnyitják a Sikerfüzetet összekötött naptárral.</p>`;
    sorok.sort((a, b) => (stKepzesArany(stKepzesMind(b.o)) ?? -1) - (stKepzesArany(stKepzesMind(a.o)) ?? -1) || stKepzesMind(b.o).ok - stKepzesMind(a.o).ok);
    const cs = {}; stKepzAkt().forEach(([k]) => { cs[k] = stKepzesOsszeg(...sorok.map(y => y.o[k])); });
    return `<div class="st-kepz-togw">${stKepzTog()}</div><div class="st2-mk-tk"><table class="st-ido-t st-cs st-kepz-t"><thead><tr><th>Munkatárs</th>${stKepzAkt().map(([, n, c]) => `<th><i style="background:${c}"></i>${n}<small>részvétel / alkalom · arány</small></th>`).join('')}<th>Összesen<small>részvételi arány</small></th></tr></thead><tbody>${sorok.map(({ x, o }) =>
        `<tr data-stmt="${esc(x.uid)}" title="Részletek: ${esc(x.name)}"><th>${esc(x.name)}</th>${stKepzAkt().map(([k]) => `<td>${stKepzesCella(o[k])}</td>`).join('')}<td>${stKepzesCella(stKepzesMind(o))}</td></tr>`).join('')}</tbody>
        ${sorok.length > 1 ? `<tfoot><tr class="st-kepz-ossz"><th>Csapat összesen</th>${stKepzAkt().map(([k]) => `<td>${stKepzesCella(cs[k])}</td>`).join('')}<td>${stKepzesCella(stKepzesMind(cs))}</td></tr></tfoot>` : ''}</table></div>
        <div class="mt2-jav">A naptár alapján: részvétel = ✅ megtörtént jelölésű oktatás / tréning / telefonparty / MT nyerő nap (az esemény típusa szerint; típus nélkül a címe alapján). Arány = részvétel / az időszak elmúlt alkalmai – az elmaradt (❌) és a jelöletlen alkalom is nem-részvételnek számít.</div>`;
}
function stMtKepzes(o){
    const fej = stMkFej('★', '#039be5', stKepzCim(), 'részvétel a naptár alapján (✅ megtörtént)', stKepzTog());
    if(!o.van) return `<div class="st2-mk egy mt2-blokk">${fej}<p class="mt2-ures">Még nincs adat. Akkor jön meg, amikor a munkatárs legközelebb megnyitja a Sikerfüzetet összekötött naptárral.</p></div>`;
    const nap = k => new Date(k.nap).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' });
    const l = o.l.filter(k => stKepzAkt().some(x => x[0] === k.t));
    const jel = k => k.all === 'yes' ? '✅' : k.all === 'no' ? '❌' : '○';
    return `<div class="st2-mk egy mt2-blokk">${fej}
        <div class="st-ido-kpi st-kepz-kpi">${stKepzAkt().map(([k]) => `<div><b>${o[k].ok}<small> / ${o[k].ok + o[k].no + o[k].ny}</small></b>${stKepzesPct(o[k])}<small>${ST_KEPZES.find(x => x[0] === k)[3]} vett részt${o[k].no ? ` · ${o[k].no} elmaradt` : ''}${o[k].ny ? ` · ${o[k].ny} jelöletlen` : ''}</small></div>`).join('')}
            ${(() => { const t = stKepzesMind(o); return `<div><b>${t.ok}<small> / ${t.ok + t.no + t.ny}</small></b>${stKepzesPct(t)}<small>összesen – részvételi arány</small></div>`; })()}</div>
        ${l.length ? `<div class="st-kepz-l">${l.map(k => `<div class="st-kepz-s${k.all === 'yes' ? ' ok' : k.all === 'no' ? ' no' : ''}"><span class="j">${jel(k)}</span><span class="d">${esc(nap(k))}</span><span class="c">${esc(k.cim.replace(/^(✅|❌)\s*/, ''))}</span><span class="t">${esc(stKepzesNev(k.t))}</span></div>`).join('')}</div>` : `<p class="mt2-ures">Ebben az időszakban nem volt ${stKepzPn() ? 'telefonparty vagy MT nyerő nap' : 'oktatás vagy tréning'} a naptárban.</p>`}
    </div>`;
}
// új részvétel-típusok (telefonparty, MT nyerő nap), elmaradt időpont kivéve az időből → egyszeri azonnali újraközlés, hogy ne kelljen fél órát várni
try { if(store.load('sf_stat_kepz_v', 0) !== 5){ store.save('sf_stat_pub2', 0); store.save('sf_stat_kepz_v', 5); } } catch(_){}
// A Quick csapat-kérdéseihez: kiket láthat a felhasználó (ugyanaz a kör, mint a Statisztikában) → privat/{uid}_gyorscsapat
function stQuickCsapat(){
    try {
        const u = window.sfCurrentUser; if(!u || !u.uid || typeof window.sfSavePrivat !== 'function' || !(window.sfEmployeesList || []).length) return;
        const l = ctrlEmberek(true).map(x => ({ uid: x.uid, n: stTiszta(x.name) })).filter(x => x.uid && x.n);
        const kod = JSON.stringify(l); if(store.load('sf_gy_csapat', '') === kod) return;
        window.sfSavePrivat(u.uid, 'gyorscsapat', { l, t: Date.now() }).then(() => store.save('sf_gy_csapat', kod)).catch(() => {});
    } catch(e){ console.warn('Quick csapat:', e); }
}
let stPubFut = null;
// ha épp fut egy közlés, a hívó megvárja (különben a statisztika a régi pillanatképet olvasná be)
function stPublikal(eroltetett){
    if(stPubFut) return stPubFut;
    if(imMas() || !window.sfCurrentUser || typeof window.sfStatIr !== 'function') return Promise.resolve();
    const utolso = store.load('sf_stat_pub2', 0);
    if(!eroltetett && Date.now() - utolso < 30 * 60000) return Promise.resolve();
    stPubFut = stPublikalMost().finally(() => { stPubFut = null; });
    return stPubFut;
}
async function stPublikalMost(){
    try {
        const tp = await stTpSorok(), ma = new Date();
        for(const d of [new Date(ma.getFullYear(), ma.getMonth() - 1, 1), new Date(ma.getFullYear(), ma.getMonth(), 1)]){
            const ho = stYm(d), vege = new Date(d.getFullYear(), d.getMonth() + 1, 1), adat = {};
            let esem = null;
            if(typeof window.sfEsemenyekKozott === 'function') try { esem = await window.sfEsemenyekKozott(d, vege, true); } catch(e){}
            if(Array.isArray(esem)) adat.ido = stIdoNapok(esem, d, vege);
            if(Array.isArray(esem)) adat.naptar = esem.filter(x => ['E', 'TA', 'SZ', 'F1', 'F2'].includes(x.tip) && x.nap)
                .map(x => ({ nap: new Date(x.nap).toISOString(), tip: x.tip, all: x.all || '', cim: String(x.cim || '').slice(0, 90), ...(x.tol && x.ig ? { perc: Math.round((x.ig - x.tol) / 60000) } : {}) }));
            // oktatás / tréning részvétel: az esemény típusa vagy címe alapján, a megvalósulás jelölésével (✅ / ❌)
            if(Array.isArray(esem)) adat.kepzes = esem.map(x => ({ x, t: stKepzesTip(x) })).filter(y => y.t)
                .map(({ x, t }) => ({ nap: new Date(x.nap).toISOString(), t, all: x.all || '', cim: String(x.cim || '').slice(0, 90) }));
            const t = {}; Object.entries(tp).forEach(([ck, l]) => { if(ck.slice(0, 7) === ho && l.length) t[ck] = l; });
            if(Object.keys(t).length) adat.tp = t;
            // betöltött naptárnál teljes csere (a régi, már nem létező típus-kulcsok ne ragadjanak a napokban)
            if(Object.keys(adat).length) await window.sfStatIr(ho, adat, Array.isArray(esem));
            const u = window.sfCurrentUser; if(u && u.uid) delete stPillCache[u.uid + '_' + ho];
        }
        stQuickCsapat();
        store.save('sf_stat_pub2', Date.now());
    } catch(e){ console.warn('Statisztika-pillanatkép:', e); }
}
setTimeout(() => stPublikal(), 25000);
setInterval(() => stPublikal(), 10 * 60000);

// ===== 3. MÉRŐSZÁMOK =====
// minden mutatónak tól–ig jó tartománya van (a Beállítások → Statisztikai tartomány alatt átírható)
const ST_M = [
    { k: 'lemondas', cs: 'Időpontok', n: 'Lemondás / elmaradás', r: 'Lemondás', me: '%', ir: 'sav', lo: 0, hi: 20,
        info: 'A naptárban lévő, már elmúlt E / TA / SZ időpontok közül hány nem lett ✅ megtörtént (❌ vagy jelöletlen).',
        jav: 'nézzétek át a lebeszélést és az előző napi visszaigazolást' },
    { k: 'talalkozo', cs: 'Elemzés', n: 'Teljes találkozó (elemzés + prezi)', r: 'Találkozó', me: 'perc', ir: 'sav', lo: 90, hi: 150, ido: 1,
        info: 'Az elemzés-találkozó az első szakasz kezdetétől az utolsó végéig (a 2 percnél hosszabb szünetek nélkül).',
        jav: 'közös elemzés-gyakorlás a teljes találkozó menetére' },
    { k: 'fuzet', cs: 'Elemzés', n: 'Elemzőfüzet ideje', r: 'Füzet', me: 'perc', ir: 'sav', lo: 40, hi: 70, ido: 1,
        info: 'Az elemzőfüzet oldalain töltött aktív idő egy találkozón (az „Álmai munkája · Ajánlás” oldal nélkül).',
        jav: 'elemzés-gyakorlás a leggyorsabban átlapozott oldalakon' },
    { k: 'ajanlasi', cs: 'Elemzés', n: 'Ajánlási oldal ideje', r: 'Ajánlási o.', me: 'perc', ir: 'sav', lo: 10, hi: 20, ido: 1,
        info: 'Az „Álmai munkája · Ajánlás” oldalon, az értékelésen és az ajánláskérőn töltött aktív idő egy találkozón.',
        jav: 'az ajánláskérés gyakorlása – több idő az értékelésre és a nevekre' },
    { k: 'koltseg', tobbJobb: 1, cs: 'Elemzés', n: 'Költségvetés kitöltött sorok', r: 'Költségv.', me: '%', ir: 'sav', hi: 100, lo: 80,
        info: `A Költségvetés ${EF_KIADASOK.length} kiadás-sorából hány van kitöltve – azoknál az elemzéseknél, ahol a költségvetéshez eljutottak.`,
        jav: 'a Költségvetés oldal végigvétele – minden kiadás-sor kérdezése' },
    { k: 'szabad', cs: 'Elemzés', n: 'Átlagos szabad jövedelem', r: 'Szabad jöv.', me: 'eFt/hó', ir: 'sav',
        info: 'Összes bevétel − összes kiadás a Költségvetés oldalon (ahol mindkettő ki van töltve), ezer forintban.',
        jav: 'a bevételek és kiadások pontosítása a Költségvetésnél' },
    { k: 'termek', cs: 'Elemzés', n: 'Meglévő termékek / ügyfél', r: 'Termékek', me: 'db', ir: 'sav', hi: 5, lo: 2, tized: 1,
        info: 'A „Banki, biztosítói kapcsolatok” oldalon kipipált meglévő termékek (biztosítás, megtakarítás, befektetés, számla, hitel) ügyfelenként.',
        jav: 'a meglévő szerződések részletes felmérése (kapcsolatok oldal)' },
    { k: 'ajanlas', tobbJobb: 1, cs: 'Elemzés', n: 'Ajánlás / elemzés', r: 'Ajánlás / E', me: 'fő', ir: 'sav', hi: 8, lo: 3, tized: 1,
        info: 'A befejezett elemzésekből kapott ajánlott nevek száma (az ügyfélnél a „Tőle kapott ajánlások”), elemzésenként.',
        jav: 'az ajánláskérés gyakorlása (értékelés → kvóta → nevek)' },
    { k: 'lebesz', cs: 'Tanácsadás', n: 'Elemzés → TA (lebeszélt)', r: 'Lebesz. nap', me: 'nap', ir: 'sav', lo: 3, hi: 7, tized: 1,
        info: 'Hány nappal az elemzés után van a lebeszélt tanácsadás (a Következő lépésekben megadott időpont, vagy a naptárban lévő TA).',
        jav: 'az időpontot az elemzésen rögzítse a Következő lépéseknél' },
    { k: 'megval', cs: 'Tanácsadás', n: 'Elemzés → TA (megvalósult)', r: 'Megval. nap', me: 'nap', ir: 'sav', lo: 3, hi: 10, tized: 1,
        info: 'Hány nappal az elemzés után valósult meg a tanácsadás (a naptárban ✅-tel jelölt TA az ügyfél nevével).',
        jav: 'a tanácsadás ne csússzon: visszaigazolás és gyors új időpont' },
    { k: 'egyseg', tobbJobb: 1, cs: 'Tanácsadás', n: 'Egység / kötés', r: 'Egység', me: 'EH', ir: 'sav', hi: 60, lo: 25,
        info: 'A „Lezárt – Ügyfél” lezárásoknál rögzített egység, kötésenként (csak ahol volt egység).',
        jav: 'a predesztinált és a kötött egység összevetése a tanácsadáson' },
    { k: 'elteres', cs: 'Tanácsadás', n: 'Terv–tény eltérés (egység)', r: 'Terv–tény', me: '%', ir: 'sav', lo: -10, hi: 100, tized: 1,
        info: 'Lezárásonként a tervezett egység (tervezett hónap + EH, a lezáráskor mentve) és a ténylegesen kötött egység eltérése a tervhez képest, átlagolva. A szervizből újrakötés külön sor a saját tervével; a terv nélküli és a régi lezárások nem számítanak bele.',
        jav: 'a tervezett egység pontosítása az elemzésen és a tervezetben' },
    { k: 'kitolt', tobbJobb: 1, cs: '10 perces', n: 'Ügyféladatok kitöltöttsége', r: 'Kitöltöttség', me: '%', ir: 'sav', hi: 100, lo: 75,
        info: 'A felhívott ügyfelek személyes adatainak kitöltöttsége (életkor, település, miért gondolt rá, lakáshelyzet, családi állapot, kapcsolat, honnan ismeri, foglalkozás, vagyoni helyzet, gyerekek, legkisebb gyerek, megjegyzés).',
        jav: 'közös 10 perces átnézés – hívás előtt a személyes adatok pótlása' },
    { k: 'eleres', tobbJobb: 1, cs: '10 perces', n: 'Elérés (kontakt / hívott)', r: 'Elérés', me: '%', ir: 'sav', hi: 100, lo: 45,
        info: 'A telefonparty-listán szereplők közül hányat ért el (✓ vagy ✕ eredmény).',
        jav: 'hívás-időpontok és a lista előkészítésének átnézése' },
    { k: 'idopontar', tobbJobb: 1, cs: '10 perces', n: 'Időpont / hívott', r: 'Időpont-ar.', me: '%', ir: 'sav', hi: 60, lo: 25,
        info: 'A telefonparty-listán szereplők közül hánnyal beszélt le időpontot (✓).',
        jav: 'telefonos forgatókönyv gyakorlása (kiértékelő telefon)' },
];
const ST_KITOLT = [['eletkor', 'Életkor', r => (r.details || {}).eletkor], ['lakhely', 'Település', r => r.lakhely], ['miert', 'Miért gondolt rá', r => (r.details || {}).miert],
    ['lakhelyzet', 'Lakáshelyzet', r => (r.details || {}).lakhelyzet], ['lakas', 'Családi állapot', r => (r.details || {}).lakas], ['kapcsolat', 'Mennyire közeli', r => (r.details || {}).kapcsolat],
    ['honnan', 'Honnan ismeri', r => (r.details || {}).honnan], ['foglalkozas', 'Foglalkozás', r => (r.details || {}).foglalkozas], ['vagyon', 'Vagyoni helyzet', r => (r.details || {}).vagyon],
    ['gyerekek', 'Gyerekek száma', r => (r.details || {}).gyerekek], ['legkisebb', 'Legkisebb gyerek', r => (r.details || {}).legkisebb], ['megjegyzes', 'Megjegyzés', r => (r.details || {}).megjegyzes]];
const stKitolt = r => ST_KITOLT.filter(([, , f]) => String(f(r) || '').trim()).length / ST_KITOLT.length * 100;
const ST_TERMEK = /^(kb|mt|bf|fsz|hit)\.[^.]+\.van$/;

let stNezet = store.load('sf_st_nezet', 'cs') === 'mt' ? 'mt' : 'cs';
let stIdo = ['het', 'ho', 'teljes'].includes(store.load('sf_st_ido', 'ho')) ? store.load('sf_st_ido', 'ho') : 'ho';
let stEltol = 0, stEmber = '', stNyitUles = '', stSav = null;
function stTartomany(ido, eltol){
    const ma = new Date();
    if(ido === 'het'){ const s = new Date(ma.getFullYear(), ma.getMonth(), ma.getDate() - (ma.getDay() + 6) % 7 + eltol * 7); return [s, new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7)]; }
    if(ido === 'ho'){ const s = new Date(ma.getFullYear(), ma.getMonth() + eltol, 1); return [s, new Date(s.getFullYear(), s.getMonth() + 1, 1)]; }
    return [new Date(ma.getFullYear() - 1, ma.getMonth() + 1, 1), new Date(ma.getFullYear(), ma.getMonth() + 1, 1)];
}
function stCimke(ido, eltol){
    const [s, e] = stTartomany(ido, eltol), u = new Date(e - 1);
    if(ido === 'het') return `${s.getFullYear()}. ${s.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })} – ${u.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })}`;
    if(ido === 'ho') return `${s.getFullYear()}. ${s.toLocaleDateString('hu-HU', { month: 'long' })}`;
    return 'Utolsó 12 hónap';
}
const stHonapok = (s, e) => { const l = []; for(let d = new Date(s.getFullYear(), s.getMonth(), 1); d < e; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) l.push(stYm(d)); return l; };
const stPillCache = {};
function stPill(uid, ho){
    const k = uid + '_' + ho, friss = ho >= stYm(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1));
    const c = stPillCache[k];
    if(c && (!friss || Date.now() - c.t < 120000)) return c.p;
    const p = typeof window.sfAktivitasOlvas === 'function' ? window.sfAktivitasOlvas(`${uid}_stat_${ho}`).catch(() => null) : Promise.resolve(null);
    stPillCache[k] = { p, t: Date.now() }; return p;
}
function stUgyfelek(){
    const cu = window.sfCurrentUser || {}, m = new Map();
    (window.sfAllClients || []).forEach(r => { if(r) m.set(r.id || r, r); });
    if(!imMas()) registry.forEach(r => { if(r && (!r.ownerUid || r.ownerUid === cu.uid)) m.set(r.id || r, Object.assign({ ownerUid: cu.uid }, r)); });
    return [...m.values()].filter(r => !r.mt);
}
const stNapKul = (a, b) => (new Date(b).setHours(12, 0, 0, 0) - new Date(a).setHours(12, 0, 0, 0)) / 86400000;
const stEvNev = cim => gkNorm(String(cim || '').replace(/^(✅|❌)\s*/, '').replace(/\s\([^()]+\)(\s-\s\d+\s*EH)?$/, ''));
const stAtl = l => { const v = l.filter(x => x != null && isFinite(x)); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; };
// egy találkozó (ülés) összegzése
// a felhőből jött mezők nem mindig tömbök (régi vagy félbemaradt adat) – ezekre ne álljon le az egész statisztika
const stTomb = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
function stUlesOssz(u){
    const ossz = { fuzet: 0, prezi: 0, ajanlas: 0 };
    stTomb(u.sz).forEach(([, , resz, t0, t1]) => { ossz[resz] = (ossz[resz] || 0) + (t1 - t0); });
    const aktiv = ossz.fuzet + ossz.prezi + ossz.ajanlas, fal = (u.t1 || u.t0) - u.t0;
    return { ...ossz, aktiv, fal, szunet: Math.max(0, fal - aktiv) };
}
// egy munkatárs adatai egy időszakra: { m: { kulcs: érték }, ...részletek }
function stSzamol(uid, s, e, ugyf, pill){
    const most = new Date(), bent = d => { const x = new Date(d); return x >= s && x < e; };
    const sajat = ugyf.filter(r => r && typeof r === 'object' && (r.ownerUid || '') === uid);
    pill = stTomb(pill);
    const naptar = pill.flatMap(p => stTomb(p && p.naptar)).filter(x => x && x.nap);
    const tp = []; pill.forEach(p => Object.entries((p && p.tp) || {}).forEach(([ck, l]) => { if(bent(ck + 'T12:00:00')) stTomb(l).forEach(x => { if(x) tp.push(x); }); }));
    const ev = naptar.filter(x => bent(x.nap) && ['E', 'TA', 'SZ'].includes(x.tip)), mult = ev.filter(x => new Date(x.nap) <= most);
    const m = {};
    m.lemondas = mult.length ? mult.filter(x => x.all !== 'yes').length / mult.length * 100 : null;
    // elemzések: az időszakban elindítottak
    const elemz = sajat.filter(r => r.elemzofuzet && typeof r.elemzofuzet === 'object' && r.elemzofuzet.indult && bent(r.elemzofuzet.indult));
    const ulesek = [];
    sajat.forEach(r => { try { stTomb(r.elemzofuzet && r.elemzofuzet.ulesek).forEach(u => { if(u && u.t0 && bent(u.t0)){ const uu = Object.assign({}, u, { sz: stTomb(u.sz).filter(Array.isArray) }); ulesek.push({ r, u: uu, o: stUlesOssz(uu) }); } }); } catch(err){ console.warn('Statisztika – találkozó:', r && r.name, err); } });
    ulesek.sort((a, b) => b.u.t0 - a.u.t0);
    const tal = ulesek.filter(x => x.o.aktiv >= 10 * 60000);   // a 10 percnél rövidebb csak belenézés
    m.talalkozo = tal.length ? stAtl(tal.map(x => x.o.fal - x.o.szunet)) / 60000 : null;
    m.fuzet = tal.length ? stAtl(tal.map(x => x.o.fuzet)) / 60000 : null;
    m.ajanlasi = tal.length ? stAtl(tal.map(x => x.o.ajanlas)) / 60000 : null;
    const a = r => (r.elemzofuzet && r.elemzofuzet.a) || {};
    const kv = elemz.filter(r => Object.keys(a(r)).some(k => /^kv\./.test(k)));
    m.koltseg = kv.length ? stAtl(kv.map(r => EF_KIADASOK.filter((_, i) => efSzam(a(r)['kv.k' + i]) > 0).length / EF_KIADASOK.length * 100)) : null;
    const szab = kv.map(r => { const x = a(r), bev = ['u', 'p'].reduce((t, p) => t + ['netto', 'egyeb', 'csaladi'].reduce((q, k) => q + efSzam(x[`kv.${p}.${k}`]), 0), 0),
        kiad = EF_KIADASOK.reduce((t, _, i) => t + efSzam(x['kv.k' + i]), 0); return bev > 0 && kiad > 0 ? (bev - kiad) / 1000 : null; });
    m.szabad = stAtl(szab);
    const felm = elemz.filter(r => Object.keys(a(r)).some(k => /^(kb|mt|bf|fsz|hit)\./.test(k)));
    m.termek = felm.length ? stAtl(felm.map(r => Object.keys(a(r)).filter(k => ST_TERMEK.test(k) && a(r)[k]).length)) : null;
    const kesz = elemz.filter(r => r.elemzofuzet.kesz || r.elemzofuzet.talLepes === 'kesz');
    m.ajanlas = kesz.length ? stAtl(kesz.map(r => parseInt(r.ajanlasok, 10) || 0)) : null;
    // tanácsadás: lebeszélt (Következő lépések vagy a naptárban lévő első TA) és megvalósult (✅ TA)
    const taEv = naptar.filter(x => x.tip === 'TA');
    const ta = elemz.map(r => { const ind = new Date(r.elemzofuzet.indult), nev = gkNorm(r.name), x = a(r);
        const l = taEv.filter(t => new Date(t.nap) >= ind && stEvNev(t.cim) === nev).sort((p, q) => new Date(p.nap) - new Date(q.nap));
        const leb = x['lp.datum'] ? new Date(x['lp.datum'] + 'T12:00:00') : l[0] ? new Date(l[0].nap) : null;
        const mv = l.find(t => t.all === 'yes');
        return { r, ind, leb, mv: mv ? new Date(mv.nap) : null }; });
    m.lebesz = stAtl(ta.filter(x => x.leb).map(x => stNapKul(x.ind, x.leb)));
    m.megval = stAtl(ta.filter(x => x.mv).map(x => stNapKul(x.ind, x.mv)));
    // kötések: a lezárás-naplóból
    const kot = [];
    sajat.forEach(r => { const n = typeof regLezNaplo === 'function' ? stTomb(regLezNaplo(r)) : [];
        n.forEach((z, j) => { if(!z || !z.d || !bent(z.d)) return;
            const es = z.es != null ? +z.es : (j === n.length - 1 && regStatusNorm(r.status) === 'Lezárt – Ügyfél' ? parseFloat(String(r.egyseg || '').replace(',', '.')) || 0 : 0);
            kot.push({ r, es, d: z.d, honnan: z.honnan }); }); });
    m.egyseg = stAtl(kot.filter(x => x.es > 0).map(x => x.es));
    // terv–tény: a lezáráskor mentett terv (tervezett hónap + EH) és a megadott tényleges egység eltérése, %-ban
    // (a régi, terv-pillanatkép nélküli lezárások és a terv nélküliek nem számítanak bele)
    const tt = [];
    sajat.forEach(r => { if(typeof regTervTeny !== 'function') return; regTervTeny(r).forEach(x => { if(x.ok && x.terv > 0 && bent(x.d)) tt.push(x); }); });
    m.elteres = tt.length ? stAtl(tt.map(x => (x.van - x.terv) / x.terv * 100)) : null;
    m.elteresEH = tt.length ? stAtl(tt.map(x => x.van - x.terv)) : null;
    m.elteresDb = tt.length;
    // 10 perces: a felhívottak (telefonparty) adatai
    const byId = new Map(sajat.map(r => [r.id, r]));
    const hivott = tp.map(x => ({ ...x, r: byId.get(x.id) || null }));
    const hr = [...new Set(hivott.map(x => x.r).filter(Boolean))];
    const kitoltL = hr.length ? hr : sajat.filter(r => !regIsArchived(r.status) && !regIsClosed(r.status));
    m.kitolt = kitoltL.length ? stAtl(kitoltL.map(stKitolt)) : null;
    m.eleres = hivott.length ? hivott.filter(x => x.e === 'ok' || x.e === 'no').length / hivott.length * 100 : null;
    m.idopontar = hivott.length ? hivott.filter(x => x.e === 'ok').length / hivott.length * 100 : null;
    // összefüggés: időpont-arány teljes / hiányos adatú ügyfélnél
    const tel = hivott.filter(x => x.r && stKitolt(x.r) >= 75), hi = hivott.filter(x => x.r && stKitolt(x.r) < 75);
    const korr = { tel: tel.length ? tel.filter(x => x.e === 'ok').length / tel.length * 100 : null, hi: hi.length ? hi.filter(x => x.e === 'ok').length / hi.length * 100 : null, telDb: tel.length, hiDb: hi.length };
    const mezok = ST_KITOLT.map(([k, n, f]) => [n, kitoltL.length ? kitoltL.filter(r => String(f(r) || '').trim()).length / kitoltL.length * 100 : null]);
    // a kiválasztott 2 cél és a kihagyott fejezetek
    const celek = {}; let celDb = 0;
    elemz.forEach(r => { const l = efKivCelok(a(r)); if(l.length){ celDb++; l.forEach(k => celek[k] = (celek[k] || 0) + 1); } });
    const kihagy = {}; elemz.forEach(r => stTomb(r.elemzofuzet.kihagyott).forEach(k => kihagy[k] = (kihagy[k] || 0) + 1));
    // idő oldalanként (szakasz-kulcs szerint, találkozónkénti átlag)
    const oldal = {};
    tal.forEach(({ u }) => { const t = {}; stTomb(u.sz).forEach(([k, n, resz, t0, t1]) => { const x = t[k] || (t[k] = { n, resz, ms: 0 }); x.ms += t1 - t0; });
        Object.entries(t).forEach(([k, x]) => { const o = oldal[k] || (oldal[k] = { n: x.n, resz: x.resz, ms: 0, db: 0, elso: Infinity });
            o.ms += x.ms; o.db++; o.elso = Math.min(o.elso, (u.sz.find(z => z[0] === k) || [])[3] - u.t0); }); });
    // Szerviz → Kötés: a megtörtént (✅) szerviz-eseményekből hánynál lett kötés. Az ügyfél a cím neve alapján.
    // Minden kötést (szervizből-lezárás egységgel, vagy felvett ügylet) a nála nem későbbi, legutóbbi ✅ szerviznek
    // tulajdonítunk (30 napon belül) – a lezárást gyakran napokkal később jelölik, ezért a szerviz időpontjához kötjük.
    const napK = d => { const y = new Date(d); y.setHours(0, 0, 0, 0); return +y; };
    const szMind = naptar.filter(x => x.tip === 'SZ' && x.all === 'yes'), szKot = new Set();
    sajat.forEach(r => { const nev = gkNorm(r.name); if(!nev) return;
        const sajEv = szMind.filter(x => stEvNev(x.cim) === nev); if(!sajEv.length) return;
        const n = typeof regLezNaplo === 'function' ? stTomb(regLezNaplo(r)) : [];
        const datumok = n.filter((z, j) => z && z.d && z.honnan === 'Szerviz' && (z.es != null ? +z.es > 0 : j === n.length - 1 && parseFloat(String(r.egyseg || '').replace(',', '.')) > 0)).map(z => z.d)
            .concat(stTomb(r.ugyletek).filter(u => u && u.datum && u.allapot !== 'nem').map(u => u.datum + 'T12:00:00'));
        datumok.forEach(d => { const k = napK(d);
            const elo = sajEv.filter(x => napK(x.nap) <= k && k - napK(x.nap) <= 30 * 86400000).sort((a, b) => new Date(b.nap) - new Date(a.nap))[0];
            if(elo) szKot.add(elo); }); });
    const szEv = ev.filter(x => x.tip === 'SZ' && x.all === 'yes');
    const stSzervizKotott = x => szKot.has(x);
    const funnel = { kontakt: hivott.filter(x => x.e === 'ok' || x.e === 'no').length, hivott: hivott.length, idopont: hivott.filter(x => x.e === 'ok').length,
        elemzes: ev.filter(x => x.tip === 'E' && x.all === 'yes').length, ta: ev.filter(x => x.tip === 'TA' && x.all === 'yes').length, kotes: kot.filter(x => x.honnan !== 'Szerviz' && (x.es > 0 || regStatusNorm(x.r.status) === 'Lezárt – Ügyfél')).length,
        // külön ág: megtörtént (✅) szerviz → szervizből lett kötés (a lezárás-naplóban „előtte: Szerviz”, egységgel)
        szerviz: szEv.length, szkotes: szEv.filter(stSzervizKotott).length,
        eh: kot.filter(x => x.honnan !== 'Szerviz' && x.es > 0).reduce((t, x) => t + x.es, 0), szeh: kot.filter(x => x.honnan === 'Szerviz' && x.es > 0).reduce((t, x) => t + x.es, 0) };
    return { m, ulesek, tal, elemz, celek, celDb, kihagy, oldal, mezok, korr, funnel, vanPill: pill.some(Boolean), tpDb: tp.length };
}
// a jó tartomány: a mentett beállítás, különben a javasolt alap
const stSavOf = mt => { const x = (stSav && stSav[mt.k]) || {}; const v = (k, d) => (x[k] === '' || x[k] == null) ? (x.mentve ? null : d) : +x[k];
    return { lo: v('lo', mt.lo), hi: v('hi', mt.hi), ir: (x.tobb != null && x.tobb !== '' ? +x.tobb : mt.tobbJobb) ? 'tobb' : 'sav' }; };
// eltérés: 0 = jó tartományban; egyébként a sávtól való relatív távolság
function stElteres(mt, v){
    if(v == null) return null;
    const s = stSavOf(mt), lo = s.ir === 'kev' ? null : s.lo, hi = s.ir === 'tobb' ? null : s.hi;
    if(lo == null && hi == null) return null;
    if(lo != null && v < lo) return (lo - v) / Math.max(Math.abs(lo), 1);
    if(hi != null && v > hi) return (v - hi) / Math.max(Math.abs(hi), 1);
    return 0;
}
const stOsztaly = (mt, v) => { const d = stElteres(mt, v); return d == null ? '' : d === 0 ? 'ok' : d <= 0.2 ? 'fi' : 'ro'; };
const stIrany = (mt, v) => { const s = stSavOf(mt); if(v == null) return ''; if(s.lo != null && s.ir !== 'kev' && v < s.lo) return mt.ido ? 'rövid' : mt.k === 'lebesz' || mt.k === 'megval' ? 'gyors' : 'kevés';
    if(s.hi != null && s.ir !== 'tobb' && v > s.hi) return mt.ido ? 'hosszú' : mt.k === 'lebesz' || mt.k === 'megval' ? 'hosszú' : 'sok'; return stElteres(mt, v) === 0 ? 'jó' : ''; };
const stSzam = (mt, v) => v == null ? '–' : (mt.tized || (mt.me === 'nap' && v < 10)) ? (Math.round(v * 10) / 10).toLocaleString('hu-HU') : Math.round(v).toLocaleString('hu-HU');
const stSavSzoveg = mt => { const s = stSavOf(mt); if(s.ir === 'tobb' && s.lo != null) return `≥ ${s.lo}`; return s.lo != null && s.hi != null ? `${s.lo}–${s.hi}` : s.lo != null ? `≥ ${s.lo}` : s.hi != null ? `≤ ${s.hi}` : ''; };
const stPerc = ms => { const p = Math.round(ms / 60000); return p >= 60 ? `${Math.floor(p / 60)} ó ${p % 60} p` : `${p} p`; };
const stOra = t => new Date(t).toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });

// ===== 4. OLDAL =====
async function stSavBetolt(){
    if(stSav) return stSav;
    let v = null;
    try { if(typeof window.sfGetKovQuarter === 'function') v = await window.sfGetKovQuarter('stat_sav'); } catch(e){}
    stSav = (v && v.m) || store.load('sf_stat_sav', {}) || {};
    return stSav;
}
function stFej(emb){
    const per = `<div class="st2-per"><button type="button" data-steltol="-1" aria-label="Előző">‹</button><b>${esc(stCimke(stIdo, stEltol))}</b><button type="button" data-steltol="1" aria-label="Következő"${stEltol >= 0 || stIdo === 'teljes' ? ' disabled' : ''}>›</button></div>`;
    const ido = `<div class="sf-seg">${[['het', 'Hét'], ['ho', 'Hónap'], ['teljes', 'Teljes']].map(([k, n]) => `<button type="button" data-stido="${k}" class="${stIdo === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const nez = false && `<div class="sf-seg">${[['cs', 'Csapat'], ['mt', 'Munkatárs']].map(([k, n]) => `<button type="button" data-stnezet="${k}" class="${stNezet === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const valaszt = false ? `<select class="st2-valaszt" data-stember aria-label="Munkatárs">${emb.map(e => `<option value="${esc(e.uid)}"${e.uid === stEmber ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select>` : '';
    const kc = stKorCim(emb);
    return sfLapFej(kc.cim, kc.al,
        `<div class="st2-szuro">${per}${ido}</div>`) + `<div class="st3-lapsor">${stLapFulek()}${stKorValaszto(emb)}</div>`;
}
// külön ág a tölcsér alatt: megtörtént szerviz → szervizből lett kötés
function stSzervizAg(sz, k){
    const p = sz ? k / sz : null, c = p == null ? '' : p >= .6 ? 'ok' : p >= .4 ? 'fi' : 'ro', mx = Math.max(1, sz, k);
    return `<div class="st2-tolcser st2-szag"><div class="st2-tl"><small>Szerviz</small><b>${sz}</b><i class="st2-hal">✅ megtörtént</i><div class="bar"><span style="width:${sz / mx * 100}%"></span></div></div>
        <div class="st2-tl"><small>Kötés szervizből</small><b>${k}</b>${p == null ? '<i class="st2-hal">–</i>' : `<i class="${c}">→ ${Math.round(p * 100)}% átjutás</i>`}<div class="bar"><span style="width:${k / mx * 100}%"></span></div></div></div>`;
}
function stTolcser(f){
    const l = [['Kontakt', f.kontakt, `${f.hivott} hívásból`], ['Időpont', f.idopont], ['Elemzés', f.elemzes], ['Tanácsadás', f.ta], ['Kötés', f.kotes]];
    const mx = Math.max(1, ...l.map(x => x[1]));
    return `<div class="st2-tolcser">${l.map(([n, v, al], i) => { const elo = i ? l[i - 1][1] : 0, p = i && elo ? v / elo : null;
        const c = p == null ? '' : p >= .6 ? 'ok' : p >= .4 ? 'fi' : 'ro';
        return `<div class="st2-tl"><small>${n}</small><b>${v}</b>${i ? (p == null ? '<i class="st2-hal">–</i>' : `<i class="${c}">→ ${Math.round(p * 100)}% átjutás</i>`) : `<i class="st2-hal">${esc(al)}</i>`}<div class="bar"><span style="width:${v / mx * 100}%"></span></div></div>`; }).join('')}</div>
        ${stSzervizAg(f.szerviz || 0, f.szkotes || 0)}`;
}
function stMatrix(emb, adat, atl){
    const csop = []; ST_M.forEach(mt => { const u = csop[csop.length - 1]; if(u && u.n === mt.cs) u.db++; else csop.push({ n: mt.cs, db: 1 }); });
    const sorok = emb.map((e, i) => { const x = adat[i];
        if(!x) return `<tr><td class="nev"><b>${esc(e.name)}</b><small>nem sikerült betölteni</small></td>${ST_M.map(() => '<td>–</td>').join('')}<td></td></tr>`;
        const elt = ST_M.filter(mt => { const c = stOsztaly(mt, x.m[mt.k]); return c === 'ro' || c === 'fi'; }).length;
        return `<tr data-stmt="${esc(e.uid)}" title="Részletek: ${esc(e.name)}"><td class="nev"><b>${esc(e.name)}</b><small>${x.elemz.length} elemzés · ${x.tal.length} mért találkozó${x.vanPill ? '' : ' · nincs naptár-adat'}</small></td>
            ${ST_M.map(mt => { const v = x.m[mt.k]; return `<td>${v == null ? '<span class="st2-c ures">–</span>' : `<span class="st2-c ${stOsztaly(mt, v)}">${stSzam(mt, v)}</span>`}</td>`; }).join('')}
            <td class="jel">${elt ? `${elt} eltérés` : '<span class="okj">✓ rendben</span>'}</td></tr>`; }).join('');
    return `<div class="st2-kar">
        <div class="st2-mx-w"><table class="st2-mx"><thead><tr class="csop"><th class="nev"></th>${csop.map(c => `<th colspan="${c.db}">${esc(c.n)}</th>`).join('')}<th></th></tr>
        <tr><th class="nev">Munkatárs</th>${ST_M.map(mt => `<th title="${esc(mt.n + ' – ' + mt.info)}">${esc(mt.r)}<span class="sav">${stSavSzoveg(mt) ? 'jó: ' + esc(stSavSzoveg(mt)) : esc(mt.me)}</span></th>`).join('')}<th>Figyelni</th></tr></thead>
        <tbody>${sorok}</tbody><tfoot><tr><td class="nev">Csapatátlag</td>${ST_M.map(mt => `<td>${stSzam(mt, atl[mt.k])}</td>`).join('')}<td></td></tr></tfoot></table></div>
        <div class="st2-jelm"><span><i style="background:#cdebd7"></i>jó tartományban</span><span><i style="background:#fbe2bd"></i>kicsit kilóg (20%-on belül)</span><span><i style="background:#f8caca"></i>jelentősen kilóg</span><span class="jobb">A jó tartományt a Beállítások → Statisztikai tartomány alatt állítod be</span></div></div>`;
}
function stUlesHtml(x, csOldal){
    const { r, u, o } = x, sz = u.sz || [], SZIN = { fuzet: '#1f5fd0', prezi: '#7c3aed', ajanlas: '#0d9488' };
    // a szakaszok és a köztük lévő szünetek időrendben
    const lista = []; let t = u.t0;
    sz.slice().sort((a, b) => a[3] - b[3]).forEach(s => { if(s[3] - t >= 60000) lista.push({ szunet: 1, t0: t, t1: s[3] }); lista.push({ s, t0: s[3], t1: s[4] }); t = Math.max(t, s[4]); });
    const fal = Math.max(1, (u.t1 || u.t0) - u.t0);
    const sav = lista.map(y => `<span class="${y.szunet ? 'sz' : ''}" style="flex:${y.t1 - y.t0};${y.szunet ? '' : 'background:' + SZIN[y.s[2]]}" title="${esc(stOra(y.t0) + '–' + stOra(y.t1) + ' ' + (y.szunet ? 'szünet' : y.s[1]))}">${(y.t1 - y.t0) / fal > 0.04 ? Math.round((y.t1 - y.t0) / 60000) + 'p' : ''}</span>`).join('');
    const RESZ = { fuzet: 'füzet', prezi: 'prezentáció', ajanlas: 'ajánlás' };
    const sorok = lista.map(y => { const p = Math.round((y.t1 - y.t0) / 60000);
        if(y.szunet) return `<div class="e gap"><span class="t">${stOra(y.t0)} – ${stOra(y.t1)}</span><span class="n">szünet / tétlen (nem számít bele)</span><span class="d">${p} p</span><span></span></div>`;
        const cs = csOldal[y.s[0]], cp = cs ? cs.ms / cs.db / 60000 : null, c = cp == null ? '' : p < cp * 0.7 ? 'ro' : p > cp * 1.5 ? 'fi' : 'ok';
        return `<div class="e" style="--c:${SZIN[y.s[2]]}"><span class="t">${stOra(y.t0)} – ${stOra(y.t1)}</span><span class="n">${esc(y.s[1])}<small>${RESZ[y.s[2]] || ''}</small></span><span class="d">${p || '<1'} p</span><span class="c">${cp != null ? `<span class="st2-c ${c}">csapat ${Math.round(cp)} p</span>` : ''}</span></div>`; }).join('');
    return `<div class="st2-idv"><div class="sav">${sav}</div><div class="ora"><span>${stOra(u.t0)}</span><span>${stOra(u.t1 || u.t0)}</span></div>
        <div class="st2-tl2"><div class="e hat"><span class="t">${stOra(u.t0)}</span><span class="n"><b>Találkozó kezdete</b><small>${esc(r.name || '')}</small></span><span></span><span></span></div>${sorok}
        <div class="e hat"><span class="t">${stOra(u.t1 || u.t0)}</span><span class="n"><b>Találkozó vége</b></span><span></span><span></span></div></div>
        <div class="st2-osz"><div><b>${stPerc(o.fal)}</b>teljes találkozó</div><div><b>${stPerc(o.aktiv)}</b>aktív idő</div><div><b>${stPerc(o.szunet)}</b>szünet</div><div><b>${stPerc(o.fuzet)}</b>elemzőfüzet</div><div><b>${stPerc(o.prezi)}</b>prezentáció</div><div><b>${stPerc(o.ajanlas)}</b>ajánlási oldal</div>
        <div class="jelm"><span><i style="background:#1f5fd0"></i>füzet</span><span><i style="background:#7c3aed"></i>prezentáció</span><span><i style="background:#0d9488"></i>ajánlás</span></div></div></div>`;
}
function stTalalkozok(x, csOldal, tog){
    if(!x.ulesek.length) return `<div class="st2-kar"><h3>Találkozók – időbélyegekkel${tog || ''}</h3><p class="st2-ures">Ebben az időszakban nincs mért találkozó. A mérés az elemzőfüzet, a cégbemutató és az ajánláskérő megnyitásakor indul (2026 decemberétől).</p></div>`;
    const SZIN = { fuzet: '#1f5fd0', prezi: '#7c3aed', ajanlas: '#0d9488' };
    const lat = stTalMind ? x.ulesek : x.ulesek.slice(0, 5);
    const sorok = lat.map(y => { const id = (y.r.id || '') + ':' + y.u.t0, ny = stNyitUles === id, d = new Date(y.u.t0);
        const menet = `<div class="mini">${(y.u.sz || []).slice().sort((a, b) => a[3] - b[3]).map(s => `<span style="flex:${s[4] - s[3]};background:${SZIN[s[2]]}"></span>`).join('')}</div>`;
        return `<tr class="${ny ? 'nyit' : ''}" data-stules="${esc(id)}"><td class="nyil">${ny ? '▾' : '▸'}</td><td><b>${esc(d.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric', weekday: 'short' }))}</b></td><td><b>${esc(y.r.name || 'Névtelen')}</b></td>
            <td>${stOra(y.u.t0)} – ${stOra(y.u.t1 || y.u.t0)}</td><td><b>${stPerc(y.o.fal)}</b></td><td>${stPerc(y.o.fuzet)}</td><td>${stPerc(y.o.prezi)}</td><td>${stPerc(y.o.ajanlas)}</td><td>${stPerc(y.o.szunet)}</td><td>${menet}</td></tr>`
            + (ny ? `<tr class="reszl"><td colspan="10">${stUlesHtml(y, csOldal)}</td></tr>` : ''); }).join('');
    return `<div class="st2-kar"><h3>Találkozók – időbélyegekkel${tog || ''}<small>Kattints egy sorra: mettől meddig tartott, és mi volt közben · a fenti számok ugyanebből jönnek</small></h3>
        <div class="st2-mx-w"><table class="st2-tal"><thead><tr><th></th><th>Nap</th><th>Ügyfél</th><th>Mettől – meddig</th><th>Összesen</th><th>Füzet</th><th>Prezi</th><th>Ajánlás</th><th>Szünet</th><th>Menet</th></tr></thead><tbody>${sorok}</tbody></table></div>${x.ulesek.length > 5 ? `<button type="button" class="st2-tobb-gomb" data-sttalmind>${stTalMind ? 'Csak az utolsó 5' : `Mind a ${x.ulesek.length} találkozó`}</button>` : ''}</div>`;
}
// átlagos találkozó: minden oldal átlagosan hányadik perctől hányadikig tart (a találkozó kezdetéhez képest)
function stAtlagUles(x, csOldal){
    const n = x.ulesek.length;
    if(!n) return '';
    const SZIN = { fuzet: '#1f5fd0', prezi: '#7c3aed', ajanlas: '#0d9488' }, RESZ = { fuzet: 'füzet', prezi: 'prezentáció', ajanlas: 'ajánlás' };
    const m = {}; let fal = 0, szunet = 0;
    x.ulesek.forEach(({ u, o }) => { fal += o.fal; szunet += o.szunet; const latott = {};
        (u.sz || []).forEach(([k, nev, resz, t0, t1]) => { const y = m[k] || (m[k] = { k, nev, resz, kezd: 0, hossz: 0, db: 0 });
            y.hossz += t1 - t0; if(!latott[k]){ latott[k] = 1; y.kezd += t0 - u.t0; y.db++; } }); });
    const l = Object.values(m).map(y => ({ ...y, kezd: y.kezd / y.db, hossz: y.hossz / y.db })).sort((a, b) => a.kezd - b.kezd);
    const atlFal = fal / n, f = ms => { const p = Math.round(ms / 60000); return `${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')}`; };
    const pp = ms => { const p = ms / 60000; return p < 1 ? '<1 p' : (Math.round(p * 10) / 10).toLocaleString('hu-HU') + ' p'; };
    // időrendben, a köztük lévő (≥ 1 perces) szünetekkel
    const lista = []; let t = 0;
    l.forEach(y => { if(y.kezd - t >= 60000) lista.push({ szunet: 1, kezd: t, hossz: y.kezd - t }); lista.push(y); t = Math.max(t, y.kezd + y.hossz); });
    if(atlFal - t >= 60000) lista.push({ szunet: 1, kezd: t, hossz: atlFal - t });
    const sav = lista.map(y => `<span${y.szunet ? ' class="sz"' : ''} style="flex:${y.hossz};${y.szunet ? '' : 'background:' + SZIN[y.resz]}" title="${esc((y.szunet ? 'szünet / tétlen' : y.nev) + ': ' + pp(y.hossz))}">${y.hossz / Math.max(1, atlFal) > 0.05 ? Math.round(y.hossz / 60000) + 'p' : ''}</span>`).join('');
    const sorok = lista.map(y => { if(y.szunet) return `<div class="e gap"><span class="t">${f(y.kezd)} – ${f(y.kezd + y.hossz)}</span><span class="n">szünet / tétlen (nem számít bele)</span><span class="d">${pp(y.hossz)}</span><span></span></div>`;
        const cs = csOldal[y.k], cp = cs ? cs.ms / cs.db : null, c = cp == null ? '' : y.hossz < cp * 0.7 ? 'ro' : y.hossz > cp * 1.5 ? 'fi' : 'ok';
        return `<div class="e" style="--c:${SZIN[y.resz]}"><span class="t">${f(y.kezd)} – ${f(y.kezd + y.hossz)}</span><span class="n">${esc(y.nev)}<small>${RESZ[y.resz] || ''}${y.db < n ? ` · ${y.db} / ${n} találkozón` : ''}</small></span><span class="d">${pp(y.hossz)}</span><span class="c">${cp != null ? `<span class="st2-c ${c}">csapat ${pp(cp)}</span>` : ''}</span></div>`; }).join('');
    return `<div class="st2-kar"><h3>Átlagos találkozó – időbélyegekkel<small>${n} mért találkozó átlaga · az idő a találkozó kezdetétől számít (óra:perc)</small></h3>
        <div class="st2-idv"><div class="sav">${sav}</div><div class="ora"><span>0:00</span><span>${f(atlFal)}</span></div>
        <div class="st2-tl2"><div class="e hat"><span class="t">0:00</span><span class="n"><b>Találkozó kezdete</b></span><span></span><span></span></div>${sorok}
        <div class="e hat"><span class="t">${f(atlFal)}</span><span class="n"><b>Találkozó vége</b><small>átlagosan</small></span><span></span><span></span></div></div>
        <div class="st2-osz"><div><b>${stPerc(atlFal)}</b>átlagos találkozó</div><div><b>${stPerc(szunet / n)}</b>átlagos szünet</div>
        <div class="jelm"><span><i style="background:#1f5fd0"></i>füzet</span><span><i style="background:#7c3aed"></i>prezentáció</span><span><i style="background:#0d9488"></i>ajánlás</span></div></div></div></div>`;
}
// ===== Aktivitás (a korábbi Control): 10 perces / 2 órás / oldalon töltött idő =====
// oszlopok: hétnél napok, hónapnál hetek, teljes időszaknál hónapok
function stOszlopok(s, e){
    const l = [];
    if(stIdo === 'het'){ for(let d = new Date(s); d < e; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))
        l.push({ c: CTRL_NAPN[(d.getDay() + 6) % 7], al: String(d.getDate()), tol: new Date(d), ig: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), cel: 10 }); return l; }
    if(stIdo === 'ho'){ let d = new Date(s);
        while(d < e){ const v = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (7 - (d.getDay() + 6) % 7)); const ig = v < e ? v : e;
            l.push({ c: `${d.getDate()}–${new Date(ig - 1).getDate()}`, al: 'hét', tol: d, ig }); d = ig; } return l; }
    for(let d = new Date(s); d < e; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) l.push({ c: d.toLocaleDateString('hu-HU', { month: 'short' }).replace('.', ''), al: '', tol: d, ig: new Date(d.getFullYear(), d.getMonth() + 1, 1) });
    return l;
}
async function stAktivitas(uid, s, e){
    const docs = await Promise.all(stHonapok(s, e).map(h => typeof window.sfAktivitasOlvas === 'function' ? window.sfAktivitasOlvas(`${uid}_nap_${h}`).catch(() => null) : null));
    const nk = {}; docs.forEach(x => Object.entries((x && x.napok) || {}).forEach(([k, v]) => { nk[k] = { p10: v.p10 || 0, p2: v.p2 || 0, ossz: v.ossz || 0, tp: v.tp || 0 }; }));
    const most = uid === (window.sfCurrentUser || {}).uid && window.sfAktivitasMost ? window.sfAktivitasMost() : null;
    if(most && most.nap){ const x = nk[most.nap] || (nk[most.nap] = { p10: 0, p2: 0, ossz: 0, tp: 0 }); x.p10 += most.p10 || 0; x.p2 += most.p2 || 0; x.ossz += most.ossz || 0; x.tp += most.tp || 0; }
    return nk;
}
const stNapok = (s, e) => { const l = []; for(let d = new Date(s); d < e && l.length < 400; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) l.push(d); return l; };
// perc → rövid felirat (10 órától órában, hogy a kártya oszlopaiba beférjen)
const stPercF = p => !p ? '–' : p >= 600 ? Math.round(p / 60) + 'ó' : p + '′';
function stMkKartya(e, x, akt, cols, egy, jobb){
    const ossz = (c, k) => Object.entries(akt || {}).reduce((t, [nap, v]) => { const d = new Date(nap + 'T12:00:00'); return d >= c.tol && d < c.ig ? t + (v[k] || 0) : t; }, 0);
    const ma = stYmd(new Date());
    const sor = (nev, k) => { const l = cols.map(c => ossz(c, k)), o = l.reduce((a, v) => a + v, 0);
        return `<tr><th>${nev}</th>${l.map((v, i) => { const p = ctrlPerc(v), c = cols[i]; return `<td class="${p ? '' : 'n'}${k === 'p10' && c.cel && p >= c.cel ? ' g' : ''}${stIdo === 'het' && stYmd(c.tol) === ma ? ' ma' : ''}">${stPercF(p)}</td>`; }).join('')}<td class="o">${stPercF(ctrlPerc(o))}</td></tr>`; };
    const sum = k => ctrlPerc(Object.entries(akt || {}).reduce((t, [nap, v]) => { const d = new Date(nap + 'T12:00:00'); return d >= cols[0].tol && d < cols[cols.length - 1].ig ? t + (v[k] || 0) : t; }, 0));
    let pill = '', pont = '';
    if(x){
        const l = ST_M.map(mt => ({ mt, v: x.m[mt.k], d: stElteres(mt, x.m[mt.k]) })).filter(y => y.d != null);
        const rossz = l.filter(y => y.d > 0).sort((a, b) => b.d - a.d), jo = l.filter(y => y.d === 0);
        pill = (rossz.length ? rossz.slice(0, 3) : jo.slice(0, 3)).map(y => `<span class="${y.d === 0 ? 'ok' : y.d > 0.2 ? 'ro' : 'fi'}">${esc(y.mt.r)} <em>${stSzam(y.mt, y.v)}${y.mt.me === '%' ? '%' : ' ' + esc(y.mt.me)}</em></span>`).join('');
        if(!pill) pill = '<span class="ures">Még nincs mért mutató ebben az időszakban</span>';
        const c = !l.length ? '' : rossz.filter(y => y.d > 0.2).length >= 3 ? 'ro' : rossz.length ? 'fi' : 'ok';
        pont = l.length ? `<span class="pont ${c}">${jo.length} / ${l.length} jó</span>` : '';
    }
    const belso = `<div class="fej"><span class="av">${esc(initialsTt(e.name))}</span><b>${esc(e.name)}<small>${x ? `${x.elemz.length} elemzés · ${x.tal.length} mért találkozó` : ''}</small></b>${pont}</div>
        <div class="sum"><i class="c10">10 perces ${stPercF(sum('p10'))}</i><i class="c2">2 órás ${stPercF(sum('p2'))}</i><i class="co">oldalon ${stPercF(sum('ossz'))}</i>${sum('tp') ? `<i class="ctp" title="A telefonparty alatt (naptár szerint vagy kézi indítással) töltött aktív idő">telefonparty ${stPercF(sum('tp'))}</i>` : ''}</div>
        <div class="st2-mk-tk"><table><thead><tr><th></th>${cols.map(c => `<th>${esc(c.c)}${c.al ? `<small>${esc(c.al)}</small>` : ''}</th>`).join('')}<th>Össz.</th></tr></thead>
        <tbody>${sor('10 perces', 'p10')}${sor('2 órás', 'p2')}${sor('Oldalon', 'ossz')}${sor('Telefonparty', 'tp')}</tbody></table></div>
        ${x && !jobb ? `<div class="mut">${pill}</div>` : ''}`;
    return `<div class="st2-mk${egy ? ' egy' : ''}${jobb ? ' mt2-hos' : ''}"${egy ? '' : ` data-stmt="${esc(e.uid)}" title="Részletek: ${esc(e.name)}"`}>${jobb ? `<div class="mt2-hero"><div>${belso}</div><div>${jobb}</div></div>` : belso}</div>`;
}
// lenyitható blokk (a nyitottság megmarad)
let stDetNyit = store.load('sf_st_det', { matrix: 1 });
const stDet = (k, cim, al, belso) => `<details class="st2-det" data-stdet="${k}"${stDetNyit[k] ? ' open' : ''}><summary><b>${cim}</b><small>${al}</small></summary><div class="st2-det-b">${belso}</div></details>`;
document.addEventListener('toggle', e => { const d = e.target; if(!d || !d.matches || !d.matches('details[data-stdet]')) return;
    stDetNyit[d.dataset.stdet] = d.open ? 1 : 0; store.save('sf_st_det', stDetNyit); }, true);

// ===== Munkatárs nézet: minden blokk munkatárs-kártya formában =====
let stTalMind = false;
const stMtF = (mt, v) => v == null ? '–' : stSzam(mt, v) + (mt.me === '%' ? '%' : mt.me === 'perc' ? '′' : mt.me === 'nap' ? ' n' : '');
const stMkFej = (ikon, szin, cim, al, pont) => `<div class="fej"><span class="ikon" style="background:${szin}1f;color:${szin}">${ikon}</span><b>${cim}<small>${al}</small></b>${pont || ''}</div>`;
const stPont = (jo, db) => db ? `<span class="pont ${jo === db ? 'ok' : jo * 2 >= db ? 'fi' : 'ro'}">${jo} / ${db} jó</span>` : '';
function stMtFejl(x, atl){
    const l = ST_M.map(mt => ({ mt, v: x.m[mt.k], d: stElteres(mt, x.m[mt.k]) })).filter(y => y.d > 0).sort((a, b) => b.d - a.d).slice(0, 3);
    return `<div class="mt2-fc">Ahol most a legtöbbet lehet javítani</div><div class="mt2-fl">${l.length ? l.map(({ mt, v, d }) =>
        `<div class="${d > 0.2 ? '' : 'fi'}"><b>${esc(mt.n)}: ${stMtF(mt, v)}</b>jó: ${esc(stSavSzoveg(mt) || '–')} · csapat: ${stMtF(mt, atl[mt.k])} — ${esc(mt.jav)}</div>`).join('')
        : '<div class="ok"><b>Minden mért mutató a jó tartományban</b>vagy még nincs elég adat ebben az időszakban.</div>'}</div>`;
}
// ---- dobozonként „Tábla | Csúszka” kapcsoló (eszközönként megjegyezve) ----
let stDobozNezet = store.load('sf_st_doboz', {});
const stCs = (k, alap) => (stDobozNezet[k] || alap || 'tb') === 'cs';
const stTog = (k, alap) => { const cs = stCs(k, alap);
    return `<span class="mt2-tog" role="tablist" aria-label="Nézet"><button type="button" data-sttog="${k}" data-v="tb" class="${cs ? '' : 'on'}" title="Táblázat">▦ Tábla</button><button type="button" data-sttog="${k}" data-v="cs" class="${cs ? 'on' : ''}" title="Csúszkák">▬ Csúszka</button></span>`; };
// fő kapcsoló: az összes doboz egyszerre Tábla vagy Csúszka
const ST_DOBOZ_K = [['tolcser'], ['g10'], ['gido'], ['gelemz'], ['egyeb'], ['tal'], ['oldal', 'cs'], ['tiz', 'cs']];
function stFoKapcs(){
    const cs = ST_DOBOZ_K.filter(([k, a]) => stCs(k, a)).length, mind = cs === ST_DOBOZ_K.length, egyik = cs === 0;
    return `<div class="st3-fokap"><span>Minden doboz:</span><div class="sf-seg" role="group" aria-label="Minden doboz nézete"><button type="button" data-stmind="tb" class="${egyik ? 'on' : ''}">▦ Tábla</button><button type="button" data-stmind="cs" class="${mind ? 'on' : ''}">▬ Csúszka</button></div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('.stat-gyoker [data-stmind]'); if(!b) return;
    ST_DOBOZ_K.forEach(([k]) => { stDobozNezet[k] = b.dataset.stmind; }); store.save('sf_st_doboz', stDobozNezet); statUjra(); });
document.addEventListener('click', e => { const b = e.target.closest('.stat-gyoker [data-sttog]'); if(!b) return;
    stDobozNezet[b.dataset.sttog] = b.dataset.v; store.save('sf_st_doboz', stDobozNezet); statUjra(); });
// egy csúszka („A” terv): fölötte a név és nagy számmal az érték, alatta vastag sáv –
// zöld mező = jó tartomány, színes sáv = a munkatárs, fekete vonal = a csapat
const stCsSzam = x => x == null ? '…' : (Math.round(x * 10) / 10).toLocaleString('hu-HU');
function stCsSor({ nev, cim, v, cs, max, lo, hi, c, vF, csF, savF, csCim = 'csapat' }){
    max = max > 0 ? max : 1;
    const p = x => Math.max(0, Math.min(100, x / max * 100)), van = lo != null || hi != null;
    if(!c && v != null && van) c = (lo == null || v >= lo) && (hi == null || v <= hi) ? 'ok' : '';
    const sav = savF != null ? savF : van ? `${stCsSzam(lo)}–${stCsSzam(hi)}` : '';
    const al = sav || (cs != null && csF != null && csF !== '') || (csF && cs == null);
    // szóval is: jó / kicsit kevés / kevés / kicsit sok / sok
    const szo = v == null || !c || c === 'pz' ? '' : c === 'ok' ? (hi != null && v > hi ? 'jó · a cél fölött' : 'jó') : `${c === 'fi' ? 'kicsit ' : ''}${lo != null && v < lo ? 'kevés' : 'sok'}`;
    return `<div class="mt2-a-s"><div class="fe"><span${cim ? ` title="${esc(cim)}"` : ''}>${esc(nev)}</span><b class="${v == null ? 'n' : c || ''}">${szo ? `<em class="mt2-szo ${c}">${szo}</em>` : ''}${v == null ? '–' : vF}</b></div>
        <div class="mt2-a-sv">${van ? `<s style="left:${p(lo ?? 0)}%;width:${p(hi ?? max) - p(lo ?? 0)}%"></s>` : ''}${cs != null ? `<u style="left:${p(cs)}%" title="csapat"></u>` : ''}${v != null ? `<i class="${c || ''}" style="left:${p(v)}%"></i>` : ''}</div>
        ${al ? `<div class="al"><span>${sav ? 'jó: ' + sav : ''}</span><span>${csF != null && csF !== '' ? `${csCim}: ${csF}` : ''}</span></div>` : ''}</div>`;
}
const stCsTabla = sorok => `<div class="mt2-a">${sorok}</div>`;
const stCsJelm = (szoveg, csap) => `<div class="mt2-jav mt2-jelm"><span><s></s>jó tartomány</span><span><i></i>${csap ? 'csapatátlag' : stNezet === 'mt' && (ctrlEmberek(true).find(e => e.uid === stEmber) || {}).sajat ? 'te' : 'a munkatárs'}</span>${csap ? '' : '<span><u></u>csapatátlag</span>'}<span><em class="ok">●</em>jó <em class="fi">●</em>kicsit kilóg <em class="ro">●</em>kilóg</span>${szoveg ? `<span>${szoveg}</span>` : ''}</div>`;
// egy mutató csúszkája (a jó tartománnyal)
function stMtCsuszka(mt, v, cs, kilogSz){
    const sv = stSavOf(mt);
    const vals = [v, cs, sv.lo, sv.hi].filter(x => x != null && isFinite(x));
    let max = Math.max(1, ...vals) * 1.2; if(mt.me === '%' && Math.max(0, ...vals) <= 100) max = 100;
    return stCsSor({ nev: mt.n, cim: mt.info, v, cs, max, lo: sv.lo, hi: sv.ir === 'tobb' ? null : sv.hi, c: stOsztaly(mt, v), vF: stMtF(mt, v), csF: kilogSz != null ? kilogSz : stMtF(mt, cs), csCim: kilogSz != null ? 'kilóg' : 'csapat', savF: stSavSzoveg(mt) });
}
function stMtTolcser(f, fc){
    const l = [['Hívott', 'hivott'], ['Kontakt', 'kontakt'], ['Időpont', 'idopont'], ['Elemzés', 'elemzes'], ['Tanácsadás', 'ta'], ['Kötés', 'kotes']];
    const at = (o, i) => { if(!i) return null; const e = o[l[i - 1][1]]; return e ? o[l[i][1]] / e * 100 : null; };
    const cl = p => p == null ? '' : p >= 60 ? 'ok' : p >= 40 ? 'fi' : 'ro';
    const fej = stMkFej('⇣', '#1f5fd0', 'Tölcsér', 'hívott → kontakt → időpont → elemzés → tanácsadás → kötés · szerviz → kötés', stTog('tolcser'));
    const szp = o => o.szerviz ? (o.szkotes || 0) / o.szerviz * 100 : null;
    if(stCs('tolcser')){
        const max = Math.max(100, ...l.map((_, i) => Math.max(at(f, i) || 0, at(fc, i) || 0))) * 1.05;
        return `<div class="st2-mk egy mt2-blokk">${fej}${stCsTabla(l.slice(1).map((y, j) => { const i = j + 1, p = at(f, i), pc = at(fc, i);
            return stCsSor({ nev: `${l[i - 1][0]} → ${y[0]}`, v: p, cs: pc, max, c: cl(p), vF: p == null ? '–' : `${Math.round(p)}% <small>(${f[y[1]]} db)</small>`, csF: pc == null ? '–' : Math.round(pc) + '%' }); }).join('')
            + (() => { const p = szp(f), pc = szp(fc); return stCsSor({ nev: 'Szerviz → Kötés', v: p, cs: pc, max: Math.max(max, p || 0, pc || 0), c: cl(p), vF: p == null ? '–' : `${Math.round(p)}% <small>(${f.szkotes || 0} / ${f.szerviz} db)</small>`, csF: pc == null ? '–' : Math.round(pc) + '%' }); })(), 'Átjutás')}
            ${stCsJelm('sáv: az előző lépésből átjutók aránya, zárójelben a darabszám')}</div>`;
    }
    return `<div class="st2-mk egy mt2-blokk">${fej}
        <div class="st2-mk-tk"><table><thead><tr><th class="mt2-nv"></th>${l.map(([n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
        <tr><th>Darab</th>${l.map(([, k]) => `<td>${f[k]}</td>`).join('')}</tr>
        <tr><th>Átjutás</th>${l.map((_, i) => { const p = at(f, i); return p == null ? '<td class="n">–</td>' : `<td><span class="b ${cl(p)}">${Math.round(p)}%</span></td>`; }).join('')}</tr>
        <tr><th>Csapat</th>${l.map((_, i) => { const p = at(fc, i); return `<td class="csp">${p == null ? '–' : Math.round(p) + '%'}</td>`; }).join('')}</tr></tbody></table></div>
        <div class="st2-mk-tk st2-szag-t"><table><thead><tr><th class="mt2-nv"></th><th>Szerviz <small>✅ megtörtént</small></th><th>Kötés <small>szervizből</small></th></tr></thead><tbody>
        <tr><th>Darab</th><td>${f.szerviz || 0}</td><td>${f.szkotes || 0}</td></tr>
        <tr><th>Átjutás</th><td class="n">–</td>${(() => { const p = szp(f); return p == null ? '<td class="n">–</td>' : `<td><span class="b ${cl(p)}">${Math.round(p)}%</span></td>`; })()}</tr>
        <tr><th>Csapat</th><td class="csp">–</td><td class="csp">${szp(fc) == null ? '–' : Math.round(szp(fc)) + '%'}</td></tr></tbody></table></div></div>`;
}
function stMtCsoport(kulcs, ikon, szin, cim, al, kulcsok, x, xs, atl, cols, csap){
    // csapat nézetben (csap = { emb, adat }): az utolsó oszlop azt mutatja, ki lóg ki a jó tartományból
    const kilog = mt => csap ? csap.emb.filter((e, i) => csap.adat[i] && stElteres(mt, csap.adat[i].m[mt.k]) > 0).map(e => stTiszta(e.name)) : [];
    const l = ST_M.filter(mt => kulcsok.includes(mt.k));
    const mert = l.filter(mt => stElteres(mt, x.m[mt.k]) != null), jo = mert.filter(mt => stElteres(mt, x.m[mt.k]) === 0).length;
    const cella = (mt, v, f) => { const c = stOsztaly(mt, v); return v == null ? '<td class="n">–</td>' : `<td${f ? ' class="f"' : ''}>${c ? `<span class="b ${c}">${stMtF(mt, v)}</span>` : stMtF(mt, v)}</td>`; };
    const osszN = stIdo === 'het' ? 'Hét' : stIdo === 'ho' ? 'Hó' : 'Össz.';
    const rossz = l.map(mt => ({ mt, d: stElteres(mt, x.m[mt.k]) })).filter(y => y.d > 0).sort((a, b) => b.d - a.d)[0];
    const jav = `<div class="mt2-jav">${rossz ? `<b>Javaslat:</b> ${esc(rossz.mt.jav)} (${esc(rossz.mt.n)}: ${stMtF(rossz.mt, x.m[rossz.mt.k])}).` : mert.length ? '<b>Rendben:</b> minden mért mutató a jó tartományban.' : 'Ebben az időszakban még nincs mért adat.'}</div>`;
    const fej = stMkFej(ikon, szin, cim, al, stPont(jo, mert.length) + stTog(kulcs));
    if(stCs(kulcs)) return `<div class="st2-mk egy mt2-blokk">${fej}${stCsTabla(l.map(mt => csap ? stMtCsuszka(mt, x.m[mt.k], null, kilog(mt).join(', ') || (stSavSzoveg(mt) ? 'senki' : '')) : stMtCsuszka(mt, x.m[mt.k], atl[mt.k])).join(''))}${stCsJelm(null, !!csap)}${jav}</div>`;
    return `<div class="st2-mk egy mt2-blokk">${fej}
        <div class="st2-mk-tk"><table><thead><tr><th class="mt2-nv"></th>${cols.map(c => `<th>${esc(c.c)}${c.al ? `<small>${esc(c.al)}</small>` : ''}</th>`).join('')}<th class="mt2-o">${osszN}</th><th class="mt2-j">Jó</th><th class="mt2-j">${csap ? 'Kilóg' : 'Csapat'}</th></tr></thead>
        <tbody>${l.map(mt => `<tr><th class="nv" title="${esc(mt.info)}">${esc(mt.n)}</th>${xs.map(y => cella(mt, y ? y.m[mt.k] : null)).join('')}${cella(mt, x.m[mt.k], true)}<td class="jo">${esc(stSavSzoveg(mt) || '–')}</td><td class="csp"${csap ? ` title="${esc(kilog(mt).join(', ') || 'senki')}"` : ''}>${csap ? (kilog(mt).length ? `<b class="st3-kilog">${kilog(mt).length} fő</b>` : '–') : stMtF(mt, atl[mt.k])}</td></tr>`).join('')}</tbody></table></div>${jav}</div>`;
}
function stMtEgyeb(x, pz){
    const cel = x.celDb ? EF_CELOK.map(([k, n]) => ({ n, p: (x.celek[k] || 0) / x.celDb * 100 })).filter(c => c.p > 0).sort((a, b) => b.p - a.p) : [];
    const nev = k => (EF_FEJ.find(f => f[0] === k) || [k, k])[1];
    const kih = Object.entries(x.kihagy).sort((a, b) => b[1] - a[1]);
    const ido = typeof ctrlIdo === 'function' ? ctrlIdo : sec => Math.round(sec / 60) + '′';
    const fej = stMkFej('◎', '#15803d', 'Célok, kihagyott fejezetek, prezentációk', `${x.elemz.length} elemzésből`, stTog('egyeb'));
    if(stCs('egyeb')){
        const n = Math.max(1, x.elemz.length), pzMax = Math.max(1, ...(pz || []).map(r => r.db));
        const blokk = (cim, sorok, ures) => `<div class="mt2-cs"><small>${cim}</small>${sorok ? stCsTabla(sorok, '', '') : `<i class="mt2-ures">${ures}</i>`}</div>`;
        return `<div class="st2-mk egy mt2-blokk">${fej}
            ${blokk('A kiválasztott 2 cél – hány elemzésnél', cel.map(c => stCsSor({ nev: c.n, v: c.p, max: 100, vF: Math.round(c.p) + '%' })).join(''), 'még nincs kiválasztott cél')}
            ${blokk('Kihagyott fejezetek', kih.map(([k, db]) => stCsSor({ nev: nev(k), v: db, max: n, c: 'ro', vF: db + '×' })).join(''), 'nem hagyott ki fejezetet')}
            ${blokk('Megnyitott prezentációk', (pz || []).map(r => stCsSor({ nev: r.nev, v: r.db, max: pzMax, c: 'pz', vF: r.db + '×', csF: ido(r.sec), csCim: 'vetítés' })).join(''), 'nem nyitott meg prezentációt')}</div>`;
    }
    const sor = (cim, belso) => `<div class="mt2-cs"><small>${cim}</small><div class="mt2-cel">${belso}</div></div>`;
    return `<div class="st2-mk egy mt2-blokk">${fej}
        ${sor('A kiválasztott 2 cél', cel.length ? cel.map(c => `<span>${esc(c.n)} <em>${Math.round(c.p)}%</em></span>`).join('') : '<i>még nincs kiválasztott cél</i>')}
        ${sor('Kihagyott fejezetek', kih.length ? kih.map(([k, db]) => `<span class="ro">${esc(nev(k))} <em>${db}×</em></span>`).join('') : '<i>nem hagyott ki fejezetet</i>')}
        ${sor('Megnyitott prezentációk', (pz || []).length ? pz.map(r => `<span class="pz">${esc(r.nev)} <em>${r.db}× · ${ido(r.sec)}</em></span>`).join('') : '<i>nem nyitott meg prezentációt</i>')}</div>`;
}
// Idő oldalanként – alapból csúszka (fekete vonal = csapat), táblában eltéréssel
function stMtOldalak(x, csOldal){
    const l = Object.entries(x.oldal).map(([k, o]) => ({ k, n: o.n, resz: o.resz, p: o.ms / o.db / 60000, cs: csOldal[k] ? csOldal[k].ms / csOldal[k].db / 60000 : null, elso: o.elso }))
        .sort((a, b) => a.elso - b.elso).slice(0, 30);
    const fej = stMkFej('▤', '#b45309', 'Idő oldalanként', 'találkozónkénti átlag · fekete vonal = csapat', stTog('oldal', 'cs'));
    if(!l.length) return `<div class="st2-mk egy mt2-blokk">${fej}<p class="mt2-ures">Még nincs mért találkozó ebben az időszakban.</p></div>`;
    const pf = v => v == null ? '–' : (Math.round(v * 10) / 10).toLocaleString('hu-HU') + '′';
    const cl = y => y.cs != null && y.p < y.cs * 0.7 ? 'ro' : y.cs != null && y.p > y.cs * 1.5 ? 'fi' : '';
    const lab = '<div class="mt2-jav">Piros: a csapatátlag 70%-a alatt – valószínűleg átsiet rajta. Sárga: másfélszer hosszabb a csapaténál.</div>';
    if(stCs('oldal', 'cs')){ const mx = Math.max(1, ...l.map(y => Math.max(y.p, y.cs || 0))) * 1.1;
        return `<div class="st2-mk egy mt2-blokk">${fej}${stCsTabla(l.map(y => stCsSor({ nev: y.n, v: y.p, cs: y.cs, max: mx, c: cl(y), vF: pf(y.p), csF: pf(y.cs) })).join(''))}${lab}</div>`; }
    return `<div class="st2-mk egy mt2-blokk">${fej}<div class="st2-mk-tk"><table><thead><tr><th class="mt2-nv">Oldal</th><th>Rész</th><th>Ő</th><th>Csapat</th><th>Eltérés</th></tr></thead><tbody>${l.map(y => { const c = cl(y), d = y.cs ? Math.round((y.p / y.cs - 1) * 100) : null;
        return `<tr><th class="nv">${esc(y.n)}</th><td class="csp">${{ fuzet: 'füzet', prezi: 'prezentáció', ajanlas: 'ajánlás' }[y.resz] || ''}</td><td>${c ? `<span class="b ${c}">${pf(y.p)}</span>` : pf(y.p)}</td><td class="csp">${pf(y.cs)}</td><td class="csp">${d == null ? '–' : (d > 0 ? '+' : '') + d + '%'}</td></tr>`; }).join('')}</tbody></table></div>${lab}</div>`;
}
// 10 perces ügyféladatok – alapból csúszka
function stMtTizperces(x){
    const fej = stMkFej('☷', '#0369a1', '10 perces – ügyféladatok', 'kitöltöttség mezőnként (a felhívott ügyfeleknél)', stTog('tiz', 'cs'));
    const c = p => p == null ? '' : p >= 75 ? '' : p >= 50 ? 'fi' : 'ro';
    const kor = `<div class="st2-kor"><div class="st2-korb"><b class="z">${x.korr.tel == null ? '–' : Math.round(x.korr.tel) + '%'}</b><small>időpont teljes adatú ügyfélnél (${x.korr.telDb} hívás)</small></div><div class="st2-korb"><b class="p">${x.korr.hi == null ? '–' : Math.round(x.korr.hi) + '%'}</b><small>időpont hiányos adatú ügyfélnél (${x.korr.hiDb} hívás)</small></div></div>
        <div class="mt2-jav">Teljes adat: legalább 75% kitöltve. Ha a két szám között nagy a különbség, a hiányzó adat miatt nem sikerül a hívás.</div>`;
    if(stCs('tiz', 'cs')) return `<div class="st2-mk egy mt2-blokk">${fej}${stCsTabla(x.mezok.map(([n, p]) => stCsSor({ nev: n, v: p, max: 100, lo: 75, hi: 100, savF: '75–100%', c: c(p), vF: p == null ? '–' : Math.round(p) + '%' })).join(''), 'Kitöltve', '')}${kor}</div>`;
    return `<div class="st2-mk egy mt2-blokk">${fej}<div class="st2-mk-tk"><table><thead><tr><th class="mt2-nv">Mező</th><th>Kitöltve</th><th>Jó</th></tr></thead><tbody>${x.mezok.map(([n, p]) =>
        `<tr><th class="nv">${esc(n)}</th><td>${p == null ? '<span class="n">–</span>' : `<span class="b ${c(p) || 'ok'}">${Math.round(p)}%</span>`}</td><td class="jo">≥ 75%</td></tr>`).join('')}</tbody></table></div>${kor}</div>`;
}
// Találkozók – táblában időbélyegekkel, csúszkán a hosszuk a jó tartományhoz és a csapathoz képest
function stMtTalalkozok(x, csOldal, atl){
    if(!stCs('tal')) return stTalalkozok(x, csOldal, stTog('tal'));
    const mt = ST_M.find(m => m.k === 'talalkozo'), l = stTalMind ? x.ulesek : x.ulesek.slice(0, 8);
    const fej = stMkFej('⏱', '#1f5fd0', 'Találkozók', 'teljes hossz találkozónként · zöld sáv = jó tartomány', stTog('tal'));
    if(!l.length) return `<div class="st2-mk egy mt2-blokk">${fej}<p class="mt2-ures">Ebben az időszakban nincs mért találkozó.</p></div>`;
    const sv = stSavOf(mt), mx = Math.max(sv.hi || 0, atl.talalkozo || 0, ...l.map(y => y.o.fal / 60000)) * 1.1;
    return `<div class="st2-mk egy mt2-blokk">${fej}${stCsTabla(l.map(y => { const p = y.o.fal / 60000, c = stOsztaly(mt, p), d = new Date(y.u.t0);
        return stCsSor({ nev: `${d.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })} · ${y.r.name || 'Névtelen'}`, v: p, cs: atl.talalkozo, max: mx, lo: sv.lo, hi: sv.hi, savF: stSavSzoveg(mt), c, vF: stMtF(mt, p), csF: stMtF(mt, atl.talalkozo) }); }).join(''))}
        ${x.ulesek.length > 8 ? `<button type="button" class="st2-tobb-gomb" data-sttalmind>${stTalMind ? 'Kevesebb' : `Mind a ${x.ulesek.length} találkozó`}</button>` : ''}${stCsJelm('a részletes időbélyegek a Tábla nézetben')}</div>`;
}
let stRajzSzam = 0;
// ===== Statisztika aloldalai: Áttekintés · Folyamat · Munkatársak · Idő és képzés =====
const ST_LAPOK = [['att', 'Áttekintés'], ['foly', 'Folyamat'], ['ido', 'Idő és képzés']];
let stLap = store.load('sf_st_lap', 'att');
// kit nézel: 'cs' = a csapat összesítve, egyébként egy munkatárs (vagy saját magad) uid-ja
let stKor = store.load('sf_st_kor', 'cs');
if(!ST_LAPOK.some(x => x[0] === stLap)) stLap = 'att';
const stLapFulek = () => `<div class="st3-fulek st3-lapok" role="tablist">${ST_LAPOK.map(([k, n]) => `<button type="button" role="tab" data-stlap="${k}" class="${stLap === k ? 'on' : ''}" aria-selected="${stLap === k}">${n}</button>`).join('')}</div>`;
function stKorValaszto(emb){
    if(emb.length < 2) return '';
    const en = emb.find(e => e.sajat), mas = emb.filter(e => !e.sajat), mt = stKor !== 'cs' && !(en && stKor === en.uid);
    return `<div class="sf-seg st3-kor" role="group" aria-label="Kit nézel?"><button type="button" data-stkor="cs" class="${stKor === 'cs' ? 'on' : ''}">Csapat</button>`
        + (en ? `<button type="button" data-stkor="${esc(en.uid)}" class="${stKor === en.uid ? 'on' : ''}">Én</button>` : '')
        + `<label class="st3-kor-sel${mt ? ' on' : ''}"><select data-stember aria-label="Munkatárs"><option value="">Munkatárs</option>${mas.map(e => `<option value="${esc(e.uid)}"${e.uid === stKor ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label></div>`;
}
// a lap címe maga mondja meg, kinek a számait látod
function stKorCim(emb){
    if(stKor === 'cs') return { cim: `<span class="st3-cim"><i class="cs">👥</i><span>Csapat statisztika</span></span>`, al: `${emb.length} fő számai összesítve` };
    const e = emb.find(x => x.uid === stKor) || {};
    return { cim: `<span class="st3-cim"><i>${esc(initialsTt(e.name))}</i><span>${esc(stTiszta(e.name))} <em>statisztikája</em></span></span>`,
        al: `${e.sajat ? 'Saját statisztika' : 'Egyéni statisztika'}${emb.length > 1 ? ' · a csapatátlaghoz képest' : ''}` };
}
const stCimsor = (cim, al) => `<div class="st3-q"><h3>${cim}</h3>${al ? `<small>${al}</small>` : ''}</div>`;
const stTiszta = n => String(n || '').replace(/ \(te\)$/, '');
const stFt = v => (Math.round(v * 10) / 10).toLocaleString('hu-HU');

// --- Havi terv (cél és Van) egy munkatársra, a kiválasztott időszakra ---
const stHaviKert = {};
async function stHavi(uid, d){
    const key = `sf_havi_${uid}_${d.getFullYear()}_${d.getMonth()}`;
    let raw = store.load(key, null);
    if(!raw && window.sfIsConfigured && typeof window.sfGetHaviTerv === 'function'){
        if(!(key in stHaviKert)) stHaviKert[key] = window.sfGetHaviTerv(key.replace(/^sf_havi_/, '')).then(r => { if(r) store.save(key, r); return r || null; }).catch(() => null);
        raw = await stHaviKert[key];
    }
    if(!raw || typeof loadHavi !== 'function') return null;
    const regi = window.sfViewedUid; window.sfViewedUid = uid;
    try { return loadHavi(d); } finally { window.sfViewedUid = regi; }
}
// a Havi terv hónapja, amelyikbe a nap esik (a havi időszak hétfőtől indul, nem 1-jétől)
function stHaviHo(nap){
    let d = new Date(nap.getFullYear(), nap.getMonth(), 1);
    if(typeof haviKezdet !== 'function') return d;
    if(nap < haviKezdet(d.getFullYear(), d.getMonth())) d = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    else if(nap >= haviKezdet(d.getFullYear(), d.getMonth() + 1)) d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    return d;
}
// cél / Van összeg: Hónap = az egész havi terv, Hét = a hétre eső hét(ek)
async function stHaviIdo(uid, s, e){
    if(stIdo === 'teljes' || typeof haviPeriod !== 'function') return null;
    const ho = stIdo === 'ho' ? s : stHaviHo(s), h = await stHavi(uid, ho);
    if(!h) return null;
    const { start, weeks } = haviPeriod(ho), num = v => (typeof haviNum === 'function' ? haviNum(v) : parseFloat(String(v || '').replace(',', '.'))) || 0;
    const o = { cel: Array(8).fill(0), van: Array(8).fill(0), szv: 0, vanAdat: false, celAdat: false };
    for(let w = 0; w < weeks; w++){
        const ws = new Date(start); ws.setDate(start.getDate() + w * 7); const we = new Date(ws); we.setDate(ws.getDate() + 7);
        if(stIdo === 'het' && !(ws < e && we > s)) continue;
        const wk = h.weeks[w] || {};
        for(let i = 0; i < 8; i++){ const c = num((wk.cel || [])[i]), v = num((wk.van || [])[i]); o.cel[i] += c; o.van[i] += v; if(c) o.celAdat = true; if(v) o.vanAdat = true; }
        const sz = num(wk.szv); o.szv += sz; if(sz) o.vanAdat = true;
    }
    const es = num(h.celES); if(stIdo === 'ho' && es){ o.cel[6] = es; o.celAdat = true; }
    return o;
}
// egy munkatárs tény- és célszámai: a Havi terv Van-ja, ha ki van töltve – különben a naptárból számolt adat
function stTeny(x, hv){
    const f = (x && x.funnel) || {};
    const t = hv && hv.vanAdat
        ? { eh: hv.van[6], kotes: hv.van[5], elemzes: hv.van[2], ta: hv.van[4], idopont: hv.van[1], kontakt: hv.van[0], szerviz: hv.szv, forras: 'havi' }
        : { eh: (f.eh || 0) + (f.szeh || 0), kotes: (f.kotes || 0) + (f.szkotes || 0), elemzes: f.elemzes || 0, ta: f.ta || 0, idopont: f.idopont || 0, kontakt: f.kontakt || 0, szerviz: f.szerviz || 0, forras: 'naptar' };
    t.szkotes = f.szkotes || 0; t.szeh = f.szeh || 0;
    t.cel = hv && hv.celAdat ? { eh: hv.cel[6], kotes: hv.cel[5], elemzes: hv.cel[2], ta: hv.cel[4], idopont: hv.cel[1] } : null;
    return t;
}
// az időszakból eltelt rész (a „most kellene tartani” jelhez és az előrejelzéshez)
function stEltelt(s, e){ if(stEltol !== 0 || stIdo === 'teljes') return 1; const m = Date.now(); return Math.max(0.02, Math.min(1, (m - s) / (e - s))); }

// 1 · Hol tartunk a célhoz képest?
function stCelBlokk(T, emb, s, e, egyNev){
    const fr = stEltelt(s, e), most = fr < 1, sum = k => T.reduce((a, t) => a + (t ? t[k] || 0 : 0), 0);
    const celSum = k => T.reduce((a, t) => a + (t && t.cel ? t.cel[k] || 0 : 0), 0);
    const kartya = (nev, k, me) => { const v = sum(k), c = celSum(k);
        if(!c) return `<div class="st3-cel"><h5>${nev}</h5><div class="n">${stFt(v)}${me ? `<em>${me}</em>` : ''}</div><div class="st3-pb"></div><p>Nincs cél megadva</p></div>`;
        const ar = v / c, cl = ar >= fr * .95 ? 'ok' : ar >= fr * .8 ? 'fi' : 'ro', bec = most ? v / fr : v;
        const szov = most ? `Ezzel a tempóval: <b>≈ ${stFt(Math.round(bec))}</b> · ${bec >= c ? 'célon felül' : `${stFt(Math.round(bec - c))} a célhoz`}` : (v >= c ? '<b>Cél teljesítve</b>' : `<b>${stFt(Math.round(ar * 100))}%</b> a célból`);
        return `<div class="st3-cel"><h5>${nev}</h5><div class="n">${stFt(v)}<em>/ ${stFt(c)}${me ? ' ' + me : ''}</em></div>
            <div class="st3-pb"><i class="${cl}" style="width:${Math.min(100, ar * 100)}%"></i>${most ? `<u style="left:${fr * 100}%"></u>` : ''}</div><p>${szov}</p></div>`; };
    const sz = sum('szerviz'), sk = sum('szkotes'), seh = sum('szeh'), sp = sz ? sk / sz : null;
    const szk = `<div class="st3-cel st3-cel-sz"><h5>Szerviz</h5><div class="n">${stFt(sz)}<em>szerviz</em></div>
        <div class="st3-pb"><i class="${sp == null ? '' : sp >= .4 ? 'ok' : sp >= .25 ? 'fi' : 'ro'}" style="width:${sp == null ? 0 : Math.min(100, sp * 100)}%"></i><u style="left:40%" title="jó: 40% felett"></u></div>
        <p>${sp == null ? 'Nincs megtörtént szerviz' : `<b>${sk} kötés</b> szervizből (${Math.round(sp * 100)}%)${seh ? ` · ${stFt(seh)} EH` : ''}`}</p></div>`;
    const nincsCel = emb.filter((x, i) => T[i] && !T[i].cel).map(x => stTiszta(x.name));
    const naptarbol = emb.filter((x, i) => T[i] && T[i].forras === 'naptar').map(x => stTiszta(x.name));
    const lab = stIdo === 'teljes' ? 'Az utolsó 12 hónap a naptár és a lezárások alapján – célok a Hónap és a Hét nézetben látszanak.'
        : `A cél és a tény ${egyNev ? `${esc(egyNev)} Havi tervéből` : 'a munkatársak Havi tervéből összeadva'}${most ? ' · a függőleges vonal: ahol most kellene tartani' : ''}`
            + (nincsCel.length ? ` · <b>Nincs havi cél:</b> ${esc(nincsCel.join(', '))}` : '')
            + (naptarbol.length ? ` · <b>Havi terv Van nélkül (naptárból számolva):</b> ${esc(naptarbol.join(', '))}` : '');
    return stCimsor(`${egyNev ? (emb[0].sajat ? 'Hol tartasz' : `Hol tart ${esc(egyNev)}`) : 'Hol tartunk'} ${stIdo === 'het' ? 'a heti' : stIdo === 'ho' ? 'a havi' : 'az év'} célhoz képest?`)
        + `<div class="card st3-blk"><div class="st3-celek">${kartya('Egység', 'eh', 'EH')}${kartya('Kötés', 'kotes')}${kartya('Elemzés', 'elemzes')}${kartya('Időpont', 'idopont')}${szk}</div><p class="st3-lab">${lab}</p></div>`;
}
// 2 · Hol akad el a folyamat? (fő ág + szerviz-ág, és a legnagyobb veszteség egy mondatban)
function stFolyLepesek(f){
    const sv = k => stSavOf(ST_M.find(m => m.k === k) || {});
    const b1 = (sv('idopontar').lo ?? 25) / 100, b2 = 1 - (sv('lemondas').hi ?? 20) / 100;
    return [['Hívott', 'Időpont', f.hivott, f.idopont, b1], ['Időpont', 'Elemzés', f.idopont, f.elemzes, b2], ['Elemzés', 'Tanácsadás', f.elemzes, f.ta, .6], ['Tanácsadás', 'Kötés', f.ta, f.kotes, .5]];
}
function stFolyBlokk(f){
    const l = stFolyLepesek(f), szB = .4;
    const ar = (a, b) => a ? b / a : null, cl = (r, b) => r == null ? '' : r >= b ? 'ok' : r >= b * .8 ? 'fi' : 'ro';
    const lep = (r, b) => `<div class="st3-fa ${cl(r, b)}"><span>${r == null ? '–' : Math.round(r * 100) + '%'}</span><i>→</i></div>`;
    const sor = `<div class="st3-fl"><div class="st3-fs"><small>Hívott</small><b>${f.hivott}</b><em>${f.kontakt} elérve</em></div>`
        + l.map(([, n, a, b, bm]) => lep(ar(a, b), bm) + `<div class="st3-fs${n === 'Kötés' ? ' kot' : ''}"><small>${n}</small><b>${b}</b></div>`).join('') + '</div>';
    const szr = ar(f.szerviz, f.szkotes);
    const szs = `<div class="st3-fl st3-fl-sz"><div class="st3-fs"><small>Szerviz</small><b>${f.szerviz}</b><em>megtörtént</em></div>${lep(szr, szB)}<div class="st3-fs kot"><small>Kötés szervizből</small><b>${f.szkotes}</b>${f.szeh ? `<em>${stFt(f.szeh)} EH</em>` : ''}</div></div>`;
    // a legnagyobb lemaradás a jó arányhoz képest, és mennyit érne, ha elérnénk
    let leg = null;
    l.forEach(([a, b, x, y, bm], i) => { const r = ar(x, y); if(r == null || r >= bm) return; const d = (bm - r) / bm;
        if(!leg || d > leg.d){ const tobb = x * bm - y, tov = l.slice(i + 1).reduce((t, z) => t * (ar(z[2], z[3]) ?? 0), 1);
            leg = { d, szov: `${a.toLowerCase()} → ${b.toLowerCase()}`, r, bm, kotes: Math.round(tobb * tov), tobb: Math.round(tobb), mi: b.toLowerCase() }; } });
    if(szr != null && szr < szB){ const d = (szB - szr) / szB; if(!leg || d > leg.d) leg = { d, szov: 'szerviz → kötés', r: szr, bm: szB, kotes: Math.round(f.szerviz * szB - f.szkotes), tobb: 0 }; }
    const ki = leg ? `<div class="st3-ki"><b>A legnagyobb veszteség: ${leg.szov} (${Math.round(leg.r * 100)}%, jó: ${Math.round(leg.bm * 100)}% felett).</b> Ha elérné a jó arányt, ${leg.tobb && leg.mi !== 'kötés' ? `~${leg.tobb} ${leg.mi}tal és ` : ''}~${Math.max(1, leg.kotes)} kötéssel több lenne.</div>`
        : (f.hivott || f.szerviz ? '<div class="st3-ki ok"><b>Minden lépés a jó arány felett van.</b></div>' : '');
    return `<div class="card st3-blk">${sor}${szs}${ki}</div>`;
}
// kiemelések
function stKiemelesek(emb, T, TE, adat){
    const nev = i => stTiszta(emb[i].name), max = k => { let bi = -1; T.forEach((t, i) => { if(t && t[k] > 0 && (bi < 0 || t[k] > T[bi][k])) bi = i; }); return bi; };
    const sorok = [];
    const a = max('eh'); if(a >= 0) sorok.push(['🏆', 'Legtöbb egység', `${nev(a)} · ${stFt(T[a].eh)} EH`]);
    const b = max('kotes'); if(b >= 0) sorok.push(['🤝', 'Legtöbb kötés', `${nev(b)} · ${T[b].kotes}`]);
    const c = max('szerviz'); if(c >= 0) sorok.push(['🔧', 'Legtöbb szerviz', `${nev(c)} · ${T[c].szerviz}${T[c].szkotes ? ` (${T[c].szkotes} kötés)` : ''}`]);
    if(TE){ let bi = -1, bv = 0; T.forEach((t, i) => { const e = TE[i]; if(!t || !e || !e.eh) return; const v = (t.eh - e.eh) / e.eh; if(v > bv){ bv = v; bi = i; } });
        if(bi >= 0) sorok.push(['📈', 'Legnagyobb javulás', `${nev(bi)} · +${Math.round(bv * 100)}% egység`]); }
    const nincs = emb.filter((x, i) => adat[i] && !adat[i].vanPill).map(x => stTiszta(x.name));
    if(nincs.length) sorok.push(['⚠️', 'Nincs naptár-adat', esc(nincs.join(', ')), 1]);
    return stCimsor('Kiemelések') + `<div class="card st3-blk st3-lst">${sorok.length ? sorok.map(([ik, n, v, f]) => `<div${f ? ' class="figy"' : ''}><span>${ik} ${n}</span><b>${f ? v : esc(v)}</b></div>`).join('') : '<p class="st3-lab">Ebben az időszakban még nincs adat.</p>'}</div>`;
}
// 3 · Ki mire figyeljen? – munkatársanként egy sor: cél, szakaszok, egy teendő, változás
const ST_SZAK = [['10 perces', '10 perces'], ['Időpontok', 'Időpont'], ['Elemzés', 'Elemzés'], ['Tanácsadás', 'Tanácsadás']];
function stSzakAll(x, t){
    const l = ST_SZAK.map(([cs, n]) => { const d = ST_M.filter(mt => mt.cs === cs).map(mt => stElteres(mt, x ? x.m[mt.k] : null)).filter(v => v != null);
        return { n, c: !d.length ? '' : Math.max(...d) === 0 ? 'ok' : Math.max(...d) <= .2 ? 'fi' : 'ro' }; });
    const sp = t && t.szerviz ? t.szkotes / t.szerviz : null;
    l.push({ n: 'Szerviz', c: sp == null ? '' : sp >= .4 ? 'ok' : sp >= .25 ? 'fi' : 'ro' });
    return l;
}
function stKiFigyel(emb, adat, T, TE){
    const sorok = emb.map((e, i) => { const x = adat[i], t = T[i];
        const rossz = x ? ST_M.map(mt => ({ mt, v: x.m[mt.k], d: stElteres(mt, x.m[mt.k]) })).filter(y => y.d > 0).sort((a, b) => b.d - a.d)[0] : null;
        const sz = stSzakAll(x, t), piros = sz.filter(z => z.c === 'ro').length, sarga = sz.filter(z => z.c === 'fi').length;
        const sp = t && t.szerviz ? t.szkotes / t.szerviz : null;
        let teendo;
        if(rossz && (rossz.d > .2 || !(sp != null && sp < .25))) teendo = `<b>${esc(rossz.mt.n)}: ${stMtF(rossz.mt, rossz.v).replace(/ n$/, ' nap')}</b> (jó: ${esc(stSavSzoveg(rossz.mt))}) – ${esc(rossz.mt.jav)}`;
        else if(sp != null && sp < .25) teendo = `<b>Kevés kötés szervizből (${Math.round(sp * 100)}%)</b> – a szervizen az igényfelmérés és az ajánlat végigvitele`;
        else teendo = x && sz.some(z => z.c) ? 'Minden szakasz rendben' : '<span class="st3-hal">Még nincs elég adat</span>';
        const cel = t && t.cel && t.cel.eh, ar = cel ? t.eh / cel : null;
        const celH = t ? `<small>${stFt(t.eh)}${cel ? ` / ${stFt(cel)}` : ''} EH</small><div class="st3-pb kis">${ar != null ? `<i class="${ar >= stEltelt(...stTartomany(stIdo, stEltol)) * .95 ? 'ok' : ar >= stEltelt(...stTartomany(stIdo, stEltol)) * .8 ? 'fi' : 'ro'}" style="width:${Math.min(100, ar * 100)}%"></i>` : ''}</div>` : '';
        const te = TE && TE[i], tr = t && te && te.eh ? (t.eh - te.eh) / te.eh : null;
        const rang = piros * 10 + sarga;
        return { rang, html: `<tr data-stmt="${esc(e.uid)}"><td><div class="st3-nm"><span class="st3-dot ${piros ? 'ro' : sarga ? 'fi' : sz.some(z => z.c) ? 'ok' : ''}"></span><span class="st3-av">${esc(initialsTt(e.name))}</span><b>${esc(stTiszta(e.name))}</b></div></td>
            <td class="st3-celt">${celH}</td><td><div class="st3-szak">${sz.map(z => `<span class="${z.c || 'nincs'}">${z.n}</span>`).join('')}</div></td>
            <td class="st3-teendo">${teendo}</td><td class="st3-tr2 ${tr == null ? '' : tr >= 0 ? 'fel' : 'le'}">${tr == null ? '–' : `${tr >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(tr * 100))}%`}</td></tr>` }; });
    sorok.sort((a, b) => b.rang - a.rang);
    return stCimsor('Ki mire figyeljen?', 'a legtöbb teendővel kezdve · kattints egy sorra a munkatárs részleteihez')
        + `<div class="card st3-blk"><table class="st3-pl"><thead><tr><th>Munkatárs</th><th>${stIdo === 'het' ? 'Heti' : stIdo === 'ho' ? 'Havi' : ''} egység</th><th>Szakaszok</th><th>A legfontosabb teendő</th><th>${stIdo === 'het' ? 'Előző héthez' : stIdo === 'ho' ? 'Előző hónaphoz' : 'Változás'}</th></tr></thead><tbody>${sorok.map(x => x.html).join('')}</tbody></table>
        <div class="st3-jelm"><span class="ok">jó</span><span class="fi">kicsit kilóg</span><span class="ro">figyelni kell</span><span class="nincs">nincs adat</span></div></div>`;
}

// a Havi terv célja és Van-ja munkatársanként, ehhez és az előző időszakhoz
async function stTenyek(emb, adat, s, e, ugyf, pill){
    const elozo = stIdo === 'teljes' ? null : stTartomany(stIdo, stEltol - 1);
    const [hv, hvE] = await Promise.all([Promise.all(emb.map(x => stHaviIdo(x.uid, s, e).catch(() => null))),
        elozo ? Promise.all(emb.map(x => stHaviIdo(x.uid, elozo[0], elozo[1]).catch(() => null))) : null]);
    const adatE = elozo ? emb.map((x, i) => { try { return stSzamol(x.uid, elozo[0], elozo[1], ugyf, pill[i]); } catch(_){ return null; } }) : null;
    return { T: emb.map((x, i) => adat[i] || hv[i] ? stTeny(adat[i], hv[i]) : null),
        TE: elozo ? emb.map((x, i) => adatE[i] || (hvE && hvE[i]) ? stTeny(adatE[i], hvE && hvE[i]) : null) : null };
}
// egyéni Áttekintés: a csapatátlaghoz képest
function stCsapathoz(t, T){
    const van = T.filter(Boolean), atl = k => van.length ? van.reduce((a, x) => a + (x[k] || 0), 0) / van.length : null;
    const sor = (n, k, me) => { const v = t[k] || 0, a = atl(k), c = a == null || !a ? '' : v >= a ? 'fel' : 'le';
        return `<div><span>${n}</span><b>${stFt(v)}${me ? ' ' + me : ''}</b><em class="${c}">csapat: ${a == null ? '–' : stFt(Math.round(a * 10) / 10)}</em></div>`; };
    return stCimsor('A csapatátlaghoz képest') + `<div class="card st3-blk st3-lst st3-cmp">${sor('Egység', 'eh', 'EH')}${sor('Kötés', 'kotes')}${sor('Elemzés', 'elemzes')}${sor('Időpont', 'idopont')}${sor('Szerviz', 'szerviz')}${sor('Kötés szervizből', 'szkotes')}</div>`;
}
async function renderStatMutatok(host){
    const sajatRajz = ++stRajzSzam;
    const emb = ctrlEmberek(true);
    if(!ST_LAPOK.some(x => x[0] === stLap)) stLap = 'att';
    if(emb.length < 2) stKor = (emb[0] || {}).uid || 'cs';
    else if(stKor !== 'cs' && !emb.some(e => e.uid === stKor)) stKor = 'cs';
    stNezet = stKor === 'cs' ? 'cs' : 'mt'; stEmber = stKor === 'cs' ? '' : stKor;
    if(!host.querySelector('.st2-szuro')) host.innerHTML = `<div class="st2">${stFej(emb)}${sfVaz()}</div>`;
    if(!window.sfViewedUid || window.sfViewedUid === (window.sfCurrentUser || {}).uid) await stPublikal(false);
    await stSavBetolt();
    const [s, e] = stTartomany(stIdo, stEltol);
    // a sparkline-hoz az utolsó 8 hét is kell
    const sparkS = new Date(e); sparkS.setDate(sparkS.getDate() - 56);
    const hok = [...new Set([...stHonapok(s, e), ...stHonapok(new Date(Math.min(s, sparkS)), e)])];
    const ugyf = stUgyfelek();
    const napok = stNapok(s, e); let cols = stOszlopok(s, e);
    const [pill, akt, pz, la] = await Promise.all([Promise.all(emb.map(x => Promise.all(hok.map(h => stPill(x.uid, h))))),
        Promise.all(emb.map(x => stAktivitas(x.uid, s, e).catch(() => ({})))),
        Promise.all(emb.map(x => typeof ctrlPreziAdat === 'function' ? ctrlPreziAdat(x.uid, napok).catch(() => []) : [])),
        Promise.all(emb.map(x => typeof ctrlLapAdat === 'function' ? ctrlLapAdat(x.uid, napok).catch(() => ({})) : {}))]);
    if(sajatRajz !== stRajzSzam || !host.isConnected) return;
    if(stIdo === 'teljes' && cols.length > 1){
        const van = c => akt.some(a => Object.entries(a || {}).some(([nap, v]) => { const d = new Date(nap + 'T12:00:00'); return d >= c.tol && d < c.ig && (v.p10 || v.p2 || v.ossz); }));
        let i0 = cols.findIndex(van); if(i0 < 0) i0 = cols.length - 1;
        cols = cols.slice(i0);
        if(cols.length > 6){ const reg = cols.slice(0, cols.length - 5); cols = [{ c: 'korábban', al: '', tol: reg[0].tol, ig: reg[reg.length - 1].ig }, ...cols.slice(-5)]; }
    }
    const hibak = {};
    const adat = emb.map((x, i) => { try { return stSzamol(x.uid, s, e, ugyf, pill[i]); } catch(err){ console.warn('Statisztika:', err); hibak[x.uid] = (err && err.message) || String(err); return null; } });
    const atl = {}; ST_M.forEach(mt => { atl[mt.k] = stAtl(adat.filter(Boolean).map(x => x.m[mt.k])); });
    // a csapat oldalankénti átlaga (a találkozók részleteihez)
    const csOldal = {}; adat.filter(Boolean).forEach(x => Object.entries(x.oldal).forEach(([k, o]) => { const c = csOldal[k] || (csOldal[k] = { ms: 0, db: 0 }); c.ms += o.ms; c.db += o.db; }));
    let html = stFej(emb);
    if(stNezet === 'cs'){
        const f = { kontakt: 0, hivott: 0, idopont: 0, elemzes: 0, ta: 0, kotes: 0, szerviz: 0, szkotes: 0 };
        adat.filter(Boolean).forEach(x => Object.keys(f).forEach(k => f[k] += x.funnel[k] || 0));
        const idoSzov = stIdo === 'het' ? 'ezen a héten' : 'a kiválasztott időszakban';
        if(stLap === 'att'){
            const tn = await stTenyek(emb, adat, s, e, ugyf, pill); if(sajatRajz !== stRajzSzam || !host.isConnected) return;
            const { T, TE } = tn;
            const fT = Object.assign({}, f, { eh: adat.filter(Boolean).reduce((t, x) => t + (x.funnel.eh || 0), 0), szeh: adat.filter(Boolean).reduce((t, x) => t + (x.funnel.szeh || 0), 0) });
            html += stCelBlokk(T, emb, s, e)
                + `<div class="st3-ket"><div>${stCimsor('Hol akad el a folyamat?', 'a naptár és a hívások alapján · a szerviz külön ágon')}${stFolyBlokk(fT)}</div><div>${stKiemelesek(emb, T, TE, adat)}</div></div>`
                + stKiFigyel(emb, adat, T, TE);
        } else if(stLap === 'foly'){
            const fT = Object.assign({}, f, { eh: adat.filter(Boolean).reduce((t, x) => t + (x.funnel.eh || 0), 0), szeh: adat.filter(Boolean).reduce((t, x) => t + (x.funnel.szeh || 0), 0) });
            const xsC = cols.map(c => { const l = emb.map((y, k) => { try { return stSzamol(y.uid, c.tol, c.ig, ugyf, pill[k]); } catch(_){ return null; } }).filter(Boolean);
                const m = {}; ST_M.forEach(mt => { m[mt.k] = stAtl(l.map(z => z.m[mt.k])); }); return l.length ? { m } : null; });
            const xC = { m: atl }, csap = { emb, adat };
            html += stCimsor('A folyamat lépései', 'hívástól a kötésig, és a szervizből lett kötések') + stFolyBlokk(fT)
                + stCimsor('Mutatók szakaszonként', 'a csapat átlaga hetekre bontva · az utolsó oszlop: hány munkatárs lóg ki a jó tartományból (vidd fölé az egeret a nevekért)')
                + stFoKapcs()
                + `<div class="mt2-racs">${[
                    stMtCsoport('g10', '☎', '#0369a1', '10 perces', 'hívások és ügyféladatok', ['eleres', 'idopontar', 'kitolt'], xC, xsC, atl, cols, csap),
                    stMtCsoport('gido', '✓', '#0f766e', 'Időpontok és tanácsadás', 'lemondás, TA időzítés, kötések', ['lemondas', 'lebesz', 'megval', 'egyseg', 'elteres'], xC, xsC, atl, cols, csap),
                    stMtCsoport('gelemz', '▦', '#7c3aed', 'Elemzés', 'találkozó, füzet, költségvetés, termékek, ajánlás', ['talalkozo', 'fuzet', 'ajanlasi', 'koltseg', 'termek', 'ajanlas', 'szabad'], xC, xsC, atl, cols, csap)].map(d => `<div class="mt2-cella">${d}</div>`).join('')}</div>`
                + stCimsor('Mind a 14 mutató munkatársanként', 'a jó tartomány szerint színezve · vidd az egeret egy oszlop fölé a teljes névért · kattints egy névre a részletekhez')
                + stMatrix(emb, adat, atl)
                + stCimsor('Elemzések és keresztértékesítés', 'ki hány elemzést kezdett és fejezett be · hiányzó témakörök ügyfelenként') + '<div class="st2-elemz"></div>'
                + stCimsor('Prezentációk és oldalak', 'megnyitások és vetítési idő ' + idoSzov)
                + (typeof ctrlLapHtml === 'function' ? (ctrlPreziOsszesito(emb, pz) + ctrlLapHtml(emb, la)).replace(/ezen a héten/g, idoSzov) : '');
        } else {
            html += stCimsor('Aktivitás a Sikerfüzetben', '10 perces, 2 órás, oldalon töltött idő és telefonparty – percben · kattints egy kártyára a részletekhez')
                + `<div class="st2-mk-r">${emb.map((x, i) => stMkKartya(x, adat[i], akt[i], cols)).join('')}</div>`
                + stCimsor('Időfelhasználás', 'OVB, főállás, sport, egyéb és a szabad idő a naptár alapján – heti átlag') + `<div class="card st3-blk st3-tbl">${stIdoCsapat(emb, emb.map((x, i) => stIdoOssz(pill[i], s, e)))}</div>`
                + stCimsor('OVB-idő tevékenységenként', 'ügyfélmunka, csapatépítés, képzés – heti átlag') + `<div class="card st3-blk st3-tbl">${stOvbCsapat(emb, emb.map((x, i) => stIdoOssz(pill[i], s, e)))}</div>`
                + stCimsor('Időpontok munkatársanként', 'ügyfél- és felvételi időpontok: hány valósult meg, hány maradt el') + `<div class="card st3-blk st3-tbl">${stIdopCsapat(emb, emb.map((x, i) => stIdopOssz(pill[i], s, e)))}</div>`;
            const kl = emb.map((x, i) => stKepzesOssz(pill[i], s, e));
            const [kOT, kPN] = stKepzKetto(() => stKepzesCsapat(emb, kl));
            html += `<div class="st3-ket2"><div>${stCimsor('Oktatás és tréning', 'részvétel a naptár alapján (✅ megtörtént)')}<div class="card st3-blk st3-tbl">${kOT}</div></div>`
                + `<div>${stCimsor('Telefonparty és MT nyerő nap', 'részvétel a naptár alapján (✅ megtörtént)')}<div class="card st3-blk st3-tbl">${kPN}</div></div></div>`
                + stCimsor('Havi alakulás', 'a saját Havi terved „Van” számai, utolsó 12 hónap') + (typeof ctrlAlakKartya === 'function' ? ctrlAlakKartya() : '');
        }
        const nincs = emb.filter((x, i) => adat[i] && !adat[i].vanPill).map(x => x.name.replace(/ \(te\)$/, ''));
        if(nincs.length) html += `<p class="ctrl-megj">Naptár- és telefonparty-adat még nincs: ${esc(nincs.join(', '))}. Ez akkor jön meg, amikor az illető legközelebb megnyitja a Sikerfüzetet (összekötött naptárral).</p>`;
    } else {
        const i = emb.findIndex(x => x.uid === stEmber), x = adat[i], e0 = emb[i];
        if(!x){ host.innerHTML = `<div class="st2">${html}<p class="st2-ures">Nem sikerült betölteni.${hibak[stEmber] ? ` <small>(${esc(hibak[stEmber])})</small>` : ''}</p>
            ${i >= 0 ? stMtIdo(stIdoOssz(pill[i], s, e)) : ''}</div>`; return; }
        const xs = cols.map(c => { try { return stSzamol(e0.uid, c.tol, c.ig, ugyf, pill[i]); } catch(_){ return null; } });
        const fc = { kontakt: 0, hivott: 0, idopont: 0, elemzes: 0, ta: 0, kotes: 0, szerviz: 0, szkotes: 0 };
        adat.filter(Boolean).forEach(y => Object.keys(fc).forEach(k => fc[k] += y.funnel[k] || 0));
        const idoSzov = stIdo === 'het' ? 'ezen a héten' : 'a kiválasztott időszakban';
        // minden doboz egy kétoszlopos rácsban, soronként egyforma magassággal
        const dobozok = [
            stMtTolcser(x.funnel, fc),
            stMtIdo(stIdoOssz(pill[i], s, e)),
            stMtOvb(stIdoOssz(pill[i], s, e)),
            stMtKepzes(stKepzesOssz(pill[i], s, e)),
            typeof ctrlAlakKartya === 'function' ? ctrlAlakKartya(e0.uid) : '',
            stMtCsoport('g10', '☎', '#0369a1', '10 perces', 'hívások és ügyféladatok', ['eleres', 'idopontar', 'kitolt'], x, xs, atl, cols),
            stMtCsoport('gido', '✓', '#0f766e', 'Időpontok és tanácsadás', 'lemondás, TA időzítés, kötések', ['lemondas', 'lebesz', 'megval', 'egyseg', 'elteres'], x, xs, atl, cols),
            stMtCsoport('gelemz', '▦', '#7c3aed', 'Elemzés', 'találkozó, füzet, költségvetés, termékek, ajánlás', ['talalkozo', 'fuzet', 'ajanlasi', 'koltseg', 'termek', 'ajanlas', 'szabad'], x, xs, atl, cols),
            stMtEgyeb(x, pz[i]),
            stAtlagUles(x, csOldal) || `<div class="st2-kar"><h3>Átlagos találkozó – időbélyegekkel</h3><p class="st2-ures">Ebben az időszakban nincs mért találkozó.</p></div>`,
            stMtOldalak(x, csOldal),
            stMtTalalkozok(x, csOldal, atl),
            stMtTizperces(x),
            typeof ctrlLapHtml === 'function' ? ctrlLapHtml([e0], [la[i]]).replace(/ezen a héten/g, idoSzov) : '',
            `<div class="st2-kar"><h3>Elemzések és keresztértékesítés<small>csak ${esc(e0.name.replace(/ \(te\)$/, ''))} ügyfelei</small></h3><div class="st2-elemz mt2-elemz"></div></div>`,
            stMtIdop(stIdopOssz(pill[i], s, e))
        ];
        const nev = stTiszta(e0.name);
        if(stLap === 'att'){
            const tn = await stTenyek(emb, adat, s, e, ugyf, pill); if(sajatRajz !== stRajzSzam || !host.isConnected) return;
            const t = tn.T[i] || stTeny(x, null), fx = Object.assign({}, x.funnel);
            html += stCelBlokk([t], [e0], s, e, nev)
                + `<div class="st3-ket"><div>${stCimsor(`Hol akad el ${e0.sajat ? 'nálad' : 'nála'} a folyamat?`, 'a naptár és a hívások alapján · a szerviz külön ágon')}${stFolyBlokk(fx)}</div><div>${stCsapathoz(t, tn.T)}</div></div>`
                + stCimsor(`${e0.sajat ? 'Mire figyelj' : 'Mire figyeljen'}?`, 'a folyamat szakaszai és a legnagyobb eltérések a jó tartománytól')
                + `<div class="card st3-blk"><div class="st3-szak st3-szak-n">${stSzakAll(x, t).map(z => `<span class="${z.c || 'nincs'}">${z.n}</span>`).join('')}</div>${stMtFejl(x, atl)}</div>`;
        } else if(stLap === 'foly'){
            html += stFoKapcs() + `<div class="mt2-racs">${[dobozok[0], dobozok[5], dobozok[6], dobozok[7], dobozok[8], dobozok[9], dobozok[10], dobozok[11], dobozok[12], dobozok[13], dobozok[14]].filter(Boolean).map(d => `<div class="mt2-cella">${d}</div>`).join('')}</div>`;
        } else {
            const ko = stKepzesOssz(pill[i], s, e);
            html += stMkKartya(e0, x, akt[i], cols, true) + `<div class="mt2-racs">${[dobozok[1], dobozok[2], dobozok[15], ...stKepzKetto(() => stMtKepzes(ko)), dobozok[4]].filter(Boolean).map(d => `<div class="mt2-cella">${d}</div>`).join('')}</div>`;
        }
    }
    host.innerHTML = `<div class="st2">${html}</div>`;
    // a beágyazott részek: elemzések / keresztértékesítés és a havi alakulás
    const el = host.querySelector('.st2-elemz');
    if(el && typeof renderElemzesek === 'function'){ try { renderElemzesek(el, true, stNezet === 'mt' ? stEmber : ''); } catch(err){ console.warn('Elemzések:', err); } }
    const alak = host.querySelector('#ctlAlak');
    if(alak && typeof haviAlakBetolt === 'function') haviAlakBetolt(alak.dataset.uid || '');
}
// ===== Beállítások → Statisztikai tartomány =====
window.sfStatTartomany = async host => {
    host.innerHTML = '<section class="card bl-k">' + sfVaz(2) + '</section>';
    await stSavBetolt();
    const ir = !window.sfIsConfigured || window.sfIsAdmin || window.sfIsLeader || window.sfIsTeamAdmin;
    let csop = '';
    host.innerHTML = `<section class="card bl-k st2 st2-tartk"><h3>Statisztikai tartomány</h3><p class="bl-megj">Mutatónként megadod a jó tartományt (tól–ig) – ehhez színez a Statisztika: zöld a tartományban, borostyán 20%-on belül, azon túl piros. Üresen hagyva nincs színezés. A csapat minden vezetője ugyanezt látja.</p>
        <div class="st2-bt-k"><table class="st2-bt"><thead><tr><th>Mutató</th><th>Egység</th><th>Tól</th><th>Ig</th><th title="Ha be van pipálva, a tartomány fölötti érték is jónak (zöldnek) számít">Fölötte is jó</th></tr></thead><tbody>${ST_M.map(mt => { const sv = stSavOf(mt);
            const fej = mt.cs !== csop ? `<tr class="cs"><td colspan="5">${esc(mt.cs)}</td></tr>` : ''; csop = mt.cs;
            return fej + `<tr data-stsavk="${mt.k}"><td title="${esc(mt.info)}">${esc(mt.n)}<small>${esc(mt.info)}</small></td><td>${esc(mt.me)}</td>
                <td><input data-f="lo" inputmode="decimal" value="${sv.lo ?? ''}" placeholder="–"${ir ? '' : ' disabled'}></td><td><input data-f="hi" inputmode="decimal" value="${sv.hi ?? ''}" placeholder="–"${ir ? '' : ' disabled'}></td><td class="tobb"><input type="checkbox" data-f="tobb"${sv.ir === 'tobb' ? ' checked' : ''}${ir ? '' : ' disabled'} aria-label="A tartomány fölött is jó"></td></tr>`; }).join('')}</tbody></table></div>
        ${ir ? '<div class="lab"><span class="st2-uzi" role="status"></span><button type="button" class="btn primary" data-stsavment>Mentés</button></div>' : '<p class="bl-megj">Csak a vezetők módosíthatják.</p>'}</section>`;
};
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.st2-tartk [data-stsavment]'); if(!b) return;
    const root = b.closest('.st2-tartk'), uj = {};
    root.querySelectorAll('[data-stsavk]').forEach(tr => { const g = f => tr.querySelector(`[data-f="${f}"]`).value.trim().replace(',', '.');
        uj[tr.dataset.stsavk] = { lo: g('lo') === '' || isNaN(+g('lo')) ? '' : +g('lo'), hi: g('hi') === '' || isNaN(+g('hi')) ? '' : +g('hi'), tobb: tr.querySelector('[data-f="tobb"]').checked ? 1 : 0, mentve: 1 }; });
    stSav = uj; store.save('sf_stat_sav', uj);
    const uzi = root.querySelector('.st2-uzi'); if(uzi) uzi.textContent = 'Mentés…';
    Promise.resolve(typeof window.sfSaveKovQuarter === 'function' ? window.sfSaveKovQuarter('stat_sav', { m: uj }) : null)
        .then(() => { if(uzi) uzi.textContent = 'Mentve ✓'; })
        .catch(err => { console.warn('Jó tartományok mentése:', err); if(uzi) uzi.textContent = 'A felhőbe nem sikerült menteni – ezen a gépen megmarad.'; });
    statUjra();
});
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('.stat-gyoker[data-stat="attek"]')) return;
    const t = e.target.closest('[data-steltol]'); if(t){ stEltol = Math.min(0, stEltol + +t.dataset.steltol); statUjra(); return; }
    const i = e.target.closest('[data-stido]'); if(i){ stIdo = i.dataset.stido; stEltol = 0; store.save('sf_st_ido', stIdo); statUjra(); return; }
    const kr = e.target.closest('[data-stkor]'); if(kr){ stKor = kr.dataset.stkor; store.save('sf_st_kor', stKor); statUjra(); scrollTo({ top: 0 }); return; }
    const lp = e.target.closest('[data-stlap]'); if(lp){ stLap = lp.dataset.stlap; store.save('sf_st_lap', stLap); statUjra(); return; }
    const n = e.target.closest('[data-stnezet]'); if(n){ stNezet = n.dataset.stnezet; store.save('sf_st_nezet', stNezet); statUjra(); return; }
    const m = e.target.closest('[data-stmt]'); if(m){ stKor = m.dataset.stmt; store.save('sf_st_kor', stKor); statUjra(); scrollTo({ top: 0 }); return; }
    if(e.target.closest('[data-sttalmind]')){ stTalMind = !stTalMind; statUjra(); return; }
    const u = e.target.closest('[data-stules]'); if(u){ stNyitUles = stNyitUles === u.dataset.stules ? '' : u.dataset.stules; statUjra(); return; }
});
document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('.stat-gyoker [data-stember]'); if(!s || !s.value) return; stKor = s.value; store.save('sf_st_kor', stKor); statUjra(); scrollTo({ top: 0 }); });
