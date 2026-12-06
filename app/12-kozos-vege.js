// Sikerfüzet – Közös sor-megnyitás, ajánlási fa, elemzés-áttekintő, globális kereső, képnéző, Mai nap
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== KÖZÖS: sor megnyitása a 10 perces / 2 órás füzetben (kereső, ajánlási fa, Mai nap) =====
function regSorNyit(idx, ful){
    const r = registry[idx]; if(!r) return;
    if(r.mt){
        prvMenj('ketoras');
        ketorasExpandedIdx = idx; ketDetailTab = 'adatok'; cliMarkSeen(idx); renderKetorasList();
        requestAnimationFrame(() => { const el = document.querySelector(`#ketorasViews [data-ketopen="${idx}"], #ketorasViews [data-ketpipe="${idx}"]`); if(el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
        return;
    }
    prvMenj('ugyfelek');
    if(regView === 'fa' || regView === 'ugyletek'){ regView = 'tabla'; store.save('sf_regview', regView); }
    if(!regMatched().some(o => o.i === idx)){
        regFilters = []; regSearch = ''; regLive.value = '';
        const s = document.getElementById('regSearch'); if(s) s.value = '';
        regShowArchived = regIsArchived(r.status);
        renderRegFilters();
    }
    const kulcs = regGroupBy === 'status' ? (r.status || '') : regGroupBy === 'kezelo' ? (r.ownerName || '') : regGroupBy === 'munkatars' ? (r.munkatars || '') : null;
    if(kulcs !== null) regGroupClosed[kulcs] = false;
    regExpandedIdx = idx; regDetailTab = ful || 'adatok'; cliMarkSeen(idx);
    renderRegistry();
    requestAnimationFrame(() => { const el = document.querySelector(`#regViews [data-open="${idx}"], #regViews [data-pipe="${idx}"]`); if(el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
}
// ékezet- és kisbetű-független összevetéshez
const gkNorm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// ===== AJÁNLÁSI FA (10 perces füzet, „Fa” nézet) =====
// Az „Ajánló személy” mezőt az ügyfelek nevéhez illesztjük (ékezet, kis-nagybetű és névsorrend nélkül).
// Akit nem találunk az ügyfelek között, külső ajánlóként jelenik meg.
let regFaNyitva = store.load('sf_regfa_zart', {});   // összecsukott ágak
/* regFaAdat(): az app/00-kozos.js-ben – más fájlok már betöltéskor használják */
/* renderRegFa(): az app/00-kozos.js-ben – más fájlok már betöltéskor használják */
document.addEventListener('click', e => {
    if(!e.target.closest('#regFa')) return;
    const z = e.target.closest('[data-rfzar]');
    if(z){ const k = z.dataset.rfzar; if(regFaNyitva[k]) delete regFaNyitva[k]; else regFaNyitva[k] = 1; store.save('sf_regfa_zart', regFaNyitva); renderRegFa(); return; }
    const n = e.target.closest('[data-rfnyit]'); if(n) regSorNyit(+n.dataset.rfnyit);
});

// ===== ELEMZÉS-ÁTTEKINTŐ (Control → Elemzések) =====
// Ki hány elemzést kezdett és fejezett be a hónapban; a vagyoni piramis hiányzó (és máshol kötött)
// témakörei ügyfelenként – ez a keresztértékesítési lista.
let elHo = 0, elTema = '', elEmber = '', elCsak = 'hianyzik';
function elPiramis(r){
    const a = (r.elemzofuzet && r.elemzofuzet.a) || {}, ki = [];
    efPirElemek().forEach(({ id, n, f, szint, csop }) => ki.push({ id, n: id === 'hatra' ? 'Hátramaradottak (kockázati élet)' : n, szint, all: efPirAllapot(id, f, a)[0] }));
    return ki;
}
function elUgyfelek(){
    const cu = window.sfCurrentUser || {}, emb = ctrlEmberek(), uids = new Set(emb.map(e => e.uid));
    const l = [...new Set([...(window.sfAllClients || []), ...registry])].filter(r => r && r.elemzofuzet && typeof r.elemzofuzet === 'object');
    return l.map(r => ({ r, uid: r.ownerUid || cu.uid })).filter(x => uids.has(x.uid));
}
// csakUid: a Statisztika munkatárs-nézetében csak az ő elemzései (a csapat többi tagja nélkül)
function renderElemzesek(host, beagy, csakUid){
    const ho = new Date(); ho.setDate(1); ho.setMonth(ho.getMonth() + elHo);
    const hoK = `${ho.getFullYear()}-${String(ho.getMonth() + 1).padStart(2, '0')}`;
    const emb = ctrlEmberek().filter(e => !csakUid || e.uid === csakUid), l = elUgyfelek().filter(x => !csakUid || x.uid === csakUid);
    const elE = csakUid || elEmber;
    const benne = iso => String(iso || '').slice(0, 7) === hoK;
    // amíg a „Banki, biztosítói kapcsolatok” / piramis oldalon nincs semmi, a témakörök még nincsenek felmérve
    const felmert = r => !!r.elemzofuzet.kesz || Object.keys(r.elemzofuzet.a || {}).some(k => /^(kb|mt|bf|pir)\./.test(k));
    const sorok = l.map(x => ({ ...x, pir: felmert(x.r) ? elPiramis(x.r) : [] }));
    const nemFelmert = sorok.filter(x => !x.pir.length && (!elE || x.uid === elE)).length;
    const ember = emb.map(e => { const s = sorok.filter(x => x.uid === e.uid);
        return { e, indult: s.filter(x => benne(x.r.elemzofuzet.indult)).length, kesz: s.filter(x => benne(x.r.elemzofuzet.kesz)).length,
            folyamat: s.filter(x => !x.r.elemzofuzet.kesz).length, hiany: s.reduce((a, x) => a + x.pir.filter(p => p.all === 'hianyzik').length, 0),
            mashol: s.reduce((a, x) => a + x.pir.filter(p => p.all === 'mashol').length, 0), ugyfel: s.length }; });
    const temak = []; efPirElemek().forEach(({ id, n }) => temak.push({ id, n: id === 'hatra' ? 'Hátramaradottak (kockázati élet)' : n,
        hiany: sorok.filter(x => (!elE || x.uid === elE) && x.pir.some(p => p.id === id && p.all === 'hianyzik')).length,
        mashol: sorok.filter(x => (!elE || x.uid === elE) && x.pir.some(p => p.id === id && p.all === 'mashol')).length }));
    const csak = p => elCsak === 'mind' ? (p.all === 'hianyzik' || p.all === 'mashol') : p.all === elCsak;
    const lista = sorok.filter(x => (!elE || x.uid === elE)).map(x => ({ ...x, cel: x.pir.filter(csak) }))
        .filter(x => x.cel.length && (!elTema || x.cel.some(p => p.id === elTema)))
        .sort((a, b) => b.cel.length - a.cel.length || String(a.r.name).localeCompare(String(b.r.name), 'hu'));
    const nev = uid => { const e = emb.find(x => x.uid === uid); return e ? e.name.replace(/ \(te\)$/, '') : ''; };
    const tobb = emb.length > 1;
    const ossz = k => ember.reduce((a, x) => a + x[k], 0);
    const lepteto = `<div class="ctrl-het"><button type="button" class="tt-gomb" data-elho="-1" aria-label="Előző hónap">‹</button><span>${ho.getFullYear()}. ${ho.toLocaleDateString('hu-HU', { month: 'long' })}</span><button type="button" class="tt-gomb" data-elho="1" aria-label="Következő hónap"${elHo >= 0 ? ' disabled' : ''}>›</button></div>` ;
    host.innerHTML = (beagy ? `<div class="el-beagy-fej"><span>A hónap elemzései</span>${lepteto}</div>`
        : sfLapFej('Elemzések', 'Ki hány elemzést kezdett és fejezett be, és hol tudunk még segíteni az ügyfeleknek (a vagyoni piramis alapján)', lepteto)) + `
        <div class="el-kpi">
            <div class="card"><b>${ossz('indult')}</b><span>elkezdett elemzés</span></div>
            <div class="card"><b>${ossz('kesz')}</b><span>befejezett elemzés</span></div>
            <div class="card"><b>${ossz('folyamat')}</b><span>folyamatban (összesen)</span></div>
            <div class="card hi"><b>${ossz('hiany')}</b><span>hiányzó témakör</span></div>
            <div class="card ma"><b>${ossz('mashol')}</b><span>máshol kötött, átnézhető</span></div>
        </div>
        ${csakUid ? '' : `<div class="card el-tabla-k"><table class="el-tabla"><thead><tr><th>Munkatárs</th><th>Elkezdett</th><th>Befejezett</th><th>Folyamatban</th><th>Elemzett ügyfél</th><th>Hiányzó</th><th>Máshol</th></tr></thead>
        <tbody>${ember.map(x => `<tr class="${elEmber === x.e.uid ? 'on' : ''}" data-elember="${esc(x.e.uid)}" title="Szűrés erre a munkatársra"><td><span class="tt-av">${esc(initialsTt(x.e.name))}</span>${esc(x.e.name)}</td>
            <td class="${x.indult ? '' : 'nulla'}">${x.indult || '–'}</td><td class="${x.kesz ? 'ok' : 'nulla'}">${x.kesz || '–'}</td><td class="${x.folyamat ? '' : 'nulla'}">${x.folyamat || '–'}</td>
            <td class="${x.ugyfel ? '' : 'nulla'}">${x.ugyfel || '–'}</td><td class="${x.hiany ? 'hi' : 'nulla'}">${x.hiany || '–'}</td><td class="${x.mashol ? 'ma' : 'nulla'}">${x.mashol || '–'}</td></tr>`).join('')}</tbody></table></div>`}
        <div class="el-kl-fej"><h3>Keresztértékesítési lista</h3>
            <div class="sb-chipek">${[['hianyzik', 'Hiányzó'], ['mashol', 'Máshol kötött'], ['mind', 'Mindkettő']].map(([k, n]) => `<button type="button" class="sb-chip ${elCsak === k ? 'on' : ''}" data-elcsak="${k}">${n}</button>`).join('')}</div>
            ${elEmber && !csakUid ? `<button type="button" class="tt-gomb" data-elember="">${esc(nev(elEmber))} ✕</button>` : ''}</div>
        <div class="el-temak">${temak.map(t => { const v = elCsak === 'mashol' ? t.mashol : elCsak === 'mind' ? t.hiany + t.mashol : t.hiany;
            return `<button type="button" class="el-tema ${elTema === t.id ? 'on' : ''}" data-eltema="${t.id}"${v ? '' : ' disabled'}><span>${esc(t.n)}</span><b>${v}</b></button>`; }).join('')}</div>
        <div class="card el-lista">${lista.length ? lista.map(x => { const sajat = registry.indexOf(x.r);
            return `<div class="el-sor"><div class="el-nev">${sajat >= 0 ? `<button type="button" data-elnyit="${sajat}">${esc(x.r.name || 'Névtelen')}</button>` : `<b>${esc(x.r.name || 'Névtelen')}</b>`}
                <small>${tobb ? esc(nev(x.uid)) + ' · ' : ''}${x.r.elemzofuzet.kesz ? 'Elemzés kész ' + esc(String(x.r.elemzofuzet.kesz).slice(0, 10).replace(/-/g, '.')) : 'Elemzés folyamatban'}${x.r.phone ? ` · <a href="tel:${esc(String(x.r.phone).replace(/\s/g, ''))}">${esc(x.r.phone)}</a>` : ''}</small></div>
                <div class="el-chipek">${x.cel.map(p => `<span class="el-c ${p.all}${elTema === p.id ? ' on' : ''}" title="${esc(EF_PIR_ALL[p.all][1])}">${esc(p.n)}</span>`).join('')}</div><b class="el-db">${x.cel.length}</b></div>`; }).join('')
            : `<p class="rf-ures-p">${l.length ? 'Nincs a szűrésnek megfelelő ügyfél.' : 'Még nincs elindított online elemzés. Az ügyfél sorában az elemzőfüzet ikonnal indítható.'}</p>`}</div>
        ${nemFelmert ? `<p class="ctrl-megj">${nemFelmert} folyamatban lévő elemzésnél még nincs kitöltve a „Banki, biztosítói kapcsolatok” rész – ezek a felmérés után kerülnek a listára.</p>` : ''}`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('.stat-gyoker')) return;
    const h = e.target.closest('[data-elho]'); if(h){ elHo = Math.min(0, elHo + +h.dataset.elho); statUjra(); return; }
    const t = e.target.closest('[data-eltema]'); if(t){ elTema = elTema === t.dataset.eltema ? '' : t.dataset.eltema; statUjra(); return; }
    const c = e.target.closest('[data-elcsak]'); if(c){ elCsak = c.dataset.elcsak; statUjra(); return; }
    const m = e.target.closest('[data-elember]'); if(m){ const u = m.dataset.elember; elEmber = elEmber === u ? '' : u; statUjra(); return; }
    const n = e.target.closest('[data-elnyit]'); if(n){ e.preventDefault(); regSorNyit(+n.dataset.elnyit); }
});

// ===== GLOBÁLIS KERESŐ (Ctrl+K) =====
// Ügyfél, 2 órás jelölt, feladat, jegyzet és menüpont – bárhonnan, azonnali megnyitással.
let gkAdat = { feladat: null, jegyzet: null }, gkSel = 0, gkTalalat = [];
const gkSzoveg = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
function gkKeres(q){
    const sz = gkNorm(q).split(' ').filter(Boolean);
    const egyezik = h => { const n = gkNorm(h); return sz.every(s => n.includes(s)); };
    const pont = (cim, h) => { const c = gkNorm(cim); return (c.startsWith(sz[0] || '') ? 3 : 0) + (sz.every(s => c.includes(s)) ? 2 : 0) - (h ? 0 : 0); };
    const ki = [];
    const tesz = (csop, l, max) => l.sort((a, b) => b.p - a.p).slice(0, max).forEach(x => ki.push({ csop, ...x }));
    const lapok = [...document.querySelectorAll('.nav a[data-page]')].filter(a => !a.hidden && getComputedStyle(a).display !== 'none' && !(window.sfBlockedPages && window.sfBlockedPages.has(a.dataset.page)))
        .map(a => ({ cim: (a.querySelector('.nav-label') || a).textContent.trim() || a.title, lap: a.dataset.page, svg: (a.querySelector('svg') || {}).outerHTML || '' }));
    if(!sz.length){
        tesz('Ugrás', lapok.map(l => ({ ...l, p: 0, ic: 'lap', fn: () => prvMenj(l.lap) })), 30);
        return ki;
    }
    // „+” elöl: csak az új feladat (pl. „+ holnap 9-kor ajánlás kérése”)
    const uj = gkUjFeladat(q);
    if(/^\s*\+/.test(q)){ if(uj) ki.push(uj); return ki; }
    // a SZEM (privát) kereső csak a SZEM tartalmában keres, a Sikerfüzet-é csak a Sikerfüzetben
    const priv = window.sfTer === 'priv';
    if(!priv) tesz('Ügyfelek', registry.map((r, i) => ({ r, i })).filter(({ r }) => r && !r.mt && egyezik([r.name, r.phone, r.lakhely, r.ajanlo, r.status, r.munkatars, r.email].join(' ')))
        .map(({ r, i }) => ({ cim: r.name || 'Névtelen', al: [regStatusNorm(r.status) || 'Új', r.phone, r.lakhely].filter(Boolean).join(' · '), p: pont(r.name), ic: 'ugyfel', fn: () => regSorNyit(i) })), 8);
    if(!priv) tesz('2 órás jelöltek', registry.map((r, i) => ({ r, i })).filter(({ r }) => r && r.mt && egyezik([r.name, r.phone, r.lakhely, r.ajanlo].join(' ')))
        .map(({ r, i }) => ({ cim: r.name || 'Névtelen', al: [r.phone, r.lakhely].filter(Boolean).join(' · '), p: pont(r.name), ic: 'jelolt', fn: () => regSorNyit(i) })), 6);
    if(!priv) tesz('Feladatok', (gkAdat.feladat || []).filter(t => egyezik(t.title + ' ' + (t.notes || '')))
        .map(t => ({ cim: t.title, al: [t.listTitle, window.sfFeladatKesz && window.sfFeladatKesz(t) ? 'kész' : '', t.due ? String(t.due).slice(0, 10).replace(/-/g, '.') : ''].filter(Boolean).join(' · '), p: pont(t.title) - (window.sfFeladatKesz && window.sfFeladatKesz(t) ? 4 : 0), ic: 'feladat', fn: () => window.sfFeladatNyit(t.id) })), 6);
    tesz('Jegyzetek', (gkAdat.jegyzet || []).filter(nt => (nt.ter === 'priv') === priv && egyezik((nt.title || '') + ' ' + gkSzoveg(nt.body) + ' ' + (nt.tags || []).join(' ')))
        .map(nt => { const b = gkSzoveg(nt.body), n = gkNorm(b), j = Math.max(0, n.indexOf(sz[0]) - 30);
            return { cim: nt.title || b.slice(0, 50) || 'Névtelen jegyzet', al: (nt.ter === 'priv' ? 'Privát · ' : '') + (j ? '…' : '') + b.slice(j, j + 90), p: pont(nt.title || ''), ic: 'jegyzet',
                fn: () => { if(window.sfTerValt) window.sfTerValt(nt.ter === 'priv' ? 'priv' : 'ovb'); if(window.sfJegyzetNyit) window.sfJegyzetNyit(nt.id); prvMenj('jegyzetek'); } }; }), 6);
    if(priv) tesz('Szabályaim', (gkAdat.szabaly || []).filter(x => egyezik(x.c + ' ' + x.m + ' ' + x.tema))
        .map(x => ({ cim: x.c, al: x.tema + (x.m ? ' · ' + x.m : ''), p: pont(x.c), ic: 'szabaly', fn: () => window.sfSzabalyNyit(x.id) })), 6);
    tesz('Ugrás', lapok.filter(l => egyezik(l.cim)).map(l => ({ ...l, p: pont(l.cim), ic: 'lap', fn: () => prvMenj(l.lap) })), 4);
    // gyors feladat: ha nincs más találat, ez az első (Enter rögtön felveszi), különben a lista végén – Shift+Enter mindig ezt választja
    if(uj){ if(ki.length) ki.push(uj); else ki.unshift(uj); }
    return ki;
}
// ===== Gyors feladat a keresőből: a beírt szöveg természetes nyelvű feladat lesz („holnap 9:00 ajánlás kérése”) =====
function gkDatumSzoveg(d){
    if(!d) return '';
    const [y, m, n] = d.split('-').map(Number), dt = new Date(y, m - 1, n), ma = new Date(); ma.setHours(0, 0, 0, 0);
    const k = Math.round((dt - ma) / 864e5);
    if(k === 0) return 'ma'; if(k === 1) return 'holnap'; if(k === 2) return 'holnapután';
    return dt.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' }) + ', ' + dt.toLocaleDateString('hu-HU', { weekday: 'long' });
}
function gkUjFeladat(q){
    const nyers = String(q || '').replace(/^\s*\+\s*/, '').trim();
    if(!nyers || typeof window.sfFeladatGyors !== 'function') return null;
    let p = { cim: nyers, datum: '', hm: '' };
    try { if(window.sfFeladatNyelv) p = window.sfFeladatNyelv(nyers) || p; } catch(_){}
    const mikor = [gkDatumSzoveg(p.datum), p.hm].filter(Boolean).join(' · ');
    return { csop: 'Új feladat', uj: true, cim: 'Feladat hozzáadása: „' + (p.cim || nyers) + '”', al: mikor ? 'Határidő: ' + mikor : 'Határidő nélkül – írd hozzá: ma, holnap, péntek, 9:00…', ic: 'ujfeladat',
        fn: async () => {
            try {
                const r = await window.sfFeladatGyors(nyers);
                gkAdat.ido = 0;
                const al = [gkDatumSzoveg(r.datum), r.hm].filter(Boolean).join(' · ');
                if(typeof stRToast === 'function') stRToast('Feladat felvéve', [r.cim, al].filter(Boolean).join(' · '), r.id && window.sfFeladatTorol ? async () => { await window.sfFeladatTorol(r.listId, r.id); gkAdat.ido = 0; } : null);
            } catch(e){ if(typeof stRToast === 'function') stRToast('A feladatot nem sikerült felvenni', 'Próbáld újra a Feladatok oldalon'); }
        } };
}
const GK_IC = { ugyfel: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/>', jelolt: '<path d="M16 21a6 6 0 0 0-12 0"/><circle cx="10" cy="8" r="4"/><path d="M19 8v6M16 11h6"/>',
    feladat: '<path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>', jegyzet: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>', szabaly: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M9 7h7M9 11h7"/>', lap: '<path d="M5 12h14M13 6l6 6-6 6"/>', ujfeladat: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>' };
function gkRajz(){
    const ov = document.getElementById('gkOv'); if(!ov) return;
    const q = ov.querySelector('input').value;
    gkTalalat = gkKeres(q); if(gkSel >= gkTalalat.length) gkSel = Math.max(0, gkTalalat.length - 1);
    let csop = '';
    const tolt = (gkAdat.feladat === null || gkAdat.jegyzet === null) && q.trim();
    const mob = window.matchMedia && matchMedia('(max-width:760px)').matches;
    if(mob) gkLegutRajz(ov, q);
    const torl = ov.querySelector('.gk-torol'); if(torl) torl.hidden = !q;
    // telefonon üres keresésnél az oldalak ikonos csempékként
    if(!q.trim() && mob){
        const l = ov.querySelector('.gk-l');
        l.innerHTML = `<div class="gk-cs">Ugrás</div><div class="gk-racs">${gkTalalat.map((x, k) => `<button type="button" class="gk-cs-t" data-gk="${k}">${x.svg || ''}<span>${esc(x.cim)}</span></button>`).join('')}</div>`;
        l.scrollTop = 0;
        return;
    }
    if(mob){
        // telefonon csoportonként egy-egy kártya, fentről lefelé (a legjobb találat felül), az egyező rész kiemelve
        const csopok = []; gkTalalat.forEach((x, k) => { let c = csopok.find(g => g.n === x.csop); if(!c) csopok.push(c = { n: x.csop, l: [] }); c.l.push([x, k]); });
        const l = ov.querySelector('.gk-l');
        l.innerHTML = csopok.map(c => `<div class="gk-cs">${esc(c.n)}</div><div class="gk-csop">` + c.l.map(([x, k]) => `<button type="button" class="gk-t${x.uj ? ' gk-uj' : ''}" data-gk="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GK_IC[x.ic]}</svg><span><b>${gkKiem(x.cim, q)}</b>${x.al ? `<small>${gkKiem(x.al, q)}</small>` : ''}</span></button>`).join('') + '</div>').join('')
            + (!gkTalalat.length ? `<p class="gk-ures">${tolt ? 'Keresés…' : 'Nincs találat erre: „' + esc(q.trim()) + '”'}</p>` : tolt ? '<p class="gk-ures kicsi">Feladatok és jegyzetek betöltése…</p>' : '');
        l.scrollTop = 0;
        return;
    }
    ov.querySelector('.gk-l').innerHTML = gkTalalat.map((x, k) => (x.csop !== csop ? `<div class="gk-cs">${esc(csop = x.csop)}</div>` : '')
        + `<button type="button" class="gk-t${k === gkSel ? ' on' : ''}${x.uj ? ' gk-uj' : ''}" data-gk="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${GK_IC[x.ic]}</svg><span><b>${esc(x.cim)}</b>${x.al ? `<small>${esc(x.al)}</small>` : ''}</span>${k === gkSel ? '<kbd>↵</kbd>' : ''}</button>`).join('')
        + (!gkTalalat.length ? `<p class="gk-ures">${tolt ? 'Keresés…' : 'Nincs találat.'}</p>` : tolt ? '<p class="gk-ures kicsi">Feladatok és jegyzetek betöltése…</p>' : '');
    const on = ov.querySelector('.gk-t.on'); if(on) on.scrollIntoView({ block: 'nearest' });
}
// az egyező szórészek kiemelése (ékezet- és kisbetű-függetlenül)
function gkKiem(szoveg, q){
    const t = String(szoveg || ''), sz = gkNorm(q).split(' ').filter(Boolean);
    if(!sz.length) return esc(t);
    let n = '', idx = [];
    for(let i = 0; i < t.length; i++){ const c = t[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); for(const ch of c){ n += ch; idx.push(i); } }
    const jel = new Array(t.length).fill(false);
    sz.forEach(w => { let k = n.indexOf(w); while(k >= 0){ for(let j = k; j < k + w.length; j++) jel[idx[j]] = true; k = n.indexOf(w, k + w.length); } });
    let ki = '', be = false;
    for(let i = 0; i < t.length; i++){ if(jel[i] !== be){ ki += jel[i] ? '<mark>' : '</mark>'; be = jel[i]; } ki += esc(t[i]); }
    return ki + (be ? '</mark>' : '');
}
// legutóbbi keresések (telefonon chipek a mező alatt)
const gkLegut = () => { try { return JSON.parse(localStorage.getItem('sf_gk_legut') || '[]'); } catch(e){ return []; } };
function gkLegutMent(q){ q = String(q || '').trim(); if(q.length < 2) return; const l = [q, ...gkLegut().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 6); try { localStorage.setItem('sf_gk_legut', JSON.stringify(l)); } catch(e){} }
function gkLegutRajz(ov, q){
    const h = ov.querySelector('.gk-legut'); if(!h) return;
    const l = q.trim() ? [] : gkLegut();
    h.innerHTML = l.map(x => `<button type="button" data-gklegut="${esc(x)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${esc(x)}</button>`).join('');
    h.hidden = !l.length;
}
function gkNyit(){
    if(document.getElementById('gkOv')) return;
    const ov = document.createElement('div'); ov.id = 'gkOv'; ov.className = 'gk-ov';
    ov.innerHTML = `<div class="gk" role="dialog" aria-modal="true" aria-label="Keresés"><div class="gk-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" enterkeyhint="search" placeholder="${window.sfTer === 'priv' ? 'Keresés vagy új feladat…' : 'Keresés vagy új feladat (pl. holnap 9:00 ajánlás kérése)…'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button type="button" class="gk-torol" data-gktorol hidden aria-label="Mező törlése">×</button><kbd>Esc</kbd></div><button type="button" class="gk-megse" data-gkzar>Mégse</button><div class="gk-legut" hidden></div><div class="gk-l"></div>
        <div class="gk-lab"><span><kbd>↑</kbd><kbd>↓</kbd> választás</span><span><kbd>↵</kbd> megnyitás</span><span><kbd>⇧</kbd>+<kbd>↵</kbd> új feladat</span><span><kbd>Ctrl</kbd>+<kbd>K</kbd> bárhonnan</span></div></div>`;
    document.body.appendChild(ov);
    // a háttér ne görögjön a kereső alatt (iPhone-on a húzás különben az alatta lévő oldalt mozgatja)
    document.documentElement.classList.add('gk-nyitva');
    ov.addEventListener('touchmove', e => {
        const g = e.target.closest('.gk-l, .gk-legut');
        if(!g || g.scrollHeight <= g.clientHeight && g.scrollWidth <= g.clientWidth) e.preventDefault();
    }, { passive: false });
    const inp = ov.querySelector('input');
    gkSel = 0; gkRajz(); inp.focus();
    inp.addEventListener('input', () => { gkSel = 0; gkRajz(); });
    ov.addEventListener('mousedown', e => { if(e.target === ov) gkZar(); });
    ov.addEventListener('click', e => { if(e.target.closest('[data-gkzar]')){ gkZar(); return; }
        const lg = e.target.closest('[data-gklegut]'); if(lg){ inp.value = lg.dataset.gklegut; gkSel = 0; gkRajz(); inp.focus(); return; }
        if(e.target.closest('[data-gktorol]')){ inp.value = ''; gkSel = 0; gkRajz(); inp.focus(); return; }
        if(e.target === ov || e.target.classList.contains('gk')){ gkZar(); return; }
        const b = e.target.closest('[data-gk]'); if(b) gkValaszt(+b.dataset.gk); });
    // telefonon: a réteg a billentyűzet fölötti látható részhez igazodik (a lista alja így nem bújik a billentyűzet mögé),
    // a találatok görgetésekor pedig a billentyűzet lecsukódik, hogy több látszódjon
    const vv = window.visualViewport;
    if(window.matchMedia && matchMedia('(max-width:760px)').matches){
        if(vv){ const igazit = () => { if(!ov.isConnected){ vv.removeEventListener('resize', igazit); vv.removeEventListener('scroll', igazit); return; }
                ov.style.top = vv.offsetTop + 'px'; ov.style.height = vv.height + 'px'; ov.style.bottom = 'auto'; };
            vv.addEventListener('resize', igazit); vv.addEventListener('scroll', igazit); igazit(); }
        const lista = ov.querySelector('.gk-l');
        lista.addEventListener('touchmove', () => { if(document.activeElement === inp) inp.blur(); }, { passive: true });
        lista.addEventListener('scroll', () => { if(document.activeElement === inp && lista.scrollTop > 10) inp.blur(); }, { passive: true });
    }
    ov.addEventListener('mousemove', e => { const b = e.target.closest('[data-gk]'); if(b && +b.dataset.gk !== gkSel){ gkSel = +b.dataset.gk; ov.querySelectorAll('.gk-t').forEach((x, k) => x.classList.toggle('on', k === gkSel)); } });
    // feladatok és jegyzetek a háttérben (első megnyitáskor, utána percenként frissítve)
    const most = Date.now();
    if(!gkAdat.ido || most - gkAdat.ido > 60000){
        gkAdat.ido = most;
        const kesz = () => { if(document.getElementById('gkOv')) gkRajz(); };
        (window.sfFeladatLista ? window.sfFeladatLista().catch(() => []) : Promise.resolve([])).then(l => { gkAdat.feladat = l || []; kesz(); });
        (window.sfJegyzetLista ? window.sfJegyzetLista().catch(() => []) : Promise.resolve([])).then(l => { gkAdat.jegyzet = l || []; kesz(); });
        (window.sfSzabalyLista ? window.sfSzabalyLista().catch(() => []) : Promise.resolve([])).then(l => { gkAdat.szabaly = l || []; kesz(); });
    }
}
function gkZar(){ const ov = document.getElementById('gkOv'); if(ov) ov.remove(); document.documentElement.classList.remove('gk-nyitva'); }
// ===== Képnéző: teljes képernyőn, lapozással (nyilak, billentyűk, húzás), Esc / koppintás bezárja =====
function sfKepNezo(kepek, i){
    if(!kepek || !kepek.length) return;
    document.getElementById('sfKepNezo')?.remove();
    let k = Math.max(0, i || 0);
    const ov = document.createElement('div'); ov.id = 'sfKepNezo'; ov.className = 'sf-kn';
    const rajz = () => { const x = kepek[k];
        ov.innerHTML = `<img src="${esc(x.src)}" alt="${esc(x.cim || '')}">${x.cim ? `<div class="sf-kn-cim">${esc(x.cim)}</div>` : ''}
            <button type="button" class="sf-kn-x" data-knzar aria-label="Bezárás">×</button>
            ${kepek.length > 1 ? `<button type="button" class="sf-kn-ny bal" data-knl="-1" aria-label="Előző">‹</button><button type="button" class="sf-kn-ny jobb" data-knl="1" aria-label="Következő">›</button>
            <div class="sf-kn-db">${k + 1} / ${kepek.length}</div>` : ''}`; };
    const lep = d => { if(kepek.length < 2) return; k = (k + d + kepek.length) % kepek.length; rajz(); };
    const zar = () => { ov.remove(); document.removeEventListener('keydown', bill, true); };
    const bill = e => { if(e.key === 'Escape'){ e.stopPropagation(); zar(); } else if(e.key === 'ArrowLeft') lep(-1); else if(e.key === 'ArrowRight') lep(1); };
    ov.addEventListener('click', e => { const n = e.target.closest('[data-knl]'); if(n){ lep(+n.dataset.knl); return; } if(e.target.tagName !== 'IMG' || e.target.closest('[data-knzar]')) zar(); });
    let sx = null; ov.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener('touchend', e => { if(sx === null) return; const d = e.changedTouches[0].clientX - sx; sx = null; if(Math.abs(d) > 50) lep(d < 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('keydown', bill, true);
    rajz(); document.body.appendChild(ov);
}
function gkValaszt(k){
    const x = gkTalalat[k]; if(!x) return;
    gkLegutMent(document.querySelector('#gkOv input')?.value);
    gkZar();
    if(document.getElementById('sidebar')?.classList.contains('open')) document.getElementById('sidebarBackdrop')?.click();
    x.fn();
}
document.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')){ e.preventDefault(); if(document.getElementById('gkOv')) gkZar(); else gkNyit(); return; }
    if(!document.getElementById('gkOv')) return;
    if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); gkZar(); }
    else if(e.key === 'ArrowDown'){ e.preventDefault(); gkSel = Math.min(gkTalalat.length - 1, gkSel + 1); gkRajz(); }
    else if(e.key === 'ArrowUp'){ e.preventDefault(); gkSel = Math.max(0, gkSel - 1); gkRajz(); }
    else if(e.key === 'Enter'){ e.preventDefault();
        if(e.shiftKey){ const k = gkTalalat.findIndex(x => x.uj); if(k >= 0) gkValaszt(k); return; }
        gkValaszt(gkSel); }
}, true);
// a kicsúszó menü nyitva marad a kereső alatt (Mégse/Esc után ott folytatható); csak találat választásakor csukódik
document.addEventListener('click', e => { if(e.target.closest('#navKereso')){ e.preventDefault(); gkNyit(); } });
// a menü keresőmezője: rákattintva / gépelésre a nagy kereső nyílik, a beírt szöveggel
(function(){ const m = document.getElementById('navKeresoMezo'); if(!m) return;
    const nyit = () => { const v = m.value; m.value = ''; m.blur(); gkNyit(); const be = document.querySelector('#gkOv input'); if(be){ be.value = v; be.dispatchEvent(new Event('input', { bubbles: true })); be.focus(); } };
    m.addEventListener('focus', nyit); m.addEventListener('input', nyit); })();

// ===== MAI NAP (kezdőlap): mai időpontok, lejárt feladatok, hívandók, heti cél-állás =====
let maiEsem = undefined, maiFel = undefined, maiFut = 0;
function maiHivandok(){
    return registry.map((r, i) => ({ r, i })).filter(({ r }) => r && !r.mt && regStatusNorm(r.status) === 'Telefonra Vár')
        .map(x => ({ ...x, pct: regRating(x.r).pct })).sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));
}
function maiHetiCel(){
    const hw = currentHaviWeek(), h = loadHavi(hw.monthDate), w = (h.weeks || [])[hw.weekIdx] || {};
    return HAVI_METRICS.map((n, i) => ({ n, cel: haviNum((w.cel || [])[i]), van: haviNum((w.van || [])[i]) })).filter(x => x.cel > 0);
}
// más munkatárs nézetében az eseményekre kattintva ne nyíljon meg a Google Naptár
const maiMasNezet = () => !!(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid);
let maiBed = '';   // a bedolgozás kártyája (csak új munkatársnak, amíg tart)
function renderMaiNap(){
    const host = document.getElementById('maiNap'); if(!host) return;
    const ma = new Date(), ido = d => d.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });
    const hiv = maiHivandok(), cel = maiHetiCel();
    const lej = (maiFel || []).filter(f => f.lejart).length;
    const most = Date.now();
    const kov = (maiEsem || []).find(e => !e.egesz && e.ig > most);
    const osszCel = cel.length ? Math.round(cel.reduce((a, x) => a + Math.min(1, x.van / x.cel), 0) / cel.length * 100) : null;
    const fej = `<div class="mn-fej"><span class="mn-cim"><b>Mai nap</b><small>${ma.toLocaleDateString('hu-HU', { weekday: 'long', month: 'long', day: 'numeric' })}</small></span>
        <button type="button" class="mn-frissit" data-mnfrissit title="Frissítés" aria-label="Frissítés"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg></button></div>
        <div class="mn-ossz">${maiEsem ? `<i>${maiEsem.length} időpont</i>` : ''}${maiFel ? `<i class="${lej ? 'p' : ''}">${maiFel.length} feladat${lej ? ` (${lej} lejárt)` : ''}</i>` : ''}<i>${hiv.length} hívandó</i>${osszCel != null ? `<i>Heti cél ${osszCel}%</i>` : ''}</div>`;
    const esem = maiEsem === undefined ? sfVaz(2) : maiEsem === null ? '<div class="mn-kosd"><p class="mn-u">A Google Naptár nincs összekötve – kösd össze, és itt látod a mai időpontjaidat.</p><button type="button" class="mn-tobb mn-kosd-g" data-mnnaptar>Naptár összekötése ›</button></div>'
        : !maiEsem.length ? '<p class="mn-u">Ma nincs időpontod.</p>'
        : maiEsem.map(e => `<a class="mn-e${!e.egesz && e.ig < most ? ' mult' : ''}${e === kov ? ' kov' : ''}" ${e.link && !maiMasNezet() ? `href="${esc(e.link)}" target="_blank" rel="noopener"` : ''}><span class="mn-ido">${e.egesz ? 'egész nap' : ido(e.tol)}</span><span><b>${esc(e.cim)}</b>${e.hely ? `<small>${esc(e.hely)}</small>` : ''}</span></a>`).join('');
    const fel = maiFel === undefined ? sfVaz(2) : maiFel === null ? '<div class="mn-kosd"><p class="mn-u">A Google Feladatok nincs összekötve.</p><button type="button" class="mn-tobb mn-kosd-g" data-mnlap="feladatok">Feladatok összekötése ›</button></div>'
        : !maiFel.length ? '<p class="mn-u">Nincs mára szóló vagy lejárt feladat. 🎉</p>'
        : maiFel.slice(0, 7).map(f => `<button type="button" class="mn-f${f.lejart ? ' lej' : ''}" data-mnfel="${esc(f.id)}"><i></i><span><b>${esc(f.cim)}</b><small>${f.lejart ? 'lejárt' : f.ido ? ido(f.ido) : 'ma'}${f.lista ? ' · ' + esc(f.lista) : ''}</small></span></button>`).join('')
            + (maiFel.length > 7 ? `<button type="button" class="mn-tobb" data-mnlap="feladatok">+ ${maiFel.length - 7} további</button>` : '');
    const hivHtml = !hiv.length ? '<p class="mn-u">Nincs „Telefonra vár” státuszú ügyfél.</p>'
        : hiv.slice(0, 6).map(({ r, i, pct }) => `<div class="mn-h"><button type="button" data-mnugyf="${i}"><b>${esc(r.name || 'Névtelen')}</b><small>${pct != null ? `Rating ${pct}%` : 'Nincs rating'}${r.lakhely ? ' · ' + esc(r.lakhely) : ''}</small></button>${r.phone ? `<a class="mn-tel" href="tel:${esc(String(r.phone).replace(/\s/g, ''))}" title="Hívás: ${esc(r.phone)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg></a>` : ''}</div>`).join('')
            + (hiv.length > 6 ? `<button type="button" class="mn-tobb" data-mnlap="ugyfelek">+ ${hiv.length - 6} további</button>` : '');
    const celHtml = !cel.length ? '<p class="mn-u">Erre a hétre nincs cél a Havi tervben.</p><button type="button" class="mn-tobb" data-mnlap="havi">Célok megadása ›</button>'
        : cel.map(x => { const p = Math.min(100, Math.round(x.van / x.cel * 100)); return `<div class="mn-c"><span>${esc(x.n)}</span><i><s style="width:${p}%;background:${p >= 100 ? '#16a34a' : `hsl(${Math.round(p * 1.2)},70%,48%)`}"></s></i><b>${x.van}/${x.cel}</b></div>`; }).join('')
            + '<button type="button" class="mn-tobb" data-mnlap="havi">Havi terv ›</button>';
    host.innerHTML = fej + `<div class="mn-racs">
        ${maiBed ? `<div class="mn-blokk"><h4>Bedolgozásom</h4>${maiBed}</div>` : ''}
        <div class="mn-blokk"><h4>Mai időpontok</h4>${esem}</div>
        <div class="mn-blokk"><h4>Feladatok <small>mára és lejárt</small></h4>${fel}</div>
        <div class="mn-blokk"><h4>Hívandók <small>Telefonra vár · rating szerint</small></h4>${hivHtml}</div>
        <div class="mn-blokk"><h4>Heti cél-állás</h4>${celHtml}</div></div>`;
}
async function maiFrissit(){
    const t = ++maiFut;
    renderMaiNap();
    const [e, f] = await Promise.all([
        window.sfMaiEsemenyek ? window.sfMaiEsemenyek().catch(() => null) : Promise.resolve(maiEsem),
        window.sfFeladatEsedekes ? window.sfFeladatEsedekes().catch(() => null) : Promise.resolve(maiFel)]);
    if(t !== maiFut) return;
    if(window.sfMaiEsemenyek) maiEsem = e;
    // a naptár-kapcsolat a bejelentkezés után pár másodperccel áll fel – addig újrapróbáljuk
    if(e === null && (maiFrissit.proba = (maiFrissit.proba || 0) + 1) < 5) setTimeout(maiFrissit, 6000);
    if(window.sfFeladatEsedekes) maiFel = f;
    if(window.sfBedSajatKartya) maiBed = await window.sfBedSajatKartya().catch(() => '');
    if(t !== maiFut) return;
    renderMaiNap();
}
window.sfMaiFrissit = maiFrissit;
document.addEventListener('click', e => {
    const h = e.target.closest('#maiNap'); if(!h) return;
    if(e.target.closest('[data-mnfrissit]')){ maiFrissit(); return; }
    if(e.target.closest('[data-mnnaptar]')){ if(window.sfNaptarOsszekot) window.sfNaptarOsszekot().then(maiFrissit); return; }
    if(e.target.closest('[data-mnbed]')){ if(window.sfBedMutat) window.sfBedMutat(); return; }
    const f = e.target.closest('[data-mnfel]'); if(f){ if(window.sfFeladatNyit) window.sfFeladatNyit(f.dataset.mnfel); return; }
    const u = e.target.closest('[data-mnugyf]'); if(u){ regSorNyit(+u.dataset.mnugyf); return; }
    const l = e.target.closest('[data-mnlap]'); if(l) prvMenj(l.dataset.mnlap);
});
// betöltéskor (a bejelentkezés és a naptár után), a kezdőlapra visszatérve, és 5 percenként
setTimeout(maiFrissit, 2500);
setInterval(() => { const v = document.getElementById('sideViewMaiNap'); if(v && v.offsetParent && !document.hidden) maiFrissit(); }, 300000);
document.addEventListener('click', e => { const a = e.target.closest('.nav a[data-page="home"]'); if(a) setTimeout(() => { const v = document.getElementById('sideViewMaiNap'); if(v && !v.hidden) maiFrissit(); }, 50); });

// A kijelölt menüsor mindig látszódjon: ha a menü le van görgetve, odagörgetünk hozzá.
(() => { const nav = document.querySelector('#sidebar .nav'); if(!nav) return;
    // csak akkor, ha egy menüpont MOST lett aktív (más osztályváltozás – pl. jelvény, zár – nem rántja vissza a görgetést)
    new MutationObserver(ms => { if(!ms.some(m => m.target.classList && m.target.classList.contains('active') && !/(^|\s)active(\s|$)/.test(m.oldValue || ''))) return;
        const a = nav.querySelector('a.active'); if(a) a.scrollIntoView({ block: 'nearest' }); })
        .observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true }); })();

