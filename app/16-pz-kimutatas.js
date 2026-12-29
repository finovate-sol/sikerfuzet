// ===== Pénzügyek · Kimutatás: mire mennyit költöttem =====
// Felül összesítő kártyák, kategória-kör, top szolgáltatók, legnagyobb tételek és havi oszlopok (kategóriák szerint);
// alatta szűrhető táblázat kategóriánként vagy partnerenként. Átutalás és kimutatásból kihagyott tétel nem számít.
let pzKmNyit = new Set();   // a táblázatban lenyitott kategóriák
let pzKmIdo = 'ho', pzKmVeg = '', pzKmTol = '', pzKmIg = '', pzKmTip = 'ki', pzKmTarca = '', pzKmNez = 'kat', pzKmQ = '', pzKmRend = 'ossz', pzKmLap = 40;
const PZ_KM_IDO = [['ho', 'Hónap'], ['negyed', 'Negyedév'], ['ev', 'Év'], ['12', '12 hónap']];
const PZ_KM_SZIN = ['#3566cc', '#16a34a', '#f59e0b', '#db2777', '#0891b2', '#7c3aed'], PZ_KM_SZURKE = '#cbd5e1';
// az időszak hónapjai (a végső hónaptól visszafelé), és az előtte lévő, ugyanilyen hosszú időszak
function pzKmHok(){
    const ma = pzMaHo(); if(!pzKmVeg) pzKmVeg = pzTHo || ma;
    if(pzKmIdo === 'tolig'){
        if(!pzKmTol){ pzKmTol = pzKmVeg + '-01'; pzKmIg = pzMaStr() < pzKmTol ? pzKmTol : pzMaStr(); }
        const [ptol, pig] = pzTartElozo(pzKmTol, pzKmIg), hok = pzTartHok(pzKmTol, pzKmIg);
        return { hok, elozo: pzTartHok(ptol, pig), hokMost: hok.filter(h => h <= ma), tart: [pzKmTol, pzKmIg], tartE: [ptol, pig] };
    }
    let veg = pzKmVeg, db = 1;
    if(pzKmIdo === 'negyed'){ const [e, m] = veg.split('-').map(Number), q = Math.floor((m - 1) / 3); veg = `${e}-${String(q * 3 + 3).padStart(2, '0')}`; db = 3; }
    else if(pzKmIdo === 'ev'){ veg = veg.slice(0, 4) + '-12'; db = 12; }
    else if(pzKmIdo === '12'){ veg = ma; db = 12; }
    const hok = Array.from({ length: db }, (_, i) => pzHoLep(veg, -(db - 1 - i)));
    const elozo = hok.map(h => pzHoLep(h, -db));
    return { hok, elozo, hokMost: hok.filter(h => h <= ma) };
}
function pzKmCim(){
    if(pzKmIdo === 'tolig'){ pzKmHok(); return pzTartCim(pzKmTol, pzKmIg); }
    const { hok } = pzKmHok(), [e, m] = hok[0].split('-').map(Number);
    if(pzKmIdo === 'ev') return String(e);
    if(pzKmIdo === '12') return 'Elmúlt 12 hónap';
    if(pzKmIdo === 'negyed') return `${e}. ${Math.floor((m - 1) / 3) + 1}. negyedév`;
    return hok[0] === pzMaHo() ? 'Ez a hónap' : `${e}. ${PZ_MONTHS[m - 1].toLowerCase()}`;
}
const pzKmJo = t => t && t.t !== 'atu' && !t.kh && (pzKmTip === 'bev' ? t.t === 'bev' : t.t !== 'bev') && (!pzKmTarca || t.p === pzKmTarca);
const pzKmTetelek = (hok, tart) => hok.flatMap(h => (pzTranz[h] || []).filter(t => pzKmJo(t) && (!tart || (String(t.d) >= tart[0] && String(t.d).slice(0, 10) <= tart[1]))));
const pzKmKat = t => t.k || 'Nincs kategória';
function pzKmSzolgKulcs(t){
    if(!t.m) return null;
    const k = pzSzolgKulcs(t.m); if(!k) return null;
    const sz = pzSzolgOf(t.m); return sz && sz.id ? { k: 'p:' + sz.id, n: sz.n } : { k, n: pzNevTiszta(t.m).trim() };
}
async function renderPzKimut(){
    const host = document.getElementById('pzKimut'); if(!host) return;
    await Promise.all([pzLoadTorzs(), pzLoadKat()]).catch(() => null);
    const { hok, elozo, hokMost, tart, tartE } = pzKmHok();
    // grafikon: az időszak végéig 12 hónap
    const grafHok = Array.from({ length: 12 }, (_, i) => pzHoLep(hok[hok.length - 1], -(11 - i))).filter(h => h <= pzMaHo());
    pzpHokToltese([...new Set([...hokMost, ...elozo, ...grafHok])], () => { if(pzView === 'kimut') renderPzKimut(); });
    const l = pzKmTetelek(hokMost, tart), lE = pzKmTetelek(elozo.filter(h => h <= pzMaHo()), tartE);
    const ossz = l.reduce((a, t) => a + (t.o || 0), 0), osszE = lE.reduce((a, t) => a + (t.o || 0), 0);
    const honapDb = Math.max(1, hokMost.length), atlag = ossz / honapDb, atlagE = osszE / Math.max(1, elozo.filter(h => h <= pzMaHo()).length);
    const toltes = [...hokMost, ...elozo.filter(h => h <= pzMaHo())].some(h => !pzTranz[h]);
    // kategóriák
    const kat = new Map(); for(const t of l){ const k = pzKmKat(t), x = kat.get(k) || { n: k, o: 0, db: 0, al: new Set(), alM: new Map() }; x.o += t.o || 0; x.db++; if(t.a) x.al.add(t.a);
        const an = t.a || 'Nincs alkategória', y = x.alM.get(an) || { n: an, o: 0, db: 0 }; y.o += t.o || 0; y.db++; x.alM.set(an, y); kat.set(k, x); }
    const alE = new Map(); for(const t of lE){ const kk = pzKmKat(t) + '|' + (t.a || 'Nincs alkategória'); alE.set(kk, (alE.get(kk) || 0) + (t.o || 0)); }
    const katL = [...kat.values()].sort((a, b) => b.o - a.o), szinOf = new Map(katL.slice(0, 6).map((x, i) => [x.n, PZ_KM_SZIN[i]]));
    const katSzin = k => szinOf.get(k) || PZ_KM_SZURKE;
    const katE = new Map(); for(const t of lE){ const k = pzKmKat(t); katE.set(k, (katE.get(k) || 0) + (t.o || 0)); }
    // partnerek
    const par = new Map(); for(const t of l){ const s = pzKmSzolgKulcs(t); if(!s) continue; const x = par.get(s.k) || { n: s.n, o: 0, db: 0, kat: new Map() }; x.o += t.o || 0; x.db++; x.kat.set(pzKmKat(t), (x.kat.get(pzKmKat(t)) || 0) + 1); par.set(s.k, x); }
    const parL = [...par.values()].map(x => ({ ...x, k1: [...x.kat].sort((a, b) => b[1] - a[1])[0]?.[0] || '' })).sort((a, b) => b.o - a.o);
    const nagy = l.slice().sort((a, b) => (b.o || 0) - (a.o || 0)).slice(0, 5);
    const pct = (a, b) => b ? Math.round((a - b) / Math.abs(b) * 100) : null;
    const elteres = (a, b, szo) => { const p = pct(a, b); if(p == null) return `<em class="pzk-sz">nincs előző adat</em>`;
        const rossz = pzKmTip === 'bev' ? p < 0 : p > 0; return `<em class="${p === 0 ? 'pzk-sz' : rossz ? 'pzk-rossz' : 'pzk-jo'}">${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.abs(p)}% ${szo}</em>`; };
    const elozoSzo = pzKmIdo === 'tolig' ? 'az előző időszakhoz' : pzKmIdo === 'ho' ? 'az előző hónaphoz' : pzKmIdo === 'negyed' ? 'az előző negyedévhez' : pzKmIdo === 'ev' ? 'az előző évhez' : 'az előző 12 hónaphoz';
    // kör
    const top = katL.slice(0, 5), tobbi = katL.slice(5), R = 15.9, K = 2 * Math.PI * R; let poz = 0;
    const korElem = top.map(x => ({ n: x.n, v: x.o, c: katSzin(x.n) })).concat(tobbi.length ? [{ n: `Egyéb (${tobbi.length})`, v: tobbi.reduce((a, x) => a + x.o, 0), c: PZ_KM_SZURKE, egyeb: true }] : []);
    const kor = korElem.map(e => { const h = ossz ? e.v / ossz * K : 0, s = `<circle r="${R}" cx="21" cy="21" stroke="${e.c}" stroke-dasharray="${h.toFixed(2)} ${(K - h).toFixed(2)}" stroke-dashoffset="${(-poz).toFixed(2)}"><title>${esc(e.n)}: ${pzFt(Math.round(e.v))} Ft</title></circle>`; poz += h; return s; }).join('');
    const pc = v => ossz ? Math.round(v / ossz * 100) : 0;
    const rovid = v => v >= 1e6 ? (v / 1e6).toFixed(2).replace('.', ',') + ' M' : pzFt(Math.round(v));
    // havi oszlopok
    const havi = grafHok.map(h => { const m = new Map(); let s = 0; for(const t of (pzTranz[h] || []).filter(pzKmJo)){ const k = szinOf.has(pzKmKat(t)) ? pzKmKat(t) : '__e'; m.set(k, (m.get(k) || 0) + (t.o || 0)); s += t.o || 0; } return { h, m, s, van: !!pzTranz[h] }; });
    const hMax = Math.max(1, ...havi.map(x => x.s));
    const oszlop = havi.map(x => { const [e, mm] = x.h.split('-').map(Number), benne = hok.includes(x.h);
        const reszek = [...szinOf.keys(), '__e'].map(k => { const v = x.m.get(k) || 0; return v ? `<s style="height:${(v / (x.s || 1) * 100).toFixed(2)}%;background:${k === '__e' ? PZ_KM_SZURKE : szinOf.get(k)}" title="${esc(k === '__e' ? 'Egyéb' : k)}: ${pzFt(Math.round(v))} Ft"></s>` : ''; }).join('');
        return `<button type="button" class="pzk-o${benne ? ' on' : ''}" data-pzkmho="${x.h}" title="${esc(PZ_MONTHS[mm - 1])}: ${pzFt(Math.round(x.s))} Ft"><span class="pzk-ov"><i style="height:${(x.s / hMax * 100).toFixed(2)}%">${reszek}</i></span><em>${PZP_HO_ROV[mm - 1]}${mm === 1 ? ' ' + String(e).slice(2) : ''}</em></button>`; }).join('');
    // táblázat (D)
    const q = pzNorm(pzKmQ.trim());
    let sorok = pzKmNez === 'par' ? parL.map(x => ({ tip: 'par', n: x.n, nev: pzNevRovid(x.n), db: x.db, o: x.o, al: x.k1, ik: pzSzolgAv(x.n, 'pz-ikon') }))
        : katL.map(x => { const ik = pzIkon(x.n === 'Nincs kategória' ? '' : x.n); return { tip: 'kat', n: x.n, nev: x.n, db: x.db, o: x.o, al: x.al.size ? `${x.al.size} alkategória` : '', ik: pzIk(ik.i, ik.c), e: katE.get(x.n), alL: [...x.alM.values()].sort((a, b) => b.o - a.o) }; });
    if(q) sorok = sorok.filter(x => pzNorm(x.nev + ' ' + x.al).includes(q));
    sorok.sort(pzKmRend === 'db' ? (a, b) => b.db - a.db || b.o - a.o : pzKmRend === 'nev' ? (a, b) => a.nev.localeCompare(b.nev, 'hu') : (a, b) => b.o - a.o);
    const sMax = Math.max(1, ...sorok.map(x => x.o)), tarcak = pzTorzsGet().penztarca || [];
    const lep = pzKmIdo !== '12' && pzKmIdo !== 'tolig', seg = (attr, l2, akt) => `<div class="pz-seg2 pzp-seg">${l2.map(([v, c]) => `<button type="button" data-${attr}="${v}"${akt === v ? ' class="on"' : ''}>${c}</button>`).join('')}</div>`;
    const szo = pzKmTip === 'bev' ? 'bevétel' : 'kiadás';
    host.innerHTML = `<div class="pu pzk">
        <div class="pzp-fej">
            <input type="search" class="pzp-q pzp-fq" id="pzKmQ" placeholder="Keresés…" value="${esc(pzKmQ)}" aria-label="Keresés a táblázatban">
            ${seg('pzkmido', PZ_KM_IDO, pzKmIdo)}
            <div class="pzp-lep">${lep ? '<button type="button" data-pzkmlep="-1" aria-label="Előző">‹</button>' : ''}<b>${esc(pzKmCim())}</b>${lep ? '<button type="button" data-pzkmlep="1" aria-label="Következő">›</button>' : ''}</div>
            ${pzSzGombHtml('pzKmSzGomb', pzKmSzDb())}
        </div>
        ${window.evTortenetGomb ? evTortenetGomb('penz') : ''}
        <div class="pzk-kpik">
            <section class="pu-k pzk-kpi"><span>Összes ${szo}</span><b>${pzFt(Math.round(ossz))} Ft</b>${elteres(ossz, osszE, elozoSzo)}</section>
            <section class="pu-k pzk-kpi"><span>Havi átlag</span><b>${pzFt(Math.round(atlag))} Ft</b>${honapDb > 1 ? elteres(atlag, atlagE, elozoSzo) : `<em class="pzk-sz">${hokMost.length ? 'egy hónap' : ''}</em>`}</section>
            <section class="pu-k pzk-kpi"><span>Legnagyobb kategória</span><b>${katL[0] ? esc(katL[0].n) : '—'}</b><em class="pzk-sz">${katL[0] ? `${pc(katL[0].o)}% · ${pzFt(Math.round(katL[0].o))} Ft` : ''}</em></section>
            <section class="pu-k pzk-kpi"><span>Tételek</span><b>${pzFt(l.length)}</b><em class="pzk-sz">${l.length ? `átlag ${pzFt(Math.round(ossz / l.length))} Ft` : toltes ? 'betöltés…' : ''}</em></section>
        </div>
        <div class="pzk-harom">
            <section class="pu-k"><h3 class="pzk-h">Kategóriák</h3>
                ${katL.length ? `<div class="pzk-korw"><div class="pzk-kor"><svg viewBox="0 0 42 42"><g fill="none" stroke-width="6.5" transform="rotate(-90 21 21)">${kor}</g></svg><div class="pzk-korb"><b>${rovid(ossz)}</b><span>Ft</span></div></div>
                    <div class="pzk-jel">${korElem.map(e => `<button type="button" ${e.egyeb ? 'data-pzkmnez="kat"' : `data-pzkmkat="${esc(e.n)}"`}><i style="background:${e.c}"></i><span>${esc(e.n)}</span><b>${pc(e.v)}%</b></button>`).join('')}</div></div>`
                  : `<p class="pu-ures">${toltes ? 'Betöltés…' : 'Ebben az időszakban nincs tétel.'}</p>`}</section>
            <section class="pu-k"><h3 class="pzk-h">Top szolgáltatók</h3>
                ${parL.slice(0, 5).map(x => `<button type="button" class="pzk-li" data-pzptprof="${esc(x.n)}">${pzSzolgAv(x.n, 'pz-ikon')}<span class="n"><b>${esc(pzNevRovid(x.n))}</b><small>${x.db} tétel${x.k1 ? ' · ' + esc(x.k1) : ''}</small></span><b class="o">${pzFt(Math.round(x.o))} Ft</b></button>`).join('') || '<p class="pu-ures">Nincs szolgáltatóhoz kötött tétel.</p>'}</section>
            <section class="pu-k"><h3 class="pzk-h">Legnagyobb tételek</h3>
                ${nagy.map(t => `<button type="button" class="pzk-li" data-pzkmtet="${esc(t.id)}" data-ho="${esc(String(t.d).slice(0, 7))}"><span class="n"><b>${esc(t.m ? pzNevRovid(t.m) : pzKmKat(t))}</b><small>${esc(pzNapCim(t.d))} · ${esc(pzKmKat(t))}</small></span><b class="o">${pzFt(Math.round(t.o || 0))} Ft</b></button>`).join('') || '<p class="pu-ures">Nincs tétel.</p>'}</section>
        </div>
        <section class="pu-k pzk-havi"><h3 class="pzk-h">Havonta, kategóriák szerint <span>az időszak hónapjai kiemelve · koppints egy hónapra</span></h3><div class="pzk-osz">${oszlop}</div></section>
        <section class="pu-k pzp-tabla pzk-tabla">
            <div class="pzk-sor pzp-th"><span></span><span class="n">${pzKmNez === 'par' ? 'Partner' : 'Kategória'} <em>${sorok.length}</em></span><span class="db">Tételek</span><span class="ar">Arány</span><span class="vl">${pzKmNez === 'kat' ? 'Előzőhöz' : 'Kategória'}</span><span class="o">Összeg</span><span></span></div>
            ${sorok.slice(0, pzKmLap).map(x => { const p = pct(x.o, x.e), rossz = pzKmTip === 'bev' ? p < 0 : p > 0;
                const valt = (pp, ros) => pp == null ? 'új' : `${pp > 0 ? '▲' : pp < 0 ? '▼' : '='} ${Math.abs(pp)}%`;
                const kozep = `<span class="db">${x.db}</span><span class="ar"><i class="sav"><i style="width:${Math.max(2, x.o / sMax * 100).toFixed(1)}%;background:${x.tip === 'kat' ? katSzin(x.n) : '#3566cc'}"></i></i><em>${pc(x.o)}%</em></span>
                <span class="vl ${x.tip === 'kat' && p ? (rossz ? 'pzk-rossz' : 'pzk-jo') : ''}">${x.tip === 'kat' ? valt(p) : esc(x.al || '—')}</span>
                <b class="o">${pzFt(Math.round(x.o))} Ft</b>`;
                if(x.tip === 'par') return `<button type="button" class="pzk-sor" data-pzptprof="${esc(x.n)}">${x.ik}<span class="n"><b>${esc(x.nev)}</b><small>${x.db} tétel${x.al ? ' · ' + esc(x.al) : ''}</small></span>${kozep}<span class="pzk-tov" aria-hidden="true">›</span></button>`;
                // kategória: a sorra koppintva lenyílik (alkategóriák), a jobb oldali nyíl a Tranzakciókba visz
                const nyit = pzKmNyit.has(x.n), alMax = Math.max(1, ...x.alL.map(a => a.o));
                return `<div class="pzk-sor pzk-kat${nyit ? ' nyit' : ''}" role="button" tabindex="0" aria-expanded="${nyit}" data-pzkmnyit="${esc(x.n)}">${x.ik}<span class="n"><b><i class="pzk-csuk">${nyit ? '▾' : '▸'}</i>${esc(x.nev)}</b><small>${x.db} tétel${x.al ? ' · ' + esc(x.al) : ''}</small></span>${kozep}
                    <button type="button" class="pzk-tov" data-pzkmkat="${esc(x.n)}" title="${esc(x.nev)} – tételek" aria-label="${esc(x.nev)} tételei">›</button></div>`
                    + (nyit ? x.alL.map(a => { const pa = pct(a.o, alE.get(x.n + '|' + a.n)), ra = pzKmTip === 'bev' ? pa < 0 : pa > 0;
                        return `<div class="pzk-sor pzk-al"><span></span><span class="n"><b>${esc(a.n)}</b><small>${a.db} tétel · ${Math.round(a.o / (x.o || 1) * 100)}%</small></span><span class="db">${a.db}</span>
                        <span class="ar"><i class="sav"><i style="width:${Math.max(2, a.o / alMax * 100).toFixed(1)}%;background:${katSzin(x.n)};opacity:.6"></i></i><em>${Math.round(a.o / (x.o || 1) * 100)}%</em></span>
                        <span class="vl ${pa ? (ra ? 'pzk-rossz' : 'pzk-jo') : ''}">${valt(pa)}</span><b class="o">${pzFt(Math.round(a.o))} Ft</b>
                        <button type="button" class="pzk-tov" data-pzkmkat="${esc(x.n)}" data-al="${esc(a.n)}" title="${esc(a.n)} – tételek" aria-label="${esc(a.n)} tételei">›</button></div>`; }).join('') : '');
            }).join('') || `<p class="pu-ures">${q ? 'Nincs találat.' : 'Nincs adat.'}</p>`}
            ${sorok.length > pzKmLap ? `<button type="button" class="pu-l pzp-tobb" data-pzkmtobb>További ${Math.min(40, sorok.length - pzKmLap)} (még ${sorok.length - pzKmLap})</button>` : ''}
        </section></div>`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('#pzKimut, [data-pzkmido], [data-pzkmlep], [data-pzkmtip]')) return;   // a fejlécbe áthelyezett vezérlők is
    let b;
    if((b = e.target.closest('[data-pzkmido]'))){ pzKmIdo = b.dataset.pzkmido; pzKmLap = 40; renderPzKimut(); return; }
    if((b = e.target.closest('[data-pzkmtip]'))){ pzKmTip = b.dataset.pzkmtip; renderPzKimut(); return; }
    if((b = e.target.closest('[data-pzkmnez]'))){ pzKmNez = b.dataset.pzkmnez; pzKmLap = 40; renderPzKimut(); return; }
    if((b = e.target.closest('[data-pzkmlep]'))){ const d = +b.dataset.pzkmlep, lep = pzKmIdo === 'ev' ? 12 : pzKmIdo === 'negyed' ? 3 : 1;
        const uj = pzHoLep(pzKmVeg || pzMaHo(), d * lep); pzKmVeg = uj <= pzMaHo() ? uj : pzMaHo(); renderPzKimut(); return; }
    if((b = e.target.closest('[data-pzptprof]'))){ pzPartnerProfil(b.dataset.pzptprof); return; }
    if((b = e.target.closest('[data-pzkmho]'))){ pzKmIdo = 'ho'; pzKmVeg = b.dataset.pzkmho; renderPzKimut(); return; }
    if(e.target.closest('[data-pzkmtobb]')){ pzKmLap += 40; renderPzKimut(); return; }
    if((b = e.target.closest('[data-pzkmtet]'))){ const t = (pzTranz[b.dataset.ho] || []).find(x => x.id === b.dataset.pzkmtet); if(t){ pzTHo = b.dataset.ho; pzTetelModal(t); } return; }
    if((b = e.target.closest('[data-pzkmkat]'))){
        // a Tranzakciók listája erre a kategóriára és erre az időszakra szűrve
        const { hok } = pzKmHok(), k = b.dataset.pzkmkat, ig = hok[hok.length - 1];
        const [e2, m2] = ig.split('-').map(Number), utolso = new Date(e2, m2, 0).getDate();
        const al = b.dataset.al || '';
        pzSz.kat = k === 'Nincs kategória' ? [] : [k]; pzSz.al = al && al !== 'Nincs alkategória' && pzSz.kat.length ? [k + '|' + al] : []; pzSz.nincsAl = al === 'Nincs alkategória';
        pzKerHat = 'idoszak'; pzKerTol = pzKmIdo === 'tolig' ? pzKmTol : hok[0] + '-01'; pzKerIg = pzKmIdo === 'tolig' ? pzKmIg : `${ig}-${String(utolso).padStart(2, '0')}`; pzTHo = ig <= pzMaHo() ? ig : pzMaHo();
        pzNTarca = pzKmTarca || ''; pzView = 'naplo'; renderPzView(); return; }
    if((b = e.target.closest('[data-pzkmnyit]'))){ const k = b.dataset.pzkmnyit; if(pzKmNyit.has(k)) pzKmNyit.delete(k); else pzKmNyit.add(k); renderPzKimut(); }
});
document.addEventListener('keydown', e => { const b = (e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('#pzKimut [data-pzkmnyit]') ? e.target : null; if(b){ e.preventDefault(); b.click(); } });
document.addEventListener('change', e => {
    if(e.target.id === 'pzKmTarca'){ pzKmTarca = e.target.value; renderPzKimut(); }
    else if(e.target.id === 'pzKmRend'){ pzKmRend = e.target.value; renderPzKimut(); }
});
let pzKmQIdo = 0;
document.addEventListener('input', e => {
    if(e.target.id !== 'pzKmQ') return;
    pzKmQ = e.target.value; clearTimeout(pzKmQIdo);
    pzKmQIdo = setTimeout(async () => { const pos = e.target.selectionStart; await renderPzKimut(); const i = document.getElementById('pzKmQ'); if(i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(_){} } }, 160);
});

// ---------- Szűrő panel (mint a Tranzakcióknál) ----------
const pzKmSzDb = () => (pzKmIdo === 'tolig' ? 1 : 0) + (pzKmNez !== 'kat' ? 1 : 0) + (pzKmTip !== 'ki' ? 1 : 0) + (pzKmTarca ? 1 : 0) + (pzKmRend !== 'ossz' ? 1 : 0);
function pzKmSzHtml(){
    const tarcak = pzTorzsGet().penztarca || [];
    return pzSzPanelHtml('pzkm', [
        ['Időszak', 'ido', [...PZ_KM_IDO, ['tolig', 'Tól–ig']].map(([v, n]) => [v, n, pzKmIdo === v]), pzKmIdo === 'tolig' ? pzTartMezok('pzkm', pzKmTol, pzKmIg) : ''],
        ['Táblázat', 'nez', [['kat', 'Kategóriák', pzKmNez === 'kat'], ['par', 'Partnerek', pzKmNez === 'par']]],
        ['Típus', 'tip', [['ki', 'Kiadás', pzKmTip === 'ki'], ['bev', 'Bevétel', pzKmTip === 'bev']]],
        tarcak.length ? ['Tárca', 'tarca', [['', 'Összes', !pzKmTarca], ...tarcak.map(w => [w.id, w.n || '—', pzKmTarca === w.id])]] : null,
        ['Rendezés', 'rend', [['ossz', 'Legnagyobb összeg', pzKmRend === 'ossz'], ['db', 'Legtöbb tétel', pzKmRend === 'db'], ['nev', 'Név szerint', pzKmRend === 'nev']]]
    ], pzKmSzDb(), 'Kész');
}
document.addEventListener('click', e => {
    const g = e.target.closest && e.target.closest('#pzKmSzGomb');
    if(g){ e.preventDefault(); pzPopNyit(g, 'pz-pop-sz-km', pzKmSzHtml); return; }
    if(!pzPopEl || !pzPopEl.contains(e.target)) return;
    const c = e.target.closest('[data-pzkmc]');
    if(c){ const k = c.dataset.pzkmc, v = c.dataset.v;
        if(k === 'ido') pzKmIdo = v; else if(k === 'nez') pzKmNez = v; else if(k === 'tip') pzKmTip = v; else if(k === 'tarca') pzKmTarca = v; else if(k === 'rend') pzKmRend = v;
        pzKmLap = 40; renderPzKimut().then(pzPopRajz); return; }
    if(e.target.closest('[data-pzkmtor]')){ if(pzKmIdo === 'tolig') pzKmIdo = 'ho'; pzKmNez = 'kat'; pzKmTip = 'ki'; pzKmTarca = ''; pzKmRend = 'ossz'; renderPzKimut().then(pzPopRajz); }
});
document.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.pzkmd; if(!k || !/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
    if(k === 'tol') pzKmTol = e.target.value; else pzKmIg = e.target.value;
    if(pzKmTol > pzKmIg){ if(k === 'tol') pzKmIg = pzKmTol; else pzKmTol = pzKmIg; }
    pzKmLap = 40; renderPzKimut().then(pzPopRajz);
});
