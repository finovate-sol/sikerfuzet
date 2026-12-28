// ===== Pénzügyek · Áttekintés: összefoglaló kártyák a lap tetején =====
// Vagyon (napi vonal), Cash-flow (heti oszlopok), Kiadások (kör + top kategóriák), Bevétel (halmozott vonal az előző
// hónaphoz mérve), Partnerek (legnagyobb be- és kifizetők), Ütemezett (a hónap naptára a fix tételekkel).
// Mindegyiken „További” gomb visz a részletes oldalra. A meglévő Áttekintés-blokkok alattuk maradnak.
const pzAkNap = (ho, d) => `${ho}-${String(d).padStart(2, '0')}`;
const pzAkHoNapok = ho => { const [e, m] = ho.split('-').map(Number); return new Date(e, m, 0).getDate(); };
function pzAkVonal(sorok, { W = 520, H = 190, mn = null, mx = null, cimkek = [], ma = -1, n }){
    // sorok: [{ v:[...], c:szín, ter:bool, szagg:bool }]; a null értékek kimaradnak
    const P = { l: 44, r: 8, t: 10, b: 24 }, mind = sorok.flatMap(s => s.v.filter(v => v != null));
    if(!mind.length) return '<p class="pu-ures">Még nincs adat.</p>';
    let lo = mn ?? Math.min(...mind), hi = mx ?? Math.max(...mind); if(hi === lo){ hi += Math.abs(hi) * .05 || 1; lo -= Math.abs(lo) * .05 || 1; }
    const pad = mn == null ? (hi - lo) * .1 : 0; lo -= pad; hi += pad * (mx == null ? 1 : 0);
    const X = i => P.l + i / Math.max(1, n - 1) * (W - P.l - P.r), Y = v => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
    const racs = [0, .5, 1].map(f => { const v = hi - f * (hi - lo), y = Y(v); return `<line x1="${P.l}" x2="${W - P.r}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="r"/><text x="${P.l - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end">${pzpRovidSzam(v)}</text>`; }).join('');
    const ut = s => { let d = '', be = false; s.v.forEach((v, i) => { if(v == null){ be = false; return; } d += `${be ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)} `; be = true; }); return d; };
    const vonalak = sorok.map((s, j) => { const d = ut(s); if(!d) return '';
        const utolso = s.v.reduce((a, v, i) => v != null ? i : a, 0), elso = s.v.findIndex(v => v != null);
        return (s.ter ? `<path d="${d} L${X(utolso).toFixed(1)},${H - P.b} L${X(elso).toFixed(1)},${H - P.b} Z" fill="url(#pzAkG${j})"/><defs><linearGradient id="pzAkG${j}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.c}" stop-opacity=".18"/><stop offset="1" stop-color="${s.c}" stop-opacity="0"/></linearGradient></defs>` : '')
            + `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"${s.szagg ? ' stroke-dasharray="3 4"' : ''}/>`; }).join('');
    const jel = cimkek.map(([i, c]) => `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${c}</text>`).join('');
    const maJel = ma >= 0 && sorok[0].v[ma] != null ? `<circle cx="${X(ma).toFixed(1)}" cy="${Y(sorok[0].v[ma]).toFixed(1)}" r="3.5" fill="${sorok[0].c}"/><text x="${X(ma).toFixed(1)}" y="${(Y(sorok[0].v[ma]) + 18).toFixed(1)}" text-anchor="middle" class="b">Ma</text>` : '';
    return `<svg class="pzak-svg" viewBox="0 0 ${W} ${H}" role="img">${racs}${vonalak}${jel}${maJel}</svg>`;
}
function pzAkHtml(ho){
    const ma = pzMaHo(), maNap = new Date().getDate(), napok = pzAkHoNapok(ho), elozo = pzHoLep(ho, -1);
    const kesobbi = []; for(let h = pzHoLep(ho, 1); h <= ma; h = pzHoLep(h, 1)) kesobbi.push(h);
    pzpHokToltese(kesobbi, () => { if(pzView === 'attek') renderPzAttek(); });
    const lista = (pzTranz[ho] || []).filter(t => t && !t.kh), listaE = (pzTranz[elozo] || []).filter(t => t && !t.kh);
    const be = lista.filter(t => t.t === 'bev').reduce((a, t) => a + (t.o || 0), 0), ki = lista.filter(t => t.t === 'ki').reduce((a, t) => a + (t.o || 0), 0);
    const beE = listaE.filter(t => t.t === 'bev').reduce((a, t) => a + (t.o || 0), 0), kiE = listaE.filter(t => t.t === 'ki').reduce((a, t) => a + (t.o || 0), 0);
    const hoCim = ho === ma ? 'Ez a hónap' : pzHoNev(ho);
    const elt = (a, b, rosszHaNo) => { if(!b) return ''; const p = Math.round((a - b) / b * 100), rossz = rosszHaNo ? p > 0 : p < 0;
        return `<span class="pzak-elt ${p === 0 ? '' : rossz ? 'le' : 'fel'}">${p > 0 ? '↑' : p < 0 ? '↓' : '='} ${Math.abs(p)}%</span> <span class="pzak-sz">vs. előző hónap</span>`; };
    const kartya = (cim, ide, tartalom, cls = '') => `<section class="pu-k pzak-k ${cls}"><div class="pzak-fej"><h3>${cim} <span>${esc(hoCim)}</span></h3><button type="button" class="pzak-tovabb" data-pzaktov="${ide}">További ›</button></div>${tartalom}</section>`;
    const pm = (b, k) => `<div class="pzak-pm"><span class="bev"><i>+</i>${pzFt(Math.round(b))} Ft</span><span class="ki"><i>−</i>${pzFt(Math.round(k))} Ft</span></div>`;

    // 1. Vagyon: a mai nettó vagyonból visszafelé, a tárcákat érintő tételek hatását levonva
    const hatas = new Map(); let teljes = true;
    for(const h of [ho, ...kesobbi]){ if(!pzTranz[h]){ teljes = false; continue; } for(const t of pzTranz[h]){ if(!t || t.t === 'atu' || !t.p || !t.d) continue; const d = String(t.d).slice(0, 10); hatas.set(d, (hatas.get(d) || 0) + (t.t === 'bev' ? 1 : -1) * (t.o || 0)); } }
    const nettoMa = pzNetto(), osszHatasUtana = d => [...hatas].filter(([k]) => k > d).reduce((a, [, v]) => a + v, 0);
    const vagyV = Array.from({ length: napok }, (_, i) => { const d = pzAkNap(ho, i + 1); return ho === ma && i + 1 > maNap ? null : nettoMa - osszHatasUtana(d); });
    const vagyVeg = vagyV.filter(v => v != null).pop() ?? nettoMa, vagyKezd = nettoMa - osszHatasUtana(pzAkNap(elozo, pzAkHoNapok(elozo))), vagyValt = vagyVeg - vagyKezd;
    const napCimkek = [1, 8, 15, 22, 29].filter(d => d <= napok).map(d => [d - 1, String(d)]);
    const k1 = kartya('Vagyon', 'vagyon', `<b class="pzak-nagy">${pzpFtM(vagyVeg)}</b><span class="pzak-elt ${vagyValt >= 0 ? 'fel' : 'le'}">${vagyValt >= 0 ? '↑' : '↓'} ${pzFt(Math.abs(Math.round(vagyValt)))} Ft</span>
        ${teljes ? pzAkVonal([{ v: vagyV, c: '#16a34a', ter: true }], { n: napok, cimkek: napCimkek }) : '<p class="pu-ures">Betöltés…</p>'}`);

    // 2. Cash-flow: heti oszlopok
    const hetek = []; for(let d = 1; d <= napok; d += 7) hetek.push([d, Math.min(napok, d + 6)]);
    const het = hetek.map(([a, b]) => { const l = lista.filter(t => { const n = +String(t.d).slice(8, 10); return n >= a && n <= b; });
        return { a, b, be: l.filter(t => t.t === 'bev').reduce((s, t) => s + (t.o || 0), 0), ki: l.filter(t => t.t === 'ki').reduce((s, t) => s + (t.o || 0), 0) }; });
    const hMax = Math.max(1, ...het.flatMap(x => [x.be, x.ki])), hoR = PZP_HO_ROV[+ho.slice(5, 7) - 1];
    const k2 = kartya('Cash-flow', 'kimut', `<b class="pzak-nagy${be - ki < 0 ? ' neg' : ''}">${pzpFt(be - ki)}</b>${pm(be, ki)}
        <div class="pzak-oszl">${het.map(x => { const most = ho === ma && maNap >= x.a && maNap <= x.b;
            return `<div class="pzak-ho${most ? ' on' : ''}" title="Bevétel ${pzFt(Math.round(x.be))} Ft · Kiadás ${pzFt(Math.round(x.ki))} Ft"><div class="pzak-par"><i class="bev" style="height:${(x.be / hMax * 100).toFixed(1)}%"></i><i class="ki" style="height:${(x.ki / hMax * 100).toFixed(1)}%"></i></div><em>${hoR} ${x.a}–${x.b}.</em></div>`; }).join('')}</div>
        <div class="pzak-jel"><span><i class="bev"></i>Bevétel</span><span><i class="ki"></i>Kiadás</span></div>`);

    // 3. Kiadások: kör + top 4 kategória
    const kat = new Map(); for(const t of lista) if(t.t === 'ki') kat.set(t.k || 'Egyéb', (kat.get(t.k || 'Egyéb') || 0) + (t.o || 0));
    const katL = [...kat].sort((a, b) => b[1] - a[1]), R = 15.9, K = 2 * Math.PI * R; let poz = 0; const hasz = new Set();
    const szin = n => { let c = pzIkon(n).c; if(hasz.has(c)) c = Object.keys(PZ_SZIN_EROS).find(x => !hasz.has(x) && x !== 'szurke') || c; hasz.add(c); return PZ_SZIN_EROS[c] || '#94a3b8'; };
    const szel = katL.slice(0, 7).map(([n, v]) => ({ n, v, c: szin(n) })).concat(katL.length > 7 ? [{ n: 'Többi', v: katL.slice(7).reduce((a, x) => a + x[1], 0), c: '#cbd5e1' }] : []);
    const kor = szel.map(e => { const h = ki ? e.v / ki * K : 0, s = `<circle r="${R}" cx="21" cy="21" stroke="${e.c}" stroke-dasharray="${h.toFixed(2)} ${(K - h).toFixed(2)}" stroke-dashoffset="${(-poz).toFixed(2)}"><title>${esc(e.n)}</title></circle>`; poz += h; return s; }).join('');
    const k3 = kartya('Kiadások', 'kimutki', `<b class="pzak-nagy">${pzFt(Math.round(ki))} Ft</b><div>${elt(ki, kiE, true)}</div>
        ${szel.length ? `<div class="pzak-kor"><svg viewBox="0 0 42 42"><g fill="none" stroke-width="7" transform="rotate(-90 21 21)">${kor}</g></svg>
            <div class="pzak-kl">${szel.slice(0, 4).map(e => `<button type="button" data-pzakkat="${esc(e.n)}"><i style="background:${e.c}"></i><span>${esc(e.n)}</span><b>${pzFt(Math.round(e.v))} Ft</b></button>`).join('')}</div></div>` : '<p class="pu-ures">Ebben a hónapban még nincs kiadás.</p>'}`);

    // 4. Bevétel: halmozott vonal, szürkén az előző hónap
    const halm = (l, n, vag) => { let s = 0; return Array.from({ length: n }, (_, i) => { if(vag != null && i + 1 > vag) return null; s += l.filter(t => t.t === 'bev' && +String(t.d).slice(8, 10) === i + 1).reduce((a, t) => a + (t.o || 0), 0); return s; }); };
    const beV = halm(lista, napok, ho === ma ? maNap : null), beEV = halm(listaE, napok);
    const k4 = kartya('Bevétel', 'kimutbev', `<b class="pzak-nagy">${pzFt(Math.round(be))} Ft</b><div>${elt(be, beE, false)}</div>
        ${pzAkVonal([{ v: beV, c: '#16a34a', ter: true }, { v: beEV, c: '#cbd5e1' }], { n: napok, mn: 0, cimkek: napCimkek, ma: ho === ma ? maNap - 1 : -1 })}`);

    // 5. Partnerek: legnagyobb befizetők és kifizetések
    const par = new Map(); for(const t of lista){ if(t.t === 'atu' || !t.m || !pzSzolgNevOk(t.m)) continue; const s = pzKmSzolgKulcs(t); if(!s) continue; const x = par.get(s.k) || { n: s.n, o: 0 }; x.o += (t.t === 'bev' ? 1 : -1) * (t.o || 0); par.set(s.k, x); }
    const pl = [...par.values()], fel = pl.filter(x => x.o > 0).sort((a, b) => b.o - a.o).slice(0, 3), le = pl.filter(x => x.o < 0).sort((a, b) => a.o - b.o).slice(0, 3);
    const pMax = Math.max(1, ...[...fel, ...le].map(x => Math.abs(x.o)));
    const psor = x => `<button type="button" class="pzak-p" data-pzptprof="${esc(x.n)}">${pzSzolgAv(x.n, 'kicsi')}<span>${esc(pzNevRovid(x.n))}</span><b class="${x.o > 0 ? 'bev' : 'ki'}">${pzpFt(x.o)}</b><i class="sav"><i style="width:${Math.max(3, Math.abs(x.o) / pMax * 100).toFixed(1)}%" class="${x.o > 0 ? 'bev' : 'ki'}"></i></i></button>`;
    const k5 = kartya('Partnerek', 'partner', `<b class="pzak-nagy${be - ki < 0 ? ' neg' : ''}">${pzpFt(be - ki)}</b>${pm(be, ki)}
        <div class="pzak-pk">${fel.length ? `<div><small>Bejött</small>${fel.map(psor).join('')}</div>` : ''}${le.length ? `<div><small>Kiment</small>${le.map(psor).join('')}</div>` : ''}${!fel.length && !le.length ? '<p class="pu-ures">Nincs partnerhez kötött tétel.</p>' : ''}</div>`);

    // 6. Ütemezett: a hónap naptára, a napokon a fix tételek (előfizetések, törlesztők)
    const fix = pzFixek(ho), [ev, hoSz] = ho.split('-').map(Number), elsoHet = (new Date(ev, hoSz - 1, 1).getDay() + 6) % 7;
    const napra = new Map(); for(const x of fix){ const d = Math.min(napok, x.nap || 1); (napra.get(d) || napra.set(d, []).get(d)).push(x); }
    const cellak = Array.from({ length: elsoHet }, () => '<span></span>').concat(Array.from({ length: napok }, (_, i) => { const l = napra.get(i + 1) || [], mai = ho === ma && i + 1 === maNap;
        return `<span class="${mai ? 'ma ' : ''}${l.length ? 'van' : ''}"${l.length ? ` title="${esc(l.map(x => `${x.n}: ${pzFt(x.o || 0)} Ft`).join('\n'))}"` : ''}>${i + 1}${l.length ? `<i>${l.length > 1 ? l.length : ''}</i>` : ''}</span>`; })).join('');
    const kovetkezo = fix.filter(x => !pzFixMegvan(x, ho)).sort((a, b) => (a.nap || 1) - (b.nap || 1)).slice(0, 3);
    const k6 = kartya('Ütemezett', 'elofiz', fix.length ? `<div class="pzak-nt">${['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'].map(n => `<b>${n}</b>`).join('')}${cellak}</div>
        ${kovetkezo.length ? `<div class="pzak-kov">${kovetkezo.map(x => `<span><b>${hoR} ${Math.min(napok, x.nap || 1)}.</b>${esc(x.n)}<em>${pzFt(Math.round(x.o || 0))} Ft</em></span>`).join('')}</div>` : '<p class="pzak-sz">Ebben a hónapban minden fix tétel megvan.</p>'}`
        : '<p class="pu-ures">Még nincsenek ismétlődő tételek. Az előfizetéseid és törlesztőid itt jelennek meg a naptárban.</p>');
    return `<div class="pzak">${k1}${k2}${k3}${k4}${k5}${k6}</div>`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('#pzAttek .pzak')) return;
    let b;
    if((b = e.target.closest('[data-pzaktov]'))){ const v = b.dataset.pzaktov;
        if(v === 'vagyon' || v === 'elofiz'){ pzView = 'nyilv'; pzNyilv = v; }
        else if(v === 'partner'){ pzView = 'partner'; pzPtIdo = 'ho'; pzPtHo = pzTHo; }
        else { pzView = 'kimut'; pzKmIdo = 'ho'; pzKmVeg = pzTHo; pzKmTip = v === 'kimutbev' ? 'bev' : 'ki'; }
        renderPzView(); return; }
    if((b = e.target.closest('[data-pzakkat]'))){ pzView = 'kimut'; pzKmIdo = 'ho'; pzKmVeg = pzTHo; pzKmTip = 'ki'; pzKmNez = 'kat'; renderPzView(); return; }
    if((b = e.target.closest('[data-pzptprof]'))){ pzBeallAl = 'prof'; pzBeallSzolg = b.dataset.pzptprof; pzView = 'beall'; renderPzView(); }
});
