// Sikerfüzet – Tudástár és Control, Telefonparty, Csapatterv, ranglista
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== TUDÁSTÁR (csapat-készségtábla) =====
// A Notion „Tudástár 2.0” mintájára: munkatársanként, anyagonként 0–100% jártasság.
// Az adat a vezető saját privát dokumentumában van: privat/{uid}_tudastar
// { sz: [{ id, n: név, k: karrier (R0–R3/GST), v: vezető, g: GST-jelölt, e: { anyagId: 0–1 } }] }.
// Az anyag-azonosítók rövidek, mert a Notion-oszlopnevekben pont is van (pl. „1. PG”).
const TT_CSOP = [
    { k: 'alap', n: 'Alap', m: [['a1', '1. oldal'], ['a2', '2. oldal'], ['a3', '3. oldal'], ['a4', '4. oldal'], ['a5', 'ABS'], ['a6', 'Reklám'], ['a7', 'Warm up']] },
    { k: 'fel', n: 'Felépítő', m: [['f1', 'Időpont-biztosítás'], ['f2', 'Telefon – ajánlásra'], ['f3', 'Telefon – ismerőssel']] },
    { k: 'kif', n: 'Kifizető', m: [['k1', '+/− megtakarító'], ['k2', 'Megtakarítási formák'], ['k3', 'Pénz útja']] },
    { k: 'nyug', n: 'Nyugdíj', m: [['n1', 'Nyugdíjszámítás'], ['n2', 'Nyugdíj-értékesítési beszélgetés']] },
    { k: 'term', n: 'Termék', m: [['t1', 'Balesetbiztosítás-értékesítés']] },
    { k: 'egyeb', n: 'Egyéb', m: [['e1', 'Ügyfél-hitelesítés'], ['e2', 'A hegy'], ['e3', 'A favágó'], ['e4', 'Hozzáállás (cipő)'], ['e5', 'Kiskutya-tükör']] },
    { k: 'gst', n: 'GST', m: [['g1', '4 hetes bedolgozás', 'bedolgozas'], ['g2', 'Starter beszélgetés', 'starter'], ['g3', 'Kulcstartó beszélgetés', 'kulcstarto'], ['g4', 'Pótember (focis)', 'potember-focis'], ['g5', 'Elemzés letisztázó', 'elemzes'], ['g6', 'Körülmények letisztázása'], ['g7', 'Heti PG', 'heti-pg'], ['g8', 'PG 1', 'pg1-4'], ['g9', 'PG 2', 'pg1-4'], ['g10', 'PG 3', 'pg1-4'], ['g11', 'PG 4', 'pg1-4'], ['g12', 'ABS'], ['g13', 'Reklám'], ['g14', '+/− megtakarító'], ['g15', 'Megtakarítási formák'], ['g16', 'Pénz útja']] },
    { k: 'gstp', n: 'GST+', m: [['p1', 'Felvételi beszélgetés']] },
];
const TT_KARRIER = ['R0', 'R1', 'R2', 'R3', 'GST'];
let ttNezet = store.load('sf_tt_nezet', 'attek'), ttKarrier = 'mind', ttCsakGst = false, ttSzerk = null;
const ttLista = () => (PRV.tudastar && Array.isArray(PRV.tudastar.sz)) ? PRV.tudastar.sz : [];
const ttAtlag = (p, cs) => cs.m.reduce((a, [id]) => a + (+((p.e || {})[id]) || 0), 0) / cs.m.length;
const ttKesz = (p, cs) => cs.m.every(([id]) => (+((p.e || {})[id]) || 0) >= 0.8);
const ttSzin = v => `hsl(${Math.round(v * 125)}, 70%, ${v == null ? 96 : 88}%)`;
const ttMonogram = n => String(n || '?').trim().split(/\s+/).map(x => x[0] || '').slice(0, 2).join('').toUpperCase();
// A munkatársak a Sikerfüzet felhasználóiból jönnek (akik hozzáférnek az apphoz és
// rálátsz): aki még nincs a tudástárban, magától bekerül; a meglévő (pl. régi, névvel
// felvett) bejegyzések a név alapján párosulnak a felhasználóval.
function ttSzinkron(d){
    if(typeof ctrlEmberek !== 'function' || !window.sfIsAdmin) return;
    let valt = false;
    // a név szavainak sorrendje nem számít („Szécsi Márk” = „Márk Szécsi” – a Google-név gyakran fordított)
    const kulcs = n => pzNorm(n).split(/\s+/).filter(Boolean).sort().join(' ');
    const adatos = p => Object.keys(p.e || {}).length + (p.k ? 1 : 0) + (p.v ? 1 : 0) + (p.g ? 1 : 0);
    for(const e of ctrlEmberek()){
        const nev = String(e.name || '').replace(/ \(te\)$/, '').trim(); if(!e.uid || !nev) continue;
        const k = kulcs(nev);
        const talalt = d.sz.filter(p => p.u === e.uid || (!p.u && kulcs(p.n) === k));
        if(!talalt.length){ d.sz.push({ id: 'u' + e.uid, u: e.uid, n: nev, k: '', v: '', g: false, e: {} }); valt = true; continue; }
        // ugyanaz az ember több bejegyzéssel (korábbi duplikátum): a legtöbb adatot tartalmazó marad, a többi beleolvad
        const fo = talalt.slice().sort((a, b) => adatos(b) - adatos(a))[0];
        if(fo.u !== e.uid){ fo.u = e.uid; valt = true; }
        for(const t of talalt) if(t !== fo){
            fo.e = { ...(t.e || {}), ...(fo.e || {}) }; if(!fo.k && t.k) fo.k = t.k; if(!fo.v && t.v) fo.v = t.v; fo.g = fo.g || t.g;
            d.sz = d.sz.filter(x => x !== t); valt = true;
        }
    }
    if(valt) prvMent('tudastar');
}
// csak a saját csapat (és a beosztottak) – más csapat munkatársai nem látszanak; a fő admin a „Minden csapat” kapcsolóval
function ttLathato(){
    const cu = window.sfCurrentUser || {};
    return new Set([cu.uid, ...(window.sfViewAsEmployees || []).map(e => e.uid), ...(window.sfVisibleUids || [])].filter(Boolean));
}
function ttSzurt(){
    const lat = ttLathato(), mind = window.sfIsAdmin && ctrlMindCsapat;
    let l = ttLista().filter(p => mind || !p.u || lat.has(p.u));
    if(ttKarrier !== 'mind') l = l.filter(p => p.k === ttKarrier);
    if(ttCsakGst) l = l.filter(p => p.g);
    return l.sort((a, b) => TT_KARRIER.indexOf(b.k) - TT_KARRIER.indexOf(a.k) || String(a.n).localeCompare(String(b.n), 'hu'));
}
function ttKartyak(l){
    if(!l.length) return '<div class="card tt-ures">Még nincs munkatárs a tudástárban. Aki hozzáférést kap a Sikerfüzethez, magától megjelenik itt.</div>';
    return `<div class="tt-racs">${l.map(p => `<div class="card tt-sz">
        <div class="tt-sz-fej"><span class="tt-av">${esc(ttMonogram(p.n))}</span><div class="tt-nev"><b>${esc(p.n)}</b><span>${p.k ? `<span class="tt-k ${esc(p.k)}">${esc(p.k)}</span>` : ''}${p.g ? '<span class="tt-jel">GST-jelölt</span>' : ''}</span>
        <small>${p.v ? 'Vezető: ' + esc(p.v) : 'Nincs vezető megadva'}</small></div><button type="button" data-ttszerk="${esc(p.id)}">Szerkeszt</button></div>
        ${TT_CSOP.map(cs => { const a = ttAtlag(p, cs), sz = Math.round(a * 100), k = ttKesz(p, cs);
            return `<button type="button" class="tt-cs" data-ttnezet="${cs.k}"><span>${esc(cs.n)}${k ? ' ✓' : ''}</span><i><s style="width:${sz}%;background:${k ? '#16a34a' : `hsl(${Math.round(a * 125)},65%,48%)`}"></s></i><span>${sz}%</span></button>`; }).join('')}
    </div>`).join('')}</div>`;
}
function ttTabla(l, cs){
    if(!l.length) return '<div class="card tt-ures">Nincs a szűrésnek megfelelő munkatárs.</div>';
    return `<div class="card tt-tabla-k"><table class="tt-tabla"><thead><tr><th>Munkatárs</th>${cs.m.map(([id, n, g]) => `<th>${g ? `<a data-ttgst="${g}" title="Tananyag megnyitása">${esc(n)}</a>` : esc(n)}</th>`).join('')}<th>Összesen</th></tr></thead>
        <tbody>${l.map(p => { const a = ttAtlag(p, cs), k = ttKesz(p, cs);
            return `<tr><td>${esc(p.n)}${p.k ? `<span class="tt-k ${esc(p.k)}">${esc(p.k)}</span>` : ''}</td>${cs.m.map(([id]) => { const v = (p.e || {})[id];
                const van = v != null && v !== '';
                return `<td><button type="button" class="tt-cella ${van ? '' : 'ures'}" style="${van ? `background:${ttSzin(+v)}` : ''}" data-ttcella="${esc(p.id)}|${id}">${van ? Math.round(v * 100) + '%' : '–'}</button></td>`; }).join('')}
            <td class="tt-ossz ${k ? 'kesz' : ''}">${Math.round(a * 100)}%${k ? ' ✓' : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
}
// A Tudásbázis oldal a tudásról szól (ki hol tart): Tudásbázis + Bedolgozás. A statisztika (Control, Elemzések)
// a Beállítások → Statisztika pontban van, a vezetőknek és a fejlesztőnek.
let ttFo = store.load('sf_tt_fo', 'tudas'); if(ttFo !== 'bed') ttFo = 'tudas';   // 'tudas' | 'bed'
const ttFoValto = () => `<div class="tt-fo sf-seg" role="tablist">${[['tudas', 'Tudásbázis'], ['bed', 'Bedolgozás']].map(([k, n]) => `<button type="button" role="tab" data-ttfo="${k}" class="${ttFo === k ? 'on' : ''}" aria-selected="${ttFo === k}">${n}</button>`).join('')}</div>`;
// Beállítások → Statisztika: Control | Elemzések
let statFul = store.load('sf_stat_ful', 'attek'); if(!['attek', 'control', 'elemzes'].includes(statFul)) statFul = 'attek';
let statHost = null;
const statValto = () => `<div class="tt-fo sf-seg" role="tablist">${[['attek', 'Mutatók'], ['control', 'Control'], ['elemzes', 'Elemzések']].map(([k, n]) => `<button type="button" role="tab" data-statful="${k}" class="${statFul === k ? 'on' : ''}" aria-selected="${statFul === k}">${n}</button>`).join('')}</div>`;
// a Control és az Elemzések a Mutatók oldalba olvadt (13-statisztika.js); a régi rajzolók beágyazva maradnak
window.sfStatRajz = host => { statFul = 'attek'; statHost = host; host.classList.add('stat-gyoker'); host.dataset.stat = statFul; return statFul === 'elemzes' ? renderElemzesek(host) : statFul === 'attek' && typeof renderStatMutatok === 'function' ? renderStatMutatok(host) : renderControl(host); };
// a menüben is (Vezetői → Statisztika): vezetőknek, csapat-adminnak, fő adminnak
window.sfShowStatisztika = () => { const h = document.getElementById('statisztikaBody'); if(!h) return; h.innerHTML = '<div class="bl-stat"></div>'; return window.sfStatRajz(h.querySelector('.bl-stat')); };
const statUjra = () => { if(statHost && statHost.isConnected) window.sfStatRajz(statHost); };
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('.stat-gyoker')) return;
    const f = e.target.closest('[data-statful]'); if(f){ statFul = f.dataset.statful; store.save('sf_stat_ful', statFul); statUjra(); return; }
    const ch = e.target.closest('[data-ctrlhet]'); if(ch){ ctrlHet = Math.min(0, ctrlHet + +ch.dataset.ctrlhet); statUjra(); return; }
});
document.addEventListener('change', e => { const cb = e.target.closest && e.target.closest('[data-ctrlmind]'); if(!cb) return; ctrlMindCsapat = cb.checked; store.save('sf_ctrl_mind', ctrlMindCsapat); statUjra();
    const tt = document.getElementById('page-tudastar'); if(tt && !tt.hidden) renderTudastar(); });
