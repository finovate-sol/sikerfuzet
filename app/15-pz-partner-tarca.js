// ===== Pénzügyek · Partnerek és Pénztárcák =====
// Partnerek: kinél (szolgáltató / partner) hány tételed volt és mennyi pénz ment ki / jött be egy időszakban.
// Pénztárcák: a tárcák együttes egyenlegének alakulása (7 nap / 1 hónap / 1 év / max), megoszlás és tárcánkénti változás.
// Mindkettő a betöltött tranzakciókból számol; a hiányzó hónapokat a háttérben betölti, és utána újrarajzol.

// ---------- közös ----------
const PZP_HO_ROV = ['jan', 'feb', 'márc', 'ápr', 'máj', 'jún', 'júl', 'aug', 'szept', 'okt', 'nov', 'dec'];
const pzpFt = n => (n < 0 ? '−' : n > 0 ? '+' : '') + pzFt(Math.abs(Math.round(n))) + ' Ft';
const pzpFtM = n => (n < 0 ? '−' : '') + pzFt(Math.abs(Math.round(n))) + ' Ft';
function pzpRovidSzam(v){
    const a = Math.abs(v);
    if(a >= 1e6) return (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',').replace(',0', '') + ' M';
    if(a >= 1e3) return Math.round(v / 1e3) + ' e';
    return String(Math.round(v));
}
// hónapok betöltése; ha valami új jött, a megadott rajzolót újra meghívja (egyszerre csak egy töltés fut)
const pzpToltes = new Set();
function pzpHokToltese(hok, ujra){
    const hiany = hok.filter(h => !pzTranz[h] && !pzpToltes.has(h)); if(!hiany.length) return;
    hiany.forEach(h => pzpToltes.add(h));
    Promise.all(hiany.map(h => pzLoadTranz(h).catch(() => null))).then(() => { hiany.forEach(h => pzpToltes.delete(h)); ujra(); });
}

