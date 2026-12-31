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
        return tvPortalTulOlvas(pdf, file);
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

// ===== A portál eredményoldala HTML-ben (Chrome: Cmd+S → „Weboldal, teljes”) =====
// Egy fájlban van minden: feltételezések, összefoglaló, termékenkénti éves táblák és a Tulajdonságok fül is.
// Ugyanazt adja, mint a PDF-es beolvasás (ajánlatok + termékjellemzők), csak cellánként, pontosan.
const tvPortalHtmlE = szoveg => /ibip-comparison-report|Kalkulációs eredmény\s*-\s*OVB/i.test(szoveg);
function tvPortalHtmlOlvas(html, file){
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script:not([type="application/json"]),style,svg,sup').forEach(e => e.remove());
    const tx = e => e ? e.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() : '';
    const rep = doc.querySelector('[data-ibip-report-snapshot]') || doc.querySelector('.ibip-comparison-report');
    if(!rep) throw new Error('Ebben a HTML-ben nem találtam a portál kalkulációját. A portál eredményoldalát mentsd el (Cmd+S → Weboldal, teljes).');
    // ---- számítási feltételezések: kártyánként felirat + érték ----
    const be = {}; rep.querySelectorAll('.ibip-report-inputs .card-body').forEach(c => { const k = tx(c.querySelector('.text-muted')), v = tx(c.querySelector('.fw-semibold')); if(k) be[k] = v; });
    const kul = re => { const k = Object.keys(be).find(x => re.test(x)); return k == null ? null : be[k]; };
    const felt = { hozam: tvSzam(kul(/^Éves hozam/i)), infl: tvSzam(kul(/^Számítás inflációval/i)), index: tvSzam(kul(/^Indexálás/i)), ido: tvSzam(kul(/^Megtakarítási időtáv/i)) };
    felt.fizmod = String(kul(/^Fizetési mód/i) || '').replace(/\s*-\s*/g, ' – ').trim();
    const nemNyDij = tvSzam(kul(/^Nem nyugdíjbiztosítás/i)), nyDij = tvSzam(kul(/^Nyugdíjbiztosítás/i));
    felt.dijEv = (nemNyDij || 0) + (nyDij || 0) || null;
    const nyugd = nyDij != null && !nemNyDij;
    felt.tipus = tx(rep.querySelector('h2.h3')) || '';
    // a számítás napja: az Eszközök fül dátumintervallumának vége (ha nincs, a mai nap)
    const dm = tx(doc.body).match(/Dátumintervallum:?\s*\d{4}-\d{2}-\d{2}\s*[–-]\s*(\d{4})-(\d{2})-(\d{2})/), ma = new Date();
    felt.datum = dm ? `${dm[1]}. ${dm[2]}. ${dm[3]}.` : `${ma.getFullYear()}. ${String(ma.getMonth() + 1).padStart(2, '0')}. ${String(ma.getDate()).padStart(2, '0')}.`;
    // ---- összefoglaló táblázat: oszloponként egy termék ----
    const of = rep.querySelector('table.ibip-result-table');
    if(!of) throw new Error('A portál kalkulációjában nem találtam az összefoglalót.');
    const nevek = [...of.querySelectorAll('thead th')].slice(1).map(tx).filter(Boolean);
    if(!nevek.length) throw new Error('A portál kalkulációjában nem találtam a termékeket.');
    let real = false, befizS = null, vvNom = null, vvReal = null;
    const cellak = tr => { const l = []; tr.querySelectorAll('td').forEach(td => { const n = +td.getAttribute('colspan') || 1, v = tvSzam(tx(td)); for(let i = 0; i < n; i++) l.push(v); }); return l; };
    of.querySelectorAll('tbody tr').forEach(tr => { const c = tx(tr.querySelector('th'));
        if(/^Reálérték/i.test(c)) real = true; else if(/^Nominális/i.test(c)) real = false;
        else if(/^Összes befizetett díj/i.test(c)) befizS = cellak(tr);
        else if(/^Visszavásárlási érték/i.test(c)){ if(real) vvReal = cellak(tr); else vvNom = cellak(tr); } });
    // ---- éves táblák termékenként (a „<név> — Részletek” kártyák) ----
    const tipusa = s => /maxim|folytatás/i.test(s) ? 'max' : /megszüntetés|^visszavásárlási érték$/i.test(s) ? 'megsz' : /teljes|összeg$/i.test(s) ? 'teljes'
        : /adójóváír/i.test(s) ? 'ado' : /eseti/i.test(s) ? 'eseti' : /hűség|lojalit|bónusz/i.test(s) ? 'huseg' : /rendszeres/i.test(s) ? 'rend' : '';
    const tablak = {};
    rep.querySelectorAll('[id^="report-product-"]').forEach(k => {
        const fej = k.querySelector('.card-header .flex-fill'), nev = tx(fej && (fej.querySelector('span') || fej)).replace(/\s*[—–-]\s*Részletek$/i, '');
        const t = k.querySelector('table'); if(!nev || !t) return;
        const oszlop = [...t.querySelectorAll('thead th')].slice(1).map(th => tipusa(tx(th)));
        const sorok = [];
        t.querySelectorAll('tbody tr').forEach(tr => { const ev = parseInt(tx(tr.querySelector('th')), 10); if(!ev) return;
            const r = { ev }; [...tr.querySelectorAll('td')].forEach((td, j) => { const v = tvSzam(tx(td)); if(oszlop[j] && v != null && r[oszlop[j]] == null) r[oszlop[j]] = v; });
            if(r.megsz == null) r.megsz = r.teljes ?? null;
            if(!sorok.some(x => x.ev === ev)) sorok.push(r); });
        tablak[nev] = { sorok, oszlop: [...new Set(oszlop.filter(Boolean))] };
    });
    // ---- tájékoztató: az „Információk a mintaszámításról” bekezdései ----
    let taj = [];
    const tajC = [...rep.querySelectorAll('.card')].find(c => /^Információk a mintaszámításról/i.test(tx(c.querySelector('.card-header'))));
    if(tajC) taj = [...new Set([...tajC.querySelectorAll('p, li')].filter(e => !e.querySelector('p')).map(tx).filter(x => x.length > 40))];
    // ---- tanácsadó: a névjegy ----
    const pr = doc.querySelector('.profile'), tan = { nev: tx(pr && pr.querySelector('.name')), mnb: '', tel: '', email: '' };
    if(pr){ const m = pr.querySelector('a[href^="mailto:"]'), t = pr.querySelector('a[href^="tel:"]');
        tan.email = m ? m.getAttribute('href').slice(7) : ''; tan.tel = t ? tt(t.getAttribute('href').slice(4)) : ''; }
    function tt(v){ const d = String(v).replace(/[^\d+]/g, ''); const m = d.match(/^\+36(\d{2})(\d{3})(\d{4})$/); return m ? `+36 ${m[1]} ${m[2]} ${m[3]}` : d; }
    // ---- Tulajdonságok összehasonlítása fül ----
    let portalTul = null;
    const tulT = doc.querySelector('#report-properties table');
    if(tulT){ const termekek = [...tulT.querySelectorAll('thead th')].slice(1).map(tx), sorok = []; let csop = '';
        tulT.querySelectorAll('tbody tr').forEach(tr => { const th = tr.querySelector('th'), td = [...tr.querySelectorAll('td')];
            if(!td.length){ csop = tx(th); return; }
            const cim = tx(th); if(!cim) return;
            const melyseg0 = th && th.classList.contains('property-depth-0');
            sorok.push({ csop: melyseg0 ? '' : csop, cim, ert: termekek.map((_, j) => ({ t: tx(td[j]), csonka: false })) }); });
        const id = ((html.match(/ibip-comparison\/([\w-]+)/) || [])[1]) || ('h' + Date.now().toString(36));
        if(sorok.length) portalTul = { id, fajl: file.name, termekek, sorok };
    }
    const pid = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const gyak = /negyed/i.test(felt.fizmod) ? 'negyedév' : /fél/i.test(felt.fizmod) ? 'félév' : /havi/i.test(felt.fizmod) ? 'hó' : /év/i.test(felt.fizmod) ? 'év' : 'hó';
    const gyakSzor = { 'hó': 12, 'negyedév': 4, 'félév': 2, 'év': 1 }[gyak];
    const aj = nevek.map((nev, k) => {
        const t = tablak[nev] || { sorok: [], oszlop: [] }, sorr = t.sorok.sort((x, y) => x.ev - y.ev), utolso = sorr[sorr.length - 1];
        const veg = (vvNom && vvNom[k]) || (utolso && (utolso.megsz ?? utolso.teljes)) || null;
        const a = { fajl: file.name, forras: 'portal', pid, lapok: 0, bytes: null, vagas: [], ugyfel: '',
            tipus: nyugd ? 'Nyugdíj' : 'Megtakarítás', biztosito: tvPortalBizt(nev), termek: nev,
            dij: felt.dijEv ? Math.round(felt.dijEv / gyakSzor) : null, gyak, gyakSzor, fizMod: felt.fizmod,
            ido: felt.ido || (utolso && utolso.ev) || null, emeles: felt.index || 0, hozam: felt.hozam,
            befizetett: befizS ? befizS[k] ?? befizS[0] : null, kifizetes: veg, tabla: sorr.map(s => ({ ev: s.ev, ossz: s.megsz })), kesobb: null, tan: { ...tan },
            portal: { felt, evek: sorr, oszlop: t.oszlop, veg, vegReal: vvReal ? vvReal[k] ?? null : null, taj: taj.length >= 3 ? taj : TV_PORTAL_TAJ, db: nevek.length } };
        a.elony = TV_ELONY_ALAP[tvTipusK(a)].slice();
        return a;
    });
    return { aj, portalTul };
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

// ===== RÉSZLETES VÁLTOZAT =====
// a portál „Tulajdonságok összehasonlítása” fülének nyomtatása: termékenként a jellemzők (TKM, futamidő, bónusz, díjszüneteltetés…)
let tvPortTul = [];   // [{ id, fajl, termekek: [név], sorok: [{ csop, cim, ert: [{ t, csonka }] }] }]
async function tvPortalTulOlvas(pdf, file){
    const lapok = await tvPdfSorok(pdf);
    let osz = null, csop = '', sor = null, vege = false; const sorok = [];
    for(const L of lapok) for(const l of L){
        if(vege) break;
        const c = l.sz[0];
        if(/^Tulajdonság$/i.test(c.s) && l.sz.length >= 3){ if(!osz) osz = { x: l.sz.slice(1).map(s => s.x), nev: l.sz.slice(1).map(s => s.s) }; continue; }
        if(!osz || /Kalkulációs eredmény|ibip-comparison/i.test(l.sz.map(s => s.s).join(' '))) continue;
        const cimR = l.sz.filter(s => s.x < osz.x[0] - 6), ertR = l.sz.filter(s => s.x >= osz.x[0] - 6);
        if(!ertR.length && cimR.length && /^\d\.\s/.test(cimR[0].s)){ vege = true; break; }   // lábjegyzetek
        const cim = cimR.map(s => s.s).join(' ').replace(/([a-záéíóöőúüű])\d$/i, '$1');
        if(cim && !ertR.length){
            if(sor && /^[a-záéíóöőúüű]/.test(cim)){ sor.cim += ' ' + cim; continue; }   // kétsoros felirat folytatása
            csop = cim; sor = null; continue; }
        if(cim && !/^[a-záéíóöőúüű]/.test(cim)){ sor = { csop, cim, ert: osz.x.map(() => ({ t: '', csonka: false })) }; sorok.push(sor); }
        else if(cim && sor) sor.cim += ' ' + cim;
        if(!sor) continue;
        ertR.forEach(s => { let k = 0; osz.x.forEach((x, j) => { if(s.x >= x - 6) k = j; });
            const e = sor.ert[k]; e.t = e.t ? (/-$/.test(e.t) ? e.t + s.s : e.t + ' ' + s.s) : s.s; e.r = Math.max(e.r || 0, s.x + s.w); });
    }
    if(!osz || !sorok.length) throw new Error('A termékjellemzők táblázatát nem találtam ebben a PDF-ben.');
    // álló nyomtatásnál a lap szélén levágódik az utolsó oszlop: ha az jóval keskenyebb a többinél, a szélig érő cellák csonkák
    const n = osz.x.length, maxR = Math.max(0, ...sorok.map(r => r.ert[n - 1].r || 0));
    if(n > 1 && maxR - osz.x[n - 1] < .75 * (osz.x[n - 1] - osz.x[n - 2])) sorok.forEach(r => { const e = r.ert[n - 1]; if(e.r && e.r >= maxR - 5) e.csonka = true; });
    sorok.forEach(r => r.ert.forEach(e => { e.t = e.t.replace(/(%|\))\d$/, '$1').trim(); delete e.r; }));
    const id = (sorok.length && (lapok.flat().map(l => l.sz.map(s => s.s).join(' ')).join(' ').match(/ibip-comparison\/([\w-]+)/) || [])[1]) || '';
    return { portalTul: { id, fajl: file.name, termekek: osz.nev, sorok } };
}
// a termékjellemzők sorai a tervezetben (az ügyfélnek érthető, rövid sorok)
const TV_TUL_SOROK = [['TKM (20 év)', r => r.csop === 'TKM' && /^20 év/.test(r.cim), 'tkm'], ['TKM (15 év)', r => r.csop === 'TKM' && /^15 év/.test(r.cim), 'tkm'],
    ['Futamidő', r => /^Futamidő/i.test(r.cim)], ['Hűségszámla', r => /^Hűségszámla elnevezése/i.test(r.cim)], ['Kötelező index', r => /^Kötelező index/i.test(r.cim)], ['Minimáldíj', r => /^Minimáldíj \(folyamatos\)/i.test(r.cim)],
    ['Díjszüneteltetés', r => /^Díjszüneteltetés lehetősége/i.test(r.cim)], ['Részleges kivét költsége', r => /^Részvisszavásárlás költsége/i.test(r.cim)],
    ['Alapok száma', r => /^Alapok száma/i.test(r.cim)], ['Választható portfóliók', r => /^Elérhető portfóliók/i.test(r.cim)],
    ['Kiegészítő biztosítások', r => /^Választható kiegészítők/i.test(r.cim)]];