// ===== Sikerek: egész képernyős ünneplés =====
// A vezető a Beállítások → Vezetői → Sikerek alatt viszi fel (vizsga, szeminárium, egyéb), személyes üzenettel;
// a karrierszint-lépés a Karriertervből jön (ktUnnep, modul.js). Csak a munkatárs látja, a következő belépéskor egyszer.
const SIK_TIPUS = { vizsga: ['Vizsga', '🏆'], szeminarium: ['Szeminárium', '🎓'], egyeb: ['Egyéb', '🌟'], karrier: ['Karrierszint', '🚀'] };
function sfUnnepel(s){
    return new Promise(kesz => {
        document.querySelectorAll('.sk-unnep').forEach(x => x.remove());
        const t = SIK_TIPUS[s.tipus] || SIK_TIPUS.egyeb, karr = s.tipus === 'karrier';
        const datum = s.datum ? new Date(s.datum + 'T12:00:00').toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
        const ov = document.createElement('div'); ov.className = 'sk-unnep'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
        const szin = ['#29b8db', '#e6007e', '#ffd75e', '#7fd8ef', '#ffffff'];
        const konf = Array.from({ length: 80 }, (_, i) => `<i class="sk-konf" style="left:${Math.random() * 100}%;background:${szin[i % 5]};--d:${(Math.random() * 2.4).toFixed(2)}s;--t:${(3 + Math.random() * 3).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg"></i>`).join('');
        ov.innerHTML = `${konf}<div class="sk-b">
            ${karr ? '<small>ÚJ KARRIERSZINT</small>' : `<div class="sk-kupa">${t[1]}</div><small>GRATULÁLUNK!</small>`}
            <h1>${esc(karr ? s.cim : (s.nev || ''))}</h1><h2>${esc(karr ? (s.al || '') : (s.cim || ''))}</h2>
            ${karr && Array.isArray(s.letra) && s.letra.length ? `<div class="sk-letra">${s.letra.map((x, i) => `<div class="${x.a || ''}" style="height:${70 + i * 34}px">${esc(x.r)}${x.a === 'uj' ? ' ✓' : ''}</div>`).join('')}</div>` : ''}
            ${s.uzenet ? `<div class="sk-uz">„${esc(s.uzenet)}”${s.vezNev ? `<em>— ${esc(s.vezNev)}, vezetőd${datum ? ' · ' + esc(datum) : ''}</em>` : ''}</div>` : ''}
            ${karr && s.kov ? `<div class="sk-uz sk-kov">${esc(s.kov)}</div>` : ''}
            <div class="sk-g">${karr ? '<button type="button" class="sk-m" data-skkt>Karrierterv megnyitása</button>' : ''}<button type="button" class="sk-fo" data-skok>${karr ? 'Hajrá tovább! 🚀' : 'Köszönöm! 🎉'}</button></div></div>`;
        document.body.appendChild(ov);
        const zar = () => { ov.classList.add('el'); setTimeout(() => { ov.remove(); kesz(); }, 300); };
        ov.addEventListener('click', e => {
            if(e.target.closest('[data-skok]')) zar();
            else if(e.target.closest('[data-skkt]')){ zar(); if(typeof window.sfStrFulNyit === 'function') window.sfStrFulNyit('kt'); }
        });
        ov.addEventListener('keydown', e => { if(e.key === 'Escape') zar(); });
        setTimeout(() => ov.querySelector('[data-skok]')?.focus(), 50);
    });
}
window.sfUnnepel = sfUnnepel;
// belépéskor: a még nem látott sikerek sorban, mindegyik után „látta”
window.sfSikerEllenor = async function(){
    const me = window.sfCurrentUser; if(!me || !me.uid || typeof window.sfGetSikerekNekem !== 'function') return;
    let l = []; try { l = await window.sfGetSikerekNekem(me.uid); } catch(e){ console.warn('Sikerek betöltése sikertelen:', e); return; }
    l = l.filter(s => !s.latta).sort((a, b) => String(a.datum || '').localeCompare(String(b.datum || '')));
    for(const s of l){ await sfUnnepel(Object.assign({ nev: me.name || '' }, s)); try { await window.sfSikerLatta(s.id); } catch(_){} }
};
// Beállítások → Vezetői → Sikerek: új siker felvitele és a felvittek listája
window.sfSikerekPanel = async function(host){
    const me = window.sfCurrentUser || {};
    const emberek = (window.sfViewAsEmployees || []).slice().sort((a, b) => String(a.name || a.email || '').localeCompare(String(b.name || b.email || ''), 'hu'));
    let tip = 'vizsga', lista = [];
    const mono = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
    const rajz = () => {
        host.innerHTML = `<section class="card bl-k sk-p"><h3>Új siker felvitele</h3>
            <p class="bl-megj">Vizsga, szeminárium vagy bármi, amit érdemes megünnepelni. A munkatárs a következő belépéskor egész képernyőn kapja meg – csak ő látja. A karrierszint-lépés magától bekerül, ha a Karriertervben te pipálod ki neki.</p>
            ${emberek.length ? `<div class="sk-ur">
                <label>Munkatárs<select id="skMt">${emberek.map(e => `<option value="${esc(e.uid)}">${esc(e.name || e.email || '')}</option>`).join('')}</select></label>
                <label>Mi történt?<span class="sk-tip">${['vizsga', 'szeminarium', 'egyeb'].map(k => `<button type="button" class="${tip === k ? 'on' : ''}" data-sktip="${k}">${SIK_TIPUS[k][0]}</button>`).join('')}</span></label>
                <label>Megnevezés<input id="skCim" maxlength="80" placeholder="${tip === 'vizsga' ? 'pl. GST vizsga' : tip === 'szeminarium' ? 'pl. Esély szeminárium' : 'pl. Első saját elemzés'}"></label>
                <label>Dátum<input id="skDatum" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
                <label class="sk-ur-uz">Személyes üzenet tőled<textarea id="skUz" rows="2" maxlength="400" placeholder="pl. Büszke vagyok rád, ezt a sok tanulás hozta! Pénteken koccintunk a fiókban."></textarea></label>
                <button type="button" class="btn primary" data-skfel>Felviszem 🎉</button></div>` : '<p class="bl-megj">Nincs munkatárs, akinek sikert vihetnél fel (a hozzáférés-térkép szerinti beosztottak jelennek meg itt).</p>'}
            <div class="sk-lista">${lista.length ? lista.map(s => `<div class="sk-sor" data-skid="${esc(s.id)}">
                <span class="sk-mono">${esc(mono(s.mtNev))}</span><b>${esc(s.mtNev || '')}</b>
                <span><span class="sk-cimke t-${esc(s.tipus || 'egyeb')}">${esc((SIK_TIPUS[s.tipus] || SIK_TIPUS.egyeb)[0])}</span> ${esc(s.cim || '')}</span>
                <span>${esc(String(s.datum || '').replace(/-/g, '.'))}.</span>
                <span class="sk-all">${s.latta ? `<b>✓ látta</b> · ${esc(new Date(s.latta).toLocaleDateString('hu-HU'))}` : 'vár a belépésére'}</span>
                <span class="sk-uzk">${s.uzenet ? `„${esc(s.uzenet)}”` : '<i>nincs üzenet</i>'}</span>
                <span class="sk-gomb">${s.latta ? '' : '<button type="button" data-skszerk title="Üzenet írása / módosítása">✎ üzenet</button>'}<button type="button" data-sktor title="Törlés">törlés</button></span></div>`).join('')
                : '<p class="bl-megj">Még nincs felvitt siker.</p>'}</div></section>`;
    };
    const tolt = async () => { try { lista = await window.sfGetSikereim(me.uid); } catch(e){ lista = []; console.warn(e); } rajz(); };
    host.innerHTML = '<section class="card bl-k">Betöltés…</section>';
    await tolt();
    host.onclick = async e => {
        const t = e.target.closest('[data-sktip]'); if(t){ tip = t.dataset.sktip; host.querySelectorAll('[data-sktip]').forEach(b => b.classList.toggle('on', b === t));
            const c = host.querySelector('#skCim'); if(c) c.placeholder = tip === 'vizsga' ? 'pl. GST vizsga' : tip === 'szeminarium' ? 'pl. Esély szeminárium' : 'pl. Első saját elemzés'; return; }
        if(e.target.closest('[data-skfel]')){
            const sel = host.querySelector('#skMt'), cim = host.querySelector('#skCim').value.trim(); if(!cim){ host.querySelector('#skCim').focus(); return; }
            const emp = emberek.find(x => x.uid === sel.value) || {}, b = e.target.closest('[data-skfel]'); b.disabled = true;
            try { await window.sfAddSiker({ mtUid: sel.value, mtNev: emp.name || emp.email || '', vezUid: me.uid, vezNev: me.name || '', tipus: tip, cim,
                    datum: host.querySelector('#skDatum').value || new Date().toISOString().slice(0, 10), uzenet: host.querySelector('#skUz').value.trim() });
                if(typeof sfToast === 'function') sfToast(`${emp.name || 'A munkatárs'} a következő belépéskor megkapja az ünneplést.`); await tolt(); }
            catch(err){ b.disabled = false; alert('Nem sikerült felvinni: ' + (err.message || err)); }
            return; }
        const sor = e.target.closest('[data-skid]'); if(!sor) return; const id = sor.dataset.skid, s = lista.find(x => x.id === id); if(!s) return;
        if(e.target.closest('[data-skszerk]')){ const uz = prompt(`Személyes üzenet ${s.mtNev || ''} számára:`, s.uzenet || ''); if(uz == null) return;
            try { await window.sfUpdateSiker(id, { uzenet: uz.trim() }); await tolt(); } catch(err){ alert('Nem sikerült menteni: ' + (err.message || err)); } return; }
        if(e.target.closest('[data-sktor]')){ if(!confirm('Törlöd ezt a sikert?')) return;
            try { await window.sfDeleteSiker(id); await tolt(); } catch(err){ alert('Nem sikerült törölni: ' + (err.message || err)); } }
    };
};
// rövid értesítő buborék (több modul is hívja: typeof sfToast === 'function')
function sfToast(szoveg, ms){
    let h = document.querySelector('.sf-toastok'); if(!h){ h = document.createElement('div'); h.className = 'sf-toastok'; h.setAttribute('aria-live', 'polite'); document.body.appendChild(h); }
    const t = document.createElement('div'); t.className = 'sf-toast'; t.textContent = szoveg; h.appendChild(t);
    setTimeout(() => { t.classList.add('el'); setTimeout(() => t.remove(), 300); }, ms || 4200);
}
window.sfToast = sfToast;