// ---------- Partnerek ----------
let pzPtIdo = 'ho', pzPtHo = '', pzPtEv = 0, pzPtTol = '', pzPtIg = '', pzPtTip = 'mind', pzPtTarca = '', pzPtKat = '', pzPtQ = '', pzPtRend = 'ossz', pzPtLap = 60;
function pzPtHok(){
    const ma = pzMaHo();
    if(!pzPtHo) pzPtHo = pzTHo || ma;
    if(!pzPtEv) pzPtEv = +ma.slice(0, 4);
    if(pzPtIdo === 'tolig'){ if(!pzPtTol){ pzPtTol = pzPtHo + '-01'; pzPtIg = pzMaStr() < pzPtTol ? pzPtTol : pzMaStr(); } return pzTartHok(pzPtTol, pzPtIg).filter(h => h <= ma); }
    if(pzPtIdo === 'ev') return Array.from({ length: 12 }, (_, i) => `${pzPtEv}-${String(i + 1).padStart(2, '0')}`).filter(h => h <= ma);
    if(pzPtIdo === '12') return Array.from({ length: 12 }, (_, i) => pzHoLep(ma, -i)).reverse();
    return [pzPtHo];
}
function pzPtIdoCim(){
    if(pzPtIdo === 'tolig'){ pzPtHok(); return pzTartCim(pzPtTol, pzPtIg); }
    if(pzPtIdo === 'ev') return `${pzPtEv}`;
    if(pzPtIdo === '12') return 'Elmúlt 12 hónap';
    const [e, h] = pzPtHo.split('-').map(Number);
    return pzPtHo === pzMaHo() ? 'Ez a hónap' : `${e}. ${PZ_MONTHS[h - 1].toLowerCase()}`;
}
// partnerenként összesít (az összevont szolgáltatói profilok egy sorban)
function pzPtAdat(hok){
    const m = new Map(); let osszDb = 0, nevesDb = 0, bev = 0, ki = 0, nincsO = 0;
    for(const h of hok) for(const t of (pzTranz[h] || [])){
        // a kimutatásból kihagyott tétel és az átutalás (saját tárcák közti mozgás) nem számít
        if(!t || t.t === 'atu' || t.kh) continue;
        if(pzPtIdo === 'tolig' && (String(t.d) < pzPtTol || String(t.d).slice(0, 10) > pzPtIg)) continue;
        if(pzPtTarca && t.p !== pzPtTarca) continue;
        if(pzPtKat && (t.k || 'Nincs kategória') !== pzPtKat) continue;
        const elo = t.t === 'bev' ? (t.o || 0) : -(t.o || 0);
        if(pzPtTip === 'ki' && elo > 0) continue;
        if(pzPtTip === 'bev' && elo < 0) continue;
        osszDb++; if(elo > 0) bev += elo; else ki += elo;
        const k0 = t.m ? pzSzolgKulcs(t.m) : ''; if(!k0){ nincsO += elo; continue; }
        let k = k0;
        nevesDb++;
        const sz = pzSzolgOf(t.m), ossz = sz && sz.id;
        if(ossz) k = 'p:' + sz.id;
        const x = m.get(k) || { k, n: ossz ? sz.n : pzNevTiszta(t.m).trim(), db: 0, o: 0, kat: new Map() };
        x.db++; x.o += elo; x.kat.set(t.k || '', (x.kat.get(t.k || '') || 0) + 1); m.set(k, x);
    }
    const l = [...m.values()].map(x => ({ ...x, k1: [...x.kat].sort((a, b) => b[1] - a[1])[0]?.[0] || '' }));
    return { l, osszDb, nevesDb, bev, ki, nincsO };
}
const PZP_ZOLD = ['#16a34a', '#22c55e', '#4ade80', '#86efac'], PZP_PIROS = ['#ef4444', '#f87171', '#dc2626', '#fca5a5'];
function pzPtKor(top, ossz){
    // fánkdiagram: a top partnerek (zöld = bevétel, piros = kiadás), a többi szürkén
    const R = 15.9, K = 2 * Math.PI * R;
    let poz = 0, zi = 0, pi = 0; const iv = [];
    const tobbi = Math.max(0, ossz - top.reduce((a, x) => a + Math.abs(x.o), 0));
    const elemek = top.map(x => ({ v: Math.abs(x.o), c: x.o >= 0 ? PZP_ZOLD[zi++ % 4] : PZP_PIROS[pi++ % 4], n: x.n })).concat(tobbi > 0 ? [{ v: tobbi, c: '#cbd5e1', n: 'Többi partner' }] : []);
    for(const e of elemek){ const h = ossz ? e.v / ossz * K : 0; iv.push(`<circle r="${R}" cx="21" cy="21" stroke="${e.c}" stroke-dasharray="${h.toFixed(2)} ${(K - h).toFixed(2)}" stroke-dashoffset="${(-poz).toFixed(2)}"><title>${esc(e.n)}: ${Math.round(e.v / (ossz || 1) * 100)}%</title></circle>`); poz += h; }
    const pc = v => Math.round(v / (ossz || 1) * 100);
    return { svg: `<svg viewBox="0 0 42 42" class="pzp-kor" role="img" aria-label="Megoszlás partnerenként"><g fill="none" stroke-width="6.5" transform="rotate(-90 21 21)">${iv.join('')}</g></svg>`,
        jel: elemek.map(e => `<span><i style="background:${e.c}"></i>${esc(pzNevRovid(e.n))}<b>${pc(e.v)}%</b></span>`).join('') };
}
// az időszak tételeiben előforduló kategóriák (a választott mindig benne marad)
function pzPtKatok(hok){
    const m = new Map(); for(const h of hok) for(const t of (pzTranz[h] || [])){ if(!t || t.t === 'atu' || t.kh) continue; const k = t.k || 'Nincs kategória'; m.set(k, (m.get(k) || 0) + 1); }
    if(pzPtKat && !m.has(pzPtKat)) m.set(pzPtKat, 0);
    return [...m.keys()].sort((a, b) => a.localeCompare(b, 'hu'));
}
async function renderPzPartner(){
    const host = document.getElementById('pzPartner'); if(!host) return;
    await Promise.all([pzLoadTorzs(), pzLoadKat()]).catch(() => null);
    const hok = pzPtHok();
    pzpHokToltese(hok, () => { if(pzView === 'partner') renderPzPartner(); });
    const { l, osszDb, nevesDb, bev, ki, nincsO } = pzPtAdat(hok);
    const netto = bev + ki, tarcak = pzTorzsGet().penztarca || [];
    const q = pzNorm(pzPtQ.trim());
    let lista = q ? l.filter(x => pzNorm(x.n + ' ' + pzNevRovid(x.n) + ' ' + x.k1).includes(q)) : l.slice();
    lista.sort(pzPtRend === 'db' ? (a, b) => b.db - a.db || Math.abs(b.o) - Math.abs(a.o) : pzPtRend === 'nev' ? (a, b) => pzNevRovid(a.n).localeCompare(pzNevRovid(b.n), 'hu') : (a, b) => Math.abs(b.o) - Math.abs(a.o));
    const top = l.slice().sort((a, b) => Math.abs(b.o) - Math.abs(a.o)).slice(0, 5), mx = Math.max(1, ...top.map(x => Math.abs(x.o)));
    const osszAbs = l.reduce((a, x) => a + Math.abs(x.o), 0), kor = pzPtKor(top.slice(0, 4), osszAbs);
    const toltes = hok.some(h => !pzTranz[h]);
    const lep = pzPtIdo === 'ho' || pzPtIdo === 'ev';
    const seg = (attr, l2, akt) => `<div class="pz-seg2 pzp-seg">${l2.map(([v, c]) => `<button type="button" data-${attr}="${v}"${akt === v ? ' class="on"' : ''}>${c}</button>`).join('')}</div>`;
    const sorHtml = x => `<button type="button" class="pzp-sor" data-pzptprof="${esc(x.n)}">${pzSzolgAv(x.n, 'pz-ikon')}<span class="n"><b>${esc(pzNevRovid(x.n))}</b><small>${x.db} tétel${x.k1 ? ' · ' + esc(x.k1) : ''}</small></span>
        <span class="db">${x.db}</span><span class="kat">${x.k1 ? `<i class="pzp-kpt" style="background:${(typeof PZ_SZIN_EROS !== 'undefined' && PZ_SZIN_EROS[pzIkon(x.k1).c]) || '#94a3b8'}"></i>${esc(x.k1)}` : '—'}</span>
        <b class="o${x.o > 0 ? ' bev' : ''}">${pzpFt(x.o)}</b></button>`;
    host.innerHTML = `<div class="pu pzp">
        <div class="pzp-fej">
            <input type="search" class="pzp-q pzp-fq" id="pzPtQ" placeholder="Partner keresése…" value="${esc(pzPtQ)}" aria-label="Partner keresése">
            ${seg('pzptido', [['ho', 'Hónap'], ['ev', 'Év'], ['12', '12 hónap']], pzPtIdo)}
            <div class="pzp-lep">${lep ? '<button type="button" data-pzptlep="-1" aria-label="Előző">‹</button>' : ''}<b>${esc(pzPtIdoCim())}</b>${lep ? '<button type="button" data-pzptlep="1" aria-label="Következő">›</button>' : ''}</div>
            ${pzSzGombHtml('pzPtSzGomb', pzPtSzDb())}
        </div>
        <section class="pu-k pzp-fo">
            <div class="pzp-osszeg"><b class="pzp-nagy${netto > 0 ? ' bev' : ''}">${pzpFt(netto)}</b>
                <div class="pzp-bk"><span class="bev">● ${pzpFt(bev)}</span><span class="ki">● ${pzpFt(ki)}</span></div>
                <small>${osszDb ? `a tételek ${Math.round(nevesDb / osszDb * 100)}%-ánál ismert a partner · ${osszDb} tétel` : toltes ? 'Tételek betöltése…' : 'Ebben az időszakban nincs tétel.'}</small></div>
            ${top.length ? `<div class="pzp-graf"><div class="pzp-korw">${kor.svg}<div class="pzp-jel">${kor.jel}</div></div>
                <div class="pzp-top">${top.map(x => `<button type="button" class="pzp-t" data-pzptprof="${esc(x.n)}">${pzSzolgAv(x.n, 'kicsi')}<span class="n">${esc(pzNevRovid(x.n))}</span><b class="${x.o > 0 ? 'bev' : ''}">${pzpFt(x.o)}</b>
                    <i class="sav"><i style="width:${Math.max(2, Math.abs(x.o) / mx * 100).toFixed(1)}%;background:${x.o > 0 ? '#16a34a' : '#ef4444'}"></i></i></button>`).join('')}</div></div>` : ''}
        </section>
        <section class="pu-k pzp-tabla">
            <div class="pzp-sor pzp-th"><span></span><span class="n">Partner <em>${lista.length}</em></span><span class="db">Tételek</span><span class="kat">Kategória</span><span class="o">Összeg</span></div>
            ${lista.length ? lista.slice(0, pzPtLap).map(sorHtml).join('') : `<p class="pu-ures">${q ? 'Nincs találat.' : toltes ? 'Tételek betöltése…' : 'Ebben az időszakban nincs partnerhez kötött tétel.'}</p>`}
            ${!q && osszDb > nevesDb ? `<div class="pzp-sor pzp-nincs"><span></span><span class="n"><b>Partner nélküli tételek</b><small>${osszDb - nevesDb} tétel · nincs megjegyzés / partnernév</small></span><span class="db">${osszDb - nevesDb}</span><span class="kat">—</span><b class="o${nincsO > 0 ? ' bev' : ''}">${pzpFt(nincsO)}</b></div>` : ''}
            ${lista.length > pzPtLap ? `<button type="button" class="pu-l pzp-tobb" data-pzpttobb>További ${Math.min(60, lista.length - pzPtLap)} partner (még ${lista.length - pzPtLap})</button>` : ''}
        </section></div>`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('#pzPartner, [data-pzptido], [data-pzptlep]')) return;   // a fejlécbe áthelyezett vezérlők is
    let b;
    if((b = e.target.closest('[data-pzptido]'))){ pzPtIdo = b.dataset.pzptido; pzPtLap = 60; renderPzPartner(); return; }
    if((b = e.target.closest('[data-pzpttip]'))){ pzPtTip = b.dataset.pzpttip; pzPtLap = 60; renderPzPartner(); return; }
    if((b = e.target.closest('[data-pzptlep]'))){ const d = +b.dataset.pzptlep;
        if(pzPtIdo === 'ev'){ const uj = pzPtEv + d; if(uj <= +pzMaHo().slice(0, 4)) pzPtEv = uj; }
        else { const uj = pzHoLep(pzPtHo, d); if(uj <= pzMaHo()) pzPtHo = uj; }
        pzPtLap = 60; renderPzPartner(); return; }
    if(e.target.closest('[data-pzpttobb]')){ pzPtLap += 60; renderPzPartner(); return; }
    if((b = e.target.closest('[data-pzptprof]'))){ pzPartnerProfil(b.dataset.pzptprof); }
});
document.addEventListener('change', e => {
    if(e.target.id === 'pzPtTarca'){ pzPtTarca = e.target.value; renderPzPartner(); }
    else if(e.target.id === 'pzPtKat'){ pzPtKat = e.target.value; pzPtLap = 60; renderPzPartner(); }
    else if(e.target.id === 'pzPtRend'){ pzPtRend = e.target.value; renderPzPartner(); }
});
let pzPtQIdo = 0;
document.addEventListener('input', e => {
    if(e.target.id !== 'pzPtQ') return;
    pzPtQ = e.target.value; clearTimeout(pzPtQIdo);
    pzPtQIdo = setTimeout(async () => { const pos = e.target.selectionStart; await renderPzPartner(); const i = document.getElementById('pzPtQ'); if(i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(_){} } }, 160);
});

