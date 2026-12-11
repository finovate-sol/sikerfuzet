// ===== TERVEZET-KÉSZÍTŐ: az OVB Online portál „Unit linked összehasonlítás” kalkulációja =====
// A portál eredményoldalát a böngészőben PDF-be nyomtatva lehet feltölteni („Kalkulációs eredmény - OVB”).
// Belőle termékenként egy-egy ajánlat lesz (ugyanolyan, mint a régi kalkulátor PDF-jéből), így az Összegző,
// a Biztosító, a Portfólió és az Összehasonlítás oldalak változatlanul működnek; a kalkuláció oldala helyére
// a portál számaiból rajzolt oldal kerül, a tervezet végére pedig a portál tájékoztatója.

// a portál a biztosítót nem írja ki, csak a termék nevét
const TV_PORTAL_BIZT = [[/kabala|bónusz életprogram|perspekt[ií]va|generali/i, 'Generali'], [/öngondoskod|nyugdíj terv plusz|signal/i, 'Signal Iduna'],
    [/premium life|uniqa|életút/i, 'UNIQA'], [/allianz|gondoskodás program/i, 'Allianz'], [/motiva|\bnn\b/i, 'NN'], [/union|vienna/i, 'Union'],
    [/aegon/i, 'Aegon'], [/grawe/i, 'Grawe'], [/groupama/i, 'Groupama'], [/metlife/i, 'MetLife'], [/cig|pannónia/i, 'CIG Pannónia']];
const TV_PORTAL_BIZT_NEVEK = ['Generali', 'Signal Iduna', 'UNIQA', 'Allianz', 'NN', 'Union', 'Aegon', 'Grawe', 'Groupama', 'MetLife', 'CIG Pannónia', 'K&H', 'Magyar Posta', 'Universal'];
// ha a PDF-ből nem jön ki, ez a tájékoztató szövege (OVB Online kalkulátor, 2026. december)
const TV_PORTAL_TAJ = ['A kalkulátor az aktuális biztosítási szerződési feltételeken alapuló példaszámítást végez a felhasználó által beállított vagy kért és a teljes tartam alatt változatlannak tekintett paraméterek figyelembe vételével. Ennek megfelelően a bemutatott adatok tájékoztató jellegűek és nem teljeskörűek, a kalkuláció más paraméterekkel is elvégezhető.',
    'A befektetések kezelésébe bevont, vagy a befektetések végrehajtásában résztvevő harmadik személyek (pl. alapkezelő, letétkezelő, értékpapír forgalmazó) részéről a befektetések kezelésével összefüggésben költségek merülnek fel, melyek közvetlenül az egyes eszközalapokat terhelik. Ezen költségek jelen példaszámítás során nem kerülnek érvényesítésre.',
    'A példaszámítás nem tekinthető biztosítási termék kiválasztására irányuló, illetve befektetési-, jogi- vagy adótanácsadásnak, sem szerződéskötésre vonatkozó ajánlattételnek, ajánlattételi felhívásnak, sem más egyoldalú kötelezettségvállalásnak az OVB vagy az OVB partnerei részéről.',
    'A kalkulátor által elvégzett példaszámítás értékeitől a létrejött szerződés tényleges értékei (akár pozitív, akár negatív irányban) lényegesen is eltérhetnek. A termék jellegéből fakadóan a befektetési- és árfolyamkockázatot teljes egészében a szerződő viseli.',
    'Egyes eszközalapok árfolyamkockázatot (illetve más jellegű kockázatokat) hordoznak, melyre az eszközalap leírása külön figyelemfelhívó módon utal. A Biztosítók tőke- vagy hozamgaranciát nem vállalnak, kivéve azon eszközalapokat, amelyeknél ezt az eszközalapokról szóló írásbeli tájékoztató kifejezetten tartalmazza.',
    'A kalkuláció nem helyettesíti a Bit. 378. § és 387. § (3) bekezdésében foglalt igényfelmérést és a termékek összehasonlítására alkalmas részletes, ügyfél befolyásolásától mentes tájékoztatást, amely lehetővé teszi az ügyfél számára a legmegfelelőbb termék kiválasztását.',
    'Kérjük, hogy a termék kiválasztását követően, a szerződéskötéssel kapcsolatos dokumentumok aláírását megelőzően körültekintően tájékozódjon a választott termék vagy szolgáltatás aktuális, részletes feltételeit illetően.',
    'A fentiek figyelmen kívül hagyásából eredő, illetve az esetleges jövőbeli jogszabályi- illetve üzleti környezetben bekövetkező változásokért való felelősséget az OVB a jogszabályok által lehetővé tett legteljesebb mértékben kizárja.'];