// ===== Új oldal: pozitív üdvözlés + gyors bemutató =====
// Ha a munkatárs új oldalt kap (pl. a bedolgozásban megnyílik), a menüben ÚJ jelölést kap; első megnyitáskor
// rövid, biztató üdvözlő három ponttal, és a „Mutasd meg →” lépésről lépésre végigvezet az oldal fő részein.
// Az első futáskor minden már látható oldalt csendben ismertnek veszünk (a régi felhasználók nem kapnak tömeges üdvözlést).
const OB = {
    home: ['📒', 'A napod, a heted és a hívólistád egy helyen.', ['A naptárban látod a mai és a heti időpontjaidat.', 'A Hívólistán jelölheted, kivel sikerült időpontot egyeztetni.', 'Innen indul minden: ha elakadsz, ide gyere vissza.'],
        [['#calMNezet', 'Nézetváltó', 'Napi, heti vagy havi nézet – ahogy épp átlátod.'], ['#hlKartya', 'Hívólista', 'A ? után pipára nyomva csengővel ünnepeljük a lebeszélt időpontot.'], ['#calAddEvent', 'Új esemény', 'Időpontot itt vehetsz fel.']]],
    feladatok: ['✅', 'A teendőid és határidőid rendben tartva.', ['Vedd fel, amit meg kell csinálnod – határidővel.', 'Pipáld ki, amit elvégeztél: jó érzés látni a haladást.', 'A vezetőd által adott feladatok is itt jelennek meg.'], []],
    havi: ['📅', 'A hónapod számai és heti bontása.', ['Itt követed a havi célodat és a heti számaidat.', 'Hétről hétre látod, hol tartasz a célhoz képest.', 'Az Éves terv és a Havi terv között fent válthatsz.'],
        [['#hcelBar, #haviCelInline', 'Havi cél', 'Ez a csík mutatja, hány százaléknál jársz.'], ['#haviNezetSeg', 'Éves / havi', 'Itt váltasz a két nézet között.'], ['#haviPrev', 'Lapozás', 'Előző és következő hónap.']]],
    eves: ['🗓️', 'Az év célszámai egy pillantással.', ['Az éves célod hónapokra bontva.', 'Látod, mely hónapok húzták a legtöbbet.', 'Évet a nyilakkal válthatsz.'], [['#evesPrev', 'Lapozás', 'Előző és következő év.']]],
    pg: ['🌱', 'Új munkatársak bedolgozása lépésről lépésre.', ['Minden alkalom napirendje, házi feladata és jegyzete itt van.', 'Ahogy halad a bedolgozás, úgy nyílnak meg az oldalak.', 'A következő alkalom időpontja is itt látszik.'], [['#pgNewBtn', 'Új bedolgozás', 'Itt indíthatsz új bedolgozást.']]],
    csendes: ['🕊️', 'Heti önreflexió és akcióterv – a nyugodt fél óra.', ['Nézd át, mi ment jól a héten, és mi nem.', 'Írj belőle konkrét akciótervet a következő hétre.', 'A vezetőddel közösen is átbeszélhetitek.'], []],
    ugyfelek: ['👥', 'A 10 perces füzet: ügyfeleid és ajánlásaid.', ['Minden ügyfél egy helyen, státusszal és következő lépéssel.', 'Az ajánláskérővel könnyen gyűjthetsz új neveket.', 'Szűrhetsz, csoportosíthatsz, és PDF-ből is beolvashatsz.'],
        [['#regAdd', 'Új ügyfél', 'Itt veszel fel új nevet.'], ['#regSearch', 'Keresés', 'Gyorsan megtalálsz bárkit.'], ['#regFToggle', 'Szűrők', 'Státusz, csoport és egyéb szűrők.']]],
    ketoras: ['🚀', 'A 2 órás füzet: karrier-jelöltjeid.', ['Itt követed a toborzási beszélgetéseidet.', 'Minden jelöltnél látod, hol tart a folyamatban.', 'Elemzőfüzet PDF-ből is beolvashatsz.'], [['#ketorasAdd', 'Új jelölt', 'Itt veszel fel új jelöltet.'], ['#ketorasSearch', 'Keresés', 'Gyorsan megtalálsz bárkit.']]],
    csapatterv: ['🤝', 'A csapat havi terve együtt.', ['Látod, ki mennyit tervez és hol tart.', 'Segít, hogy a csapat céljai is meglegyenek.', 'A vezetői megbeszélések alapja.'], []],
    kovetkezo: ['🎯', 'Negyedéves számok és incentive.', ['Itt követed a negyedéves célt és az incentive-et.', 'Látod, mennyi hiányzik még.', 'Negyedévet a nyilakkal válthatsz.'], [['#kovNezetSw', 'Nézetváltó', 'Váltás a nézetek között.'], ['#kovPrev', 'Lapozás', 'Előző és következő negyedév.']]],
    struktura: ['🏗️', 'A csapatod felépítése és a karriertervek.', ['A Struktúrában látod, ki kinek a csapatában van.', 'A Karriertervben követed a következő szinted feltételeit.', 'Jobb felül válthatsz a kettő között.'], [['#strAddBtn', 'Új tag', 'Itt adhatsz hozzá új csapattagot.']]],
    jegyzetek: ['📝', 'Jegyzetek és ötletek – minden, ami eszedbe jut.', ['Írd le gyorsan, mielőtt elfelejted.', 'Rendezheted, kereshetsz bennük.', 'Bárhonnan elérhetők.'], []],
    sablonok: ['✉️', 'Üzenet- és e-mail-sablonok.', ['Bevált szövegek egy kattintásra.', 'Másold és küldd – nem kell mindig újraírni.', 'Saját sablont is felvehetsz.'], []],
    prezik: ['🖥️', 'Bemutatók ügyfél- és csapattalálkozókra.', ['Itt találod a prezentációkat.', 'Teljes képernyőn vetítheted őket.', 'Saját bemutatót is összeállíthatsz.'], [['[data-pziuj]', 'Új prezentáció', 'Itt kezdhetsz újat.']]],
    tervezet: ['📄', 'Ajánlati tervezet PDF-ben, pár perc alatt.', ['Add meg az adatokat lépésről lépésre.', 'A végén szép, kész PDF-et kapsz.', 'Az ügyfélnek azonnal elküldheted.'], []],
    idd: ['📚', 'Felkészülés az IDD vizsgákra.', ['Tananyag és gyakorlókérdések egy helyen.', 'Látod, hol tartasz a felkészülésben.', 'Kis lépésekben, minden nap egy kicsit.'], []],
    gst: ['🏅', 'Felkészülés a GST vizsgára.', ['Tananyag és gyakorlás egy helyen.', 'Követheted a haladásodat.', 'Ha megvan a vizsga, a vezetőd megünnepel. 🎉'], []],
    tudastar: ['💡', 'Tudásbázis: válaszok, anyagok, control.', ['Keress rá bármire, amit tudni szeretnél.', 'Bevált anyagok és útmutatók.', 'Ha valami hiányzik, szólj a vezetődnek.'], []],
    statisztika: ['📈', 'A számaid és trendjeid.', ['Látod, hogyan alakulnak a számaid időben.', 'Összehasonlíthatod a hónapokat.', 'Segít észrevenni, min érdemes dolgozni.'], []],
    kiertekelo: ['☎️', 'Kiértékelő telefon a munkatársaiddal.', ['Rövid, rendszeres visszajelző hívás.', 'A kérdések vezetnek végig a beszélgetésen.', 'A válaszok elmentődnek, később is visszanézheted.'], []],
    telefonparty: ['📞', 'Telefonparty: közös hívás-session.', ['A csapat együtt telefonál – nagyobb lendülettel.', 'Látod, ki hány hívásnál és időpontnál tart.', 'Az eredmény a végén mindenkinek látszik.'], []],
    privma: ['☀️', 'A mai nap egy helyen.', ['Teendők, szokások és események mára.', 'Reggel egy pillantás, és tudod, mi a dolgod.', 'Este kipipálhatod, mi sikerült.'], []],
    penzugyek: ['💰', 'Költések, keretek és számlák.', ['Rögzítsd a kiadásaidat és bevételeidet.', 'Havi keretekkel tartod kézben a költéseket.', 'Az áttekintésben látod a teljes képet.'], [['#pzFab', 'Új tétel', 'Itt rögzítesz gyorsan egy költést.']]],
    celok: ['🎯', 'Célok, vízió és haladás.', ['Írd le, mit szeretnél elérni.', 'Bontsd lépésekre, és kövesd a haladást.', 'Időnként nézz rá: motivál.'], []],
    szokasok: ['🔁', 'Napi és heti szokások, sorozatokkal.', ['Vedd fel, amit rendszeresen szeretnél csinálni.', 'Minden nap pipáld ki – nő a sorozatod.', 'A kis lépések adják a nagy eredményt.'], []],
    onismeret: ['🧭', 'Életkerék, szabályaim, értékek.', ['Nézd meg, hol tartasz az élet különböző területein.', 'Írd le a saját szabályaidat és értékeidet.', 'Segít jobb döntéseket hozni.'], []],
    edzes: ['💪', 'Edzésterv, Strava és csúcsok.', ['Tervezd meg az edzéseidet.', 'A Stravát is összekötheted.', 'Látod a fejlődésedet és a csúcsaidat.'], []],
    egeszseg: ['❤️', 'Testsúly, alvás és mérések.', ['Rögzítsd a méréseidet.', 'Grafikonon látod a változást.', 'Figyelj magadra – ez is a siker része.'], []],
    enaplo: ['📔', 'Napi bejegyzések és hangulat.', ['Írd le, mi történt ma.', 'Jelöld a hangulatodat.', 'Később jó visszaolvasni.'], []],
    konyvek: ['📖', 'Amit olvasol, és amit szeretnél.', ['Vezesd, mit olvasol épp.', 'Gyűjtsd az olvasási listádat.', 'Jegyzetelj a könyvekhez.'], []],
    mentesek: ['🔖', 'Elmentett cikkek és linkek.', ['Mentsd el, amit később elolvasnál.', 'Címkékkel rendben tarthatod.', 'Bármikor visszakeresheted.'], []],
    teendok: ['✅', 'Teendők – írd vagy mondd.', ['Vedd fel gyorsan, ami eszedbe jut.', 'Diktálhatod is.', 'Pipáld ki, ha megvan.'], []],
    kiszemelt: ['🛍️', 'Amit szeretnél megvenni.', ['Gyűjtsd össze a vágyaidat.', 'Árral és linkkel együtt.', 'Tervezd be a pénzügyeidbe.'], []],
    gardrob: ['👕', 'Cipők, ruhák – mi hol van.', ['Vedd fel a ruhadarabjaidat.', 'Mindig tudod, mi hol van.', 'Könnyebb összeállítani, mit veszel fel.'], []],
    emberek: ['🎂', 'Születésnapok és programok.', ['Ne felejts el egy fontos napot sem.', 'Programokat is tervezhetsz.', 'Időben szól, ha közeleg valami.'], []]
};
const obKulcs = n => { const u = window.sfCurrentUser && window.sfCurrentUser.uid; return u ? `sf_${n}_${u}` : ''; };
const obOlv = n => { try { const k = obKulcs(n); const v = k && localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch(_){ return null; } };
const obIr = (n, v) => { try { const k = obKulcs(n); if(k) localStorage.setItem(k, JSON.stringify(v)); } catch(_){} };
const obLapNev = lap => { const a = document.querySelector(`.nav a[data-page="${lap}"]`); return a ? ((a.querySelector('.nav-label') || a).textContent.trim() || a.title || lap) : lap; };
function obJelvenyek(){
    const uj = new Set(obOlv('lapuj') || []);
    document.querySelectorAll('.nav a[data-page]').forEach(a => {
        let j = a.querySelector('.sf-uj-cimke'); const kell = uj.has(a.dataset.page);
        if(kell && !j){ j = document.createElement('span'); j.className = 'sf-uj-cimke'; j.textContent = 'ÚJ'; a.appendChild(j); }
        else if(!kell && j) j.remove();
    });
}
function obFigyel(){
    const me = window.sfCurrentUser; if(!me || !me.uid) return;
    if(window.sfViewedUid && window.sfViewedUid !== me.uid) return;              // ránézésben nem
    if(window.sfPageAccessMap == null && !window.sfIsAdmin) return;             // még nincs meg a hozzáférés-térkép
    const tilt = window.sfBlockedPages || new Set(), lathato = new Set();
    document.querySelectorAll('.nav a[data-page]').forEach(a => { const p = a.dataset.page; if(OB[p] && !a.hidden && !tilt.has(p)) lathato.add(p); });
    const ismert = obOlv('lapismert');
    if(!ismert){ obIr('lapismert', [...lathato]); return; }
    const ismS = new Set(ismert), ujak = [...lathato].filter(p => !ismS.has(p));
    if(!ujak.length){ obJelvenyek(); return; }
    obIr('lapismert', [...ismS, ...ujak]);
    obIr('lapuj', [...new Set([...(obOlv('lapuj') || []), ...ujak])]);
    obJelvenyek();
    sfToast(ujak.length === 1 ? `🎉 Új oldal nyílt meg neked: ${obLapNev(ujak[0])}! Nézz be, megmutatjuk, mire jó.` : `🎉 ${ujak.length} új oldal nyílt meg neked: ${ujak.map(obLapNev).join(', ')}.`, 6500);
}
let obIdo = null;
const obUtemez = () => { clearTimeout(obIdo); obIdo = setTimeout(obFigyel, 2500); };
if(typeof window.sfApplyPageAccess === 'function'){
    const eredeti = window.sfApplyPageAccess;
    window.sfApplyPageAccess = function(){ const r = eredeti.apply(this, arguments); obUtemez(); return r; };
}
// első megnyitáskor: üdvözlő
document.addEventListener('click', e => {
    const a = e.target.closest('.nav a[data-page]'); if(!a) return;
    const lap = a.dataset.page, uj = obOlv('lapuj') || [];
    if(!uj.includes(lap)) return;
    obIr('lapuj', uj.filter(x => x !== lap)); obJelvenyek();
    setTimeout(() => sfLapBemutato(lap), 500);
});
function sfLapBemutato(lap){
    const o = OB[lap]; if(!o) return;
    document.querySelectorAll('.ob-hatter').forEach(x => x.remove());
    const nev = obLapNev(lap), hat = document.createElement('div'); hat.className = 'ob-hatter';
    hat.innerHTML = `<div class="ob-kartya" role="dialog" aria-modal="true" aria-label="${esc(nev)}">
        <div class="ob-fej"><span class="ob-ik">${o[0]}</span><div><small>ÚJ OLDAL NYÍLT MEG NEKED</small><h3>${esc(nev)}</h3></div></div>
        <p class="ob-lead">Szuper, hogy idáig eljutottál! 🎉 ${esc(o[1])} Használd bátran – minél többet, annál jobban segít.</p>
        <ul class="ob-pontok">${o[2].map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="ob-g"><button type="button" class="ob-m" data-obzar>Majd felfedezem</button><button type="button" class="ob-fo" data-obtura>Mutasd meg →</button></div></div>`;
    document.body.appendChild(hat);
    const zar = () => hat.remove();
    hat.addEventListener('click', e => { if(e.target === hat || e.target.closest('[data-obzar]')) zar(); else if(e.target.closest('[data-obtura]')){ zar(); obTura(lap); } });
    hat.addEventListener('keydown', e => { if(e.key === 'Escape') zar(); });
    setTimeout(() => hat.querySelector('[data-obtura]')?.focus(), 50);
}
window.sfLapBemutato = sfLapBemutato;
function obTura(lap){
    const o = OB[lap], nev = obLapNev(lap);
    const lathato = el => { if(!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
    const keres = sel => [...document.querySelectorAll(sel.split(',').map(s => `#page-${lap} ${s.trim()}`).join(','))].find(lathato);
    const lepes = [];
    const fo = keres('h1, h2, .card'); if(fo) lepes.push([fo, nev, o[1]]);
    (o[3] || []).forEach(([s, c, x]) => { const el = keres(s); if(el && !lepes.some(l => l[0] === el)) lepes.push([el, c, x]); });
    const nav = document.querySelector(`.nav a[data-page="${lap}"]`);
    if(lathato(nav)) lepes.push([nav, 'Itt találod', `A menüben mindig itt éred el a(z) ${nev} oldalt.`]);
    if(!lepes.length) return;
    let i = 0;
    const fedo = document.createElement('div'); fedo.className = 'ob-tura';
    fedo.innerHTML = '<div class="ob-folt"></div><div class="ob-bub" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(fedo);
    const folt = fedo.querySelector('.ob-folt'), bub = fedo.querySelector('.ob-bub');
    const vege = () => { fedo.remove(); window.removeEventListener('resize', mutat); };
    function mutat(){
        const [el, c, x] = lepes[i];
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect(), p = 6;
        Object.assign(folt.style, { left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + 2 * p) + 'px', height: Math.min(r.height + 2 * p, innerHeight * .6) + 'px' });
        bub.innerHTML = `<small>${i + 1} / ${lepes.length}</small><b>${esc(c)}</b><p>${esc(x)}</p>
            <div class="ob-g">${i ? '<button type="button" class="ob-m" data-obvissza>← Vissza</button>' : '<button type="button" class="ob-m" data-obkihagy>Kihagyom</button>'}<button type="button" class="ob-fo" data-obtovabb>${i === lepes.length - 1 ? 'Kész, értem! ✓' : 'Tovább →'}</button></div>`;
        const bw = Math.min(320, innerWidth - 24), alatta = r.top + Math.min(r.height, innerHeight * .6) + 16 + 170 < innerHeight;
        bub.style.width = bw + 'px';
        bub.style.left = Math.max(12, Math.min(r.left, innerWidth - bw - 12)) + 'px';
        bub.style.top = (alatta ? r.top + Math.min(r.height, innerHeight * .6) + 14 : Math.max(12, r.top - 14 - bub.offsetHeight)) + 'px';
        bub.querySelector('[data-obtovabb]').focus();
    }
    fedo.addEventListener('click', e => {
        if(e.target.closest('[data-obtovabb]')){ if(++i >= lepes.length) vege(); else mutat(); }
        else if(e.target.closest('[data-obvissza]')){ i = Math.max(0, i - 1); mutat(); }
        else if(e.target.closest('[data-obkihagy]')) vege();
    });
    fedo.addEventListener('keydown', e => { if(e.key === 'Escape') vege(); });
    window.addEventListener('resize', mutat);
    mutat();
}