// ---------- Pénztárcák ----------
let pzTcIdo = '1h';
const PZ_TC_IDO = [['7n', '7 nap'], ['1h', '1 hónap'], ['1e', '1 év'], ['max', 'Max']];
const PZ_TC_SZIN = ['#16a34a', '#3566cc', '#f59e0b', '#db2777', '#0891b2', '#7c3aed', '#64748b'];
const pzTcNap = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
// a vizsgált napok és a betöltendő hónapok
function pzTcIdoszak(){
    const ma = new Date(); ma.setHours(12, 0, 0, 0);
    const napok = pzTcIdo === '7n' ? 7 : pzTcIdo === '1h' ? 30 : pzTcIdo === '1e' ? 365 : 730;
    const kezd = new Date(ma); kezd.setDate(kezd.getDate() - napok);
    const hok = []; for(let h = pzTcNap(kezd).slice(0, 7); h <= pzMaHo(); h = pzHoLep(h, 1)) hok.push(h);
    return { ma, kezd, napok, hok };
}
// egy tétel hatása tárcánként (mint pzTarcaHat)
function pzTcHatas(t, add){
    const o = t.o || 0;
    if(t.t === 'atu'){ if(t.p) add(t.p, -o); if(t.p2) add(t.p2, o); return; }
    if(t.p) add(t.p, t.t === 'bev' ? o : -o);
}
// napi egyenlegek: a mai egyenlegből visszafelé, a tételek hatását levonva
function pzTcTortenet(){
    const { ma, kezd, napok, hok } = pzTcIdoszak(), tarcak = pzTorzsGet().penztarca || [];
    const ids = new Set(tarcak.map(w => w.id)), napiHatas = new Map();
    let maxOnly = null;
    for(const h of hok) for(const t of (pzTranz[h] || [])){
        if(!t || !t.d) continue; const d = String(t.d).slice(0, 10); if(d <= pzTcNap(kezd)) continue;
        if(pzTcIdo === 'max' && (!maxOnly || d < maxOnly)) maxOnly = d;
        let m = napiHatas.get(d); if(!m){ m = new Map(); napiHatas.set(d, m); }
        pzTcHatas(t, (id, v) => { if(ids.has(id)) m.set(id, (m.get(id) || 0) + v); });
    }
    // max: az első tételes naptól
    let elsoNap = new Date(kezd);
    if(pzTcIdo === 'max' && maxOnly){ elsoNap = new Date(maxOnly + 'T12:00:00'); elsoNap.setDate(elsoNap.getDate() - 1); }
    const egyenleg = new Map(tarcak.map(w => [w.id, w.o || 0]));
    const pontok = [];   // [nap, összesen, Map(id → egyenleg)]
    for(let d = new Date(ma); d >= elsoNap; d.setDate(d.getDate() - 1)){
        const k = pzTcNap(d);
        pontok.push([k, [...egyenleg.values()].reduce((a, v) => a + v, 0), new Map(egyenleg)]);
        const m = napiHatas.get(k); if(m) for(const [id, v] of m) egyenleg.set(id, egyenleg.get(id) - v);
    }
    return { pontok: pontok.reverse(), napok };
}
function pzTcGrafSvg(pontok){
    if(pontok.length < 2) return '<p class="pu-ures">Még nincs elég adat a grafikonhoz.</p>';
    const tel = innerWidth <= 760, W = tel ? 400 : 760, H = tel ? 210 : 230, P = { l: tel ? 44 : 52, r: 10, t: 12, b: 28 };   // telefonon kisebb vászon, hogy a feliratok olvashatók legyenek
    const vs = pontok.map(p => p[1]), mn0 = Math.min(...vs), mx0 = Math.max(...vs), pad = (mx0 - mn0) * .12 || Math.abs(mx0) * .05 || 1;
    const mn = mn0 - pad, mx = mx0 + pad;
    const X = i => P.l + i / (pontok.length - 1) * (W - P.l - P.r), Y = v => P.t + (1 - (v - mn) / (mx - mn)) * (H - P.t - P.b);
    const vonal = pontok.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
    const ter = `${vonal} L${X(pontok.length - 1).toFixed(1)},${H - P.b} L${P.l},${H - P.b} Z`;
    const racs = [0, .5, 1].map(f => { const v = mx - f * (mx - mn), y = Y(v); return `<line x1="${P.l}" x2="${W - P.r}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="r"/><text x="${P.l - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${pzpRovidSzam(v)}</text>`; }).join('');
    const n = pontok.length, cimkeDb = Math.min(tel ? 4 : 6, n), cimkek = Array.from({ length: cimkeDb }, (_, j) => Math.round(j * (n - 1) / (cimkeDb - 1)));
    const cim = k => { const [y, m, d] = k.split('-').map(Number); return n > 120 ? `${PZP_HO_ROV[m - 1]}${m === 1 ? ' ' + y : ''}` : `${PZP_HO_ROV[m - 1]} ${d}.`; };
    const jel = cimkek.map((i, j) => `<text x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="${j === 0 ? 'start' : j === cimkek.length - 1 ? 'end' : 'middle'}"${j === cimkek.length - 1 ? ' class="b"' : ''}>${cim(pontok[i][0])}</text>`).join('');
    const pt = pontok.map((p, i) => `<rect x="${(X(i) - (W - P.l - P.r) / n / 2).toFixed(1)}" y="${P.t}" width="${((W - P.l - P.r) / n).toFixed(2)}" height="${H - P.t - P.b}" fill="transparent"><title>${p[0].replace(/-/g, '. ')}.: ${pzpFtM(p[1])}</title></rect>`).join('');
    return `<svg class="pzt-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="A tárcák együttes egyenlege">
        <defs><linearGradient id="pztG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#16a34a" stop-opacity=".18"/><stop offset="1" stop-color="#16a34a" stop-opacity="0"/></linearGradient></defs>
        ${racs}<path d="${ter}" fill="url(#pztG)"/><path d="${vonal}" class="v"/>${jel}${pt}</svg>`;
}
function renderPzTarcaOldal(){
    const host = document.getElementById('pzTorzs'); if(!host) return;
    const tarcak = pzTorzsGet().penztarca || [], { hok } = pzTcIdoszak();
    pzpHokToltese(hok, () => { if(pzView === 'nyilv' && pzNyilv === 'tarca') renderPzTarcaOldal(); });
    const { pontok } = pzTcTortenet(), elso = pontok[0], ossz = pzTarcaOssz();
    const valt = elso ? ossz - elso[1] : 0, toltes = hok.some(h => !pzTranz[h]);
    const poz = tarcak.filter(w => (w.o || 0) > 0), pozOssz = poz.reduce((a, w) => a + w.o, 0) || 1;
    const szin = i => PZ_TC_SZIN[i % PZ_TC_SZIN.length];
    const sorrend = tarcak.map((w, i) => ({ w, i, c: szin(i) })).sort((a, b) => (b.w.o || 0) - (a.w.o || 0));
    const pc = v => { const p = v / pozOssz * 100; return p >= 10 ? Math.round(p) + '%' : p.toFixed(1).replace('.', ',') + '%'; };
    const regi = w => !w.egy || Date.now() - new Date(w.egy).getTime() > PZ_EGY_NAP * 864e5;
    const idoCim = (PZ_TC_IDO.find(x => x[0] === pzTcIdo) || [, ''])[1];
    host.innerHTML = `<div class="pu pzt">
        <div class="pzt-felso">
            <section class="pu-k pzt-graf">
                <div class="pzt-gfej"><div><span class="pzt-c">Tárcák összesen · ${pzTcIdo === 'max' ? 'teljes időszak' : 'elmúlt ' + idoCim}</span>
                    <b class="pzt-nagy${ossz < 0 ? ' neg' : ''}">${pzpFtM(ossz)}</b>
                    ${elso ? `<span class="pzt-valt ${valt >= 0 ? 'fel' : 'le'}">${valt >= 0 ? '↑' : '↓'} ${pzFt(Math.abs(Math.round(valt)))} Ft</span>` : ''}</div>
                    <div class="pz-seg2 pzp-seg">${PZ_TC_IDO.map(([v, c]) => `<button type="button" data-pztcido="${v}"${pzTcIdo === v ? ' class="on"' : ''}>${c}</button>`).join('')}</div></div>
                ${tarcak.length ? pzTcGrafSvg(pontok) : '<p class="pu-ures">Még nincs tárcád.</p>'}
                ${toltes ? '<p class="pzt-tolt">Korábbi tételek betöltése…</p>' : ''}
            </section>
            <section class="pu-k pzt-megosz"><h3>Megoszlás</h3>
                ${poz.length ? `<div class="pzt-sav">${sorrend.filter(x => (x.w.o || 0) > 0).map(x => `<i style="flex-grow:${x.w.o};background:${x.c}" title="${esc(x.w.n || '—')}: ${pc(x.w.o)}"></i>`).join('')}</div>` : ''}
                <div class="pzt-ml">${sorrend.map(x => `<div class="pzt-m"><i class="pt" style="background:${(x.w.o || 0) > 0 ? x.c : '#cbd5e1'}"></i>${pzTarcaLogo(x.w, 'kicsi') || puIk(x.w.ikon || pzTarcaTip(x.w.tipus)[2])}<span>${esc(x.w.n || '—')}</span><b>${(x.w.o || 0) > 0 ? pc(x.w.o) : '—'}</b></div>`).join('') || '<p class="pu-ures">Még nincs tárcád.</p>'}</div>
            </section>
        </div>
        <section class="pu-k pzt-lista">
            <div class="pzt-sor pzt-th"><span class="n">Tárcák</span><span class="tip">Típus</span><span class="vl">Változás · ${esc(idoCim)}</span><b class="o">${pzpFtM(ossz)}</b><span class="g">
                ${tarcak.length ? '<button type="button" class="pu-l" data-pzegyeztet>Egyeztetés</button>' : ''}<button type="button" class="pu-l" id="pzTarcaUj2">+ Tárca</button></span></div>
            ${sorrend.map(({ w, i }) => { const v = elso ? (w.o || 0) - (elso[2].get(w.id) || 0) : 0;
                return `<div class="pzt-sor">
                <button type="button" class="n" data-putetel="${esc(w.id)}" title="${esc(w.n || '—')} – tételek">${pzTarcaLogo(w, 'pz-ikon') || puIk(w.ikon || pzTarcaTip(w.tipus)[2])}<span><b>${esc(w.n || '—')}</b><small class="${regi(w) ? 'pu-figy' : ''}">${esc(pzEgySzo(w))}</small></span></button>
                <span class="tip">${esc(pzTarcaTip(w.tipus)[1])}</span>
                <span class="vl ${v > 0 ? 'fel' : v < 0 ? 'le' : ''}">${v ? `${v > 0 ? '↑' : '↓'} ${pzFt(Math.abs(Math.round(v)))} Ft` : '—'}</span>
                <b class="o${(w.o || 0) < 0 ? ' neg' : ''}">${pzpFtM(w.o || 0)}</b>
                <span class="g"><button type="button" class="pu-l" data-putetel="${esc(w.id)}">Tételek</button><button type="button" class="pu-l" data-pztarca="${i}">Szerkesztés</button></span></div>`; }).join('')
              || '<p class="pu-ures">Még nincs tárcád. Vedd fel a bankszámládat vagy a készpénzt, és az egyenleg a tételekből magától mozog.</p>'}
        </section></div>`;
}
document.addEventListener('click', e => {
    const b = e.target.closest('[data-pztcido]'); if(!b) return;
    pzTcIdo = b.dataset.pztcido; renderPzTarcaOldal();
});