// a PDF szövege soronként: [{ y, sz: [{ s, x, w }] }] oldalanként (a közel álló darabok egy szakaszba fűzve)
async function tvPdfSorok(pdf){
    const nfc = s => String(s || '').normalize('NFKC').replace(/[\u200b\u00ad]/g, '').replace(/\s+/g, ' ').trim(), lapok = [];
    for(let p = 1; p <= pdf.numPages; p++){
        const tc = await (await pdf.getPage(p)).getTextContent();
        const dar = tc.items.map(i => ({ s: nfc(i.str), x: i.transform[4], y: i.transform[5], w: i.width || 0 })).filter(d => d.s).sort((a, b) => b.y - a.y);
        const L = [];
        for(const d of dar){ const u = L[L.length - 1]; if(u && Math.abs(u.y - d.y) < 3) u.d.push(d); else L.push({ y: d.y, d: [d] }); }
        L.forEach(l => { l.sz = []; l.d.sort((a, b) => a.x - b.x).forEach(d => { const u = l.sz[l.sz.length - 1];
            if(u && d.x - (u.x + u.w) < 9){ u.s += (d.x - (u.x + u.w) > 1.5 ? ' ' : '') + d.s; u.w = d.x + d.w - u.x; } else l.sz.push({ s: d.s, x: d.x, w: d.w }); }); delete l.d; });
        lapok.push(L);
    }
    return lapok;
}
const tvPortalE = szoveg => /Kalkulációs eredmény\s*-\s*OVB|ibip-comparison/i.test(szoveg);
const tvPortalBizt = nev => { const t = TV_PORTAL_BIZT.find(([re]) => re.test(nev)); return t ? t[1] : ''; };