// a termékekhez tartozó jellemzők (a termék nevével párosítva)
function tvTulTermek(a){
    for(const t of tvPortTul){ const j = t.termekek.findIndex(n => n.toLowerCase() === String(a.termek || '').toLowerCase()); if(j >= 0) return { t, j }; }
    return null;
}
function tvTulErtek(e, tipus){
    if(!e || !e.t || e.t === '-') return { t: '–' };
    let t = e.t;
    if(tipus === 'tkm'){ const at = t.match(/átlag:\s*([\d,]+\s*%)/i), sav = t.match(/([\d,]+%)\s*-\s*([\d,]+%)/);
        if(at) return { t: `átlag ${at[1]}`, al: sav ? `${sav[1]} – ${sav[2]}` : '' };
        if(sav) return { t: `${sav[1]} – ${sav[2]}` };
        if(e.csonka) return { t: '', csonka: true }; return { t }; }
    if(e.csonka) return { t: '', csonka: true };
    // hosszú szövegnél az első (rövid) mondat, különben ~70 karakter
    if(t.length > 72){ const m = t.slice(0, 80).match(/^(.{30,}?[a-záéíóöőúüű)]\.)\s+[A-ZÁÉÍÓÖŐÚÜŰ]/); t = m ? m[1] : t.slice(0, 68).replace(/[\s,(]+\S*$/, '') + ' …'; }
    return { t };
}
function tvPortTulLap(k, l, sorszam, lab){
    l = l.slice(0, 3);
    const par = l.map(({ a }) => tvTulTermek(a)); if(!par.some(Boolean)) return '';
    const ajKid = tvOszAjanl[k];
    const sorok = TV_TUL_SOROK.map(([cim, f, tip]) => ({ cim, ert: par.map(p => { if(!p) return { t: '–' }; const r = p.t.sorok.find(f); return tvTulErtek(r && r.ert[p.j], tip); }) }))
        .filter(s => s.ert.some(e => e.t && e.t !== '–'));
    const csonka = sorok.some(s => s.ert.some(e => e.csonka));
    const tkm = sorok.find(s => s.cim === 'TKM (20 év)'), tkmSz = tkm ? tkm.ert.map(e => tvSzam((e.t.match(/[\d,]+%/) || [''])[0])) : [], tkmMin = tkmSz.filter(x => x != null).length > 1 ? Math.min(...tkmSz.filter(x => x != null)) : null;
    return `<div class="tvp osz pj pj${l.length}">${tvFej(`${sorszam}. TERMÉKJELLEMZŐK · ${TV_OSZ_TEMA[k].toUpperCase()}`, 'Mit tud a <b>három termék?</b>'.replace('három', l.length === 2 ? 'két' : 'három'))}
        <table class="pj-t"><thead><tr><th></th>${l.map(({ a }) => `<th${a._kid === ajKid ? ' class="aj"' : ''}>${a.biztosito ? `<small>${esc(a.biztosito)}</small>` : ''}${esc(a.termek)}${a._kid === ajKid ? '<em>AJÁNLOTT</em>' : ''}</th>`).join('')}</tr></thead><tbody>
        ${sorok.map(s => `<tr${/^TKM/.test(s.cim) ? ' class="tkm"' : ''}><td>${esc(s.cim)}</td>${s.ert.map((e, j) => `<td${s === tkm && tkmSz[j] != null && tkmSz[j] === tkmMin ? ' class="jobb"' : ''}>${e.csonka ? '<i class="pj-cs">a nyomtatásból nem olvasható</i>' : esc(e.t)}${e.al ? `<small>${esc(e.al)}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>
        <p class="pj-m">A TKM (teljes költségmutató) a termék összes költségét egyetlen éves százalékban mutatja – minél kisebb, annál kevesebb költség terheli a megtakarítást. Forrás: OVB Online kalkulátor, a termékek jellemzői.${csonka ? ' Egyes adatok a portál nyomtatásából hiányoznak – fekvő tájolással nyomtatva minden oszlop olvasható.' : ''}</p>
        ${lab}</div>`;
}
// bővebb összehasonlítás (portálos számításnál): feltételek, kártyák mai értékkel, diagram, „Ha korábban kell a pénz”
function tvPortOszLap(k, l, sorszam, lab){
    l = l.slice(0, 3);
    const ajKid = tvOszAjanl[k], n = l.length, f = l[0].a.portal.felt, a0 = l[0].a, pc = v => String(v).replace('.', ',') + '%';
    const T = l.map(({ a }) => ({ a, bef: tvBefizet(a), veg: a.kifizetes || 0, real: a.portal.vegReal, ado: tvAdoSorok(a).o || 0 }));
    const felt = [['Díj', a0.dij ? `${tvFt(a0.dij)} Ft/${a0.gyak}` : '–', f.dijEv ? `${tvFt(f.dijEv)} Ft/év` : ''], ['Időtáv', `${a0.ido || '–'} év`, ''], ['Hozam', f.hozam != null ? pc(f.hozam) : '–', 'évente'],
        ['Indexálás', pc(a0.emeles || 0), 'évente'], f.infl != null ? ['Infláció', pc(f.infl), 'mai értékhez'] : null].filter(Boolean);
    const logo = a => TV_BIZT_LAP[a.biztosito] && TV_BIZT_LAP[a.biztosito].logo ? `<span class="po-logo" data-kep="${TV_BIZT_LAP[a.biztosito].logo}" style="background-image:url('${TV_BIZT_LAP[a.biztosito].logo}')"></span>` : `<small>${esc(a.biztosito || '')}</small>`;
    const kart = T.map(({ a, bef, veg, real, ado }) => `<div class="osz-k po-k${a._kid === ajKid ? ' aj' : ''}">${a._kid === ajKid ? '<span class="bb">AJÁNLOTT</span>' : ''}${logo(a)}
        <h3>${esc(a.termek)}</h3><div class="big">${tvFt(veg)} Ft</div><div class="em">a ${a.ido || ''}. év végén</div>
        ${real ? `<div class="sor"><span>Mai értéken</span><b>${tvFt(real)} Ft</b></div>` : ''}<div class="sor"><span>Befizetve</span><b>${tvFt(bef)} Ft</b></div>
        <div class="sor"><span>Többlet</span><b class="p">+${tvFt(Math.max(0, veg - bef))} Ft</b></div>${ado ? `<div class="sor"><span>Adókedvezmény</span><b>+${tvFt(ado)} Ft</b></div>` : ''}</div>`).join('');
    // diagram: befizetett díj, termékenként névérték és mai érték
    const W = 499, H = 118, al = 22, mx = Math.max(...T.map(t => t.veg), T[0].bef) * 1.08, rov = s => s.replace(' 2.0 Plusz', ' 2.0+').slice(0, 26);
    const cs = [{ n: 'Befizetett díj', v: [T[0].bef], c: ['#b8c4d3'] }, ...T.map(t => ({ n: t.a.termek, v: t.real ? [t.veg, t.real] : [t.veg], c: ['#003366', '#009999'] }))];
    const gw = W / cs.length, sk = v => (H - al - 16) * v / mx;
    const svgB = cs.map((g, i) => { const bw = g.v.length > 1 ? 34 : 44, x0 = i * gw + (gw - bw * g.v.length - (g.v.length - 1) * 4) / 2;
        return g.v.map((v, j) => { const h = sk(v), x = x0 + j * (bw + 4), y = H - al - h;
            return `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${g.c[j]}" rx="2"/><text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#003366" font-family="Arial, sans-serif">${(v / 1e6).toFixed(1).replace('.', ',')} M</text>`; }).join('')
            + `<text x="${i * gw + gw / 2}" y="${H - 6}" text-anchor="middle" font-size="8.5" fill="#6b7280" font-family="Arial, sans-serif">${esc(rov(g.n))}</text>`; }).join('') + `<line x1="0" x2="${W}" y1="${H - al}" y2="${H - al}" stroke="#d6dde6"/>`;
    const svg = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H * 3}" viewBox="0 0 ${W} ${H}">${svgB}</svg>`);
    // „Ha korábban kell a pénz”: ötévente (hosszú futamidőnél legfeljebb 5 sor)
    const ido = a0.ido || 20, evek = [...new Set((ido <= 25 ? [5, 10, 15, 20, 25] : [5, 10, 15, 20, 25, 30, 35, 40].filter((x, i, t) => i < 4 || x === Math.floor(ido / 5) * 5)).filter(e => e < ido).concat([ido]))].slice(-5);
    const megsz = (a, e) => { const s = a.portal.evek.find(x => x.ev === e); return s ? s.megsz : null; };
    const korai = evek.map(e => ({ e, v: T.map(t => megsz(t.a, e)) })).filter(r => r.v.some(x => x != null));
    return `<div class="tvp osz osz${n} po">${tvFej(`${sorszam}. ÖSSZEHASONLÍTÁS · ${TV_OSZ_TEMA[k].toUpperCase()}`, n > 2 ? 'Három út <b>ugyanahhoz a célhoz</b>' : 'Két út <b>ugyanahhoz a célhoz</b>')}
        <div class="po-felt">${felt.map(([c, v, s]) => `<div><small>${c}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`).join('')}</div>
        <div class="osz-kk">${kart}</div>
        <div class="po-cim">Befizetés és várható érték a ${ido}. év végén<span><i style="background:#b8c4d3"></i>befizetve <i style="background:#003366"></i>névértéken${T.some(t => t.real) ? ' <i style="background:#009999"></i>mai értéken' : ''}</span></div>
        ${tvKep(svg, 'po-gr', `width:${W}px;height:${H}px`)}
        ${korai.length ? `<div class="po-cim">Ha korábban kell a pénz – kivehető összeg megszüntetéskor</div>
        <table class="osz-t po-t"><thead><tr><th></th>${T.map(({ a }) => `<th>${esc(a.termek)}</th>`).join('')}</tr></thead><tbody>
        ${korai.map(r => { const m = Math.max(...r.v.filter(x => x != null)); return `<tr${r.e === ido ? ' class="f"' : ''}><td>${r.e}. év végén</td>${r.v.map(x => `<td${x === m && r.v.filter(y => y === m).length < r.v.length ? ' class="jobb"' : ''}>${x == null ? '–' : tvFt(x) + ' Ft'}</td>`).join('')}</tr>`; }).join('')}</tbody></table>` : ''}
        <p class="po-m">OVB Online kalkulátor${f.datum ? ', ' + f.datum : ''} · minden termék ugyanazokkal a feltételekkel számolva. Tájékoztató jellegű példaszámítás.</p>
        ${lab}</div>`;
}