// ---------- Szűrő panel (mint a Tranzakcióknál) ----------
const pzPtSzDb = () => (pzPtIdo === 'tolig' ? 1 : 0) + (pzPtTip !== 'mind' ? 1 : 0) + (pzPtKat ? 1 : 0) + (pzPtTarca ? 1 : 0) + (pzPtRend !== 'ossz' ? 1 : 0);
function pzPtSzHtml(){
    const tarcak = pzTorzsGet().penztarca || [], katok = pzPtKatok(pzPtHok());
    const katSzin = k => { const x = pzKatOf('ki', k) || pzKatOf('bev', k); return x ? (PZ_SZIN_EROS[x.c] || '') : ''; };
    return pzSzPanelHtml('pzpt', [
        ['Időszak', 'ido', [['ho', 'Hónap'], ['ev', 'Év'], ['12', '12 hónap'], ['tolig', 'Tól–ig']].map(([v, n]) => [v, n, pzPtIdo === v]), pzPtIdo === 'tolig' ? pzTartMezok('pzpt', pzPtTol, pzPtIg) : ''],
        ['Típus', 'tip', [['mind', 'Összes', pzPtTip === 'mind'], ['ki', 'Kiadás', pzPtTip === 'ki'], ['bev', 'Bevétel', pzPtTip === 'bev']]],
        tarcak.length ? ['Tárca', 'tarca', [['', 'Összes', !pzPtTarca], ...tarcak.map(w => [w.id, w.n || '—', pzPtTarca === w.id])]] : null,
        katok.length ? ['Kategória', 'kat', [['', 'Mind', !pzPtKat], ...katok.map(k => [k, k, pzPtKat === k, katSzin(k)])]] : null,
        ['Rendezés', 'rend', [['ossz', 'Legnagyobb összeg', pzPtRend === 'ossz'], ['db', 'Legtöbb tétel', pzPtRend === 'db'], ['nev', 'Név szerint', pzPtRend === 'nev']]]
    ], pzPtSzDb(), 'Kész');
}
document.addEventListener('click', e => {
    const g = e.target.closest && e.target.closest('#pzPtSzGomb');
    if(g){ e.preventDefault(); pzPopNyit(g, 'pz-pop-sz-pt', pzPtSzHtml); return; }
    if(!pzPopEl || !pzPopEl.contains(e.target)) return;
    const c = e.target.closest('[data-pzptc]');
    if(c){ const k = c.dataset.pzptc, v = c.dataset.v;
        if(k === 'ido') pzPtIdo = v; else if(k === 'tip') pzPtTip = v; else if(k === 'tarca') pzPtTarca = v; else if(k === 'kat') pzPtKat = v; else if(k === 'rend') pzPtRend = v;
        pzPtLap = 60; renderPzPartner().then(pzPopRajz); return; }
    if(e.target.closest('[data-pzpttor]')){ if(pzPtIdo === 'tolig') pzPtIdo = 'ho'; pzPtTip = 'mind'; pzPtTarca = ''; pzPtKat = ''; pzPtRend = 'ossz'; renderPzPartner().then(pzPopRajz); }
});
document.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.pzptd; if(!k || !/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
    if(k === 'tol') pzPtTol = e.target.value; else pzPtIg = e.target.value;
    if(pzPtTol > pzPtIg){ if(k === 'tol') pzPtIg = pzPtTol; else pzPtTol = pzPtIg; }
    pzPtLap = 60; renderPzPartner().then(pzPopRajz);
});