// a portál eredményoldalából termékenként egy ajánlat
async function tvPortalOlvas(pdf, file){
    const lapok = await tvPdfSorok(pdf), sorok = lapok.flat(), szoveg = sorok.map(l => l.sz.map(s => s.s).join(' | ')).join('\n');
    if(/TULAJDONSÁGOK ÖSSZEHASONLÍTÁSA/i.test(szoveg) && /^\s*Tulajdonság\b/m.test(szoveg) && !/Összefoglaló/i.test(szoveg))
        throw new Error('Ez a portál „Tulajdonságok összehasonlítása” füle. A tervezethez az „Eredmények” fület nyomtasd PDF-be (a termékjellemzők a részletes változatba kerülnek majd).');
    if(!/Összefoglaló/i.test(szoveg) || !/Visszavásárlási érték/i.test(szoveg))
        throw new Error('A portál kalkulációjában nem találtam az összefoglalót. Az „Eredmények” fület nyomtasd PDF-be, minden résszel együtt.');
    // ---- számítási feltételezések: a felirat alatti érték ugyanabban az oszlopban ----
    const alatta = re => { for(let i = 0; i < sorok.length; i++){ const c = sorok[i].sz.find(s => re.test(s.s)); if(!c) continue;
            const ki = [];
            for(let j = i + 1; j < sorok.length && sorok[i].y - sorok[j].y < 42 && sorok[j].y < sorok[i].y; j++)
                sorok[j].sz.forEach(s => { if(Math.abs(s.x - c.x) < 5) ki.push(s.s); });
            return ki; } return null; };
    const szamAlatt = re => { const l = alatta(re); const s = l && l.find(x => /\d/.test(x)); return s ? tvSzam(s) : null; };
    const felt = { hozam: szamAlatt(/^Éves hozam/i), infl: szamAlatt(/^Számítás inflációval/i), index: szamAlatt(/^Indexálás/i), ido: szamAlatt(/^Megtakarítási időtáv/i) };
    const fm = alatta(/^Fizetési mód/i); felt.fizmod = fm ? fm.filter(x => !/\d/.test(x)).join(' ').replace(/\s*-\s*/g, ' – ').replace(/\s+–\s*$/, '').trim() : '';
    const nemNyDij = szamAlatt(/^Nem nyugdíjbiztosítás/i), nyDij = szamAlatt(/^Nyugdíjbiztosítás/i);
    felt.dijEv = (nemNyDij || 0) + (nyDij || 0) || null;
    const nyugd = nyDij != null && !nemNyDij;
    const fejS = sorok.find(l => /életbiztosítás|nyugdíjbiztosítás/i.test(l.sz[0].s) && l.sz.length === 1);
    felt.tipus = fejS ? fejS.sz[0].s : '';
    const datS = szoveg.match(/(\d{4})\. (\d{1,2})\. (\d{1,2})\./); felt.datum = datS ? `${datS[1]}. ${datS[2].padStart(2, '0')}. ${datS[3].padStart(2, '0')}.` : '';
    // ---- termékek: a „<név> — Részletek” szakaszokból (a teljes név), sorrendben ----
    const nevek = [];
    sorok.forEach(l => { const m = l.sz.length === 1 && l.sz[0].s.match(/^(.+?)\s+[—–-]\s+Részletek$/); if(m && !nevek.includes(m[1])) nevek.push(m[1]); });
    if(!nevek.length){ const f = sorok.find(l => /^Eredmény$/i.test(l.sz[0].s)); if(f) f.sz.slice(1).forEach(s => nevek.push(s.s)); }
    if(!nevek.length) throw new Error('A portál kalkulációjában nem találtam a termékeket.');
    // összefoglaló: befizetett díj, visszavásárlási érték névértéken és reálértéken
    const ofI = sorok.findIndex(l => /^Összefoglaló$/i.test(l.sz[0].s));
    const szamok = l => l.sz.slice(1).map(s => tvSzam(s.s)).filter(x => x != null);
    let befizS = null, vvNom = null, vvReal = null, real = false;
    for(let i = Math.max(0, ofI); i < sorok.length && i < ofI + 14; i++){ const l = sorok[i], c = l.sz[0].s;
        if(/^Reálérték/i.test(c) || l.sz.some(s => /^Reálérték/i.test(s.s))) real = true;
        if(/^Összes befizetett díj/i.test(c)) befizS = szamok(l);
        if(/^Visszavásárlási érték/i.test(c)){ if(real) vvReal = szamok(l); else vvNom = szamok(l); }
        if(/^Részletek$/i.test(c)) break; }
    const nIdx = (l, k) => !l || !l.length ? null : l.length === 1 ? l[0] : l[k] ?? null;
    // ---- éves táblák termékenként: a fejléc szavaiból az oszlopok sorrendje, az évsorokból az értékek ----
    const tipusa = s => /maxim|folytatás/i.test(s) ? 'max' : /megszüntetés|^visszavásárlási érték$/i.test(s) ? 'megsz' : /teljes|összeg$/i.test(s) ? 'teljes'
        : /adójóváír/i.test(s) ? 'ado' : /eseti/i.test(s) ? 'eseti' : /hűség|lojalit|bónusz/i.test(s) ? 'huseg' : /rendszeres/i.test(s) ? 'rend' : '';
    const tablak = {}; let akt = null, fej = null, fejX = {};
    for(const l of sorok){
        const c = l.sz[0].s, m = l.sz.length === 1 && c.match(/^(.+?)\s+[—–-]\s+Részletek$/);
        if(m){ akt = m[1]; tablak[akt] = { sorok: [], oszlop: [] }; fej = null; fejX = {}; continue; }
        if(!akt) continue;
        if(/^Szerződés$/i.test(c) && l.sz.length > 2){ fej = true; fejX = {}; }
        if(fej === true){
            l.sz.forEach(s => { const t = tipusa(s.s); if(t && (fejX[t] == null || s.x < fejX[t])) fejX[t] = s.x; });
            if(/^éve$/i.test(c)){ fej = false; tablak[akt].oszlop = Object.keys(fejX).sort((a, b) => fejX[a] - fejX[b]); }
            continue;
        }
        if(fej !== false) continue;
        const ev = /^\d{1,2}$/.test(c) ? +c : 0, sz = l.sz.slice(1);
        if(!ev || sz.length < 2 || sz.length > 9 || !sz.every(s => /^-?[\d ]+$/.test(s.s))) continue;
        const t = tablak[akt], o = t.oszlop, v = sz.map(s => tvSzam(s.s)), r = { ev };
        if(v.length === o.length) o.forEach((k, j) => r[k] = v[j]);
        else if(v.length === o.length - 1 && o.includes('max')) o.filter(k => k !== 'max').forEach((k, j) => r[k] = v[j]);
        else r.megsz = v[v.length - 1];
        if(r.megsz == null) r.megsz = v[v.length - 1];
        if(!t.sorok.some(x => x.ev === ev)) t.sorok.push(r);
    }
    // „Végső visszavásárlás: 11 165 090 (7 513 786)” – termékenként a végösszeg névértéken és mai értéken
    const vegso = {}; akt = null;
    for(const l of sorok){ const m = l.sz.length === 1 && l.sz[0].s.match(/^(.+?)\s+[—–-]\s+Részletek$/); if(m){ akt = m[1]; continue; }
        const v = l.sz.map(s => s.s.match(/Végső visszavásárlás:\s*([\d ]+)(?:\s*\(([\d ]+)\))?/i)).find(Boolean);
        if(v && akt && !vegso[akt]) vegso[akt] = { nom: tvSzam(v[1]), real: v[2] ? tvSzam(v[2]) : null }; }
    // tájékoztató: a „Információk a mintaszámításról” számozott pontjai
    const taj = []; let tajBen = false;
    for(const l of sorok){ const c = l.sz.map(s => s.s).join(' ');
        if(/^Információk a mintaszámításról/i.test(c)){ tajBen = true; continue; }
        if(!tajBen) continue;
        const m = c.match(/^(\d{1,2})\.\s+(.*)$/);
        if(m && +m[1] === taj.length + 1) taj.push(m[2]); else if(taj.length && l.sz[0].x < 120 && !/^Szolgáltatások$/i.test(c)) taj[taj.length - 1] += ' ' + c; else if(taj.length) break; }
    // tanácsadó: a név a „Tanácsadó” felirat fölött, alatta e-mail és telefon
    const tan = { nev: '', mnb: '', tel: '', email: '' };
    const tI = sorok.findIndex(l => l.sz.some(s => /^Tanácsadó$/i.test(s.s)));
    if(tI > 0){ tan.nev = sorok[tI - 1].sz[0].s; const ut = sorok.slice(tI, tI + 8).map(l => l.sz.map(s => s.s).join(' ')).join(' ');
        tan.email = (ut.match(/[^\s|]+@[^\s|]+/) || [''])[0]; tan.tel = ((ut.match(/\+?\d[\d ]{8,}\d/) || [''])[0]).trim(); }
    const pid = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const gyak = /negyed/i.test(felt.fizmod) ? 'negyedév' : /fél/i.test(felt.fizmod) ? 'félév' : /havi/i.test(felt.fizmod) ? 'hó' : /év/i.test(felt.fizmod) ? 'év' : 'hó';
    const gyakSzor = { 'hó': 12, 'negyedév': 4, 'félév': 2, 'év': 1 }[gyak];
    return nevek.map((nev, k) => {
        const t = tablak[nev] || { sorok: [], oszlop: [] }, sorr = t.sorok.sort((x, y) => x.ev - y.ev), utolso = sorr[sorr.length - 1];
        const veg = (vegso[nev] && vegso[nev].nom) || nIdx(vvNom, k) || (utolso && (utolso.megsz ?? utolso.teljes)) || null;
        const a = { fajl: file.name, forras: 'portal', pid, lapok: 0, bytes: null, vagas: [], ugyfel: '',
            tipus: nyugd ? 'Nyugdíj' : 'Megtakarítás', biztosito: tvPortalBizt(nev), termek: nev,
            dij: felt.dijEv ? Math.round(felt.dijEv / gyakSzor) : null, gyak, gyakSzor, fizMod: felt.fizmod,
            ido: felt.ido || (utolso && utolso.ev) || null, emeles: felt.index || 0, hozam: felt.hozam,
            befizetett: nIdx(befizS, k), kifizetes: veg, tabla: sorr.map(s => ({ ev: s.ev, ossz: s.megsz })), kesobb: null, tan: { ...tan },
            portal: { felt, evek: sorr, oszlop: t.oszlop, veg, vegReal: (vegso[nev] && vegso[nev].real) || nIdx(vvReal, k), taj: taj.length >= 3 ? taj : TV_PORTAL_TAJ, db: nevek.length } };
        a.elony = TV_ELONY_ALAP[tvTipusK(a)].slice();
        return a;
    });
}