async function renderTudastar(){
    const host = document.getElementById('tudastarBody'); if(!host) return;
    if(ttFo === 'bed'){
        const fej = sfLapFej('Bedolgozás', 'Az új munkatársak útja: Starter PG → PG 1–4 → Lezárás – ki hol tart, és kinél nyitott a házi feladat', ttFoValto());
        if(typeof window.sfBedAttekintes !== 'function'){ host.innerHTML = fej + sfVaz(); return; }
        return window.sfBedAttekintes(host, fej);
    }
    if(!PRV.tudastar) host.innerHTML = sfVaz();
    const d = await prvBetolt('tudastar');
    if(!prvLap('tudastar')) return;
    if(!Array.isArray(d.sz)) d.sz = [];
    ttSzinkron(d);
    const l = ttSzurt(), cs = TT_CSOP.find(x => x.k === ttNezet);
    if(!cs) ttNezet = 'attek';
    const ful = (k, n) => `<button type="button" class="sb-chip ${ttNezet === k ? 'on' : ''}" data-ttnezet="${k}">${esc(n)}</button>`;
    const kchip = (k, n) => `<button type="button" class="sb-chip ${ttKarrier === k ? 'on' : ''}" data-ttkarrier="${k}">${esc(n)}</button>`;
    host.innerHTML = sfLapFej('Tudásbázis', `Ki mennyire tudja az anyagokat · ${ttSzurt().length} munkatárs · 80% fölött számít késznek egy anyag`, ttFoValto()) + `
        <div class="tt-ful">${ful('attek', 'Áttekintés')}${TT_CSOP.map(c => ful(c.k, c.n)).join('')}</div>
        <div class="tt-szur"><div class="sb-chipek">${kchip('mind', 'Mindenki')}${TT_KARRIER.map(k => kchip(k, k)).join('')}</div>
        <label class="sf-kapcs"><input type="checkbox" data-ttcsakgst ${ttCsakGst ? 'checked' : ''}><i></i><span>Csak GST-jelöltek</span></label>${window.sfIsAdmin ? `<label class="sf-kapcs"><input type="checkbox" data-ctrlmind${ctrlMindCsapat ? ' checked' : ''}><i></i><span>Minden csapat</span></label>` : ''}</div>
        ${ttNezet === 'attek' || !cs ? ttKartyak(l) : ttTabla(l, cs)}
        ${prvNemFriss('tudastar') ? '<p class="sb-tipp">A szerver most lassú – a változások helyben mentődnek, és később szinkronizálódnak.</p>' : ''}`;
}
window.sfShowTudastar = function(){ renderTudastar(); };
// ---- Control: ki melyik nap hány percet töltött a 10 perces és a 2 órás füzettel, illetve az oldalon.
// Mindenki ugyanazt látja: a teljes csapatot (az activity_timers olvasása minden belépett munkatársnak engedett).
let ctrlHet = 0;   // 0 = ez a hét, -1 = előző…
const CTRL_NAPN = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
const ctrlNapK = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function ctrlNapok(){
    const ma = new Date(); ma.setHours(12, 0, 0, 0);
    const h = new Date(ma); h.setDate(ma.getDate() - (ma.getDay() + 6) % 7 + ctrlHet * 7);
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(h); d.setDate(h.getDate() + i); return d; });
}
// a fő admin a Controlban alapból a saját csapatát látja; a „Minden csapat” kapcsolóval a többit is
let ctrlMindCsapat = !!store.load('sf_ctrl_mind', false);
// mind = true: az egész csapat (a Control mindenkinek ugyanazt mutatja); egyébként a rálátási kör
function ctrlEmberek(mind){
    const cu = window.sfCurrentUser || {}, l = window.sfEmployeesList || [];
    // a fő admin mindenkit lát; más (vezető, csapat-admin) csak a saját csapatát és a beosztottjait – más csapat embereit nem
    const csapat = new Set((window.sfViewAsEmployees || []).map(x => x.uid));
    const mas = l.filter(e => e.uid && e.uid !== cu.uid && ((window.sfIsAdmin && ctrlMindCsapat) || (window.sfIsAdmin && csapat.has(e.uid)) || (window.sfVisibleUids && window.sfVisibleUids.has(e.uid)) || (mind && csapat.has(e.uid))))
        .sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email), 'hu'));
    const en = l.find(e => e.uid === cu.uid);
    return [{ uid: cu.uid, name: ((en && en.name) || cu.name || cu.email || 'Saját') + ' (te)', sajat: true }, ...mas.map(e => ({ uid: e.uid, name: e.name || e.email }))].filter(e => e.uid);
}
const ctrlPerc = sec => sec >= 30 ? Math.round(sec / 60) : 0;
async function ctrlAdat(uid, napok){
    const hok = [...new Set(napok.map(d => ctrlNapK(d).slice(0, 7)))];
    const [havi, regi] = await Promise.all([
        Promise.all(hok.map(h => window.sfAktivitasOlvas(`${uid}_nap_${h}`))),
        // a korábbi, napi "10 perces" számláló – a régi napokra is legyen adat
        Promise.all(napok.map(d => window.sfAktivitasOlvas(`${uid}_10p_${ctrlNapK(d)}`)))]);
    const nk = Object.assign({}, ...havi.map(x => (x && x.napok) || {}));
    const most = window.sfAktivitasMost && uid === (window.sfCurrentUser || {}).uid ? window.sfAktivitasMost() : null;
    return napok.map((d, i) => { const k = ctrlNapK(d), x = nk[k] || {}, r = (regi[i] && regi[i].seconds) || 0;
        const plus = most && most.nap === k ? most : { p10: 0, p2: 0, ossz: 0 };
        const p10 = Math.max((x.p10 || 0) + plus.p10, r);
        return { p10, p2: (x.p2 || 0) + plus.p2, ossz: Math.max((x.ossz || 0) + plus.ossz, p10) }; });
}
// prezentáció-vetítések az adott hét napjaira: [{ kulcs, nev, db, sec }] (db szerint csökkenő)
async function ctrlPreziAdat(uid, napok){
    const hok = [...new Set(napok.map(d => ctrlNapK(d).slice(0, 7)))];
    const docs = await Promise.all(hok.map(h => window.sfAktivitasOlvas(`${uid}_prezi_${h}`)));
    const nk = new Set(napok.map(ctrlNapK)), m = {};
    docs.forEach(x => { if(!x || !x.napok) return;
        Object.entries(x.napok).forEach(([nap, pk]) => { if(!nk.has(nap)) return;
            Object.entries(pk || {}).forEach(([k, v]) => { const r = m[k] || (m[k] = { kulcs: k, nev: (x.nevek && x.nevek[k]) || k, db: 0, sec: 0 });
                r.db += (v && v.db) || 0; r.sec += (v && v.sec) || 0; }); }); });
    return Object.values(m).sort((a, b) => b.db - a.db || b.sec - a.sec);
}
const ctrlIdo = sec => !sec ? '–' : sec < 60 ? `${sec}″` : sec < 3600 ? `${Math.round(sec / 60)}′` : `${Math.floor(sec / 3600)} ó ${Math.round(sec % 3600 / 60)}′`;
function ctrlPreziSorok(l){
    if(!l || !l.length) return '<p class="ctrl-pz-ures">Ezen a héten nem nyitott meg prezentációt.</p>';
    return `<table class="ctrl-pz"><thead><tr><th>Prezentáció</th><th>Megnyitás</th><th>Idő</th></tr></thead><tbody>${l.map(r => `<tr><td title="${esc(r.nev)}">${esc(r.nev)}</td><td>${r.db}×</td><td>${ctrlIdo(r.sec)}</td></tr>`).join('')}</tbody></table>`;
}
function ctrlPreziOsszesito(emb, pz){
    const m = {};
    emb.forEach((e, i) => (pz[i] || []).forEach(r => { const x = m[r.kulcs] || (m[r.kulcs] = { nev: r.nev, db: 0, sec: 0, kik: [] });
        x.db += r.db; x.sec += r.sec; x.kik.push(`${String(e.name).replace(/ \(te\)$/, '')} (${r.db}×, ${ctrlIdo(r.sec)})`); }));
    const l = Object.values(m).sort((a, b) => b.db - a.db || b.sec - a.sec);
    return `<section class="card ctrl-pz-k"><div class="ctrl-pz-fej"><b>Prezentációk</b><span>megnyitások és vetítéssel töltött idő ezen a héten</span></div>
        ${l.length ? `<div class="ctrl-tabla-k"><table class="ctrl-pz nagy"><thead><tr><th>Prezentáció</th><th>Megnyitás</th><th>Össz. idő</th><th>Átlag / megnyitás</th><th>Kik</th></tr></thead><tbody>${l.map(r =>
            `<tr><td>${esc(r.nev)}</td><td>${r.db}×</td><td>${ctrlIdo(r.sec)}</td><td>${r.db ? ctrlIdo(Math.round(r.sec / r.db)) : '–'}</td><td class="kik">${esc(r.kik.join(' · '))}</td></tr>`).join('')}</tbody></table></div>`
            : '<p class="ctrl-pz-ures">Ezen a héten még senki nem nyitott meg prezentációt.</p>'}</section>`;
}
// oldalmegnyitások az adott hét napjaira: { lap: db }
async function ctrlLapAdat(uid, napok){
    const hok = [...new Set(napok.map(d => ctrlNapK(d).slice(0, 7)))];
    const docs = await Promise.all(hok.map(h => window.sfAktivitasOlvas(`${uid}_lap_${h}`)));
    const nk = new Set(napok.map(ctrlNapK)), m = {};
    docs.forEach(x => Object.entries((x && x.napok) || {}).forEach(([nap, l]) => { if(nk.has(nap)) Object.entries(l || {}).forEach(([k, v]) => m[k] = (m[k] || 0) + (v || 0)); }));
    return m;
}
function ctrlLapHtml(emb, la){
    const lapNev = p => { const a = document.querySelector(`.nav a[data-page="${p}"]`); return a ? (a.title || (a.querySelector('.nav-label') || a).textContent.trim()) : p; };
    const minden = [...document.querySelectorAll('.nav a[data-page][data-ter="ovb"], .nav a[data-page][data-ter="mind"]')].map(a => a.dataset.page).filter(p => p !== 'admin');
    const ossz = p => la.reduce((s, m) => s + ((m && m[p]) || 0), 0);
    const lapok = [...new Set([...minden, ...la.flatMap(m => Object.keys(m || {}))])].sort((a, b) => ossz(b) - ossz(a));
    const hasznalt = lapok.filter(p => ossz(p) > 0), nem = lapok.filter(p => !ossz(p));
    const mx = Math.max(1, ...hasznalt.map(ossz));
    const nev1 = e => String(e.name).replace(/ \(te\)$/, '').split(' ').slice(-1)[0];
    return `<section class="card ctrl-lap-k"><div class="ctrl-pz-fej"><b>Oldalak használata</b><span>hányszor nyitották meg menüből ezen a héten · a mérés 2026. nov. 12-én indult</span></div>
        ${hasznalt.length ? `<div class="ctrl-tabla-k"><table class="ctrl-lap"><thead><tr><th>Oldal</th><th>Összesen</th>${emb.map(e => `<th title="${esc(e.name)}">${esc(nev1(e))}</th>`).join('')}</tr></thead><tbody>
            ${hasznalt.map(p => `<tr><td>${esc(lapNev(p))}</td><td class="o"><span class="sv" style="width:${Math.round(ossz(p) / mx * 70)}px"></span>${ossz(p)}</td>${la.map(m => `<td class="${(m && m[p]) ? '' : 'nulla'}">${(m && m[p]) || '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="ctrl-pz-ures">Ezen a héten még nincs mért oldalmegnyitás.</p>'}
        ${nem.length ? `<p class="ctrl-lap-nem"><b>Nem nyitották meg:</b> ${nem.map(p => esc(lapNev(p))).join(' · ')}</p>` : ''}</section>`;
}
async function renderControl(host){
    const napok = ctrlNapok(), ma = ctrlNapK(new Date());
    const cim = `${napok[0].getFullYear()}. ${napok[0].toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })} – ${napok[6].toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })}`;
    const fej = sfLapFej('Control', 'Ki melyik nap hány percet foglalkozott a 10 perces és a 2 órás füzettel, és mennyit volt az oldalon', `<div class="ctrl-het"><button type="button" class="tt-gomb" data-ctrlhet="-1" aria-label="Előző hét">‹</button><span>${ctrlHet === 0 ? 'Ez a hét' : ctrlHet === -1 ? 'Előző hét' : esc(cim)}</span><button type="button" class="tt-gomb" data-ctrlhet="1" aria-label="Következő hét"${ctrlHet >= 0 ? ' disabled' : ''}>›</button></div>` + (window.sfIsAdmin ? `<label class="sf-kapcs"><input type="checkbox" data-ctrlmind${ctrlMindCsapat ? ' checked' : ''}><i></i><span>Minden csapat</span></label>` : '') + statValto());
    if(typeof window.sfAktivitasOlvas !== 'function'){ host.innerHTML = fej + sfVaz(); return; }
    const emb = ctrlEmberek(true);
    host.innerHTML = fej + sfVaz() + ctrlAlakKartya();
    haviAlakBetolt();
    const [adat, pz, la] = await Promise.all([Promise.all(emb.map(e => ctrlAdat(e.uid, napok).catch(() => null))),
        Promise.all(emb.map(e => ctrlPreziAdat(e.uid, napok).catch(() => null))), Promise.all(emb.map(e => ctrlLapAdat(e.uid, napok).catch(() => ({}))))]);
    if(!host.isConnected || host.dataset.stat !== 'control') return;
    const sor = (nev, k, l, cel) => `<tr><th>${nev}</th>${l.map((x, i) => { const p = ctrlPerc(x[k]), nk = ctrlNapK(napok[i]);
        return `<td class="${nk === ma ? 'ma' : ''}${cel && p >= cel ? ' ok' : ''}${p ? '' : ' nulla'}">${p ? p + '′' : '–'}</td>`; }).join('')}<td class="ossz">${ctrlPerc(l.reduce((a, x) => a + x[k], 0)) || '–'}${l.some(x => x[k] >= 30) ? '′' : ''}</td></tr>`;
    // elöl a munkatársankénti napi idő (a fő nézet), utána az alakulás, az oldalhasználat és a prezentációk
    host.innerHTML = fej + `<p class="ctrl-megj">Percben. Csak a Sikerfüzetben aktívan töltött idő számít (látható fül, az elmúlt 5 percben volt mozgás); a privát rész nem. A 10 perces füzetnél zöld, ha megvan a napi 10 perc.</p>
        <div class="ctrl-racs">${emb.map((e, i) => { const l = adat[i];
            if(!l) return `<div class="card ctrl-k"><div class="ctrl-nev"><span class="tt-av">${esc(initialsTt(e.name))}</span><b>${esc(e.name)}</b></div><p class="ctrl-hiba">Nem sikerült betölteni.</p></div>`;
            const o = k => ctrlPerc(l.reduce((a, x) => a + x[k], 0));
            return `<div class="card ctrl-k"><div class="ctrl-nev"><span class="tt-av">${esc(initialsTt(e.name))}</span><b>${esc(e.name)}</b>
                <span class="ctrl-sum"><i class="c10">${o('p10')}′</i><i class="c2">${o('p2')}′</i><i class="co">${o('ossz')}′</i></span></div>
                <div class="ctrl-tabla-k"><table class="ctrl-tabla"><thead><tr><th></th>${napok.map(d => `<th class="${ctrlNapK(d) === ma ? 'ma' : ''}">${CTRL_NAPN[(d.getDay() + 6) % 7]}<small>${d.getDate()}</small></th>`).join('')}<th>Össz.</th></tr></thead>
                <tbody>${sor('10 perces', 'p10', l, 10)}${sor('2 órás', 'p2', l, 0)}${sor('Oldalon', 'ossz', l, 0)}</tbody></table></div>
                <div class="ctrl-pz-sz"><span>Prezentációk</span>${ctrlPreziSorok(pz[i])}</div></div>`; }).join('')}</div>` + ctrlAlakKartya() + ctrlLapHtml(emb, la) + ctrlPreziOsszesito(emb, pz);
}
// a saját havi tervek Van számai, utolsó 12 hónap (a Havi tervből áthozva)
// uid: kinek a Havi tervéből (alapból a nézett/saját) – a Statisztika munkatárs-nézete a kiválasztott munkatársét kéri
function ctrlAlakBelso(uid){
    if(!uid) return haviAlakHtml(new Date());
    const regi = window.sfViewedUid; window.sfViewedUid = uid;   // a haviKey a nézett felhasználóból számol
    try { return haviAlakHtml(new Date()); } finally { window.sfViewedUid = regi; }
}
function ctrlAlakKartya(uid){ return `<section class="card hv-k ctl-alak" id="ctlAlak"${uid ? ` data-uid="${esc(uid)}"` : ''}>${ctrlAlakBelso(uid)}</section>`; }
// a korábbi hónapok lehet, hogy csak a felhőben vannak meg
const haviAlakKert = new Set();
async function haviAlakBetolt(uid){
    if(!(window.sfIsConfigured && typeof window.sfGetHaviTerv === 'function')) return;
    const ma = new Date(), kerek = [];
    for(let k = 0; k <= 11; k++){
        const d = new Date(ma.getFullYear(), ma.getMonth() - k, 1);
        const key = uid ? `sf_havi_${uid}_${d.getFullYear()}_${d.getMonth()}` : haviKey(d);
        if(store.load(key, null) || haviAlakKert.has(key)) continue;
        haviAlakKert.add(key);
        kerek.push(window.sfGetHaviTerv(key.replace(/^sf_havi_/, '')).then(r => { if(r){ store.save(key, r); return true; } return false; }).catch(() => false));
    }
    if(!kerek.length) return;
    if((await Promise.all(kerek)).some(Boolean)){ const el = document.getElementById('ctlAlak'); if(el && (el.dataset.uid || '') === (uid || '')) el.innerHTML = ctrlAlakBelso(uid); }
}
document.addEventListener('click', e => {
    const tm = e.target.closest('#ctlAlak [data-hvtm]'); if(!tm) return;
    haviTortMetr = +tm.dataset.hvtm; const el = document.getElementById('ctlAlak'); if(el) el.innerHTML = ctrlAlakBelso(el.dataset.uid || '');
});
const initialsTt = n => String(n || '?').replace(/\(te\)$/, '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
function ttModal(p){
    const uj = !p; p = p || { id: 'm' + Date.now().toString(36), n: '', k: 'R0', v: '', g: false, e: {} };
    const ov = document.createElement('div'); ov.className = 'tt-modal';
    ov.innerHTML = `<div role="dialog" aria-modal="true"><h3>${uj ? 'Új munkatárs' : 'Munkatárs szerkesztése'}</h3>
        <label class="sb-mezo"><span>Név</span><input class="sb-in" data-tm="n" value="${esc(p.n)}" maxlength="60"></label>
        <label class="sb-mezo"><span>Karrierszint</span><select class="sb-in" data-tm="k">${TT_KARRIER.map(k => `<option ${p.k === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <label class="sb-mezo"><span>Vezető</span><input class="sb-in" data-tm="v" value="${esc(p.v || '')}" maxlength="60"></label>
        <label class="sb-kapcs"><input type="checkbox" data-tm="g" ${p.g ? 'checked' : ''}> GST-jelölt</label>
        <div class="sor">${uj ? '' : '<button type="button" class="tt-gomb torol" data-tmtorol>Törlés</button>'}<button type="button" class="tt-gomb" data-tmmegse>Mégse</button><button type="button" class="tt-gomb fo" data-tmment>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    const be = ov.querySelector('[data-tm="n"]'); be.focus();
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-tmmegse]')){ ov.remove(); return; }
        if(e.target.closest('[data-tmtorol]')){ if(!confirm(`Törlöd ${p.n} adatait a tudástárból?`)) return;
            PRV.tudastar.sz = ttLista().filter(x => x.id !== p.id); prvMent('tudastar'); ov.remove(); renderTudastar(); return; }
        if(e.target.closest('[data-tmment]')){
            const n = be.value.trim(); if(!n){ be.focus(); return; }
            Object.assign(p, { n, k: ov.querySelector('[data-tm="k"]').value, v: ov.querySelector('[data-tm="v"]').value.trim(), g: ov.querySelector('[data-tm="g"]').checked });
            if(uj) PRV.tudastar.sz = [...ttLista(), p];
            prvMent('tudastar'); ov.remove(); renderTudastar();
        }
    });
    ov.addEventListener('keydown', e => { if(e.key === 'Escape') ov.remove(); if(e.key === 'Enter' && e.target.matches('input.sb-in')) ov.querySelector('[data-tmment]').click(); });
}
// Import: JSON fájl { sz: [...] } – név szerint összefésüli a meglévőkkel.
function ttImport(){
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
        const f = inp.files && inp.files[0]; if(!f) return;
        let j; try { j = JSON.parse(await f.text()); } catch(e){ alert('Ez nem érvényes tudástár-fájl.'); return; }
        const be = Array.isArray(j) ? j : (j && Array.isArray(j.sz) ? j.sz : null);
        if(!be){ alert('Ez nem érvényes tudástár-fájl.'); return; }
        const ids = new Set(TT_CSOP.flatMap(c => c.m.map(m => m[0])));
        const lista = ttLista().slice(); let uj = 0, fris = 0;
        be.forEach(x => {
            if(!x || !String(x.n || '').trim()) return;
            const e = {}; Object.entries(x.e || {}).forEach(([k, v]) => { if(ids.has(k) && v != null && isFinite(+v)) e[k] = Math.max(0, Math.min(1, +v)); });
            const meg = lista.find(p => String(p.n).trim().toLowerCase() === String(x.n).trim().toLowerCase());
            const adat = { n: String(x.n).trim().slice(0, 60), k: TT_KARRIER.includes(x.k) ? x.k : 'R0', v: String(x.v || '').slice(0, 60), g: !!x.g };
            if(meg){ Object.assign(meg, adat); meg.e = { ...(meg.e || {}), ...e }; fris++; }
            else { lista.push({ id: 'm' + Date.now().toString(36) + uj, ...adat, e }); uj++; }
        });
        PRV.tudastar.sz = lista; prvMent('tudastar'); renderTudastar();
        alert(`Importálva: ${uj} új, ${fris} frissített munkatárs.`);
    };
    inp.click();
}
function ttCellaSzerk(btn){
    const [pid, id] = btn.dataset.ttcella.split('|'), p = ttLista().find(x => x.id === pid); if(!p) return;
    const v = (p.e || {})[id];
    btn.innerHTML = `<input type="number" min="0" max="100" step="5" inputmode="numeric" value="${v != null ? Math.round(v * 100) : ''}">`;
    const inp = btn.querySelector('input'); inp.focus(); inp.select();
    let kesz = false;
    const ment = mentse => { if(kesz) return; kesz = true;
        if(mentse){ const t = inp.value.trim(); p.e = p.e || {};
            if(t === '') delete p.e[id]; else { const n = Math.max(0, Math.min(100, Math.round(+t))); if(isFinite(n)) p.e[id] = n / 100; }
            prvMent('tudastar'); }
        renderTudastar(); };
    inp.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); ment(true); } if(e.key === 'Escape') ment(false); });
    inp.addEventListener('blur', () => ment(true));
    inp.addEventListener('click', e => e.stopPropagation());
}
document.addEventListener('change', e => {
    if(e.target.matches && e.target.matches('#page-tudastar [data-ttcsakgst]')){ ttCsakGst = e.target.checked; renderTudastar(); }
});
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('#page-tudastar')) return;
    const fo = e.target.closest('[data-ttfo]'); if(fo){ ttFo = fo.dataset.ttfo; store.save('sf_tt_fo', ttFo); renderTudastar(); return; }
    const nz = e.target.closest('[data-ttnezet]'); if(nz){ ttNezet = nz.dataset.ttnezet; store.save('sf_tt_nezet', ttNezet); renderTudastar(); return; }
    const kr = e.target.closest('[data-ttkarrier]'); if(kr){ ttKarrier = kr.dataset.ttkarrier; renderTudastar(); return; }
    // a tudástár közös: szerkeszteni csak az admin tud, a többiek ugyanazt látják
    if(!window.sfIsAdmin && e.target.closest('[data-ttuj], [data-ttimport], [data-ttszerk], [data-ttcella]')) return;
    if(e.target.closest('[data-ttuj]')){ ttModal(null); return; }
    if(e.target.closest('[data-ttimport]')){ ttImport(); return; }
    const sz = e.target.closest('[data-ttszerk]'); if(sz){ ttModal(ttLista().find(x => x.id === sz.dataset.ttszerk)); return; }
    const g = e.target.closest('[data-ttgst]'); if(g){ window.sfGstMegnyit(g.dataset.ttgst); return; }
    const c = e.target.closest('[data-ttcella]'); if(c && !c.querySelector('input')){ ttCellaSzerk(c); return; }
});

// ===== CSAPATTERV =====
// A Notion „Csapat – Tervezés” havi oldalainak megfelelője. A havi célok, a rekordok
// és a kézi mezők a vezető privát dokumentumában vannak: privat/{uid}_csapatterv
// { honapok: { 'ÉÉÉÉ-HH': { letszamMost, letszamCel, egysegTerv, infoTerv, sorok: { tagId: {...} }, snap } },
//   tagok: [kézzel felvett munkatársak], rejtett: [kivett automatikus tagok uid-ja], rekordok: [...] }.
// A munkatársak egységszámát (Van EH, darab) a saját Havi tervükből olvassuk (havi_terv/{uid}_{év}_{hó}),
// így amit ott beírnak, itt magától megjelenik – nem kell kétszer vezetni.
let ctHo = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
let ctArchiv = false, ctValaszt = null, ctHavi = {}, ctHaviReq = 0;
document.addEventListener('keydown', e => { if(e.key === 'Escape' && ctValaszt){ const pg = document.getElementById('page-csapatterv'); if(pg && !pg.hidden){ ctValaszt = null; renderCsapatterv(); } } });
const CT_KARRIER = ['R0', 'R1', 'R2', 'R3', 'GST'];
const ctKulcs = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const ctSzam = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const ctVan = v => v !== undefined && v !== null && String(v).trim() !== '';
const ctFt = n => Math.round(n).toLocaleString('hu-HU');
const ctHoNev = d => `${d.getFullYear()}. ${HU_MONTHS_FULL[d.getMonth()].toLowerCase()} · Q${Math.floor(d.getMonth() / 3) + 1}`;
function ctAdat(){ const d = PRV.csapatterv; ['tagok', 'rejtett', 'rekordok'].forEach(k => { if(!Array.isArray(d[k])) d[k] = []; }); if(!d.honapok || typeof d.honapok !== 'object') d.honapok = {}; return d; }
function ctHonap(k){ const h = ctAdat().honapok; if(!h[k]) h[k] = { sorok: {} }; if(!h[k].sorok) h[k].sorok = {}; return h[k]; }
// Munkatársak: saját magad + a beosztottaid (vezetői hozzáférés), mínusz a kivettek, plusz a kézzel felvettek.
function ctTagok(){
    const d = ctAdat(), own = window.sfCurrentUser, rejt = new Set(d.rejtett), l = [];
    if(own && !rejt.has(own.uid)) l.push({ id: 'u:' + own.uid, uid: own.uid, n: own.name || 'Én', sajat: true });
    const vis = window.sfVisibleUids || new Set();
    (window.sfEmployeesList || []).forEach(e => { if(own && e.uid === own.uid) return; if(vis.has(e.uid) && !rejt.has(e.uid)) l.push({ id: 'u:' + e.uid, uid: e.uid, n: e.name || e.email }); });
    d.tagok.forEach(t => l.push({ id: t.id, n: t.n, k: t.k, kezi: true }));
    return l;
}
// A Havi tervből számolt értékek (Egység = 7. oszlop, Lezárt ÜF = 6. oszlop).
function ctHaviOssz(h){
    if(!h) return null;
    let van = 0, darabVan = 0, darabTerv = 0;
    (h.weeks || []).forEach(w => { if(!w) return; van += ctSzam((w.van || [])[6]); darabVan += ctSzam((w.van || [])[5]); darabTerv += ctSzam((w.cel || [])[5]); });
    return { van, darabVan, darabTerv, terv: ctSzam(h.celES), rang: h.rang || '' };
}
// ===== TELEFONPARTY (vezetői dashboard) =====
// A csapat összes TP-vel jelölt ügyfele munkatársanként, a 3-2-1 eredményével (sikerült-e időpontot egyeztetni),
// összevetve a munkatárs Havi tervében a KÖVETKEZŐ hétre tervezett EL + TA időponttal.
let tpSzuro = 'mind', tpFul = 'akt', tpEredNyit = new Set(), tpEredMentT = null, tpEredUtolso = '';
const tpEredLokal = () => store.load('sf_tp_ered', {}) || {};
// a heti állás mentése (a hét végéig folyamatosan frissül – az utolsó állapot lesz a hét eredménye)
function tpEredRogzit(kulcs, adat){
    const j = JSON.stringify(adat); if(j === tpEredUtolso) return; tpEredUtolso = j;
    const l = tpEredLokal(); l[kulcs] = adat; store.save('sf_tp_ered', l);
    clearTimeout(tpEredMentT);
    tpEredMentT = setTimeout(() => { if(typeof window.sfTpEredMent === 'function') window.sfTpEredMent(kulcs.slice(0, 4), kulcs, adat).catch(e => console.warn('Telefonparty eredmény mentése sikertelen:', e)); }, 2500);
}
async function tpEredBetolt(){
    const l = Object.assign({}, tpEredLokal()), ev = new Date().getFullYear();
    if(typeof window.sfTpEredOlvas === 'function'){
        const d = await Promise.all([ev, ev - 1].map(e => window.sfTpEredOlvas(e).catch(() => null)));
        d.forEach(x => Object.entries((x && x.hetek) || {}).forEach(([k, v]) => { if(!l[k] || (v.mentve || 0) > (l[k].mentve || 0)) l[k] = v; }));
    }
    return Object.entries(l).sort((a, b) => b[0].localeCompare(a[0]));
}
// Eredmények fül – az Aktuális fül kártyás stílusában: hónaponként fejléc, hetenként egy kártya, lenyitva a munkatársak
function tpEredHtml(lista){
    const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
    const szin = p => p >= 100 ? '#16a34a' : p >= 60 ? '#eab308' : '#ef4444';
    if(!lista.length) return '<div class="card"><div class="card-body hv-ures-sz">Még nincs mentett telefonparty-eredmény. Az aktuális hét állása automatikusan mentődik, amikor megnyitod az Aktuális fület.</div></div>';
    // hónapokra csoportosítva: a hét ahhoz a hónaphoz tartozik, amelyikbe a péntek utáni OVB-hét esik
    const csop = new Map();
    lista.forEach(([k, h]) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + 3); const m = haviWeekForDate(d).monthDate;
        const hk = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`; if(!csop.has(hk)) csop.set(hk, { m, l: [] }); csop.get(hk).l.push([k, h]); });
    const chev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 6 6 6-6 6"/></svg>';
    const mezo = (cim, ert, al) => `<div class="tpe-m"><small>${cim}</small><b>${ert}</b>${al ? `<em>${al}</em>` : ''}</div>`;
    const tagSor = t => { const nev = t.nev || '', av = avatarColor(nev || '?'), p = pct(t.ok || 0, t.cel || 0);
        return `<div class="tpe-tag"><div class="tpe-tag-f"><span class="tp3-av" style="background:${av.bg};color:${av.fg}">${esc(initialsTt(nev))}</span>
                <div class="t"><b>${esc(nev)}</b><small>${t.pot || 0} TP-s ügyfél · ${t.kont || 0} felhívva</small></div>
                <span class="tp3-all ok">✓ ${t.ok || 0}${t.cel ? ` / ${t.cel}` : ''}</span>${t.no ? `<span class="tp3-all no">✕ ${t.no}</span>` : ''}
                ${t.ido != null ? `<span class="tp3-all ido" title="Party idő · időpont/óra">⏱ ${tpIdoF(t.ido)} · ${tpRata(t.ok || 0, t.ido)}/ó</span>` : ''}
                ${t.cel ? `<span class="tpe-pct" style="--c:${szin(p)}">${p}%</span>` : ''}</div>
            ${(t.idok || []).length ? `<div class="tpe-idok">${t.idok.map(x => `<span>📅 ${esc(x)}</span>`).join('')}</div>` : ''}</div>`; };
    const het = (k, h) => { const o = h.ossz || {}, p = pct(o.ok, o.cel), ny = tpEredNyit.has(k), kp = pct(o.kont, o.pot);
        return `<section class="tpe-het${ny ? ' ny' : ''}"><div class="tpe-het-f" data-tpered="${esc(k)}" role="button" tabindex="0" aria-expanded="${ny}">
                <span class="tpe-kw">${esc(String(h.kw || ''))}</span><div class="tpe-cim"><b>KW ${esc(String(h.kw || ''))}</b><small>${esc(h.ablak || '')}</small></div>
                ${mezo('Potenciál', o.pot || 0)}${mezo('Kontaktus', o.kont || 0, o.pot ? kp + '%' : '')}${mezo('Party idő', o.ido != null ? tpIdoF(o.ido) : '–', o.ido != null ? `${tpRata(o.ok || 0, o.ido)} időpont/óra` : '')}
                <div class="tp3-cimkek tpe-cimkek"><span class="ok">✓ ${o.ok || 0} lebeszélve</span><span class="no">✕ ${o.no || 0} nem sikerült</span><span class="meg">${o.meg || 0} még nem</span></div>
                <div class="tpe-cel">${o.cel ? `<div class="tpe-cel-f"><span>Cél: <b>${o.ok || 0} / ${o.cel}</b></span><em style="--c:${szin(p)}">${p}%</em></div><div class="tp3-sav"><s style="width:${p}%;background:${szin(p)}"></s></div>` : '<span class="tpe-nincs">nincs cél</span>'}</div>
                <span class="tpe-chev">${chev}</span></div>
            ${ny ? `<div class="tpe-tagok">${Object.values(h.tagok || {}).sort((a, b) => (b.ok || 0) - (a.ok || 0)).map(tagSor).join('') || '<p class="hv-ures-sz">Nincs munkatársankénti adat.</p>'}</div>` : ''}</section>`; };
    return [...csop.values()].map(({ m, l }) => {
        const o = l.reduce((a, [, h]) => { const x = h.ossz || {}; a.ok += x.ok || 0; a.cel += x.cel || 0; a.kont += x.kont || 0; a.no += x.no || 0;
            if(x.ido != null){ a.ido += x.ido; a.idoOk += x.ok || 0; a.vanIdo = true; } return a; }, { ok: 0, cel: 0, kont: 0, no: 0, ido: 0, idoOk: 0, vanIdo: false }), p = pct(o.ok, o.cel);
        return `<div class="tpe-ho"><div class="tpe-ho-f"><h3>${m.getFullYear()}. ${esc(HU_MONTHS_FULL[m.getMonth()].toLowerCase())}</h3><span class="tpe-hodb">${l.length} hét</span>
                <div class="tpe-hosum"><span>Kontaktus <b>${o.kont}</b></span><span class="ok">Lebeszélve <b>${o.ok}</b>${o.cel ? ` / ${o.cel}` : ''}</span><span class="no">Nem sikerült <b>${o.no}</b></span>${o.vanIdo ? `<span class="ido">Party idő <b>${tpIdoF(o.ido)}</b> · ${tpRata(o.idoOk, o.ido)} időpont/óra</span>` : ''}${o.cel ? `<span class="tpe-pct" style="--c:${szin(p)}">${p}%</span>` : ''}</div></div>
            <div class="tpe-lista">${l.map(([k, h]) => het(k, h)).join('')}</div></div>`;
    }).join('') + '<p class="tp-e-megj">Hetente a péntektől a következő hét vasárnapjáig tartó időszak végső állása. Kattints egy hétre a munkatársankénti bontásért.</p>';
}
const tpHavi = {};
// A telefonparty ablaka: a legutóbbi péntektől a következő hét vasárnapjáig (10 nap – a hétvégék átfedésben vannak).
// A „jövő hét” (cél, KW) az az OVB-hét, amelyik a péntek utáni hétfővel kezdődik.
function tpAblak(){
    const ma = new Date(); ma.setHours(0, 0, 0, 0);
    const tol = new Date(ma); tol.setDate(ma.getDate() - (ma.getDay() - 5 + 7) % 7);
    const ig = new Date(tol); ig.setDate(tol.getDate() + 10);
    return { tol, ig };
}
function tpKovHet(){
    const { tol } = tpAblak(), szo = new Date(tol); szo.setDate(tol.getDate() + 3);
    const m = haviWeekForDate(szo);
    return { ho: new Date(m.monthDate.getFullYear(), m.monthDate.getMonth(), 1), w: m.weekIdx };
}
function tpHetCel(h, ho, w){
    if(!h) return null;
    const het = (h.weeks || [])[w] || {}, cel = het.cel || [];
    let el = haviNum(cel[1]), ta = haviNum(cel[3]);
    if(!el && !ta && Array.isArray(h.formula)){      // a havi képletből, ha a heti cél nincs kiszámolva
        const n = haviWeekRanges(ho).length || 4;
        el = Math.round(haviNum(h.formula[1]) / n); ta = Math.round(haviNum(h.formula[3]) / n);
    }
    return { el, ta, ossz: el + ta };
}
// a Telefonparty kitölti a képernyő alját: a fejrész áll, csak a kártyák területe görget (gépen)
function tpMagassag(){
    const host = document.getElementById('telefonpartyBody'); if(!host) return;
    const gepen = matchMedia('(min-width:761px)').matches;
    host.classList.toggle('tp-kitolt', gepen);
    if(!gepen){ host.style.height = ''; return; }
    const top = host.getBoundingClientRect().top + (document.scrollingElement ? 0 : 0);
    let h = Math.max(320, window.innerHeight - Math.max(0, top) - 12);
    host.style.height = h + 'px';
    // ha a lap alján lévő belső margó miatt az egész oldal még görgetne, annyival kisebb legyen
    let sc = host.parentElement; while(sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
    sc = sc || document.scrollingElement;
    const tobb = sc ? sc.scrollHeight - sc.clientHeight : 0;
    if(tobb > 0 && h - tobb >= 320){ h -= tobb; host.style.height = h + 'px'; }
}
window.addEventListener('resize', () => { const pg = document.getElementById('page-telefonparty'); if(pg && !pg.hidden) tpMagassag(); });
let tpCsapatVolt = 0;
// Telefonparty-idő munkatársanként a heti ablakban (péntektől) – a napi aktivitás „tp” számlálójából (01-kezdolap.js)
let tpIdo = {}, tpIdoVolt = 0;
function tpIdoSec(uid, abl){
    const s = tpIdo[`${uid}_${ctrlNapK(abl.tol)}`]; if(s == null) return null;
    const m = uid === (window.sfCurrentUser || {}).uid && window.sfAktivitasMost ? window.sfAktivitasMost() : null;
    if(m && m.tp){ const d = new Date(m.nap + 'T12:00:00'); if(d >= abl.tol && d < abl.ig) return s + m.tp; }
    return s;
}
async function tpIdoTolt(uids, abl){
    if(typeof window.sfAktivitasOlvas !== 'function') return;
    const hok = [...new Set([abl.tol, new Date(abl.ig - 1)].map(d => ctrlNapK(d).slice(0, 7)))];
    await Promise.all(uids.filter(Boolean).map(async uid => {
        const docs = await Promise.all(hok.map(h => window.sfAktivitasOlvas(`${uid}_nap_${h}`).catch(() => null)));
        let s = 0; docs.forEach(x => Object.entries((x && x.napok) || {}).forEach(([k, v]) => { const d = new Date(k + 'T12:00:00'); if(d >= abl.tol && d < abl.ig) s += (v && v.tp) || 0; }));
        tpIdo[`${uid}_${ctrlNapK(abl.tol)}`] = s; }));
}
const tpIdoF = sec => sec == null ? '…' : sec < 60 ? '0:00' : fmtHourMin(sec);
const tpRata = (db, sec) => sec >= 300 ? (db / (sec / 3600)).toFixed(1).replace('.', ',') : '–';   // 5 perc alatt nincs értelme
async function renderTelefonparty(){
    const host = document.getElementById('telefonpartyBody'); if(!host) return;
    const me = window.sfCurrentUser || {};
    const { ho, w } = tpKovHet(), y = ho.getFullYear(), m = ho.getMonth();
    const kw = haviWeekKW(ho, w), hetSzo = haviWeekRanges(ho)[w] || '';
    // ki kié: a munkatársak (ránézési kör) + magam; az ügyfelek tulajdonosa szerint
    const nevek = new Map([[me.uid, (me.name || me.email || 'Én') + ' (te)']]);
    (window.sfViewAsEmployees || []).forEach(e => nevek.set(e.uid, e.name || e.email || ''));
    // a saját ügyfeleknél a helyi nyilvántartás a friss (ugyanaz, amit a 3-2-1 mutat) – azonos id esetén az felülírja a csapatlistát
    const sajatId = new Map((registry || []).filter(r => r && r.id).map(r => [r.id, r]));
    const csapat = (window.sfTpCsapat || window.sfAllClients || []).map(c => (c && c.id && sajatId.get(c.id)) || c);
    const lattId = new Set(csapat.map(c => c && c.id).filter(Boolean));
    const osszKliens = [...csapat, ...(registry || []).filter(r => r && !(r.id && lattId.has(r.id)))]
        .filter(c => c && c.tp && !c.mt && !regIsArchived(c.status));
    osszKliens.forEach(c => { if(c.ownerUid && !nevek.has(c.ownerUid)) nevek.set(c.ownerUid, c.ownerName || c.ownerEmail || 'Ismeretlen'); });
    // a heti telefonpartyról kinyomott (nem jelenlévő) munkatársak – hetente újraindul
    const kiKulcs = `sf_tp_ki_${y}_${m}_${w}`, kint = new Set(store.load(kiKulcs, []) || []);
    const kliensek = osszKliens.filter(c => !kint.has(c.ownerUid || me.uid));
    // Lebeszélve = csak a naptárban rögzített időpont a jövő hét elejétől (r.tpIdopont). A 3-2-1 kapcsolója azt jelzi, sikerült-e elérni
    // (ez külön oszlopban látszik); Nem sikerült = a 3-2-1-ben ✕ és nincs időpont.
    // Lebeszélve: a naptárban rögzített időpont péntektől a jövő hét vasárnapjáig
    const abl = tpAblak();
    const idop = c => { const t = c.tpIdopont && c.tpIdopont.at ? new Date(c.tpIdopont.at) : null; return t && t >= abl.tol && t < abl.ig ? c.tpIdopont : null; };
    const ablSzo = (() => { const v = new Date(abl.ig); v.setDate(v.getDate() - 1); const f = d => d.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric', weekday: 'short' }); return `${f(abl.tol)} – ${f(v)}`; })();
    const res = c => idop(c) ? 'ok' : c.resPenz === 'no' ? 'no' : 'pending';
    const tagok = [...nevek.entries()].filter(([uid]) => !kint.has(uid)).map(([uid, nev]) => {
        const l = kliensek.filter(c => c.ownerUid === uid || (!c.ownerUid && uid === me.uid));
        return { uid, nev, l, ok: l.filter(c => res(c) === 'ok').length, no: l.filter(c => res(c) === 'no').length, cel: tpHetCel(tpHavi[`${uid}_${y}_${m}`], ho, w), ido: tpIdoSec(uid, abl) };
    });
    const idoOssz = tagok.reduce((a, t) => a + (t.ido || 0), 0), idoVan = tagok.some(t => t.ido != null);
    const tpMod = typeof window.sfTpAktiv === 'function' ? window.sfTpAktiv() : '', kezi = typeof window.sfTpUlesKezi === 'function' ? window.sfTpUlesKezi() : null;
    const auto = typeof window.sfTpAuto === 'function' ? window.sfTpAuto() : true, ido2 = t => new Date(t).toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });
    const maAbl = (typeof window.sfTpNaptarMa === 'function' ? window.sfTpNaptarMa() : []).filter(a => a.ig > Date.now());
    const partyGomb = `<div class="tp-party-cs">
        ${tpMod === 'naptar' ? `<span class="tp-party on" title="A naptáradban most Telefonparty típusú esemény van – az idő számol">● Party a naptár szerint</span>`
            : kezi ? `<button type="button" class="tp-party on" data-tpparty="vege" title="Elindítva: ${ido2(kezi.t0)} – 4 óra után magától leáll">■ Party vége</button>`
            : `<button type="button" class="tp-party" data-tpparty="indul" title="Kézi indítás: innentől számolja a party-időt (legfeljebb 4 óráig)">▶ Party indul</button>`}
        <label class="tp-party-auto" title="Ha a saját naptáradban Telefonparty típusú esemény van, a mérés magától indul és áll le – gombnyomás nélkül is. Minden munkatárs a saját naptárát nézi, így az MT által beírt esemény is számít.">
            <input type="checkbox" data-tpauto${auto ? ' checked' : ''}> Naptár szerint automatikusan${auto && maAbl.length ? ` <em>ma ${maAbl.map(a => `${ido2(a.tol)}–${ido2(a.ig)}`).join(', ')}</em>` : ''}</label></div>`;
    const vanTag = tagok.filter(t => t.l.length || (t.cel && t.cel.ossz)), uresTag = tagok.filter(t => !vanTag.includes(t));
    const ossz = kliensek.length, ok = kliensek.filter(c => res(c) === 'ok').length, no = kliensek.filter(c => res(c) === 'no').length;
    // Kontaktus: akit felhívtak – a 3-2-1-ben elérve (✓) vagy nem sikerült (✕), illetve akinek már időpontja van
    const kontakt = kliensek.filter(c => c.resPenz === 'ok' || c.resPenz === 'no' || idop(c)).length;
    const celOssz = tagok.reduce((a, t) => a + (t.cel ? t.cel.ossz : 0), 0);
    const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
    const kpi = (cim, ert, al, szin) => `<div class="ct3-kpi tp3-kpi" style="--c:${szin}"><small>${cim}</small><b>${ert}</b>${al ? `<span>${al}</span>` : ''}</div>`;
    const TP_REND = { ok: 0, pending: 1, no: 2 };
    const szurt = l => (tpSzuro === 'mind' ? l : l.filter(c => res(c) === tpSzuro)).map((c, i) => [c, i]).sort((a, b) => TP_REND[res(a[0])] - TP_REND[res(b[0])] || a[1] - b[1]).map(x => x[0]);
    const CEL_NEV = { E: 'Elemzés', TA: 'Tanácsadás', SZ: 'Szerviz' };
    // ügyfélsor a Hívólista mintájára: monogram, név + típus, alatta telefon · jegyzet, jobbra az állapot
    const allapot = c => { const i = idop(c);
        if(i) return `<span class="tp3-all ok" title="${esc(i.cim || 'Naptárban rögzítve')}">📅 ${esc(new Date(i.at).toLocaleString('hu-HU', { month: 'short', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' }))}</span>`;
        if(c.resPenz === 'ok') return '<span class="tp3-all elert" title="A 3-2-1-ben elérve, de a naptárban még nincs rögzített időpont">Elérve · nincs időpont</span>';
        if(c.resPenz === 'no') return '<span class="tp3-all no">✕ Nem sikerült</span>';
        return '<span class="tp3-all meg">Még nem hívta</span>'; };
    const sor = c => { const av = avatarColor(c.name || '?'), tel = String(c.phone || '').replace(/[^\d+]/g, '');
        return `<div class="tp3-sor ${res(c)}"><span class="tp3-av" style="background:${av.bg};color:${av.fg}">${esc(regInitials(c.name || '?'))}</span>
            <div class="t"><div class="n"><b>${esc(c.name || '(névtelen)')}</b>${c.tp321c ? `<span class="tp-cel" title="${esc(CEL_NEV[c.tp321c] || '')}">${esc(c.tp321c)}</span>` : ''}</div>
                <small>${tel ? `<a href="tel:${esc(tel)}">${esc(c.phone)}</a>` : 'nincs telefonszám'}${c.tp321j ? ` · 📝 ${esc(c.tp321j)}` : ''}${c.tp321t ? ` · ${esc(c.tp321t)}` : ''}</small></div>
            ${allapot(c)}</div>`; };
    // heti pillanatkép az Eredmények fülhöz
    try {
        const idoSzo = c => new Date(idop(c).at).toLocaleString('hu-HU', { month: 'short', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });
        const tg = {}; vanTag.forEach(t => { tg[t.uid] = { nev: String(t.nev).replace(/ \(te\)$/, ''), pot: t.l.length, kont: t.l.filter(c => c.resPenz === 'ok' || c.resPenz === 'no' || idop(c)).length, ok: t.ok, no: t.no, cel: t.cel ? t.cel.ossz : 0,
            idok: t.l.filter(c => idop(c)).map(c => `${c.name || ''} · ${idoSzo(c)}`) }; if(t.ido != null) tg[t.uid].ido = t.ido; });
        const hk = ctrlNapK(abl.tol);
        if(ossz) tpEredRogzit(hk, { kw, ablak: ablSzo, ossz: Object.assign({ pot: ossz, kont: kontakt, ok, no, meg: ossz - ok - no, cel: celOssz }, idoVan ? { ido: idoOssz } : {}), tagok: tg, mentve: Date.now() });
    } catch(e){ console.warn(e); }
    const fulGomb = `<div class="sf-seg tp-ful" role="tablist"><button type="button" role="tab" data-tpful="akt" class="${tpFul === 'akt' ? 'on' : ''}">Aktuális</button><button type="button" role="tab" data-tpful="eredm" class="${tpFul === 'eredm' ? 'on' : ''}">Eredmények</button></div>`;
    const fulKot = () => host.querySelectorAll('[data-tpful]').forEach(b => b.addEventListener('click', () => { if(tpFul !== b.dataset.tpful){ tpFul = b.dataset.tpful; renderTelefonparty(); } }));
    if(tpFul === 'eredm'){
        host.innerHTML = `<div class="tp-fix">${sfLapFej('Telefonparty', 'A korábbi hetek eredményei', fulGomb)}</div><div class="tp-gorg tp-e-gorg"><div class="card pg-loading">Betöltés…</div></div>`;
        fulKot(); tpMagassag();
        const lista = await tpEredBetolt();
        if(tpFul !== 'eredm' || !host.isConnected) return;
        const tart = host.querySelector('.tp-e-gorg'); if(!tart) return;
        const rajz = () => { tart.innerHTML = tpEredHtml(lista);
            tart.querySelectorAll('[data-tpered]').forEach(r => r.addEventListener('click', () => { const k = r.dataset.tpered; tpEredNyit.has(k) ? tpEredNyit.delete(k) : tpEredNyit.add(k); rajz(); })); };
        rajz(); return;
    }
    const gorgVolt = (host.querySelector('.tp-gorg') || {}).scrollTop || 0;
    host.innerHTML = `<div class="tp-fix">${sfLapFej('Telefonparty', `A csapat TP-s ügyfelei – sikerült-e időpontot egyeztetni a következő hétre (KW ${kw} · ${esc(hetSzo)}) · lebeszéltnek számít a naptárban ${esc(ablSzo)} között rögzített időpont`, partyGomb + fulGomb)}
        <div class="tp-kpik">
            ${kpi('TP ügyfél potenciál', ossz, `${vanTag.filter(t => t.l.length).length} munkatársnál`, '#1f5fd0')}
            ${kpi('Kontaktus', kontakt, `felhívva${ossz ? ' · ' + pct(kontakt, ossz) + '% a TP-sekből' : ''}`, '#0891b2')}
            ${kpi('Lebeszélve', ok, (kontakt ? pct(ok, kontakt) + '% a kontaktusokból · ' : '') + 'naptárban rögzítve', '#16a34a')}
            ${kpi('Nem sikerült', no, '', '#dc2626')}
            ${kpi('Még nem', ossz - ok - no, '', '#64748b')}
            <div class="ct3-kpi tp3-kpi" style="--c:#ea580c" title="A party alatt a 10 perces füzeten, a Heti/Havi terven, a Sikerfüzeten és ezen az oldalon töltött aktív idő (3 perc tétlenség után nem számol), péntektől"><small>Party idő</small><b>${idoVan ? tpIdoF(idoOssz) : '…'}</b><span>${idoVan ? `${tpRata(ok, idoOssz)} időpont/óra` : 'betöltés…'}</span></div>
            <div class="ct3-kpi tp3-kpi tp3-cel"><small>Jövő heti cél</small><b>${celOssz ? `${ok} <em>/ ${celOssz}</em>` : '—'}</b>
                <span>${celOssz ? `EL + TA időpont · ${pct(ok, celOssz)}% teljesítve` : 'a Havi tervekből'}</span><div class="ct3-sav"><s style="width:${celOssz ? pct(ok, celOssz) : 0}%;background:#7c3aed"></s></div></div>
        </div>
        <div class="pv-chipek tp-szuro">${[['mind', 'Mind'], ['ok', '✓ Lebeszélve'], ['no', '✕ Nem sikerült'], ['pending', 'Még nem']].map(([k, n]) => `<button type="button" data-tpszur="${k}" class="${tpSzuro === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <div class="tp-gorg"><div class="tp-racs">${vanTag.length ? vanTag.map(t => { const l = szurt(t.l), cel = t.cel ? t.cel.ossz : 0;
            const nv = String(t.nev).replace(/ \(te\)$/, ''), av = avatarColor(nv), p = pct(t.ok, cel || t.l.length);
            return `<section class="tp3-mt"><div class="tp3-mt-f"><span class="tp3-av" style="background:${av.bg};color:${av.fg}">${esc(initialsTt(nv))}</span>
                    <div class="t"><b>${esc(t.nev)}</b><small>${t.l.length} TP-s ügyfél${cel ? ` · jövő heti cél: EL ${t.cel.el} + TA ${t.cel.ta}` : t.cel ? ' · a jövő hétre nincs EL / TA cél' : ' · nincs havi terv a hónapra'}</small></div>
                    <div class="tp3-db"><b>${t.ok}</b><em>${cel ? `/ ${cel}` : 'lebeszélve'}</em></div>
                    <button type="button" class="tp-ki" data-tpki="${esc(t.uid)}" title="Nincs jelen – kivétel a heti telefonpartyból">✕</button></div>
                <div class="tp3-sav"><s style="width:${p}%;background:${p >= 100 ? '#16a34a' : 'var(--blue)'}"></s></div>
                <div class="tp3-cimkek"><span class="ok">✓ ${t.ok} lebeszélve</span><span class="no">✕ ${t.no} nem sikerült</span><span class="meg">${t.l.length - t.ok - t.no} még nem</span><span class="ido" title="Party idő · időpont/óra">⏱ ${tpIdoF(t.ido)} · ${t.ido == null ? '…' : tpRata(t.ok, t.ido)} időpont/óra</span></div>
                ${l.length ? `<div class="tp3-lista">${l.map(sor).join('')}</div>`
                    : `<div class="hv-ures-sz" style="padding:8px 2px">${t.l.length ? 'Nincs a szűrésnek megfelelő ügyfél.' : 'Nincs TP-vel jelölt ügyfele.'}</div>`}
            </section>`; }).join('') : `<div class="card"><div class="card-body hv-ures-sz">Még senkinél nincs TP-vel jelölt ügyfél.</div></div>`}</div>
        ${uresTag.length ? `<p class="tp-lab">Nincs TP-s ügyfele és jövő heti terve: ${uresTag.map(t => esc(t.nev)).join(', ')}</p>` : ''}
        ${kint.size ? `<div class="tp-kint">Nincs jelen (kivéve a héten):${[...kint].map(uid => `<button type="button" data-tpbe="${esc(uid)}" title="Visszavétel">↩ ${esc(nevek.get(uid) || 'Ismeretlen')}</button>`).join('')}</div>` : ''}</div>`;
    tpMagassag(); fulKot();
    const gorgUj = host.querySelector('.tp-gorg'); if(gorgUj && gorgVolt) gorgUj.scrollTop = gorgVolt;
    const kiMent = () => { store.save(kiKulcs, [...kint]); renderTelefonparty(); };
    host.querySelectorAll('[data-tpki]').forEach(b => b.addEventListener('click', () => { kint.add(b.dataset.tpki); kiMent(); }));
    host.querySelectorAll('[data-tpbe]').forEach(b => b.addEventListener('click', () => { kint.delete(b.dataset.tpbe); kiMent(); }));
    // legfeljebb 10 sor látszik, a többi görgethető
    host.querySelectorAll('.tp3-lista').forEach(wr => { const tr = wr.querySelectorAll('.tp3-sor');
        if(tr.length > 10) wr.style.setProperty('--tp-max', (tr[10].offsetTop - wr.offsetTop) + 'px'); else wr.style.removeProperty('--tp-max'); });
    host.querySelectorAll('[data-tpszur]').forEach(b => b.addEventListener('click', () => { tpSzuro = b.dataset.tpszur; renderTelefonparty(); }));
    host.querySelectorAll('[data-tpparty]').forEach(b => b.addEventListener('click', () => { if(b.dataset.tpparty === 'indul') window.sfTpUlesIndit(); else window.sfTpUlesVege(); renderTelefonparty(); }));
    host.querySelectorAll('[data-tpauto]').forEach(c => c.addEventListener('change', () => { window.sfTpAutoAllit(c.checked); renderTelefonparty(); }));
    // party-idő: a munkatársak napi számlálóiból (legfeljebb percenként frissen), a naptár is
    if(typeof window.sfTpNaptarFrissit === 'function') window.sfTpNaptarFrissit();
    if(Date.now() - tpIdoVolt > 60000){
        tpIdoVolt = Date.now();
        tpIdoTolt([...nevek.keys()], abl).then(() => { const pg = document.getElementById('page-telefonparty'); if(pg && !pg.hidden && tpFul === 'akt') renderTelefonparty(); }).catch(e => console.warn('Party idő:', e));
    }
    // a csapattagok közben beírt 3-2-1 eredményei: oldalmegnyitáskor (legfeljebb percenként) frissen betöltjük
    if(typeof window.sfTpCsapatTolt === 'function' && Date.now() - tpCsapatVolt > 60000){
        tpCsapatVolt = Date.now();
        window.sfTpCsapatTolt().then(() => { const pg = document.getElementById('page-telefonparty'); if(pg && !pg.hidden) renderTelefonparty(); }).catch(() => {});
    }
    // a munkatársak havi terve (a jövő hét célja) – egyszer betöltjük, aztán újrarajzolunk
    const hianyzik = [...nevek.keys()].filter(uid => uid && !(`${uid}_${y}_${m}` in tpHavi));
    if(hianyzik.length){
        await Promise.all(hianyzik.map(async uid => { const k = `${uid}_${y}_${m}`;
            let h = store.load('sf_havi_' + k, null);
            if(window.sfIsConfigured && typeof window.sfGetHaviTerv === 'function'){ try { const r = await window.sfGetHaviTerv(k); if(r) h = r; } catch(_){} }
            tpHavi[k] = h || null; }));
        const pg = document.getElementById('page-telefonparty'); if(pg && !pg.hidden) renderTelefonparty();
    }
}
async function ctHaviBetolt(tagok){
    const req = ++ctHaviReq, y = ctHo.getFullYear(), m = ctHo.getMonth();
    await Promise.all(tagok.filter(t => t.uid).map(async t => {
        const kulcs = `${t.uid}_${y}_${m}`;
        if(kulcs in ctHavi) return;
        let h = store.load('sf_havi_' + kulcs, null);
        if(window.sfIsConfigured && typeof window.sfGetHaviTerv === 'function'){
            try { const r = await window.sfGetHaviTerv(kulcs); if(r) h = r; } catch(e){}
        }
        ctHavi[kulcs] = h || null;
    }));
    return req === ctHaviReq;
}
function ctSor(t, honap){
    const s = honap.sorok[t.id] || {}, a = t.uid ? ctHaviOssz(ctHavi[`${t.uid}_${ctHo.getFullYear()}_${ctHo.getMonth()}`]) : null;
    const terv = ctVan(s.terv) ? ctSzam(s.terv) : (a ? a.terv : 0);
    const van = a ? a.van : ctSzam(s.van);
    const darabTerv = ctVan(s.darabTerv) ? ctSzam(s.darabTerv) : (a ? a.darabTerv : 0);
    const darabVan = a ? a.darabVan : ctSzam(s.darabVan);
    const ufEH = ctTervEH(t.uid);
    return { s, a, terv, van, darabTerv, darabVan, ufEH, zaras: ctVan(s.zaras) ? ctSzam(s.zaras) : ufEH, k: (a && a.rang) || s.k || t.k || '' };
}
const ctSzin = p => p >= 80 ? '#16a34a' : p >= 50 ? '#eab308' : '#ef4444';
// Az ügyfelekhez könyvelt tervezett egység (EH) az adott hónapra – a nem ügyfélként lezártak és inaktívak nélkül.
const ctUfEH = r => parseFloat(String((r && r.egyseg) || '').replace(',', '.')) || 0;
function ctTervUf(uid){
    const ho = ctKulcs(ctHo);
    return (window.sfAllClients || []).filter(r => r && r.ownerUid === uid && r.tervHo === ho && !regIsArchived(r.status) && !['Lezárt – Nem ügyfél', 'Inaktív'].includes(regStatusNorm(r.status)));
}
const ctTervEH = uid => uid ? ctTervUf(uid).reduce((a, r) => a + ctUfEH(r), 0) : 0;
// a tervezett ügyfelek szakaszonként (a lenyitott sor ügyféllistájához)
const CT_SZAK = [['Új', 'Ú', '#94a3b8', s => !s || s === 'Új'], ['Telefonra vár', 'TV', '#64748b', s => s === 'Telefonra Vár'], ['Elemzés', 'E', '#2563eb', s => s === 'Elemzés'],
    ['TA', 'TA', '#7c3aed', s => s === 'Tanácsadás'], ['Szerviz', 'SZ', '#d97706', s => s === 'Szerviz'], ['Lezárva', 'L', '#16a34a', s => s === 'Lezárt – Ügyfél' || s === 'Lezárt – Nem ügyfél' || s === 'Inaktív']];
function ctPipeCsop(t){
    const ho = ctKulcs(ctHo);
    const l = t.uid ? (window.sfAllClients || []).filter(r => r && r.ownerUid === t.uid && !regIsArchived(r.status) && r.tervHo === ho) : [];
    return { l, cs: CT_SZAK.map(([n, rov, szin, f]) => { const x = l.filter(r => f(regStatusNorm(r.status))); return { n, rov, szin, x, eh: x.reduce((a, r) => a + ctUfEH(r), 0) }; }) };
}
// ===== Csapatterv – INFO-résztvevők (jobb felső gomb + modál, vezetők szerint csoportosítva) =====
// Két forrás: a 2 órás füzetben az adott INFO-ra tervezett jelöltek (toborzas.infoTerv) és a kézzel beírt nevek
// (a megosztott INFO-résztvevő lista, { n, v: vezető tag-id, vn: vezető neve } elemekkel).
function ctInfoKov(){ const ma = ketMaYmd(), l = ketInfoDatumok(); return l.find(d => d >= ma) || null; }
function ctInfoCsoportok(){
    const tagok = ctTagok(), kov = ctInfoKov(), cs = new Map();
    const csop = (id, nev) => { if(!cs.has(id)) cs.set(id, { id, nev, auto: [], kezi: [] }); return cs.get(id); };
    tagok.forEach(t => csop(t.id, t.n));
    if(kov){
        const sajat = new Map((registry || []).filter(r => r && r.id).map(r => [r.id, r])), latott = new Set();
        const own = window.sfCurrentUser || {};
        [...(window.sfAllClients || []).map(c => (c && c.id && sajat.get(c.id)) || c), ...(registry || [])].forEach(r => {
            if(!r || !r.mt) return; const kk = r.id || `${r.name || ''}|${r.ownerUid || own.uid}`; if(latott.has(kk)) return; latott.add(kk);
            if(((r.toborzas || {}).infoTerv || '') !== kov || ['Archív', 'Elutasítva'].includes(ketStatus(r))) return;
            const uid = r.ownerUid || own.uid; csop('u:' + uid, r.ownerName || (uid === own.uid ? (own.name || 'Én') : 'Ismeretlen')).auto.push(r.name || '(névtelen)');
        });
    }
    (info || []).forEach((x, i) => { const n = infoNev(x).trim(); if(!n) return;
        const v = x && typeof x === 'object' ? x.v : ''; csop(v || '_', v ? (x.vn || 'Ismeretlen vezető') : 'Vezető nélkül').kezi.push({ n, i }); });
    return { kov, l: [...cs.values()] };
}
const ctInfoDb = (cs, id) => { const c = cs.l.find(x => x.id === id); return c ? c.auto.length + c.kezi.length : 0; };
const ctInfoMikor = kov => { const nap = Math.round((new Date(kov + 'T00:00:00') - new Date(ketMaYmd() + 'T00:00:00')) / 86400000); return nap === 0 ? 'ma' : nap === 1 ? 'holnap' : nap + ' nap múlva'; };
function ctInfoGomb(){
    const cs = ctInfoCsoportok(), db = cs.l.reduce((a, c) => a + c.auto.length + c.kezi.length, 0);
    const mikor = cs.kov ? `${ketInfoNev(cs.kov, true)} · ${ctInfoMikor(cs.kov)}` : 'nincs INFO időpont';
    return `<button type="button" class="ct-info-gomb${cs.kov ? '' : ' nincs'}" data-ctinfo><i class="pont"></i><span><b>INFO résztvevők</b><small>${esc(mikor)}</small></span><em>${db}</em></button>`;
}
async function ctInfoModal(){
    if(!PRV.csapatterv){ try { await prvBetolt('csapatterv'); } catch(_){} if(!PRV.csapatterv) PRV.csapatterv = {}; }
    const ctLathato = () => { const pg = document.getElementById('page-csapatterv'); if(pg && !pg.hidden) renderCsapatterv(); };
    let ov = document.getElementById('ctInfoOv');
    if(!ov){ ov = document.createElement('div'); ov.id = 'ctInfoOv'; ov.className = 'ct-modal ct-info-ov'; document.body.appendChild(ov);
        ov.addEventListener('click', e => {
            if(e.target === ov || e.target.closest('[data-cizar]')){ ov.remove(); ctLathato(); return; }
            const del = e.target.closest('[data-cidel]'); if(del){ info.splice(+del.dataset.cidel, 1); ment(); return; }
            const add = e.target.closest('[data-ciadd]'); if(add) hozzaad(add.closest('.ct-ic'));
        });
        ov.addEventListener('keydown', e => { if(e.key === 'Escape'){ ov.remove(); ctLathato(); } else if(e.key === 'Enter' && e.target.matches('[data-ciin]')){ e.preventDefault(); hozzaad(e.target.closest('.ct-ic')); } });
    }
    const ment = () => { store.save('sf_info', info); syncInfoToCloud(); try { renderInfo(); } catch(_){} rajz(); };
    const hozzaad = box => { const inp = box && box.querySelector('[data-ciin]'); if(!inp) return; const n = inp.value.trim(); if(!n) { inp.focus(); return; }
        const id = box.dataset.cicsop; info.push(id === '_' ? n : { n, v: id, vn: box.dataset.cinev || '' }); ment();
        const uj = ov.querySelector(`.ct-ic[data-cicsop="${CSS.escape(id)}"] [data-ciin]`); if(uj) uj.focus(); };
    // résztvevő-sor a 10 perces füzet sorainak mintájára: monogram, név, alatta a forrás, jobbra címke / törlés
    const sorR = (n, jobb, al) => { const c = avatarColor(n); return `<div class="ct-ic-sor"><span class="ct-ic-av" style="background:${c.bg};color:${c.fg}">${esc(regInitials(n))}</span><div class="t"><b>${esc(n)}</b><small>${al}</small></div>${jobb}</div>`; };
    const rajz = () => { const cs = ctInfoCsoportok(), db = cs.l.reduce((a, c) => a + c.auto.length + c.kezi.length, 0);
        ov.innerHTML = `<div role="dialog" aria-modal="true" class="ct-info-m"><div class="ct-im-fej"><div><h3>INFO résztvevők</h3>
            <p>${cs.kov ? `Következő INFO: <b>${esc(ketInfoNev(cs.kov))}</b> · ${esc(ctInfoMikor(cs.kov))} · ${db} fő` : 'Még nincs következő INFO időpont megadva (admin beállítások).'}</p>
            ${window.sfInfoFazis ? `<p class="ct-im-fazis"><span>${window.sfInfoFazis.het}. hét</span>${esc(window.sfInfoFazis.nev)}</p>` : ''}</div><button type="button" class="ct-im-x" data-cizar aria-label="Bezárás">✕</button></div>
            <div class="ct-im-l">${cs.l.map(c => `<div class="ct-ic" data-cicsop="${esc(c.id)}" data-cinev="${esc(c.nev)}"><div class="ct-ic-f"><span class="ct-av" style="background:${avatarColor(c.nev).bg};color:${avatarColor(c.nev).fg}">${esc(initialsTt(c.nev))}</span><b>${esc(c.nev)}</b><em>${c.auto.length + c.kezi.length} fő</em></div>
                <div class="ct-ic-l">${c.auto.map(n => sorR(n, '<span class="ct-ic-cimke">2 órás füzet</span>', 'Tervezett INFO a 2 órás füzetben')).join('')}${c.kezi.map(k => sorR(k.n, `<button type="button" class="ct-ic-del" data-cidel="${k.i}" title="Törlés" aria-label="Törlés">${RC_DEL_IC}</button>`, 'Kézzel felvéve')).join('')}
                <div class="ct-ic-add"><span class="ct-ic-av">+</span><input data-ciin placeholder="Új résztvevő neve…" maxlength="60"><button type="button" data-ciadd>Hozzáad</button></div></div></div>`).join('')}</div>
            <p class="ct-im-tipp">A 2 órás füzetben a jelölt adatlapján a „Tervezett INFO” mezővel kerül ide magától – a többi nevet itt kézzel írhatod be.</p></div>`; };
    rajz();
    const elso = ov.querySelector('[data-ciin]'); if(elso) elso.focus();
}
document.addEventListener('click', e => { if(e.target.closest && e.target.closest('[data-ctinfo], [data-infonyit]')){ e.preventDefault(); ctInfoModal(); } });
// ===== Csapatterv – minden szám a munkatársak Havi tervéből =====
// aktivitás: a heti „van” értékek összege, a cél a havi képletből (ha nincs, a heti célok összege)
// az EL- és TA-időpont nem kell; a Szerviz (a Havi terv külön oszlopa, csak „van” értéke van) igen
const CT_AKT = [[0, 'Kont.'], [2, 'Elem.'], [4, 'Tan.'], [8, 'Szerviz'], [7, 'Ajánl.']];
function ctAktiv(h){
    const van = Array(9).fill(0), cel = Array(9).fill(0); if(!h) return null;
    (h.weeks || []).forEach(w => { if(!w) return; for(let k = 0; k < 8; k++){ van[k] += ctSzam((w.van || [])[k]); cel[k] += ctSzam((w.cel || [])[k]); } van[8] += ctSzam(w.szv); });
    if(Array.isArray(h.formula)) h.formula.forEach((f, k) => { if(ctVan(f)) cel[k] = ctSzam(f); });
    return { van, cel };
}
const ctAktSzin = (v, c) => !c ? '' : v / c >= .8 ? 'j' : v / c >= .5 ? 'k' : 'r';
function ctLanc(van, cel){ return `<div class="ct-lanc">${CT_AKT.map(([k, n]) => k === 8
    ? `<span class="szv" title="Szerviz: ${ctFt(van[k])}">${n}<b>${ctFt(van[k])}</b></span>`
    : `<span class="${ctAktSzin(van[k], cel[k])}" title="${esc(HAVI_METRICS[k])}: ${ctFt(van[k])} / ${cel[k] ? ctFt(cel[k]) : '–'}">${n}<b>${ctFt(van[k])}/${cel[k] ? ctFt(cel[k]) : '–'}</b></span>`).join('')}</div>`; }
function ctNyitHtml(t, h){
    const { l, cs } = ctPipeCsop(t);
    // a hónapra tervezett ügyfelek listája: kiből lesz egység (a legnagyobb EH elöl)
    const szak = r => cs.find(c => c.x.includes(r)) || { n: 'Új', szin: '#94a3b8' };
    const lez = r => regStatusNorm(r.status) === 'Lezárt – Ügyfél';
    const ehO = l.reduce((a, r) => a + ctUfEH(r), 0), ehL = l.filter(lez).reduce((a, r) => a + ctUfEH(r), 0);
    const ufLista = !t.uid ? '' : `<div class="ct-uf3"><div class="ct-uf3-f"><b>Tervezett ügyfelek ebben a hónapban</b><span>${l.length} ügyfél${ehO ? ` · ${ctFt(ehO)} EH, ebből ${ctFt(ehL)} EH lezárva` : ''}</span></div>
        ${l.length ? '<div class="ct-uf3-l">' + [...l].sort((a, b) => ctUfEH(b) - ctUfEH(a) || String(a.name || '').localeCompare(String(b.name || ''), 'hu')).map(r => { const c = avatarColor(r.name || '?'), sz = szak(r);
            return `<div class="ct-uf3-s${lez(r) ? ' lez' : ''}" data-ctuf="${esc(r.id || '')}" role="button" tabindex="0" title="Az ügyfél adatai"><span class="ct-ic-av" style="background:${c.bg};color:${c.fg}">${esc(regInitials(r.name || '?'))}</span>
                <div class="t"><b>${esc(r.name || 'Névtelen')}</b><small>${r.ajanlo ? 'ajánló: ' + esc(r.ajanlo) : esc(r.phone || '')}</small></div>
                <span class="ct-uf3-st" style="--c:${sz.szin}">${esc(r.status || 'Új')}</span><b class="eh">${ctUfEH(r) ? ctFt(ctUfEH(r)) + ' <em>EH</em>' : '<em>nincs EH</em>'}</b></div>`; }).join('') + '</div>'
        : '<div class="ct-ures">Ehhez a hónaphoz még nincs tervezett ügyfél – a 10 perces füzetben az ügyfél adatlapján a „Tervezett hónap” mezőben állítható.</div>'}</div>`;
    const n = haviWeekRanges(ctHo).length || 4, het = [];
    for(let w = 0; w < n; w++){ const x = (h && h.weeks || [])[w] || {}, v = x.van || [], van = k => ctSzam(v[k]);
        het.push(`<div class="ct-het"><small>${w + 1}. hét · KW${haviWeekKW(ctHo, w)}</small><b>Egység ${ctFt(van(6))}</b><span>${ctFt(van(0))} kont. · ${ctFt(van(2))} elem. · ${ctFt(van(4))} tan. · ${ctFt(ctSzam(x.szv))} szerv.</span></div>`); }
    return `<div class="ct-nyit-b">${t.uid ? `<div class="ct-hetek">${het.join('')}</div>` : ''}
        ${ufLista}
        ${t.kezi ? `<div class="ct-pip"><span>Kézzel felvett munkatárs – nincs Havi terve a Sikerfüzetben.</span><button type="button" class="ct-szerk" data-ctszerk="${esc(t.id)}">Számok szerkesztése</button></div>` : ''}</div>`;
}
function ctHtml(){
    const d = ctAdat(), k = ctKulcs(ctHo), honap = ctHonap(k), tagok = ctTagok(), ics = ctInfoCsoportok();
    const sorok = tagok.map(t => { const h = t.uid ? ctHavi[`${t.uid}_${ctHo.getFullYear()}_${ctHo.getMonth()}`] : null, r = ctSor(t, honap);
        if(r.a) r.terv = r.a.terv;   // a terv fix: amit a munkatárs a Havi tervébe írt
        const ak0 = ctAktiv(h); if(ak0 && !r.darabTerv) r.darabTerv = ak0.cel[5];   // lezárt ÜF cél a havi képletből
        return [t, r, h, ctAktiv(h) || { van: Array(9).fill(0), cel: Array(9).fill(0) }, ctInfoDb(ics, t.id)]; });
    const o = sorok.reduce((a, [, r, , ak, idb]) => { a.terv += r.terv; a.van += r.van; a.zaras += r.zaras; a.dt += r.darabTerv; a.dv += r.darabVan; a.info += idb;
        for(let k = 0; k < 9; k++){ a.av[k] += ak.van[k]; a.ac[k] += ak.cel[k]; } return a; }, { terv: 0, van: 0, zaras: 0, dt: 0, dv: 0, info: 0, av: Array(9).fill(0), ac: Array(9).fill(0) });
    const lMost = ctVan(honap.letszamMost) ? ctSzam(honap.letszamMost) : tagok.length, lCel = ctSzam(honap.letszamCel);
    const snap = { van: o.van, terv: o.terv, iv: o.info, it: 0 };
    const vanAdat = o.van || o.terv || o.info || ['letszamCel'].some(n => ctVan(honap[n]));
    if(vanAdat && JSON.stringify(honap.snap) !== JSON.stringify(snap)){ honap.snap = snap; prvMent('csapatterv'); }
    const varhato = Math.max(o.van, o.zaras), pc = x => o.terv ? Math.min(100, x / o.terv * 100) : 0;
    const kpi = (c, l, v, cel, egys, nyil, celok) => `<div class="ct3-kpi"${celok ? ' data-ctcelok role="button" tabindex="0"' : ''}><small>${l}${celok ? '<span>✎</span>' : ''}</small><b>${ctFt(v)} <em>${nyil ? '→ ' : '/ '}${cel ? ctFt(cel) : '–'} ${egys}</em></b><div class="ct3-sav"><s style="width:${cel ? Math.min(100, Math.round(v / cel * 100)) : 0}%;background:${c}"></s></div></div>`;
    const kpiFo = `<div class="ct3-kpi"><small>Egység · csapat</small><b>${ctFt(o.van)} <em>/ ${o.terv ? ctFt(o.terv) : '–'} EH${o.zaras ? ` · várható ${ctFt(varhato)}` : ''}</em></b>
        <div class="ct3-sav"><s class="csik" style="width:${pc(varhato)}%"></s><s style="width:${pc(o.van)}%;background:var(--blue)"></s></div>
        <div class="ct3-leg"><span><i style="background:var(--blue)"></i>Van ${ctFt(o.van)}</span><span><i class="csik"></i>Várható zárás ${ctFt(o.zaras)}</span>${o.terv ? `<span>Hiányzik ${ctFt(Math.max(0, o.terv - varhato))}</span>` : ''}</div></div>`;
    const rek = d.rekordok.map(r => `<button type="button" class="card ct-rk ${r.csapat ? 'cs' : ''}" data-ctrek="${esc(r.id)}"><div class="n">${esc(r.n)}</div>
        <div class="r">Darab <b>${ctVan(r.darab) ? esc(r.darab) : '–'}</b><span>${esc(r.darabD || '')}</span></div><div class="r">Bruttó ES <b>${ctVan(r.es) ? esc(r.es) : '–'}</b><span>${esc(r.esD || '')}</span></div></button>`).join('');
    const egy = (van, zaras, terv) => { const vh = Math.max(van, zaras), sz = terv ? Math.round(van / terv * 100) : 0, p = x => terv ? Math.min(100, x / terv * 100) : 0;
        return `<div class="v">${ctFt(van)} <em>/ ${terv ? ctFt(terv) : '–'} EH</em><span class="pct" style="color:${terv ? ctSzin(sz) : 'var(--muted)'}">${terv ? sz + '%' : '–'}</span></div>
            <div class="ct3-msav"><s class="csik" style="width:${p(vh)}%"></s><s style="width:${p(van)}%;background:var(--blue)"></s></div>`; };
    const sorHtml = ([t, r, h, ak, idb]) => { const ny = ctValaszt === t.id, c = avatarColor(t.n);
        const sor = `<div class="ct3-sor" data-ctnyit="${esc(t.id)}">
            <div class="ct3-nev"><span class="ct3-av" style="background:${c.bg};color:${c.fg}">${esc(initialsTt(t.n))}</span><div><div class="n"><b>${esc(t.n)}</b>${r.k ? `<span class="ct-k ${esc(r.k)}">${esc(r.k)}</span>` : ''}</div>
                <small>${t.kezi ? 'kézzel felvett' : r.a && r.terv ? `Terv: ${ctFt(r.terv)} EH · a Havi tervből` : r.a ? 'A Havi tervben nincs ES-cél' : 'Még nincs Havi terve erre a hónapra'}</small></div></div>
            <div class="ct3-m"><small>Egység · van / terv</small>${egy(r.van, r.zaras, r.terv)}</div>
            <div class="ct3-m"><small>Várható zárás</small><div class="v">${r.zaras ? `${ctFt(r.zaras)} <em>EH</em>` : '—'}</div></div>
            <div class="ct3-m"><small>Lezárt ÜF</small><div class="v">${ctFt(r.darabVan)} <em>/ ${r.darabTerv ? ctFt(r.darabTerv) : '–'}</em></div></div>
            <div class="ct3-m"><small>Aktivitás · van / cél</small>${ctLanc(ak.van, ak.cel)}</div>
            <div class="ct3-m"><small>INFO</small><div class="v">${idb} <em>fő</em></div></div>
            <button type="button" class="ct-x" data-ctki="${esc(t.id)}" title="Kivétel a csapattervből">✕</button></div>`;
        return ny ? `<div class="ct3-nyit">${sor}${ctNyitHtml(t, h)}</div>` : sor; };
    return `<div class="sb-fej sf-lapfej ct3-fej"><div><h2>Csapatterv</h2><p>Minden szám a munkatársak Havi tervéből jön – itt nincs mit kitölteni.</p></div>${ctInfoGomb()}</div>
        <div class="ct-fej"><div class="ct-lep"><button type="button" data-ctho="-1">‹</button><span class="ho">${ctHoNev(ctHo)}</span><button type="button" data-ctho="1">›</button>
        <button type="button" data-ctarch>Archívum</button></div><div class="ct-lep"><button type="button" data-ctrek="">+ Rekord</button><button type="button" class="fo" data-cttag>+ Munkatárs</button></div></div>
        <div class="ct3-kpik">${kpiFo}${kpi('#0891b2', 'Lezárt ügyfél', o.dv, o.dt, 'db')}${kpi('#7c3aed', 'Elemzés', o.av[2], o.ac[2], '')}${kpi('#16a34a', 'Csapatlétszám', lMost, lCel, 'fő', true, true)}</div>
        ${rek ? `<div class="ct-rek">${rek}</div>` : ''}
        <div class="ct3-lista">${sorok.map(sorHtml).join('') || '<div class="ct3-sor ct-ures">Még nincs munkatárs a csapattervben.</div>'}
        ${sorok.length > 1 ? `<div class="ct3-sor ossz"><div class="ct3-nev"><b>Csapat összesen</b></div><div class="ct3-m">${egy(o.van, o.zaras, o.terv).replace(/<div class="ct3-msav">[\s\S]*$/, '')}</div>
            <div class="ct3-m"><div class="v">${o.zaras ? `${ctFt(o.zaras)} <em>EH</em>` : '—'}</div></div><div class="ct3-m"><div class="v">${ctFt(o.dv)} <em>/ ${ctFt(o.dt)}</em></div></div>
            <div class="ct3-m">${ctLanc(o.av, o.ac)}</div><div class="ct3-m"><div class="v">${o.info} <em>fő</em></div></div><span></span></div>` : ''}</div>
        ${d.rejtett.length ? `<p class="sb-tipp">${d.rejtett.length} munkatárs ki van véve a tervből · <a href="#" data-ctvissza>visszahozás</a></p>` : ''}`;
}
// ===== Heti aktivitás-ranglista (finom motiváció) =====
// A munkatársak Havi tervéből (heti „van” értékek) pontozva: kontakt 1, EL időpont 2, elemzés 3, TA időpont 3, tanácsadás 4, lezárt ügyfél 5, ajánlás 1.
let ctRangMod = 'het';
const CT_PONT = [1, 2, 3, 3, 4, 5, 0, 1], CT_PONT_NEV = ['kontakt', 'EL időpont', 'elemzés', 'TA időpont', 'tanácsadás', 'lezárt', '', 'ajánlás'];
function ctRangHtml(tagok){
    const most = currentHaviWeek(), ugyanaz = most.monthDate.getFullYear() === ctHo.getFullYear() && most.monthDate.getMonth() === ctHo.getMonth();
    const mod = ugyanaz ? ctRangMod : 'ho';
    const l = tagok.filter(t => t.uid).map(t => {
        const h = ctHavi[`${t.uid}_${ctHo.getFullYear()}_${ctHo.getMonth()}`]; if(!h) return null;
        const hetek = (h.weeks || []).filter((w, i) => w && (mod === 'ho' || i === most.weekIdx));
        const db = CT_PONT.map((_, k) => hetek.reduce((a, w) => a + ctSzam((w.van || [])[k]), 0));
        return { t, db, pont: db.reduce((a, v, k) => a + v * CT_PONT[k], 0) };
    }).filter(Boolean).sort((a, b) => b.pont - a.pont);
    if(!l.length) return '';
    const max = Math.max(1, l[0].pont), ermek = ['arany', 'ezust', 'bronz'];
    return `<section class="card ct-rang"><div class="ct-rang-f"><div><h3>${mod === 'het' ? 'A hét legaktívabbjai' : 'A hónap legaktívabbjai'}</h3>
            <p>${mod === 'het' ? `${most.weekIdx + 1}. hét` : esc(ctHoNev(ctHo).split(' · ')[0])} · pontok a Havi tervek „van” értékeiből</p></div>
            ${ugyanaz ? `<span class="pz-seg2"><button type="button" data-ctrang="het"${mod === 'het' ? ' class="on"' : ''}>Hét</button><button type="button" data-ctrang="ho"${mod === 'ho' ? ' class="on"' : ''}>Hónap</button></span>` : ''}</div>
        <div class="ct-rang-l">${l.map((x, i) => `<div class="ct-rang-s${x.t.sajat ? ' en' : ''}${x.pont ? '' : ' nulla'}"><span class="hely${x.pont && i < 3 ? ' erem ' + ermek[i] : ''}">${i + 1}</span>
            <span class="t"><b>${esc(x.t.n)}${x.t.sajat ? ' <em>(te)</em>' : ''}</b>
            <span class="ct-rang-sav"><i style="width:${(x.pont / max * 100).toFixed(0)}%"></i></span>
            <small>${x.db.map((v, k) => v && CT_PONT[k] ? `${ctFt(v)} ${CT_PONT_NEV[k]}` : '').filter(Boolean).join(' · ') || 'még nincs rögzített aktivitás'}</small></span>
            <b class="pont">${ctFt(x.pont)}<small>pont</small></b></div>`).join('')}</div></section>`;
}
function ctArchHtml(){
    const h = ctAdat().honapok, ev = {};
    Object.keys(h).filter(k => h[k] && (h[k].snap || ctVan(h[k].egysegTerv))).sort().reverse().forEach(k => (ev[k.slice(0, 4)] = ev[k.slice(0, 4)] || []).push(k));
    const evek = Object.keys(ev).sort().reverse();
    return `<div class="ct-fej"><div><h2>Csapatterv – archívum</h2><p>A korábbi hónapok, évek szerint</p></div><div class="ct-lep"><button type="button" data-ctarch>← Vissza</button></div></div>
        ${evek.length ? `<div class="ct-arch">${evek.map(y => `<div><h3>${y}</h3><div class="ct-arch-racs">${ev[y].map(k => { const x = h[k], s = x.snap || {}, d = new Date(+k.slice(0, 4), +k.slice(5) - 1, 1);
            return `<button type="button" class="card ct-arch-k" data-ctugrik="${k}"><b>${ctHoNev(d)}</b><span>Egység: ${ctFt(s.van || 0)} / ${ctFt(s.terv || ctSzam(x.egysegTerv))} EH</span><span>INFO: ${ctFt(s.iv || 0)} / ${ctFt(s.it || ctSzam(x.infoTerv))}</span></button>`; }).join('')}</div></div>`).join('')}</div>`
            : '<div class="card ct-ures" style="padding:24px">Még nincs korábbi hónap.</div>'}`;
}
async function renderCsapatterv(){
    const host = document.getElementById('csapattervBody'); if(!host) return;
    if(!PRV.csapatterv) host.innerHTML = sfVaz();
    await prvBetolt('csapatterv');
    if(!prvLap('csapatterv')) return;
    if(ctArchiv){ host.innerHTML = ctArchHtml(); return; }
    host.innerHTML = ctHtml();
    // A munkatársak Havi tervét a háttérben töltjük, és utána újrarajzolunk.
    const tagok = ctTagok();
    if(tagok.some(t => t.uid && !(`${t.uid}_${ctHo.getFullYear()}_${ctHo.getMonth()}` in ctHavi))){
        if(await ctHaviBetolt(tagok) && prvLap('csapatterv') && !ctArchiv) renderCsapatterv();
    }
}
window.sfShowCsapatterv = function(){ ctHavi = {}; renderCsapatterv(); };
function ctModal(cim, mezok, ment, torol){
    const ov = document.createElement('div'); ov.className = 'ct-modal';
    ov.innerHTML = `<div role="dialog" aria-modal="true"><h3>${esc(cim)}</h3>${mezok}
        <div class="sor">${torol ? '<button type="button" class="torol" data-cmt>Törlés</button>' : ''}<button type="button" data-cmm>Mégse</button><button type="button" class="fo" data-cms>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    const elso = ov.querySelector('input,select'); if(elso) elso.focus();
    const ertek = n => { const el = ov.querySelector(`[data-cm="${n}"]`); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : ''; };
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-cmm]')) ov.remove();
        else if(e.target.closest('[data-cmt]')){ if(torol()){ ov.remove(); renderCsapatterv(); } }
        else if(e.target.closest('[data-cms]')){ if(ment(ertek) !== false){ prvMent('csapatterv'); ov.remove(); renderCsapatterv(); } }
    });
    ov.addEventListener('keydown', e => { if(e.key === 'Escape') ov.remove(); if(e.key === 'Enter' && e.target.matches('input')) ov.querySelector('[data-cms]').click(); });
}
const ctMezo = (n, cim, v, tip) => `<label class="sb-mezo"><span>${cim}</span><input class="sb-in" data-cm="${n}" value="${esc(v == null ? '' : v)}" ${tip === 'szam' ? 'inputmode="decimal"' : ''}></label>`;
function ctCelokModal(){
    const h = ctHonap(ctKulcs(ctHo));
    ctModal(`Csapatlétszám – ${ctHoNev(ctHo)}`, `<div class="ket">${ctMezo('letszamMost', 'Létszám most (fő)', h.letszamMost, 'szam')}${ctMezo('letszamCel', 'Létszám cél (fő)', h.letszamCel, 'szam')}</div>
        <p class="sb-tipp" style="margin:0">Üresen hagyva a létszám a csapattervben szereplő munkatársak száma.</p>`,
        v => { ['letszamMost', 'letszamCel'].forEach(n => { const x = v(n); if(x === '') delete h[n]; else h[n] = x; }); });
}
function ctRekordModal(id){
    const d = ctAdat(), r = d.rekordok.find(x => x.id === id), uj = !r, x = r || { id: 'r' + Date.now().toString(36) };
    ctModal(uj ? 'Új rekord' : 'Rekord szerkesztése', `${ctMezo('n', 'Kié (pl. Csapat vagy név)', x.n)}
        <label class="sb-kapcs"><input type="checkbox" data-cm="csapat" ${x.csapat ? 'checked' : ''}> Csapatrekord (kiemelve)</label>
        <div class="ket">${ctMezo('darab', 'Darab rekord', x.darab, 'szam')}${ctMezo('darabD', 'Mikor (pl. 2025.04)', x.darabD)}</div>
        <div class="ket">${ctMezo('es', 'Bruttó ES rekord', x.es, 'szam')}${ctMezo('esD', 'Mikor (pl. 2024.10)', x.esD)}</div>`,
        v => { const n = v('n'); if(!n) return false; Object.assign(x, { n, csapat: v('csapat'), darab: v('darab'), darabD: v('darabD'), es: v('es'), esD: v('esD') }); if(uj) d.rekordok.push(x); },
        uj ? null : () => { if(!confirm('Törlöd ezt a rekordot?')) return false; d.rekordok = d.rekordok.filter(y => y !== r); prvMent('csapatterv'); return true; });
}
// ===== Ügyfél-ablak (középen): a munkatárs tervezett ügyfelének adatai, csak olvasásra =====
function ctUfModal(id){
    const r = (window.sfAllClients || []).find(x => x && x.id === id); if(!r) return;
    document.querySelector('.ct-uf-modal')?.remove();
    const c = avatarColor(r.name || '?'), st = regStatusNorm(r.status) || 'Új', eh = ctUfEH(r);
    const tel = String(r.phone || '').replace(/[^\d+]/g, '');
    const sor = (cim, ert) => ert ? `<div><small>${cim}</small><span>${ert}</span></div>` : '';
    const jegyz = cliNotes(r).slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))).slice(0, 3);
    const k = r.kiertekelo && r.kiertekelo.status && r.kiertekelo.status !== 'nem_kell' ? r.kiertekelo : null;
    const ov = document.createElement('div'); ov.className = 'ct-modal ct-uf-modal';
    ov.innerHTML = `<div role="dialog" aria-modal="true" tabindex="-1" aria-label="${esc(r.name || 'Ügyfél')}">
        <button type="button" class="ct-uf-x" data-cufzar aria-label="Bezárás">×</button>
        <div class="ct-uf-fej"><span class="ct-ic-av" style="background:${c.bg};color:${c.fg}">${esc(regInitials(r.name || '?'))}</span>
            <div><h3>${esc(r.name || 'Névtelen')}</h3><p>${esc(r.ownerName || '')}${r.ownerName ? ' ügyfele' : ''}${r.tervHo ? ' · tervezve: ' + esc(regTervHoNev(r.tervHo)) : ''}</p></div></div>
        <div class="ct-uf-cimkek"><span class="ct-uf3-st" style="--c:${regStatusSzin(r.status)}">${esc(st)}</span>
            <span class="ct-uf-eh">${eh ? ctFt(eh) + ' EH' : 'nincs EH'}</span>${k ? `<span class="kt-status-badge${k.status === 'elvegezve' ? ' done' : ''}">Kiértékelő: ${k.status === 'elvegezve' ? 'elvégezve' : 'függő'}</span>` : ''}</div>
        <div class="ct-uf-adat">
            ${sor('Telefon', tel ? `<a href="tel:${esc(tel)}">${esc(r.phone)}</a>` : '')}
            ${sor('E-mail', r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : '')}
            ${sor('Település', esc(r.lakhely || ''))}
            ${sor('Ajánló', esc(r.ajanlo || ''))}
            ${sor('Tanácsadó', esc(r.munkatars || ''))}
            ${sor('Ajánlások', r.ajanlasok ? esc(String(r.ajanlasok)) : '')}
        </div>
        ${jegyz.length ? `<div class="ct-uf-jegyz"><small>Legutóbbi jegyzetek</small>${jegyz.map(n => `<div><b>${esc(n.byName || '—')}</b><em>${esc(cliNoteDate(n.at))}</em><p>${esc(n.text || '')}</p></div>`).join('')}</div>` : ''}
        <div class="sor"><button type="button" data-cufzar>Bezárás</button>${typeof window.sfUgyfelAdatlap === 'function' && r.id ? '<button type="button" class="fo" data-cufadatlap>Teljes adatlap a 10 perces füzetben</button>' : ''}</div>
    </div>`;
    document.body.appendChild(ov);
    const zar = () => { ov.remove(); document.removeEventListener('keydown', bill, true); };
    const bill = e => { if(e.key === 'Escape'){ e.stopPropagation(); zar(); } };
    document.addEventListener('keydown', bill, true);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-cufzar]')) zar();
        else if(e.target.closest('[data-cufadatlap]')){ zar(); window.sfUgyfelAdatlap(r.id, 'adatok'); }
    });
    ov.firstElementChild.focus();
}
// billentyűzettel is megnyitható (Enter / szóköz a fókuszált ügyfél-soron)
document.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('#page-csapatterv [data-ctuf]')){ e.preventDefault(); ctUfModal(e.target.dataset.ctuf); } });
function ctTagModal(){
    ctModal('Munkatárs felvétele', `${ctMezo('n', 'Név')}<label class="sb-mezo"><span>Karrierszint</span><select class="sb-in" data-cm="k"><option value="">–</option>${CT_KARRIER.map(k => `<option>${k}</option>`).join('')}</select></label>
        <p class="sb-tipp" style="margin:0">Akkor kell, ha a munkatárs nem használja a Sikerfüzetet – a beosztottaid automatikusan megjelennek.</p>`,
        v => { const n = v('n'); if(!n) return false; ctAdat().tagok.push({ id: 'k' + Date.now().toString(36), n, k: v('k') }); });
}
function ctSorModal(id){
    const t = ctTagok().find(x => x.id === id); if(!t || !t.kezi) return;
    const h = ctHonap(ctKulcs(ctHo)), s = h.sorok[id] || {}, M = ['terv', 'van', 'zaras', 'darabTerv', 'darabVan'];
    ctModal(t.n, `<div class="ket">${ctMezo('terv', 'Terv EH', s.terv, 'szam')}${ctMezo('van', 'Van EH', s.van, 'szam')}</div>
        <div class="ket">${ctMezo('darabVan', 'Lezárt ÜF – van', s.darabVan, 'szam')}${ctMezo('darabTerv', 'Lezárt ÜF – terv', s.darabTerv, 'szam')}</div>
        ${ctMezo('zaras', 'Várható zárás (EH)', s.zaras, 'szam')}`,
        v => { const ns = h.sorok[id] = h.sorok[id] || {}; M.forEach(n => { const x = v(n); if(x === '') delete ns[n]; else ns[n] = x; }); });
}
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('#page-csapatterv')) return;
    const ho = e.target.closest('[data-ctho]'); if(ho){ ctHo = new Date(ctHo.getFullYear(), ctHo.getMonth() + (+ho.dataset.ctho), 1); ctHavi = {}; renderCsapatterv(); return; }
    if(e.target.closest('[data-ctarch]')){ ctArchiv = !ctArchiv; renderCsapatterv(); return; }
    const rm = e.target.closest('[data-ctrang]'); if(rm){ ctRangMod = rm.dataset.ctrang; renderCsapatterv(); return; }
    const ug = e.target.closest('[data-ctugrik]'); if(ug){ const k = ug.dataset.ctugrik; ctHo = new Date(+k.slice(0, 4), +k.slice(5) - 1, 1); ctArchiv = false; ctHavi = {}; renderCsapatterv(); return; }
    if(e.target.closest('[data-cttag]')){ ctTagModal(); return; }
    if(e.target.closest('[data-ctcelok]')){ ctCelokModal(); return; }
    const rk = e.target.closest('[data-ctrek]'); if(rk){ ctRekordModal(rk.dataset.ctrek); return; }
    const sz = e.target.closest('[data-ctszerk]'); if(sz){ ctSorModal(sz.dataset.ctszerk); return; }
    const uf = e.target.closest('[data-ctuf]'); if(uf){ ctUfModal(uf.dataset.ctuf); return; }
    const ny = e.target.closest('[data-ctnyit]'); if(ny && !e.target.closest('button, a, input')){ const id = ny.dataset.ctnyit;
        ctValaszt = ctValaszt === id ? null : id; renderCsapatterv(); return; }
    const ki = e.target.closest('[data-ctki]');
    if(ki){ const id = ki.dataset.ctki, d = ctAdat(), t = ctTagok().find(x => x.id === id); if(!t) return;
        if(!confirm(`Kiveszed ${t.n} sorát a csapattervből?${t.kezi ? '' : ' (Később visszahozható.)'}`)) return;
        if(t.kezi) d.tagok = d.tagok.filter(x => x.id !== id); else d.rejtett.push(t.uid);
        prvMent('csapatterv'); renderCsapatterv(); return; }
    if(e.target.closest('[data-ctvissza]')){ e.preventDefault(); ctAdat().rejtett = []; prvMent('csapatterv'); renderCsapatterv(); }
});