// a portál kalkulációjának oldala a tervezetben (a régi kalkulátor eredeti oldalai helyett): fő számok, diagram, éves táblázat
function tvPortKalkLap(a, i, nev, logo, lab){
    const P = a.portal, ev = P.evek, van = k => ev.some(s => s[k]);
    const komp = [['rend', 'rendszeres', '#003366'], ['eseti', 'eseti', '#009999'], ['huseg', 'hűség / bónusz', '#FF3399'], ['ado', 'adójóváírás', '#f59e0b']].filter(([k]) => van(k));
    const ert = s => s.teljes ?? s.megsz ?? 0, mx = Math.max(1, ...ev.map(ert));
    const W = 499, H = 96, bw = W / Math.max(1, ev.length), sor = ev.length > 25;
    // a diagram SVG-háttérképként (a PDF-be a html2canvas így rajzolja ki)
    const svg = (x, w, h) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}">${x}</svg>`);
    const gr = !ev.length ? '' : tvKep(svg(ev.map((s, j) => { let y = H; const x = j * bw + Math.min(3, bw * .15), w = bw - 2 * Math.min(3, bw * .15);
        const dar = komp.length ? komp.map(([k, , c]) => { const v = s[k] || 0; if(v <= 0) return ''; const h = (H - 4) * v / mx; y -= h; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`; }).join('')
            : `<rect x="${x}" y="${H - (H - 4) * ert(s) / mx}" width="${w}" height="${(H - 4) * ert(s) / mx}" fill="#003366"/>`;
        return dar + (!sor || s.ev % 5 === 0 || s.ev === 1 ? `<text x="${j * bw + bw / 2}" y="${H + 10}" text-anchor="middle" font-size="8" fill="#6b7280" font-family="Arial, sans-serif">${s.ev}</text>` : ''); }).join(''), W, H + 13), 'pk-gr', `width:${W}px;height:${H + 13}px`);
    const kulcs = [['Befizetve', tvFt(tvBefizet(a)) + ' Ft'], [`A ${a.ido || ''}. év végén`, tvFt(a.kifizetes) + ' Ft', 'f'], P.vegReal ? ['Mai értéken', tvFt(P.vegReal) + ' Ft'] : null, ['Többlet', '+' + tvFt(Math.max(0, (a.kifizetes || 0) - tvBefizet(a))) + ' Ft']].filter(Boolean);
    // sok évnél a táblázat ritkítva (minden év az első 10-ben, utána ötévente), hogy elférjen
    const tSor = ev.length > 22 ? ev.filter(s => s.ev <= 10 || s.ev % 5 === 0 || s === ev[ev.length - 1]) : ev;
    const osz = [...komp.map(([k, n]) => [k, n.replace(' / bónusz', '')]), van('teljes') ? ['teljes', 'Teljes összeg'] : null, ['megsz', 'Kivehető összeg']].filter(Boolean);
    const f = P.felt, al = [a.dij ? `${tvFt(a.dij)} Ft/${a.gyak}` : '', a.ido ? `${a.ido} év` : '', f.hozam != null ? `${String(f.hozam).replace('.', ',')}% hozam` : '', a.emeles ? `${String(a.emeles).replace('.', ',')}% index` : ''].filter(Boolean).join(' · ');
    return `<div class="tvp kalk pk">${tvFej(`${i + 1}. KALKULÁCIÓ`, esc(`${a.biztosito ? a.biztosito + ' – ' : ''}${a.termek}`), logo)}<p class="kalk-al">${esc(nev)} részére · OVB Online kalkulátor${f.datum ? ' · ' + f.datum : ''}</p>${al ? `<p class="kalk-al pk-al">${al}</p>` : ''}
        <div class="pk-kulcs">${kulcs.map(([c, v, k]) => `<div${k ? ' class="f"' : ''}><small>${c}</small><b>${v}</b></div>`).join('')}</div>
        ${gr ? `<div class="pk-cim">A számlák alakulása évről évre${komp.length > 1 ? `<span>${komp.map(([, n, c]) => `<i style="background:${c}"></i>${n}`).join(' ')}</span>` : ''}</div>${gr}` : ''}
        ${tSor.length ? `<table class="pk-t"><thead><tr><th>Év</th>${osz.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
        ${tSor.map(s => `<tr${s === ev[ev.length - 1] ? ' class="f"' : ''}><td>${s.ev}.</td>${osz.map(([k]) => `<td>${tvFt(k === 'teljes' ? ert(s) : s[k] || 0)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}
        ${lab}</div>`;
}
// a portál tájékoztatója (a tervezet utolsó oldala, ha portálos számítás van benne)
function tvPortTajLap(lab){
    const a = tvAj.find(x => x.forras === 'portal'); if(!a) return '';
    const f = a.portal.felt, pc = v => v == null ? '–' : String(v).replace('.', ',') + '%';
    const adat = [['Számítás', `OVB Online kalkulátor${f.datum ? ' · ' + f.datum : ''}`], ['Termékcsoport', f.tipus || '–'], ['Fizetés', f.fizmod || '–'],
        ['Feltételezések', [f.hozam != null && `${pc(f.hozam)} hozam`, f.index && `${pc(f.index)} indexálás`, f.infl != null && `${pc(f.infl)} infláció`, f.ido && `${f.ido} év`].filter(Boolean).join(' · ') || '–']];
    return `<div class="tvp pt">${tvFej('TÁJÉKOZTATÓ', 'Információk a <b>mintaszámításról</b>')}
        <div class="pt-f">${adat.map(([c, v]) => `<div><small>${c}</small><b>${esc(v)}</b></div>`).join('')}</div>
        <ol class="pt-l">${a.portal.taj.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <p class="pt-m">A kivehető összeg (visszavásárlási érték) az, amely a szerződés adott év végi megszüntetésekor várhatóan kifizethető.${f.infl != null ? ` A mai értéken mutatott összegek ${pc(f.infl)}-os éves inflációval korrigáltak.` : ''}</p>
        ${lab}</div>`;
}
// összehasonlítás: ha eltérnek a feltételek (díj, futamidő, hozam, díjemelés), a tanácsadó figyelmeztetést kap
function tvOszElteres(l){
    const ert = [['éves díj', ({ a }) => Math.round((a.dij || 0) * (a.gyakSzor || 12))], ['futamidő', ({ a }) => a.ido], ['hozam', ({ a }) => a.hozam], ['díjemelés', ({ a }) => a.emeles || 0]];
    return ert.filter(([, f]) => new Set(l.map(f)).size > 1).map(([n]) => n);
}
