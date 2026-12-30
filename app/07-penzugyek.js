// Sikerfüzet – Pénzügyek (Stoa): napló, tételrögzítés, import, szabályok
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== PÉNZÜGYEK =====
// Egyetlen adatforrás a havi sor: bevétel, költség és félretett (terv + tény).
// Minden más ebből számolódik – a megmaradt, a vagyon, az éves összesítés és
// az 5 éves terv is. Így nem tud elcsúszni egymástól a három szint.
const PZ_MONTHS = ['Január','Február','Március','Április','Május','Június','Július','Augusztus','Szeptember','Október','November','December'];
// A bevétel Főállás és OVB bontásban él; az "összes bevétel" ezek összege.
// A régi adatokban még egyetlen bevT/bev szerepelt – azt nem találgatjuk szét
// a két sorra, hanem összegként megtartjuk (lásd pzBev/pzBevT).
const PZ_FIELDS = ['bevFoT','bevFo','bevOvbT','bevOvb','bevExtra','koltT','kolt','felT','fel'];
function pzBevT(m){
    if(m.bevFoT != null || m.bevOvbT != null) return (m.bevFoT||0) + (m.bevOvbT||0);
    return m.bevT != null ? m.bevT : null;
}
function pzBev(m){
    // Az extra bevétel csak TÉNY: nincs terv oldala, viszont bevétel, ezért az
    // összes bevétel tényébe beleszámít (és onnan tovább a megmaradtba, a
    // vagyonba és a grafikonba is).
    if(m.bevFo != null || m.bevOvb != null || m.bevExtra != null)
        return (m.bevFo||0) + (m.bevOvb||0) + (m.bevExtra||0);
    return m.bev != null ? m.bev : null;
}
let pzYear = new Date().getFullYear();
let pzData = { kezdo:{}, months:{} };
const pzKey = () => 'sf_penzugyek_' + (window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid) || 'local');
// Üresen hagyott mező = nincs adat (null), nem nulla – enélkül a "még nem
// töltöttem ki" és a "tényleg nulla volt" nem lenne megkülönböztethető.
function pzNum(v){
    const s = String(v == null ? '' : v).replace(/\s/g,'').replace(/,/g,'.').replace(/[^\d.\-]/g,'');
    if(s === '') return null;
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
}
// ezres tagolás a négyjegyű számoknál is (8 900 Ft), ahogy a nagyobbaknál
const PZ_FT_FMT = new Intl.NumberFormat('hu-HU', { useGrouping: 'always' });
const pzFt = n => n == null ? '—' : PZ_FT_FMT.format(Math.round(n));
const pzSum = (arr, k) => { let s = null; arr.forEach(m => { if(m[k] != null) s = (s||0) + m[k]; }); return s; };
function pzMonths(year){
    const key = String(year);
    if(!pzData.months[key]) pzData.months[key] = PZ_MONTHS.map(()=>({}));
    const arr = pzData.months[key];
    while(arr.length < 12) arr.push({});
    return arr;
}
// Az évnyitó vagyon: ha nincs megadva, az előző év záró vagyona folytatódik.
function pzKezdo(year){
    const k = pzData.kezdo[String(year)];
    if(k != null) return k;
    const prev = pzData.months[String(year-1)];
    if(!prev) return 0;
    return pzZaro(year-1);
}
function pzZaro(year){
    const arr = pzData.months[String(year)];
    if(!arr) return 0;
    return (pzData.kezdo[String(year)] != null ? pzData.kezdo[String(year)] : pzKezdo(year))
        + arr.reduce((s,m)=> s + (m.fel || 0), 0);
}
// Egy év sorai a számolt mezőkkel (megmaradt, kumulált vagyon terv/tény).
function pzRows(year){
    const arr = pzMonths(year);
    let vT = pzKezdo(year), vE = pzKezdo(year);
    return arr.map((m,i) => {
        const bev = pzBev(m), bevT = pzBevT(m);
        const megmaradt = (bev != null && m.kolt != null) ? bev - m.kolt : null;
        vT += (m.felT || 0); vE += (m.fel || 0);
        // Többet tett félre, mint amennyi maradt – elírás vagy megtakarításhoz nyúlt.
        const tulkoltes = (megmaradt != null && m.fel != null && m.fel > megmaradt);
        // Ahol nincs kézzel beírt költség-terv, ott a havi keretek összege a terv
        // (csak a folyó évtől: a múlt évek tervét utólag nem írjuk át).
        const keret = (m.koltT == null && year >= new Date().getFullYear()) ? pzKeretOssz() : 0;
        const koltT = keret > 0 ? keret : m.koltT;
        return { ...m, i, bev, bevT, koltT, koltTKeret: keret > 0, megmaradt, vagyonT:vT, vagyon:vE, tulkoltes };
    });
}

function renderPenzugyek(){
    const tab = document.getElementById('pzTable');
    if(!tab) return;
    if(pzView === 'terv') pzTervSyncEv(pzYear);
    const rows = pzRows(pzYear);
    const now = new Date();
    const curIdx = (now.getFullYear() === pzYear) ? now.getMonth() : -1;

    // --- évválasztó ---
    const seg = document.getElementById('pzYearSeg');
    const thisYear = now.getFullYear();
    if(seg) seg.innerHTML = [thisYear-1, thisYear, thisYear+1]
        .map(y => `<button data-pzyear="${y}"${y===pzYear?' class="active"':''}>${y}</button>`).join('');
    const kezdoInp = document.getElementById('pzKezdo');
    if(kezdoInp && document.activeElement !== kezdoInp) kezdoInp.value = pzData.kezdo[String(pzYear)] != null ? pzFt(pzData.kezdo[String(pzYear)]) : '';

    // --- havi tábla ---
    // A tény a tervhez képest. BEVÉTELNÉL és félretettnél a több a jó, KÖLTSÉGNÉL
    // viszont a kevesebb – ezért a költség oszlop fordítva értékel. Ha nincs terv
    // (üres vagy nulla), akkor nincs mihez mérni: marad színezetlenül; ahogy akkor
    // is, ha a tény még hiányzik (a hátralévő hónapok).
    const pzHit = (teny, terv, kevesebbAJo) => {
        if(terv == null || terv === 0 || teny == null) return '';
        return (kevesebbAJo ? teny <= terv : teny >= terv) ? 'hit' : 'miss';
    };
    const PZ_NAPLOS = ['bevFo','bevOvb','bevExtra','kolt'];
    // Egy cellában a tény (felül, zöld/piros a tervhez mérten) és alatta kicsiben a terv – mindkettő szerkeszthető.
    const inp = (r, f, cls = '') => {
        const naplos = r.naplo && PZ_NAPLOS.includes(f), keretbol = f === 'koltT' && r.koltTKeret;
        const cim = naplos ? ' readonly title="A Tranzakciókból számolva – ott módosítsd a tételeket"'
                  : keretbol ? ' title="A havi keretek összege. Írj be számot, ha ebben a hónapban mást tervezel."' : '';
        const c = [cls, keretbol ? 'keretbol' : '', naplos ? 'naplos' : ''].filter(Boolean).join(' ');
        return `<input type="text" inputmode="numeric"${c ? ` class="${c}"` : ''} data-pz="${f}" data-pzm="${r.i}"${cim} aria-label="${PZ_MONTHS[r.i]} – ${f.endsWith('T') ? 'terv' : 'tény'}" value="${r[f]!=null?esc(pzFt(r[f])):''}" placeholder="—">`;
    };
    const par = (r, f, fT, st, cls = '') => `<td class="pz-2${st ? ' ' + st : ''}${cls ? ' ' + cls : ''}">${inp(r, f, 'teny')}<label class="pz-tv" title="Terv">${inp(r, fT, 'plan')}</label></td>`;
    const calc2 = (t, p, st) => `<td class="pz-2 calc${st ? ' ' + st : ''}"><b${t == null ? ' class="empty"' : ''}>${pzFt(t)}</b><span class="pz-tv" title="Terv"><b>${pzFt(p)}</b></span></td>`;
    const ossz2 = (t, p, st) => `<td class="pz-2${st ? ' ' + st : ''}"><b>${pzFt(t)}</b><span class="pz-tv" title="Terv"><b>${pzFt(p)}</b></span></td>`;
    tab.classList.add('pz-tab2');
    tab.innerHTML = `<thead>
        <tr><th class="l">Hónap</th><th>Főállás</th><th>Mellékállás</th><th title="Nem tervezett bevétel – csak tény oldala van">Extra</th><th class="sep">Összes bevétel</th><th>Költség</th><th class="sep">Megmaradt</th><th>Félretett</th><th class="sep">Vagyon</th></tr>
    </thead><tbody>${rows.map(r => {
        const ar = (r.felT && r.fel != null) ? r.fel / r.felT : null;
        const pill = ar == null ? '' : ar >= 1 ? 'fel-ok' : ar >= 0.8 ? 'fel-warn' : 'fel-bad';
        return `<tr${r.i===curIdx?' class="now"':''}>
            <td class="l">${PZ_MONTHS[r.i]}</td>
            ${par(r,'bevFo','bevFoT',pzHit(r.bevFo,r.bevFoT))}
            ${par(r,'bevOvb','bevOvbT',pzHit(r.bevOvb,r.bevOvbT))}
            <td class="pz-2 extra">${inp(r,'bevExtra','teny')}</td>
            ${calc2(r.bev, r.bevT, pzHit(r.bev,r.bevT) + ' sep')}
            ${par(r,'kolt','koltT',pzHit(r.kolt,r.koltT,true))}
            <td class="calc sep${r.megmaradt==null?' empty':''}${(r.megmaradt||0)<0?' miss':''}">${pzFt(r.megmaradt)}</td>
            <td class="pz-2 felcell ${pill}"><div class="pz-felwrap">${r.tulkoltes?'<span class="pz-flag" title="Többet tettél félre, mint amennyi megmaradt – ellenőrizd a számokat.">!</span>':''}${inp(r,'fel','teny')}</div><label class="pz-tv" title="Terv">${inp(r,'felT','plan')}</label></td>
            <td class="vagyon sep">${pzFt(r.vagyon)}</td>
        </tr>`;
    }).join('')}</tbody>
    <tfoot><tr>
        <td class="l">Összesen</td>
        ${ossz2(pzSum(rows,'bevFo'), pzSum(rows,'bevFoT'), pzHit(pzSum(rows,'bevFo'),pzSum(rows,'bevFoT')))}
        ${ossz2(pzSum(rows,'bevOvb'), pzSum(rows,'bevOvbT'), pzHit(pzSum(rows,'bevOvb'),pzSum(rows,'bevOvbT')))}
        <td class="pz-2 extra"><b>${pzFt(pzSum(rows,'bevExtra'))}</b></td>
        ${ossz2(pzSum(rows,'bev'), pzSum(rows,'bevT'), pzHit(pzSum(rows,'bev'),pzSum(rows,'bevT')) + ' sep')}
        ${ossz2(pzSum(rows,'kolt'), pzSum(rows,'koltT'), pzHit(pzSum(rows,'kolt'),pzSum(rows,'koltT'),true))}
        <td class="sep">${pzFt(pzSum(rows,'megmaradt'))}</td>
        ${ossz2(pzSum(rows,'fel'), pzSum(rows,'felT'), pzHit(pzSum(rows,'fel'),pzSum(rows,'felT')))}
        <td class="vagyon sep">${pzFt(rows[11].vagyon)}</td>
    </tr></tfoot>`;

    renderPzKpis(rows);
    renderPzChart(rows);
    renderPzFive();
    renderPuTerv(rows, curIdx);
}

// ---- Tervező (Stoa): egy fő szám sávval, az év havi oszlopai, mellette a kiválasztott hónap szerkeszthető terve és ténye, tömör év-táblázat ----
let puTervHo = null, puTervG = 'havi';
function renderPuTerv(rows, curIdx){
    const host = document.getElementById('puTerv'); if(!host) return;
    if(puTervHo == null) puTervHo = curIdx >= 0 ? curIdx : 0;
    const felT = pzSum(rows, 'felT') || 0, fel = pzSum(rows, 'fel') || 0, megm = pzSum(rows, 'megmaradt'), bev = pzSum(rows, 'bev'), kolt = pzSum(rows, 'kolt');
    const bevT = pzSum(rows, 'bevT'), koltT = pzSum(rows, 'koltT');
    // A megmaradtból az a rész, ami még nincs félretéve; ezzel együtt látszik, hol tart az évi cél.
    const szabad = Math.max(0, (megm || 0) - fel), eddig = fel + szabad, hatra = Math.max(0, felT - eddig);
    const kd = (c, l, v) => `<div><i class="${c}"></i><span><em>${l}</em><b>${v}</b></span></div>`;
    const van = megm != null || fel > 0, minusz = !fel && (megm || 0) < 0;
    const hos = `<section class="pu-hos oszlop"><div class="fs"><div><span class="c">${pzYear}-${[1, 2, 4, 5, 7, 9].includes(pzYear % 10) ? 'ben' : 'ban'} ${minusz ? 'hiányzik' : fel ? 'megmaradt és félretett' : 'megmaradt'}</span><b class="sz">${van ? puFt(minusz ? Math.abs(megm) : eddig) : '—'}</b></div>
            <div class="j">${felT ? `<span class="a">${Math.round(eddig / felT * 100)}%-a az évi célnak</span><span class="h">${puFt(felT)} félretételt terveztél</span>` : '<span class="h">Írd be a havi félretételi tervet, és itt látod, hol tartasz.</span>'}</div></div>
        ${felT ? `<div class="pu-harmas" role="img" aria-label="Félretéve ${puFt(fel)}, megmaradt, de nincs félretéve ${puFt(szabad)}, a célig hiányzik ${puFt(hatra)}">${fel ? `<i class="el" style="flex-grow:${fel}"></i>` : ''}${szabad ? `<i class="fo" style="flex-grow:${szabad}"></i>` : ''}${hatra ? `<i class="sz" style="flex-grow:${hatra}"></i>` : ''}</div>` : ''}
        <div class="pu-harmas-j">${kd('el', 'Félretéve', puFt(fel))}${kd('fo', 'Megmaradt, nincs félretéve', puFt(szabad))}${felT ? kd('sz', 'A célig hiányzik', puFt(hatra)) : ''}</div></section>`;
    // Az év oszlopai: a teljes oszlop a bevétel, benne a kiadás; a vonalka a tervezett bevétel.
    const max = Math.max(1, ...rows.map(x => Math.max(x.bev || 0, x.kolt || 0, x.bevT || 0))), H = innerWidth <= 760 ? 150 : 205, px = v => Math.round(Math.max(0, v) / max * H), ph = v => `calc(var(--pu-oh, ${H}px) * ${(Math.max(0, v) / max).toFixed(4)})`;
    const mil = v => { const a = Math.abs(v), e = v < 0 ? '−' : '+'; return a >= 1e6 ? e + (a / 1e6).toFixed(1).replace('.', ',') + ' M' : e + Math.round(a / 1000) + ' e'; };
    const oszlop = `<div class="pu-osz pu-ev">${rows.map(x => { const b = x.bev || 0, k = x.kolt || 0, m = b - k, tele = x.bev != null || x.kolt != null;
        return `<button type="button" data-putervho="${x.i}" class="${x.i === puTervHo ? 'on' : ''}" aria-pressed="${x.i === puTervHo}" aria-label="${PZ_MONTHS[x.i]}: bevétel ${puFt(b)}, kiadás ${puFt(k)}${x.bevT != null ? `, tervezett bevétel ${puFt(x.bevT)}` : ''}">
            <em class="${tele && m < 0 ? 'pu-rossz' : ''}">${tele ? mil(m) : '–'}</em><span class="o" style="height:var(--pu-oh, ${H}px)">${x.bevT ? `<u style="bottom:${ph(x.bevT)}"></u>` : ''}${m > 0 ? `<i class="ma" style="height:${ph(m)}"></i>` : ''}<i class="ki" style="height:${ph(k)}"></i></span><span class="h">${PZ_MONTHS[x.i].slice(0, 3)}</span></button>`; }).join('')}</div>`;
    const seg = [['havi', 'Havonta'], ['vagyon', 'Vagyon']].map(([k, n]) => `<button type="button" data-putervg="${k}" class="${puTervG === k ? 'on' : ''}" aria-pressed="${puTervG === k}">${n}</button>`).join('');
    const abra = `<section class="pu-k pu-terv-abra"><div class="pu-fej"><h3>${puTervG === 'havi' ? 'Bevétel és kiadás' : 'Felépített vagyon'}</h3>
            ${puTervG === 'havi' ? '<span class="pu-jelm"><span><i class="ki"></i>Kiadás</span><span><i class="ma"></i>Megmaradt</span><span><i class="tv"></i>Bevételi terv</span></span>' : ''}<div class="pu-seg" role="group" aria-label="Grafikon">${seg}</div></div>
        ${puTervG === 'havi' ? oszlop : `${fel ? '' : '<p class="pu-ures">Még nincs beírva félretett összeg, ezért a tény vonala az évnyitó vagyonon áll.</p>'}<div class="pu-vgorbe">${(document.getElementById('pzChartWrap') || {}).innerHTML || ''}</div>`}</section>`;
    // A kiválasztott hónap: ugyanazok a mezők, mint a részletes táblázatban (data-pz / data-pzm), ezért ugyanúgy mentenek.
    const x = rows[puTervHo], naplos = f => x.naplo && ['bevFo', 'bevOvb', 'bevExtra', 'kolt'].includes(f);
    const mezo = (f, n) => `<input type="text" inputmode="numeric" data-pz="${f}" data-pzm="${x.i}" aria-label="${PZ_MONTHS[x.i]}, ${n}"${naplos(f) ? ' readonly title="A Tranzakciókból számolva – ott módosítsd a tételeket"' : f === 'koltT' && x.koltTKeret ? ' class="keretbol" title="A havi keretek összege. Írj be számot, ha ebben a hónapban mást tervezel."' : ''} value="${x[f] != null ? esc(pzFt(x[f])) : ''}" placeholder="—">`;
    const ms = (n, a, b) => `<div class="s"><span>${n}</span>${a ? mezo(a, n + ' tény') : '<span></span>'}${b ? mezo(b, n + ' terv') : '<span></span>'}</div>`;
    const honap = `<section class="pu-k pu-terv-ho"><div class="pu-fej"><h3>${PZ_MONTHS[x.i]}</h3><span class="nyil"><button type="button" data-putervho="${x.i - 1}" ${x.i ? '' : 'disabled'} aria-label="Előző hónap">‹</button><button type="button" data-putervho="${x.i + 1}" ${x.i < 11 ? '' : 'disabled'} aria-label="Következő hónap">›</button></span></div>
        <div class="m"><span>${(x.megmaradt || 0) < 0 ? 'Hiány' : 'Megmaradt'}</span><b class="${(x.megmaradt || 0) < 0 ? 'pu-rossz' : ''}">${x.megmaradt == null ? '—' : puFt(Math.abs(x.megmaradt))}</b></div>
        <div class="s fejl"><span></span><span>Tény</span><span>Terv</span></div>
        ${ms('Főállás', 'bevFo', 'bevFoT')}${ms('Mellékállás', 'bevOvb', 'bevOvbT')}${ms('Extra', 'bevExtra', '')}
        <div class="s ossz"><span>Bevétel</span><b>${pzFt(x.bev)}</b><b class="t">${pzFt(x.bevT)}</b></div>
        ${ms('Költség', 'kolt', 'koltT')}${ms('Félretett', 'fel', 'felT')}
        ${x.tulkoltes ? '<p class="pu-figy">Többet tettél félre, mint amennyi megmaradt. Ellenőrizd a számokat.</p>' : ''}${x.naplo ? '<p class="pu-ures">A bevétel és a költség ténye a Tranzakciókból jön.</p>' : ''}</section>`;
    // a tény zöld, ha elérte a tervet, piros, ha nem (a költségnél a kevesebb a jó)
    const hitO = (t, p, kev) => (p == null || p === 0 || t == null) ? '' : (kev ? t <= p : t >= p) ? ' class="pu-hit"' : ' class="pu-miss"';
    const c2 = (a, b, kev) => `<td><b${hitO(a, b, kev)}>${pzFt(a)}</b><small>${b == null ? '' : '<i>terv </i>' + pzFt(b)}</small></td>`;
    const sor = (n, y, o = '') => `<tr ${o}><th scope="row">${n}</th>${c2(y.bev, y.bevT)}${c2(y.kolt, y.koltT, true)}<td><b class="${(y.megmaradt || 0) < 0 ? 'pu-rossz' : ''}">${y.megmaradt != null && y.megmaradt < 0 ? '−' + pzFt(-y.megmaradt) : pzFt(y.megmaradt)}</b></td>${c2(y.fel, y.felT).replace('<td>', '<td class="v">')}<td class="v"><b>${pzFt(y.vagyon)}</b></td></tr>`;
    const tabla = `<section class="pu-k pu-terv-havi"><div class="pu-fej"><h3>Havi bontás</h3></div><div class="pu-tw"><table class="pu-tab"><thead><tr><th scope="col">Hónap</th><th scope="col">Bevétel</th><th scope="col">Költség</th><th scope="col">Megmaradt</th><th scope="col" class="v">Félretett</th><th scope="col" class="v">Vagyon</th></tr></thead>
        <tbody>${rows.map(y => sor(`<button type="button" data-putervho="${y.i}">${PZ_MONTHS[y.i]}</button>`, y, `data-putervho="${y.i}" class="${y.i === puTervHo ? 'on' : ''}"`)).join('')}</tbody>
        <tfoot>${sor('Összesen', { bev, bevT, kolt, koltT, megmaradt: megm, fel: pzSum(rows, 'fel'), felT: pzSum(rows, 'felT'), vagyon: rows[11].vagyon })}</tfoot></table></div></section>`;
    // Öt éves terv (mint a Notionben): évente tervezett bevétel és költés → megtakarítás → halmozott vagyon,
    // mindegyik mellett a tény a havi sorokból (zöld, ha elérte a tervet; a költésnél a kevesebb a jó).
    // Ha egy évre nincs külön beírva, a havi tervek összege a terv (szaggatott kerettel).
    const most = new Date().getFullYear(), evek = [-1, 0, 1, 2, 3, 4].map(d => most + d);
    const otAdat = y => (pzData.ot || {})[String(y)] || {};
    let vT = null, vE = null; const oss = { bT:0, b:0, kT:0, k:0, mT:0, m:0 };
    const ftE = v => v == null ? '—' : (v < 0 ? '−' + pzFt(-v) : pzFt(v));
    const otSor = y => { const q = pzRows(y), o = otAdat(y);
        const hb = pzSum(q, 'bevT'), hk = pzSum(q, 'koltT'), b = pzSum(q, 'bev'), k = pzSum(q, 'kolt');
        const bT = o.bevT != null ? o.bevT : hb, kT = o.koltT != null ? o.koltT : hk;
        const mT = bT != null || kT != null ? (bT || 0) - (kT || 0) : null, m = b != null || k != null ? (b || 0) - (k || 0) : null;
        if(vT == null){ vT = pzKezdo(y); vE = pzKezdo(y); }
        vT += mT || 0; const eddig = y <= most; if(eddig) vE = q[11].vagyon;
        oss.bT += bT || 0; oss.b += b || 0; oss.kT += kT || 0; oss.k += k || 0; oss.mT += mT || 0; oss.m += m || 0;
        const mezo = (f, v, havi) => `<input type="text" inputmode="numeric" class="pu-ot-in${o[f] != null ? '' : ' havi'}" data-pzot="${y}|${f}" value="${v != null ? esc(pzFt(v)) : ''}" placeholder="—" aria-label="${y} – ${f === 'bevT' ? 'tervezett bevétel' : 'tervezett költés'}"${o[f] == null && havi != null ? ' title="A havi tervek összege. Írj be számot, ha erre az évre mást tervezel."' : ''}>`;
        const teny = (t, p, kev) => eddig ? `<small><i>tény </i><b${hitO(t, p, kev)}>${ftE(t)}</b></small>` : '';
        return `<tr class="${y === pzYear ? 'on' : ''}"><th scope="row">${y}</th>
            <td>${mezo('bevT', bT, hb)}${teny(b, bT)}</td>
            <td>${mezo('koltT', kT, hk)}${teny(k, kT, true)}</td>
            <td><b class="${(mT || 0) < 0 ? 'pu-rossz' : ''}">${ftE(mT)}</b>${teny(m, mT)}</td>
            <td><b>${pzFt(vT)}</b>${eddig ? `<small><i>tény </i><b${hitO(vE, vT)}>${pzFt(vE)}</b></small>` : ''}</td></tr>`; };
    const otBody = evek.map(otSor).join('');
    const ot = `<section class="pu-k pu-terv-ot"><div class="pu-fej"><h3>Felépített vagyon – 5 éves terv <span>évente tervezett bevétel és költés, alatta a tény</span></h3></div><div class="pu-tw"><table class="pu-tab pu-tab-ot"><thead><tr><th scope="col">Év</th><th scope="col">Tervezett bevétel</th><th scope="col">Tervezett költés</th><th scope="col">Megtakarítás</th><th scope="col">Vagyon (év vége)</th></tr></thead><tbody>${otBody}</tbody>
        <tfoot><tr><th scope="row">Összesen</th><td><b>${pzFt(oss.bT)}</b></td><td><b>${pzFt(oss.kT)}</b></td><td><b>${ftE(oss.mT)}</b></td><td></td></tr></tfoot></table></div>
        <p class="pu-ot-megj">A megtakarítás a bevétel és a költés különbsége, a vagyon ebből halmozódik az évnyitó vagyonra. A tény az eddigi évek havi soraiból jön.</p></section>`;
    const fa = host.contains(document.activeElement) ? document.activeElement : null, fk = fa && fa.dataset.pz ? [fa.dataset.pz, fa.dataset.pzm, fa.value] : null;
    const fot = fa && fa.dataset.pzot ? fa.dataset.pzot : null;
    // A részletes táblázat alapból nyitva (egyszer nyitjuk ki; ha bezárod, zárva marad, amíg újra nem töltöd az oldalt).
    const rd = document.querySelector('#pzTerv .pu-reszl'); if(rd && !rd.dataset.nyitva){ rd.dataset.nyitva = '1'; rd.open = true; }
    host.innerHTML = `<div class="pu">${hos}<div class="pu-ket pu-terv-ket">${abra}${honap}</div>${tabla}${ot}</div>`;
    const ujF = fk && host.querySelector(`.pu-terv-ho [data-pz="${fk[0]}"][data-pzm="${fk[1]}"]`);
    if(ujF){ ujF.value = fk[2]; ujF.focus({ preventScroll:true }); }
    const ujO = fot && host.querySelector(`[data-pzot="${fot}"]`); if(ujO){ ujO.focus({ preventScroll:true }); try { ujO.select(); } catch(_){} }
}
document.addEventListener('click', e => {
    const h = e.target.closest('#puTerv [data-putervho]'), g = e.target.closest('#puTerv [data-putervg]');
    if(!h && !g) return;
    if(h){ const i = +h.dataset.putervho; if(i < 0 || i > 11) return; puTervHo = i; } else puTervG = g.dataset.putervg;
    renderPenzugyek();
});

function renderPzKpis(rows){
    const host = document.getElementById('pzKpis'); if(!host) return;
    const felT = pzSum(rows,'felT') || 0, fel = pzSum(rows,'fel') || 0;
    const bevT = pzSum(rows,'bevT') || 0, bev = pzSum(rows,'bev');
    const megmaradt = pzSum(rows,'megmaradt');
    const vagyon = rows[11].vagyon, vagyonT = rows[11].vagyonT;
    const diff = vagyon - vagyonT;
    // Elfolyt: ami megmaradt, de nem került félre – csak a kitöltött hónapokra.
    const elfolyt = megmaradt == null ? null : Math.max(0, megmaradt - rows.reduce((s,r)=> s + (r.megmaradt!=null && r.fel!=null ? r.fel : 0), 0));
    const felAr = felT ? Math.round(fel/felT*100) : null;
    const bevAr = bevT && bev != null ? Math.round(bev/bevT*100) : null;
    const kpi = (cls,lab,val,sub) => `<div class="pz-kpi ${cls}"><div class="lab">${lab}</div><div class="val">${val}</div><div class="sub">${sub}</div></div>`;
    // Telefonos hős (C terv): az év végi vagyon nagyban, alatta a terv és az eltérés.
    const hos = document.getElementById('pzTervHos');
    if(hos) hos.innerHTML = `<div class="pz-a-hos"><span class="c">Vagyon az év végén</span><b>${vagyon < 0 ? '−' : ''}${pzFt(Math.abs(vagyon))}<small> Ft</small></b>
        <span class="s">terv szerint ${pzFt(vagyonT)} Ft${diff ? ` · <b class="${diff > 0 ? 'poz' : 'neg'}">${diff > 0 ? '+' : '−'}${pzFt(Math.abs(diff))} Ft</b>` : ''}</span></div>`;
    host.innerHTML =
        kpi('', 'Vagyon az év végén', pzFt(vagyon)+' Ft',
            `Terv szerint <b>${pzFt(vagyonT)}</b>${diff?` · <span class="${diff>0?'pz-up':'pz-down'}">${diff>0?'+':''}${pzFt(diff)}</span>`:''}`)
        + kpi(felAr==null?'':felAr>=100?'k-ok':felAr>=80?'k-warn':'k-bad', 'Idén félretéve', pzFt(fel)+' Ft',
            felT ? `${pzFt(felT)}-ből · <b class="${felAr>=100?'pz-up':felAr>=80?'pz-warn':'pz-down'}">${felAr}%</b>` : 'Nincs terv megadva')
        + kpi(bevAr==null?'':bevAr>=100?'k-ok':'k-warn', 'Bevétel', bev==null?'—':pzFt(bev)+' Ft',
            bevT ? `Éves tervből <b>${pzFt(bevT)}</b>${bevAr!=null?` · <b>${bevAr}%</b>`:''}` : 'Nincs terv megadva')
        + kpi(elfolyt ? 'k-bad' : '', 'Elfolyt', elfolyt==null?'—':pzFt(elfolyt)+' Ft', 'Megmaradt, de nem lett félretéve');
}

// Vagyongörbe: terv szaggatott borostyán, tény tömör kék. A színpárt a
// dataviz validátor ellenőrizte (ΔE 30+ minden színtévesztés-típusnál).
function renderPzChart(rows){
    const host = document.getElementById('pzChartWrap'); if(!host) return;
    const mob = innerWidth <= 760, W = mob ? 360 : 620, H = 280, ml = 40, mr = 50, mt = 14, mb = 28;
    const iw = W - ml - mr, ih = H - mt - mb;
    // ELŐREJELZÉS: az eddig KITÖLTÖTT hónapok átlagos félretételével
    // továbbvezetve, hol ér véget az év. Ez a mostani két vonalból nem derül
    // ki: a tény a kitöltött hónap után vízszintesen fut, mintha megállnál.
    // Csak akkor rajzoljuk, ha van mire alapozni ÉS van még hátralévő hónap.
    const kitoltott = rows.filter(r => r.fel != null);
    const utolsoIdx = kitoltott.length ? Math.max(...kitoltott.map(r => r.i)) : -1;
    const atlagFel = kitoltott.length ? kitoltott.reduce((sz,r) => sz + r.fel, 0) / kitoltott.length : 0;
    const elorejelzes = (utolsoIdx >= 0 && utolsoIdx < 11)
        ? rows.map(r => r.i < utolsoIdx ? null : rows[utolsoIdx].vagyon + atlagFel * (r.i - utolsoIdx))
        : null;
    const elorVeg = elorejelzes ? elorejelzes[11] : null;

    const peak = Math.max(rows[11].vagyonT, rows[11].vagyon, elorVeg || 0, ...rows.map(r=>r.vagyon), 1);
    const step = Math.max(1, Math.ceil(peak / 4 / 1000000)) * 1000000;
    const max = Math.ceil(peak / step) * step || step;
    const x = i => ml + (iw * i) / 11;
    const y = v => mt + ih - (ih * Math.max(0,v)) / max;
    const path = key => rows.map((r,i)=>`${i?'L':'M'} ${x(i).toFixed(1)} ${y(r[key]).toFixed(1)}`).join(' ');
    let g = '';
    for(let v = 0; v <= max; v += step){
        g += `<line x1="${ml}" y1="${y(v)}" x2="${ml+iw}" y2="${y(v)}" stroke="#eef2f7" stroke-width="1"/>`;
        g += `<text x="${ml-10}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#6b7a90">${Math.round(v/1000000)}M</text>`;
    }
    rows.forEach((r,i)=>{ g += `<text x="${x(i)}" y="${H-8}" text-anchor="middle" font-size="11" fill="#56627f">${mob && i % 2 ? '' : PZ_MONTHS[i].slice(0,3)}</text>`; });
    g += `<path d="${path('vagyonT')}" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round"/>`;
    if(elorejelzes){
        // A tény vonalának halványabb, pontozott folytatása – ránézésre is
        // látszik, hogy ez nem megtörtént adat, hanem a mostani tempó vetülete.
        const d = elorejelzes.map((v,i) => v == null ? '' : `${i===utolsoIdx?'M':'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).filter(Boolean).join(' ');
        g += `<path d="${d}" fill="none" stroke="#1f5fd0" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round" opacity=".55"/>`;
        g += `<circle cx="${x(11)}" cy="${y(elorVeg)}" r="4" fill="#fff" stroke="#1f5fd0" stroke-width="2" opacity=".75"><title>Előrejelzés az év végére: ${pzFt(Math.round(elorVeg))} Ft – a kitöltött ${kitoltott.length} hónap átlagos félretételével számolva</title></circle>`;
    }
    g += `<path d="${path('vagyon')}" fill="none" stroke="#1f5fd0" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    rows.forEach((r,i)=>{ g += `<circle cx="${x(i)}" cy="${y(r.vagyon)}" r="4" fill="#1f5fd0" stroke="#fff" stroke-width="2"><title>${PZ_MONTHS[i]}: ${pzFt(r.vagyon)} Ft (terv ${pzFt(r.vagyonT)})</title></circle>`; });
    const lbl = n => (n/1000000).toFixed(1).replace('.',',') + 'M';
    g += `<text x="${x(11)+9}" y="${y(rows[11].vagyonT)+4}" font-size="12" font-weight="700" fill="#d97706">${lbl(rows[11].vagyonT)}</text>`;
    g += `<text x="${x(11)+9}" y="${y(rows[11].vagyon)+4}" font-size="12" font-weight="700" fill="#1f5fd0">${lbl(rows[11].vagyon)}</text>`;
    // A címke csak akkor kerül ki, ha nem takarja a tény feliratát.
    if(elorejelzes && Math.abs(y(elorVeg) - y(rows[11].vagyon)) > 14)
        g += `<text x="${x(11)+9}" y="${y(elorVeg)+4}" font-size="12" font-weight="700" fill="#1f5fd0" opacity=".6">${lbl(elorVeg)}</text>`;
    host.innerHTML = `<div class="pz-legend">
            <span class="pz-lg"><i style="border-top-color:#d97706;border-top-style:dashed;"></i>Terv</span>
            <span class="pz-lg"><i style="border-top-color:#1f5fd0;"></i>Tény</span>
            ${elorejelzes ? `<span class="pz-lg" title="A kitöltött hónapok átlagos félretételével továbbvezetve"><i style="border-top-color:#1f5fd0;border-top-style:dotted;opacity:.6;"></i>Előrejelzés</span>` : ''}
        </div>
        <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Vagyon alakulása ${pzYear}-ben, terv és tény">${g}</svg>`;
}

function renderPzFive(){
    const host = document.getElementById('pzFive'); if(!host) return;
    const thisYear = new Date().getFullYear();
    const years = [];
    for(let y = thisYear-1; y <= thisYear+3; y++) years.push(y);
    host.innerHTML = years.map(y => {
        const rows = pzRows(y);
        const bevT = pzSum(rows,'bevT'), felT = pzSum(rows,'felT'), fel = pzSum(rows,'fel');
        const ures = bevT == null && felT == null && fel == null;
        const ar = (felT && fel != null) ? fel/felT : null;
        return `<div class="pz-yr${y<thisYear?' past':''}${y===thisYear?' cur':''}">
            <div class="y">${y}${y===thisYear?' · folyamatban':''}</div>
            <div class="row"><span>Bevétel terv</span><b class="${bevT==null?'pz-empty':''}">${pzFt(bevT)}</b></div>
            <div class="row"><span>Félretenni</span><b class="${felT==null?'pz-empty':''}">${pzFt(felT)}</b></div>
            <div class="row"><span>Ebből tény</span><b class="${fel==null?'pz-empty':ar==null?'':ar>=1?'pz-up':ar>=0.8?'pz-warn':'pz-down'}">${pzFt(fel)}</b></div>
            <div class="vag"><span>Vagyon</span><b${ures?' class="pz-empty"':''}>${ures?'—':pzFt(pzRows(y)[11].vagyon)}</b></div>
        </div>`;
    }).join('');
}

/* ===================== KÖLTÉS- ÉS BEVÉTEL-KÖVETŐ =====================
   A tervező havi ÖSSZEGEKKEL dolgozik. A követőbe tételesen kerül be, mire
   ment el a pénz és honnan jött – az összegzés pedig egy gombbal átemelhető
   a tervezőbe. Így a "Elfolyt" KPI végre megválaszolható: nem csak azt
   mutatja, hogy hiányzik pénz, hanem meg is találod, hol.                  */

// Kiindulási kategóriák. NEM kőbe vésett: a felhasználó bármikor átírhatja,
// és a mentett katalógus felülírja ezt. A bevétel-kategóriáknál a harmadik
// elem mondja meg, a tervező MELYIK oszlopába kerüljön az összeg.
/* ---- SAJÁT IKONKÉSZLET ----
   Az emojik minden rendszeren másképp néznek ki, és nem illenek az app
   vonalas ikonjaihoz. Ezek ugyanabban a stílusban készültek, mint az
   oldalsáv ikonjai (24×24, 2-es vonal, currentColor), a színt a kategória
   jelvénye adja. Kulcs → [felirat, SVG-belső]. */
const PZ_IKONOK = {
    cimke:      ['Címke', '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.3"/>'],
    ajandek:    ['Ajándék', '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/><path d="M12 8C9 8 6.5 6.8 7.3 4.6 8.2 2.6 11 4.5 12 8zM12 8c3 0 5.5-1.2 4.7-3.4C15.8 2.6 13 4.5 12 8z"/>'],
    auto:       ['Autó', '<path d="M5 17H4a1 1 0 0 1-1-1v-3.5L5 8a2 2 0 0 1 1.8-1.2h10.4A2 2 0 0 1 19 8l2 4.5V16a1 1 0 0 1-1 1h-1M9 17h6M3 12.5h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'],
    uzemanyag:  ['Tankolás', '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3"/>'],
    pajzs:      ['Biztosítás', '<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>'],
    egeszseg:   ['Egészség', '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/><path d="M12 10.5v5M9.5 13h5"/>'],
    gyogyszer:  ['Gyógyszer', '<path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l6.9-6.9a4.95 4.95 0 0 1 7 7z"/><path d="m7 10 7 7"/>'],
    doboz:      ['Doboz', '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>'],
    jegy:       ['Jegy', '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 8v2M14 11.5v1M14 14v2"/>'],
    etel:       ['Étel', '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2 1-3 3.5-3 7v3h3"/>'],
    kave:       ['Kávé', '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>'],
    kosar:      ['Bevásárlás', '<path d="M3 6h2l2.2 10.2a1 1 0 0 0 1 .8h9.1a1 1 0 0 0 1-.8L20 9H6"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>'],
    aktataska:  ['Aktatáska', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>'],
    iroda:      ['Iroda', '<rect x="4" y="3" width="11" height="18" rx="1"/><path d="M15 9h4a1 1 0 0 1 1 1v11M8 7h3M8 11h3M8 15h3M3 21h18"/>'],
    epulet:     ['Cég', '<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 10h1M14 10h1M9 14h1M14 14h1M10.5 21v-3h3v3"/>'],
    bank:       ['Bank', '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>'],
    kozlekedes: ['Közlekedés', '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 17l-2 4M15 17l2 4M9 14h.01M15 14h.01"/>'],
    erme:       ['Megtakarítás', '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 10v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4M5 14v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4"/>'],
    grafikon:   ['Befektetés', '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>'],
    oktatas:    ['Oktatás', '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3V11M21.5 9v5"/>'],
    konyv:      ['Könyv', '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14"/>'],
    otthon:     ['Otthon', '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>'],
    sulyzo:     ['Sport', '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'],
    ember:      ['Személyes', '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>'],
    ollo:       ['Fodrász', '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 20 20M8.1 15.9 20 4"/>'],
    villam:     ['Rezsi', '<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z"/>'],
    pohar:      ['Szórakozás', '<path d="M8 3h8l-1 7a3 3 0 0 1-6 0z"/><path d="M12 13v8M8.5 21h7"/>'],
    jatek:      ['Játék', '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 12.5h3M8.5 11v3M15 11.5h.01M17 13.5h.01"/>'],
    repulo:     ['Utazás', '<path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-4.5z"/>'],
    taska:      ['Vásárlás', '<path d="M5 8h14l-1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>'],
    ruha:       ['Ruha', '<path d="M8 3 3.5 6l2 4 2-1v12h9V9l2 1 2-4L16 3a4 4 0 0 1-8 0z"/>'],
    penz:       ['Készpénz', '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5h.01M18 14.5h.01"/>'],
    szamla:     ['Számla', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'],
    kartya:     ['Kártya', '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>'],
    penztarca:  ['Pénztárca', '<path d="M19 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v3M3 6v12a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3"/><path d="M21 12h-4a2 2 0 0 0 0 4h4z"/>'],
    ismetles:   ['Ismétlődő', '<path d="M17 2.5 20.5 6 17 9.5"/><path d="M3.5 11V9.5A3.5 3.5 0 0 1 7 6h13.5M7 21.5 3.5 18 7 14.5"/><path d="M20.5 13v1.5A3.5 3.5 0 0 1 17 18H3.5"/>'],
    zene:       ['Zene', '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'],
    felho:      ['Felhő', '<path d="M7 18a4.5 4.5 0 1 1 .8-8.9A6 6 0 0 1 19.5 11 3.5 3.5 0 0 1 18 18z"/>'],
    telefon:    ['Telefon', '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>'],
    tv:         ['Streaming', '<rect x="2.5" y="5" width="19" height="13" rx="2"/><path d="m10 9 5 2.5-5 2.5z"/><path d="M8 21h8"/>'],
    wifi:       ['Internet', '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0"/><path d="M12 19.5h.01"/>'],
    laptop:     ['Szoftver', '<rect x="4" y="4.5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>'],
    naptar:     ['Naptár', '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>'],
    csillag:    ['Csillag', '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'],
    szumma:     ['Összes', '<path d="M18 5H6l6 7-6 7h12"/>'],
    racs:       ['Elrendezés', '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'],
    importal:   ['Import', '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'],
    csuszka:    ['Keretek', '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'],
    szuro:      ['Szűrők', '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>'],
    kereses:    ['Keresés', '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'],
    atutal:     ['Átutalás', '<path d="M4 8h14M14 4l4 4-4 4"/><path d="M20 16H6M10 12l-4 4 4 4"/>'],
};
// A korábbi (emojis) katalógus automatikus átfordítása – aki már mentett
// saját kategóriákat, annál se maradjon emoji.
const PZ_EMOJI_KULCS = {
    '🎁':'ajandek', '🚗':'auto', '🛡️':'pajzs', '🛡':'pajzs', '🩺':'egeszseg', '🧺':'doboz', '🎭':'jegy', '🍽️':'etel', '🍽':'etel',
    '👔':'aktataska', '🏦':'bank', '🚊':'kozlekedes', '💰':'erme', '🎓':'oktatas', '🏠':'otthon', '💼':'iroda',
    '⚽':'sulyzo', '🧍':'ember', '⚡':'villam', '🍻':'pohar', '✈️':'repulo', '✈':'repulo', '🛍️':'taska', '🛍':'taska',
    '🏢':'epulet', '🧾':'szamla', '💵':'penz', '🏷️':'cimke', '🏷':'cimke', '👛':'penztarca', '🐖':'erme', '💳':'kartya', '🔁':'ismetles',
};
const pzIkonKulcs = i => PZ_IKONOK[i] ? i : (PZ_EMOJI_KULCS[i] || i || 'cimke');
// SVG a kulcsból. Ismeretlen értéknél (kézzel beírt emoji) a szöveget adja
// vissza, így a régi adat sem tűnik el.
function pzSvg(i){
    const k = pzIkonKulcs(i), d = PZ_IKONOK[k];
    if(d){ const st = window.stoaIkon('pz', k); if(st) return st; }
    return d ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d[1]}</svg>` : esc(String(i));
}
const pzIk = (i, c) => `<i class="pz-ikon sz-${esc(c || 'szurke')}">${pzSvg(i)}</i>`;
// Ikonválasztó rács – a kategória-, az előfizetés- és a tárca-szerkesztő közös eleme.
const pzIkonRacsHtml = (aktiv, c) => `<div class="pz-ikonracs">${Object.entries(PZ_IKONOK).map(([k,[cim]]) =>
    `<button type="button" class="pz-ikonv${pzIkonKulcs(aktiv)===k?' on':''}" data-pzikon="${k}" title="${esc(cim)}" aria-label="${esc(cim)}">${pzIk(k, c)}</button>`).join('')}</div>`;

// Az Utazás alkategóriái – a meglévő katalógusokba is bekerülnek (lásd pzKatUtazasPotol).
const PZ_UTAZAS_AL = ['Szállás','Repülőjegy','Helyi közlekedés','Autóbérlés','Étkezés','Programok','Utasbiztosítás','Vásárlás','Nyaralás','Egyéb'];
// Általános alap-katalógus: ezt kapja, akinek még nincs saját kategória-listája. Szándékosan
// nincs benne személyes tétel (cégnév, autótípus, konkrét szolgáltató) – mindenki a sajátjával bővíti.
// A már elmentett katalógusokat ez nem érinti (azok a szerveren / a böngészőben élnek).
const PZ_KAT_ALAP = {
    kiadas: [
        { n:'Ajándék',        i:'ajandek', c:'lila',       al:['Évforduló','Karácsony','Születésnap','Egyéb'] },
        { n:'Autó',           i:'auto', c:'palaszurke',    al:['Tankolás','Parkolás','Autópálya matrica','Biztosítás','Szerviz / karbantartás','Mosás','Adó','Parkolási bírság','Autóvásárlás'] },
        { n:'Biztosítás',     i:'pajzs', c:'piros',        al:['Életbiztosítás','Lakásbiztosítás','Egészségbiztosítás','Egyéb'] },
        { n:'Egészség',       i:'egeszseg', c:'rozsa',     al:['Gyógyszer','Orvos','Fogorvos','Vitamin','Egyéb'] },
        { n:'Egyéb',          i:'doboz', c:'szurke',       al:[] },
        { n:'Étel',           i:'etel', c:'zold',          al:['Élelmiszer','Étterem','Rendelés','Reggeli','Ebéd','Vacsora','Nassolnivaló','Egyéb'] },
        { n:'Hitel',          i:'bank', c:'piros',         al:['Lakáshitel','Autóhitel','Személyi kölcsön','Diákhitel'] },
        { n:'Közlekedés',     i:'kozlekedes', c:'sarga',   al:['Tömegközlekedés','Vonat','Taxi','Car sharing'] },
        { n:'Megtakarítás',   i:'erme', c:'zold',          al:['Megtakarítás','Nyugdíj-megtakarítás','Befektetés'] },
        { n:'Oktatás',        i:'oktatas', c:'borostyan',  al:['Tandíj','Tanfolyam','Könyv','Egyéb'] },
        { n:'Otthon',         i:'otthon', c:'rozsa',       al:['Lakbér / albérlet','Rezsi','Közös költség','Háztartás','Állatok','Egyéb'] },
        { n:'Sport',          i:'sulyzo', c:'kek',         al:['Edzőterem','Futás','Kerékpározás','Úszás','Felszerelés','Verseny','Egyéb'] },
        { n:'Személyes',      i:'ember', c:'turkiz',       al:['Fodrász','Kozmetika','Masszázs','Személyiségfejlesztés','Egyéb'] },
        { n:'Szolgáltatások', i:'villam', c:'piros',       al:['Telefon','Internet','Streaming','Felhőtárhely','Bankköltség','Egyéb'] },
        { n:'Szórakozás',     i:'pohar', c:'kek',          al:['Baráti összejövetel','Koncert / fesztivál','Mozi','Rendezvény','Alkohol','Egyéb'] },
        { n:'Utazás',         i:'repulo', c:'borostyan',   al:PZ_UTAZAS_AL.slice() },
        { n:'Vállalkozás',    i:'aktataska', c:'sotet',    al:['Adó','Áfa','Könyvelő','Számlavezetés','Ügyvéd','Egyéb'] },
        { n:'Vásárlás',       i:'taska', c:'lila',         al:['Ruha','Cipő','Kiegészítő','Elektronika','Bútor / barkácsolás','App','Egyéb'] },
    ],
    bevetel: [
        { n:'Munkabér',       i:'epulet', c:'zold', cel:'fo',    al:[] },
        { n:'Vállalkozás',    i:'szamla', c:'zold', cel:'fo',    al:[] },
        { n:'Extra bevétel',  i:'penz', c:'zold', cel:'extra',   al:['Ajándék','Visszatérítés','Egyéb'] },
    ],
};
// A badge-színek DÍSZÍTŐ azonosítók, nem adatot kódolnak – ezért lehet belőlük
// 20-nál is több. Ahol SZÁM függ a színtől (bevétel/kiadás/egyenleg), ott a
// szín mellett mindig van ikon és felirat is: a piros és a zöld
// deuteranópiánál alig különbözik (ΔE 5,0), színre bízni nem szabad.
const PZ_SZIN = ['szurke','palaszurke','sotet','kek','zold','piros','borostyan','sarga','lila','rozsa','turkiz'];

// A tervező bevételi oszlopai. A belső kulcs (ovb / bevOvb) a mentett adatok miatt marad, csak a felirat általános.
const PZ_CEL_NEV = { fo:'Főállás bevétel', ovb:'Mellékállás bevétel', extra:'Extra bevétel' };

let pzKat = null;                         // katalógus (betöltés után)
let pzTranz = {};                         // "2026-09" -> tételek tömbje
const pzTranzHiba = new Set();            // hónapok, amelyeket nem sikerült a szerverről olvasni
// A Pénzügyek almenüje. A vázlatokon bal oldali almenü van, de az appnak
// MÁR VAN bal oldali menüje – egy második ott csak versenyezne vele. Ezért
// vízszintes fülek, ahogy az Admin lapon is.
// Az Áttekintés a nyitólap. A Hónap (havi keretek) azt mondja meg, mit tehetsz
// még ebben a hónapban; a Tranzakciók (belül: napló) a tárcák és a tételek. Mindkettő tetején gyors rögzítés.
const PZ_TABS = [
    ['attek','Áttekintés'], ['honap','Havi keretek'], ['naplo','Tranzakciók'], ['kimut','Kimutatás'], ['partner','Partnerek'], ['nyilv','Nyilvántartások'], ['terv','Tervező'],
];
const PZ_NYILV = [ ['tarca','Pénztárcák'], ['elofiz','Előfizetések'], ['vagyon','Vagyon'], ['hitel','Hitelek'], ['kint','Kintlévőségek'], ['cel','Megtakarítási célok'], ['kivan','Kívánságlista'] ];
// Amelyik nyilvántartásban van adat, az saját fület kap – ne bújjon el a
// Nyilvántartások alatt. A többi (még üres) a "Továbbiak" fül mögött marad.
const PZ_NYILV_MEZO = { tarca: 'penztarca' };
let pzFejTorzsKert = false;
function pzHasznaltNyilv(){
    const t = pzTorzsData || store.load(pzTKey() + '_torzs', null);
    if(!t){
        if(!pzFejTorzsKert && pzUid()){ pzFejTorzsKert = true; pzLoadTorzs().then(() => { if(prvLap('penzugyek')) renderPzFej(); }).catch(() => {}); }
        return [];
    }
    return PZ_NYILV.filter(([k]) => (t[PZ_NYILV_MEZO[k] || k] || []).length).map(([k]) => k);
}
let pzView = 'attek';                     // a PZ_TABS kulcsai
let pzNyilv = 'tarca';                    // a Nyilvántartások aktív listája
let pzTHo = '';                           // pzMaHo() adja, lásd lentebb

// A dátumokat HELYI idő szerint képezzük. A toISOString() UTC-t ad: Budapesten
// este 22 óra után már a következő napot írná, hónapforduló környékén pedig a
// következő hónapot – a "Ma" gomb és a hónapléptető is mellényúlna.
const pzNapStr = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pzMaStr  = () => pzNapStr(new Date());
const pzMaHo   = () => pzMaStr().slice(0,7);
// Hónapléptetés a kulcson, dátumobjektum nélkül – így nincs időzóna-csúszás.
const pzHoLep = (k, d) => {
    const [y, m] = k.split('-').map(Number);
    const t = (m - 1) + d, ev = y + Math.floor(t / 12), ho = ((t % 12) + 12) % 12;
    return `${ev}-${String(ho + 1).padStart(2, '0')}`;
};
pzTHo = pzMaHo();

const pzUid = () => window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid) || '';
const pzHoNev = k => { const [y,m] = k.split('-'); return `${y}. ${PZ_MONTHS[+m-1]}`; };
const pzTKey = () => 'sf_pztranz_' + pzUid();

// A korábbi verzió tömbként tárolta a kategóriát ([név, alkategóriák, cél]).
// Aki már mentett ilyet, annak se boruljon fel a lapja: felismerjük és
// átalakítjuk. Új mentés már mindig objektum.
// Helyben igazít (nem másol): ha minden hívás új objektumokat adna, a nyitott
// ablakok (pl. Havi keretek) a már eldobott példányokba írnának, és a keret elveszne.
const pzKatSor = x => {
    if(Array.isArray(x)) return { n:x[0], al:x[1] || [], cel:x[2], i:'cimke', c:'szurke' };
    x.al = x.al || []; x.i = pzIkonKulcs(x.i); x.c = x.c || 'szurke';
    if(!x.k) delete x.k;
    return x;
};
// A munkatársak (nem a tulajdonos) kategóriái közül kimaradnak a tulajdonos saját,
// OTP-hez és a saját cégeihez kötődő tételei – az alap-katalógus az ő listájából készült.
// Csak akkor szűrünk, ha a memóriában lévő katalógus biztosan a nézett munkatársé
// (pzCacheUid), nehogy a tulajdonos saját listájából vágjunk le valamit.
const PZ_TULAJ_TETEL = ['Finovate Solutions Kft.', 'Szécsi Márk EV.', 'Alfa Romeo Giulia'];
const pzTulajTetel = n => /\botp\b/i.test(n || '') || PZ_TULAJ_TETEL.includes(n);
const pzMunkatars = () => !!window.sfCurrentUser && (window.sfIsAdmin === false || (!!window.sfViewedUid && window.sfViewedUid !== window.sfCurrentUser.uid));
function pzKatMunkatarsSzur(k){
    const nev = a => typeof a === 'string' ? a : (a && a.n) || '';
    for(const t of ['kiadas', 'bevetel']) k[t] = k[t].filter(x => !pzTulajTetel(x.n)).map(x => { x.al = x.al.filter(a => !pzTulajTetel(nev(a))); return x; });
    // a tulajdonos főállású bevételei kiestek – a munkatársnak egy általános "Munkabér" jár helyettük
    if(!k.bevetel.some(x => x.cel === 'fo')) k.bevetel.unshift({ n:'Munkabér', i:'epulet', c:'zold', cel:'fo', al:[] });
}
function pzKatalogus(){
    if(!pzKat) pzKat = JSON.parse(JSON.stringify(PZ_KAT_ALAP));
    pzKat.kiadas  = (pzKat.kiadas  || []).map(pzKatSor);
    pzKat.bevetel = (pzKat.bevetel || []).map(pzKatSor);
    if(pzMunkatars()){ let sajat = false; try { sajat = pzCacheUid === pzUid(); } catch(e){} if(sajat) pzKatMunkatarsSzur(pzKat); }
    return pzKat;
}
const pzLista = tipus => pzKatalogus()[tipus === 'bev' ? 'bevetel' : 'kiadas'];
const pzKatOf = (tipus, fo) => pzLista(tipus).find(x => x.n === fo) || null;
const pzAlkat = (tipus, fo) => { const k = pzKatOf(tipus, fo); return k ? k.al : []; };
// Melyik tervező-oszlopba tartozik ez a bevétel-kategória?
const pzBevCel = fo => { const k = pzKatOf('bev', fo); return (k && k.cel) || 'extra'; };
// Az ikon a tételeknél és a bontásban is kell – kiadás és bevétel között is keres.
function pzIkon(nev){
    const k = pzKatOf('ki', nev) || pzKatOf('bev', nev);
    return k ? { i:k.i, c:k.c } : { i:'cimke', c:'szurke' };
}

/* ---- TÖRZSADATOK ----
   Mind a négy nyilvántartás EGY dokumentumban, a már meglévő, csak-a-gazdáé
   pz_tranz gyűjteményben. Így nem kell újabb Firestore-szabály – ami annál is
   fontosabb, mert a meglévők még nincsenek közzétéve. Együtt is pár kB. */
let pzTorzsData = null;
const PZ_TORZS_URES = { elofiz:[], vagyon:[], hitel:[], cel:[], penztarca:[], szabalyok:[], ismNem:[], kivan:[], kint:[], szolg:[], ikonSzab:[], cimke:[] };
const PZ_VAGYON_TIP = [['befektetes','Befektetés'],['keszpenz','Készpénz'],['ingatlan','Ingatlan'],['egyeb','Egyéb']];
// Pénztárca = ahol a pénz FIZIKAILAG van (bankszámla, készpénz, digitális
// tárca). Ez más, mint a Vagyon lap: ott a nem likvid dolgok (ingatlan,
// befektetés) vannak. A kettő összege adja az eszközöket.
const PZ_TARCA_TIP = [
    ['bank','Bankszámla','bank'], ['keszpenz','Készpénz','penztarca'],
    ['megtakaritas','Megtakarítás','erme'], ['kartya','Kártya / digitális','kartya'],
];
const pzTarcaTip = k => PZ_TARCA_TIP.find(x => x[0] === k) || PZ_TARCA_TIP[0];
const pzTarcaOssz = () => pzTorzsGet().penztarca.reduce((sz,x) => sz + (x.o||0), 0);
const pzTarcaOf = id => pzTorzsGet().penztarca.find(x => x.id === id) || null;
// Egy tétel hatása a tárca egyenlegére. jel = +1 alkalmaz, −1 visszavon.
// Szerkesztésnél előbb visszavonjuk a régit, aztán alkalmazzuk az újat –
// különben a kétszeri mentés kétszer vonná le ugyanazt.
// ÁTUTALÁS (t:'atu'): pénz az egyik tárcából (p) a másikba (p2). Se bevétel,
// se kiadás – ezért minden összegzés a pzKi()/pzBe() szűrőt használja, nem a
// "ami nem bevétel, az kiadás" feltevést.
// KIHAGYOTT tétel (kh:true): a tárcában mozog a pénz, de a kimutatásokba (havi
// összesítők, kategóriák, keretek, grafikonok, Tervező) nem számít bele.
const pzKi = t => t.t !== 'bev' && t.t !== 'atu' && !t.kh;
const pzBe = t => t.t === 'bev' && !t.kh;
const pzKhIk = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 9 5 9 7a11.5 11.5 0 0 1-2.6 3.4M6.6 6.6C4.4 8 3 10.4 3 12c0 2 4 7 9 7a9.6 9.6 0 0 0 4.4-1"/></svg>';
function pzTarcaHat(tetel, jel){
    if(tetel && tetel.t === 'atu'){
        const a = pzTarcaOf(tetel.p), b = pzTarcaOf(tetel.p2), o = tetel.o || 0;
        if(a) a.o = (a.o || 0) - jel * o;
        if(b) b.o = (b.o || 0) + jel * o;
        return !!(a || b);
    }
    if(!tetel || !tetel.p) return false;
    const w = pzTarcaOf(tetel.p); if(!w) return false;
    w.o = (w.o || 0) + jel * (tetel.t === 'bev' ? 1 : -1) * (tetel.o || 0);
    return true;
}

function pzTorzsGet(){
    if(!pzTorzsData) pzTorzsData = JSON.parse(JSON.stringify(PZ_TORZS_URES));
    for(const k of Object.keys(PZ_TORZS_URES)) pzTorzsData[k] = pzTorzsData[k] || [];
    return pzTorzsData;
}
// ===== Lassú szerver: ne fogja meg a felületet =====
// A telefonra telepített app a háttérből visszatérve gyakran "beragadt" kapcsolattal
// ébred: a Firestore-olvasás ilyenkor sokáig (akár percekig) nem válaszol, és amíg a
// lapok erre várnak, a koppintásokra semmi sem történik. Ha van helyi másolat, legfeljebb
// SF_VAR_MS-ig várunk a szerverre; utána a helyivel dolgozunk, és amikor a szerver
// válasza megjön, a látható lapot frissítjük (ha közben nem módosítottál rajta).
const SF_VAR_MS = 1500;
// Ha egy olvasás már kifutott az időből, és azóta egy válasz sem jött, a szervert lassúnak
// tekintjük: a további olvasások nem várnak rá (különben lapról lapra összeadódna a várakozás).
let sfLassu = false;
const sfEredmeny = p => p.then(v => { sfLassu = false; return { ok: true, v }; }, e => ({ ok: false, e }));
const sfVarakozik = p => new Promise(res => {
    let kesz = false;
    const t = setTimeout(() => { if(kesz) return; kesz = true; sfLassu = true; res(null); }, sfLassu ? 0 : SF_VAR_MS);
    p.then(v => { if(kesz) return; kesz = true; clearTimeout(t); res(v); });
});
// A szerverről jött adat helyi másolata (ebből rajzolunk, ha legközelebb lassú a szerver).
// A nagyon nagy dokumentumokat nem tesszük el, hogy a böngésző tárhelye ne teljen be.
function sfHelyiMasolat(kulcs, adat){
    try { const j = JSON.stringify(adat); if(j.length < 400000) localStorage.setItem(kulcs, j); } catch(e){}
}
// Ugyanazt az objektumot tartjuk meg (a hívók hivatkozást tarthatnak rá), csak a tartalma cserélődik.
function sfCserel(cel, uj){
    if(Array.isArray(cel)){ cel.length = 0; cel.push(...uj); }
    else { for(const k of Object.keys(cel)) delete cel[k]; Object.assign(cel, uj); }
    return cel;
}
// Háromutas összefésülés: alap = a közös kiindulás (a helyi másolat a várakozás kezdetén),
// h = ami közben helyben lett belőle, sz = ami a szerveren van. Ahol csak az egyik oldal
// változott, az nyer; ahol mindkettő: objektumoknál kulcsonként, azonosítós listáknál
// elemenként fésülünk (a szerveren megjelent új elem bekerül, a helyben törölt kimarad);
// egyébként a helyi nyer.
function sfFesul(alap, h, sz){
    const J = JSON.stringify;
    if(J(h) === J(alap)) return sz;
    if(J(sz) === J(alap) || J(sz) === J(h)) return h;
    const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
    const idLista = x => Array.isArray(x) && x.every(e => obj(e) && e.id != null);
    if(obj(h) && obj(sz)){
        const a = obj(alap) ? alap : {}, ki = {};
        for(const k of new Set([...Object.keys(a), ...Object.keys(h), ...Object.keys(sz)])){
            const v = sfFesul(a[k], h[k], sz[k]);
            if(v !== undefined) ki[k] = v;
        }
        return ki;
    }
    if(idLista(h) && idLista(sz)){
        const t = l => new Map(l.map(e => [e.id, e]));
        const A = t(idLista(alap) ? alap : []), H = t(h), S = t(sz), ki = [];
        for(const e of h){ const v = sfFesul(A.get(e.id), e, S.get(e.id)); if(v !== undefined) ki.push(v); }
        for(const e of sz) if(!H.has(e.id) && !A.has(e.id)) ki.push(e);
        return ki;
    }
    return h;
}
// A késve megjött szerver-állapot beolvasztása az `obj`-ba (helyben tartott objektum/lista).
// Visszaadja: 'szerver' (nem nyúltál hozzá, a szerveré lett), 'fesult' (közben módosítottál,
// összefésültük – fel kell tölteni), vagy '' (nincs változás).
function sfKesoBeolvaszt(obj, pill, sz){
    const h = JSON.stringify(obj);
    if(h === pill){
        if(JSON.stringify(sz) === pill) return '';
        sfCserel(obj, sz); sfKesoFrissit(); return 'szerver';
    }
    const uj = sfFesul(JSON.parse(pill), JSON.parse(h), sz);
    sfCserel(obj, uj);
    if(JSON.stringify(uj) !== h) sfKesoFrissit();
    return 'fesult';
}
let sfKesoTimer = null;
function sfKesoFrissit(){
    clearTimeout(sfKesoTimer);
    sfKesoTimer = setTimeout(() => {
        // nyitott ablak vagy épp gépelt mező alatt nem rajzolunk újra – kicsit később próbáljuk
        const a = document.activeElement;
        if(document.querySelector('.modal-overlay') || (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable))){ sfKesoFrissit(); return; }
        const lap = id => { const p = document.getElementById('page-' + id); return p && !p.hidden; };
        const R = { penzugyek: () => pzFrissit(), privma: () => renderPrivMa(), szokasok: () => renderSzokasok(), egeszseg: () => renderEgeszseg(),
            mentesek: () => renderMentesek(), kiszemelt: () => renderKiszemelt(), gardrob: () => renderGardrob(), teendok: () => window.renderTeendok && window.renderTeendok(), emberek: () => renderEmberek(), konyvek: () => renderKonyvek(), enaplo: () => renderNaplo(), edzes: () => renderEdz(), onismeret: () => renderOnismeret() };
        for(const id in R) if(lap(id)){ try { R[id](); } catch(e){ console.warn(e); } }
    }, 400);
}

async function pzLoadTorzs(){
    if(pzTorzsData) return pzTorzsGet();
    const helyi = store.load(pzTKey() + '_torzs', null);
    if(helyi) pzTorzsData = helyi;
    const uid = pzUid();
    const olvas = window.sfGetPzTranzStrict || window.sfGetPzTranz;
    if(uid && typeof olvas === 'function'){
        const alkalmaz = r => {
            if(!r.ok){ console.warn('Törzsadatok betöltése sikertelen:', r.e); return; }
            const t = r.v;
            if(t){ pzTorzsData = t; store.save(pzTKey() + '_torzs', t); }
            // ugyanaz, mint a katalógusnál: a csak helyben meglévő tárcák, előfizetések felkerülnek
            else if(helyi && window.sfGetPzTranzStrict && typeof window.sfSavePzTranz === 'function')
                window.sfSavePzTranz(uid, 'torzs', pzTorzsGet()).catch(e => console.warn('Törzsadatok feltöltése sikertelen:', e));
        };
        const szerver = sfEredmeny(olvas(uid, 'torzs'));
        const r = helyi ? await sfVarakozik(szerver) : await szerver;
        if(r) alkalmaz(r);
        else {
            const obj = pzTorzsGet(), pill = JSON.stringify(obj);
            szerver.then(r2 => {
                if(pzTorzsData !== obj || JSON.stringify(obj) !== pill) return;   // közben módosult / eldobtuk
                alkalmaz(r2);
                if(pzTorzsData !== obj){ const uj = pzTorzsData; pzTorzsData = sfCserel(obj, uj); if(JSON.stringify(pzTorzsGet()) !== pill) sfKesoFrissit(); }
            });
        }
    }
    return pzTorzsGet();
}
function pzSaveTorzs(){
    store.save(pzTKey() + '_torzs', pzTorzsGet());
    const uid = pzUid();
    if(uid && typeof window.sfSavePzTranz === 'function')
        window.sfSavePzTranz(uid, 'torzs', pzTorzsGet())
            .catch(e => alert('A mentés a szerverre nem sikerült: ' + (e.message || e)
                + '\n\nA böngésződben megmaradt, de másik eszközön nem fog látszani.'));
}
// ---- Szolgáltatók (kinél költöttél): a megjegyzésből gyűlnek, és az Új tétel
// ablakban egy koppintással kiválaszthatók. Opcionálisan logó is tartozik
// hozzájuk (feltöltött kép, vagy a weboldaluk ikonja).
// torzs.szolg: [{ id, n, kep?: dataURL (96 px), web?: 'parkl.hu' }]
const PZ_SZOLG_MAX = 300;
const pzSzolgKulcs = m => pzNorm(pzNevTiszta(m)).replace(/\s+/g, ' ').trim();
// Banki import "szövege" (IBAN, hosszú leírás) nem szolgáltatónév.
const pzSzolgNevOk = m => { const x = pzNevTiszta(m).trim(); return x.length >= 2 && x.length <= 40 && !/\d{8,}/.test(x); };
function pzSzolgOf(m){
    const k = pzSzolgKulcs(m); if(!k) return null;
    const l = pzTorzsGet().szolg;
    // összevont szolgáltató: a hozzá csatolt nevek (al) is erre a profilra mutatnak
    return l.find(x => x.al && x.al.includes(k)) || l.find(x => pzSzolgKulcs(x.n) === k)
        || l.find(x => { const xk = pzSzolgKulcs(x.n); return xk.length >= 3 && k.startsWith(xk) && /[^a-z0-9]/.test(k.charAt(xk.length) || ' '); }) || null;
}
// Beépített lista: gyakori szolgáltatók → weboldal; innen jön a logó magától
// (a weboldal ikonja), ha nem töltöttél fel képet és nem adtál meg weboldalt.
// A kulcs ékezet nélkül, kisbetűvel, szavakra bontva illeszkedik a megjegyzésre.
const PZ_SZOLG_WEB = window.PZ_SZOLG_WEB || {};
// Saját, a repóban tárolt logók (ahol a weboldal ikonja nem jó): kulcs → [kép, a kör színe].
const PZ_SZOLG_SAJAT_KEP = window.PZ_SZOLG_SAJAT_KEP || {};
// Saját ikon-szabályok (Továbbiak → Ikonok): "ha a név tartalmazza: X" → weboldal-logó vagy feltöltött kép.
// torzs.ikonSzab: [{ id, q, web?, kep? }] – a szolgáltatónként beállított logó ezeknél is erősebb.
const pzIkSzNorm = m => ' ' + pzNorm(pzNevTiszta(m || '')).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
function pzIkonSzabOf(m){
    const l = (pzTorzsData && pzTorzsData.ikonSzab) || []; if(!l.length || !m) return null;
    const n = pzIkSzNorm(m);
    return l.find(r => { const q = pzIkSzNorm(r.q).trim(); return q && (r.kep || r.web) && (q.length >= 3 ? n.includes(q) : n.includes(' ' + q + ' ')); }) || null;
}
const pzSzolgSajatKep = m => { const sz = pzIkonSzabOf(m); if(sz) return sz.kep ? [sz.kep, ''] : null;
    const n = ' ' + pzNorm(pzNevTiszta(m || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    for(const [k, v] of Object.entries(PZ_SZOLG_SAJAT_KEP)) if(n.includes(' ' + k + ' ')) return v;
    return null; };
const pzSzolgWebCache = new Map();
// A favicon szélének színe: ha a kép szélei (a sarkokat kihagyva) egyszínűek és
// nem fehérek, ez lesz a kör háttere, és a kép kitölti a kört. Eredmény URL-enként
// a böngészőben megjegyezve ('' = marad a fehér kör). Ha a kép pixelei nem
// olvashatók (a szerver nem engedi), szintén marad a fehér kör.
// Egy logó elemzése (a pixelekből, ha olvashatók): 'c=<szín>;b=x,y,w,h' – c a kör kitöltőszíne
// (üres = átlátszó hátterű logó, fehér kör), b a logó tartalmának doboza (a kép arányában), az üres,
// átlátszó szél levágásával. Régi formátum ('#szín' vagy '') is előfordulhat – azt nem igazítjuk.
const pzFavInfo = (() => { try { return new Map(Object.entries(store.load('sf_pz_fav4', {}) || {})); } catch(e){ return new Map(); } })();
const pzFavMent = () => { try { store.save('sf_pz_fav4', Object.fromEntries(pzFavInfo)); } catch(e){} };
// A feltöltött kép (data: URL) hosszú – a megjegyzéshez rövid kulcsot képzünk belőle.
const pzFavKulcs = u => { u = String(u || ''); if(!u.startsWith('data:')) return u; let h = 0; for(let i = 0; i < u.length; i += 7) h = (h * 31 + u.charCodeAt(i)) >>> 0; return 'd' + u.length + '_' + h.toString(36); };
const pzFavBont = v => { const m = /^c=([^;]*);b=([\d.]+),([\d.]+),([\d.]+),([\d.]+)(?:;a=([\d.]+))?$/.exec(v || ''); return m ? { szin: m[1], b: [+m[2], +m[3], +m[4], +m[5]], a: +(m[6] || 1) } : null; };
// A kép helye a körben: kitöltött körnél a logó tartalma a kör 80%-át tölti ki (a sarkai a kör
// színébe olvadnak), átlátszó hátterűnél a körön belül (68%) ül, arányosan.
function pzFavImgStilus(inf){
    const [bx, by, bw, bh] = inf.b, t = inf.szin ? 0.8 : 0.68, a = (bw * inf.a) / bh;
    const cw = a >= 1 ? t : t * a, ch = a >= 1 ? t / a : t, iw = cw / bw, ih = ch / bh;
    const f = v => (v * 100).toFixed(2) + '%';
    return `inset:auto;left:${f((1 - cw) / 2 - bx * iw)};top:${f((1 - ch) / 2 - by * ih)};width:${f(iw)};height:${f(ih)};object-fit:fill;max-width:none`;
}
function pzFavAlkalmaz(av, img, inf){
    if(!av || !img || !inf) return;
    av.classList.toggle('tele', !!inf.szin); av.classList.remove('kitolt'); av.classList.add('igaz'); av.style.background = inf.szin || '';
    img.setAttribute('style', pzFavImgStilus(inf));
}
function pzFavElemez(img){
    const src = img.getAttribute('src'), u = pzFavKulcs(src); if(!src) return;
    if(pzFavInfo.has(u)){ const inf = pzFavBont(pzFavInfo.get(u)); if(inf) pzFavAlkalmaz(img.parentNode, img, inf); return; }
    pzFavInfo.set(u, '');
    // Csak olvasható pixelekből dolgozunk. A Google ikonjait a gstatic címről kérjük le (az engedi
    // a kiolvasást); ha egyik forrás sem olvasható, marad a fehér kör, a logó középen.
    const dom = (src.match(/[?&]domain=([^&]+)/) || src.match(/\/ip3\/([^/]+)\.ico/) || [])[1];
    const forrasok = [...(dom ? [`https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent('https://' + decodeURIComponent(dom))}&size=128`] : []), src];
    const i = new Image(); i.crossOrigin = 'anonymous';
    const olvashatatlan = () => { if(forrasok.length){ i.src = forrasok.shift(); return; } pzFavInfo.set(u, ''); pzFavMent(); };
    i.onerror = olvashatatlan;
    i.onload = () => {
        let ert = '';
        try {
            const N = 64, c = document.createElement('canvas'); c.width = c.height = N;
            const g = c.getContext('2d'); g.drawImage(i, 0, 0, N, N);
            const d = g.getImageData(0, 0, N, N).data, px = (x, y) => { const o = (y * N + x) * 4; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; };
            // 1) a tartalom doboza: az átlátszó szél levágása
            let x0 = N, y0 = N, x1 = -1, y1 = -1;
            for(let y = 0; y < N; y++) for(let x = 0; x < N; x++) if(px(x, y)[3] > 24){ if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
            if(x1 < 0) throw 0;
            // 2) a négy sarok színe (a dobozon belül kicsit beljebb, hogy a lekerekített sarkú ikonnál is a háttér legyen)
            const bw = x1 - x0 + 1, bh = y1 - y0 + 1, bel = Math.max(1, Math.round(Math.min(bw, bh) * 0.1));
            const sarok = [[x0 + bel, y0 + bel], [x1 - bel, y0 + bel], [x0 + bel, y1 - bel], [x1 - bel, y1 - bel]].map(([x, y]) => px(x, y));
            let szin = '';
            if(sarok.every(p => p[3] > 200)){
                const atl = [0, 1, 2].map(j => sarok.reduce((a, p) => a + p[j], 0) / 4);
                const szoras = Math.max(...sarok.map(p => Math.max(...[0, 1, 2].map(j => Math.abs(p[j] - atl[j])))));
                // fehér sarkú logónál marad a fehér kör a szürke kerettel (nem kell kitölteni)
                if(szoras < 40 && !atl.every(v => v > 235)) szin = '#' + atl.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
            }
            const ar = (i.naturalWidth || 1) / (i.naturalHeight || 1);
            ert = `c=${szin};b=${(x0 / N).toFixed(3)},${(y0 / N).toFixed(3)},${(bw / N).toFixed(3)},${(bh / N).toFixed(3)};a=${ar.toFixed(3)}`;
        } catch(e){ if(e !== 0) return olvashatatlan(); }
        pzFavInfo.set(u, ert); pzFavMent();
        const inf = pzFavBont(ert); if(!inf) return;
        document.querySelectorAll('.pz-szolg-av.fav img').forEach(im => { if(pzFavKulcs(im.getAttribute('src')) === u) pzFavAlkalmaz(im.parentNode, im, inf); });
    };
    i.src = forrasok.shift();
}
const pzFavKitoltHatter = src => `background:url("${String(src).replace(/"/g, '%22')}") 7% 7% / 6000% 6000% no-repeat, #fff`;
function pzFavKitolt(av, src){
    if(!av || !src) return;
    av.classList.add('kitolt');
    av.style.background = pzFavKitoltHatter(src).slice(11);
}
function pzSzolgAutoWeb(m){
    const sz = pzIkonSzabOf(m); if(sz && sz.web) return sz.web;
    const n = ' ' + pzNorm(pzNevTiszta(m)).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    if(pzSzolgWebCache.has(n)) return pzSzolgWebCache.get(n);
    let w = '';
    const dom = n.match(/ ([a-z0-9-]+ (?:hu|com|eu|net|io|org)) /);      // "parkl.hu" → "parkl hu"
    if(dom) w = dom[1].replace(' ', '.');
    else for(const [k, v] of Object.entries(PZ_SZOLG_WEB)) if(n.includes(' ' + k + ' ')){ w = v; break; }
    pzSzolgWebCache.set(n, w);
    return w;
}
const pzFavicon = w => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(w)}&sz=128`;
// Logó-források egy weboldalhoz, sorban: a Google, majd a DuckDuckGo ikonszolgáltatása.
// Egy szolgáltatóhoz több weboldal is tartozhat ("uniqa.hu|uniqa.at") – sorra próbáljuk.
const pzFavForrasok = w => String(w || '').split('|').filter(Boolean).flatMap(d => [pzFavicon(d), `https://icons.duckduckgo.com/ip3/${encodeURIComponent(d)}.ico`]);
const pzSzolgWeb = (x, nev) => (x && x.web) || (x && pzSzolgAutoWeb(x.n)) || (nev ? pzSzolgAutoWeb(nev) : '');
const pzSzolgKep = x => x ? (x.kep || (!x.web && (pzSzolgSajatKep(x.n) || [])[0]) || pzFavForrasok(pzSzolgWeb(x))[0] || '') : '';
// Melyik forrás vált be egy szolgáltatónál (az első forrás URL-je → a jó URL; '' = egyik sem,
// mert csak üres / 16 px-es "nincs ikon" kép jött). Hálózati hibát nem jegyzünk meg.
const pzFavJo = (() => { try { return new Map(Object.entries(store.load('sf_pz_fav_jo', {}) || {})); } catch(e){ return new Map(); } })();
const pzFavJoMent = () => { try { store.save('sf_pz_fav_jo', Object.fromEntries(pzFavJo)); } catch(e){} };
function pzFavKov(img, kicsi){
    const l = (img.dataset.alt || '').split(' ').filter(Boolean), av = img.parentNode;
    if(kicsi) img.dataset.kicsi = '1';
    if(l.length){ img.dataset.alt = l.slice(1).join(' '); img.src = l[0]; return; }
    if(img.dataset.elso && img.dataset.kicsi){ pzFavJo.set(img.dataset.elso, ''); pzFavJoMent(); }
    if(av){ av.classList.remove('kep', 'fav', 'tele', 'kitolt'); av.style.background = ''; }
    img.remove();
}
function pzFavBetolt(img){
    const av = img.parentNode; if(!av || !av.classList.contains('fav')) return;
    const u = img.getAttribute('src');
    if(!u.startsWith('data:') && img.naturalWidth && img.naturalWidth <= 16) return pzFavKov(img, true);      // a "nincs ikon" földgömb 16 px-es
    if(img.dataset.elso && pzFavJo.get(img.dataset.elso) !== u){ pzFavJo.set(img.dataset.elso, u); pzFavJoMent(); }
    pzFavElemez(img);
}
const PZ_SZOLG_SZIN = ['#6d28d9', '#2563eb', '#0891b2', '#16a34a', '#d97706', '#dc2626', '#db2777', '#475569'];
function pzSzolgAv(nev, cls){
    const x = pzSzolgOf(nev), n = pzNevTiszta((x && x.n) || nev).trim();
    const beep = !(x && (x.kep || x.web)) && pzSzolgSajatKep((x && x.n) || nev);
    const sajatKep = (x && x.kep) || (beep ? beep[0] : '');
    const forr = sajatKep ? [sajatKep] : pzFavForrasok(pzSzolgWeb(x, nev)), elso = forr[0] || '';
    const jo = elso && !sajatKep && pzFavJo.has(elso) ? pzFavJo.get(elso) : null;
    const kep = jo === '' ? '' : (jo || elso), alt = jo ? [] : forr.slice(1);
    const szavak = pzNevRovid((x && x.n) || nev).replace(/\s+[–—]\s+.*$/, '').split(/[\s.,\-–*]+/).filter(Boolean);
    const bet = ((szavak[0] || '?')[0] + (szavak[1] ? szavak[1][0] : (szavak[0] || '').slice(1, 2))).toUpperCase();
    let h = 0; for(const c of pzNorm(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    // A monogram alatta marad, de amíg a logó ott van, rejtve (a átlátszó logón át nem üt át); ha a logó nem tölthető be, az látszik.
    // A weboldal-ikon (favicon) nem négyzetre vágott kép: ha a széle egyszínű, azzal a
    // színnel töltjük ki a kört (lásd pzFavElemez), különben fehér körben, margóval látszik.
    // B terv: minden logó a körbe írható négyzetben (a kör 71%-a) ül, így a négyzetes sarkok sem
    // lógnak ki; ha a logó széle egyszínű, a kör azt a színt kapja, és a kettő összeolvad.
    const sajat = !!sajatKep, fav = !!kep, inf = fav ? pzFavBont(pzFavInfo.get(pzFavKulcs(kep))) : null, szin = beep && beep[1] ? beep[1] : inf ? inf.szin : '';
    // A kör kitöltése a logó szélének színével úgy is, ha a kép pixelei nem olvashatók (idegen
    // szerver): háttérként maga a logó, 40-szeresre nagyítva, a bal szélének közepére igazítva –
    // így a körben csak a logó széle látszik. (A saját, feltöltött képnél a szín kiolvasható.)
    // Ha a logó pixelei nem olvashatók (a Google ikonjai), a kört maga a logó tölti ki, nagyon felnagyítva,
    // a bal felső sarka közelére igazítva: átlátszó sarkú logónál így fehér marad, színes hátterűnél a sarok színét kapja.
    const kit = fav && !sajat && !inf && !szin;
    const hatter = kit ? pzFavKitoltHatter(kep) : szin ? 'background:' + szin : '';   // csak a kiolvasott, egyszínű szél színe; különben fehér kör
    return `<i class="pz-szolg-av${kep ? ' kep' : ''}${fav ? ' fav' : ''}${szin ? ' tele' : ''}${inf ? ' igaz' : ''}${kit ? ' kitolt' : ''} ${cls || ''}" style="--c:${PZ_SZOLG_SZIN[h % PZ_SZOLG_SZIN.length]}${hatter ? ';' + esc(hatter) : ''}"><span class="pz-av-b">${esc(bet)}</span>${kep
        ? `<img src="${esc(kep)}" alt="" loading="lazy" draggable="false" referrerpolicy="no-referrer"${inf ? ` style="${pzFavImgStilus(inf)}"` : ''}${fav ? `${sajat ? '' : ` data-elso="${esc(elso)}" data-alt="${esc(alt.join(' '))}"`} onload="pzFavBetolt(this)"` : ''} onerror="pzFavKov(this)">` : ''}</i>`;
}
// Átutalás ikonja: a két tárca egymásra csúsztatva – nagyban a forrás (pl. Revolut),
// a jobb alsó sarokban a cél (pl. Raiffeisen). Banknál a logója, egyébként a tárca ikonja.
function pzTarcaAv(w){
    if(w){ const x = pzSzolgOf(w.n); if(pzSzolgAutoWeb(w.n) || (x && pzSzolgKep(x))) return pzSzolgAv(w.n); }
    return `<i class="pz-szolg-av pz-tarca-av">${w ? pzSvg(w.ikon || pzTarcaTip(w.tipus)[2]) : '?'}</i>`;
}
// Tárca logója (bank, pl. Revolut, Raiffeisen), ha felismerhető; különben null (marad az ikon).
const pzNevLogo = (n, cls) => { const x = pzSzolgOf(n); return pzSzolgSajatKep(n) || pzSzolgAutoWeb(n) || (x && pzSzolgKep(x)) ? pzSzolgAv(n, cls) : null; };
const pzTarcaLogo = (w, cls) => w ? pzNevLogo(w.n, cls) : null;
const pzAtuAvHtml = (t, cls) => { const a = pzTarcaOf(t.p), b = pzTarcaOf(t.p2);
    return a || b ? `<span class="pz-atu-av ${cls || ''}" title="${esc((a ? a.n : '?') + ' → ' + (b ? b.n : '?'))}"><span class="a">${pzTarcaAv(a)}</span><span class="b">${pzTarcaAv(b)}</span></span>` : null; };
// Tételsor ikonja: a szolgáltató logója, ha van; különben a kategória ikonja.
// A tétel ikonja ugyanaz, mint a Logó mezőben: a szolgáltató logója, ha nincs, a név monogramja (pl. „TB”).
const pzTetelIkHtml = (t, ik, cls) => { if(!t || t.t === 'atu' || !t.m) return null; const x = pzSzolgOf(t.m);
    return pzSzolgAv(x ? x.n : t.m, cls); };
// Javaslatok: a mentett szolgáltatók, a betöltött hónapok tételeiből számolt gyakoriság szerint.
function pzSzolgJavas(szuro, tipus){
    const db = new Map(), utolso = new Map();
    for(const [ho, l] of Object.entries(pzTranz)) for(const t of (l || [])){
        if(!t || !t.m || (tipus && t.t !== tipus)) continue;
        const k = pzSzolgKulcs(t.m); db.set(k, (db.get(k) || 0) + 1);
        const u = utolso.get(k); if(!u || String(t.d) > String(u.d)) utolso.set(k, t);
    }
    const f = pzNorm(szuro || '').trim();
    return pzTorzsGet().szolg.map(x => ({ x, k: pzSzolgKulcs(x.n) }))
        .filter(({ k }) => !f || k.includes(f))
        .sort((a, b) => (f ? (b.k.startsWith(f) - a.k.startsWith(f)) : 0) || (db.get(b.k) || 0) - (db.get(a.k) || 0) || a.x.n.localeCompare(b.x.n, 'hu'))
        .map(({ x, k }) => ({ ...x, db: db.get(k) || 0, utolso: utolso.get(k) || null }));
}
// Egy megjegyzés felvétele a szolgáltatók közé (ha még nincs, és névnek látszik).
function pzSzolgFelvesz(m, mentes){
    const n = pzNevTiszta(m).trim();
    if(!pzSzolgNevOk(n)) return null;
    const l = pzTorzsGet().szolg, k = pzSzolgKulcs(n);
    let x = l.find(y => y.al && y.al.includes(k)) || l.find(y => pzSzolgKulcs(y.n) === k);
    if(!x){
        if(l.length >= PZ_SZOLG_MAX) return null;
        x = { id: 'sz' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n };
        l.push(x); if(mentes !== false) pzSaveTorzs();
    }
    return x;
}
// Az első indításkor a korábbi tételek megjegyzéseiből feltöltjük a listát.
function pzSzolgElsoGyujtes(){
    const tz = pzTorzsGet(); if(tz.szolgGyujtve) return;
    const db = new Map();
    for(const l of Object.values(pzTranz)) for(const t of (l || [])) if(t && t.t !== 'atu' && pzSzolgNevOk(t.m)){ const k = pzSzolgKulcs(t.m); db.set(k, [(db.get(k) || [0])[0] + 1, pzNevTiszta(t.m).trim()]); }
    [...db.values()].sort((a, b) => b[0] - a[0]).slice(0, 120).forEach(([, n]) => pzSzolgFelvesz(n, false));
    tz.szolgGyujtve = true; pzSaveTorzs();
}
// Logó feltöltése: középre vágva 96×96 px, átlátszóság megmarad (PNG).
async function pzSzolgKepFajlbol(f){
    const url = URL.createObjectURL(f);
    try {
        const img = await new Promise((ok, hiba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => hiba(new Error('A képet nem sikerült beolvasni.')); i.src = url; });
        const S = 96, c = document.createElement('canvas'); c.width = c.height = S;
        const m = Math.min(img.naturalWidth, img.naturalHeight);
        c.getContext('2d').drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, S, S);
        let d = c.toDataURL('image/webp', 0.85);
        if(!d.startsWith('data:image/webp')) d = c.toDataURL('image/png');
        if(d.length > 60000) d = c.toDataURL('image/jpeg', 0.8);
        return d;
    } finally { URL.revokeObjectURL(url); }
}
// A fájlválasztó az oldalhoz csatolva (iPhone-on a lebegő, csatolatlan mező első alkalommal nem jelez vissza).
const pzSzolgKepValaszt = () => new Promise(ok => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(inp);
    const vege = v => { inp.remove(); ok(v); };
    inp.onchange = async () => { const f = inp.files && inp.files[0]; if(!f) return vege(null);
        try { vege(await pzSzolgKepFajlbol(f)); } catch(e){ alert(e.message || e); vege(null); } };
    inp.addEventListener('cancel', () => vege(null));
    inp.click();
});
// Szolgáltatók kezelése: név, logó (kép vagy weboldal), törlés.
function pzSzolgModal(utana){
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    let szur = '';
    const rajz = () => {
        const l = pzSzolgJavas(szur);
        ov.querySelector('#pzSzlLista').innerHTML = l.length ? l.map(x => `<div class="pz-szl-sor" data-szid="${esc(x.id)}">
            <button type="button" class="pz-szl-kep" data-szlkep title="Logó feltöltése">${pzSzolgAv(x.n)}</button>
            <span class="n"><input type="text" value="${esc(x.n)}" data-szlnev maxlength="40" aria-label="Név"><em>${x.db ? x.db + ' tétel a betöltött hónapokban' : 'nincs tétel a betöltött hónapokban'}</em></span>
            <input type="text" class="pz-szl-web" value="${esc(x.web || '')}" data-szlweb placeholder="${esc(pzSzolgAutoWeb(x.n) ? 'magától: ' + pzSzolgAutoWeb(x.n).split('|')[0] : 'weboldal (pl. parkl.hu)')}" aria-label="Weboldal – innen jön a logó" maxlength="80">
            ${x.kep ? '<button type="button" class="pz-szl-g" data-szlkepx>Kép törlése</button>' : ''}
            <button type="button" class="pz-szl-x" data-szlx aria-label="Törlés">×</button></div>`).join('')
            : '<div class="pz-ures">Nincs találat.</div>';
    };
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:640px;">
        <div class="modal-head"><h3>Szolgáltatók</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body">
            <p class="pz-sec-note" style="margin:0 0 10px;">A megjegyzésként beírt nevek gyűlnek itt, az Új tétel ablakban egy koppintással kiválaszthatók. A gyakori szolgáltatók (Spar, Wolt, MOL, Apple…) logója magától betöltődik a weboldaluk ikonjából. Másikat a körre koppintva tölthetsz fel, vagy írd be a weboldalukat.</p>
            <div class="pz-szl-uj"><input type="text" id="pzSzlUj" placeholder="Új szolgáltató neve" maxlength="40"><button type="button" class="btn" id="pzSzlUjG">Hozzáadás</button>
                <input type="search" id="pzSzlKer" placeholder="Keresés…" aria-label="Keresés"></div>
            <div class="pz-szl-lista" id="pzSzlLista"></div>
        </div>
        <div class="modal-foot"><button class="btn primary" data-pzx style="background:var(--blue);color:#fff;border-color:var(--blue);">Kész</button></div></div>`;
    document.body.appendChild(ov);
    const zar = () => { ov.remove(); if(utana) utana(); };
    const xOf = el => pzTorzsGet().szolg.find(x => x.id === el.closest('[data-szid]').dataset.szid);
    ov.addEventListener('click', async e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        if(e.target.closest('#pzSzlUjG')){ const i = ov.querySelector('#pzSzlUj'); if(pzSzolgFelvesz(i.value)){ i.value = ''; rajz(); } else alert('Adj meg egy 2–40 karakteres nevet.'); return; }
        if(e.target.closest('[data-szlkep]')){ const el = e.target.closest('[data-szid]'), id = el && el.dataset.szid, d = await pzSzolgKepValaszt();
            const x = d && pzTorzsGet().szolg.find(y => y.id === id); if(x){ x.kep = d; pzSaveTorzs(); rajz(); } return; }
        if(e.target.closest('[data-szlkepx]')){ const x = xOf(e.target); if(x){ delete x.kep; pzSaveTorzs(); rajz(); } return; }
        if(e.target.closest('[data-szlx]')){ const x = xOf(e.target); if(x && confirm(`Törlöd: ${x.n}? A tételeid megmaradnak.`)){ const l = pzTorzsGet().szolg; l.splice(l.indexOf(x), 1); pzSaveTorzs(); rajz(); } return; }
    });
    ov.addEventListener('change', e => {
        const x = e.target.closest('[data-szid]') && xOf(e.target); if(!x) return;
        if(e.target.matches('[data-szlnev]')){ const n = e.target.value.trim(); if(n.length >= 2){ x.n = n; pzSaveTorzs(); } else e.target.value = x.n; }
        if(e.target.matches('[data-szlweb]')){ const w = e.target.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
            if(w) x.web = w; else delete x.web; pzSaveTorzs(); rajz(); }
    });
    ov.querySelector('#pzSzlKer').addEventListener('input', e => { szur = e.target.value; rajz(); });
    ov.querySelector('#pzSzlUj').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); ov.querySelector('#pzSzlUjG').click(); } });
    rajz();
}
// Ikonok az elmúlt 12 hónap tételeihez: kigyűjti a szolgáltatókat (kinél költöttél), megmutatja,
// melyiknek nincs még logója, és a nevéből kitalált weboldalak ikonjait felkínálja – egy koppintás
// és onnantól minden tételénél az a logó látszik. Saját kép is feltölthető, vagy beírható a weboldal.
const PZ_IKON_ALT = new Set(['kft','zrt','nyrt','bt','kkt','ev','hu','com','eu','net','budapest','bp','magyarorszag','hungary','kereskedelmi','szolgaltato','es','the','and','www','shop','store','online','sub','payment','fizetes','vasarlas','kartya','card','pos']);
function pzIkonJeloltek(nev){
    const sz = pzNorm(pzNevTiszta(nev)).replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !PZ_IKON_ALT.has(w) && !/^\d+$/.test(w));
    if(!sz.length) return [];
    const l = [sz[0] + '.hu', sz[0] + '.com'];
    if(sz[1]) l.push(sz[0] + sz[1] + '.hu', sz[0] + sz[1] + '.com', sz[0] + '-' + sz[1] + '.hu');
    return [...new Set(l)].filter(d => d.length >= 5).slice(0, 5);
}
async function pzIkonGyujt(csakBetoltott){
    const ma = pzMaHo(), hok = [];
    for(let i = 0; i < 12; i++) hok.push(pzHoLep(ma, -i));
    if(!csakBetoltott) await Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null)));
    const m = new Map();
    for(const h of hok) for(const t of (pzTranz[h] || [])){
        if(!t || !t.m || t.t === 'atu') continue;     // a hosszú (banki) név is számít – mint a Partnerek oldalon, hogy össze lehessen vonni; az átutalás nem
        let k = pzSzolgKulcs(t.m); if(!k) continue;
        const sz = pzSzolgOf(t.m), ossz = sz && sz.id;   // egy profilhoz tartozó nevek egy sorban
        if(ossz) k = 'p:' + sz.id;
        const x = m.get(k) || { n: ossz ? sz.n : pzNevTiszta(t.m).trim(), db: 0, o: 0, k: t.k, t: t.t, nevek: ossz ? 1 + (sz.al || []).length : 1 }; x.db++; x.o += Math.abs(t.o || 0); m.set(k, x);
    }
    return [...m.values()];
}
const pzVanLogo = n => { const x = pzSzolgOf(n); return !!((x && pzSzolgKep(x)) || pzSzolgSajatKep(n) || pzSzolgAutoWeb(n)); };
// host megadásával ablak nélkül, a Beállítások oldalba ágyazva jelenik meg.
async function pzIkonModal(host, mod){
    const ov = document.createElement('div');
    ov.className = host ? 'pz-ik-beagy' : 'modal-overlay';
    const szabR = `
            <h4 class="pz-ik-cim">Saját szabályok</h4>
            <p class="pz-sec-note" style="margin:0 0 8px;">Egyszerre minden tételre: ha a név tartalmazza a szöveget (pl. <b>M12</b>), az összes ilyen tétel ezt a logót kapja. Adj meg weboldalt (pl. <b>otpbank.hu</b>) vagy tölts fel képet.</p>
            <div class="pz-szl-lista pz-iksz-lista" id="pzIkSz"></div>
            <button type="button" class="pz-szl-g pz-iksz-uj" data-ikszuj>+ Új szabály</button>`;
    const listaR = `
            <h4 class="pz-ik-cim">Szolgáltatók az elmúlt 12 hónapban</h4>
            <p class="pz-sec-note" style="margin:0 0 10px;">Egyenként, szolgáltatónként. Ahol nincs még logó, koppints a felkínált ikonok egyikére – onnantól minden ilyen tételnél az látszik. A <b>Kép</b> gombbal sajátot tölthetsz fel, vagy írd be a weboldalukat.</p>
            <div class="pz-ik-fej" id="pzIkFej">Tételek betöltése…</div>
            <input type="search" class="pz-ik-q" id="pzIkQ" placeholder="Keresés szolgáltató vagy kategória szerint…" aria-label="Szolgáltató keresése">
            <div class="pz-szl-lista pz-ik-lista" id="pzIkLista"></div>`;
    const torzs = mod === 'szab' ? szabR : mod === 'lista' ? listaR : szabR + listaR;
    if(host){ ov.innerHTML = torzs; host.innerHTML = ''; host.appendChild(ov); }
    else {
        ov.innerHTML = `<div class="modal pz-modal" style="max-width:680px;">
            <div class="modal-head"><h3>Tranzakciók ikonjai</h3><button class="modal-x" data-pzx>&times;</button></div>
            <div class="modal-body">${torzs}</div>
            <div class="modal-foot"><button class="btn primary" data-pzx style="background:var(--blue);color:#fff;border-color:var(--blue);">Kész</button></div></div>`;
        document.body.appendChild(ov);
    }
    let l = [], szuro = 'mind', q = '', lap = 60, qId = 0; const nyit = new Set(), jel = new Set();   // szuro: 'mind' | 'van' (logóval) | 'nincs' (logó nélkül)
    const szRajz = () => {
        const sz = pzTorzsGet().ikonSzab; if(!ov.querySelector('#pzIkSz')) return;
        ov.querySelector('#pzIkSz').innerHTML = sz.map(r => `<div class="pz-szl-sor pz-iksz-sor" data-ikszid="${esc(r.id)}">
            ${r.kep || r.web ? pzSzolgAv(r.q || '?') : `<i class="pz-szolg-av" style="--c:#9ca3af">?</i>`}
            <input type="text" class="pz-szl-web pz-iksz-q" value="${esc(r.q || '')}" data-ikszq placeholder="a név tartalmazza…" maxlength="40" aria-label="A név tartalmazza">
            <span class="pz-iksz-nyil">→</span>
            ${r.kep ? '<span class="pz-iksz-kep">saját kép</span><button type="button" class="pz-szl-g" data-ikszkepx>Kép törlése</button>'
              : `<input type="text" class="pz-szl-web" value="${esc(r.web || '')}" data-ikszweb placeholder="weboldal (pl. otpbank.hu)" maxlength="80" aria-label="Weboldal"><button type="button" class="pz-szl-g" data-ikszkep>Kép</button>`}
            <button type="button" class="pz-szl-x" data-ikszx aria-label="Szabály törlése">×</button></div>`).join('') || '<div class="pz-ures" style="padding:8px 0;">Még nincs saját szabály.</div>';
    };
    const rajz = () => { szRajz(); if(!ov.querySelector('#pzIkLista')) return;
        const nincs = l.filter(x => !pzVanLogo(x.n)), vanL = l.filter(x => pzVanLogo(x.n)), lat0 = szuro === 'nincs' ? nincs : szuro === 'van' ? vanL : [...nincs, ...vanL];
        const latM = q ? lat0.filter(x => { const sz = x._q || (x._q = pzNorm(x.n + ' ' + pzNevRovid(x.n) + ' ' + (x.k || ''))); return q.split(/\s+/).every(w => sz.includes(w)); }) : lat0;
        const lat = latM.slice(0, lap);   // egyszerre csak az első 60 sor (a logó-képek miatt), a többi gombra
        ov.querySelector('#pzIkFej').innerHTML = `<div class="pz-seg2 pz-ik-ful" role="tablist" aria-label="Szűrés logó szerint">${[['mind', 'Mind', l.length], ['van', 'Logóval', vanL.length], ['nincs', 'Logó nélkül', nincs.length]].map(([v, c, db]) =>
                `<button type="button" role="tab" data-pzikful="${v}"${szuro === v ? ' class="on" aria-selected="true"' : ' aria-selected="false"'}>${c} <em>${db}</em></button>`).join('')}</div>
            ${jel.size >= 2 ? `<button type="button" class="pz-szl-g pz-ik-osszevon" data-pzikossz>${jel.size} összevonása egy szolgáltatóvá</button>` : jel.size ? '<span class="pz-halvany">Jelölj ki még egyet az összevonáshoz</span>' : ''}`;
        ov.querySelector('#pzIkLista').innerHTML = lat.length ? lat.map(x => { const van = pzVanLogo(x.n), ik = pzIkon(x.k), sz = pzSzolgOf(x.n);
            return `<div class="pz-szl-sor pz-ik-sor${jel.has(x.n) ? ' jel' : ''}" data-ikn="${esc(x.n)}">
            <input type="checkbox" class="pz-ik-jb" data-ikjel${jel.has(x.n) ? ' checked' : ''} aria-label="Kijelölés összevonáshoz" title="Kijelölés összevonáshoz">
            ${van ? pzSzolgAv(x.n) : pzIk(ik.i, ik.c)}
            <button type="button" class="n pz-ik-prof" data-ikprof title="Partnerprofil"><b>${esc(pzNevRovid(x.n))}</b><em>${x.db} tétel · ${pzFt(x.o)} Ft${x.k ? ' · ' + esc(x.k) : ''}${x.nevek > 1 ? ` · ${x.nevek} név összevonva` : ''}</em></button>
            ${van && !nyit.has(x.n) ? `<button type="button" class="pz-szl-g pz-ik-mod" data-ikmod>Módosítás</button>`
              : `${van ? `<span class="pz-ik-szerk">Új logó:</span>` : ''}<span class="pz-ik-jel">${pzIkonJeloltek(x.n).map(d => `<button type="button" class="pz-ik-j" data-ikweb="${esc(d)}" title="${esc(d)}" hidden><img src="${esc(pzFavicon(d))}" alt="" referrerpolicy="no-referrer" onload="this.naturalWidth>16?this.parentNode.hidden=false:0"></button>`).join('')}</span>
                <input type="text" class="pz-szl-web" data-ikwebi placeholder="weboldal (pl. parkl.hu)" maxlength="80" aria-label="Weboldal">
                <button type="button" class="pz-szl-g" data-ikkep>Kép</button>${sz && (sz.kep || sz.web) ? '<button type="button" class="pz-szl-g" data-ikvissza>Visszaállítás</button>' : ''}`}</div>`; }).join('')
            : `<div class="pz-ures">${q ? 'Nincs találat.' : l.length ? (szuro === 'van' ? 'Még egyik szolgáltatónak sincs logója.' : 'Minden szolgáltatónak van logója.') : 'Az elmúlt 12 hónapban nincs megjegyzéssel (szolgáltatóval) rögzített tétel.'}</div>`;
        if(latM.length > lap) ov.querySelector('#pzIkLista').insertAdjacentHTML('beforeend', `<button type="button" class="pz-szl-g pz-ik-tobb" data-pziktobb>További ${Math.min(60, latM.length - lap)} mutatása (még ${latM.length - lap})</button>`);
    };
    // több szolgáltató összevonása: az első (legtöbb tételes) profil marad, a többi neve hozzá csatolódik
    const osszevon = () => {
        const nevek = l.filter(x => jel.has(x.n)).map(x => x.n); if(nevek.length < 2) return;
        // a hosszú banki szövegnek nincs saját profilja: az ilyen név csak hozzácsatolódik az első profilhoz
        const prof = nevek.map(n => pzSzolgOf(n) || pzSzolgFelvesz(n, false)), alap = prof.filter(Boolean);
        if(!alap.length){ const L0 = pzTorzsGet().szolg, uj = { id: 'sz' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: pzNevRovid(nevek[0]).replace(/ – .*$/, '').slice(0, 40) }; L0.push(uj); alap.push(uj); }
        const fo = alap[0], javas = pzNevRovid(nevek[0]).replace(/ – .*$/, '');
        const nev = prompt(`Összevonás egy szolgáltatóvá:\n${nevek.map(n => '• ' + pzNevRovid(n)).join('\n')}\n\nMi legyen a neve?`, fo.nev || javas); if(nev === null) return;
        const L = pzTorzsGet().szolg, al = new Set(fo.al || []);
        for(const x of alap.slice(1)){ if(x === fo) continue;
            al.add(pzSzolgKulcs(x.n)); for(const a of x.al || []) al.add(a);
            if(!fo.kep && !fo.web){ if(x.kep) fo.kep = x.kep; else if(x.web) fo.web = x.web; }
            if(!fo.megj && x.megj) fo.megj = x.megj;
            const i = L.indexOf(x); if(i >= 0) L.splice(i, 1); }
        for(const n of nevek) al.add(pzSzolgKulcs(n));      // a kijelölt nevek mind ide tartoznak – akkor is, ha eddig is erre a profilra mutattak
        al.delete(pzSzolgKulcs(fo.n)); al.delete(''); fo.al = [...al];
        if(nev.trim()) fo.nev = nev.trim().slice(0, 40);
        jel.clear(); pzNevRovidCache.clear(); kesz();
        pzIkonGyujt(true).then(r => { l = r.sort((a, b) => b.db - a.db || b.o - a.o); rajz(); });
        if(typeof stoaToast === 'function') stoaToast('Szolgáltatók összevonva');
    };
    const szolgOf = el => { const n = el.closest('[data-ikn]').dataset.ikn; return pzSzolgOf(n) || pzSzolgFelvesz(n, false); };
    const kesz = () => { pzSzolgWebCache.clear(); nyit.clear(); pzSaveTorzs(); rajz(); };
    const szOf = el => pzTorzsGet().ikonSzab.find(r => r.id === el.closest('[data-ikszid]').dataset.ikszid);
    ov.addEventListener('click', async e => {
        if(!host && (e.target === ov || e.target.closest('[data-pzx]'))){ ov.remove(); const pg = document.getElementById('page-penzugyek'); if(typeof pzFrissit === 'function' && pg && !pg.hidden) pzFrissit(); return; }
        if(e.target.closest('[data-ikszuj]')){ pzTorzsGet().ikonSzab.push({ id: 'ik' + Date.now().toString(36), q: '' }); szRajz();
            const i = ov.querySelectorAll('[data-ikszq]'); if(i.length) i[i.length - 1].focus(); return; }
        if(e.target.closest('[data-ikszx]')){ const r = szOf(e.target), sz = pzTorzsGet().ikonSzab; if(r){ sz.splice(sz.indexOf(r), 1); kesz(); } return; }
        if(e.target.closest('[data-ikszkep]')){ const id = e.target.closest('[data-ikszid]').dataset.ikszid, d = await pzSzolgKepValaszt();
            const r = d && pzTorzsGet().ikonSzab.find(y => y.id === id); if(r){ r.kep = d; delete r.web; kesz(); } return; }
        if(e.target.closest('[data-ikszkepx]')){ const r = szOf(e.target); if(r){ delete r.kep; kesz(); } return; }
        const fb = e.target.closest('[data-pzikful]'); if(fb){ szuro = fb.dataset.pzikful; lap = 60; rajz(); return; }
        if(e.target.closest('[data-pziktobb]')){ lap += 60; rajz(); return; }
        if(e.target.closest('[data-pzikossz]')){ osszevon(); return; }
        const jb = e.target.closest('[data-ikjel]'); if(jb){ const n = jb.closest('[data-ikn]').dataset.ikn; if(jb.checked) jel.add(n); else jel.delete(n); rajz(); return; }
        const pf = e.target.closest('[data-ikprof]'); if(pf){ pzSzolgProfilNyit(pf.closest('[data-ikn]').dataset.ikn); if(!host) ov.remove(); return; }
        const md = e.target.closest('[data-ikmod]'); if(md){ nyit.add(md.closest('[data-ikn]').dataset.ikn); rajz(); return; }
        const w = e.target.closest('[data-ikweb]');
        if(w){ const x = szolgOf(w); if(x){ x.web = w.dataset.ikweb; kesz(); } return; }
        if(e.target.closest('[data-ikkep]')){ const n = e.target.closest('[data-ikn]').dataset.ikn, d = await pzSzolgKepValaszt(); const x = d && (pzSzolgOf(n) || pzSzolgFelvesz(n, false)); if(x){ x.kep = d; kesz(); } return; }
        if(e.target.closest('[data-ikvissza]')){ const x = pzSzolgOf(e.target.closest('[data-ikn]').dataset.ikn); if(x){ delete x.kep; delete x.web; kesz(); } return; }
    });
    // keresés: rövid késleltetéssel, hogy gépelés közben ne rajzolja újra minden betűnél
    ov.querySelector('#pzIkQ')?.addEventListener('input', e => { clearTimeout(qId); const v = e.target.value; qId = setTimeout(() => { q = pzNorm(v.trim()); lap = 60; rajz(); }, 160); });
    ov.addEventListener('change', e => {
        if(e.target.matches('[data-ikszq]')){ const r = szOf(e.target); if(r){ r.q = e.target.value.trim(); kesz(); } return; }
        if(e.target.matches('[data-ikszweb]')){ const r = szOf(e.target); if(r){ const v = e.target.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase(); if(v) r.web = v; else delete r.web; kesz(); } return; }
        if(!e.target.matches('[data-ikwebi]')) return;
        const v = e.target.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase(); if(!v) return;
        const x = szolgOf(e.target); if(x){ x.web = v; kesz(); }
    });
    try { await Promise.all([pzLoadKat(), pzLoadTorzs()]); szRajz(); if(mod === 'szab') return;
        // ami már be van töltve, azonnal látszik; a hiányzó hónapok után frissül
        const elo = (await pzIkonGyujt(true)).sort((a, b) => b.db - a.db || b.o - a.o); if(elo.length){ l = elo; rajz(); }
        l = (await pzIkonGyujt()).sort((a, b) => b.db - a.db || b.o - a.o); }
    catch(err){ ov.querySelector('#pzIkFej').textContent = 'A tételek betöltése nem sikerült: ' + (err.message || err); return; }
    rajz();
}
// Származtatott számok. A NETTÓ VAGYON az eszközök és a tartozások
// különbsége – ez MÁS, mint a tervező "vagyon" oszlopa, ami az év eleji
// összeg és a félretett pénz összege. Az egyik állapot, a másik folyamat,
// ezért külön is nevezzük őket, nehogy összekeverednek.
// A kintlévőség (ami neked jár vissza) is eszköz.
const pzEszkoz   = () => pzTorzsGet().vagyon.reduce((sz,x) => sz + (x.o||0), 0) + pzTarcaOssz() + pzKintOssz();
const pzTartozas = () => pzTorzsGet().hitel.reduce((sz,x) => sz + (x.o||0), 0);
const pzNetto    = () => pzEszkoz() - pzTartozas();
// Éves előfizetés: gyak = 'ev', evho = a hónap (1–12). A havi összesítésekben 1/12-ével számít.
const pzElofizEves = x => x.gyak === 'ev';
const pzElofizHaviResz = x => pzElofizEves(x) ? (x.o || 0) / 12 : (x.o || 0);
const pzElofizHavi = () => Math.round(pzTorzsGet().elofiz.reduce((sz,x) => sz + pzElofizHaviResz(x), 0));

// A hónapok, amelyeknél a szerver válasza még úton van (a helyi másolattal dolgozunk).
// Ilyenkor a mentés csak helyben történik; a válasz megérkezésekor a közben rögzített
// tételeket összefésüljük a szerveren lévőkkel, és úgy töltjük fel – így a másik
// eszközön közben rögzített tétel sem vész el.
const pzTranzKesik = new Set();
const pzTranzNemFriss = ho => pzTranzHiba.has(ho) || pzTranzKesik.has(ho);
async function pzLoadTranz(hoKulcs){
    if(pzTranz[hoKulcs]) return pzTranz[hoKulcs];
    const helyi = store.load(pzTKey() + '_' + hoKulcs, null);
    if(helyi) pzTranz[hoKulcs] = helyi;
    const uid = pzUid();
    if(uid && typeof window.sfGetPzTranz === 'function'){
        const szerver = sfEredmeny(window.sfGetPzTranz(uid, hoKulcs));
        const alkalmaz = r => {
            if(!r.ok){ pzTranzHiba.add(hoKulcs); console.warn('Költésnapló betöltése sikertelen:', r.e); return; }
            const tavoli = r.v;
            if(tavoli && Array.isArray(tavoli.tetelek)) {
                pzTranz[hoKulcs] = tavoli.tetelek;
                store.save(pzTKey() + '_' + hoKulcs, tavoli.tetelek);
            }
            else if(!helyi) store.save(pzTKey() + '_' + hoKulcs, []);   // üres hónap – legközelebb nem kell rá várni
            pzTranzHiba.delete(hoKulcs);
        };
        const r = helyi ? await sfVarakozik(szerver) : await szerver;
        if(r) alkalmaz(r);
        else {
            const obj = pzTranz[hoKulcs], pill = JSON.stringify(obj);
            pzTranzKesik.add(hoKulcs);
            szerver.then(r2 => {
                if(pzTranz[hoKulcs] !== obj) return;
                pzTranzKesik.delete(hoKulcs);
                if(!r2.ok){ pzTranzHiba.add(hoKulcs); console.warn('Költésnapló betöltése sikertelen:', r2.e); return; }
                pzTranzHiba.delete(hoKulcs);
                const tav = r2.v && Array.isArray(r2.v.tetelek) ? r2.v.tetelek : null;
                if(!tav){ if(JSON.stringify(obj) !== pill) pzSaveTranz(hoKulcs); return; }
                const m = sfKesoBeolvaszt(obj, pill, tav);
                if(m === 'fesult') pzSaveTranz(hoKulcs); else if(m) store.save(pzTKey() + '_' + hoKulcs, obj);
                // a későn megjött hónap tény-számai is frissüljenek a Tervezőben (pl. kihagyott tételek)
                if(m){ const [y, mm] = hoKulcs.split('-').map(Number); if(pzMonths(y)[mm - 1].naplo){ pzSyncTervezo(hoKulcs); if(pzView === 'terv') renderPenzugyek(); } }
            });
        }
    }
    return (pzTranz[hoKulcs] = pzTranz[hoKulcs] || []);
}
function pzSaveTranz(hoKulcs){
    const lista = pzTranz[hoKulcs] || [];
    store.save(pzTKey() + '_' + hoKulcs, lista);
    if(pzTranzKesik.has(hoKulcs)) return;      // a szerver válaszának megérkezésekor töltjük fel (összefésülve)
    const uid = pzUid();
    if(uid && typeof window.sfSavePzTranz === 'function')
        window.sfSavePzTranz(uid, hoKulcs, { tetelek: lista })
            .catch(e => alert('A tétel mentése a szerverre nem sikerült: ' + (e.message || e)
                + '\n\nA böngésződben megmaradt, de másik eszközön nem fog látszani.'));
}
async function pzLoadKat(){
    if(pzKat) return pzKat;
    const helyi = store.load(pzTKey() + '_kat', null);
    if(helyi) pzKat = helyi;
    const uid = pzUid();
    const olvas = window.sfGetPzTranzStrict || window.sfGetPzTranz;
    if(uid && typeof olvas === 'function'){
        const szerver = sfEredmeny(olvas(uid, 'katalogus'));
        const r = helyi ? await sfVarakozik(szerver) : await szerver;
        if(!r){
            const obj = pzKatalogus(), pill = JSON.stringify(obj);
            szerver.then(r2 => {
                if(pzKat !== obj || JSON.stringify(obj) !== pill || !r2.ok) return;   // közben módosult / eldobtuk
                const t = r2.v;
                if(t && t.kiadas && (t.mentve || !(helyi.kiadas || []).some(x => !Array.isArray(x) && (x.k || 0) > 0)) && JSON.stringify(t) !== pill){
                    pzKat = sfCserel(obj, t); store.save(pzTKey() + '_kat', t); if(JSON.stringify(pzKatalogus()) !== pill) sfKesoFrissit();
                }
            });
            return pzKatalogus();
        }
        try {
            if(!r.ok) throw r.e;
            const t = r.v;
            const keretDb = k => (k && k.kiadas ? k.kiadas.filter(x => !Array.isArray(x) && (x.k || 0) > 0).length : 0);
            // Önjavítás: a szerveren a javítás előtti, KERET NÉLKÜLI lista van (nincs időbélyege),
            // ezen az eszközön viszont be vannak állítva a keretek → ez a helyes, feltöltjük.
            if(t && t.kiadas && !t.mentve && keretDb(t) === 0 && keretDb(helyi) > 0 && window.sfGetPzTranzStrict && typeof window.sfSavePzTranz === 'function'){
                pzKat = helyi; pzSaveKat();
            }
            else if(t && t.kiadas) { pzKat = t; store.save(pzTKey() + '_kat', t); }
            // A szerveren még nincs katalógus, ezen az eszközön viszont van (pl. egy
            // régebbi, csak helyben sikerült mentésből) → feltöltjük, hogy a többi
            // eszköz (telefon) is lássa ugyanazokat a kategóriákat és havi kereteket.
            else if(!t && helyi && helyi.kiadas && window.sfGetPzTranzStrict && typeof window.sfSavePzTranz === 'function')
                window.sfSavePzTranz(uid, 'katalogus', pzKatalogus()).catch(e => console.warn('Kategóriák feltöltése sikertelen:', e));
        } catch(e){ console.warn('Kategóriák betöltése sikertelen:', e); }
    }
    if(pzKatUtazasPotol()) pzSaveKat();
    return pzKatalogus();
}
// Egyszeri pótlás: az Utazás kategória új alkategóriái (Szállás, Repülőjegy…) a meglévő
// katalógusba is bekerülnek. Csak a saját katalógusban, és csak egyszer (utazasAl jelző).
function pzKatUtazasPotol(){
    if(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid) return false;
    const k = pzKatalogus(); if(k.utazasAl) return false;
    k.utazasAl = 1;
    const u = (k.kiadas || []).find(x => pzNorm(x.n) === 'utazas');
    if(u){ u.al = u.al || []; for(const a of PZ_UTAZAS_AL) if(!u.al.some(x => pzNorm(x) === pzNorm(a))) u.al.push(a); }
    return true;
}
function pzSaveKat(){
    pzKatalogus().mentve = new Date().toISOString();
    store.save(pzTKey() + '_kat', pzKatalogus());
    const uid = pzUid();
    if(uid && typeof window.sfSavePzTranz === 'function')
        return window.sfSavePzTranz(uid, 'katalogus', pzKatalogus())
            .catch(e => { console.warn('Kategóriák mentése sikertelen:', e); pzHibaJelzes('A kategóriák / keretek mentése a szerverre nem sikerült', e); return false; });
    return Promise.resolve();
}
// Jól látható hibasáv a képernyő alján – a szerverre mentés hibája ne maradjon rejtve.
function pzHibaJelzes(cim, e){
    const d = document.createElement('div');
    d.className = 'pz-hibasav';
    d.innerHTML = `<b>${esc(cim)}</b><span>${esc((e && (e.code || e.message)) || String(e || ''))}</span>`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 9000);
}
// Szinkron-ellenőrzés: mit lát a szerver, és mit ez az eszköz a kategóriákból és a keretekből.
async function pzKatSzinkronInfo(){
    const uid = pzUid(), helyi = pzKatalogus();
    const db = k => (k && k.kiadas ? k.kiadas.filter(x => (x.k || 0) > 0).length : 0);
    const ido = k => k && k.mentve ? new Date(k.mentve).toLocaleString('hu-HU', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' }) : 'ismeretlen időpontban';
    const olvas = window.sfGetPzTranzStrict || window.sfGetPzTranz;
    let szerver = null, hiba = '';
    if(!uid) hiba = 'nincs bejelentkezve';
    else if(typeof olvas !== 'function') hiba = 'a szerver nem érhető el';
    else { try { szerver = await olvas(uid, 'katalogus'); } catch(e){ hiba = (e && (e.code || e.message)) || String(e); } }
    return { helyiDb: db(helyi), helyiKat: (helyi.kiadas || []).length, helyiIdo: ido(helyi),
             szerverVan: !!(szerver && szerver.kiadas), szerverDb: db(szerver), szerverKat: szerver && szerver.kiadas ? szerver.kiadas.length : 0, szerverIdo: ido(szerver), hiba };
}

// A hónap heteire bontás HÉTFŐVEL kezdve – a hét így nem lóg át a szomszéd
// hónapba, a részösszegek ezért mindig a kiválasztott hónapon belül maradnak.
function pzHetek(hoKulcs){
    const [y, m] = hoKulcs.split('-').map(Number);
    const utolso = new Date(y, m, 0).getDate();
    const ki = [];
    let kezd = 1;
    while(kezd <= utolso){
        const d = new Date(y, m - 1, kezd);
        const hatra = (7 - ((d.getDay() + 6) % 7)) - 1;     // a hét végéig hátralévő napok
        const veg = Math.min(utolso, kezd + hatra);
        ki.push({ tol: kezd, ig: veg });
        kezd = veg + 1;
    }
    return ki;
}
// Tételfelvitel. A legördülők helyett IKONOS RÁCS: 20 kategóriánál a select
// azt jelentené, hogy minden felvitelnél végig kell olvasni a listát. Így
// egy pillantás elég, és az ikon a listában is ugyanaz – ugyanazt keresed
// mindkét helyen.
// A "elotolt" a gyors rögzítő sorból jön (Részletes…): amit ott már
// beírtak, azt itt nem kell újra.
// Átutalás-párok: ha két számla kivonatát is importálod, ugyanaz az átutalás
// az egyiken kiadásként, a másikon bevételként jelenik meg. Párnak számít az
// ellentétes irányú, azonos összegű tétel egy MÁSIK tárcán, legfeljebb 3 nap
// eltéréssel. A keresés a betöltött hónapokban fut (a szomszédos hónapokat
// a hívó tölti be, ha kell).
const PZ_ATU_NAP = 3;
const pzNapKul = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
function pzAtuParok(x){
    if(!x || (x.t !== 'ki' && x.t !== 'bev') || !x.p || x.elo || !(x.o > 0)) return [];
    const ellen = x.t === 'ki' ? 'bev' : 'ki', ki = [];
    for(const [ho, lista] of Object.entries(pzTranz)) for(const y of lista || [])
        if(y && y.id !== x.id && y.t === ellen && y.p && y.p !== x.p && !y.elo && y.o === x.o && y.d && pzNapKul(y.d, x.d) <= PZ_ATU_NAP)
            ki.push({ y, ho });
    return ki.sort((a, b) => pzNapKul(a.y.d, x.d) - pzNapKul(b.y.d, x.d));
}
// Egy (kézzel rögzített) átutalás már meglévő, importált másik oldala.
function pzAtuDuplak(uj){
    const ki = [];
    for(const [ho, lista] of Object.entries(pzTranz)) for(const y of lista || []){
        if(!y || y.id === uj.id || y.o !== uj.o || !y.d || pzNapKul(y.d, uj.d) > PZ_ATU_NAP || y.elo) continue;
        if((y.t === 'bev' && y.p === uj.p2) || (y.t === 'ki' && y.p === uj.p)) ki.push({ y, ho });
    }
    return ki;
}
// Egy kiadás és a másik tárcán lévő bevétel-párja egyetlen átutalássá vonva. A kettő együttes hatása
// pontosan az átutalásé, ezért a tárcák egyenlegéhez nem kell nyúlni. Visszaadja az új tételt.
function pzAtuOsszevon(x, y, hoY){
    const kiT = x.t === 'ki' ? x : y, beT = x.t === 'ki' ? y : x;
    const uj = { id: x.id, t: 'atu', d: kiT.d, k: '', a: '', m: kiT.m || beT.m || '', o: kiT.o, p: kiT.p, p2: beT.p };
    if(kiT.ido) uj.ido = kiT.ido;
    const tg = [...new Set([...pzTg(x), ...pzTg(y)])]; if(tg.length) uj.tg = tg;
    const hoX = String(x.d).slice(0, 7), celHo = uj.d.slice(0, 7), erintett = new Set([hoX, hoY || String(y.d).slice(0, 7), celHo]);
    pzTranz[hoX] = (pzTranz[hoX] || []).filter(z => z.id !== x.id);
    for(const h of erintett) if(pzTranz[h]) pzTranz[h] = pzTranz[h].filter(z => z.id !== y.id);
    (pzTranz[celHo] = pzTranz[celHo] || []).push(uj);
    for(const h of erintett){ pzSaveTranz(h); pzSyncTervezo(h); }
    return uj;
}
const pzTetelSzo = y => `${(pzTarcaOf(y.p) || {}).n || 'Tárca'} · ${y.t === 'bev' ? '+' : '−'}${pzFt(y.o)} Ft · ${PZ_HO_ROV[+y.d.slice(5,7) - 1]} ${+y.d.slice(8,10)}.${y.m || y.k ? ' · ' + (y.m || y.k) : ''}`;

// ===== Számlák, blokkok a tételekhez =====
// Kép vagy PDF; a Firestore-ban dokumentumonként (pz_szamlak), a tétel csak
// a hivatkozást tárolja: t.sz = [{ id, nev, mime }]. A képet feltöltés előtt
// zsugorítjuk (legfeljebb 1600 px, JPEG), mert egy dokumentum legfeljebb 1 MB.
const PZ_SZ_PDF_MAX = 700 * 1024;
const PZ_CLIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.4 11.1 12.2 20.3a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>';
const pzSzCache = new Map();
const pzFajlDataUrl = f => new Promise((ok, hiba) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => hiba(r.error); r.readAsDataURL(f); });
async function pzSzamlaFajlbol(f){
    const nev = String(f.name || 'szamla').slice(0, 80);
    if(f.type === 'application/pdf' || /\.pdf$/i.test(nev)){
        if(f.size > PZ_SZ_PDF_MAX) throw new Error(`A PDF legfeljebb 700 KB lehet (ez ${Math.round(f.size / 1024)} KB) – fotózd le, vagy tömörítsd.`);
        return { mime: 'application/pdf', data: await pzFajlDataUrl(f), nev };
    }
    if(!/^image\//.test(f.type) && !/\.(jpe?g|png|heic|heif|webp|gif)$/i.test(nev)) throw new Error('Csak kép vagy PDF csatolható.');
    const url = URL.createObjectURL(f);
    try {
        const img = await new Promise((ok, hiba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => hiba(new Error('A képet nem sikerült beolvasni.')); i.src = url; });
        for(const [max, q] of [[1600, 0.78], [1200, 0.7], [900, 0.6]]){
            const ar = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
            const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * ar); c.height = Math.round(img.naturalHeight * ar);
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
            const data = c.toDataURL('image/jpeg', q);
            if(data.length < 900000) return { mime: 'image/jpeg', data, nev: nev.replace(/\.[a-z0-9]+$/i, '') + '.jpg' };
        }
        throw new Error('A kép túl nagy még tömörítve is.');
    } finally { URL.revokeObjectURL(url); }
}
async function pzSzamlaAdat(id){
    if(pzSzCache.has(id)) return pzSzCache.get(id);
    const d = window.sfPzSzamla ? await window.sfPzSzamla.get(id) : null;
    if(d) pzSzCache.set(id, d);
    return d;
}
const pzDataBlob = data => { const [fej, b64] = String(data).split(','), mime = (fej.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
    const bin = atob(b64), u = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime }); };
async function pzSzamlaNez(sz){
    const ov = document.createElement('div');
    ov.className = 'modal-overlay pz-sz-nezo';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:760px;"><div class="modal-head"><h3>${esc(sz.nev || 'Számla')}</h3><button class="modal-x" data-szx>&times;</button></div>
        <div class="modal-body"><div class="pz-ures">Betöltés…</div></div><div class="modal-foot"></div></div>`;
    document.body.appendChild(ov);
    let url = '';
    const zar = () => { ov.remove(); if(url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-szx]')) zar(); });
    try {
        const d = await pzSzamlaAdat(sz.id); if(!ov.isConnected) return;
        if(!d) throw new Error('A számla nem található (lehet, hogy törölték).');
        url = URL.createObjectURL(pzDataBlob(d.data));
        ov.querySelector('.modal-body').innerHTML = d.mime === 'application/pdf'
            ? `<iframe class="pz-sz-pdf" src="${url}" title="${esc(sz.nev || 'PDF')}"></iframe>`
            : `<img class="pz-sz-kep" src="${url}" alt="${esc(sz.nev || 'Számla')}">`;
        ov.querySelector('.modal-foot').innerHTML = `<a class="btn" href="${url}" target="_blank" rel="noopener">Megnyitás új lapon ↗</a>
            <a class="btn primary" href="${url}" download="${esc(d.nev || sz.nev || 'szamla')}" style="background:var(--blue);color:#fff;border-color:var(--blue);">Letöltés</a>`;
    } catch(e){ ov.querySelector('.modal-body').innerHTML = `<div class="pz-hibaszo">${esc(e.message || String(e))}</div>`; }
}

// ===== Stoa: tétel rögzítése egyetlen alsó lapon (szem-design/handoff – „Tranzakció rögzítése”) =====
let pzSt = null;
const PZ_ST_TIP = [['ki', 'Kiadás'], ['bev', 'Bevétel'], ['atu', 'Átutalás']];
async function pzStLap(elo = {}){
    // új egységes, lépésenkénti rögzítő panel (az átutalás marad a régi lapon)
    if(elo.t !== 'atu') return pzUjLap(elo);
    if(elo.t !== 'atu' && typeof stRogNyit === 'function') return stRogNyit(elo.t === 'bev' ? 'bevetel' : 'koltes', { ...(elo.p ? { p: elo.p } : {}), ...(elo.o ? { o: elo.o } : {}), ...(elo.k ? { k: elo.k } : {}), ...(elo.m ? { m: elo.m } : {}) });
    await Promise.all([pzLoadKat(), pzLoadTorzs(), pzLoadTranz(pzMaHo()), pzLoadTranz(pzHoLep(pzMaHo(), -1))]).catch(() => null);
    const w = pzTorzsGet().penztarca;
    pzSt = { t: elo.t || 'ki', o: '', d: pzMaStr(), m: '', k: '', a: '', p: elo.p || pzAktTarca() || (w[0] && w[0].id) || '', p2: '', nyit: 'osszeg', ker: '', mindKat: false };
    document.getElementById('pzStLap')?.remove();
    const ov = document.createElement('div'); ov.id = 'pzStLap'; ov.className = 'st-lap-hatter';
    ov.innerHTML = '<div class="st-lap" role="dialog" aria-modal="true" aria-label="Tétel rögzítése"></div>';
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('be'));
    pzStRajz();
}
function pzStZar(){ const ov = document.getElementById('pzStLap'); if(!ov) return; ov.classList.remove('be'); setTimeout(() => ov.remove(), 220); pzSt = null; }
function pzStLegutobbi(){
    const l = [], lat = new Set();
    const mind = Object.values(pzTranz).flat().filter(t => t && t.t === pzSt.t && t.m && t.t !== 'atu').sort((a, b) => String(b.d).localeCompare(String(a.d)) || String(b.ido || '').localeCompare(String(a.ido || '')));
    for(const t of mind){ const k = pzNorm(pzNevTiszta(t.m)); if(lat.has(k)) continue; lat.add(k); l.push(t); if(l.length >= 4) break; }
    return l;
}
function pzStHolJavas(){
    const f = pzNorm(pzSt.ker || '').trim();
    const db = new Map();
    for(const t of Object.values(pzTranz).flat()){ if(!t || !t.m || t.t !== pzSt.t) continue;
        const n = pzNevTiszta(t.m).trim(); if(!n) continue; const k = pzNorm(n);
        const x = db.get(k) || { n, db: 0, t }; x.db++; if(String(t.d) >= String(x.t.d)) x.t = t; db.set(k, x); }
    for(const x of pzSzolgJavas('', pzSt.t)) { const k = pzNorm(x.n); if(!db.has(k)) db.set(k, { n: x.n, db: x.db || 0, t: x.utolso || {} }); }
    return [...db.entries()].filter(([k]) => !f || k.includes(f)).sort((a, b) => (f ? b[0].startsWith(f) - a[0].startsWith(f) : 0) || b[1].db - a[1].db).slice(0, 6).map(e => e[1]);
}
function pzStRajz(){
    const lap = document.querySelector('#pzStLap .st-lap'); if(!lap || !pzSt) return;
    const S = pzSt, w = pzTorzsGet().penztarca, atu = S.t === 'atu', bev = S.t === 'bev';
    const o = +S.o || 0, jel = atu ? '' : bev ? '+' : '−';
    const kat = S.k ? pzKatOf(S.t, S.k) : null;
    const tarcaN = id => (pzTarcaOf(id) || {}).n || '';
    const ma = pzMaStr(), teg = (() => { const x = new Date(); x.setDate(x.getDate() - 1); return pzNapStr(x); })();
    const datumSzo = S.d === ma ? 'Ma' : S.d === teg ? 'Tegnap' : pzNapCim(S.d);
    const sor = (kulcs, cim, ertek, tartalom) => `<div class="st-lsor${S.nyit === kulcs ? ' nyit' : ''}">
        <button type="button" class="fej" data-pzstnyit="${kulcs}" aria-expanded="${S.nyit === kulcs}"><span class="c">${cim}</span><span class="v${ertek ? '' : ' ures'}">${ertek || 'Válassz'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        ${S.nyit === kulcs ? `<div class="tart">${tartalom}</div>` : ''}</div>`;
    const tarcaChipek = (mezo, kizart) => `<div class="st-lchip">${w.length ? w.map(x => `<button type="button" class="${S[mezo] === x.id ? 'on' : ''}" data-pzsttarca="${mezo}|${esc(x.id)}"${kizart === x.id ? ' disabled' : ''}>${esc(x.n)}</button>`).join('')
        : '<span class="halk">Még nincs pénztárca.</span>'}${mezo === 'p' && !atu ? `<button type="button" class="${S.p ? '' : 'on'}" data-pzsttarca="p|">Nincs</button>` : ''}</div>`;
    const mindKat = pzGyakoriKat(S.t), katL = S.mindKat ? mindKat : mindKat.slice(0, 10);
    if(S.k && !katL.some(k => k.n === S.k) && kat) katL.push(kat);
    const javas = S.nyit === 'hol' ? pzStHolJavas() : [];
    const leg = !S.o && !S.m && !atu ? pzStLegutobbi() : [];
    lap.innerHTML = `
        <div class="st-lfej"><div class="st-ltip" role="group" aria-label="Típus">${PZ_ST_TIP.map(([k, n]) => `<button type="button" class="${S.t === k ? 'on' : ''}" data-pzsttip="${k}">${n}</button>`).join('')}</div>
            <button type="button" class="x" data-pzstzar aria-label="Bezárás">✕</button></div>
        ${leg.length ? `<div class="st-lleg"><span class="c">Legutóbbi · egy koppintás</span><div class="st-lchip">${leg.map((t, i) => `<button type="button" data-pzstleg="${i}">${esc(pzNevRovid(t.m))} · ${pzFt(t.o)}</button>`).join('')}</div></div>` : ''}
        <button type="button" class="st-losszeg${S.nyit === 'osszeg' ? ' akt' : ''} ${atu ? '' : bev ? 'be' : 'ki'}" data-pzstnyit="osszeg">${o ? jel + pzFt(o) : '0'} <small>Ft</small></button>
        <div class="st-lsorok">
            ${sor('datum', 'Dátum', datumSzo, `<div class="st-lchip"><button type="button" class="${S.d === ma ? 'on' : ''}" data-pzstdatum="${ma}">Ma</button><button type="button" class="${S.d === teg ? 'on' : ''}" data-pzstdatum="${teg}">Tegnap</button>
                <label class="${S.d !== ma && S.d !== teg ? 'on' : ''}">Más nap<input type="date" id="pzStDatum" value="${esc(S.d)}" max="${ma}"></label></div>`)}
            ${atu ? sor('honnan', 'Honnan', tarcaN(S.p), tarcaChipek('p', S.p2)) + sor('hova', 'Hová', tarcaN(S.p2), tarcaChipek('p2', S.p))
                + sor('hol', 'Megjegyzés', esc(S.m), `<input type="text" class="st-linput" id="pzStHol" value="${esc(S.m)}" placeholder="pl. megtakarításba" maxlength="120">`)
            : sor('hol', bev ? 'Kitől' : 'Hol', esc(S.m), `<input type="search" class="st-linput" id="pzStHol" value="${esc(S.ker || S.m)}" placeholder="${bev ? 'Kitől érkezett?' : 'Hol költötted?'}" maxlength="120" autocomplete="off">
                    <div class="st-ljavas" id="pzStJavas">${pzStJavasHtml(javas)}</div>`)
              + sor('kat', 'Kategória', S.k ? esc(S.k) + (S.a ? ' › ' + esc(S.a) : '') : '', `<div class="st-lkat">${katL.map(k => `<button type="button" class="${S.k === k.n ? 'on' : ''}" data-pzstkat="${esc(k.n)}">${pzIk(k.i, k.c)}<span>${esc(k.n)}</span></button>`).join('')}
                    ${mindKat.length > 10 ? `<button type="button" class="tobb" data-pzstkatmind>${S.mindKat ? 'Kevesebb' : `+${mindKat.length - 10}`}</button>` : ''}</div>
                    ${kat && (kat.al || []).length ? `<div class="st-lchip al">${kat.al.map(a => `<button type="button" class="${S.a === a ? 'on' : ''}" data-pzstal="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : ''}`)
              + sor('mibol', bev ? 'Hová' : 'Miből', S.p ? esc(tarcaN(S.p)) : 'Nincs tárca', tarcaChipek('p'))}
        </div>
        ${S.nyit === 'osszeg' ? `<div class="st-lbill">${['1','2','3','4','5','6','7','8','9','000','0','⌫'].map(b => `<button type="button" data-pzstbill="${b}" aria-label="${b === '⌫' ? 'Törlés' : b}">${b}</button>`).join('')}</div>` : ''}
        <div class="st-lalja"><button type="button" class="link" data-pzstreszl>Részletes űrlap</button>
            <button type="button" class="ment" data-pzstment${o ? '' : ' disabled'}>Mentés${o ? ' · ' + jel + pzFt(o) + ' Ft' : ''}</button></div>
        <div class="st-lhiba" id="pzStHiba"></div>`;
}
function pzStJavasHtml(javas){
    const S = pzSt; const ker = (S.ker || '').trim();
    return javas.map((x, i) => `<button type="button" data-pzstjav="${esc(x.n)}"><b>${esc(x.n)}</b><em>${x.t && x.t.k ? esc(x.t.k) + (x.t.a ? ' › ' + esc(x.t.a) : '') + ' · ' : ''}${x.db}×</em></button>`).join('')
        + (ker && !javas.some(x => pzNorm(x.n) === pzNorm(ker)) ? `<button type="button" data-pzstjav="${esc(ker)}" class="uj"><b>+ „${esc(ker)}” felvétele</b></button>` : '');
}
async function pzStMent(){
    const S = pzSt; if(!S) return;
    const hiba = t => { const h = document.getElementById('pzStHiba'); if(h) h.textContent = t; };
    const o = +S.o || 0; if(o <= 0) return hiba('Add meg az összeget.');
    const ho = S.d.slice(0, 7); await pzLoadTranz(ho);
    const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const ido = S.d === pzMaStr() ? pzMostIdo() : '';
    let uj;
    if(S.t === 'atu'){
        if(!S.p || !S.p2) return hiba('Válaszd ki, honnan hová megy a pénz.');
        uj = { id, t:'atu', d:S.d, ido, k:'', a:'', m:S.m.trim(), o, p:S.p, p2:S.p2 };
    } else {
        const k = S.k || (pzKatOf(S.t, 'Egyéb') ? 'Egyéb' : (pzLista(S.t)[0] || {}).n || 'Egyéb');
        uj = { id, t:S.t, d:S.d, ido, k, a:S.k ? S.a : '', m:S.m.trim(), o, ...(S.p ? { p:S.p } : {}) };
    }
    if(!ido) delete uj.ido;
    pzTranz[ho] = pzTranz[ho] || []; pzTranz[ho].push(uj); pzSaveTranz(ho);
    let torzs = pzTarcaHat(uj, 1);
    if(uj.m && uj.t !== 'atu' && typeof pzSzolgFelvesz === 'function'){ try { if(pzSzolgFelvesz(uj.m)) torzs = true; } catch(_){} }
    if(torzs) pzSaveTorzs();
    if(uj.t !== 'atu') pzSyncTervezo(ho);
    if(uj.p){ pzGyTarca = uj.p; try { localStorage.setItem('sf_pz_tarca_' + pzUid(), uj.p); } catch(_){} }
    pzStZar();
    if(typeof stoaToast === 'function') stoaToast(`${uj.t === 'atu' ? 'Átutalás ' : uj.t === 'bev' ? '+' : '−'}${pzFt(o)} Ft${uj.k ? ' · ' + uj.k : ''}${uj.m ? ' · ' + uj.m : ''}`);
    const pg = document.getElementById('page-penzugyek'); if(pg && !pg.hidden){ pzTHo = ho; pzFrissit(); }
}
document.addEventListener('click', e => {
    const ov = document.getElementById('pzStLap'); if(!ov || !pzSt || !ov.contains(e.target)) return;
    const S = pzSt;
    if(e.target === ov || e.target.closest('[data-pzstzar]')) return pzStZar();
    const g = sel => e.target.closest(sel);
    let b;
    if((b = g('[data-pzsttip]'))){ if(S.t !== b.dataset.pzsttip){ S.t = b.dataset.pzsttip; S.k = ''; S.a = ''; if(S.t === 'atu' && S.nyit === 'kat') S.nyit = 'osszeg'; } return pzStRajz(); }
    if((b = g('[data-pzstleg]'))){ const t = pzStLegutobbi()[+b.dataset.pzstleg]; if(t){ Object.assign(S, { m: pzNevTiszta(t.m), k: t.k || '', a: t.a || '', p: t.p || S.p, o: String(t.o || '') }); } return pzStRajz(); }
    if((b = g('[data-pzstnyit]'))){ const k = b.dataset.pzstnyit; S.nyit = S.nyit === k && k !== 'osszeg' ? 'osszeg' : k; if(k === 'hol') S.ker = S.m; pzStRajz();
        if(S.nyit === 'hol') setTimeout(() => document.getElementById('pzStHol')?.focus(), 30); return; }
    if((b = g('[data-pzstbill]'))){ const v = b.dataset.pzstbill; S.o = v === '⌫' ? S.o.slice(0, -1) : (S.o + v).replace(/^0+/, '').slice(0, 10); return pzStRajz(); }
    if((b = g('[data-pzstdatum]'))){ S.d = b.dataset.pzstdatum; S.nyit = 'osszeg'; return pzStRajz(); }
    if((b = g('[data-pzsttarca]'))){ const [m, id] = b.dataset.pzsttarca.split('|'); S[m] = id; S.nyit = 'osszeg'; return pzStRajz(); }
    if((b = g('[data-pzstkat]'))){ S.k = b.dataset.pzstkat; S.a = ''; const kk = pzKatOf(S.t, S.k); if(!(kk && (kk.al || []).length)) S.nyit = 'osszeg'; return pzStRajz(); }
    if(g('[data-pzstkatmind]')){ S.mindKat = !S.mindKat; return pzStRajz(); }
    if((b = g('[data-pzstal]'))){ S.a = S.a === b.dataset.pzstal ? '' : b.dataset.pzstal; S.nyit = 'osszeg'; return pzStRajz(); }
    if((b = g('[data-pzstjav]'))){ const n = b.dataset.pzstjav; S.m = n; S.ker = '';
        const x = Object.values(pzTranz).flat().filter(t => t && t.t === S.t && t.m && pzNorm(pzNevTiszta(t.m)) === pzNorm(n)).sort((a, c) => String(c.d).localeCompare(String(a.d)))[0];
        if(x){ if(x.k && pzKatOf(S.t, x.k)){ S.k = x.k; S.a = x.a || ''; } if(x.p && pzTarcaOf(x.p)) S.p = x.p; }
        S.nyit = 'osszeg'; return pzStRajz(); }
    if(g('[data-pzstment]')) return pzStMent();
    if(g('[data-pzstreszl]')){ const elo = { t: S.t, ...(S.p ? { p: S.p } : {}), ...(S.k ? { k: S.k } : {}), ...(S.o ? { o: +S.o } : {}), ...(S.m ? { m: S.m } : {}), d: S.d, _regi: true, _teljes: true }; pzStZar(); pzTHo = S.d.slice(0, 7); return pzTetelModal(null, elo); }
});
document.addEventListener('input', e => {
    if(!pzSt) return;
    if(e.target.id === 'pzStHol'){ if(pzSt.t === 'atu'){ pzSt.m = e.target.value; return; } pzSt.ker = e.target.value; const j = document.getElementById('pzStJavas'); if(j) j.innerHTML = pzStJavasHtml(pzStHolJavas()); }
    if(e.target.id === 'pzStDatum' && e.target.value){ pzSt.d = e.target.value; }
});
document.addEventListener('change', e => { if(pzSt && e.target.id === 'pzStDatum' && e.target.value){ pzSt.d = e.target.value; pzSt.nyit = 'osszeg'; pzStRajz(); } });
document.addEventListener('keydown', e => {
    if(!pzSt || !document.getElementById('pzStLap')) return;
    if(e.key === 'Escape') return pzStZar();
    if(e.target.id === 'pzStHol' && e.key === 'Enter'){ e.preventDefault(); const v = e.target.value.trim(); if(pzSt.t === 'atu'){ pzSt.m = v; pzSt.nyit = 'osszeg'; return pzStRajz(); }
        const b = document.querySelector('#pzStJavas [data-pzstjav]'); if(b) b.click(); else { pzSt.m = v; pzSt.nyit = 'osszeg'; pzStRajz(); } return; }
    if(pzSt.nyit === 'osszeg' && !/INPUT|TEXTAREA/.test(e.target.tagName)){
        if(/^[0-9]$/.test(e.key)){ pzSt.o = (pzSt.o + e.key).replace(/^0+/, '').slice(0, 10); pzStRajz(); }
        else if(e.key === 'Backspace'){ pzSt.o = pzSt.o.slice(0, -1); pzStRajz(); }
        else if(e.key === 'Enter' && +pzSt.o){ pzStMent(); }
    }
});
function pzTetelModal(letezo, elotolt){
    if(letezo && !(elotolt && elotolt._regi)) return pzTetelLap(letezo);
    // Stoa: új tételhez az egyszerű alsó lap; a „Részletes űrlap” (és a szerkesztés) a régi ablak.
    if(!letezo && !(elotolt && elotolt._regi) && window.stoaAktiv && window.stoaAktiv()) return pzStLap(elotolt || {});
    if(elotolt && elotolt._regi){ elotolt = { ...elotolt }; delete elotolt._regi; }
    const e0 = elotolt || {};
    // új tétel: lépésenként vezetett rögzítés; a teljes űrlap a „Módosít” mögött (e0._teljes)
    if(!letezo && !e0._teljes) return pzVarazslo(e0);
    const t = letezo || { id:'', t: e0.t || 'ki',
        d: e0.d || (pzTHo === pzMaHo() ? pzMaStr() : pzTHo + '-01'), ido: e0.ido || pzMostIdo(),
        k: e0.k || '', a: e0.a || '', m: e0.m || '', o: e0.o != null ? e0.o : null, ...(e0.p ? { p:e0.p } : {}), ...(e0.p2 ? { p2:e0.p2 } : {}) };
    if(!String(t.d).startsWith(pzTHo)) t.d = pzTHo + '-01';
    let tipus = t.t === 'bev' || t.t === 'atu' ? t.t : 'ki', kat = t.k, alkat = t.a;
    let mindKat = false;                                     // a kategóriák teljes listája látszik-e
    let tarca2 = t.p2 || '';                                 // átutalás céltárcája
    // A tárca nem kötelező: aki nem vezet tárcákat, annak ne álljon útban.
    let tarca = t.p || (letezo ? '' : pzAktTarca());
    const regi = letezo ? { p:t.p, p2:t.p2, t:t.t, o:t.o } : null;   // a régi hatás visszavonásához
    let tg = letezo ? pzTg(t).slice() : (e0.tg || []).slice();   // címkék (pl. „Valencia 2026”)

    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    // C terv: nagy összeg középen, dátum-kapszulák, kerek kategória-ikonok egy kártyában,
    // tárca / megjegyzés / ismétlődés egy másik kártyában, alul egyetlen széles gomb.
    ov.innerHTML = `<div class="modal pz-modal pz-uj-c">
        <div class="modal-head"><h3>${letezo ? 'Tétel szerkesztése' : 'Új tétel'}</h3><button class="modal-x pz-uj-x" data-pzx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body">
            <div id="pzAtuPar"></div>
            <div class="pz-seg2 pz-tipseg">
                <button data-pztip="ki"${tipus==='ki'?' class="on"':''}>Kiadás</button>
                <button data-pztip="bev"${tipus==='bev'?' class="on"':''}>Bevétel</button>
                <button data-pztip="atu"${tipus==='atu'?' class="on"':''}>Átutalás</button>
            </div>
            <label class="pz-osszeg"><span class="jel" id="pzfJel" aria-hidden="true"></span>
                <input type="text" inputmode="numeric" id="pzfO" value="${t.o!=null?esc(pzFt(t.o)):''}" placeholder="0" aria-label="Összeg">
                <span>Ft</span>
            </label>
            <div class="pz-napok" id="pzNapok"></div>
            <div class="pz-uj-kartya" id="pzKatKartya">
                <div class="pz-cimke" id="pzRacsCim">Kategória</div>
                <div class="pz-racs" id="pzRacs"></div>
                <div id="pzAlWrap"></div>
            </div>
            <div class="pz-uj-kartya pz-uj-sorok">
                <div id="pzTarcaWrap"></div>
                <div class="pz-uj-sor pz-szolg-m"><span id="pzfMAv" class="pz-szolg-mav"></span>
                    <input type="text" class="pz-megjinp" id="pzfM" value="${esc(pzMegjRovid(t.m))}" placeholder="Kinél? Megjegyzés (pl. Wolt)" maxlength="120" autocomplete="off" aria-label="Megjegyzés vagy szolgáltató">
                    <button type="button" class="pz-szolg-logo" id="pzfMLogo" hidden>+ logó</button></div>
                <div class="pz-szolg-sor" id="pzfSzolg"></div>
                <div class="pz-uj-sor pz-tg-sor"><i class="pz-uj-ik">${pzSvg('cimke')}</i><div class="pz-chips pz-tg-val" id="pzfTg"></div></div>
                <div class="pz-uj-sor pz-sz-sor"><i class="pz-uj-ik">${PZ_CLIP}</i>
                    <div class="pz-sz-lista" id="pzfSzLista"></div>
                    <label class="pz-sz-add"><input type="file" id="pzfSzF" accept="image/*,application/pdf" multiple hidden>+ Számla / blokk</label></div>
                <div class="pz-uj-sor pz-szab-sor" id="pzfSzabWrap" hidden><i class="pz-uj-ik zold">${pzSvg('ismetles')}</i>
                    <span>Szabály: ha a megjegyzésben szerepel <input type="text" id="pzfSzabM" maxlength="40" aria-label="Kulcsszó">, mindig ide kerüljön<em id="pzfSzabK"></em></span>
                    <input type="checkbox" class="pz-kapcsolo" id="pzfSzab" aria-label="Szabály mentése"></div>
                <label class="pz-uj-sor pz-kh-kapcs" id="pzfKhWrap"><i class="pz-uj-ik szurke">${pzKhIk}</i>
                    <span>Kihagyás a kimutatásokból<em>A tárcában számít, de az összesítőkbe, kategóriákba és keretekbe nem.</em></span>
                    <input type="checkbox" class="pz-kapcsolo" id="pzfKh"${t.kh ? ' checked' : ''}></label>
                <label class="pz-uj-sor pz-elo-kapcs" id="pzfEloWrap"><i class="pz-uj-ik piros">${pzSvg('ismetles')}</i>
                    <span>Havonta ismétlődik<em>Felkerül az Előfizetések közé, a megjegyzés lesz a neve.</em></span>
                    <input type="checkbox" class="pz-kapcsolo" id="pzfElo"${t.elo || e0.elo || String(t.id || '').startsWith('fix_elofiz_') ? ' checked' : ''}></label>
            </div>
            <div id="pzfHiba" class="pz-hiba"></div>
        </div>
        <div class="modal-foot">
            ${letezo ? `<button class="btn pz-uj-torol" id="pzfTorol">Törlés</button>` : ''}
            ${letezo && letezo.t !== 'atu' && (letezo.o || 0) >= 2 && window.stoaAktiv && window.stoaAktiv() ? `<button type="button" class="btn" data-pzstfeloszt="${esc(letezo.id)}">Felosztás</button>` : ''}
            <button class="pz-uj-ment" id="pzfMent">${letezo ? 'Mentés' : 'Rögzítés'}</button>
        </div>
    </div>`;
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    // --- csatolt számlák: az új feltöltések azonnal mentődnek; ha az ablakot mentés
    // nélkül zárod, kitöröljük őket, a levett régieket pedig csak mentéskor töröljük.
    let szamlak = Array.isArray(t.sz) ? t.sz.map(x => ({ ...x })) : [];
    const ujFeltolt = [], levett = [];
    let feltoltes = 0;
    const szRajz = () => {
        const h = ov.querySelector('#pzfSzLista'); if(!h) return;
        h.innerHTML = szamlak.map((x, i) => `<span class="pz-sz-chip"><button type="button" class="pz-sz-nez" data-pzsznez="${i}" title="${esc(x.nev || '')}">${x.mime === 'application/pdf'
                ? '<b class="pz-sz-pdfik">PDF</b>' : (pzSzCache.get(x.id) ? `<img src="${pzSzCache.get(x.id).data}" alt="">` : PZ_CLIP)}<span>${esc(x.nev || 'számla')}</span></button>
            <button type="button" class="pz-sz-x" data-pzszdel="${i}" aria-label="Csatolás eltávolítása">×</button></span>`).join('')
            + (feltoltes ? `<span class="pz-sz-chip tolt">Feltöltés…</span>` : '')
            + (!szamlak.length && !feltoltes ? '<span class="pz-sz-ures">Nincs csatolt számla</span>' : '');
        // a régi csatolások bélyegképe lusta betöltéssel
        szamlak.forEach(x => { if(x.mime !== 'application/pdf' && !pzSzCache.has(x.id)) pzSzamlaAdat(x.id).then(d => { if(d && ov.isConnected) szRajz(); }).catch(() => {}); });
    };
    szRajz();
    ov.querySelector('#pzfSzF').addEventListener('change', async ev => {
        const fajlok = [...ev.target.files]; ev.target.value = '';
        const hiba = ov.querySelector('#pzfHiba');
        for(const f of fajlok){
            feltoltes++; szRajz();
            try {
                const d = await pzSzamlaFajlbol(f);
                if(!window.sfPzSzamla) throw new Error('A tárhely nem érhető el.');
                const id = await window.sfPzSzamla.add(d);
                pzSzCache.set(id, d); ujFeltolt.push(id);
                if(ov.isConnected) szamlak.push({ id, nev: d.nev, mime: d.mime }); else window.sfPzSzamla.del(id);
            } catch(e){ if(hiba) hiba.textContent = 'A számla feltöltése nem sikerült: ' + (e.message || e); }
            feltoltes--; if(ov.isConnected) szRajz();
        }
    });
    const megse = () => { ujFeltolt.forEach(id => window.sfPzSzamla && window.sfPzSzamla.del(id)); zar(); };

    // --- dátum: gyorsgombok + naptár, hogy a gyakori eset egy kattintás legyen
    const maStr = pzMaStr();
    const tegnapD = new Date(); tegnapD.setDate(tegnapD.getDate()-1);
    const tegnapStr = pzNapStr(tegnapD);
    const napokRajz = () => {
        ov.querySelector('#pzNapok').innerHTML =
            [[maStr,'Ma'],[tegnapStr,'Tegnap']].map(([v,l]) =>
                `<button type="button" class="pz-nap${t.d===v?' on':''}" data-pznap="${v}">${l}</button>`).join('')
            + `<label class="pz-nap pz-nap-d${t.d!==maStr && t.d!==tegnapStr ? ' on' : ''}">${pzSvg('naptar')}<span>${t.d ? esc(PZ_HO_ROV[+t.d.slice(5,7) - 1] + ' ' + (+t.d.slice(8,10)) + '.') : 'Dátum'}</span><input type="date" id="pzfD" value="${esc(t.d)}" aria-label="Dátum"></label>`
            + `<label class="pz-nap pz-nap-ido${t.ido ? ' on' : ''}" title="Pontos időpont – ebből lesz a sorrend a napon belül"><svg viewBox="0 0 24 24" aria-hidden="true" style="width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><input type="time" id="pzfIdo" value="${esc(t.ido || '')}" aria-label="Időpont"></label>`;
        jelRajz();
    };
    // Az összeg előjele a típushoz igazodik: kiadás −, bevétel + (zölden), átutalás jel nélkül.
    const jelRajz = () => {
        const jel = ov.querySelector('#pzfJel'); if(jel) jel.textContent = tipus === 'ki' ? '−' : tipus === 'bev' ? '+' : '';
        const o = jel && jel.closest('.pz-osszeg'); if(o) o.classList.toggle('bev', tipus === 'bev');
    };
    napokRajz();

    // --- átutalás-pár ajánlása: egy importált kiadás/bevétel, amelynek a másik
    // számlán megvan a párja, egy gombnyomással egyetlen átutalássá vonható össze.
    let atuPar = null;
    if(letezo && (letezo.t === 'ki' || letezo.t === 'bev') && letezo.p){
        const ho = String(letezo.d || pzTHo).slice(0, 7);
        Promise.all([pzHoLep(ho, -1), ho, pzHoLep(ho, 1)].map(h => pzLoadTranz(h).catch(() => null))).then(() => {
            if(!ov.isConnected) return;
            const l = pzAtuParok(letezo); if(!l.length) return;
            atuPar = l[0];
            ov.querySelector('#pzAtuPar').innerHTML = `<div class="pz-atu-par">${pzSvg('atutal')}
                <span><b>Ez átutalás lehet</b><em>A párja a másik számlán: ${esc(pzTetelSzo(atuPar.y))}</em></span>
                <button type="button" class="pz-atu-par-g" data-pzatupar>Összevonás átutalássá</button></div>`;
        });
    }

    // --- kategória-rács
    const racsRajz = () => {
        // Átutalásnál nincs kategória – a rács és a címe eltűnik.
        const atu = tipus === 'atu';
        ov.querySelector('#pzRacs').hidden = atu; ov.querySelector('#pzRacsCim').hidden = atu;
        ov.querySelector('#pzfEloWrap').hidden = tipus !== 'ki';     // csak kiadás lehet előfizetés
        ov.querySelector('#pzfKhWrap').hidden = tipus === 'atu';     // az átutalás amúgy sem számít bele
        if(atu){ ov.querySelector('#pzAlWrap').innerHTML = ''; tarcaRajz(); return; }
        // A leggyakrabban használt kategóriák elöl; alapból 7 + "Összes", hogy ne kelljen görgetni.
        const hasz = new Map();
        for(const x of Object.values(pzTranz).flat()) if(x && x.t === tipus && x.k) hasz.set(x.k, (hasz.get(x.k) || 0) + 1);
        const osszes = pzLista(tipus).slice().sort((a, b) => (hasz.get(b.n) || 0) - (hasz.get(a.n) || 0));
        let lat = osszes;
        if(!mindKat && osszes.length > 8){
            lat = osszes.slice(0, 7);
            if(kat && !lat.some(k => k.n === kat)){ const x = osszes.find(k => k.n === kat); if(x) lat = [...lat.slice(0, 6), x]; }
        }
        ov.querySelector('#pzRacs').innerHTML = lat.map(k => `
            <button type="button" class="pz-kart${kat===k.n?' on':''}" data-pzkat="${esc(k.n)}" title="${esc(k.n)}">
                ${pzIk(k.i, k.c)}<span>${esc(k.n)}</span>
            </button>`).join('')
            + (osszes.length > 8 ? `<button type="button" class="pz-kart pz-kart-tobb" data-pzkatmind>${pzIk(mindKat ? 'racs' : 'szumma', 'szurke')}<span>${mindKat ? 'Kevesebb' : `Összes (${osszes.length})`}</span></button>` : '');
        alRajz();
    };
    const alRajz = () => {
        const lista = kat ? pzAlkat(tipus, kat) : [];
        ov.querySelector('#pzAlWrap').innerHTML = lista.length
            ? `<div class="pz-cimke">Alkategória <i>nem kötelező</i></div><div class="pz-chips">`
              + lista.map(x => `<button type="button" class="pz-chip${alkat===x?' on':''}" data-pzal="${esc(x)}">${esc(x)}</button>`).join('')
              + `</div>`
            : '';
    };
    // --- tárca: csak akkor jelenik meg, ha van mit választani
    const tarcaRajz = () => {
        const w = pzTorzsGet().penztarca;
        if(tipus === 'atu'){
            const sor = (attr, akt, kizart) => `<div class="pz-chips">` + w.map(x =>
                `<button type="button" class="pz-chip${akt===x.id?' on':''}"${kizart===x.id?' disabled':''} ${attr}="${esc(x.id)}">${pzSvg(x.ikon || pzTarcaTip(x.tipus)[2])} ${esc(x.n)}</button>`).join('') + `</div>`;
            if(tarca2 === tarca) tarca2 = '';
            ov.querySelector('#pzTarcaWrap').innerHTML = w.length >= 2
                ? `<div class="pz-uj-sor"><i class="pz-uj-ik">${pzSvg('penztarca')}</i><span class="pz-uj-sc">Honnan</span>${sor('data-pztw', tarca, '')}</div>
                   <div class="pz-uj-sor"><i class="pz-uj-ik">${pzSvg('atutal')}</i><span class="pz-uj-sc">Hová</span>${sor('data-pztw2', tarca2, tarca)}</div>`
                : `<p class="pz-hibaszo" style="margin:0 0 12px;">Átutaláshoz legalább két pénztárca kell (Nyilvántartások → Pénztárcák).</p>`;
            return;
        }
        ov.querySelector('#pzTarcaWrap').innerHTML = w.length
            ? `<div class="pz-uj-sor"><i class="pz-uj-ik">${pzSvg('penztarca')}</i><div class="pz-chips" aria-label="Pénztárca – az egyenlege magától mozdul">`
              + w.map(x => `<button type="button" class="pz-chip${tarca===x.id?' on':''}" data-pztw="${esc(x.id)}">${esc(x.n)}</button>`).join('')
              + `</div></div>`
            : '';
    };
    // --- kategória-szabály: a megjegyzésből magától kategória, illetve új szabály ebből a tételből
    let szabKat = false;                      // a kategóriát egy szabály választotta (a felhasználó még nem írta felül)
    const szabSorRajz = () => {
        const w = ov.querySelector('#pzfSzabWrap'), m = ov.querySelector('#pzfM').value.trim();
        const r = tipus !== 'atu' ? pzSzabalyKeres(tipus, m) : null;
        const lat = tipus !== 'atu' && !!m && !!kat && !(r && r.k === kat && (r.a || '') === (alkat || ''));
        w.hidden = !lat;
        if(lat){
            const inp = ov.querySelector('#pzfSzabM');
            if(!inp.dataset.kezi) inp.value = pzSzabalyJavas(m);
            ov.querySelector('#pzfSzabK').textContent = '→ ' + pzKatSzo(kat, alkat);
        }
    };
    ov.querySelector('#pzfM').addEventListener('input', () => {
        const r = tipus !== 'atu' ? pzSzabalyKeres(tipus, ov.querySelector('#pzfM').value) : null;
        if(r && (!kat || szabKat) && !letezo){ kat = r.k; alkat = r.a || ''; szabKat = true; racsRajz(); }
        szabSorRajz();
    });
    // --- szolgáltató: javaslatok a megjegyzés alatt, logó a mező előtt
    const szolgRajz = () => {
        const m = ov.querySelector('#pzfM').value, x = pzSzolgOf(m), atu = tipus === 'atu';
        ov.querySelector('#pzfMAv').innerHTML = m.trim() ? pzSzolgAv(m, 'kicsi') : `<i class="pz-uj-ik">${pzSvg('konyv')}</i>`;
        const lg = ov.querySelector('#pzfMLogo');
        lg.hidden = atu || !pzSzolgNevOk(m) || !!(x && pzSzolgKep(x));
        const l = atu ? [] : pzSzolgJavas(x && pzSzolgKulcs(x.n) === pzSzolgKulcs(m) ? '' : m, tipus).filter(y => !x || y.id !== x.id).slice(0, 8);
        ov.querySelector('#pzfSzolg').innerHTML = l.length || !atu ? l.map(y => `<button type="button" class="pz-szolg-chip" data-pzszolg="${esc(y.id)}" title="${esc(y.n)}">${pzSzolgAv(y.n, 'mini')}<span>${esc(y.n)}</span></button>`).join('')
            + `<button type="button" class="pz-szolg-chip pz-szolg-kez" data-pzszolgkez title="Szolgáltatók és logók kezelése">${pzSvg('csuszka')}<span>Kezelés</span></button>` : '';
    };
    ov.querySelector('#pzfM').addEventListener('input', szolgRajz);
    ov.querySelector('#pzfMLogo').addEventListener('click', async () => {
        const m = ov.querySelector('#pzfM').value, d = await pzSzolgKepValaszt(); if(!d) return;
        const x = pzSzolgOf(m) || pzSzolgFelvesz(m, false); if(!x) return;
        x.kep = d; pzSaveTorzs(); szolgRajz();
    });
    ov.querySelector('#pzfSzolg').addEventListener('click', e => {
        if(e.target.closest('[data-pzszolgkez]')){ pzSzolgModal(() => { if(ov.isConnected) szolgRajz(); }); return; }
        const b = e.target.closest('[data-pzszolg]'); if(!b) return;
        const y = pzSzolgJavas('', tipus).find(z => z.id === b.dataset.pzszolg); if(!y) return;
        const inp = ov.querySelector('#pzfM'); inp.value = y.n;
        // Ha még nincs kategória, a legutóbbi ilyen tétel kategóriáját ajánljuk (a szabály ezt felülírhatja).
        if(!letezo && !kat && y.utolso && y.utolso.k && y.utolso.t === tipus){ kat = y.utolso.k; alkat = y.utolso.a || ''; szabKat = true; racsRajz(); }
        inp.dispatchEvent(new Event('input'));
    });
    ov.addEventListener('click', e => { if(e.target.closest('[data-pztip]')) setTimeout(szolgRajz, 0); });
    ov.querySelector('#pzfSzabM').addEventListener('input', e => { e.target.dataset.kezi = '1'; });
    ov.addEventListener('click', e => { if(e.target.closest('[data-pzkat], [data-pzal], [data-pztip]')){ szabKat = false; setTimeout(szabSorRajz, 0); } });
    // --- címkék: a kiválasztottak és a legutóbbiak chipként, Enterrel új címke
    const tgRajz = () => { ov.querySelector('#pzfTg').innerHTML = pzCimkeValasztoHtml(tg, 'data-pzftg'); };
    const tgUj = inp => { const n = pzCimkeNev(inp.value); if(!n) return false; if(!tg.some(x => pzNorm(x) === pzNorm(n))) tg.push(n); tgRajz(); ov.querySelector('#pzfTg [data-pztguj]').focus(); return true; };
    ov.querySelector('#pzfTg').addEventListener('click', e => { const b = e.target.closest('[data-pzftg]'); if(!b) return;
        const n = b.dataset.pzftg; tg = tg.some(x => pzNorm(x) === pzNorm(n)) ? tg.filter(x => pzNorm(x) !== pzNorm(n)) : [...tg, n]; tgRajz(); });
    ov.querySelector('#pzfTg').addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.matches('[data-pztguj]')){ e.preventDefault(); e.stopPropagation(); tgUj(e.target); } });
    ov.querySelector('#pzfTg').addEventListener('focusout', e => { if(e.target.matches('[data-pztguj]') && e.target.value.trim()) tgUj(e.target); });
    tgRajz();
    racsRajz(); tarcaRajz(); szabSorRajz(); pzSzolgElsoGyujtes(); szolgRajz();
    // A kijelölt kategória látsszon: ha lejjebb van a görgethető rácsban, odagörgetünk.
    { const r = ov.querySelector('#pzRacs'), on = r.querySelector('.pz-kart.on');
      if(on) r.scrollTop = Math.max(0, on.offsetTop - r.offsetTop - 8); }

    ov.addEventListener('click', e => {
        if(e.target === ov) return megse();
        const szn = e.target.closest('[data-pzsznez]'); if(szn){ pzSzamlaNez(szamlak[+szn.dataset.pzsznez]); return; }
        const szd = e.target.closest('[data-pzszdel]');
        if(szd){ const x = szamlak.splice(+szd.dataset.pzszdel, 1)[0]; if(x){ if(ujFeltolt.includes(x.id)){ ujFeltolt.splice(ujFeltolt.indexOf(x.id), 1); window.sfPzSzamla && window.sfPzSzamla.del(x.id); } else levett.push(x.id); } szRajz(); return; }
        const w2 = e.target.closest('[data-pztw2]');
        if(w2){ tarca2 = (tarca2 === w2.dataset.pztw2) ? '' : w2.dataset.pztw2; tarcaRajz(); return; }
        const w = e.target.closest('[data-pztw]');
        if(w){ tarca = (tarca === w.dataset.pztw) ? '' : w.dataset.pztw; tarcaRajz(); return; }
        if(e.target.closest('[data-pzx]')) return megse();
        const tip = e.target.closest('[data-pztip]');
        if(tip){
            tipus = tip.dataset.pztip;
            ov.querySelectorAll('[data-pztip]').forEach(x => x.classList.toggle('on', x === tip));
            // Típusváltáskor a kategória elveszti értelmét – ne maradjon ott
            // egy kiadás-kategória a bevételnél.
            if(tipus === 'atu' || !pzKatOf(tipus, kat)){ kat = ''; alkat = ''; }
            racsRajz(); tarcaRajz(); jelRajz(); return;
        }
        const nap = e.target.closest('[data-pznap]');
        if(nap){ t.d = nap.dataset.pznap; napokRajz(); return; }
        if(e.target.closest('[data-pzkatmind]')){ mindKat = !mindKat; racsRajz(); return; }
        const k = e.target.closest('[data-pzkat]');
        if(k){ kat = k.dataset.pzkat; alkat = ''; racsRajz(); return; }
        const a = e.target.closest('[data-pzal]');
        if(a){ alkat = (alkat === a.dataset.pzal) ? '' : a.dataset.pzal; alRajz(); return; }
        if(e.target.closest('[data-pzatupar]') && atuPar){
            const x = letezo, y = atuPar.y;
            const kiT = x.t === 'ki' ? x : y, beT = x.t === 'ki' ? y : x;
            if(!confirm(`Összevonod a két tételt egyetlen átutalássá?\n\n${pzTetelSzo(kiT)}\n${pzTetelSzo(beT)}\n\nÍgy egyik sem számít kiadásnak vagy bevételnek, a tárcák egyenlege nem változik.`)) return;
            pzAtuOsszevon(x, y, atuPar.ho);
            zar(); pzFrissit(); return;
        }
    });
    ov.addEventListener('change', e => { if(e.target.id === 'pzfD'){ t.d = e.target.value; napokRajz(); }
        if(e.target.id === 'pzfIdo'){ t.ido = e.target.value; e.target.closest('.pz-nap-ido').classList.toggle('on', !!t.ido); } });

    const torolGomb = ov.querySelector('#pzfTorol');
    if(torolGomb) torolGomb.addEventListener('click', () => {
        if(!confirm('Biztosan törlöd ezt a tételt?')) return;
        if(pzTarcaHat(t, -1)) pzSaveTorzs();      // a tárcából levont/hozzáadott összeg visszajár
        // Automatikus cél-utalás törlése: a cél állása is visszaáll (a hónapot nem rögzíti újra).
        const celx = t.cel && pzTorzsGet().cel.find(c => c.id === t.cel);
        if(celx){ celx.jelen = Math.max(0, (celx.jelen || 0) - (t.o || 0)); pzSaveTorzs(); }
        pzTranz[pzTHo] = (pzTranz[pzTHo] || []).filter(x => x.id !== t.id);
        if(window.sfPzSzamla) [...szamlak.map(x => x.id), ...levett].forEach(id => window.sfPzSzamla.del(id));
        pzSaveTranz(pzTHo); pzSyncTervezo(pzTHo); zar(); pzFrissit();
    });

    const ment = () => {
        const hiba = ov.querySelector('#pzfHiba');
        const o = pzNum(ov.querySelector('#pzfO').value);
        if(o == null || o <= 0){ hiba.textContent = 'Az összeg nem lehet üres vagy nulla.'; ov.querySelector('#pzfO').focus(); return; }
        if(tipus === 'atu' && (!tarca || !tarca2)){ hiba.textContent = 'Válaszd ki, melyik tárcából melyikbe megy a pénz.'; return; }
        if(tipus !== 'atu' && !kat){ hiba.textContent = 'Válassz kategóriát – enélkül a bontásban nem lehetne megtalálni.'; return; }
        if(!t.d){ hiba.textContent = 'A dátum kötelező – ebből tudjuk, melyik hónaphoz tartozik.'; return; }
        const uj = { id: t.id || ('t' + Date.now().toString(36) + Math.random().toString(36).slice(2,6)),
                     t: tipus, d: t.d, ...(t.ido ? { ido: t.ido } : {}), k: tipus === 'atu' ? '' : kat, a: tipus === 'atu' ? '' : alkat, m: ov.querySelector('#pzfM').value.trim(), o,
                     ...(tarca ? { p: tarca } : {}), ...(tipus === 'atu' && tarca2 ? { p2: tarca2 } : {}), ...(t.cel ? { cel: t.cel } : {}),
                     ...(szamlak.length ? { sz: szamlak.map(x => ({ id: x.id, nev: x.nev, mime: x.mime })) } : {}),
                     ...(tipus !== 'atu' && ov.querySelector('#pzfKh').checked ? { kh: true } : {}) };
        { const inp = ov.querySelector('#pzfTg [data-pztguj]'); if(inp && inp.value.trim()){ const n = pzCimkeNev(inp.value); if(n && !tg.some(x => pzNorm(x) === pzNorm(n))) tg.push(n); } }
        if(tg.length){ uj.tg = tg; pzCimkeJegyez([uj]); }
        if(feltoltes){ hiba.textContent = 'Várj, amíg a számla feltöltődik.'; return; }
        if(window.sfPzSzamla) levett.forEach(id => window.sfPzSzamla.del(id));
        if(tipus !== 'atu' && uj.m) pzSzolgFelvesz(uj.m);
        if(tipus !== 'atu' && ov.querySelector('#pzfSzab').checked && !ov.querySelector('#pzfSzabWrap').hidden){
            const kulcs = ov.querySelector('#pzfSzabM').value.trim();
            if(pzNorm(kulcs).length >= 2) pzSzabalyMent(tipus, kulcs, kat, alkat || '');
        }
        // Előfizetés-jelölés: az azonos nevű meglévőhöz kötjük, különben létrehozzuk.
        const elo = tipus === 'ki' && ov.querySelector('#pzfElo').checked;
        if(elo){
            if(!(uj.elo && pzTorzsGet().elofiz.some(e => pzSlug(e.n) === uj.elo)) && pzEloKot(uj)) pzSaveTorzs();
        } else if(String(uj.id).startsWith('fix_elofiz_')){
            // A pipálással létrejött tételről levették a jelölést: új azonosító, különben továbbra is "rögzítettnek" látszana.
            uj.id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
            pzTranz[pzTHo] = (pzTranz[pzTHo] || []).filter(x => x.id !== t.id);
        }
        // Kézzel rögzített átutalás, aminek a másik oldala már importálva van
        // (pl. bevételként a céltárcán): azt felajánljuk törlésre, különben
        // kétszer mozdulna a pénz, és bevételnek is számítana.
        let tarcaValt = false;
        if(tipus === 'atu') for(const { y, ho } of pzAtuDuplak(uj)){
            if(!confirm(`Ugyanez az átutalás már szerepel ${y.t === 'bev' ? 'bevételként a céltárcán' : 'kiadásként a forrástárcán'}:\n\n${pzTetelSzo(y)}\n\nTörlöm azt, hogy ne számoljuk kétszer?`)) continue;
            tarcaValt = pzTarcaHat(y, -1) || tarcaValt;
            pzTranz[ho] = (pzTranz[ho] || []).filter(z => z.id !== y.id);
            pzSaveTranz(ho); if(ho !== pzTHo) pzSyncTervezo(ho);
        }
        // Előbb a régi hatás vissza, aztán az új rá – így a kétszeri mentés
        // sem tolja el az egyenleget.
        if(regi) tarcaValt = pzTarcaHat(regi, -1) || tarcaValt;
        tarcaValt = pzTarcaHat(uj, 1) || tarcaValt;
        if(tarcaValt) pzSaveTorzs();
        const celHo = t.d.slice(0,7);
        // Ha átdátumozták másik hónapra, a tétel oda költözik – különben a havi
        // összegzésből kiesne abban a hónapban, ahova a dátuma mutat.
        const helye = celHo === pzTHo && letezo ? (pzTranz[pzTHo] || []).findIndex(x => x.id === uj.id) : -1;
        pzTranz[pzTHo] = (pzTranz[pzTHo] || []).filter(x => x.id !== uj.id);
        if(tarca){ pzGyTarca = tarca; try { localStorage.setItem('sf_pz_tarca_' + pzUid(), tarca); } catch(e){} }
        if(celHo === pzTHo){ if(helye >= 0) pzTranz[pzTHo].splice(helye, 0, uj); else pzTranz[pzTHo].push(uj); pzSaveTranz(pzTHo); pzSyncTervezo(pzTHo); zar(); pzFrissit(); }
        else {
            pzSaveTranz(pzTHo); pzSyncTervezo(pzTHo);
            pzLoadTranz(celHo).then(() => {
                pzTranz[celHo] = (pzTranz[celHo] || []).filter(x => x.id !== uj.id);
                pzTranz[celHo].push(uj); pzSaveTranz(celHo); pzSyncTervezo(celHo);
                zar(); pzTHo = celHo; pzFrissit();
            });
        }
    };
    ov.querySelector('#pzfMent').addEventListener('click', ment);
    // a varázslóból: rögtön mentünk; ha valami hiányzik, az űrlap látható marad a hibával
    if(e0._ment){ ov.style.visibility = 'hidden'; ment(); if(ov.isConnected) ov.style.visibility = ''; if(!ov.isConnected) return; }
    if(e0._szamla){ setTimeout(() => ov.querySelector('#pzfSzF')?.click(), 0); }
    // Enterrel is menthető – a leggyakoribb művelet ne kívánjon egérutat.
    ov.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); ment(); } });
    // A nagy összeg középen marad: a mező mindig pont akkora, mint a beírt szám.
    // A szélességet egy láthatatlan tükör-elem méri ugyanazzal a betűvel – a
    // becsült karakterszélesség nagy, félkövér számjegyeknél levágta a végét.
    const oInp = ov.querySelector('#pzfO');
    const tukor = document.createElement('span');
    tukor.setAttribute('aria-hidden', 'true');
    tukor.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;';
    ov.appendChild(tukor);
    const oSzel = () => {
        const cs = getComputedStyle(oInp);
        for(const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontVariantNumeric', 'letterSpacing']) tukor.style[k] = cs[k];
        tukor.textContent = oInp.value || oInp.placeholder || '0';
        oInp.style.width = Math.ceil(tukor.getBoundingClientRect().width + 6) + 'px';
    };
    oInp.addEventListener('input', oSzel); oSzel();
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if(ov.isConnected) oSzel(); });
    // Új tételnél az összeg azonnal aktív. Telefonon a billentyűzet csak a
    // koppintással egy lépésben nyílhat meg: ha a megnyitó egy előtét-mezőre már
    // ráállt (pzBillentyuElo), onnan vesszük át a fókuszt.
    if(!letezo || pzFinom()){
        try { oInp.focus({ preventScroll: true }); } catch(_){ oInp.focus(); }
        const elo = document.getElementById('pzBillElo'); if(elo) elo.remove();
        setTimeout(() => { if(ov.isConnected && document.activeElement !== oInp && !ov.contains(document.activeElement)) oInp.focus(); }, 60);
    } else { const elo = document.getElementById('pzBillElo'); if(elo) elo.remove(); }
}
// ===== Vezetett tétel-rögzítés: Mennyit? → Mire ment? → Hol fizetted? → Rendben így? =====
// A Napló varázslójának felépítése; a mentés a teljes űrlap logikájával megy (szabályok,
// előfizetés, tárca-egyenleg), a „Módosít” pedig a teljes űrlapot nyitja előtöltve.
function pzVarazslo(e0){
    document.getElementById('pzBillElo')?.remove();
    document.getElementById('pzVar')?.remove();
    const maStr = pzMaStr(), tg0 = new Date(); tg0.setDate(tg0.getDate() - 1); const tegnapStr = pzNapStr(tg0);
    const S = { t: ['ki', 'bev', 'atu'].includes(e0.t) ? e0.t : 'ki', o: e0.o != null && e0.o > 0 ? String(Math.round(e0.o)) : '',
        d: pzTHo === pzMaHo() ? maStr : pzTHo + '-01', ido: pzMostIdo(), k: e0.k || '', a: e0.a || '', m: e0.m || '',
        p: e0.p || pzAktTarca() || '', p2: e0.p2 || '', tg: [], elo: false, lep: 1, mind: false };
    const ov = document.createElement('div'); ov.id = 'pzVar'; ov.className = 'pzv-h';
    ov.innerHTML = '<div class="pzv"><div class="pzv-fej"></div><div class="pzv-test"></div><div class="pzv-also"></div></div>';
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('nyitva'));
    const zar = () => { ov.classList.remove('nyitva'); setTimeout(() => ov.remove(), 220); document.removeEventListener('keydown', bill, true); };
    const tarcak = () => pzTorzsGet().penztarca || [];
    const atu = () => S.t === 'atu';
    const ft = () => pzFt(+S.o || 0);
    const jel = () => S.t === 'ki' ? '−' : S.t === 'bev' ? '+' : '';
    const napSzo = d => d === maStr ? 'ma' : d === tegnapStr ? 'tegnap' : PZ_HO_ROV[+d.slice(5, 7) - 1] + ' ' + (+d.slice(8, 10)) + '.';
    // legutóbbi párosítások (szolgáltató + kategória) a gyors kitöltéshez
    const legutobb = () => {
        const l = Object.values(pzTranz).flat().filter(x => x && x.t === S.t && x.k && pzKatOf(S.t, x.k)).sort((a, b) => String(b.d).localeCompare(String(a.d)));
        const volt = new Set(), ki = [];
        for(const x of l){ const kul = pzNorm(x.m || '') + '|' + x.k + '|' + (x.a || ''); if(volt.has(kul)) continue; volt.add(kul); ki.push(x); if(ki.length >= 4) break; }
        return ki;
    };
    const javHtml = () => { const jav = pzSzolgJavas(S.m, S.t).slice(0, 4); return jav.length ? `<div class="pzv-cim" style="margin-top:12px">${S.m.trim() ? 'Javaslatok' : 'Gyakoriak'}</div><div class="pzv-szl">${jav.map(y =>
        `<button type="button" data-pzvszolg="${esc(y.n)}" class="${pzNorm(y.n) === pzNorm(S.m) ? 'on' : ''}">${pzSzolgAv(y.n, 'kicsi')}<span><b>${esc(y.n)}</b>${y.utolso && y.utolso.k ? `<small>${esc(pzKatSzo(y.utolso.k, y.utolso.a))}${y.db > 1 ? ` · ${y.db}×` : ''}</small>` : ''}</span></button>`).join('')}</div>` : ''; };
    const lepesek = () => atu() ? ['osszeg', 'tarca', 'megj', 'ossz'] : ['osszeg', 'kat', 'hol', 'ossz'];
    const CIM = { osszeg: ['Mennyit?', 'Kiadás, bevétel vagy átutalás'], kat: ['Mire ment?', 'Válassz kategóriát – a gyakoriak elöl'],
        hol: ['Hol fizetted?', 'Kinél és miből – ha kihagyod, az is jó'], tarca: ['Honnan hová?', 'Melyik tárcából melyikbe megy a pénz'],
        megj: ['Megjegyzés', 'Ha szeretnél, írj hozzá pár szót'], ossz: ['Rendben így?', 'Egy pillantás, és mentheted'] };
    const rajz = () => {
        const nev = lepesek()[S.lep - 1];
        if(S.t === 'bev') CIM.hol = ['Honnan jött?', 'Kitől és melyik tárcába – ha kihagyod, az is jó']; else CIM.hol = ['Hol fizetted?', 'Kinél és miből – ha kihagyod, az is jó'];
        ov.querySelector('.pzv-fej').innerHTML = `<div class="pzv-sav">${[1, 2, 3, 4].map(i => `<i class="${i <= S.lep ? 'on' : ''}"></i>`).join('')}</div><h3>${CIM[nev][0]}</h3><p>${CIM[nev][1]}</p>`;
        const b = ov.querySelector('.pzv-test');
        let h = '';
        if(nev === 'osszeg'){
            h = `<div class="pzv-seg">${[['ki', 'Kiadás'], ['bev', 'Bevétel'], ['atu', 'Átutalás']].map(([k, n]) => `<button type="button" data-pzvtip="${k}" class="${S.t === k ? 'on' : ''}">${n}</button>`).join('')}</div>
                <div class="pzv-osszeg${S.t === 'bev' ? ' bev' : ''}${S.o ? '' : ' ures'}">${jel()}${ft()} <small>Ft</small></div>
                <div class="pzv-napok"><button type="button" data-pzvnap="${maStr}" class="${S.d === maStr ? 'on' : ''}">Ma</button><button type="button" data-pzvnap="${tegnapStr}" class="${S.d === tegnapStr ? 'on' : ''}">Tegnap</button>
                    <label class="${S.d !== maStr && S.d !== tegnapStr ? 'on' : ''}">${S.d !== maStr && S.d !== tegnapStr ? esc(napSzo(S.d)) : 'Más nap…'}<input type="date" data-pzvdatum value="${esc(S.d)}" max="${maStr.slice(0, 4)}-12-31"></label></div>
                <div class="pzv-np">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'x'].map(k => `<button type="button" data-pzvbill="${k}"${k === 'x' ? ' aria-label="Törlés"' : ''}>${k === 'x' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12z"/><path d="m17 9-6 6M11 9l6 6"/></svg>' : k}</button>`).join('')}</div>`;
        } else if(nev === 'kat'){
            const hasz = new Map(); for(const x of Object.values(pzTranz).flat()) if(x && x.t === S.t && x.k) hasz.set(x.k, (hasz.get(x.k) || 0) + 1);
            const osszes = pzLista(S.t).slice().sort((a, x) => (hasz.get(x.n) || 0) - (hasz.get(a.n) || 0));
            let lat = osszes; if(!S.mind && osszes.length > 8){ lat = osszes.slice(0, 7); if(S.k && !lat.some(k => k.n === S.k)){ const x = osszes.find(k => k.n === S.k); if(x) lat = [...lat.slice(0, 6), x]; } }
            const lu = legutobb(), al = S.k ? pzAlkat(S.t, S.k) : [];
            h = `${lu.length ? `<div class="pzv-k"><div class="pzv-cim">Legutóbb</div><div class="pzv-chips">${lu.map((x, i) => { const k = pzKatOf(S.t, x.k) || {};
                    return `<button type="button" data-pzvlu="${i}">${pzIk(k.i || 'cimke', k.c)}<span>${x.m ? `<b>${esc(pzNevRovid(x.m) || x.m)}</b> · ` : ''}${esc(pzKatSzo(x.k, x.a))}</span></button>`; }).join('')}</div></div>` : ''}
                <div class="pzv-k"><div class="pzv-racs">${lat.map(k => `<button type="button" class="pzv-kat${S.k === k.n ? ' on' : ''}" data-pzvkat="${esc(k.n)}">${pzIk(k.i, k.c)}<span>${esc(k.n)}</span></button>`).join('')}
                    ${osszes.length > 8 ? `<button type="button" class="pzv-kat" data-pzvmind>${S.mind ? pzIk('racs', 'szurke') : '<i class="pz-ikon sz-szurke"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/></svg></i>'}<span>${S.mind ? 'Kevesebb' : 'Továbbiak'}</span></button>` : ''}</div>
                ${al.length ? `<div class="pzv-cim" style="margin-top:14px">${esc(S.k)} – pontosabban? <i>nem kötelező</i></div><div class="pzv-chips">${al.map(x => `<button type="button" data-pzval="${esc(x)}" class="${S.a === x ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>` : ''}</div>`;
        } else if(nev === 'hol' || nev === 'megj'){
            const w = tarcak();
            h = `<div class="pzv-k"><input type="text" class="pzv-inp" data-pzvm value="${esc(S.m)}" placeholder="${nev === 'megj' ? 'pl. megtakarítás' : S.t === 'bev' ? 'pl. munkabér' : 'pl. Wolt'}" maxlength="120" autocomplete="off">
                <div data-pzvjav>${nev === 'hol' ? javHtml() : ''}</div></div>
                ${nev === 'hol' && w.length ? `<div class="pzv-k"><div class="pzv-cim">${S.t === 'bev' ? 'Melyik tárcába?' : 'Miből fizetted?'}</div><div class="pzv-chips">${w.map(x => `<button type="button" data-pzvtarca="${esc(x.id)}" class="${S.p === x.id ? 'on' : ''}">${pzSvg(x.ikon || pzTarcaTip(x.tipus)[2])} ${esc(x.n)}</button>`).join('')}</div></div>` : ''}`;
        } else if(nev === 'tarca'){
            const w = tarcak();
            const sor = (attr, akt, kiz) => `<div class="pzv-chips">${w.map(x => `<button type="button" ${attr}="${esc(x.id)}" class="${akt === x.id ? 'on' : ''}"${kiz === x.id ? ' disabled' : ''}>${pzSvg(x.ikon || pzTarcaTip(x.tipus)[2])} ${esc(x.n)}</button>`).join('')}</div>`;
            h = w.length >= 2 ? `<div class="pzv-k"><div class="pzv-cim">Honnan</div>${sor('data-pzvtarca', S.p, '')}<div class="pzv-cim" style="margin-top:14px">Hová</div>${sor('data-pzvtarca2', S.p2, S.p)}</div>`
                : `<div class="pzv-k"><p class="pzv-megj">Átutaláshoz legalább két pénztárca kell (Nyilvántartások → Pénztárcák).</p></div>`;
        } else {
            const k = pzKatOf(S.t, S.k) || {}, w = tarcak(), tn = id => (w.find(x => x.id === id) || {}).n || '';
            const al = [S.m && (pzNevTiszta(S.m) || S.m), atu() ? [tn(S.p), tn(S.p2)].filter(Boolean).join(' → ') : tn(S.p), napSzo(S.d) + (S.ido ? ', ' + S.ido : '')].filter(Boolean).join(' · ');
            h = `<div class="pzv-k pzv-ossz"><div class="pzv-nagy${S.t === 'bev' ? ' bev' : ''}">${jel()}${ft()} Ft</div>
                    <div class="pzv-ossz-sor">${atu() ? `<i class="pz-ikon sz-szurke">${pzSvg('atutal')}</i>` : pzIk(k.i || 'cimke', k.c)}<span><b>${atu() ? 'Átutalás' : esc(pzKatSzo(S.k, S.a))}</b><small>${esc(al)}</small></span><button type="button" data-pzvteljes>Módosít</button></div></div>
                <div class="pzv-k"><div class="pzv-cim">Ha kell még</div>
                    <div class="pzv-ex">${pzSvg('cimke')}<span>Címke<small>pl. Valencia 2026</small></span></div><div class="pzv-tg">${pzCimkeValasztoHtml(S.tg, 'data-pzvtg')}</div>
                    <button type="button" class="pzv-ex" data-pzvszamla>${PZ_CLIP}<span>Számla / blokk<small>fotó vagy PDF – a teljes űrlapon csatolod</small></span><b>+</b></button>
                    ${S.t === 'ki' ? `<label class="pzv-ex">${pzSvg('ismetles')}<span>Havonta ismétlődik<small>bekerül az előfizetések közé</small></span><input type="checkbox" class="pz-kapcsolo" data-pzvelo${S.elo ? ' checked' : ''}></label>` : ''}</div>`;
        }
        b.innerHTML = h;
        const kell = nev === 'osszeg' ? +S.o > 0 : nev === 'kat' ? !!S.k : nev === 'tarca' ? !!(S.p && S.p2) : true;
        ov.querySelector('.pzv-also').innerHTML = `<button type="button" class="pzv-ik" data-pzvx aria-label="Bezárás"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
            ${S.lep > 1 ? `<button type="button" class="pzv-ik" data-pzvvissza aria-label="Vissza"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>` : ''}<span class="pzv-hely"></span>
            ${nev === 'hol' || nev === 'megj' ? `<button type="button" class="pzv-kihagy" data-pzvtov>Kihagyom</button>` : ''}
            <button type="button" class="pzv-tov" data-pzv${nev === 'ossz' ? 'ment' : 'tov'}${kell ? '' : ' disabled'}>${nev === 'ossz' ? 'Mentés' : 'Tovább'}</button>`;
        if(nev === 'hol' || nev === 'megj'){ const i = b.querySelector('[data-pzvm]'); if(i && pzFinom()) i.focus(); }
    };
    const tov = () => { if(S.lep < 4){ S.lep++; rajz(); ov.querySelector('.pzv-test').scrollTop = 0; } };
    const teljes = extra => { zar(); pzTetelModal(null, { t: S.t, o: +S.o || null, d: S.d, ido: S.ido, k: S.k, a: S.a, m: S.m, p: S.p, p2: S.p2, tg: S.tg, elo: S.elo, _teljes: true, ...(extra || {}) }); };
    const ment = async () => {
        const ho = S.d.slice(0, 7);
        try { await pzLoadTranz(ho); } catch(_){}
        const inp = ov.querySelector('[data-pztguj]'); if(inp && inp.value.trim()){ const n = pzCimkeNev(inp.value); if(n && !S.tg.some(x => pzNorm(x) === pzNorm(n))) S.tg.push(n); }
        pzTHo = ho; teljes({ _ment: true });
    };
    const bill = e => {
        if(!ov.isConnected || lepesek()[S.lep - 1] !== 'osszeg' || e.target.closest && e.target.closest('input')) return;
        if(/^[0-9]$/.test(e.key)){ e.preventDefault(); szam(e.key); } else if(e.key === 'Backspace'){ e.preventDefault(); szam('x'); }
        else if(e.key === 'Enter' && +S.o > 0){ e.preventDefault(); tov(); } else if(e.key === 'Escape') zar();
    };
    const szam = k => { if(k === 'x') S.o = S.o.slice(0, -1); else if((S.o + k).replace(/^0+/, '').length <= 10) S.o = (S.o + k).replace(/^0+/, ''); rajz(); };
    document.addEventListener('keydown', bill, true);
    ov.addEventListener('click', e => {
        const c = s => e.target.closest(s);
        if(e.target === ov || c('[data-pzvx]')) return zar();
        if(c('[data-pzvvissza]')){ S.lep--; rajz(); return; }
        if(c('[data-pzvtov]')){ tov(); return; }
        if(c('[data-pzvment]')){ ment(); return; }
        if(c('[data-pzvteljes]')){ teljes(); return; }
        if(c('[data-pzvszamla]')){ teljes({ _szamla: true }); return; }
        let x;
        if((x = c('[data-pzvbill]'))){ szam(x.dataset.pzvbill); return; }
        if((x = c('[data-pzvtip]'))){ S.t = x.dataset.pzvtip; if(atu() || !pzKatOf(S.t, S.k)){ S.k = ''; S.a = ''; } rajz(); return; }
        if((x = c('[data-pzvnap]'))){ S.d = x.dataset.pzvnap; rajz(); return; }
        if((x = c('[data-pzvlu]'))){ const y = legutobb()[+x.dataset.pzvlu]; if(y){ S.k = y.k; S.a = y.a || ''; if(y.m) S.m = pzNevTiszta(y.m) || y.m; if(y.p && tarcak().some(w => w.id === y.p)) S.p = y.p;
            S.lep = y.m ? 4 : 3; rajz(); } return; }
        if(c('[data-pzvmind]')){ S.mind = !S.mind; rajz(); return; }
        if((x = c('[data-pzvkat]'))){ const uj = x.dataset.pzvkat; if(S.k !== uj){ S.k = uj; S.a = ''; } rajz(); if(!pzAlkat(S.t, S.k).length) setTimeout(tov, 160); return; }
        if((x = c('[data-pzval]'))){ S.a = S.a === x.dataset.pzval ? '' : x.dataset.pzval; rajz(); if(S.a) setTimeout(tov, 160); return; }
        if((x = c('[data-pzvszolg]'))){ S.m = x.dataset.pzvszolg; const i = ov.querySelector('[data-pzvm]'); if(i) i.value = S.m; ov.querySelector('[data-pzvjav]').innerHTML = javHtml(); return; }
        if((x = c('[data-pzvtarca]'))){ S.p = S.p === x.dataset.pzvtarca ? '' : x.dataset.pzvtarca; if(S.p2 === S.p) S.p2 = ''; rajz(); return; }
        if((x = c('[data-pzvtarca2]'))){ S.p2 = S.p2 === x.dataset.pzvtarca2 ? '' : x.dataset.pzvtarca2; rajz(); return; }
        if((x = c('[data-pzvtg]'))){ const n = x.dataset.pzvtg; S.tg = S.tg.some(y => pzNorm(y) === pzNorm(n)) ? S.tg.filter(y => pzNorm(y) !== pzNorm(n)) : [...S.tg, n]; rajz(); return; }
    });
    ov.addEventListener('input', e => {
        // gépelés közben csak a javaslatlista frissül (a mező marad, a billentyűzet nyitva)
        if(e.target.matches('[data-pzvm]')){ S.m = e.target.value; const j = ov.querySelector('[data-pzvjav]'); if(j && lepesek()[S.lep - 1] === 'hol') j.innerHTML = javHtml(); }
    });
    ov.addEventListener('change', e => {
        if(e.target.matches('[data-pzvdatum]') && e.target.value){ S.d = e.target.value; rajz(); }
        if(e.target.matches('[data-pzvelo]')) S.elo = e.target.checked;
    });
    ov.addEventListener('keydown', e => {
        if(e.key === 'Enter' && e.target.matches('[data-pztguj]')){ e.preventDefault(); const n = pzCimkeNev(e.target.value); if(n && !S.tg.some(x => pzNorm(x) === pzNorm(n))) S.tg.push(n); rajz(); ov.querySelector('[data-pztguj]')?.focus(); }
        else if(e.key === 'Enter' && e.target.matches('[data-pzvm]')){ e.preventDefault(); tov(); }
    });
    // előtöltésnél (pl. tárca-korrekció) a kész lépéseket átugorjuk
    if(+S.o > 0 && (S.k || atu())) S.lep = atu() ? 2 : 3; else if(+S.o > 0) S.lep = 2;
    pzSzolgElsoGyujtes(); rajz();
}
// iOS-en a billentyűzet csak a felhasználói koppintás alatt kért fókusznál nyílik
// meg. Ha az Új tétel ablak betöltés után (aszinkron) nyílik, a koppintáskor egy
// láthatatlan mezőre állunk rá, és az ablak onnan veszi át a fókuszt.
function pzBillentyuElo(){
    let i = document.getElementById('pzBillElo');
    if(!i){ i = document.createElement('input'); i.id = 'pzBillElo'; i.type = 'text'; i.inputMode = 'numeric'; i.setAttribute('aria-hidden', 'true'); i.tabIndex = -1;
        i.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;'; document.body.appendChild(i); }
    try { i.focus({ preventScroll: true }); } catch(_){ i.focus(); }
    setTimeout(() => { const x = document.getElementById('pzBillElo'); if(x) x.remove(); }, 4000);
}

// Kategória-szerkesztő: név, ikon, szín, alkategóriák. Az ikon szabad
// szöveg (bármelyik emoji beilleszthető), a szín egy kötött készletből jön,
// hogy a lap ne essen szét húszféle önkényes árnyalatra.
function pzKatModal(){
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    // Főkategória kártya: fejléc (ikon, név, szín, [tervező-oszlop], törlés), alatta az alkategóriák
    // címkékként – egyenként törölhetők, a végén egy mezővel újat adsz hozzá (Enter vagy vessző).
    const eredeti = { kiadas: pzLista('ki'), bevetel: pzLista('bev') };
    const alNev = a => typeof a === 'string' ? a : (a && a.n) || '';
    // az alkategória neve rákattintva átírható (data-orig: az eredeti neve, ebből tudjuk, mit kell a tételekben átírni)
    const chip = (a, orig) => `<span class="pz-alc" data-al="${esc(a)}"${orig ? ` data-orig="${esc(orig)}"` : ''}><span class="t" data-alnev title="Kattints az átnevezéshez">${esc(a)}</span><button type="button" data-aldel aria-label="${esc(a)} törlése">×</button></span>`;
    const sor = (x, tip, idx) => `
        <div class="pz-katsor pz-katk" data-kattip="${tip}" data-keret="${x && x.k ? x.k : ''}" data-idx="${idx == null ? '' : idx}" data-orig="${esc(x ? x.n : '')}">
          <div class="pz-katk-fej">
            <button type="button" class="ikon pz-ikongomb" data-ikon="${esc(x ? x.i : 'cimke')}" title="Ikon kiválasztása">${pzIk(x ? x.i : 'cimke', x ? x.c : 'szurke')}</button>
            <input class="fo" value="${esc(x ? x.n : '')}" placeholder="Főkategória neve">
            <select class="szin" title="Jelvény színe">
                ${PZ_SZIN.map(c => `<option value="${c}"${(x ? x.c : 'szurke') === c ? ' selected' : ''}>${c}</option>`).join('')}
            </select>
            ${tip === 'bevetel' ? `<select class="cel" title="A tervező melyik oszlopába kerüljön átemeléskor">
                ${Object.entries(PZ_CEL_NEV).map(([k,v]) => `<option value="${k}"${x && (x.cel||'extra')===k?' selected':''}>${esc(v)}</option>`).join('')}
            </select>` : ''}
            <span class="pz-katk-db">${x && (x.al || []).length ? (x.al || []).length + ' alkategória' : ''}</span>
            <button type="button" class="pz-torol" data-katdel title="Főkategória törlése" aria-label="Főkategória törlése">×</button>
          </div>
          <div class="pz-katk-al">${(x ? x.al || [] : []).map(a => chip(alNev(a), alNev(a))).join('')}<input class="pz-alj" placeholder="+ Alkategória" aria-label="Új alkategória" enterkeyhint="done"></div>
        </div>`;
    ov.innerHTML = `<div class="modal pz-katmodal" style="max-width:900px;">
        <div class="modal-head"><h3>Kategóriák</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body">
            <p class="pz-sec-note" style="margin:0 0 12px;">A főkategória nevét a mezőben, az alkategóriáét a nevére kattintva írhatod át – mentéskor a már rögzített tételek, szabályok és előfizetések is az új nevet kapják. Minden főkategória alatt címkeként látod az alkategóriákat: a × törli, a „+ Alkategória” mezőbe írva (Enter) újat adsz hozzá. Az ikonra kattintva választhatsz másikat. A bevételnél azt is megadod, a tervező melyik oszlopába kerüljön az összeg átemeléskor.</p>
            <h4 class="pz-sec-title" style="padding:0 0 8px;">Kiadás</h4>
            <div id="pzKatKi">${eredeti.kiadas.map((x, i) => sor(x,'kiadas',i)).join('')}</div>
            <button class="btn" data-katuj="kiadas" style="margin:8px 0 18px;">+ Kiadás-kategória</button>
            <h4 class="pz-sec-title" style="padding:0 0 8px;">Bevétel</h4>
            <div id="pzKatBe">${eredeti.bevetel.map((x, i) => sor(x,'bevetel',i)).join('')}</div>
            <button class="btn" data-katuj="bevetel" style="margin:8px 0 0;">+ Bevétel-kategória</button>
        </div>
        <div class="modal-foot">
            <button class="btn" data-pzx>Mégse</button>
            <button class="btn primary" id="pzKatMent" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button>
        </div>
    </div>`;
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        const uj2 = e.target.closest('[data-katuj]');
        if(uj2){
            const tip = uj2.dataset.katuj;
            const box = ov.querySelector(tip === 'kiadas' ? '#pzKatKi' : '#pzKatBe');
            box.insertAdjacentHTML('beforeend', sor(null, tip));
            box.lastElementChild.querySelector('.fo').focus();
            box.lastElementChild.scrollIntoView({ block:'nearest' });
            return;
        }
        const an = e.target.closest('[data-alnev]');
        if(an){ const c = an.closest('.pz-alc'), regi = c.dataset.al, uj = (prompt('Az alkategória új neve:', regi) || '').trim().slice(0, 40);
            if(!uj || uj === regi) return;
            if([...c.parentNode.querySelectorAll('.pz-alc')].some(x => x !== c && pzNorm(x.dataset.al) === pzNorm(uj))){ alert('Ilyen nevű alkategória már van ennél a kategóriánál.'); return; }
            c.dataset.al = uj; an.textContent = uj; return; }
        const ad = e.target.closest('[data-aldel]');
        if(ad){ const k = ad.closest('.pz-katk'); ad.closest('.pz-alc').remove(); katDb(k); k.querySelector('.pz-alj').focus(); return; }
        if(e.target.closest('.pz-katk-al') && !e.target.closest('.pz-alc')){ e.target.closest('.pz-katk-al').querySelector('.pz-alj').focus(); return; }
        if(e.target.closest('[data-katdel]')){
            const sor = e.target.closest('.pz-katsor');
            const nev = sor.querySelector('.fo').value.trim(), db = sor.querySelectorAll('.pz-alc').length;
            if((nev || db) && !confirm(`Törlöd a(z) „${nev || 'névtelen'}” főkategóriát${db ? ` és ${db} alkategóriáját` : ''}? A már rögzített tételek megmaradnak, csak ez a kategória tűnik el a listából.`)) return;
            if(sor.nextElementSibling?.classList.contains('pz-katsor-racs')) sor.nextElementSibling.remove();
            sor.remove(); return;
        }
        // Ikonválasztó: a sor alatt nyílik ki, választás után bezárul.
        const gomb = e.target.closest('.pz-ikongomb');
        if(gomb){
            const sor = gomb.closest('.pz-katsor'), nyitott = sor.nextElementSibling?.classList.contains('pz-katsor-racs');
            ov.querySelectorAll('.pz-katsor-racs').forEach(x => x.remove());
            if(!nyitott) sor.insertAdjacentHTML('afterend', `<div class="pz-katsor-racs">${pzIkonRacsHtml(gomb.dataset.ikon, sor.querySelector('.szin').value)}</div>`);
            return;
        }
        const valasztott = e.target.closest('[data-pzikon]');
        if(valasztott){
            const racs = valasztott.closest('.pz-katsor-racs'), sor = racs.previousElementSibling, g = sor.querySelector('.pz-ikongomb');
            g.dataset.ikon = valasztott.dataset.pzikon;
            g.innerHTML = pzIk(g.dataset.ikon, sor.querySelector('.szin').value);
            racs.remove();
        }
    });
    // Alkategória felvétele: Enter, vessző vagy a mező elhagyása után címke lesz belőle (ismétlés nélkül).
    const katDb = k => { const n = k.querySelectorAll('.pz-alc').length; k.querySelector('.pz-katk-db').textContent = n ? n + ' alkategória' : ''; };
    const alFelvesz = inp => {
        const k = inp.closest('.pz-katk'), van = new Set([...k.querySelectorAll('.pz-alc')].map(c => pzNorm(c.dataset.al)));
        inp.value.split(',').map(v => v.trim()).filter(Boolean).forEach(v => { if(van.has(pzNorm(v))) return; van.add(pzNorm(v)); inp.insertAdjacentHTML('beforebegin', chip(v)); });
        inp.value = ''; katDb(k);
    };
    ov.addEventListener('keydown', e => {
        const inp = e.target.closest('.pz-alj'); if(!inp) return;
        if(e.key === 'Enter' || e.key === ','){ e.preventDefault(); alFelvesz(inp); }
        else if(e.key === 'Backspace' && !inp.value){ const c = inp.previousElementSibling; if(c && c.classList.contains('pz-alc')){ c.remove(); katDb(inp.closest('.pz-katk')); } }
    });
    ov.addEventListener('focusout', e => { const inp = e.target.closest('.pz-alj'); if(inp && inp.value.trim()) alFelvesz(inp); });
    // A szín átállítása azonnal látsszon a jelvényen.
    ov.addEventListener('change', e => {
        if(!e.target.classList.contains('szin')) return;
        const g = e.target.closest('.pz-katsor').querySelector('.pz-ikongomb'); if(!g) return;
        g.innerHTML = pzIk(g.dataset.ikon, e.target.value);
    });
    ov.querySelector('#pzKatMent').addEventListener('click', () => {
        const gyujt = tip => [...ov.querySelectorAll(`.pz-katsor[data-kattip="${tip}"]`)].map(d => {
            const n = d.querySelector('.fo').value.trim();
            if(!n) return null;                       // névtelen sor nem kategória
            const cel = d.querySelector('.cel'), j = d.querySelector('.pz-alj');
            if(j && j.value.trim()) alFelvesz(j);
            // a régi kategória többi mezője (keret, egyéb beállítás) megmarad
            const regi = d.dataset.idx !== '' ? eredeti[tip][+d.dataset.idx] : null;
            return { ...(regi || {}), n,
                     i: d.querySelector('.ikon').dataset.ikon || 'cimke',
                     c: d.querySelector('.szin').value,
                     al: [...d.querySelectorAll('.pz-alc')].map(c => c.dataset.al),
                     ...(cel ? { cel: cel.value } : {}),
                     ...(+d.dataset.keret ? { k: +d.dataset.keret } : {}) };
        }).filter(Boolean);
        // átnevezések: főkategória (régi név → új) és alkategória (kategória új neve → régi al → új al)
        const atn = { ki: {}, bev: {} }, alAtn = { ki: {}, bev: {} };
        for(const d of ov.querySelectorAll('.pz-katsor')){
            const tip = d.dataset.kattip === 'bevetel' ? 'bev' : 'ki', orig = d.dataset.orig || '', n = d.querySelector('.fo').value.trim();
            if(!orig || !n) continue;
            if(orig !== n) atn[tip][orig] = n;
            for(const c of d.querySelectorAll('.pz-alc[data-orig]')) if(c.dataset.orig !== c.dataset.al) (alAtn[tip][orig] = alAtn[tip][orig] || {})[c.dataset.orig] = c.dataset.al;
        }
        const regiKat = pzKatalogus();
        pzKat = { ...regiKat, kiadas: gyujt('kiadas'), bevetel: gyujt('bevetel') };
        pzSaveKat(); zar();
        const van = Object.keys(atn.ki).length + Object.keys(atn.bev).length + Object.keys(alAtn.ki).length + Object.keys(alAtn.bev).length;
        if(van) pzKatAtnevez(atn, alAtn).then(db => { pzFrissit(); if(db && typeof stoaToast === 'function') stoaToast(`Átnevezve · ${db} tétel frissítve`); });
        else pzFrissit();
    });
}

// Kategória-átnevezés visszamenőleg: az elmúlt 3 év tételei, a kategória-szabályok és az előfizetések is az új nevet kapják.
// atn: { ki|bev: { régi: új } }, alAtn: { ki|bev: { régi kategórianév: { régi al: új al } } }
async function pzKatAtnevez(atn, alAtn){
    const ma = pzMaHo(), hok = new Set(Object.keys(pzTranz));
    for(let i = 0; i < 36; i++) hok.add(pzHoLep(ma, -i));
    for(let i = 1; i <= 12; i++) hok.add(pzHoLep(ma, i));
    await Promise.all([...hok].map(h => pzLoadTranz(h).catch(() => null)));
    const uj = (tip, k, a) => { const n = atn[tip][k] || k, am = (alAtn[tip][k] || {}); return [n, a && am[a] ? am[a] : a]; };
    const tipOf = t => t && t.t === 'bev' ? 'bev' : 'ki';
    let db = 0;
    for(const h of hok){ let valt = false;
        for(const t of pzTranz[h] || []){ if(!t || !t.k) continue;
            const tip = tipOf(t), [k2, a2] = uj(tip, t.k, t.a || '');
            if(k2 !== t.k || (a2 || '') !== (t.a || '')){ t.k = k2; if(a2) t.a = a2; db++; valt = true; }
            for(const f of t.bont || t.fel || []){ if(f && f.k){ const [fk, fa] = uj(tip, f.k, f.a || ''); if(fk !== f.k || (fa || '') !== (f.a || '')){ f.k = fk; if(fa) f.a = fa; valt = true; } } }
        }
        if(valt){ pzSaveTranz(h); try { pzSyncTervezo(h); } catch(_){} }
    }
    try { for(const r of pzSzabalyok() || []){ const tip = r.t === 'bev' ? 'bev' : 'ki'; if(r.k){ const [k2, a2] = uj(tip, r.k, r.a || ''); r.k = k2; if(a2) r.a = a2; } } } catch(_){}
    for(const e of (pzTorzsGet().elofiz || [])){ if(e.k && atn.ki[e.k]) e.k = atn.ki[e.k]; }
    pzSaveTorzs();
    return db;
}

/* ---- NYILVÁNTARTÁSOK ----
   Négy lista (előfizetés, vagyon, hitel, cél) ugyanazzal a motorral: csak a
   mezőkészlet tér el. Négy külön szerkesztő négyszer ugyanazt a hibalehetőséget
   jelentené. */
const PZ_TORZS_DEF = {
    elofiz: { cim:'Előfizetések', egy:'előfizetés',
        leiras:'Havonta vagy évente ismétlődő kifizetések. A nap (és éves előfizetésnél a hónap) adja a "közelgő kifizetések" sorrendjét; az éves csak a saját hónapjában esedékes.',
        mezok:[ ['n','Név','txt'], ['fajta','Típus','fajta'], ['k','Kategória','kat'], ['gyak','Gyakoriság','gyak'], ['o','Összeg (Ft)','ft'], ['evho','Melyik hónapban?','honap'], ['nap','Hónap napja','nap'], ['i','Ikon','ikon'] ],
        oszlop:['Név','Kategória','Összeg','Esedékes'],
        sor:x => [pzNevRovid(x.n), esc(x.k || '—'), pzFt(x.o)+' Ft' + (pzElofizEves(x) ? ' / év' : ' / hó'), pzElofizEves(x) ? `évente, ${PZ_HO_ROV[(x.evho || 1) - 1]} ${x.nap || 1}.` : (x.nap||1)+'.'],
        ikon: x => pzNevLogo(x.n, 'pz-ikon') || pzIk(pzElofizIkon(x), pzElofizSzin(x)),
        ossz: l => Math.round(l.reduce((s,x)=>s+pzElofizHaviResz(x),0)), osszCim:'Havonta összesen (az éves 1/12-ével)', mob:2,
        hosAl: l => l.length ? `évente kb. ${pzFt(Math.round(l.reduce((s,x)=>s+pzElofizHaviResz(x),0)) * 12)} Ft` : '' },
    vagyon: { cim:'Vagyon', egy:'vagyonelem',
        leiras:'Amid van: befektetés, készpénz, ingatlan. Ezek összege mínusz a hitelek adja a nettó vagyont.',
        mezok:[ ['n','Megnevezés','txt'], ['tipus','Típus','tip'], ['o','Jelenlegi érték (Ft)','ft'], ['elozo','Előző havi érték (Ft)','ft'] ],
        oszlop:['Megnevezés','Típus','Érték','Változás'],
        sor:x => [x.n, (PZ_VAGYON_TIP.find(t=>t[0]===x.tipus)||['','—'])[1], pzFt(x.o)+' Ft', pzValtozas(x.o, x.elozo)],
        ikon: x => pzIk({ befektetes:'grafikon', keszpenz:'penz', ingatlan:'otthon' }[x.tipus] || 'doboz', 'turkiz'),
        ossz: l => l.reduce((s,x)=>s+(x.o||0),0), osszCim:'Eszközök összesen', mob:2 },
    hitel: { cim:'Hitelek', egy:'hitel',
        leiras:'Fennálló tartozások. Ez csökkenti a nettó vagyont.',
        mezok:[ ['n','Megnevezés','txt'], ['o','Fennálló tőke (Ft)','ft'], ['torleszto','Havi törlesztő (Ft)','ft'], ['nap','Hónap napja','nap'] ],
        oszlop:['Megnevezés','Fennálló','Havi törlesztő','Nap'],
        sor:x => [x.n, pzFt(x.o)+' Ft', pzFt(x.torleszto)+' Ft', (x.nap||1)+'.'],
        ikon: () => pzIk('bank', 'piros'),
        ossz: l => l.reduce((s,x)=>s+(x.o||0),0), osszCim:'Tartozás összesen', mob:1,
        hosAl: l => { const t = l.reduce((s,x)=>s+(x.torleszto||0),0); return t ? `havi törlesztő: ${pzFt(t)} Ft` : ''; } },
    cel: { cim:'Célok', egy:'cél',
        leiras:'Pénzügyi célok forintban – vésztartalék, lakás, bármi. Nem ugyanaz, mint a Célok oldal életcéljai.',
        mezok:[ ['n','Cél neve','txt'], ['cel','Célösszeg (Ft)','ft'], ['jelen','Jelenlegi állás (Ft)','ft'],
                ['havi','Havi félretétel (Ft)','ft'], ['nap','Utalás napja','nap'], ['p','Honnan (tárca)','tarca'], ['p2','Hová – megtakarítási tárca','tarca'],
                ['auto','Minden hónapban automatikusan rögzítse az utalást','pipa'] ],
        oszlop:['Cél','Célösszeg','Jelenleg','Készültség'],
        sor:x => [x.n, pzFt(x.cel)+' Ft', pzFt(x.jelen)+' Ft', pzSav(x.jelen, x.cel)],
        ikon: () => pzIk('csillag', 'borostyan'),
        ossz: l => l.reduce((s,x)=>s+(x.jelen||0),0), osszCim:'Összesen félretéve', mob:2,
        hosAl: l => { const c = l.reduce((s,x)=>s+(x.cel||0),0); return c ? `a célokból: ${pzFt(c)} Ft · ${Math.min(100, Math.round(l.reduce((s,x)=>s+(x.jelen||0),0) / c * 100))}%` : ''; } },
};
// A "jó irány" oszloponként más: a vagyonnál a növekedés, a kiadásnál a
// csökkenés. Ezért a hívó mondja meg, ne a függvény találgassa.
// A nyíl és az előjel a szín MELLETT is ott van: a piros és a zöld
// deuteranópiánál ΔE 5,0 – színre bízni nem szabad.
// Az előfizetés ikonja: a saját, ha választott; különben a kategóriájáé.
// (A katalógust csak betöltés után kérdezzük, lásd pzKeretOssz.)
const pzElofizKat = x => (x.k && pzKat) ? pzKatOf('ki', x.k) : null;
const pzElofizIkon = x => x.i || (pzElofizKat(x) || {}).i || 'ismetles';
// Előfizetés vagy fix kiadás (a Hónap nézet két oszlopa). Ha nincs megadva: a kategóriából –
// szolgáltatás / szórakozás / előfizetés → előfizetés, minden más (adó, biztosítás, bérlet…) → fix.
const pzElofizFajta = x => x.fajta || (/szolgaltat|szorakoz|elofizet|streaming|app/.test(pzNorm(x.k || '')) ? 'elofiz' : 'fix');
const pzElofizSzin = x => (pzElofizKat(x) || {}).c || 'kek';
const pzValtozas = (most, elozo, tobbAJo = true) => {
    if(elozo == null || !elozo || most == null) return '<span class="pz-halvany">—</span>';
    const p = Math.round((most - elozo) / Math.abs(elozo) * 1000) / 10;
    const jo = p === 0 ? null : (p > 0) === tobbAJo;
    return `<span class="${jo===null?'pz-halvany':jo?'pz-up':'pz-down'}">`
        + `${p>=0?'↑ +':'↓ −'}${String(Math.abs(p)).replace('.',',')}%</span>`;
};
const pzSav = (jelen, cel) => {
    const p = cel ? Math.min(100, Math.round((jelen||0)/cel*100)) : 0;
    return `<span class="pz-minisav"><i style="width:${p}%"></i></span><b>${p}%</b>`;
};

/* ---- PÉNZÜGYI CÉLOK: haladás-gyűrű és havi automatikus utalás ----
   A cél havi összege (havi) a megadott napon (nap) átutalásként kerül a
   naplóba a forrástárcából (p) a megtakarítási tárcába (p2), és ennyivel nő
   a cél állása (jelen). Ha nincs céltárca, csak az állás nő. Egy hónapban
   egyszer (cel.utalt = ['2026-10', …]), és csak a bekapcsolás hónapjától. */
function pzCelHatra(c){
    const hiany = Math.max(0, (c.cel || 0) - (c.jelen || 0));
    if(!hiany) return 'elérve!';
    if(!(c.havi > 0)) return `még ${pzFt(hiany)} Ft`;
    const ho = Math.ceil(hiany / c.havi), d = new Date(); d.setMonth(d.getMonth() + ho);
    return `még ${pzFt(hiany)} Ft · ${ho} hónap (${d.getFullYear()}. ${PZ_MONTHS[d.getMonth()].toLowerCase()})`;
}
function pzCelKartyakHtml(lista){
    return `<div class="pz-cel-kartyak">${lista.map((c, i) => {
        const p = c.cel ? Math.min(100, Math.round((c.jelen || 0) / c.cel * 100)) : 0;
        const w1 = pzTarcaOf(c.p), w2 = pzTarcaOf(c.p2);
        return `<button type="button" class="card pz-cel-k" data-pztorzsi="${i}">${pzGyuru(p, 84, PZ_CEL_SZIN[i % PZ_CEL_SZIN.length])}
            <span class="k"><b>${esc(c.n || '—')}</b><span class="o">${pzFt(c.jelen)} / ${pzFt(c.cel)} Ft</span><em>${esc(pzCelHatra(c))}</em>
            ${c.havi > 0 ? `<span class="u${c.auto ? ' on' : ''}">${pzSvg('atutal')} ${pzFt(c.havi)} Ft havonta, ${c.nap || 1}-én${w1 || w2 ? ` · ${esc((w1 || {}).n || '—')} → ${esc((w2 || {}).n || '—')}` : ''}${c.auto ? ' · automatikus' : ''}</span>` : ''}</span></button>`;
    }).join('')}</div>`;
}
// A folyó hónapban esedékes, még nem rögzített automatikus utalások rögzítése.
function pzCelAuto(){
    const ho = pzMaHo(); if(!pzTranz[ho] || pzTranzNemFriss(ho)) return false;   // ha nem jött le a hónap, nem írunk bele
    const nap = new Date().getDate(), t = pzTorzsGet();
    let valt = false, torzs = false;
    for(const c of t.cel){
        if(!c.auto || !(c.havi > 0) || (c.nap || 1) > nap || (c.tol && c.tol > ho)) continue;
        if((c.utalt || []).includes(ho) || (c.cel && (c.jelen || 0) >= c.cel)) continue;
        if(!c.id) c.id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        const o = c.cel ? Math.min(c.havi, c.cel - (c.jelen || 0)) : c.havi;
        if(c.p2){
            const tetel = { id: 'cel_' + c.id + '_' + ho, t: 'atu', d: `${ho}-${String(Math.min(c.nap || 1, pzHoHossz(ho))).padStart(2, '0')}`,
                k: '', a: '', m: 'Megtakarítás: ' + (c.n || 'cél'), o, ...(c.p ? { p: c.p } : {}), p2: c.p2, cel: c.id };
            if(!pzTranz[ho].some(x => x.id === tetel.id)){ pzTranz[ho].push(tetel); pzTarcaHat(tetel, 1); valt = true; }
        }
        c.jelen = (c.jelen || 0) + o;
        c.utalt = [...(c.utalt || []).slice(-23), ho];
        torzs = true;
    }
    if(valt){ pzSaveTranz(ho); pzSyncTervezo(ho); }
    if(torzs || valt) pzSaveTorzs();
    return torzs || valt;
}

/* ---- KÍVÁNSÁGLISTA ----
   torzs.kivan: [{ id, n, ar, prio (1 fontos · 2 közepes · 3 ráér), link, megj, cel (pénzügyi cél id), st ('var'|'kesz'), vett }]
   Egy kívánság megtakarítási célhoz köthető: ilyenkor a cél állása mutatja,
   mennyi van már meg rá, és a cél havi összegéből, mikorra lesz meg. */
const PZ_KV_PRIO = { 1: ['Fontos', '#be185d', '#fce7f3'], 2: ['Közepes', '#b45309', '#ffedd5'], 3: ['Ráér', '#475569', '#eef1f5'] };
const pzKivan = () => pzTorzsGet().kivan;
const pzCelOf = id => id ? pzTorzsGet().cel.find(c => c.id === id) || null : null;
function renderPzKivan(){
    const host = document.getElementById('pzTorzs'); if(!host) return;
    const l = pzKivan(), var_ = l.filter(x => x.st !== 'kesz').sort((a, b) => (a.prio || 2) - (b.prio || 2) || (a.ar || 0) - (b.ar || 0));
    const kesz = l.filter(x => x.st === 'kesz').sort((a, b) => String(b.vett || '').localeCompare(String(a.vett || '')));
    const ossz = var_.reduce((a, x) => a + (x.ar || 0), 0), fontos = var_.filter(x => (x.prio || 2) === 1).reduce((a, x) => a + (x.ar || 0), 0);
    const kartya = x => {
        const i = l.indexOf(x), [pn, pc, pb] = PZ_KV_PRIO[x.prio || 2], c = pzCelOf(x.cel);
        const megvan = c ? Math.min(x.ar || 0, c.jelen || 0) : 0, p = c && x.ar ? Math.min(100, Math.round(megvan / x.ar * 100)) : 0;
        return `<div class="card pz-kv">
            <button type="button" class="pz-kv-fej" data-klszerk="${i}"><span class="pz-kv-prio" style="--c:${pc};--b:${pb}">${pn}</span>
                <b>${esc(x.n)}</b><span class="ar">${pzFt(x.ar || 0)} Ft</span>${x.megj ? `<em>${esc(x.megj)}</em>` : ''}</button>
            ${c ? `<div class="pz-kv-cel"><span class="ma-csik"><i style="width:${p}%"></i></span>
                <span>${p >= 100 ? '<b>Megvan rá a pénz! 🎉</b>' : `${pzFt(megvan)} Ft megvan · ${esc(pzCelHatra({ ...c, cel: x.ar, jelen: megvan }))}`} · cél: ${esc(c.n)}</span></div>`
                : `<div class="pz-kv-cel nincs"><span>Nincs hozzá megtakarítási cél.</span><button type="button" class="link" data-klcel="${i}">Cél indítása erre ›</button></div>`}
            <div class="pz-kv-gombok">${ezLinkOk(x.link) ? `<a class="btn" href="${esc(x.link)}" target="_blank" rel="noopener">Megnézem ↗</a>` : ''}
                <button type="button" class="btn primary" data-klvett="${i}" style="background:var(--blue);color:#fff;border-color:var(--blue);">Megvettem</button></div>
        </div>`;
    };
    host.innerHTML = pzNyilvSegHtml() + `
    <div class="card pz-kbar">
        <div><b style="font-size:14px;color:var(--navy);">Kívánságlista</b>
             <div class="pz-sec-note" style="margin-top:3px;">Nagyobb vásárlások, amikre félreteszel: egy megtakarítási célhoz kötve látod, mennyi van már meg rá, és mikorra gyűlik össze. Az apróbb, bármikor megvehető dolgok a <a href="#" class="link" data-klkszlap>Kiszemeltek</a> közé valók.</div></div>
        <div class="pz-kbar-jobb"><button class="btn primary" data-kluj style="background:var(--blue);color:#fff;border-color:var(--blue);">+ Új kívánság</button></div>
    </div>
    <div class="pz-t-mfej"><div class="pz-a-hos"><span class="c">Kívánságlista · ${var_.length} tétel</span>
        <b>${pzFt(ossz)}<small> Ft</small></b>${fontos ? `<span class="s">ebből fontos: ${pzFt(fontos)} Ft</span>` : ''}
        <button type="button" class="pz-a-hos-gomb" data-kluj><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Új kívánság</button></div></div>
    ${var_.length ? `<div class="pz-kv-racs">${var_.map(kartya).join('')}</div>` : `<section class="card pz-sec"><div class="pz-ures">Még üres a kívánságlistád. Vedd fel, amit szeretnél – árral és fontossággal.</div></section>`}
    ${kesz.length ? `<section class="card pz-sec"><h4 class="pz-sec-title">Megvett · ${kesz.length}</h4>${kesz.map(x => `<button type="button" class="pz-tm-sor pz-kv-kesz" data-klszerk="${l.indexOf(x)}">${pzIk('ajandek', 'zold')}
        <span class="n"><b>${esc(x.n)}</b><span>${x.vett ? esc(pzDatumSzoRov(x.vett)) : ''}</span></span><span class="o">${pzFt(x.ar || 0)} Ft</span></button>`).join('')}</section>` : ''}`;
    pzMobHokGorget(host.querySelector('.pz-nyilvseg'));
    puCelFej(host);
}
const pzDatumSzoRov = s => `${s.slice(0, 4)}. ${PZ_HO_ROV[+s.slice(5, 7) - 1]} ${+s.slice(8, 10)}.`;
function pzKivanModal(idx){
    const l = pzKivan(), x = idx != null ? { ...l[idx] } : { n: '', ar: 0, prio: 2, link: '', megj: '', cel: '' };
    const celok = pzTorzsGet().cel;
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:520px;">
        <div class="modal-head"><h3>${idx != null ? 'Kívánság' : 'Új kívánság'}</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body"><div class="pz-form2">
            <label class="pz-f-teljes">Mit szeretnél?<input type="text" data-f="n" value="${esc(x.n)}" placeholder="pl. Új futócipő" maxlength="80"></label>
            <label>Ár (Ft)<input type="text" inputmode="numeric" data-f="ar" value="${x.ar ? esc(pzFt(x.ar)) : ''}" placeholder="0"></label>
            <label>Megtakarítási cél<select data-f="cel"><option value="">— nincs —</option><option value="+">+ új cél ebből</option>${celok.filter(c => c.id).map(c => `<option value="${esc(c.id)}"${x.cel === c.id ? ' selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label>
            <div class="pz-f-teljes"><span class="pz-f-cim">Fontosság</span><div class="pz-seg2">${Object.entries(PZ_KV_PRIO).map(([k, [n]]) => `<button type="button" data-klprio="${k}"${+x.prio === +k ? ' class="on"' : ''}>${n}</button>`).join('')}</div></div>
            <label class="pz-f-teljes">Link <i>(webshop)</i><input type="url" data-f="link" value="${esc(x.link || '')}" placeholder="https://…" maxlength="300"></label>
            <label class="pz-f-teljes">Megjegyzés<input type="text" data-f="megj" value="${esc(x.megj || '')}" placeholder="méret, szín, hol éri meg" maxlength="120"></label>
        </div><div class="pz-hiba" id="pzKlH"></div></div>
        <div class="modal-foot">${idx != null ? `<button class="btn" data-kldel style="color:var(--red);margin-right:auto;">Törlés</button>${x.st === 'kesz' ? '<button class="btn" data-klvissza>Mégsem vettem meg</button>' : '<button class="btn" data-klksz title="Apróság, nem kell rá félretenni">Kiszemeltek közé</button>'}` : ''}
            <button class="btn" data-pzx>Mégse</button><button class="btn primary" data-klment style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button></div></div>`;
    document.body.appendChild(ov);
    // Új cél mezőben megjelenik, hogy a cél neve és összege a kívánságból jön.
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return ov.remove();
        const pb = e.target.closest('[data-klprio]'); if(pb){ x.prio = +pb.dataset.klprio; ov.querySelectorAll('[data-klprio]').forEach(b => b.classList.toggle('on', b === pb)); return; }
        if(e.target.closest('[data-kldel]')){ if(!confirm(`Törlöd: ${x.n}?`)) return; l.splice(idx, 1); pzSaveTorzs(); ov.remove(); renderPzKivan(); return; }
        if(e.target.closest('[data-klksz]')){
            const k = l[idx];
            prvBetolt('kiszemelt').then(d => {
                if(!Array.isArray(d.lista)) d.lista = [];
                d.lista.unshift({ id: prvUjId(), n: k.n, kat: kszTipp(k.n), ...(k.ar ? { ar: k.ar } : {}), ...(k.link ? { link: k.link } : {}), ...(k.megj ? { megj: k.megj } : {}), d: new Date().toISOString() });
                prvMent('kiszemelt');
                l.splice(l.indexOf(k), 1); pzSaveTorzs(); ov.remove(); renderPzKivan();
            });
            return;
        }
        if(e.target.closest('[data-klvissza]')){ l[idx].st = 'var'; delete l[idx].vett; pzSaveTorzs(); ov.remove(); renderPzKivan(); return; }
        if(!e.target.closest('[data-klment]')) return;
        const v = k => ov.querySelector(`[data-f="${k}"]`).value.trim();
        const uj = { ...x, n: v('n'), ar: pzNum(v('ar')) || 0, link: v('link'), megj: v('megj'), cel: v('cel') };
        if(!uj.n){ ov.querySelector('#pzKlH').textContent = 'Írd be, mit szeretnél.'; return; }
        if(uj.link && !ezLinkOk(uj.link)){ ov.querySelector('#pzKlH').textContent = 'A link http:// vagy https:// kezdetű legyen.'; return; }
        if(uj.cel === '+') uj.cel = pzKivanCelUj(uj);
        if(!uj.id) uj.id = 'w' + Date.now().toString(36);
        if(idx != null) l[idx] = uj; else l.push(uj);
        pzSaveTorzs(); ov.remove(); renderPzKivan();
    });
    setTimeout(() => ov.querySelector('[data-f="n"]').focus(), 30);
}
function pzKivanCelUj(x){
    const c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: x.n, cel: x.ar || 0, jelen: 0 };
    pzTorzsGet().cel.push(c);
    return c.id;
}
document.addEventListener('click', e => {
    if(!e.target.closest('#pzTorzs') || pzNyilv !== 'kivan') return;
    const l = pzKivan();
    if(e.target.closest('[data-kluj]')){ pzKivanModal(null); return; }
    if(e.target.closest('[data-klkszlap]')){ e.preventDefault(); prvMenj('kiszemelt'); return; }
    const sz = e.target.closest('[data-klszerk]'); if(sz){ pzKivanModal(+sz.dataset.klszerk); return; }
    const cb = e.target.closest('[data-klcel]');
    if(cb){
        const x = l[+cb.dataset.klcel]; if(!x) return;
        x.cel = pzKivanCelUj(x); pzSaveTorzs();
        if(confirm(`Létrejött a „${x.n}” megtakarítási cél (${pzFt(x.ar || 0)} Ft). Beállítod most a havi félretételt és az automatikus utalást?`)){
            pzNyilv = 'cel'; renderPzView(); setTimeout(() => pzTorzsModal(pzTorzsGet().cel.findIndex(c => c.id === x.cel)), 50);
        } else renderPzKivan();
        return;
    }
    const vb = e.target.closest('[data-klvett]');
    if(vb){
        const x = l[+vb.dataset.klvett]; if(!x) return;
        if(!confirm(`Megvetted: ${x.n}? Felkerül a megvett tételek közé.`)) return;
        x.st = 'kesz'; x.vett = pzMaStr(); pzSaveTorzs(); renderPzKivan();
        if(confirm('Rögzíted kiadásként is a naplóban?')){ pzTHo = pzMaHo(); pzTetelModal(null, { t: 'ki', o: x.ar || null, m: x.n }); }
    }
});

/* ---- KINTLÉVŐSÉGEK (ki tartozik neked) ----
   torzs.kint: [{ id, n (ki), o (összeg), d (mikor adtad), hat (határidő), megj, p (melyik tárcából adtad),
                  visz: [{ d, o, p }] (visszafizetések), st: 'kesz' ha rendezve }]
   A hátralék = összeg − visszafizetések. A nyitott hátralék eszköz: beszámít a nettó vagyonba.
   Tárca megadásakor a kölcsön levonódik a tárca egyenlegéből, a visszafizetés hozzáadódik. */
const pzKint = () => pzTorzsGet().kint;
const pzKintFiz = x => (x.visz || []).reduce((a, v) => a + (v.o || 0), 0);
const pzKintHatra = x => Math.max(0, (x.o || 0) - pzKintFiz(x));
const pzKintNyitott = x => x.st !== 'kesz' && pzKintHatra(x) > 0;
function pzKintOssz(){ const t = pzTorzsData; return t && Array.isArray(t.kint) ? t.kint.filter(pzKintNyitott).reduce((a, x) => a + pzKintHatra(x), 0) : 0; }
const pzKintLejart = x => !!x.hat && x.hat < pzMaStr() && pzKintNyitott(x);
function pzKintTarca(p, o){ const w = pzTarcaOf(p); if(w){ w.o = (w.o || 0) + o; return true; } return false; }
function renderPzKint(){
    const host = document.getElementById('pzTorzs'); if(!host) return;
    if(puStoa()) return renderPzStNetto();
    const l = pzKint();
    const nyitott = l.filter(pzKintNyitott).sort((a, b) => (pzKintLejart(b) - pzKintLejart(a)) || String(a.hat || '9').localeCompare(String(b.hat || '9')) || String(a.d || '').localeCompare(String(b.d || '')));
    const kesz = l.filter(x => !pzKintNyitott(x)).sort((a, b) => String(b.rend || b.d || '').localeCompare(String(a.rend || a.d || '')));
    const ossz = nyitott.reduce((a, x) => a + pzKintHatra(x), 0), lejart = nyitott.filter(pzKintLejart);
    const fok = new Set(nyitott.map(x => (x.n || '').trim().toLowerCase())).size;
    const kartya = x => {
        const i = l.indexOf(x), fiz = pzKintFiz(x), p = x.o ? Math.min(100, Math.round(fiz / x.o * 100)) : 0, lj = pzKintLejart(x);
        return `<div class="card pz-kv pz-kint${lj ? ' lejart' : ''}">
            <button type="button" class="pz-kv-fej" data-ktszerk="${i}">
                <span class="pz-kv-prio" style="--c:${lj ? '#b91c1c' : '#047857'};--b:${lj ? '#fee2e2' : '#d1fae5'}">${lj ? 'Lejárt · ' + esc(pzDatumSzoRov(x.hat)) : x.hat ? 'Határidő: ' + esc(pzDatumSzoRov(x.hat)) : 'Nincs határidő'}</span>
                <b>${esc(x.n || '—')}</b><span class="ar">${pzFt(pzKintHatra(x))} Ft</span>
                <em>${fiz ? `${pzFt(x.o)} Ft-ból ${pzFt(fiz)} Ft visszajött · ` : ''}${x.d ? 'adtad: ' + esc(pzDatumSzoRov(x.d)) : ''}${x.megj ? ' · ' + esc(x.megj) : ''}</em></button>
            ${fiz ? `<div class="pz-kv-cel"><span class="ma-csik"><i style="width:${p}%"></i></span></div>` : ''}
            <div class="pz-kv-gombok"><button type="button" class="btn" data-ktresz="${i}">Részlet jött</button>
                <button type="button" class="btn primary" data-ktmeg="${i}" style="background:#047857;color:#fff;border-color:#047857;">Megadta</button></div>
        </div>`;
    };
    host.innerHTML = pzNyilvSegHtml() + `
    <div class="card pz-kbar">
        <div><b style="font-size:14px;color:var(--navy);">Kintlévőségek</b>
             <div class="pz-sec-note" style="margin-top:3px;">Ki tartozik neked. A visszafizetéseket részletekben is vezetheted; a nyitott összeg a nettó vagyonodba is beszámít.</div></div>
        <div class="pz-kbar-jobb"><button class="btn primary" data-ktuj style="background:var(--blue);color:#fff;border-color:var(--blue);">+ Új kintlévőség</button></div>
    </div>
    <div class="pz-t-mfej"><div class="pz-a-hos"><span class="c">Neked tartoznak${fok ? ` · ${fok} fő` : ''}</span>
        <b>${pzFt(ossz)}<small> Ft</small></b>${lejart.length ? `<span class="s" style="color:#b91c1c;">ebből lejárt: ${pzFt(lejart.reduce((a, x) => a + pzKintHatra(x), 0))} Ft</span>` : ''}
        <button type="button" class="pz-a-hos-gomb" data-ktuj><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Új kintlévőség</button></div></div>
    ${nyitott.length ? `<div class="pz-kv-racs">${nyitott.map(kartya).join('')}</div>` : `<section class="card pz-sec"><div class="pz-ures">Senki sem tartozik neked. Ha kölcsönadsz valakinek, itt vezesd fel – így nem felejtődik el.</div></section>`}
    ${kesz.length ? `<section class="card pz-sec"><h4 class="pz-sec-title">Rendezve · ${kesz.length}</h4>${kesz.map(x => `<button type="button" class="pz-tm-sor pz-kv-kesz" data-ktszerk="${l.indexOf(x)}">${pzIk('ember', 'zold')}
        <span class="n"><b>${esc(x.n || '—')}</b><span>${x.rend ? 'rendezve: ' + esc(pzDatumSzoRov(x.rend)) : x.d ? esc(pzDatumSzoRov(x.d)) : ''}</span></span><span class="o">${pzFt(x.o || 0)} Ft</span></button>`).join('')}</section>` : ''}`;
    pzMobHokGorget(host.querySelector('.pz-nyilvseg'));
}
const pzTarcaOpciok = (sel, ures) => `<option value="">${ures}</option>` + pzTorzsGet().penztarca.map(w => `<option value="${esc(w.id)}"${sel === w.id ? ' selected' : ''}>${esc(w.n || '—')}</option>`).join('');
function pzKintModal(idx){
    const l = pzKint(), uj = idx == null, x = uj ? { n: '', o: 0, d: pzMaStr(), hat: '', megj: '', p: '', visz: [] } : JSON.parse(JSON.stringify(l[idx]));
    const nevek = [...new Set(l.map(y => (y.n || '').trim()).filter(Boolean))];
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    const viszHtml = () => (x.visz || []).length ? `<div class="pz-f-teljes"><span class="pz-f-cim">Visszafizetések</span>${x.visz.map((v, j) => `<div class="pz-kint-v"><span>${esc(pzDatumSzoRov(v.d || pzMaStr()))}</span><b>${pzFt(v.o)} Ft</b><button type="button" class="link" data-ktvdel="${j}" aria-label="Részlet törlése">×</button></div>`).join('')}</div>` : '';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:520px;">
        <div class="modal-head"><h3>${uj ? 'Új kintlévőség' : 'Kintlévőség'}</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body"><div class="pz-form2">
            <label class="pz-f-teljes">Ki tartozik neked?<input type="text" data-f="n" value="${esc(x.n)}" placeholder="pl. Kovács Péter" maxlength="60" list="pzKtNevek"><datalist id="pzKtNevek">${nevek.map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
            <label>Összeg (Ft)<input type="text" inputmode="numeric" data-f="o" value="${x.o ? esc(pzFt(x.o)) : ''}" placeholder="0"></label>
            <label>Mikor adtad?<input type="date" data-f="d" value="${esc(x.d || '')}"></label>
            <label>Határidő <i>(nem kötelező)</i><input type="date" data-f="hat" value="${esc(x.hat || '')}"></label>
            ${uj ? `<label>Melyik tárcából? <i>(levonja)</i><select data-f="p">${pzTarcaOpciok('', '— nem vonom le —')}</select></label>` : ''}
            <label class="pz-f-teljes">Megjegyzés<input type="text" data-f="megj" value="${esc(x.megj || '')}" placeholder="mire kellett, hogyan adja vissza" maxlength="120"></label>
            <div class="pz-f-teljes" data-ktvisz>${viszHtml()}</div>
        </div><div class="pz-hiba" id="pzKtH"></div></div>
        <div class="modal-foot">${!uj ? `<button class="btn" data-ktdel style="color:var(--red);margin-right:auto;">Törlés</button>${x.st === 'kesz' ? '<button class="btn" data-ktujra>Mégis nyitott</button>' : ''}` : ''}
            <button class="btn" data-pzx>Mégse</button><button class="btn primary" data-ktment style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return ov.remove();
        const vd = e.target.closest('[data-ktvdel]');
        if(vd){ x.visz.splice(+vd.dataset.ktvdel, 1); ov.querySelector('[data-ktvisz]').innerHTML = viszHtml(); return; }
        if(e.target.closest('[data-ktdel]')){ if(!confirm(`Törlöd: ${x.n} – ${pzFt(x.o)} Ft?`)) return; l.splice(idx, 1); pzSaveTorzs(); ov.remove(); renderPzKint(); return; }
        if(e.target.closest('[data-ktujra]')){ delete l[idx].st; delete l[idx].rend; pzSaveTorzs(); ov.remove(); renderPzKint(); return; }
        if(!e.target.closest('[data-ktment]')) return;
        const v = k => { const el = ov.querySelector(`[data-f="${k}"]`); return el ? el.value.trim() : ''; };
        const y = { ...x, n: v('n'), o: pzNum(v('o')) || 0, d: v('d'), hat: v('hat'), megj: v('megj') };
        if(!y.n){ ov.querySelector('#pzKtH').textContent = 'Írd be, ki tartozik.'; return; }
        if(!(y.o > 0)){ ov.querySelector('#pzKtH').textContent = 'Add meg az összeget.'; return; }
        if(!y.hat) delete y.hat;
        if(uj){ y.id = 'k' + Date.now().toString(36); if(v('p') && pzKintTarca(v('p'), -y.o)) y.p = v('p'); else delete y.p; l.push(y); }
        else { l[idx] = y; }
        // ha a visszafizetések elérik az összeget, rendezett; ha az összeget megemelted, újra nyitott
        if(pzKintHatra(y) <= 0){ y.st = 'kesz'; y.rend = y.rend || pzMaStr(); } else { delete y.st; delete y.rend; }
        pzSaveTorzs(); ov.remove(); renderPzKint();
    });
    setTimeout(() => ov.querySelector('[data-f="n"]').focus(), 30);
}
// Visszafizetés (részlet vagy a teljes hátralék); tárcát választva az egyenleg nő.
function pzKintFizModal(idx, teljes){
    const x = pzKint()[idx]; if(!x) return;
    const hatra = pzKintHatra(x);
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:440px;">
        <div class="modal-head"><h3>${teljes ? 'Megadta' : 'Részlet jött'} · ${esc(x.n)}</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body"><div class="pz-form2">
            <label>Összeg (Ft)<input type="text" inputmode="numeric" data-f="o" value="${esc(pzFt(hatra))}"></label>
            <label>Mikor?<input type="date" data-f="d" value="${pzMaStr()}"></label>
            <label class="pz-f-teljes">Hová érkezett? <i>(a tárca egyenlege nő)</i><select data-f="p">${pzTarcaOpciok(x.p || '', '— nem jóváírom —')}</select></label>
            <p class="pz-sec-note pz-f-teljes">Hátralék: <b>${pzFt(hatra)} Ft</b>${x.o !== hatra ? ` (${pzFt(x.o)} Ft-ból)` : ''}.</p>
        </div><div class="pz-hiba" id="pzKfH"></div></div>
        <div class="modal-foot"><button class="btn" data-pzx>Mégse</button><button class="btn primary" data-kfment style="background:#047857;color:#fff;border-color:#047857;">Rögzítés</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return ov.remove();
        if(!e.target.closest('[data-kfment]')) return;
        const v = k => ov.querySelector(`[data-f="${k}"]`).value.trim();
        const o = Math.min(hatra, pzNum(v('o')) || 0);
        if(!(o > 0)){ ov.querySelector('#pzKfH').textContent = 'Add meg, mennyit adott vissza.'; return; }
        const r = { d: v('d') || pzMaStr(), o };
        if(v('p') && pzKintTarca(v('p'), o)) r.p = v('p');
        x.visz = [...(x.visz || []), r];
        if(pzKintHatra(x) <= 0){ x.st = 'kesz'; x.rend = r.d; }
        pzSaveTorzs(); ov.remove(); renderPzKint();
    });
    setTimeout(() => { const i = ov.querySelector('[data-f="o"]'); i.focus(); i.select(); }, 30);
}
document.addEventListener('click', e => {
    if(!e.target.closest('#pzTorzs') || !(pzNyilv === 'kint' || (puStoa() && PZ_VAGYON_OLDAL.includes(pzNyilv)))) return;
    if(e.target.closest('[data-ktuj]')){ pzKintModal(null); return; }
    const sz = e.target.closest('[data-ktszerk]'); if(sz){ pzKintModal(+sz.dataset.ktszerk); return; }
    const r = e.target.closest('[data-ktresz]'); if(r){ pzKintFizModal(+r.dataset.ktresz, false); return; }
    const m = e.target.closest('[data-ktmeg]'); if(m){ pzKintFizModal(+m.dataset.ktmeg, true); return; }
});

/* ---- PÉNZTÁRCÁK ----
   Kártyás elrendezés, nem táblázat: ezekből kevés van, és az egyenleg az,
   amit meg akarsz pillantani – nem összehasonlítani oszlopok mentén.
   Az egyenleg a tételek rögzítésekor MAGÁTÓL mozdul (bevétel +, kiadás −),
   de kézzel is átírható, ha a valóság elcsúszna tőle. */
function pzTarcaKartyaHtml(w, i){
    const [, cim, ikon] = pzTarcaTip(w.tipus);
    const neg = (w.o || 0) < 0;
    return `<button type="button" class="pz-tarca" data-pztarca="${i}" title="Szerkesztés">
        ${pzTarcaLogo(w, 'pz-tarca-logo') || `<i class="pz-tarca-ikon">${pzSvg(w.ikon || ikon)}</i>`}
        <span class="nev">${esc(w.n || '—')}</span>
        <span class="tip">${esc(cim)} · ${esc(pzEgySzo(w))}</span>
        <b class="${neg ? 'pz-down' : 'pz-up'}">${neg ? '−' : '+'}${pzFt(Math.abs(w.o || 0))} Ft</b>
    </button>`;
}
// ===== Egyenleg-egyeztetés (korrekció) =====
// A tárca egyenlege a tételekből mozdul; ha elcsúszott a valóságtól (elfelejtett
// tétel, banki díj, kerekítés), itt igazítható. A korrekció NEM tétel – a költés-
// statisztikába nem számít –, hanem a tárca előzményébe kerül: w.korr = [{ d, regi, uj }],
// w.egy = az utolsó egyeztetés ideje. Ha a különbség egy elfelejtett kiadás / bevétel,
// tételként is rögzíthető – akkor a tétel maga hozza helyre az egyenleget.
const PZ_EGY_NAP = 30;
const pzKorrDatum = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}. ${PZ_HO_ROV[d.getMonth()]} ${d.getDate()}.`; };
function pzEgySzo(w){
    if(!w || !w.egy) return 'még nem egyeztetted';
    const n = Math.floor((Date.now() - new Date(w.egy).getTime()) / 864e5);
    return n <= 0 ? 'ma egyeztetve' : n === 1 ? 'tegnap egyeztetve' : `${n} napja egyeztetve`;
}
const pzEgyRegi = () => pzTorzsGet().penztarca.some(w => !w.egy || Date.now() - new Date(w.egy).getTime() > PZ_EGY_NAP * 864e5);
function pzKorrNaplo(w, regi, uj){
    const most = new Date().toISOString();
    w.korr = [...(w.korr || []), { d: most, regi, uj }].slice(-40);
    w.egy = most;
}
function pzEgyeztetModal(){
    const lista = pzTorzsGet().penztarca; if(!lista.length) return;
    const ert = {};                                           // tárca-id → beírt valós egyenleg (szám) vagy undefined
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    const kul = w => ert[w.id] == null ? null : ert[w.id] - (w.o || 0);
    const rajz = () => {
        const fo = ov.querySelector('.modal-body'), gorg = fo ? fo.scrollTop : 0;
        const db = lista.filter(w => kul(w)).length, ossz = lista.reduce((s, w) => s + (kul(w) || 0), 0);
        ov.innerHTML = `<div class="modal pz-modal" style="max-width:560px;">
            <div class="modal-head"><h3>Egyenlegek egyeztetése</h3><button class="modal-x" data-pzx>&times;</button></div>
            <div class="modal-body">
                <p class="pz-sec-note" style="margin:0 0 12px;">Nézd meg a bankodban / pénztárcádban, mennyi van <b>most</b> az egyes helyeken, és írd be. Ahol eltér, a különbség korrekcióként igazodik – a költéseidbe nem számít bele.</p>
                ${lista.map(w => { const k = kul(w);
                    return `<div class="pz-egy-sor">
                        <span class="pz-egy-ik">${pzSvg(w.ikon || pzTarcaTip(w.tipus)[2])}</span>
                        <span class="pz-egy-t"><b>${esc(w.n)}</b><em>Az app szerint: ${(w.o || 0) < 0 ? '−' : ''}${pzFt(Math.abs(w.o || 0))} Ft · ${esc(pzEgySzo(w))}</em></span>
                        <input type="text" inputmode="numeric" data-pzegyw="${esc(w.id)}" value="${ert[w.id] != null ? esc(pzFt(ert[w.id])) : ''}" placeholder="${esc(pzFt(w.o || 0))}" aria-label="${esc(w.n)} valós egyenlege">
                        ${k == null ? '<button type="button" class="pz-egy-ok" data-pzegyok="' + esc(w.id) + '" title="Egyezik">✓ egyezik</button>'
                          : k === 0 ? '<span class="pz-egy-kul nulla">✓ egyezik</span>'
                          : `<span class="pz-egy-kul ${k > 0 ? 'pz-up' : 'pz-down'}">${k > 0 ? '+' : '−'}${pzFt(Math.abs(k))} Ft</span>
                             <button type="button" class="pz-egy-tetel" data-pzegytetel="${esc(w.id)}">Elfelejtett ${k < 0 ? 'kiadás' : 'bevétel'}? Rögzítsd tételként ›</button>`}
                    </div>`; }).join('')}
                ${db ? `<div class="pz-egy-ossz">${db} tárcánál korrekció · összesen <b class="${ossz >= 0 ? 'pz-up' : 'pz-down'}">${ossz >= 0 ? '+' : '−'}${pzFt(Math.abs(ossz))} Ft</b></div>` : ''}
            </div>
            <div class="modal-foot"><button class="btn" data-pzx>Mégse</button>
                <button class="btn primary" data-pzegyment style="background:var(--blue);color:#fff;border-color:var(--blue);">${db ? 'Korrekció mentése' : 'Kész'}</button></div></div>`;
        const ujfo = ov.querySelector('.modal-body'); if(ujfo) ujfo.scrollTop = gorg;
    };
    rajz(); document.body.appendChild(ov);
    const zar = () => ov.remove();
    ov.addEventListener('input', e => {
        const i = e.target.closest('[data-pzegyw]'); if(!i) return;
        const v = i.value.trim(); ert[i.dataset.pzegyw] = v === '' || v === '-' || v === '−' ? undefined : (pzNum(v.replace(/−/g, '-')) || 0);
        // csak a különbség-cellát frissítjük, hogy a beírás közben ne ugorjon a kurzor
        clearTimeout(ov._t); ov._t = setTimeout(() => { const id = i.dataset.pzegyw, pos = i.selectionStart; rajz(); const ni = ov.querySelector(`[data-pzegyw="${id}"]`); if(ni){ ni.focus(); try { ni.setSelectionRange(pos, pos); } catch(_){} } }, 450);
    });
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        const ok = e.target.closest('[data-pzegyok]'); if(ok){ const w = lista.find(y => y.id === ok.dataset.pzegyok); if(w){ ert[w.id] = w.o || 0; rajz(); } return; }
        const tt = e.target.closest('[data-pzegytetel]');
        if(tt){ const w = lista.find(y => y.id === tt.dataset.pzegytetel), k = w && kul(w); if(!k) return;
            zar(); pzTHo = pzMaHo(); pzTetelModal(null, { t: k < 0 ? 'ki' : 'bev', o: Math.abs(k), p: w.id }); return; }
        if(e.target.closest('[data-pzegyment]')){
            const most = new Date().toISOString(); let valt = false;
            for(const w of lista){ if(ert[w.id] == null) continue; valt = true;
                if(ert[w.id] !== (w.o || 0)){ pzKorrNaplo(w, w.o || 0, ert[w.id]); w.o = ert[w.id]; } else w.egy = most; }
            if(valt){ pzSaveTorzs(); renderPzView(); }
            zar();
        }
    });
    setTimeout(() => { const i = ov.querySelector('[data-pzegyw]'); if(i && pzFinom()) i.focus(); }, 30);
}
function renderPzTarcak(){
    const host = document.getElementById('pzTorzs'); if(!host) return;
    if(puStoa()) return renderPzTarcaOldal();
    const lista = pzTorzsGet().penztarca;
    host.innerHTML = pzNyilvSegHtml() + `
    <div class="card pz-kbar">
        <div><b style="font-size:14px;color:var(--navy);">Pénztárcák</b>
             <div class="pz-sec-note" style="margin-top:3px;">Ahol a pénz fizikailag van. A tranzakciók rögzítésekor az egyenleg magától mozdul.</div></div>
    </div>
    <div class="pz-t-mfej"><div class="pz-a-hos"><span class="c">Összesen a tárcákban</span>
        <b>${pzTarcaOssz() < 0 ? '−' : ''}${pzFt(Math.abs(pzTarcaOssz()))}<small> Ft</small></b>
        <span class="pz-egy-gombok"><button type="button" class="pz-a-hos-gomb" id="pzTarcaUj3">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'}Új tárca</button>
        ${lista.length ? `<button type="button" class="pz-a-hos-gomb" data-pzegyeztet>${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'}Egyenlegek egyeztetése</button>` : ''}</span></div>
        ${lista.length ? `<div class="pz-t-keret"><button type="button" class="pz-t-nyil" data-sornyil="-1" aria-label="Előző tárca">‹</button><div class="pz-a-szamla-sor pz-t-kartyak">${lista.map((w, i) => `
            <button type="button" class="pz-a-szamla" data-pztarca="${i}" title="${esc(w.n)} – szerkesztés" style="--k:${['#2563eb','#0f766e','#7c3aed','#b45309','#be185d','#15803d'][i % 6]}">
                <span class="f"><i>${pzSvg(w.ikon || pzTarcaTip(w.tipus)[2])}</i><em>${esc(pzTarcaTip(w.tipus)[1])}</em></span>
                <span class="n">${esc(w.n)}</span><b>${(w.o || 0) < 0 ? '−' : ''}${pzFt(Math.abs(w.o || 0))} Ft</b><em class="st-egy">${esc(pzEgySzo(w))}</em></button>`).join('')}</div><button type="button" class="pz-t-nyil" data-sornyil="1" aria-label="Következő tárca">›</button></div>` : ''}</div>
    <div class="pz-tarcak">
        ${lista.map(pzTarcaKartyaHtml).join('')}
        <button type="button" class="pz-tarca pz-tarca-uj" id="pzTarcaUj2">+ Új pénztárca hozzáadása</button>
    </div>
    ${lista.length ? `<div class="pz-tarca-ossz">Összesen a tárcákban: <b>${pzFt(pzTarcaOssz())} Ft</b></div>` : ''}`;
    pzMobHokGorget(host.querySelector('.pz-nyilvseg'));
    if(window.stoaAktiv && window.stoaAktiv() && lista.length){
        // gombpár a kártyák alá; figyelmeztetés, ha egy tárca mínuszban van vagy 14+ napja nincs egyeztetve
        const g = host.querySelector('.pz-t-mfej .pz-egy-gombok'), k = host.querySelector('.pz-t-keret');
        if(g && k){ g.classList.add('st-gombpar'); k.after(g); const e = g.querySelector('[data-pzegyeztet]'); if(e) e.lastChild.textContent = 'Egyeztetés'; }
        const regi = w => !w.egy || Date.now() - new Date(w.egy).getTime() > 14 * 864e5;
        const baj = lista.filter(w => (w.o || 0) < 0 || regi(w));
        if(baj.length && g){ const w = baj[0], n = w.egy ? Math.floor((Date.now() - new Date(w.egy).getTime()) / 864e5) : null;
            g.insertAdjacentHTML('afterend', `<div class="st-jelzes st-tarca-figy"><span>${esc(w.n)} ${regi(w) ? (n == null ? 'még nincs egyeztetve' : `${n} napja nincs egyeztetve`) : ''}${(w.o || 0) < 0 ? (regi(w) ? ', és mínuszban van' : 'mínuszban van') : ''}.${baj.length > 1 ? ` (+${baj.length - 1} további tárca)` : ''}</span></div>`); }
    }
}
function pzTarcaModal(idx){
    const lista = pzTorzsGet().penztarca;
    const x = idx != null ? lista[idx] : { tipus:'bank' };
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:520px;">
        <div class="modal-head"><h3>${idx!=null?'Pénztárca szerkesztése':'Új pénztárca'}</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body">
            <div class="pz-cimke">Típus</div>
            <div class="pz-racs" id="pzTaRacs" style="max-height:none;"></div>
            <div class="pz-form2">
                <label>Név<input type="text" data-f="n" value="${esc(x.n||'')}" placeholder="Pl. Revolut"></label>
                <div class="pz-f-teljes"><span class="pz-f-cim">Ikon</span><div id="pzTaIkon"></div><input type="hidden" data-f="ikon" value="${esc(x.ikon||'')}"></div>
                <label>Egyenleg (Ft)<input type="text" inputmode="numeric" data-f="o" value="${x.o!=null?esc(pzFt(x.o)):''}" placeholder="0"></label>
            </div>
            ${idx != null ? `<p class="pz-sec-note" style="margin-top:8px;">Ha az egyenleget átírod, az korrekcióként kerül a tárca előzményébe – a költésekbe nem számít bele. Állapot: ${esc(pzEgySzo(x))}.</p>
                ${(x.korr || []).length ? `<div class="pz-korr-lista"><b>Korrekciók</b>${x.korr.slice().reverse().slice(0, 6).map(k => `<div><span>${esc(pzKorrDatum(k.d))}</span><em class="${k.uj - k.regi >= 0 ? 'pz-up' : 'pz-down'}">${k.uj - k.regi >= 0 ? '+' : '−'}${pzFt(Math.abs(k.uj - k.regi))} Ft</em><i>${pzFt(k.regi)} → ${pzFt(k.uj)} Ft</i></div>`).join('')}</div>` : ''}` : ''}
            <div class="pz-hiba" id="pzTaHiba"></div>
        </div>
        <div class="modal-foot">
            ${idx!=null?`<button class="btn" id="pzTaDel" style="color:var(--red);margin-right:auto;">Törlés</button>`:''}
            <button class="btn" data-pzx>Mégse</button>
            <button class="btn primary" id="pzTaMent" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button>
        </div>
    </div>`;
    document.body.appendChild(ov);
    let tipus = x.tipus || 'bank';
    const rajz = () => {
        ov.querySelector('#pzTaRacs').innerHTML = PZ_TARCA_TIP.map(([v,l,ik]) => `
            <button type="button" class="pz-kart${tipus===v?' on':''}" data-pztatip="${v}">
                ${pzIk(ik, 'szurke')}<span>${esc(l)}</span>
            </button>`).join('');
        // Amíg nem választott saját ikont, a típus ikonja látszik kijelölve.
        ov.querySelector('#pzTaIkon').innerHTML = pzIkonRacsHtml(ov.querySelector('[data-f="ikon"]').value || pzTarcaTip(tipus)[2], 'szurke');
    };
    rajz();
    const zar = () => ov.remove();
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        const tt = e.target.closest('[data-pztatip]');
        if(tt){ tipus = tt.dataset.pztatip; rajz(); return; }
        const ik = e.target.closest('[data-pzikon]');
        if(ik){ ov.querySelector('[data-f="ikon"]').value = ik.dataset.pzikon; rajz(); }
    });
    const del = ov.querySelector('#pzTaDel');
    if(del) del.addEventListener('click', () => {
        if(!confirm('Biztosan törlöd ezt a pénztárcát?\n\nA hozzá rögzített tételek megmaradnak, csak a tárca-hozzárendelésük szűnik meg.')) return;
        lista.splice(idx,1); pzSaveTorzs(); zar(); renderPzView();
    });
    const ment = () => {
        const ert = k => ov.querySelector(`[data-f="${k}"]`).value.trim();
        if(!ert('n')){ ov.querySelector('#pzTaHiba').textContent = 'A név nem lehet üres.'; return; }
        const uj = { ...(idx != null ? x : {}), id: x.id || ('w' + Date.now().toString(36) + Math.random().toString(36).slice(2,5)),
                     n: ert('n'), tipus, ikon: ert('ikon'), o: pzNum(ert('o')) || 0 };
        // A meglévő tárca egyenlegének átírása korrekció: naplózzuk, mennyiről mennyire.
        if(idx != null && (x.o || 0) !== uj.o) pzKorrNaplo(uj, x.o || 0, uj.o);
        if(idx != null) lista[idx] = uj; else lista.push({ ...uj, egy: new Date().toISOString() });
        pzSaveTorzs(); zar(); renderPzView();
    };
    ov.querySelector('#pzTaMent').addEventListener('click', ment);
    ov.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); ment(); } });
    setTimeout(() => ov.querySelector('[data-f="n"]').focus(), 30);
}

// ---- Stoa: Vagyon = tárcák + vagyonelemek + kintlévőségek + tartozások egy oldalon ----
const PZ_VAGYON_OLDAL = ['vagyon', 'hitel', 'tarca', 'kint'];       // ezek a nyilvántartások mind itt látszanak
const puStoa = () => !!(window.stoaAktiv && window.stoaAktiv());
// A célok és a hozzájuk kötött kívánságok nem külön menüpontok: az Áttekintés célok kártyájáról nyílnak.
const PU_CEL_OLDAL = ['cel', 'kivan'];
function puCelFej(host){
    if(!puStoa() || !PU_CEL_OLDAL.includes(pzNyilv)) return;
    const n = pzKivan().length, d = document.createElement('div'); d.className = 'pu pu-vissza';
    d.innerHTML = `<button type="button" class="pu-l" data-pzview="${pzNyilv === 'cel' ? 'attek' : 'cel'}">‹ ${pzNyilv === 'cel' ? 'Áttekintés' : 'Megtakarítási célok'}</button>`
        + (pzNyilv === 'cel' && n ? `<button type="button" class="pu-l" data-pzview="kivan">Kívánságlista · ${n}</button>` : '');
    host.prepend(d);
}
const puFt = n => (n < 0 ? '−' : '') + pzFt(Math.abs(Math.round(n))) + ' Ft';
const puIk = (ik, o = '') => `<i class="pu-ik ${o}">${pzSvg(ik)}</i>`;
const puNyil = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
function renderPzStNetto(){
    const host = document.getElementById('pzTorzs'); if(!host) return;
    const t = pzTorzsGet(), vagy = t.vagyon || [], hit = t.hitel || [], tarcak = t.penztarca || [], kint = pzKint();
    const tarca = pzTarcaOssz(), kintO = pzKintOssz(), eszk = pzEszkoz(), tart = pzTartozas(), netto = pzNetto();
    pzNettoPillanat(eszk, tart, netto);
    // Arány-sáv: az azonos típusú vagyonelemek együtt; a 12% alatti részek neve a sáv fölé kerül.
    const tip = new Map();
    for(const x of vagy) if((x.o || 0) > 0){ const k = x.tipus || 'egyeb', e = tip.get(k) || { v: 0, n: [] }; e.v += x.o; e.n.push(x.n || '—'); tip.set(k, e); }
    const SZ = { tarca: 'k1', befektetes: 'k2', ingatlan: 'k0', keszpenz: 'k4', egyeb: 'k5', kint: 'k3' };
    const szel = [...tip].map(([k, e]) => ({ n: e.n.length === 1 ? e.n[0] : (PZ_VAGYON_TIP.find(x => x[0] === k) || [, 'Egyéb'])[1], v: e.v, c: SZ[k] || 'k5' }))
        .concat([{ n: 'Tárcák', v: tarca, c: SZ.tarca }, { n: 'Kintlévőségek', v: kintO, c: SZ.kint }]).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    const ossz = szel.reduce((a, x) => a + x.v, 0) || 1, pc = v => Math.round(v / ossz * 100), kicsi = szel.filter(x => x.v / ossz < .12);
    const valt = x => { if(!x.elozo) return ''; const p = Math.round((x.o - x.elozo) / Math.abs(x.elozo) * 1000) / 10; return ` · ${p >= 0 ? '+' : '−'}${String(Math.abs(p)).replace('.', ',')}%`; };
    const regi = w => !w.egy || Date.now() - new Date(w.egy).getTime() > PZ_EGY_NAP * 864e5;
    const nyitott = kint.filter(pzKintNyitott).sort((a, b) => (pzKintLejart(b) - pzKintLejart(a)) || String(a.hat || '9').localeCompare(String(b.hat || '9')));
    const kesz = kint.filter(x => !pzKintNyitott(x)).sort((a, b) => String(b.rend || b.d || '').localeCompare(String(a.rend || a.d || '')));
    const sor = (attr, ik, o, n, al, v, vo = '') => `<button type="button" class="pu-sor" ${attr}>${puIk(ik, o)}<span class="n"><b>${esc(n || '—')}</b><em>${al}</em></span><b class="o ${vo}">${v}</b></button>`;
    const lab = (v, o = '') => `<div class="pu-lab"><span>Összesen</span><b class="${o}">${v}</b></div>`;
    host.innerHTML = `<div class="pu">
        <section class="pu-k pu-merleg">
            <div><span class="pu-c">Nettó vagyon</span><b class="pu-nagy">${puFt(netto)}</b><span class="pu-al">${puFt(eszk)} eszköz − ${puFt(tart)} tartozás</span></div>
            ${szel.length ? `<div class="pu-arany">
                <div class="pu-arany-f"><b>Amid van</b>${kicsi.map(x => `<span><i class="${x.c}"></i>${esc(x.n)}, ${pc(x.v) || '<1'}%</span>`).join('')}</div>
                <div class="pu-savok">${szel.map(x => `<div class="${x.c}${x.v / ossz < .12 ? ' kicsi' : ''}" style="flex-grow:${x.v}" title="${esc(x.n)}: ${puFt(x.v)}">${x.v / ossz < .12 ? '' : `<b>${esc(x.n)}</b><span>${pc(x.v)}%</span>`}</div>`).join('')}</div>
                ${tart > 0 && netto > 0 ? `<div class="pu-savok also"><div class="tied" style="flex-grow:${netto}"><b>Ennyi a tiéd</b></div><div class="hitel" style="flex-grow:${tart}" title="Tartozás: ${puFt(tart)}"><b>${esc(hit.length === 1 ? hit[0].n || 'Tartozás' : 'Tartozás')}</b></div></div>` : ''}
            </div>` : ''}
        </section>
        ${pzVgGrafHtml()}
        <section class="pu-k">
            <div class="pu-fej"><h3>Tárcák <span>${puFt(tarca)}</span></h3><span class="g">${tarcak.length ? '<button type="button" class="pu-l" data-pzegyeztet>Egyenlegek egyeztetése</button>' : ''}<button type="button" class="pu-l" id="pzTarcaUj2">+ Tárca</button></span></div>
            ${tarcak.length ? `<div class="pu-tarcak">${tarcak.map((w, i) => `<div class="pu-t">
                <div class="f">${pzTarcaLogo(w, 'pu-tlogo') || puIk(w.ikon || pzTarcaTip(w.tipus)[2])}<span><b>${esc(w.n || '—')}</b><em>${esc(pzTarcaTip(w.tipus)[1])}</em></span></div>
                <div><b class="v${(w.o || 0) < 0 ? ' pu-rossz' : ''}">${puFt(w.o || 0)}</b><em class="${regi(w) ? 'pu-figy' : ''}">${esc(pzEgySzo(w))}</em></div>
                <div class="g"><button type="button" class="pu-l" data-putetel="${esc(w.id)}">Tételek</button><button type="button" class="pu-l" data-pztarca="${i}">Szerkesztés</button></div></div>`).join('')}</div>`
            : '<p class="pu-ures">Még nincs tárcád. Vedd fel a bankszámládat vagy a készpénzt, és az egyenleg a tételekből magától mozog.</p>'}
        </section>
        <div class="pu-harom">
            <section class="pu-k"><div class="pu-fej"><h3>Vagyonelemek</h3><button type="button" class="pu-l" data-pzstnuj="vagyon">+ Vagyonelem</button></div>
                ${vagy.length ? vagy.map((x, i) => sor(`data-pzstnel="vagyon|${i}"`, { befektetes: 'grafikon', keszpenz: 'penz', ingatlan: 'otthon' }[x.tipus] || 'doboz', '', x.n, esc((PZ_VAGYON_TIP.find(y => y[0] === x.tipus) || [, 'Egyéb'])[1]) + valt(x), puFt(x.o || 0))).join('') + lab(puFt(vagy.reduce((a, x) => a + (x.o || 0), 0)))
                : '<p class="pu-ures">Befektetés, ingatlan, autó: ami nem tárcában van.</p>'}</section>
            <section class="pu-k"><div class="pu-fej"><h3>Kintlévőségek</h3><button type="button" class="pu-l" data-ktuj>+ Kintlévőség</button></div>
                ${nyitott.length ? nyitott.map(x => { const i = kint.indexOf(x), fiz = pzKintFiz(x), lj = pzKintLejart(x);
                    const al = [lj ? `<span class="pu-rossz">Lejárt: ${esc(pzDatumSzoRov(x.hat))}</span>` : x.hat ? `Határidő: ${esc(pzDatumSzoRov(x.hat))}` : '', fiz ? `${puFt(fiz)} megjött` : ''].filter(Boolean).join(' · ') || (x.d ? `Adtad: ${esc(pzDatumSzoRov(x.d))}` : 'Nincs határidő');
                    return sor(`data-ktszerk="${i}"`, 'ember', 'kint', x.n, al, puFt(pzKintHatra(x))) + `<div class="pu-kg"><button type="button" class="pu-l" data-ktresz="${i}">Részlet jött</button><button type="button" class="pu-l" data-ktmeg="${i}">Megadta</button></div>`; }).join('') + lab(puFt(kintO))
                : '<p class="pu-ures">Senki sem tartozik neked. Ha kölcsönadsz, itt vezesd fel.</p>'}
                ${kesz.length ? `<details class="pu-kesz"><summary>Rendezve · ${kesz.length}</summary>${kesz.map(x => sor(`data-ktszerk="${kint.indexOf(x)}"`, 'ember', 'halk', x.n, x.rend ? 'Rendezve: ' + esc(pzDatumSzoRov(x.rend)) : '', puFt(x.o || 0))).join('')}</details>` : ''}</section>
            <section class="pu-k"><div class="pu-fej"><h3>Tartozások</h3><button type="button" class="pu-l" data-pzstnuj="hitel">+ Tartozás</button></div>
                ${hit.length ? hit.map((x, i) => sor(`data-pzstnel="hitel|${i}"`, 'bank', 'rossz', x.n, x.torleszto ? `havi ${puFt(x.torleszto)}` : 'Fennálló tőke', '−' + puFt(x.o || 0), 'pu-rossz')).join('') + lab('−' + puFt(tart), 'pu-rossz')
                : '<p class="pu-ures">Nincs tartozásod.</p>'}</section>
        </div>
    </div>`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('[data-puugras]')) return;
    const k = document.getElementById('puKeretek'); if(k) k.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start' });
});
document.addEventListener('click', e => {
    const b = e.target.closest('[data-putetel]'); if(!b) return;
    pzNTarca = b.dataset.putetel; pzView = 'naplo'; renderPzView();
});
document.addEventListener('click', e => {
    const u = e.target.closest('[data-pzstnuj]');
    if(u){ pzNyilv = u.dataset.pzstnuj; pzTorzsModal(null); return; }
    const el = e.target.closest('[data-pzstnel]');
    if(el){ const [k, i] = el.dataset.pzstnel.split('|'); pzNyilv = k; pzTorzsModal(+i); }
});
function puElofizKartyak(host, lista){
    const regi = host.querySelector(':scope > section.card.pz-sec'); if(!regi) return;
    const ho = pzMaHo(), nap = new Date().getDate(), hoSz = +ho.slice(5, 7), hitel = pzTorzsGet().hitel || [];
    if(!pzTranz[ho]) pzLoadTranz(ho).then(() => { if(pzView === 'nyilv' && pzNyilv === 'elofiz' && pzTranz[ho]) renderPzTorzs(); });
    const all = x => { if(x.ev && (x.evho || 1) !== hoSz) return [`évente, ${PZ_HO_ROV[(x.evho || 1) - 1]} ${x.nap}.`, ''];
        if(pzTranz[ho] && pzFixMegvan(x, ho)) return [`${x.nap}. · ebben a hónapban rögzítve`, ''];
        return x.nap < nap ? [`${x.nap}. · ebben a hónapban még nincs rögzítve`, 'pu-figy'] : [`${x.nap}. · ${pzHatraSzo(pzHatra(x.nap))}`, '']; };
    const sorok = lista.map((x, i) => ({ n: x.n, o: x.o || 0, nap: x.nap || 1, tip: 'elofiz', k: x.k || '', ev: pzElofizEves(x), evho: x.evho, ik: pzElofizIkon(x), havi: pzElofizHaviResz(x), fix: pzElofizFajta(x) === 'fix', attr: `data-pztorzsi="${i}"` }))
        .concat(hitel.filter(x => x.torleszto).map(x => ({ n: x.n, o: x.torleszto, nap: x.nap || 1, tip: 'hitel', k: 'Hitel', ik: 'bank', havi: x.torleszto, fix: true, attr: 'data-pzview="vagyon"' })));
    const kartya = (cim, uj, l, ures) => `<section class="pu-k"><div class="pu-fej"><h3>${cim}</h3><button type="button" class="pu-l" data-pzrendsz="${uj}">Kijelölés</button></div>
        ${l.length ? l.sort((a, b) => a.nap - b.nap).map(x => { const [al, c] = all(x); return `<button type="button" class="pu-sor" ${x.attr}>${pzNevLogo(x.n, 'pu-tlogo') || puIk(x.ik)}<span class="n"><b>${esc(pzNevRovid(x.n) || '—')}</b><em class="${c}">${al}</em></span><b class="o">${puFt(x.o)}${x.ev ? ' / év' : ''}</b></button>`; }).join('')
            + `<div class="pu-lab"><span>Havonta</span><b>${puFt(l.reduce((a, x) => a + x.havi, 0))}</b></div>` : `<p class="pu-ures">${ures}</p>`}</section>`;
    const uj = document.createElement('div'); uj.className = 'pu';
    uj.innerHTML = `<div class="pu-harom">${kartya('Fix kiadások', 'fix', sorok.filter(x => x.fix), 'Például lakbér, biztosítás, bérlet, törlesztő.')}${kartya('Előfizetések', 'elofiz', sorok.filter(x => !x.fix), 'Például Spotify, iCloud, telefon.')}</div>`;
    regi.replaceWith(uj);
}
function renderPzTorzs(){
    if(window.stoaAktiv && window.stoaAktiv() && PZ_VAGYON_OLDAL.includes(pzNyilv)) return renderPzStNetto();
    const host = document.getElementById('pzTorzs'); if(!host) return;
    const d = PZ_TORZS_DEF[pzNyilv]; if(!d) return;
    const lista = pzTorzsGet()[pzNyilv] || [];
    host.innerHTML = pzNyilvSegHtml() + `
    <div class="card pz-kbar">
        <div><b style="font-size:14px;color:var(--navy);">${d.cim}</b>
             <div class="pz-sec-note" style="margin-top:3px;">${d.leiras}</div></div>
        <div class="pz-kbar-jobb">
            ${pzNyilv === 'elofiz' ? '<button class="btn primary" data-pzrendsz style="background:var(--blue);color:#fff;border-color:var(--blue);">✓ Tételek kijelölése</button>'
                : `<button class="btn primary" data-pztorzsuj style="background:var(--blue);color:#fff;border-color:var(--blue);">+ Új ${d.egy}</button>`}
        </div>
    </div>
    <div class="pz-t-mfej"><div class="pz-a-hos"><span class="c">${esc(d.osszCim.replace(/\s*\(.*\)$/, ''))}${lista.length ? ` · ${lista.length} ${esc(d.egy)}` : ''}</span>
        <b>${pzFt(d.ossz(lista))}<small> Ft</small></b>${d.hosAl ? `<span class="s">${d.hosAl(lista)}</span>` : ''}
        <span class="pz-egy-gombok">${pzNyilv === 'elofiz' ? '<button type="button" class="pz-a-hos-gomb" data-pzrendsz><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>Tételek kijelölése</button>'
            : `<button type="button" class="pz-a-hos-gomb" id="pzTorzsUj"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Új ${esc(d.egy)}</button>`}</span></div></div>
    ${pzNyilv === 'vagyon' ? (pzNettoPillanat(pzEszkoz(), pzTartozas(), pzNetto()), pzVgGrafHtml()) : ''}
    ${pzNyilv === 'cel' && lista.length ? pzCelKartyakHtml(lista) + `<div class="pz-cel-ossz"><span>${esc(d.osszCim)}</span><b>${pzFt(d.ossz(lista))} Ft</b></div>` : ''}
    ${pzNyilv === 'cel' && lista.length ? '' : lista.length ? `<section class="card pz-sec"><div class="pz-grid-wrap"><table class="pz-tab pz-tetel pz-torzs-tab">
        <thead><tr>${d.oszlop.map((o,i)=>`<th class="${i?'':'l'}">${esc(o)}</th>`).join('')}<th></th></tr></thead>
        <tbody>${lista.map((x,i)=>`<tr data-pztorzsi="${i}">
            ${d.sor(x).map((c,j)=>`<td class="${j?'':'l'}">${j?c:`<span class="pz-katcell">${d.ikon ? d.ikon(x) : ''}${esc(String(c||'—'))}</span>`}</td>`).join('')}
            <td class="r"><button class="pz-torol" data-pztorzsdel="${i}" title="Törlés">×</button></td>
        </tr>`).join('')}</tbody>
        <tfoot><tr><td class="l">${esc(d.osszCim)}</td>
            <td colspan="${d.oszlop.length}" class="r"><b>${pzFt(d.ossz(lista))} Ft</b></td></tr></tfoot>
    </table></div>
    <div class="pz-torzs-m">${lista.map((x, i) => { const c = d.sor(x);
        return `<button type="button" class="pz-tm-sor" data-pztorzsi="${i}">${d.ikon ? d.ikon(x) : ''}
            <span class="n"><b>${esc(String(c[0] || '—'))}</b><span>${c.filter((v, j) => j && j !== d.mob && v !== '—' && v !== esc('—')).join(' · ')}</span></span>
            <span class="o">${c[d.mob]}</span></button>`; }).join('')}
        <div class="pz-tm-ossz"><span>${esc(d.osszCim)}</span><b>${pzFt(d.ossz(lista))} Ft</b></div></div></section>`
    : `<section class="card pz-sec"><div class="pz-ures">Még nincs ${esc(d.egy)}. Kezdd a <b>+ Új ${esc(d.egy)}</b> gombbal.</div></section>`}`;
    pzMobHokGorget(host.querySelector('.pz-nyilvseg'));
    if(pzNyilv === 'elofiz' && puStoa()) puElofizKartyak(host, lista);
    if(pzNyilv === 'elofiz') pzEloJavitEgyszer();
    puCelFej(host);
    if(pzNyilv === 'elofiz' && lista.length && window.stoaAktiv && window.stoaAktiv()){
        // megoszlás-csík: a legnagyobb havi tételek színes szakaszokként
        const SZ = ['var(--oc-tx)', 'var(--oc-ac7)', 'var(--oc-ac2-8)', 'var(--oc-ac2)', 'var(--oc-ac4)', 'var(--oc-n3)'];
        const h = lista.map(x => pzElofizHaviResz(x)).sort((a, b) => b - a);
        const hos = host.querySelector('.pz-t-mfej .pz-a-hos');
        if(hos) hos.insertAdjacentHTML('beforeend', `<span class="st-pz-csik" aria-hidden="true">${h.map((v, i) => `<i style="flex:${Math.max(1, v)};background:${SZ[Math.min(i, SZ.length - 1)]}"></i>`).join('')}</span>`);
        const hs = host.querySelector('.pz-t-mfej .pz-a-hos'); if(hs) hs.style.width = '100%';
        const g = host.querySelector('.pz-t-mfej .pz-egy-gombok'); if(g){ g.classList.add('st-gombpar', 'st-ef'); host.appendChild(g); }
    }
}

// Az előfizetéshez kötött tételek átírása régi azonosítóról az újra (az elmúlt 24 hónap és a következő).
async function pzEloAtnevez(regi, uj){
    const ma = pzMaHo(), hok = []; for(let i = -1; i < 24; i++) hok.push(pzHoLep(ma, -i));
    await Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null)));
    const elo = `fix_elofiz_${regi}_`, erint = new Set(), nevek = new Set();
    for(const [h, l] of Object.entries(pzTranz)) for(const t of l || []){
        if(t.elo === regi){ t.elo = uj; erint.add(h); if(t.m) nevek.add(pzNevTiszta(t.m).slice(0, 60)); }
        if(String(t.id).startsWith(elo) && /^\d{4}-\d{2}$/.test(String(t.id).slice(elo.length))){
            const ujId = `fix_elofiz_${uj}_${String(t.id).slice(elo.length)}`; if(pzReszletId === t.id) pzReszletId = ujId; t.id = ujId; erint.add(h); }
    }
    for(const h of erint){ pzSaveTranz(h); pzSyncTervezo(h); }
    return [...nevek];     // a kötött tételek kereskedőnevei: álnévként megjegyezzük
}
function pzTorzsModal(idx, alap){
    const d = PZ_TORZS_DEF[pzNyilv];
    const lista = pzTorzsGet()[pzNyilv];
    const x = idx != null ? lista[idx] : { ...(alap || {}) };
    // a Hónap nézetből nyitva a Hónap rajzolódik újra, egyébként a Nyilvántartás
    const utana = () => pzView === 'nyilv' ? renderPzTorzs() : renderPzView();
    // Vagyonelem: értéktörténet (x.hist = [{ d, o }]) és az előző havi érték ajánlása
    const tortenet = d.mezok.some(m => m[0] === 'o') && d.mezok.some(m => m[0] === 'elozo');
    let hist = tortenet ? JSON.parse(JSON.stringify(x.hist || [])) : [];
    if(tortenet && idx != null && !hist.length && x.o) hist = [{ d: '', o: x.o }];   // régi adat: az eddigi érték, dátum nélkül
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    const mezo = ([k, cim, tip]) => {
        if(tip === 'tip') return `<label>${esc(cim)}<select data-f="${k}">${PZ_VAGYON_TIP.map(([v,l])=>`<option value="${v}"${x.tipus===v?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
        if(tip === 'nap') return `<label>${esc(cim)}<input type="number" min="1" max="31" step="1" data-f="${k}" value="${x[k]!=null?esc(String(x[k])):'1'}"></label>`;
        if(tip === 'fajta') return `<label>${esc(cim)}<select data-f="${k}">${[['elofiz','Előfizetés'],['fix','Fix kiadás']].map(([v,l]) =>
            `<option value="${v}"${pzElofizFajta(x) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
        if(tip === 'gyak') return `<label>${esc(cim)}<select data-f="${k}"><option value="ho">Havonta</option><option value="ev"${x[k]==='ev'?' selected':''}>Évente</option></select></label>`;
        if(tip === 'honap') return `<label data-pzevho${x.gyak==='ev'?'':' hidden'}>${esc(cim)}<select data-f="${k}">${PZ_MONTHS.map((h, i) =>
            `<option value="${i+1}"${(+x[k]||new Date().getMonth()+1)===i+1?' selected':''}>${h}</option>`).join('')}</select></label>`;
        if(tip === 'tarca') return `<label>${esc(cim)}<select data-f="${k}"><option value="">— nincs —</option>${pzTorzsGet().penztarca.map(w =>
            `<option value="${esc(w.id)}"${x[k]===w.id?' selected':''}>${esc(w.n)}</option>`).join('')}</select></label>`;
        if(tip === 'pipa') return `<label class="pz-f-teljes pz-f-pipa"><input type="checkbox" data-f="${k}"${x[k] ? ' checked' : ''}> ${esc(cim)}</label>`;
        if(tip === 'kat') return `<label>${esc(cim)}<select data-f="${k}"><option value="">— nincs —</option>${pzLista('ki').map(c =>
            `<option value="${esc(c.n)}"${x[k]===c.n?' selected':''}>${esc(c.n)}</option>`).join('')}</select></label>`;
        if(tip === 'ikon') return `<div class="pz-f-teljes"><span class="pz-f-cim">${esc(cim)} <i>ha nem választasz, a kategóriáé</i></span>
            <div data-pzikonhely></div><input type="hidden" data-f="${k}" value="${esc(x[k]||'')}"></div>`;
        return `<label>${esc(cim)}<input type="text"${tip==='ft'?' inputmode="numeric"':''} data-f="${k}" value="${x[k]!=null?esc(tip==='ft'?pzFt(x[k]):String(x[k])):''}"${tip==='ft'?' placeholder="0"':''}></label>`;
    };
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:520px;">
        <div class="modal-head"><h3>${idx!=null?'Szerkesztés':'Új '+esc(d.egy)}</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body"><div class="pz-form2">${d.mezok.map(mezo).join('')}</div>${tortenet ? '<div class="pz-vt" id="pzVt"></div>' : ''}<div class="pz-hiba" id="pzTHiba"></div></div>
        <div class="modal-foot">
            ${idx!=null?`<button class="btn" id="pzTDel" style="color:var(--red);margin-right:auto;">Törlés</button>`:''}
            <button class="btn" data-pzx>Mégse</button>
            <button class="btn primary" id="pzTMent" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button>
        </div>
    </div>`;
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    // Ikonrács: a kijelölt a saját ikon, ennek hiányában a kategóriáé.
    const ikonHely = ov.querySelector('[data-pzikonhely]');
    const ikonRajz = () => {
        if(!ikonHely) return;
        const kat = ov.querySelector('[data-f="k"]')?.value || '';
        const minta = { k:kat, i:ov.querySelector('[data-f="i"]').value };
        ikonHely.innerHTML = pzIkonRacsHtml(pzElofizIkon(minta), pzElofizSzin(minta));
    };
    ikonRajz();
    const maStr = pzMaStr(), hoEleje = pzMaHo() + '-01';
    let elozoKezi = false;
    // előző havi ajánlás: a hónap előtti utolsó rögzített érték; ha nincs dátumozott, az eddigi érték
    const elozoAjanl = () => { const r = hist.filter(h => h.d && h.d < hoEleje).sort((a, b) => a.d.localeCompare(b.d)).pop(); return r ? r.o : (x.o || 0); };
    const vtRajz = () => {
        const el = ov.querySelector('#pzVt'); if(!el) return;
        const most = pzNum(ov.querySelector('[data-f="o"]').value) || 0;
        const l = hist.slice().sort((a, b) => (a.d || '').localeCompare(b.d || ''));
        const fugg = most && most !== (x.o || 0) ? { d: maStr, o: most, uj: true } : null;
        const sorok = (fugg ? [...l.filter(h => h.d !== maStr), fugg] : l).map((h, i, a) => ({ ...h, elotte: i ? a[i - 1].o : null })).reverse();
        const dn = v => { if(!v) return 'korábban'; const t = new Date(v + 'T12:00:00'); return `${t.getFullYear()}. ${PZ_HO_ROV[t.getMonth()]} ${t.getDate()}.`; };
        el.innerHTML = `<div class="pz-vt-cim">Értéktörténet</div>${sorok.length ? `<table class="pz-vt-tab"><thead><tr><th>Dátum</th><th>Érték</th><th>Változás</th><th></th></tr></thead><tbody>${sorok.map(h => {
            const v = h.elotte != null ? h.o - h.elotte : null, p = h.elotte ? Math.round(v / Math.abs(h.elotte) * 1000) / 10 : null;
            return `<tr${h.uj ? ' class="uj"' : ''}><td>${h.uj ? 'ma <em>mentésre vár</em>' : dn(h.d)}</td><td>${pzFt(h.o)} Ft</td>
                <td class="${v > 0 ? 'pz-up' : v < 0 ? 'pz-down' : 'pz-halvany'}">${v == null ? '—' : `${v >= 0 ? '+' : '−'}${pzFt(Math.abs(v))} Ft${p != null ? ` <small>(${p >= 0 ? '+' : '−'}${String(Math.abs(p)).replace('.', ',')}%)</small>` : ''}`}</td>
                <td>${h.uj ? '' : `<button type="button" class="pz-vt-x" data-vtdel="${esc(h.d)}|${h.o}" title="Sor törlése" aria-label="Sor törlése">×</button>`}</td></tr>`; }).join('')}</tbody></table>`
            : '<p class="pz-sec-note" style="margin:4px 0 0;">Még nincs rögzített érték. Mentéskor az első érték bekerül ide.</p>'}`;
    };
    if(tortenet){
        vtRajz();
        ov.querySelector('[data-f="elozo"]').addEventListener('input', () => { elozoKezi = true; });
        ov.querySelector('[data-f="o"]').addEventListener('input', e => {
            const most = pzNum(e.target.value) || 0, el = ov.querySelector('[data-f="elozo"]');
            if(!elozoKezi && idx != null && most !== (x.o || 0)){ const a = elozoAjanl(); el.value = a ? pzFt(a) : ''; el.classList.add('pz-ajanl'); el.title = 'Ajánlott: a korábbi érték – átírhatod'; }
            vtRajz();
        });
        ov.addEventListener('click', e => { const b = e.target.closest('[data-vtdel]'); if(!b) return;
            const [dd, oo] = b.dataset.vtdel.split('|'); const i = hist.findIndex(h => (h.d || '') === dd && String(h.o) === oo); if(i >= 0){ hist.splice(i, 1); vtRajz(); } });
    }
    ov.addEventListener('change', e => {
        if(e.target.dataset.f === 'k') ikonRajz();
        if(e.target.dataset.f === 'gyak'){ const h = ov.querySelector('[data-pzevho]'); if(h) h.hidden = e.target.value !== 'ev'; }
    });
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        const ik = e.target.closest('[data-pzikon]');
        if(ik){ ov.querySelector('[data-f="i"]').value = ik.dataset.pzikon; ikonRajz(); }
    });
    const del = ov.querySelector('#pzTDel');
    if(del) del.addEventListener('click', () => {
        if(!confirm('Biztosan törlöd?')) return;
        lista.splice(idx,1); pzSaveTorzs(); zar(); utana();
    });
    ov.querySelector('#pzTMent').addEventListener('click', async () => {
        const uj = {};
        for(const [k,,tip] of d.mezok){
            const el = ov.querySelector(`[data-f="${k}"]`);
            uj[k] = tip === 'ft' ? (pzNum(el.value) || 0) : tip === 'nap' ? Math.min(31, Math.max(1, parseInt(el.value,10)||1)) : tip === 'pipa' ? el.checked
                : tip === 'honap' ? Math.min(12, Math.max(1, parseInt(el.value,10)||1)) : el.value.trim();
        }
        // havi előfizetésnél a hónap nem kell (a régi adattal kompatibilis: nincs gyak = havi)
        if('gyak' in uj && uj.gyak !== 'ev'){ delete uj.gyak; delete uj.evho; }
        const regiEv = idx != null && pzNyilv === 'elofiz' && lista[idx].gyak === 'ev' && !uj.gyak;
        if(pzNyilv === 'cel'){
            if(uj.auto && !(uj.havi > 0)){ ov.querySelector('#pzTHiba').textContent = 'Az automatikus utaláshoz add meg a havi összeget.'; return; }
            if(uj.p && uj.p === uj.p2){ ov.querySelector('#pzTHiba').textContent = 'A forrás- és a céltárca nem lehet ugyanaz.'; return; }
            // Az automatikus utalás attól a hónaptól indul, amikor bekapcsoltad – visszamenőleg nem.
            if(uj.auto && !(idx != null && lista[idx].auto)) uj.tol = pzMaHo();
            if(!uj.id) uj.id = (idx != null && lista[idx].id) || 'c' + Date.now().toString(36);
        }
        if(!uj.n){ ov.querySelector('#pzTHiba').textContent = 'A név nem lehet üres – enélkül a listában nem lehetne megkülönböztetni.'; return; }
        if(tortenet){
            if(uj.o && uj.o !== (x.o || 0) || (idx == null && uj.o)){ hist = hist.filter(h => h.d !== maStr); hist.push({ d: maStr, o: uj.o }); }
            hist.sort((a, b) => (a.d || '').localeCompare(b.d || ''));
            if(hist.length) uj.hist = hist.slice(-60); else if(idx != null) delete lista[idx].hist;
        }
        // Előfizetés átnevezése: a tételek a névből képzett azonosítóval kötődnek hozzá (t.elo, fix_elofiz_… id),
        // ezért az eddigi kapcsolatokat átírjuk az új névre, hogy ne vesszenek el.
        if(idx != null && pzNyilv === 'elofiz' && pzSlug(uj.n) !== pzSlug(lista[idx].n)){
            const regi = pzSlug(lista[idx].n), ujS = pzSlug(uj.n);
            if(lista.some((y, i) => i !== idx && pzSlug(y.n) === ujS)){ ov.querySelector('#pzTHiba').textContent = 'Már van ilyen nevű előfizetés – adj neki egyedi nevet.'; return; }
            const gomb = ov.querySelector('#pzTMent'); gomb.disabled = true; gomb.textContent = 'Kapcsolatok átírása…';
            const kerNevek = await pzEloAtnevez(regi, ujS);
            // a régi név és a kereskedőnév álnévként megmarad: a jövőbeli tételek ehhez az előfizetéshez kötődnek, nem újat hoznak létre
            const al = new Set([...(lista[idx].al || []), lista[idx].n, ...kerNevek]); al.delete(uj.n); uj.al = [...al].slice(-10);
        }
        if(idx != null){ lista[idx] = { ...lista[idx], ...uj }; if(regiEv){ delete lista[idx].gyak; delete lista[idx].evho; } } else lista.push(uj);
        pzSaveTorzs(); zar(); utana();
    });
    setTimeout(() => ov.querySelector('[data-f]').focus(), 30);
}

/* ---- ÁTTEKINTÉS ----
   A műszerfal nem tárol semmit: a tervezőből, a naplóból és a
   nyilvántartásokból olvassa össze a számokat. A kiválasztott hónapot
   mutatja (ugyanazt, mint a Hónap és a Napló, pzTHo). */
// Pénzáramlás-sorozatok. Ellenőrizve (validate_palette): normál látásnál
// ΔE 28,5, protanópiánál 8,0 – ezért a szín mellett a hely (bevétel mindig
// bal, kiadás jobb), a jelmagyarázat és a felugró adat is azonosít.
const PZ_SOROZAT = { bev:'#1fa37a', ki:'#f0645f', megt:'#7c5cff' };
// A kategória-jelvény színcsaládjának erős árnyalata – a fánk szeletei
// ugyanabban a színben vannak, mint a kategória ikonja.
const PZ_SZIN_EROS = { szurke:'#8a97a8', palaszurke:'#64748b', sotet:'#1e40af', kek:'#3b82f6', zold:'#22a55a',
    piros:'#ef4444', borostyan:'#f59e0b', sarga:'#eab308', lila:'#8b5cf6', rozsa:'#ec4899', turkiz:'#14b8a6' };
const PZ_CEL_SZIN = ['#22a55a', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];
const pzHoOssz = (hk, bev) => (pzTranz[hk] || [])
    .filter(t => bev ? pzBe(t) : pzKi(t)).reduce((sz, t) => sz + (t.o || 0), 0);
let pzAKat = '';          // az Áttekintés fánkjában kinyitott kategória

// Hány nap múlva esedékes? A hónap napjából számol, és ha a mostani hónapban
// már elmúlt, akkor a következő hónapra néz.
function pzHatra(nap){
    const ma = new Date(), n = Math.min(31, Math.max(1, nap || 1));
    const utolso = new Date(ma.getFullYear(), ma.getMonth() + 1, 0).getDate();
    if(n >= ma.getDate() && n <= utolso) return n - ma.getDate();
    const kov = new Date(ma.getFullYear(), ma.getMonth() + 2, 0).getDate();
    return (utolso - ma.getDate()) + Math.min(n, kov);
}
const pzHatraSzo = d => d === 0 ? 'ma' : d === 1 ? 'holnap' : d + ' nap múlva';

// Cél-gyűrű. A százalék SZÁMMAL is ott van a közepén.
function pzGyuru(p, meret = 64, szin = PZ_SOROZAT.megt){
    const r = 26, k = 2 * Math.PI * r, tolt = k * Math.min(100, Math.max(0, p)) / 100;
    return `<svg viewBox="0 0 64 64" width="${meret}" height="${meret}" role="img" aria-label="${p}% készültség" style="flex:none">
        <circle cx="32" cy="32" r="${r}" fill="none" stroke="#edf0f5" stroke-width="7"/>
        <circle cx="32" cy="32" r="${r}" fill="none" stroke="${szin}" stroke-width="7"
                stroke-linecap="round" stroke-dasharray="${tolt.toFixed(1)} ${(k-tolt).toFixed(1)}"
                transform="rotate(-90 32 32)"/>
        <text x="32" y="36.5" text-anchor="middle" font-size="14" font-weight="800" fill="#0f2f5f">${p}%</text>
    </svg>`;
}

const pzRovid = v => { const t = x => String(Math.round(x * 10) / 10).replace('.', ',');
    return v >= 1e6 ? t(v / 1e6) + ' M' : v >= 1e3 ? t(v / 1e3) + ' e' : String(Math.round(v)); };
// Tengely-lépésköz: felfelé kerekítve 1–2–5 × 10^n, hogy minden felirat kerek szám legyen.
function pzSzepLepes(v){
    if(v <= 0) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
}

// ---- Havi pénzáramlás: oszlopok (bevétel, kiadás) + megtakarítás-vonal ----
// A tervező TÉNY oszlopaiból – a Napló ezeket tölti, így a kettő egyezik.
// A H (rajzmagasság) a kártyához igazítható: ha a sorban egy magasabb kártya
// áll, a diagram kitölti a helyet ahelyett, hogy üres sáv maradna alatta.
let pzAramUtolso = null;
function pzAramChart(rows, kiemelt, H = 290){
    pzAramUtolso = { rows, kiemelt };
    const ertek = rows.map(r => ({ i:r.i, bev:r.bev, ki:r.kolt,
        megt: (r.bev != null && r.kolt != null) ? r.bev - r.kolt : null }));
    if(!ertek.some(e => e.bev != null || e.ki != null))
        return `<div class="pz-ures">Még nincs tény adat erre az évre. Rögzíts a Hónap vagy a Tranzakciók fülön, vagy importálj az Admin oldalon.</div>`;
    const adatMax = Math.max(1, ...ertek.map(e => Math.max(e.bev || 0, e.ki || 0)));
    const lepes = pzSzepLepes(adatMax / 4), osztas = Math.max(1, Math.ceil(adatMax / lepes - 1e-9));
    const max = lepes * osztas;
    const W = 980, bal = 46, jobb = 8, alul = 28, teto = 12;
    const sav = (W - bal - jobb) / 12, sz = Math.min(15, (sav - 12) / 2);
    const y = v => teto + (H - teto - alul) * (1 - Math.max(0, v || 0) / max);
    const oszlop = (e, kulcs, eltol, grad) => {
        if(e[kulcs] == null) return '';
        const yy = y(e[kulcs]), m = Math.max(3, H - alul - yy), x = bal + e.i * sav + sav / 2 - sz - 1 + eltol;
        // Felül lekerekített, alul egyenes – a sáv a tengelyen "áll".
        const r = Math.min(5, sz / 2, m);
        return `<path d="M${x},${H-alul} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + sz - r} Q${x + sz},${yy} ${x + sz},${yy + r} V${H-alul} Z"
            fill="url(#${grad})" opacity="${kiemelt == null || kiemelt === e.i ? 1 : .55}"/>`;
    };
    const racs = Array.from({ length: osztas + 1 }, (_, j) => j / osztas).map(f => { const yy = y(max * f);
        return `<line x1="${bal}" y1="${yy.toFixed(1)}" x2="${W-jobb}" y2="${yy.toFixed(1)}" stroke="${f ? '#eef1f6' : '#dfe5ee'}" stroke-width="1"/>
            <text x="${bal-10}" y="${(yy+3.5).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="600" fill="#8a97aa">${f ? pzRovid(max * f) : '0'}</text>`; }).join('');
    const pontok = ertek.filter(e => e.megt != null).map(e => [bal + e.i * sav + sav / 2, y(e.megt), e]);
    const vonal = pontok.length > 1 ? `<path d="${pontok.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"
            fill="none" stroke="${PZ_SOROZAT.megt}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : '';
    const terulet = pontok.length > 1 ? `<path d="M${pontok[0][0].toFixed(1)},${H-alul} ${pontok.map(p => 'L' + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')} L${pontok[pontok.length-1][0].toFixed(1)},${H-alul} Z"
            fill="url(#pzGMegt)"/>` : '';
    return `<div class="pz-a-jelm">
            <span><i style="background:${PZ_SOROZAT.bev}"></i>Bevétel</span>
            <span><i style="background:${PZ_SOROZAT.ki}"></i>Kiadás</span>
            <span><i class="vonal" style="background:${PZ_SOROZAT.megt}"></i>Megtakarítás</span>
        </div>
        <div class="pz-a-chart" data-pzaram='${JSON.stringify(ertek)}' data-w="${W}" data-h="${H}" data-bal="${bal}" data-sav="${sav.toFixed(3)}">
            <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Havi bevétel, kiadás és megtakarítás">
                <defs>
                    <linearGradient id="pzGBev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PZ_SOROZAT.bev}"/><stop offset="1" stop-color="${PZ_SOROZAT.bev}" stop-opacity=".45"/></linearGradient>
                    <linearGradient id="pzGKi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PZ_SOROZAT.ki}"/><stop offset="1" stop-color="${PZ_SOROZAT.ki}" stop-opacity=".45"/></linearGradient>
                    <linearGradient id="pzGMegt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PZ_SOROZAT.megt}" stop-opacity=".18"/><stop offset="1" stop-color="${PZ_SOROZAT.megt}" stop-opacity="0"/></linearGradient>
                </defs>
                ${racs}
                ${kiemelt != null ? `<rect x="${(bal + kiemelt * sav + 2).toFixed(1)}" y="${teto - 6}" width="${(sav - 4).toFixed(1)}" height="${H - alul - teto + 6}" rx="10" fill="#ffffff" fill-opacity=".38" stroke="#ffffff" stroke-opacity=".6"/>` : ''}
                ${ertek.map(e => oszlop(e, 'bev', 0, 'pzGBev') + oszlop(e, 'ki', sz + 2, 'pzGKi')).join('')}
                ${terulet}${vonal}
                ${pontok.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${kiemelt === p[2].i ? 5.5 : 4}" fill="#fff" stroke="${PZ_SOROZAT.megt}" stroke-width="2.5"/>`).join('')}
                ${PZ_MONTHS.map((n, i) => `<text x="${(bal + i * sav + sav / 2).toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="11"
                    font-weight="${i === kiemelt ? 800 : 600}" fill="${i === kiemelt ? '#0f2f5f' : '#8a97aa'}">${n.slice(0, 3)}</text>`).join('')}
                <line class="pz-a-mut" x1="0" x2="0" y1="${teto}" y2="${H - alul}" stroke="#c9d3e0" stroke-dasharray="3 3" visibility="hidden"/>
            </svg>
            <div class="pz-a-tip" hidden></div>
        </div>`;
}

// ---- Fánk ikonokkal körben ----
// Legfeljebb 7 kategória + "Többi": húsz szín már nem különböztethető meg.
function pzFank(szeletek, kozep, opt = {}){
    const ossz = szeletek.reduce((s, x) => s + x.v, 0);
    if(!ossz) return `<div class="pz-ures">${opt.ures || 'Nincs adat.'}</div>`;
    const R = 82, vast = 26, C = 2 * Math.PI * R, res = szeletek.length > 1 ? 2.5 : 0;
    let szog = -90, ofs = 0;
    const iv = szeletek.map((x, i) => {
        const hossz = x.v / ossz * C;
        const kozepSzog = szog + (x.v / ossz * 360) / 2;
        const el = `<circle class="pz-fank-sz${opt.aktiv === x.kulcs ? ' on' : ''}" data-pzfank="${esc(x.kulcs || '')}" cx="120" cy="120" r="${R}" fill="none"
            stroke="${x.szin}" stroke-width="${opt.aktiv === x.kulcs ? vast + 6 : vast}" stroke-dasharray="${Math.max(0.1, hossz - res).toFixed(2)} ${(C - hossz + res).toFixed(2)}"
            stroke-dashoffset="${(-ofs).toFixed(2)}" transform="rotate(-90 120 120)"><title>${esc(x.nev)}: ${pzFt(x.v)} Ft (${Math.round(x.v / ossz * 100)}%)</title></circle>`;
        ofs += hossz; szog += x.v / ossz * 360;
        return { el, kozepSzog, x };
    });
    // Ikon-buborékok a gyűrű körül, a szelet közepénél. Hogy ne torlódjanak: a nagyobb szelet
    // kap elsőbbséget, és csak az kerül ki, amelyik legalább 30°-ra van a már kitett buborékoktól
    // (a kicsik a lenti listában ugyanúgy megvannak).
    const szogTav = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
    const kint = [];
    for(const s of iv.filter(s => s.x.v / ossz >= 0.035).sort((a, b) => b.x.v - a.x.v))
        if(kint.every(k => szogTav(k.kozepSzog, s.kozepSzog) >= 30)) kint.push(s);
    const buborek = opt.ikonok ? kint.map(s => {
        const rad = s.kozepSzog * Math.PI / 180, rr = R + vast / 2 + 30;
        const bx = 50 + (rr * Math.cos(rad)) / 240 * 100 * (240 / 300) , by = 50 + (rr * Math.sin(rad)) / 240 * 100 * (240 / 300);
        return `<span class="pz-fank-bub" style="left:${bx.toFixed(1)}%;top:${by.toFixed(1)}%;--sz:${s.x.szin}">
            ${pzIk(s.x.ikon, s.x.c)}<b>${Math.round(s.x.v / ossz * 100)}%</b></span>`;
    }).join('') : '';
    return `<div class="pz-fank${opt.ikonok ? ' ikonos' : ''}">
        <svg viewBox="${opt.ikonok ? '-30 -30 300 300' : '0 0 240 240'}" role="img" aria-label="${esc(opt.cim || 'Megoszlás')}">${iv.map(s => s.el).join('')}</svg>
        ${buborek}
        <div class="pz-fank-koz">${kozep}</div>
    </div>`;
}

// ===== Stoa: „mennyi költhető még” – az Összkép és a Hónap közös száma =====
// Megvan-e már a fix kifizetés tétele a hónapban? A bejelölt (elo / fix_) tételen túl a kézzel rögzített,
// azonos nevű, illetve azonos kategóriájú és összegű kiadás is annak számít – különben kétszer vonnánk le.
// Egy tétel ehhez az előfizetéshez / fix kiadáshoz tartozik-e. Az összeg ritkán pontosan ugyanaz (átváltás, tranzakciós díj),
// ezért kis eltérést megengedünk; a név lehet hosszabb is (pl. „Apple.com/bill” ↔ „Apple”).
const pzFixOsszegKozel = (a, b) => !!b && Math.abs((a || 0) - b) <= Math.max(300, b * .06);
function pzFixNevEgyezik(t, x){
    const tn = pzSlug(pzNevTiszta(t.m || '')), xn = pzSlug(x.n || '');
    return !!(tn && xn && (tn === xn || (xn.length >= 4 && tn.includes(xn)) || (tn.length >= 4 && xn.includes(tn))));
}
function pzFixEgyezik(t, x){
    if(pzFixNevEgyezik(t, x)) return true;
    // csak összeg + kategória alapján akkor, ha a tétel neve nem egy MÁSIK előfizetésé / fix kiadásé
    if(!(x.k && t.k === x.k && pzFixOsszegKozel(t.o, x.o))) return false;
    return !pzFixek().some(y => y !== x && y.n !== x.n && pzFixNevEgyezik(t, y));
}
const pzFixMegvan = (x, ho) => !!pzFixTetel(x, ho) || (pzTranz[ho] || []).some(t => pzKi(t) && !t.elo && pzFixEgyezik(t, x));
// Egyszeri havi (fix jellegű) kiadás-e: bejelölt ismétlődő; egy előfizetés / törlesztő párja; vagy a hónapban és az előzőben is
// pontosan egyszer szerepel, közel azonos összeggel (pl. lakbér). Ezeket az előrejelzés nem szorozza tovább napi tempóval.
function pzFixSzeru(ho){
    const l = (pzTranz[ho] || []).filter(pzKi), e = (pzTranz[pzHoLep(ho, -1)] || []).filter(pzKi), fix = pzFixek(ho);
    const db = m => m.reduce((a, t) => { const k = pzKereskKulcs(t); (a[k] = a[k] || []).push(t); return a; }, {});
    const most = db(l), elozo = db(e);
    return t => { if(pzIsmetlodo(t)) return true;
        if(fix.some(x => pzFixEgyezik(t, x))) return true;
        const k = pzKereskKulcs(t), a = most[k] || [], b = elozo[k] || [];
        return a.length === 1 && b.length === 1 && Math.abs((a[0].o || 0) - (b[0].o || 0)) <= (b[0].o || 0) * .1; };
}
function pzKoltheto(ho){
    const lista = pzTranz[ho] || [], keretes = pzLista('ki').filter(k => (k.k || 0) > 0), nevek = new Set(keretes.map(k => k.n));
    const keret = pzKeretOssz(), ma = pzMaHo(), hossz = pzHoHossz(ho), nap = new Date().getDate();
    const allas = ho === ma ? 'most' : ho < ma ? 'mult' : 'jovo';
    const kolt = lista.reduce((s, t) => s + (pzKi(t) && nevek.has(t.k || 'Egyéb') ? (t.o || 0) : 0), 0);
    const foglalt = allas === 'mult' ? [] : pzFixek(ho).filter(x => nevek.has(x.k || 'Egyéb') && (allas === 'jovo' || Math.min(x.nap, hossz) >= nap) && !pzFixMegvan(x, ho));
    const fogl = foglalt.reduce((s, x) => s + (x.o || 0), 0), szabad = keret - kolt - fogl;
    const napok = allas === 'most' ? hossz - nap + 1 : allas === 'jovo' ? hossz : 0;
    const katKi = n => lista.reduce((s, t) => s + (pzKi(t) && (t.k || 'Egyéb') === n ? (t.o || 0) : 0), 0);
    const tul = keretes.map(k => ({ n: k.n, t: katKi(k.n) - k.k })).filter(x => x.t > 0).sort((a, b) => b.t - a.t);
    const napi = napok && szabad > 0 ? szabad / napok : 0;
    return { ho, lista, nevek, keret, kolt, foglalt, fogl, szabad, napok, nap, hossz, allas, tul, napi: napi >= 1000 ? Math.floor(napi / 100) * 100 : Math.floor(napi / 10) * 10 };
}
const PZ_HO_BEN = ['Januárban','Februárban','Márciusban','Áprilisban','Májusban','Júniusban','Júliusban','Augusztusban','Szeptemberben','Októberben','Novemberben','Decemberben'];
const puFoszam = K => ({ cim: `${PZ_HO_BEN[+K.ho.slice(5, 7) - 1]} ${K.szabad < 0 ? 'a keret túllépve' : K.allas === 'mult' ? 'a keretből megmaradt' : 'még elkölthető'}`, sz: puFt(Math.abs(K.szabad)),
    al: K.szabad <= 0 ? '' : K.napok ? `Napi ${pzFt(K.napi)} Ft fér bele, ${K.napok} napig` : '' });
// A keretes költés napról napra: lépcsős vonal a keret-plafonig, a mai naptól pontozva.
function pzGorbeSvg(K){
    const mob = innerWidth <= 760, W = mob ? 322 : 520, H = mob ? 150 : 206, x0 = 8, x1 = W - 8, y0 = 26, y1 = H - 24;
    const napi = Array(K.hossz + 1).fill(0);
    for(const t of K.lista) if(pzKi(t) && K.nevek.has(t.k || 'Egyéb')) napi[Math.min(K.hossz, +String(t.d).slice(8, 10) || 1)] += t.o || 0;
    const ig = K.allas === 'most' ? K.nap : K.allas === 'mult' ? K.hossz : 0, max = Math.max(K.keret, K.kolt, 1);
    const X = d => x0 + (x1 - x0) * d / K.hossz, Y = v => y1 - (y1 - y0) * v / max;
    let c = 0, ut = `M${x0} ${y1}`;
    for(let d = 1; d <= ig; d++){ c += napi[d]; ut += ` L${X(d - 1).toFixed(1)} ${Y(c).toFixed(1)} L${X(d).toFixed(1)} ${Y(c).toFixed(1)}`; }
    const xm = X(ig), ym = Y(c), ky = Y(K.keret);
    const f = (x, y, s, a = 'middle', o = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${o ? ` class="${o}"` : ''}>${s}</text>`;
    const jel = [1, 8, 15, 22, K.hossz].filter(d => K.allas !== 'most' || Math.abs(d - K.nap) > 3);
    return `<svg class="pu-gorbe" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Keretes költés napról napra: ${puFt(K.kolt)} a ${puFt(K.keret)} keretből">
        <line x1="${x0}" y1="${ky}" x2="${x1}" y2="${ky}" class="plafon"/>${f(x0, Math.max(12, ky - 9), `Havi keret ${pzFt(K.keret)} Ft`, 'start')}
        ${ig ? `<path d="${ut} L${xm.toFixed(1)} ${y1} Z" class="ter"/><path d="${ut}" class="von"/>` : ''}
        ${K.allas === 'most' ? `${K.kolt < K.keret && ig < K.hossz ? `<line x1="${xm.toFixed(1)}" y1="${ym.toFixed(1)}" x2="${x1}" y2="${ky}" class="elore"/>` : ''}<line x1="${xm.toFixed(1)}" y1="${ym.toFixed(1)}" x2="${xm.toFixed(1)}" y2="${y1}" class="ma"/><circle cx="${xm.toFixed(1)}" cy="${ym.toFixed(1)}" r="6" class="pont"/>
            ${f(Math.max(24, Math.min(W - 26, xm)), H - 6, `ma, ${K.nap}.`, 'middle', 'most')}` : ''}
        ${jel.map(d => d === K.hossz ? f(x1, H - 6, d + '.', 'end') : f(X(d - .5), H - 6, d + '.')).join('')}</svg>`;
}
function puHosHtml(K, be, ki){
    if(!K.keret) return `<section class="pu-hos"><div class="t"><span class="c">${PZ_HO_BEN[+K.ho.slice(5, 7) - 1]} ${be - ki < 0 ? 'hiányzik' : 'megmaradt'}</span><b class="sz">${puFt(Math.abs(be - ki))}</b>
        <span class="a">${puFt(be)} bevétel, ${puFt(ki)} kiadás</span><span class="h">Állíts be havi kereteket, és itt azt látod, mennyit költhetsz még.</span><button type="button" class="pu-hos-g" data-pzkeretbtn>Keretek beállítása${puNyil}</button></div></section>`;
    const F = puFoszam(K), nevek = K.foglalt.map(x => x.n);
    const sorol = nevek.length > 2 ? `${nevek.length} közelgő kifizetés` : nevek.join(' és ');
    return `<section class="pu-hos"><div class="t"><span class="c">${F.cim}</span><b class="sz">${F.sz}</b>${F.al ? `<span class="a">${F.al}</span>` : ''}
        <span class="h">${K.fogl ? `A keretből ${K.keret - K.kolt >= 0 ? 'maradt ' + puFt(K.keret - K.kolt) : 'hiányzik ' + puFt(K.kolt - K.keret)}, és még jön ${puFt(K.fogl)}: ${esc(sorol)}.` : `${puFt(K.kolt)} ment el a ${puFt(K.keret)} keretből.`}</span>
        ${K.tul.length ? `<button type="button" class="pu-hos-g" data-puugras><i>${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2.8 20h18.4zM12 10v4M12 17h.01"/></svg>'}</i>${esc(K.tul[0].n)} keret túllépve ${puFt(K.tul[0].t)}-tal${K.tul.length > 1 ? ` (+${K.tul.length - 1})` : ''}${puNyil}</button>` : ''}</div>
        <div class="g">${pzGorbeSvg(K)}</div></section>`;
}
// A még hátralévő fix kifizetések: ebben és a következő hónapban, a már rögzítettek nélkül.
function pzKozelgok(){
    const ma = new Date(); ma.setHours(12, 0, 0, 0); const ho = pzMaHo(), l = [];
    for(const m of [ho, pzHoLep(ho, 1)]) for(const x of pzFixek(m)){
        const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, Math.min(x.nap, pzHoHossz(m)), 12), h = Math.round((d - ma) / 864e5);
        if(h < 0 || pzFixMegvan(x, m)) continue;
        l.push({ ...x, h, mikor: `${pzHatraSzo(h)} · ${PZ_HO_ROV[d.getMonth()]} ${d.getDate()}.` });
    }
    return l.sort((a, b) => a.h - b.h);
}

// ---- Áttekintés elrendezése ----
// [kulcs, felirat, alapból széles]. A sorrend és a láthatóság a törzsadatban
// (pz_tranz/{uid}_torzs → attek) tárolódik, így minden eszközön ugyanaz.
// [kulcs, felirat, alapméret]. A rács 3 oszlopos; a méret 1 = ⅓, 2 = ⅔,
// 3 = teljes szélesség. Az alap-sorrend úgy van összerakva, hogy a sorok
// kiteljenek (2+1, 2+1, 1+2).
const PZ_A_WIDGET = [
    ['kpi', 'Összesítő csempék', 3], ['tarca', 'Pénztárcák', 3],
    ['aram', 'Havi pénzáramlás', 2], ['cel', 'Pénzügyi célok', 1],
    ['kat', 'Havi keretek és kategóriák', 2], ['fiz', 'Közelgő kifizetések', 1],
    ['vagyon', 'Vagyon megoszlása', 1], ['utolso', 'Legutóbbi tételek', 2],
];
const PZ_A_STOA = [['kpi','kat','fiz','cel','aram','vagyon','utolso','tarca'], ['tarca','utolso'], { kpi:3, kat:2, fiz:1, cel:1, aram:3, vagyon:3, utolso:3, tarca:3 }];
let pzAramHo = '', pzAramSel = '';      // Stoa pénzáramlás: a kiemelt hónap
const PZ_A_MERET = [[1, '⅓', 'Keskeny (a sor harmada)'], [2, '⅔', 'Közepes (a sor kétharmada)'], [3, '▬', 'Teljes szélesség']];
let pzAEdit = false;
// → [[kulcs, rejtett, méret], …] a mentett sorrendben; az újonnan hozzáadott
// kártyák a végére kerülnek, a megszűntek kiesnek. A korábbi széles/keskeny
// (szel) beállítás 3-ra / az alapméretre fordul.
function pzAElrendezes(){
    const t = pzTorzsGet(), m0 = puStoa() ? t.attek2 || {} : t.attek || {};      // attek2: az összevont Áttekintés saját elrendezése
    // Stoa: ha még nincs mentett elrendezés, a terv sorrendje (a tárcák a hős kártyán vannak).
    const m = (!m0.rend && window.stoaAktiv && window.stoaAktiv()) ? (t.cel.length ? { rend: PZ_A_STOA[0], rejt: PZ_A_STOA[1], meret: PZ_A_STOA[2] }
        : { rend: ['kpi','kat','fiz','vagyon','cel','aram','utolso','tarca'], rejt: PZ_A_STOA[1], meret: { ...PZ_A_STOA[2], vagyon:1 } }) : m0;     // cél nélkül a nettó vagyon áll a helyén
    const rend = (m.rend || []).filter(k => PZ_A_WIDGET.some(w => w[0] === k));
    for(const [k] of PZ_A_WIDGET) if(!rend.includes(k)) rend.push(k);
    const rejt = new Set(m.rejt || []), meret = m.meret || {}, szel = m.szel || {};
    return rend.map(k => {
        const alap = PZ_A_WIDGET.find(w => w[0] === k)[2];
        const n = [1, 2, 3].includes(meret[k]) ? meret[k] : (k in szel && szel[k] ? 3 : alap);
        return [k, rejt.has(k), n];
    });
}
function pzAMent(el){
    pzTorzsGet()[puStoa() ? 'attek2' : 'attek'] = { rend: el.map(x => x[0]), rejt: el.filter(x => x[1]).map(x => x[0]),
                           meret: Object.fromEntries(el.map(x => [x[0], x[2]])) };
    pzSaveTorzs(); renderPzAttek();
}

// csak: egyetlen kártya (data-pzw) frissül, a lap többi része – és a görgetés – marad.
// ===== Stoa al-képernyők: teljes képernyős panel vissza gombbal =====
// Felosztás: egy tétel több kategóriára bontása. A tétel helyére annyi tétel kerül, ahány sor van
// (ugyanaz a dátum, hely, tárca), így minden összesítő, keret és tárca-egyenleg magától helyes marad.
function pzStFeloszt(id){
    const ho = Object.keys(pzTranz).find(h => (pzTranz[h] || []).some(t => t.id === id)); if(!ho) return;
    const t1 = pzTranz[ho].find(t => t.id === id), tip = t1.t === 'bev' ? 'bev' : 'ki';
    const reszek = t1.fo ? pzFoReszek(t1) : [t1], t0 = t1.fo ? pzFoFo(t1) : t1;
    const katL = pzGyakoriKat(tip).map(k => k.n); if(!katL.length) return;
    const masik = katL.find(n => n !== t0.k) || katL[0];
    const sorok = reszek.length > 1 ? reszek.slice().sort((a, b) => (b.o || 0) - (a.o || 0)).map(x => ({ k: x.k || katL[0], a: x.a || '', o: x.o || 0 }))
        : [{ k: t0.k || katL[0], a: t0.a || '', o: t0.o }, { k: masik, a: '', o: 0 }];
    const ossz = reszek.reduce((s, x) => s + (x.o || 0), 0);
    const marad = () => ossz - sorok.reduce((a, x) => a + x.o, 0);
    const belso = () => { const m = marad();
        return `<div class="st-kr-fej"><div><span>${esc(pzNevRovid(t0.m) || t0.k || 'Tétel')} · ${esc(pzNapCim(t0.d))}</span><b>${tip === 'bev' ? '+' : '−'}${pzFt(ossz)} Ft</b></div></div>
        <section class="st-pz-kartya pad st-fo-l">${sorok.map((x, i) => { const k = pzKatOf(tip, x.k) || {};
            return `<div class="st-fo"><button type="button" class="kat" data-pzstfokat="${i}" title="Koppints a következő kategóriához">${pzIk(k.i || 'cimke', k.c || 'szurke')}<span>${esc(x.k)}</span></button>
                <button type="button" class="pm" data-pzstfopm="${i}|-1000" aria-label="−1000 Ft">−</button>
                <button type="button" class="o" data-pzstfomar="${i}" title="Koppints: a maradék ide kerül">${pzFt(x.o)}</button>
                <button type="button" class="pm" data-pzstfopm="${i}|1000" aria-label="+1000 Ft">+</button>
                ${sorok.length > 2 ? `<button type="button" class="x" data-pzstfodel="${i}" aria-label="Sor törlése">✕</button>` : ''}</div>`; }).join('')}
            <button type="button" class="st-fo-uj" data-pzstfouj>+ Új sor</button></section>
        <div class="st-fo-all${m ? '' : ' ok'}">${m ? (m > 0 ? `Még <b>${pzFt(m)} Ft</b> felosztatlan` : `<b>${pzFt(-m)} Ft</b>-tal több a tételnél`) : 'Minden forint felosztva ✓'}</div>
        <p class="st-pz-halk st-fo-tipp">Koppints a kategóriára a cseréhez, az összegre, hogy a maradék hozzáadódjon.</p>
        <div class="st-ef-g"><button type="button" class="p" data-pzstfoment${m || sorok.some(x => x.o <= 0) ? ' disabled' : ''}>Felosztás mentése</button></div>`; };
    const p = stPanel('Felosztás', belso());
    const rajz = () => { p.querySelector('.st-panel-t').innerHTML = belso(); };
    p.addEventListener('click', e => {
        let b;
        if((b = e.target.closest('[data-pzstfokat]'))){ const x = sorok[+b.dataset.pzstfokat]; x.k = katL[(katL.indexOf(x.k) + 1) % katL.length]; x.a = ''; return rajz(); }
        if((b = e.target.closest('[data-pzstfopm]'))){ const [i, d] = b.dataset.pzstfopm.split('|').map(Number); sorok[i].o = Math.max(0, sorok[i].o + d); return rajz(); }
        if((b = e.target.closest('[data-pzstfomar]'))){ const x = sorok[+b.dataset.pzstfomar]; x.o = Math.max(0, x.o + marad()); return rajz(); }
        if((b = e.target.closest('[data-pzstfodel]'))){ sorok.splice(+b.dataset.pzstfodel, 1); return rajz(); }
        if(e.target.closest('[data-pzstfouj]')){ sorok.push({ k: katL.find(n => !sorok.some(x => x.k === n)) || katL[0], a: '', o: Math.max(0, marad()) }); return rajz(); }
        if(e.target.closest('[data-pzstfoment]')){
            if(marad() || sorok.some(x => x.o <= 0)) return;
            const { k, a, o, fo, sz, tl, ...kozos } = t0;
            // egy vásárlás marad: a részek közös „fo” azonosítót kapnak; a számla és a blokk tételei a fő részen
            const ujak = sorok.map((x, i) => { const u = { ...kozos, id: i ? t0.id + '_f' + i + Date.now().toString(36).slice(-3) : t0.id, k: x.k, a: x.a, o: x.o, fo: t0.id };
                if(!i){ if(sz) u.sz = sz; if(tl) u.tl = tl; } if(!u.a) delete u.a; return u; });
            let wv = false; for(const r of reszek) if(pzTarcaHat(r, -1)) wv = true; if(wv) pzSaveTorzs();
            const idx = Math.min(...reszek.map(r => pzTranz[ho].indexOf(r)).filter(i => i >= 0));
            pzTranz[ho] = pzTranz[ho].filter(r => !reszek.includes(r));
            pzTranz[ho].splice(idx, 0, ...ujak);
            let w = false; for(const u of ujak) if(pzTarcaHat(u, 1)) w = true; if(w) pzSaveTorzs();
            pzSaveTranz(ho); pzSyncTervezo(ho);
            stPanelZar(); pzFrissit(); if(typeof stoaToast === 'function') stoaToast(`${sorok.length} részre osztva · ${pzFt(ossz)} Ft`);
        }
    });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pzfoossz]'); if(!b) return;
    const ho = Object.keys(pzTranz).find(h => (pzTranz[h] || []).some(t => t.id === b.dataset.pzfoossz)); if(!ho) return;
    const t0 = pzTranz[ho].find(t => t.id === b.dataset.pzfoossz), l = [t0, ...pzFoTars(t0)];
    l.forEach(x => { x.fo = t0.id; });
    pzSaveTranz(ho); pzSyncTervezo(ho); renderPzNaplo(); if(typeof stoaToast === 'function') stoaToast(`${l.length} tétel egy vásárlásként`);
});
document.addEventListener('click', e => { const b = e.target.closest('[data-pzstfeloszt]'); if(!b) return;
    b.closest('.modal-overlay')?.remove(); pzStFeloszt(b.dataset.pzstfeloszt); });
function stPanel(cim, html, opt = {}){
    document.getElementById('stPanel')?.remove();
    const p = document.createElement('div'); p.id = 'stPanel'; p.className = 'st-panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
    p.innerHTML = `<div class="st-panel-b"><div class="st-panel-fej"><h2>${cim}</h2><button type="button" class="vissza" data-stpanelzar aria-label="Bezárás"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="st-panel-t">${html}</div></div>`;
    document.body.appendChild(p); requestAnimationFrame(() => p.classList.add('be'));
    p._frissit = opt.frissit || null;
    return p;
}
function stPanelZar(){ const p = document.getElementById('stPanel'); if(!p) return; p.classList.remove('be'); setTimeout(() => p.remove(), 200); }
// modálként jelenik meg: a sötét háttérre kattintva is bezárul
document.addEventListener('click', e => { if(e.target.closest('[data-stpanelzar]') || (e.target.id === 'stPanel' && e.target.classList.contains('st-panel'))) stPanelZar(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && document.getElementById('stPanel') && !document.querySelector('.modal-overlay')) stPanelZar(); });
// Kategória-részletező: 6 havi oszlopdiagram, top szolgáltatók, tételek
async function pzStKatReszl(kat){
    const ho = pzTHo, hat = []; for(let h = ho, i = 0; i < 6; i++, h = pzHoLep(h, -1)) hat.unshift(h);
    await Promise.all(hat.map(h => pzLoadTranz(h))).catch(() => null);
    const sumOf = h => (pzTranz[h] || []).filter(t => pzKi(t) && (t.k || 'Egyéb') === kat).reduce((s, t) => s + (t.o || 0), 0);
    const ert = hat.map(h => [h, sumOf(h)]), most = ert[5][1], max = Math.max(1, ...ert.map(x => x[1]));
    const elozok = ert.slice(0, 5).filter(x => x[1] > 0), atl = elozok.length ? Math.round(elozok.reduce((s, x) => s + x[1], 0) / elozok.length) : 0;
    const k = pzKatOf('ki', kat) || { i: 'cimke', c: 'szurke' };
    const tet = (pzTranz[ho] || []).filter(t => pzKi(t) && (t.k || 'Egyéb') === kat).sort((a, b) => String(b.d).localeCompare(String(a.d)));
    const szolg = new Map(); for(const t of tet){ const n = pzNevTiszta(t.m) || t.a || 'Egyéb'; szolg.set(n, (szolg.get(n) || 0) + (t.o || 0)); }
    const al = new Map(); for(const t of tet) if(t.a) al.set(t.a, (al.get(t.a) || 0) + (t.o || 0));
    const rov = v => v >= 1000 ? Math.round(v / 1000) + 'e' : String(v);
    stPanel(esc(kat), `
        <div class="st-kr-fej">${pzIk(k.i, k.c)}<div><b>${pzFt(most)} Ft</b><span>${k.k ? `keret ${pzFt(k.k)} Ft · ` : ''}6 havi átlag ${pzFt(atl)} Ft</span></div></div>
        <section class="st-pz-kartya pad"><div class="st-pz-fej"><h4>Utolsó 6 hónap</h4></div>
            <div class="st-kr-osz">${ert.map(([h, v], i) => `<div><em>${v ? rov(v) : ''}</em><i class="${i === 5 ? 'most' : ''}" style="height:${Math.max(3, v / max * 100).toFixed(1)}%"></i><span>${PZ_HO_ROV[+h.slice(5, 7) - 1].replace('.', '')}</span></div>`).join('')}</div></section>
        ${al.size ? `<section class="st-pz-kartya pad"><div class="st-pz-fej"><h4>Alkategóriák</h4></div>${[...al.entries()].sort((a, b) => b[1] - a[1]).map(([n, v]) => `<div class="st-kr-sor"><span>${esc(n)}</span><b>${pzFt(v)} Ft</b></div>`).join('')}</section>` : ''}
        ${szolg.size ? `<section class="st-pz-kartya pad"><div class="st-pz-fej"><h4>Top szolgáltatók</h4></div>${[...szolg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => `<div class="st-kr-sor"><span>${esc(n)}</span><b>${pzFt(v)} Ft</b></div>`).join('')}</section>` : ''}
        <section class="st-pz-kartya pad"><div class="st-pz-fej"><h4>Tételek</h4><span>${esc(pzHoNev(ho))}</span></div>
            ${tet.length ? tet.map(t => `<button type="button" class="st-kr-sor gomb" data-pzstkrt="${esc(t.id)}"><span><b>${esc(pzNevRovid(t.m) || t.a || kat)}</b><em>${esc(pzNapCim(t.d))}${t.p && pzTarcaOf(t.p) ? ' · ' + esc(pzTarcaOf(t.p).n) : ''}</em></span><b>−${pzFt(t.o)} Ft</b></button>`).join('')
            : '<span class="st-pz-halk">Ebben a hónapban nincs tétel ebben a kategóriában.</span>'}</section>`);
}
// Előfizetés-részletező: havi / idei / éves összeg, ártörténet, lemondás-emlékeztető
async function pzStElofizReszl(i){
    const x = (pzTorzsGet().elofiz || [])[i]; if(!x) return;
    const ma = pzMaHo(), ev = ma.slice(0, 4);
    const hok = []; for(let h = ma, j = 0; j < 14; j++, h = pzHoLep(h, -1)) hok.push(h);
    await Promise.all(hok.map(h => pzLoadTranz(h))).catch(() => null);
    const slug = pzSlug(x.n), kicsi = pzNorm(x.n);
    const tet = hok.flatMap(h => (pzTranz[h] || []).filter(t => pzKi(t) && (t.elo === slug || String(t.id).startsWith(`fix_elofiz_${slug}_`) || pzNorm(pzNevTiszta(t.m || '')) === kicsi)))
        .sort((a, b) => String(a.d).localeCompare(String(b.d)));
    const idei = tet.filter(t => String(t.d).startsWith(ev)).reduce((s, t) => s + (t.o || 0), 0);
    const tort = []; for(const t of tet) if(!tort.length || tort[tort.length - 1].o !== t.o) tort.push(t);
    const eves = pzElofizEves(x), havi = pzElofizHaviResz(x), h = pzHatra(x.nap || 1);
    const rajz = () => { const p = document.getElementById('stPanel'); if(p) p.querySelector('.st-panel-t').innerHTML = belso(); };
    const belso = () => `
        <div class="st-kr-fej"><span class="st-ef-av">${pzNevLogo(x.n, 'pz-ikon') || esc((x.n || '?')[0].toUpperCase())}</span><div><b>${pzFt(x.o)} Ft / ${eves ? 'év' : 'hó'}</b>
            <span>Terhelés ${eves ? `évente ${PZ_HO_ROV[(x.evho || 1) - 1]} ${x.nap || 1}.` : `minden hó ${x.nap || 1}.`}${eves ? '' : ` · következő: ${pzHatraSzo(h)}`}</span></div></div>
        <div class="st-pz-kpi"><div class="st-pz-k"><span class="c">${ev}-ban eddig</span><b>${pzFt(idei)} Ft</b></div><div class="st-pz-k"><span class="c">Évente</span><b>${pzFt(Math.round(havi * 12))} Ft</b></div></div>
        <section class="st-pz-kartya pad"><div class="st-pz-fej"><h4>Ártörténet</h4></div>
            ${tort.length ? tort.map((t, j) => `<div class="st-kr-sor"><span>${esc(pzHoNev(String(t.d).slice(0, 7)))}</span><b>${pzFt(t.o)} Ft${j ? (d => ` <em class="${d > 0 ? 'ki' : 'be'}">${d > 0 ? '+' : '−'}${Math.abs(Math.round(d / tort[j - 1].o * 100))}%</em>`)(t.o - tort[j - 1].o) : ''}</b></div>`).join('')
            : '<span class="st-pz-halk">Még nincs rögzített terhelés ehhez az előfizetéshez.</span>'}</section>
        <section class="st-pz-kartya pad"><label class="st-kapcs"><span><b>Lemondás-emlékeztető</b><em>3 nappal a terhelés előtt szólunk az Áttekintésen</em></span>
            <input type="checkbox" data-pzstemlek${x.emlek ? ' checked' : ''}><i></i></label></section>
        <div class="st-ef-g"><button type="button" data-pzstefszerk>Szerkesztés</button><button type="button" class="ki" data-pzstefvege>Megszűnt</button></div>`;
    const p = stPanel(esc(x.n), belso());
    p.addEventListener('change', e => { if(e.target.matches('[data-pzstemlek]')){ x.emlek = e.target.checked; if(!x.emlek) delete x.emlek; pzSaveTorzs(); } });
    p.addEventListener('click', e => {
        if(e.target.closest('[data-pzstefszerk]')){ pzNyilv = 'elofiz'; pzTorzsModal(i); return; }
        if(e.target.closest('[data-pzstefvege]')){ if(!confirm(`Megszűnt a(z) „${x.n}” előfizetés? Kikerül a listából (a korábbi tételek maradnak).`)) return;
            pzTorzsGet().elofiz.splice(i, 1); pzSaveTorzs(); stPanelZar(); if(pzView === 'nyilv') renderPzTorzs(); }
    });
}
document.addEventListener('click', e => {
    const r = e.target.closest('#pzTorzs [data-pztorzsi]');
    if(r && pzNyilv === 'elofiz' && window.stoaAktiv && window.stoaAktiv() && !e.target.closest('[data-pztorzsdel]')){ e.stopPropagation(); e.preventDefault(); pzStElofizReszl(+r.dataset.pztorzsi); }
}, true);
document.addEventListener('click', e => {
    const k = e.target.closest('[data-pzstkatr]'); if(k){ pzStKatReszl(k.dataset.pzstkatr); return; }
    const t = e.target.closest('[data-pzstkrt]'); if(t){ const id = t.dataset.pzstkrt; const x = Object.values(pzTranz).flat().find(y => y && y.id === id); if(x) pzTetelModal(x); }
});
// Egységes hónapváltó (Stoa): az utolsó két hónap + „Ez a hónap”; régebbi hónapnál az előtte lévő, a kiválasztott és a mai.
function pzHoValtoHtml(){
    const ma = pzMaHo();
    let l = [pzHoLep(ma, -2), pzHoLep(ma, -1), ma];
    if(!l.includes(pzTHo)) l = [pzHoLep(pzTHo, -1), pzTHo, ma];
    return `<div class="st-hovalto" role="group" aria-label="Hónap">${l.map(h =>
        `<button type="button" data-pzmho="${h}"${h === pzTHo ? ' class="on" aria-current="true"' : ''}>${h === ma ? 'Ez a hónap' : PZ_HO_ROV[+h.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase())}</button>`).join('')}
        <button type="button" class="tobb" data-pzhovalaszt aria-label="Más hónap"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div>`;
}
// Okos jelzés (✕-szel elrejthető): a kért lemondás-emlékeztető. A keretek állása a kártyájukon látszik.
// A többi közelgő terhelés a „Közelgő kifizetések” kártyán van.
const pzJelzRejt = () => { try { return JSON.parse(localStorage.getItem('stoa_pz_jelz') || '[]'); } catch(e){ return []; } };
function pzStoaJelzesek(ho, lista, fizet){
    const l = [];
    if(ho === pzMaHo()){
        const em = pzFixek(ho).filter(x => x.tip === 'elofiz' && (pzTorzsGet().elofiz[x.ei] || {}).emlek).map(x => ({ ...x, h: pzHatra(x.nap) })).find(x => x.h <= 3 && !pzFixMegvan(x, ho));
        if(em) l.push({ id:'em-' + ho + pzSlug(em.n), ik:'ismetles', szoveg:`Lemondanád? ${em.n} ${pzHatraSzo(em.h)} terhel · ${pzFt(em.o)} Ft`, akt:'Előfizetések', nez:'elofiz' });
    }
    const rejt = pzJelzRejt();
    return l.filter(x => !rejt.includes(x.id)).slice(0, 2).map(x => `<div class="st-jelzes">${pzSvg(x.ik)}<span>${esc(x.szoveg)}</span>
        <button type="button" data-pzview="${x.nez}">${x.akt}</button><button type="button" class="x" data-pzjelzrejt="${esc(x.id)}" aria-label="Elrejtés">✕</button></div>`).join('');
}
document.addEventListener('click', e => {
    const r = e.target.closest('[data-pzjelzrejt]');
    if(r){ const l = pzJelzRejt(); l.push(r.dataset.pzjelzrejt); try { localStorage.setItem('stoa_pz_jelz', JSON.stringify(l.slice(-40))); } catch(_){} r.closest('.st-jelzes').remove(); return; }
    const a = e.target.closest('[data-pzaramho]');
    if(a){ pzAramSel = a.dataset.pzaramho; renderPzAttek('aram'); return; }
    if(e.target.closest('[data-pzhovalaszt]')){
        const inp = document.createElement('input'); inp.type = 'month'; inp.value = pzTHo;
        inp.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:50%;top:50%';
        document.body.appendChild(inp);
        inp.addEventListener('change', () => { if(inp.value){ pzTHo = inp.value; pzAKat = ''; pzFrissit(); } inp.remove(); });
        inp.addEventListener('blur', () => setTimeout(() => inp.remove(), 300));
        try { inp.showPicker(); } catch(_){ inp.focus(); inp.click(); }
    }
});
async function renderPzAttek(csak){
    const host = document.getElementById('pzAttek'); if(!host) return;
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const ho = pzTHo, elozo = pzHoLep(ho, -1);
    await pzLoadKat(); await pzLoadTorzs();
    await pzLoadTranz(ho); await pzLoadTranz(elozo);
    if(pzAdatIgeret) await pzAdatIgeret;
    if(pzView !== 'attek') return;            // közben fület váltott
    pzSyncTervezo(ho);

    const lista = pzTranz[ho] || [];
    const be = pzHoOssz(ho, true),  beE = pzHoOssz(elozo, true);
    const ki = pzHoOssz(ho, false), kiE = pzHoOssz(elozo, false);
    const megt = be - ki, megtE = beE - kiE;
    const torzs = pzTorzsGet();
    const honev = PZ_MONTHS[+ho.slice(5,7) - 1].toLowerCase();
    const ev = +ho.slice(0, 4);

    // --- kiadás-fánk: a 7 legnagyobb kategória + a többi ---
    const bont = new Map();
    for(const t of lista.filter(pzKi)) bont.set(t.k || 'Egyéb', (bont.get(t.k || 'Egyéb') || 0) + (t.o || 0));
    const sorrend = [...bont.entries()].sort((a,b) => b[1] - a[1]);
    const foSzel = sorrend.slice(0, 7), tobbi = sorrend.slice(7);
    const hasznalt = new Set();
    const szeletek = foSzel.map(([n, v]) => {
        const ik = pzIkon(n);
        // Ugyanaz a színcsalád két szeletnél összefolyna: a második a következő szabadot kapja.
        let c = ik.c; if(hasznalt.has(c)) c = Object.keys(PZ_SZIN_EROS).find(k => !hasznalt.has(k) && k !== 'szurke') || c;
        hasznalt.add(c);
        return { kulcs:n, nev:n, v, szin:PZ_SZIN_EROS[c] || '#8a97a8', ikon:ik.i, c };
    });
    if(tobbi.length) szeletek.push({ kulcs:'__tobbi', nev:`Többi (${tobbi.length})`, v:tobbi.reduce((s,x) => s + x[1], 0), szin:'#cbd3de', ikon:'doboz', c:'szurke' });
    const aktivSz = szeletek.find(s => s.kulcs === pzAKat);
    const alBontas = aktivSz ? (() => {
        const m = new Map();
        const tetel = aktivSz.kulcs === '__tobbi' ? lista.filter(t => pzKi(t) && tobbi.some(x => x[0] === (t.k || 'Egyéb')))
                                                  : lista.filter(t => pzKi(t) && (t.k || 'Egyéb') === aktivSz.kulcs);
        for(const t of tetel){ const k = aktivSz.kulcs === '__tobbi' ? (t.k || 'Egyéb') : (t.a || 'Nincs alkategória'); m.set(k, (m.get(k) || 0) + (t.o || 0)); }
        return [...m.entries()].sort((a,b) => b[1] - a[1]);
    })() : [];

    // --- vagyon-megoszlás ---
    const VAGYON_SZIN = { tarca:'#3b82f6', befektetes:'#8b5cf6', keszpenz:'#14b8a6', ingatlan:'#f59e0b', egyeb:'#8a97a8' };
    const vagySzel = [
        { kulcs:'tarca', nev:'Pénztárcák', v: Math.max(0, pzTarcaOssz()), szin:VAGYON_SZIN.tarca, ikon:'penztarca', c:'kek' },
        ...PZ_VAGYON_TIP.map(([k, l]) => ({ kulcs:k, nev:l,
            v: torzs.vagyon.filter(x => (x.tipus || 'egyeb') === k).reduce((s,x) => s + (x.o || 0), 0),
            szin:VAGYON_SZIN[k], ikon:{ befektetes:'grafikon', keszpenz:'penz', ingatlan:'otthon', egyeb:'doboz' }[k], c:'szurke' })),
    ].filter(x => x.v > 0);
    const eszkoz = vagySzel.reduce((s,x) => s + x.v, 0);

    // --- közelgő fizetések, legutóbbi tételek ---
    const fizet = pzFixek(pzMaHo()).map(x => ({ ...x, h: pzHatra(x.nap), kesz: pzFixMegvan(x, pzMaHo()) }))
        .sort((a,b) => a.h - b.h).slice(0, 5);
    const utolso = lista.map((t, i) => ({ ...t, _i:i })).sort((a,b) => String(b.d).localeCompare(String(a.d)) || b._i - a._i).slice(0, 6);

    const csempe = (szin, ikon, cim, ertek, alatta) => `
        <div class="pz-a-kpi"><i class="pz-a-kpi-ik" style="--k:${szin}">${pzSvg(ikon)}</i>
            <div><span class="c">${cim}</span><b>${ertek}</b><span class="s">${alatta}</span></div></div>`;
    const jel = n => (n < 0 ? '−' : '') + pzFt(Math.abs(n));

    const W = {
        kpi: `<div class="pz-a-kpis">
        ${csempe('#1fa37a', 'bank', 'Nettó vagyon', jel(pzNetto()) + ' Ft', `${pzFt(pzEszkoz())} eszköz − ${pzFt(pzTartozas())} tartozás`)}
        ${csempe('#3b82f6', 'penz', 'Bevétel · ' + honev, pzFt(be) + ' Ft', `${pzValtozas(be, beE, true)} az előző hónaphoz`)}
        ${csempe('#f0645f', 'taska', 'Kiadás · ' + honev, pzFt(ki) + ' Ft', `${pzValtozas(ki, kiE, false)} az előző hónaphoz`)}
        ${csempe('#7c5cff', 'erme', 'Megtakarítás', jel(megt) + ' Ft', `${be ? Math.round(megt / be * 100) : 0}% a bevételből · ${pzValtozas(megt, megtE, true)}`)}
    </div>`,
        // A számlák más kinézetet kapnak, mint a kimutatások: bankkártya-szerű lapok a tárca színében.
        tarca: torzs.penztarca.length ? `<section class="pz-a-szamlak">
            <div class="pz-a-szamlak-fej"><h4>Számlák</h4><span>${torzs.penztarca.length} tárca · <b>${jel(pzTarcaOssz())} Ft</b></span>
                <button type="button" class="pz-egy-g" data-pzegyeztet>${pzEgyRegi() ? '<i class="pz-egy-pont"></i>' : ''}Egyeztetés</button>
                <a class="link" href="#" data-pzview="tarca">Kezelés ↗</a></div>
            <div class="pz-a-szamla-sor">${torzs.penztarca.map((w, i) => `
            <button type="button" class="pz-a-szamla" data-pztarca="${i}" title="${esc(w.n)} – szerkesztés" style="--k:${['#2563eb','#0f766e','#7c3aed','#b45309','#be185d','#15803d'][i % 6]}">
                <span class="f"><i>${pzSvg(w.ikon || pzTarcaTip(w.tipus)[2])}</i><em>${esc(pzTarcaTip(w.tipus)[1])}</em></span>
                <span class="n">${esc(w.n)}</span>
                <b class="${(w.o || 0) < 0 ? 'minusz' : ''}">${jel(w.o || 0)} Ft</b></button>`).join('')}</div></section>`
            : `<section class="card pz-a-kartya"><div class="pz-ures">Még nincs pénztárca. <a class="link" href="#" data-pzview="tarca">Felvétel ↗</a></div></section>`,
        aram: `<section class="card pz-a-kartya">
            <div class="pz-a-fej"><h4>Havi pénzáramlás</h4><span>${ev} · a naplóból és a tervezőből</span></div>
            <div class="pz-a-aram">${pzAramChart(pzRows(ev), +ho.slice(5,7) - 1)}</div>
        </section>`,
        kat: `<section class="card pz-a-kartya">
            <div class="pz-a-fej"><h4>Kiadások kategóriánként</h4><span>${honev}</span></div>
            <div class="pz-a-fankwrap">
                ${pzFank(szeletek, aktivSz
                    ? `<span>${esc(aktivSz.nev)}</span><b>${pzFt(aktivSz.v)} Ft</b><em>${Math.round(aktivSz.v / (ki || 1) * 100)}%</em>`
                    : `<span>összesen</span><b>${pzFt(ki)} Ft</b>`, { ikonok:true, aktiv:pzAKat, cim:'Kiadások kategóriánként', ures:'Ebben a hónapban még nincs kiadás.' })}
                ${szeletek.length ? `<div class="pz-a-leg">${szeletek.map(s => `
                    <button type="button" class="pz-a-leg-sor${pzAKat === s.kulcs ? ' on' : ''}" data-pzakat="${esc(s.kulcs)}" aria-expanded="${pzAKat === s.kulcs}">
                        <i class="pz-a-potty" style="background:${s.szin}"></i>${pzIk(s.ikon, s.c)}
                        <span class="n">${esc(s.nev)}</span><span class="p">${Math.round(s.v / ki * 100)}%</span><b>${pzFt(s.v)} Ft</b></button>
                    ${pzAKat === s.kulcs ? `<div class="pz-a-al">${alBontas.map(([n, v]) => `
                        <div class="pz-a-al-sor"><span>${esc(n)}</span><span class="sv"><i style="width:${Math.max(3, Math.round(v / alBontas[0][1] * 100))}%;background:${s.szin}"></i></span><b>${pzFt(v)} Ft</b></div>`).join('')}</div>` : ''}`).join('')}
                    <p class="pz-a-tipp">Kattints egy kategóriára az alkategóriák bontásához.</p></div>` : ''}
            </div>
        </section>`,
        vagyon: `<section class="card pz-a-kartya">
            <div class="pz-a-fej"><h4>Vagyon megoszlása</h4><a class="link" href="#" data-pzview="vagyon">Kezelés</a></div>
            <div class="pz-a-fankwrap">
                ${pzFank(vagySzel, `<span>eszközök</span><b>${pzFt(eszkoz)} Ft</b>`, { cim:'Vagyon megoszlása', ures:'Még nincs vagyonelem vagy tárca.' })}
                ${vagySzel.length ? `<div class="pz-a-leg">${vagySzel.map(s => `
                    <div class="pz-a-leg-sor statik"><i class="pz-a-potty" style="background:${s.szin}"></i>${pzIk(s.ikon, s.c)}
                        <span class="n">${esc(s.nev)}</span><span class="p">${Math.round(s.v / eszkoz * 100)}%</span><b>${pzFt(s.v)} Ft</b></div>`).join('')}
                    ${pzTartozas() ? `<div class="pz-a-leg-sor statik tartozas">${pzIk('bank','piros')}<span class="n">Hitelek (tartozás)</span><span class="p"></span><b class="pz-down">−${pzFt(pzTartozas())} Ft</b></div>` : ''}
                </div>` : ''}
            </div>
        </section>`,
        cel: `<section class="card pz-a-kartya">
            <div class="pz-a-fej"><h4>Pénzügyi célok</h4><a class="link" href="#" data-pzview="cel">Összes</a></div>
            ${torzs.cel.length ? `<div class="pz-a-celok">${torzs.cel.map((c, i) => {
                const p = c.cel ? Math.min(100, Math.round((c.jelen || 0) / c.cel * 100)) : 0;
                return `<div class="pz-a-cel">${pzGyuru(p, 76, PZ_CEL_SZIN[i % PZ_CEL_SZIN.length])}
                    <b>${esc(c.n || '—')}</b><span>${pzFt(c.jelen)} / ${pzFt(c.cel)} Ft</span></div>`; }).join('')}</div>`
            : `<div class="pz-ures">Még nincs pénzügyi cél.<br><a class="link" href="#" data-pzview="cel">Cél felvétele ↗</a></div>`}
        </section>`,
        fiz: `<section class="card pz-a-kartya">
            <div class="pz-a-fej"><h4>Közelgő kifizetések</h4><a class="link" href="#" data-pzview="elofiz">Összes</a></div>
            ${fizet.length ? `<div class="pz-a-lista">${fizet.map(x => `
                <div class="pz-a-li">${(pzNevLogo(x.n, 'pz-ikon') || pzIk(x.ik, x.c))}<span class="n">${esc(pzNevRovid(x.n))}<em>${x.kesz ? (x.ev ? 'idén rögzítve' : 'ebben a hónapban rögzítve') : pzHatraSzo(x.h)} · ${x.nap}.${x.ev ? ' · éves' : ''}</em></span><b>${pzFt(x.o)} Ft</b></div>`).join('')}</div>`
            : `<div class="pz-ures">Nincs előfizetés vagy törlesztő.<br><a class="link" href="#" data-pzview="elofiz">Felvétel ↗</a></div>`}
        </section>`,
        utolso: `<section class="card pz-a-kartya">
            <div class="pz-a-fej"><h4>Legutóbbi tételek</h4><a class="link" href="#" data-pzview="naplo">Összes tranzakció</a></div>
            ${utolso.length ? `<div class="pz-a-lista">${utolso.map(t => { if(t.t === 'atu'){ const a = pzTarcaOf(t.p), b2 = pzTarcaOf(t.p2); return `
                <button type="button" class="pz-a-li" data-pztid="${esc(t.id)}">${pzAtuAvHtml(t) || pzIk('atutal', 'kek')}
                    <span class="n">${esc(pzNevRovid(t.m) || 'Átutalás')}<em>${esc(pzNapCim(t.d))} · ${esc(a ? a.n : '?')} → ${esc(b2 ? b2.n : '?')}</em></span>
                    <b class="pz-atu-o">${pzFt(t.o)} Ft</b></button>`; } const ik = pzIkon(t.k); return `
                <button type="button" class="pz-a-li" data-pztid="${esc(t.id)}">${pzTetelIkHtml(t, ik, 'pz-a-av') || pzIk(ik.i, ik.c)}
                    <span class="n">${esc(pzNevRovid(t.m) || t.a || t.k)}${pzCimkekHtml(t, '', pzNapCim(t.d))}</span>
                    <b class="${t.t === 'bev' ? 'pz-up' : ''}">${t.t === 'bev' ? '+' : '−'}${pzFt(t.o)} Ft</b></button>`; }).join('')}</div>`
            : `<div class="pz-ures">Ebben a hónapban még nincs tétel.</div>`}
        </section>`,
    };
    // ---- Stoa („Óceán”) Összkép: a terv szerinti kártyák ugyanazokkal a kulcsokkal,
    // így az Elrendezés-szerkesztő (sorrend, méret, láthatóság) tovább működik. ----
    const stoa = !!(window.stoaAktiv && window.stoaAktiv());
    if(stoa){
        // A bevétel és a kiadás a „Bevétel és kiadás” kártyán van, külön csempe nem kell.
        W.kpi = '';
        const koz = pzKozelgok(), koz10 = koz.filter(x => x.h <= 10);
        W.fiz = `<section class="pu-k"><div class="pu-fej"><h3>Közelgő kifizetések</h3><button type="button" class="pu-l" data-pzview="elofiz">Összes</button></div>
            ${koz.length ? `<div>${koz.slice(0, 4).map(x => `<div class="pu-sor">${pzNevLogo(x.n, 'pu-tlogo') || puIk(x.ik)}<span class="n"><b>${esc(pzNevRovid(x.n))}</b><em>${x.mikor}</em></span><b class="o">${puFt(x.o || 0)}</b></div>`).join('')}</div>
                <div class="pu-lab"><span>A következő 10 napban</span><b>${puFt(koz10.reduce((a, x) => a + (x.o || 0), 0))}</b></div>`
            : '<p class="pu-ures">Nincs közelgő előfizetés vagy törlesztő.</p>'}</section>`;
        // Hat hónap: az oszlop a bevétel, benne a kiadás; ami fölötte marad, az a megtakarítás. Egy hónapra koppintva annak a számai látszanak.
        const hat = []; for(let h = ho, i = 0; i < 6; i++, h = pzHoLep(h, -1)) hat.unshift(h);
        const evSor = {}; const sorOf = h => { if(h === ho) return { bev: be, kolt: ki }; const y = +h.slice(0, 4); evSor[y] = evSor[y] || pzRows(y); return evSor[y][+h.slice(5, 7) - 1] || {}; };
        const aram = hat.map(h => { const r = sorOf(h); return { h, be: r.bev || 0, ki: r.kolt || 0 }; });
        const aMax = Math.max(1, ...aram.map(a => Math.max(a.be, a.ki)));
        if(pzAramHo !== ho){ pzAramHo = ho; pzAramSel = ''; }      // hónapváltáskor a kiemelés visszaáll
        const sel = aram.find(a => a.h === pzAramSel) || aram[aram.length - 1], selE = sel.h === ho ? { bev: beE, kolt: kiE } : sorOf(pzHoLep(sel.h, -1));
        const pct = (m, e) => e && Math.round((m - e) / Math.abs(e) * 100) === 0 ? 'ugyanannyi, mint az előző hónapban' : e ? `${m >= e ? '+' : '−'}${Math.abs(Math.round((m - e) / Math.abs(e) * 100))}% az előző hónaphoz` : 'nincs előző havi adat';
        const mar = sel.be - sel.ki, e3 = v => { const x = Math.round(v / 1000); return `${x < 0 ? '−' : '+'}${pzFt(Math.abs(x))} e`; };
        const selR = pzRows(+sel.h.slice(0, 4))[+sel.h.slice(5, 7) - 1] || {}, bevO = { bevFo: 0, bevOvb: 0, bevExtra: 0 };
        if(sel.h === ho) for(const t of lista) if(pzBe(t)){ const c = { fo: 'bevFo', ovb: 'bevOvb' }[pzBevCel(t.k)] || 'bevExtra'; bevO[c] += t.o || 0; }
        const bevL = [['bevFo', 'epulet', 'Főállás', selR.bevFoT], ['bevOvb', 'iroda', 'Mellékállás', selR.bevOvbT], ['bevExtra', 'penz', 'Extra', null]]
            .map(([f, ik, n, terv]) => ({ ik, n, terv, o: sel.h === ho ? bevO[f] || (lista.length ? 0 : selR[f] || 0) : selR[f] || 0 })).filter(x => x.o || x.terv);
        const mibol = `<div class="pu-mibol"><h4>Miből jött</h4>${bevL.length ? bevL.map(x => `<div class="pu-sor">${puIk(x.ik, 'jo')}<span class="n"><b>${x.n}</b>${x.terv ? `<em>terv: ${puFt(x.terv)}</em>` : ''}</span><b class="o">${puFt(x.o)}</b></div>`).join('') : '<p class="pu-ures">Nincs rögzített bevétel.</p>'}</div>`;
        W.aram = `<section class="pu-k"><div class="pu-aram-g"><div class="pu-aram-b"><div class="pu-fej"><h3>Bevétel és kiadás${sel.h !== ho ? ` <span>${esc(pzHoNev(sel.h).toLowerCase())}</span>` : ''}</h3><span class="pu-jelm"><span><i class="ki"></i>Kiadás</span><span><i class="ma"></i>Megmaradt</span></span></div>
            <div class="pu-stat"><div><em>Bevétel</em><b>${puFt(sel.be)}</b><span>${pct(sel.be, selE.bev)}</span></div><div><em>Kiadás</em><b>${puFt(sel.ki)}</b><span>${pct(sel.ki, selE.kolt)}</span></div>
                <div><em>${mar < 0 ? 'Hiány' : 'Megmaradt'}</em><b class="${mar < 0 ? 'pu-rossz' : ''}">${mar > 0 ? '+' : ''}${puFt(mar)}</b><span>${sel.be ? `a bevétel ${Math.round(mar / sel.be * 100)}%-a` : 'nincs bevétel'}</span></div></div>
            <div class="pu-aram2"><div class="pu-osz">${aram.map(a => { const m = a.be - a.ki, van = a.be || a.ki; return `<button type="button" data-pzaramho="${a.h}" class="${a === sel ? 'on' : ''}" aria-pressed="${a === sel}" aria-label="${esc(pzHoNev(a.h))}: bevétel ${puFt(a.be)}, kiadás ${puFt(a.ki)}">
                <em class="${m < 0 ? 'pu-rossz' : ''}">${van ? e3(m) : '–'}</em><i class="ma" style="height:calc(var(--pu-ah, 160px) * ${(Math.max(0, m) / aMax).toFixed(4)})"></i><i class="ki" style="height:calc(var(--pu-ah, 160px) * ${(a.ki / aMax).toFixed(4)})"></i><span>${PZ_HO_ROV[+a.h.slice(5, 7) - 1].replace('.', '').replace(/^./, c => c.toUpperCase())}</span></button>`; }).join('')}</div></div></div>${mibol}</div></section>`;   // a „Miből jött” külön oszlop, a doboz teljes magasságában
        W.kat = puKeretKartya(ho);
        W.cel = `<section class="pu-k"><div class="pu-fej"><h3>Megtakarítási célok</h3><button type="button" class="pu-l" data-pzview="cel">Összes</button></div>
            ${torzs.cel.length ? `<div class="pu-celok">${torzs.cel.slice(0, 4).map(c => { const p = c.cel ? Math.min(100, Math.round((c.jelen || 0) / c.cel * 100)) : 0;
                return `<div><span class="f"><b>${esc(c.n || '—')}</b><b>${p}%</b></span><span class="cs"><i style="width:${p}%"></i></span><em>${pzFt(c.jelen || 0)} / ${puFt(c.cel || 0)}</em></div>`; }).join('')}</div>`
            : ''}</section>`;
        if(!torzs.cel.length) W.cel = '<div class="pu pu-ujcel"><button type="button" class="pu-l" data-pzview="cel">+ Megtakarítási cél</button></div>';
        if(stoa && !pzAEdit) delete W.cel;     // gépen a célok a bal oldali menüben vannak („Megtakarítási célok”), az Áttekintésen nem kellenek
        W.vagyon = `<button type="button" class="pu-k pu-netto" data-pzview="vagyon"><span><em>Nettó vagyon</em><b>${puFt(pzNetto())}</b></span><span class="r">${puFt(pzEszkoz())} eszköz − ${puFt(pzTartozas())} tartozás</span>${puNyil}</button>`;
    }
    // Telefonos hős (RevC): középen nagyban a számlák (tárcák) összesített egyenlege –
    // a vagyon (ingatlan, befektetés, hitel) nem, az a Vagyon oldalon látszik –,
    // alatta a tárcák gombja, utána a hónapok.
    const tarcaDb = torzs.penztarca.length, szamlak = pzTarcaOssz();
    let hos = `<div class="pz-a-mfej">
        <div class="pz-a-hos"><span class="c">Számlák egyenlege</span>
            <b>${szamlak < 0 ? '−' : ''}${pzFt(Math.abs(szamlak))}<small> Ft</small></b>
            <button type="button" class="pz-a-hos-gomb" data-pzview="tarca">${pzSvg('bank')}${tarcaDb ? tarcaDb + ' tárca' : 'Tárca felvétele'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></div>
        ${pzMobHokHtml('pzAMhok')}</div>`;
    if(stoa){
        hos = `${puHosHtml(pzKoltheto(ho), be, ki)}
        ${pzStoaJelzesek(ho, lista, fizet)}
        ${pzHoValtoHtml()}`;
    }
    const html = `${hos}
    ${pzAEdit ? `<div class="pz-a-edit-info">Húzd a kártyákat a fogantyúnál (⠿) a helyükre, vagy használd a nyilakat. A „Látszik” gombbal elrejted / megjeleníted, a ⅓ · ⅔ · ▬ gombokkal a szélességét állítod (a sor harmada, kétharmada vagy egésze).</div>` : ''}

    <div class="pz-a-racs${pzAEdit ? ' szerk' : ''}${stoa && !pzAEdit && !torzs.attek2 ? ` alap${torzs.cel.length ? '' : ' nincscel'}` : ''}">${pzAElrendezes().map(([k, rejtett, meret], i, arr) => {
        if(rejtett && !pzAEdit) return '';
        if(!W[k]) return '';
        const [, cim] = PZ_A_WIDGET.find(x => x[0] === k);
        return `<div class="pz-a-w m${meret}${rejtett ? ' rejtett' : ''}" data-pzw="${k}" data-meret="${meret}"${pzAEdit ? ' draggable="true"' : ''}>
            ${pzAEdit ? `<div class="pz-a-wbar">
                <span class="fogo" title="Húzd">⠿</span><b>${esc(cim)}</b>
                <button type="button" data-pzwfel="${k}" ${i ? '' : 'disabled'} title="Feljebb" aria-label="Feljebb">↑</button>
                <button type="button" data-pzwle="${k}" ${i < arr.length - 1 ? '' : 'disabled'} title="Lejjebb" aria-label="Lejjebb">↓</button>
                <span class="pz-a-meretek" role="group" aria-label="Méret">${PZ_A_MERET.map(([n, jel, cim]) =>
                    `<button type="button" data-pzwmeret="${k}" data-n="${n}" class="${meret === n ? 'on' : ''}" title="${cim}" aria-pressed="${meret === n}">${jel}</button>`).join('')}</span>
                <button type="button" data-pzwrejt="${k}" class="${rejtett ? '' : 'on'}" title="${rejtett ? 'Megjelenítés' : 'Elrejtés'}" aria-pressed="${!rejtett}">${rejtett ? 'Rejtve' : 'Látszik'}</button>
            </div>` : ''}
            ${W[k]}</div>`;
    }).join('')}</div>`;
    if(csak){
        const t = document.createElement('div'); t.innerHTML = html;
        const uj = t.querySelector(`[data-pzw="${csak}"]`), regi = host.querySelector(`[data-pzw="${csak}"]`);
        if(uj && regi){ regi.replaceWith(uj); if(csak === 'kat') puSzink(); return; }
    }
    host.innerHTML = html;
    if(stoa && typeof pzAkHtml === 'function'){ try { host.insertAdjacentHTML('afterbegin', pzAkHtml(ho)); } catch(e){ console.error(e); } }
    { const zb = pzZarasBanner() + pzFigyHtml(); if(zb) host.insertAdjacentHTML('afterbegin', zb); }
    pzMobHokGorget('pzAMhok');
    pzAramIgazit();
    if(stoa) puSzink();
}

// A pénzáramlás magassága a kártyához: megméri, mennyi szabad hely maradt a
// diagram alatt (a sor magasságát egy szomszéd kártya is adhatja), és akkorára
// rajzolja újra. Legalább az alapmagasság marad, így nem zsugorodik össze.
function pzAramIgazit(){
    const w = document.querySelector('#pzAttek .pz-a-w[data-pzw="aram"]');
    const hely = w && w.querySelector('.pz-a-aram'), svg = hely && hely.querySelector('svg');
    if(!svg || !pzAramUtolso) return;
    const kartya = w.querySelector('.pz-a-kartya');
    const alsoPad = parseFloat(getComputedStyle(kartya).paddingBottom) || 0;
    const sr = svg.getBoundingClientRect(), kr = kartya.getBoundingClientRect();
    if(!sr.width) return;
    const cel = sr.height + (kr.bottom - alsoPad - sr.bottom);
    const H = Math.max(290, Math.min(640, Math.round(980 * cel / sr.width)));
    if(Math.abs(H - +(hely.querySelector('.pz-a-chart').dataset.h || 290)) < 4) return;
    hely.innerHTML = pzAramChart(pzAramUtolso.rows, pzAramUtolso.kiemelt, H);
}
{ let ido = null; window.addEventListener('resize', () => {
    clearTimeout(ido); ido = setTimeout(() => { if(pzView === 'attek'){
        // Előbb vissza az alapra, hogy a sor a többi kártyához mérődjön, ne a korábbi, nagyobb diagramhoz.
        const hely = document.querySelector('#pzAttek .pz-a-aram');
        if(hely && pzAramUtolso){ hely.innerHTML = pzAramChart(pzAramUtolso.rows, pzAramUtolso.kiemelt); }
        pzAramIgazit();
    } }, 150); }); }

// Elrendezés-szerkesztő: gombok és húzás. Telefonon a húzás (HTML5 drag)
// nem működik – ott a ↑↓ nyilak rendeznek.
(function(){
    const host = document.getElementById('pzAttek'); if(!host) return;
    host.addEventListener('click', e => {
        const b = e.target.closest('[data-pzwfel],[data-pzwle],[data-pzwmeret],[data-pzwrejt]'); if(!b) return;
        e.stopPropagation();
        const el = pzAElrendezes();
        const k = b.dataset.pzwfel || b.dataset.pzwle || b.dataset.pzwmeret || b.dataset.pzwrejt;
        const i = el.findIndex(x => x[0] === k); if(i < 0) return;
        if(b.dataset.pzwfel && i > 0) [el[i-1], el[i]] = [el[i], el[i-1]];
        else if(b.dataset.pzwle && i < el.length - 1) [el[i+1], el[i]] = [el[i], el[i+1]];
        else if(b.dataset.pzwmeret) el[i][2] = +b.dataset.n;
        else if(b.dataset.pzwrejt) el[i][1] = !el[i][1];
        pzAMent(el);
    }, true);
    let huzott = null;
    const jelzo = () => host.querySelectorAll('.pz-a-w.cel-elotte, .pz-a-w.cel-utana').forEach(x => x.classList.remove('cel-elotte', 'cel-utana'));
    host.addEventListener('dragstart', e => {
        const w = e.target.closest('.pz-a-w'); if(!w || !pzAEdit) return;
        huzott = w.dataset.pzw; w.classList.add('huzas');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('application/x-sf-widget', huzott);
    });
    host.addEventListener('dragend', () => { huzott = null; jelzo(); host.querySelectorAll('.huzas').forEach(x => x.classList.remove('huzas')); });
    const hely = (e, w) => { const r = w.getBoundingClientRect();
        // Széles kártyánál a függőleges fele dönt, keskenynél a vízszintes.
        return w.dataset.meret === '3' ? (e.clientY > r.top + r.height / 2) : (e.clientX > r.left + r.width / 2); };
    host.addEventListener('dragover', e => {
        if(!huzott) return;
        const w = e.target.closest('.pz-a-w'); if(!w || w.dataset.pzw === huzott) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'move';
        jelzo(); w.classList.add(hely(e, w) ? 'cel-utana' : 'cel-elotte');
    });
    host.addEventListener('drop', e => {
        if(!huzott) return;
        const w = e.target.closest('.pz-a-w'); if(!w || w.dataset.pzw === huzott) return;
        e.preventDefault();
        const el = pzAElrendezes(), from = el.findIndex(x => x[0] === huzott);
        const [mozgo] = el.splice(from, 1);
        let to = el.findIndex(x => x[0] === w.dataset.pzw);
        if(hely(e, w)) to++;
        el.splice(to, 0, mozgo);
        huzott = null; jelzo(); pzAMent(el);
    });
})();

// Pénzáramlás: rámutatásra (és koppintásra) a hónap számai.
(function(){
    const host = document.getElementById('pzAttek'); if(!host) return;
    const mutat = e => {
        const w = e.target.closest('.pz-a-chart'); if(!w) return;
        const svg = w.querySelector('svg'), tip = w.querySelector('.pz-a-tip'), mut = w.querySelector('.pz-a-mut');
        const r = svg.getBoundingClientRect(), W = +w.dataset.w, bal = +w.dataset.bal, sav = +w.dataset.sav;
        const x = (e.clientX - r.left) / r.width * W;
        const i = Math.floor((x - bal) / sav);
        const adat = JSON.parse(w.dataset.pzaram || '[]')[i];
        if(!adat || (adat.bev == null && adat.ki == null)){ tip.hidden = true; mut.setAttribute('visibility', 'hidden'); return; }
        const cx = bal + i * sav + sav / 2;
        mut.setAttribute('x1', cx); mut.setAttribute('x2', cx); mut.setAttribute('visibility', 'visible');
        tip.innerHTML = `<b>${PZ_MONTHS[i]}</b>
            <span><i style="background:${PZ_SOROZAT.bev}"></i>Bevétel<em>${pzFt(adat.bev)} Ft</em></span>
            <span><i style="background:${PZ_SOROZAT.ki}"></i>Kiadás<em>${pzFt(adat.ki)} Ft</em></span>
            <span><i style="background:${PZ_SOROZAT.megt}"></i>Megtakarítás<em>${adat.megt == null ? '—' : (adat.megt < 0 ? '−' : '') + pzFt(Math.abs(adat.megt)) + ' Ft'}</em></span>`;
        tip.hidden = false;
        const bx = cx / W * r.width, jobbra = bx < r.width * 0.6;
        tip.style.left = (jobbra ? bx + 14 : bx - tip.offsetWidth - 14) + 'px';
        tip.style.top = '8px';
    };
    host.addEventListener('mousemove', mutat);
    host.addEventListener('click', e => { if(e.target.closest('.pz-a-chart')) mutat(e); });
    host.addEventListener('mouseleave', () => { host.querySelectorAll('.pz-a-tip').forEach(t => t.hidden = true); host.querySelectorAll('.pz-a-mut').forEach(m => m.setAttribute('visibility','hidden')); });
    host.addEventListener('mouseover', e => { if(!e.target.closest('.pz-a-chart')){ host.querySelectorAll('.pz-a-tip').forEach(t => t.hidden = true); } });
})();

// A Pénzügyek fejléce EGY sáv: cím, fülek (tabletta), a Tervező külön, a
// hónapléptető, és csak az adott fülhöz tartozó gombok ikonként. A korábbi
// három sáv (cím, fülek, hónap-kártya) kb. 170 px volt, ez kb. 55 px.
let pzFejTobbNyit = false;
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-pzfejtobb]');
    if(b){ pzFejTobbNyit = !pzFejTobbNyit; renderPzFej(); return; }
    if(pzFejTobbNyit){ pzFejTobbNyit = false; setTimeout(renderPzFej, 0); }   // a menüpont saját kezelője előbb lefut
});
const PZ_HO_ROV = ['jan.','febr.','márc.','ápr.','máj.','jún.','júl.','aug.','szept.','okt.','nov.','dec.'];
function renderPzFej(){
    const host = document.getElementById('pzFej'); if(!host) return;
    const fab = document.getElementById('pzFab');
    if(fab){ const van = ['attek', 'honap', 'naplo'].includes(pzView); fab.hidden = !van; document.getElementById('page-penzugyek').classList.toggle('pz-fab-van', van); }
    { const pg = document.getElementById('page-penzugyek'); if(pg) pg.dataset.pzv = pzView; }
    const akt = ['nyilv', 'terv'].includes(pzView) ? 'tobb' : pzView;
    document.querySelectorAll('#pzAlso [data-also]').forEach(b => { const on = b.dataset.also === akt; b.classList.toggle('on', on); if(on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const hoFul = ['attek','honap'].includes(pzView) || (pzView === 'naplo' && pzKerHat !== 'idoszak');
    const ikon = (id, ik, cim) => `<button type="button" class="pz-fej-ik" id="${id}" title="${cim}" aria-label="${cim}">${pzSvg(ik)}</button>`;
    const gombok = pzView === 'attek'
        ? (pzAEdit ? `<button type="button" class="btn" id="pzAAlap" title="Az eredeti sorrend és láthatóság">Visszaállítás</button>
                      <button type="button" class="btn primary pz-a-kesz" id="pzAEditBtn">Kész</button>`
                   : ikon('pzAEditBtn', 'racs', 'Elrendezés – a kártyák sorrendje, mérete, láthatósága'))
        : pzView === 'honap' ? ikon('pzKeretBtn', 'csuszka', 'Havi keretek') : '';
    // a ritkábban használt műveletek (kategóriák, importálás, szabályok…) egy „…” menüben, hogy a fejléc ne legyen zsúfolt
    const mp = (attr, ik, n) => `<button type="button" role="menuitem" ${attr}>${pzSvg(ik)}<span>${n}</span></button>`;
    const tobbMenu = `<span class="pz-fej-tobb-w"><button type="button" class="pz-fej-ik${pzFejTobbNyit ? ' on' : ''}" data-pzfejtobb title="További műveletek" aria-label="További műveletek" aria-expanded="${pzFejTobbNyit}"><svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg></button>
        ${pzFejTobbNyit ? `<span class="pz-fej-menu" role="menu">${mp('data-pzzaras=""', 'naptar', 'Havi zárás')}${mp('data-pzkatbtn', 'cimke', 'Kategóriák')}${mp('data-pzimportbtn', 'importal', 'Importálás (CSV)')}${['naplo', 'honap'].includes(pzView) ? mp('data-pzszabbtn', 'ismetles', 'Szabályok') + mp('data-pzduplabtn', 'ismetles', 'Duplikátumok') + mp('data-pztgossz=""', 'cimke', 'Címkék összesítője') : ''}</span>` : ''}</span>`;
    const [ev, ho] = pzTHo.split('-').map(Number);
    const hasz = pzHasznaltNyilv(), tobbi = PZ_NYILV.filter(([k]) => !hasz.includes(k));
    const nyOn = k => pzView === 'nyilv' && pzNyilv === k;
    const fulek = [...PZ_TABS.filter(([k]) => ['attek', 'honap', 'naplo'].includes(k)).map(([k, c]) => [k, c, k === pzView]),
        ...PZ_NYILV.filter(([k]) => hasz.includes(k)).map(([k, c]) => [k, c, nyOn(k)]),
        ...(tobbi.length ? [[tobbi.some(([k]) => k === pzNyilv) ? pzNyilv : tobbi[0][0], hasz.length ? 'Továbbiak' : 'Nyilvántartások', pzView === 'nyilv' && !hasz.includes(pzNyilv)]] : []),
        ['beall', 'Beállítások', pzView === 'beall']];
    if(window.stoaAktiv && window.stoaAktiv()){
        // Stoa: a terv fülsora – a célok és a kívánságok az Áttekintésről nyílnak.
        const fo = [['vagyon', 'Vagyon'], ['tarca', 'Pénztárcák'], ['elofiz', 'Előfizetések']];
        fulek.length = 0;
        fulek.push(['attek', 'Áttekintés', pzView === 'attek' || (pzView === 'nyilv' && PU_CEL_OLDAL.includes(pzNyilv))], ['naplo', 'Tranzakciók', pzView === 'naplo'], ['kimut', 'Kimutatás', pzView === 'kimut'], ['partner', 'Partnerek', pzView === 'partner'], ['honap', 'Havi keretek', pzView === 'honap'],
            ...fo.map(([k, c]) => [k, c, nyOn(k) || (k === 'vagyon' && pzView === 'nyilv' && pzNyilv !== 'tarca' && PZ_VAGYON_OLDAL.includes(pzNyilv))]),
            ['beall', 'Beállítások', pzView === 'beall']);
    }
    // telefonon a "Több" lapon is a használtak állnak elöl
    { const racs = document.querySelector('#pzTobb .sf-tobb-racs');
      if(racs) hasz.slice().reverse().forEach(k => { const b = racs.querySelector(`[data-pzview="${k}"]`); if(b) racs.prepend(b); }); }
    host.innerHTML = `
        <h2 class="pz-fej-cim">${window.stoaAktiv && window.stoaAktiv() ? esc(pzAloldalNev()) : 'Pénzügyek'}</h2>
        <div class="pz-pill" id="pzTabs" role="tablist">${fulek.map(([k, c, on]) =>
            `<button type="button" role="tab" class="${on ? 'on' : ''}" aria-selected="${on}" data-pzview="${k}">${c}</button>`).join('')}</div>
        <button type="button" class="pz-ter${pzView === 'terv' ? ' on' : ''}" data-pzview="terv" aria-pressed="${pzView === 'terv'}">Tervező</button>
        ${hoFul ? `<span class="pz-fej-val"></span>
        <div class="pz-fej-ho">
            <button type="button" data-pzho="${pzHoLep(pzTHo,-1)}" aria-label="Előző hónap">‹</button>
            <b><span class="hosszu">${ev}. ${PZ_MONTHS[ho-1].toLowerCase()}</span><span class="rovid">${ev}. ${PZ_HO_ROV[ho-1]}</span></b>
            <button type="button" data-pzho="${pzHoLep(pzTHo,1)}" aria-label="Következő hónap">›</button>
            ${pzTHo !== pzMaHo() ? `<button type="button" class="pz-fej-ma" data-pzho="${pzMaHo()}" title="Ugrás a mai hónapra">Ma</button>` : ''}
        </div>` : ''}
        <div class="pz-fej-gombok">${gombok}${tobbMenu}<button type="button" class="pz-fej-ik pz-fej-uj" data-pzuj title="Új tétel" aria-label="Új tétel"><svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round"><path d="M12 5v14M5 12h14"/></svg><span class="pu-uj-sz">Új tétel</span></button></div>
        ${pzBurgerHtml()}
        <h2 class="pz-fej-mcim">${esc(pzAloldalNev())}</h2>
        ${hoFul && !['naplo', 'attek', 'honap'].includes(pzView) ? pzMobHokHtml('pzFejMhok') : ''}`;
    pzMobHokGorget('pzFejMhok');
    sfMbCim('penzugyek', pzAloldalNev());
    if(typeof pzSbRajz === 'function') pzSbRajz();
    if(typeof pzFejVezerlok === 'function') pzFejVezerlok();
}
// ===== Stoa – Tranzakciók: bevételek és kiadások havonta (Spendee-minta) =====
// A betöltött hónapok tételeiből számol (átutalás és kimutatásból kihagyott tétel nélkül);
// a hiányzó hónapokat a háttérben betölti, és utána csak a grafikont rajzolja újra.
let pzEvGrafToltes = '';
function pzEvGrafAdat(ev){
    return Array.from({ length: 12 }, (_, i) => { const h = `${ev}-${String(i + 1).padStart(2, '0')}`, l = pzTranz[h];
        if(!l) return { h, bev: null, ki: null };
        let bev = 0, ki = 0; for(const t of l){ if(t.t === 'atu' || t.kh) continue; if(t.t === 'bev') bev += t.o || 0; else ki += t.o || 0; }
        return { h, bev, ki }; });
}
function pzEvGrafSvg(ev){
    const A = pzEvGrafAdat(ev), max = Math.max(1, ...A.map(x => Math.max(x.bev || 0, x.ki || 0)));
    const W = 760, H = 150, x0 = 46, sz = (W - x0) / 12, y = v => H - 22 - v / max * (H - 36);
    const ma = pzMaHo(), rov = ['Jan', 'Febr', 'Márc', 'Ápr', 'Máj', 'Jún', 'Júl', 'Aug', 'Szept', 'Okt', 'Nov', 'Dec'];
    const cimke = v => v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'e' : '0';
    let r = [0, .5, 1].map(f => `<path d="M${x0} ${y(max * f)} H${W}" stroke="#e8eef0" stroke-dasharray="3 4"/><text x="${x0 - 8}" y="${y(max * f) + 4}" font-size="10" fill="#8e9ab0" text-anchor="end">${cimke(max * f)}</text>`).join('');
    A.forEach((m, i) => { const x = x0 + i * sz + sz / 2;
        if(m.bev != null){ r += `<rect x="${x - 13}" y="${y(m.bev)}" width="12" height="${Math.max(0, H - 22 - y(m.bev))}" rx="4" fill="#2e9e6b"><title>${rov[i]}: +${pzFt(m.bev)} Ft</title></rect>`;
            r += `<rect x="${x + 1}" y="${y(m.ki)}" width="12" height="${Math.max(0, H - 22 - y(m.ki))}" rx="4" fill="#e0565b" opacity=".85"><title>${rov[i]}: −${pzFt(m.ki)} Ft</title></rect>`; }
        r += `<text x="${x}" y="${H - 4}" font-size="10.5" text-anchor="middle" fill="${m.h === ma ? '#1b2a4a' : '#8e9ab0'}" font-weight="${m.h === pzTHo ? 800 : 500}">${rov[i]}</text>`; });
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none" role="img" aria-label="Bevételek és kiadások havonta">${r}</svg>`;
}
function pzEvGrafHtml(){
    const ev = pzTHo.slice(0, 4), A = pzEvGrafAdat(ev);
    const hiany = A.filter(x => x.bev == null && x.h <= pzMaHo()).map(x => x.h);
    if(hiany.length && pzEvGrafToltes !== ev){ pzEvGrafToltes = ev;
        Promise.all(hiany.map(h => pzLoadTranz(h).catch(() => null))).then(() => { const g = document.getElementById('pzEvGraf'); if(g) g.innerHTML = pzEvGrafSvg(ev); }); }
    const bev = A.reduce((s, x) => s + (x.bev || 0), 0), ki = A.reduce((s, x) => s + (x.ki || 0), 0);
    return `<section class="card pz-evgraf"><div class="pz-evgraf-f"><b>Bevételek és kiadások · ${ev}</b>
        <span><i style="background:#2e9e6b"></i>Bevétel<i style="background:#e0565b"></i>Kiadás</span></div>
        <div id="pzEvGraf">${pzEvGrafSvg(ev)}</div></section>`;
}
// ===== Stoa: a Pénzügyek almenüje a fő oldalsávban (Spendee-minta) =====
// Gépen a Pénzügyekre lépve a Stoa főmenüje helyén a Pénzügyek almenüje jelenik meg
// (Vissza gombbal), alatta a Vagyon: a tárcák egyenleggel. Telefonon marad az alsó fülsáv.
let pzSbFo = false;            // a Vissza gombbal ideiglenesen a főmenü látszik
const PZ_SB_SVG = {
    attek: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>', naplo: '<path d="M4 7h13M13 3l4 4-4 4M20 17H7M11 13l-4 4 4 4"/>',
    kimut: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    partner: '<path d="M3 21V9l9-6 9 6v12M9 21v-7h6v7M3 9h18"/>',
    honap: '<path d="M3 5h18v16H3zM3 9h18M8 3v4M16 3v4"/>', tarca: '<path d="M3 7h18v12H3zM3 11h18M16 15h2"/>',
    elofiz: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', vagyon: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    kint: '<path d="M7 7h10v10M7 17 17 7"/>', cel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    kivan: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', terv: '<path d="M3 3h18v18H3zM3 9h18M9 21V9"/>',
    beall: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    vissza: '<path d="m15 6-6 6 6 6"/>', penz: '<path d="M3 7h18v12H3zM3 11h18M16 15h2"/>', plusz: '<path d="M12 5v14M5 12h14"/>' };
const pzSbIk = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PZ_SB_SVG[k]}</svg>`;
function pzSbRajz(){
    const sb = document.getElementById('sidebar'); if(!sb) return;
    const pg = document.getElementById('page-penzugyek');
    const kell = !!(window.stoaAktiv && window.stoaAktiv() && pg && !pg.hidden && innerWidth > 760);
    let m = document.getElementById('pzSbMenu');
    document.body.classList.toggle('pz-sb-aktiv', kell);
    if(window.sfAlmenuFomenu) window.sfAlmenuFomenu(kell);
    if(!kell){ if(m) m.remove(); return; }
    // az almenü a főmenü MELLETT, az oldalon belül egy bal oldali panelben (mint a Feladatok / Jegyzetek nézetei)
    const wrap = pg.querySelector('.page-wrap') || pg;
    if(!m || m.parentElement !== wrap){ if(m) m.remove(); m = document.createElement('aside'); m.id = 'pzSbMenu'; m.className = 'pz-sb pz-sb-lap'; wrap.prepend(m); }
    const on = k => pzView === k || (pzView === 'nyilv' && (pzNyilv === k || (k === 'cel' && PU_CEL_OLDAL.includes(pzNyilv)) || (k === 'vagyon' && pzNyilv !== 'tarca' && PZ_VAGYON_OLDAL.includes(pzNyilv))));
    const tarcak = pzTorzsData ? (pzTorzsGet().penztarca || []) : [];
    const elofDb = pzTorzsData ? (pzTorzsGet().elofiz || []).length : 0;
    const ossz = tarcak.reduce((x, w) => x + (w.o || 0), 0);
    const pont = (k, c, db) => `<button type="button" class="pz-sb-p${on(k) ? ' on' : ''}" data-pzsb="${k}">${pzSbIk(k)}<span>${c}</span>${db ? `<em>${db}</em>` : ''}</button>`;
    m.innerHTML = `<nav class="pz-sb-l"><span class="pu-csop">Ez a hónap</span>${pont('attek', 'Áttekintés')}${pont('naplo', 'Tranzakciók')}${pont('kimut', 'Kimutatás')}${pont('partner', 'Partnerek')}${pont('honap', 'Havi keretek')}
            <span class="pu-csop">Vagyon és tervek</span>${pont('vagyon', 'Vagyon')}${pont('tarca', 'Pénztárcák')}${pont('elofiz', 'Előfizetések', elofDb)}${pont('terv', 'Tervező')}</nav>
        ${tarcak.length ? `<div class="pz-sb-v"><div class="pu-sbo"><span>Tárcákban összesen</span><b>${pzFt(ossz)} Ft</b></div>
            ${tarcak.map(w => `<button type="button" class="pz-sb-t${pzView === 'naplo' && pzNTarca === w.id ? ' on' : ''}" data-pzsbtarca="${esc(w.id)}" title="${esc(w.n || '')} – tranzakciói">
                ${pzTarcaLogo(w, 'pz-sb-tl') || `<i class="pz-sb-ti">${esc(String(w.n || '?').slice(0, 1).toUpperCase())}</i>`}<span>${esc(w.n || '—')}</span><b${(w.o || 0) < 0 ? ' class="neg"' : ''}>${pzFt(w.o || 0)} Ft</b></button>`).join('')}
            <button type="button" class="pz-sb-uj" data-pzsb="tarca">${pzSbIk('plusz')}Tárca hozzáadása</button></div>` : ''}
        <nav class="pz-sb-l pu-sb-alul">${pont('beall', 'Beállítások')}</nav>`;
}
window.pzSbRajz = pzSbRajz;
document.addEventListener('click', e => {
    if(!e.target.closest) return;
    // a főmenü Pénzügyek pontjára kattintva mindig az almenü jön
    if(e.target.closest('#sidebar .nav a[data-page="penzugyek"]')){ pzSbFo = false; setTimeout(pzSbRajz, 0); return; }
    const m = e.target.closest('#pzSbMenu'); if(!m) return;
    if(e.target.closest('[data-pzsbvissza]')){ pzSbFo = true; pzSbRajz(); return; }
    const t = e.target.closest('[data-pzsbtarca]');
    if(t){ pzNTarca = t.dataset.pzsbtarca; pzView = 'naplo'; pzAEdit = false; renderPzView(); return; }
    const b = e.target.closest('[data-pzsb]'); if(!b) return;
    const v = b.dataset.pzsb; pzAEdit = false; pzJelol = false; pzJelolt.clear();
    if(PZ_NYILV.some(x => x[0] === v)){ pzView = 'nyilv'; pzNyilv = v; } else pzView = v;
    if(v === 'naplo') pzNTarca = '';
    renderPzView();
});
(() => { const pg = document.getElementById('page-penzugyek');
    if(pg) new MutationObserver(() => { if(pg.hidden) pzSbFo = false; pzSbRajz(); }).observe(pg, { attributes: true, attributeFilter: ['hidden'] }); })();
addEventListener('resize', () => pzSbRajz());
// ===== Gépen (almenüvel): egységes fejléc – bal oldalt az aloldal neve és egy rövid alcím,
// jobbra minden, ami a tartalmat szűri vagy váltja (kereső, hónapválasztó, Lista/Naptár,
// évválasztó …) és a lap gombjai. A fejléc a teljes szélességet kapja, alatta kezdődik
// az almenü és a tartalom. A vezérlőket a tartalomból áthelyezzük (a kezelőik a lapon
// figyelnek, így ott is működnek); a sima gombokból „helyettes” gomb lesz, ami az eredetit nyomja meg.
// a főmenü (bal oldalsáv) alja és a képernyő alja közti rés: az almenü, a lista és a részletek doboza is eddig ér
const pzAlja = () => { const sb = document.getElementById('sidebar'); const b = sb && sb.getBoundingClientRect().bottom; return b && b > 200 && b <= innerHeight ? Math.round(innerHeight - b) : 12; };
const PZ_PANEL = { honap:'pzHonap', naplo:'pzNaplo', attek:'pzAttek', terv:'pzTerv', nyilv:'pzTorzs', beall:'pzBeall', partner:'pzPartner', kimut:'pzKimut' };
let pzFv = [], pzFvFut = false, pzFvMo = null;
function pzFvValasz(){                 // a jelenlegi aloldal vezérlői: [elem, 'mozgat' | 'helyettes']
    const pan = document.getElementById(PZ_PANEL[pzView]); if(!pan || pan.hidden) return [];
    const q = s => [...pan.querySelectorAll(s)];
    if(pzView === 'naplo') return [...q('.pz-ker-fo .pz-ker-mezo'), ...q('.pz-kereso .st-hovalto'), ...q('.pz-kereso .st-nezet'), ...q('#pzSzGomb'), ...q('#pzJelolBtn')].map(e => [e, 'mozgat']);
    if(pzView === 'attek' || pzView === 'honap') return q('.st-hovalto').slice(0, 1).map(e => [e, 'mozgat']);
    if(pzView === 'terv') return [...q('#pzYearSeg'), ...q('#pzKezdoWrap')].map(e => [e, 'mozgat']);
    if(pzView === 'partner' || pzView === 'kimut') return q('.pzp-fej > *').map(e => [e, 'mozgat']);
    if(pzView === 'nyilv') return [...q('.pz-kbar-jobb > button'), ...q('.st-nyfej .g > button')].map(e => [e, 'helyettes']);
    return [];
}
function pzFvAlcim(){
    const pan = document.getElementById(PZ_PANEL[pzView]);
    const ho = typeof pzHoNev === 'function' ? pzHoNev(pzTHo) : pzTHo;
    if(pzView === 'naplo'){ const db = (pzTranz[pzTHo] || []).length; return pzKerHat === 'ho' ? `${ho.toLowerCase()} · ${db} tétel` : 'Bevételek és kiadások'; }
    if(pzView === 'attek') return ho.toLowerCase() + ' · a hónap pénzügyei egy helyen';
    if(pzView === 'honap') return ho.toLowerCase() + ' · kategóriánkénti keretek szerkesztése';
    if(pzView === 'terv') return 'Éves terv és tény, hónapról hónapra';
    if(pzView === 'beall') return 'Elrendezés, keretek, kategóriák és importálás';
    if(pzView === 'kimut') return 'Mire mennyit költöttél – kategóriák, szolgáltatók, havi alakulás';
    if(pzView === 'partner') return 'Kinél hány tételed volt, és mennyi pénz ment ki vagy jött be';
    if(pzView === 'nyilv' && pzNyilv === 'tarca') return 'Bankszámlák, készpénz: egyenleg és változás';
    if(pzView === 'nyilv' && PZ_VAGYON_OLDAL.includes(pzNyilv)) return 'Amid van, amivel neked tartoznak, és amivel te tartozol';
    const n = pan && pan.querySelector('.pz-kbar .pz-sec-note');
    return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
}
function pzFejVezerlok(){
    if(pzFvFut) return;
    const fej = document.getElementById('pzFej');
    const gep = document.body.classList.contains('pz-sb-aktiv') && !!fej;
    const aktPan = PZ_PANEL[pzView];
    const ervenyes = x => x.pan === aktPan && x.hely.isConnected && (x.tip === 'mozgat' || x.orig.isConnected) && x.el.isConnected && fej && fej.contains(x.el);
    const uj = gep ? pzFvValasz().filter(([e, tip]) => tip === 'mozgat' ? !fej.contains(e) : !pzFv.some(x => x.orig === e)) : [];
    if(gep && !uj.length && pzFv.every(ervenyes)){ pzFvKeret(fej); return; }
    pzFvFut = true;
    // az áthelyezés elveszi a fókuszt: a gépelés közbeni újrarajzolás után a mező (azonos azonosítóval) visszakapja
    const fa = document.activeElement, faId = fa && fa.id && fa.closest && fa.closest('#page-penzugyek') ? fa.id : '';
    const faPoz = faId && fa.selectionStart != null ? [fa.selectionStart, fa.selectionEnd] : null;
    try {
        // a korábban áthelyezett vezérlők vissza a helyükre (ha a helyük még megvan), a helyettesek törlése
        for(const x of pzFv){
            if(x.tip === 'mozgat' && x.hely.isConnected) x.hely.replaceWith(x.el);
            else { x.el.remove(); if(x.hely.isConnected) x.hely.remove(); }
        }
        pzFv = [];
        if(!gep){ document.querySelectorAll('#pzFej .pz-fej-ve, #pzFej .pz-fej-al').forEach(e => e.remove()); return; }
        const ve = pzFvKeret(fej);
        for(const [e, tip] of pzFvValasz()){
            const hely = document.createElement('i'); hely.hidden = true; hely.className = 'pz-fv-hely';
            if(tip === 'mozgat'){ e.replaceWith(hely); ve.appendChild(e); pzFv.push({ el:e, hely, tip, pan:aktPan }); }
            else {
                const b = document.createElement('button'); b.type = 'button';
                b.className = 'pz-fej-g' + (e.classList.contains('primary') || /^\+/.test(e.textContent.trim()) ? ' fo' : '');
                b.textContent = e.textContent.trim(); if(e.title) b.title = e.title;
                b.addEventListener('click', ev => { ev.stopPropagation(); e.click(); });
                e.after(hely); ve.appendChild(b); pzFv.push({ el:b, orig:e, hely, tip, pan:aktPan });
            }
        }
    } finally {
        if(pzView === 'naplo' && typeof pzNaploMagassag === 'function') pzNaploMagassag();   // a lista a vezérlők áthelyezése után ér a képernyő aljáig
        if(faId && document.activeElement !== document.getElementById(faId)){ const u = document.getElementById(faId);
            if(u){ u.focus(); if(faPoz) try { u.setSelectionRange(faPoz[0], faPoz[1]); } catch(_){} } }
        if(pzFvMo) pzFvMo.takeRecords(); pzFvFut = false;
    }
}
function pzFvKeret(fej){                // a cím alá az alcím, a gombok elé a vezérlők helye
    const cim = fej.querySelector('.pz-fej-cim');
    let al = fej.querySelector('.pz-fej-al');
    if(cim && !al){ al = document.createElement('p'); al.className = 'pz-fej-al'; cim.after(al); }
    if(al){ const t = pzFvAlcim(); if(al.textContent !== t) al.textContent = t; }
    let ve = fej.querySelector('.pz-fej-ve');
    if(!ve){ ve = document.createElement('div'); ve.className = 'pz-fej-ve'; const g = fej.querySelector('.pz-fej-gombok'); g ? g.before(ve) : fej.appendChild(ve); }
    return ve;
}
window.pzFejVezerlok = pzFejVezerlok;
// ===== Lenyíló panelek a fejléc gombjai alatt (a 10 perces füzet szűrőjének mintájára) =====
let pzPopEl = null;
function pzPopZar(){ if(pzPopEl){ pzPopEl.remove(); pzPopEl = null; } }
function pzPopNyit(gomb, osztaly, rajz){
    const ujra = pzPopEl && pzPopEl._gomb === gomb && pzPopEl._o === osztaly;
    pzPopZar(); if(ujra) return null;           // ugyanarra a gombra kattintva bezárul
    const el = document.createElement('div'); el.className = 'pz-pop ' + osztaly + (osztaly.startsWith('pz-pop-sz') ? ' sf-szp' : ''); el._gomb = gomb; el._o = osztaly; el._rajz = rajz;
    document.body.appendChild(el); pzPopEl = el; pzPopRajz();
    return el;
}
// Kimutatás / Partnerek: ugyanolyan Szűrők gomb és chipes panel, mint a Tranzakcióknál
// blokkok: [[cím, kulcs, [[érték, felirat, aktív, szín?], …]], …]
const pzSzGombHtml = (id, db) => `<button type="button" class="pz-ker-ik pzx-szgomb" id="${id}" title="Szűrők és rendezés" aria-label="Szűrők${db ? ` (${db} aktív)` : ''}">${pzSvg('szuro')}<span>Szűrők</span>${db ? `<b>${db}</b>` : ''}</button>`;
function pzSzPanelHtml(elo, blokkok, db, latott){
    const ch = (k, [v, n, on, szin]) => `<button type="button" class="sf-szch${on ? ' on' : ''}" data-${elo}c="${k}" data-v="${esc(v)}" aria-pressed="${!!on}">${szin ? `<i style="background:${szin}"></i>` : ''}${esc(n)}</button>`;
    return `<div class="sf-szp-f"><b>Szűrő</b>${db ? `<button type="button" class="sf-szp-tor" data-${elo}tor>Szűrők törlése</button>` : ''}<button type="button" class="sf-szp-x" data-pzpopzar aria-label="Bezárás">×</button></div>
        <div class="sf-szp-b">${blokkok.filter(Boolean).map(([cim, k, l, extra]) => `<div class="sf-szb"><b>${cim}</b><div class="sf-szchs">${l.map(x => ch(k, x)).join('')}</div>${extra || ''}</div>`).join('')}</div>
        <div class="sf-szp-l"><button type="button" class="btn primary" data-pzpopzar>${esc(latott)}</button></div>`;
}
// tól–ig dátumokhoz: a lefedett hónapok, és az előtte lévő ugyanilyen hosszú időszak
function pzTartHok(tol, ig){ const l = []; for(let h = tol.slice(0, 7); h <= ig.slice(0, 7); h = pzHoLep(h, 1)) l.push(h); return l; }
function pzTartElozo(tol, ig){ const n = Math.round((Date.parse(ig + 'T12:00:00Z') - Date.parse(tol + 'T12:00:00Z')) / 864e5) + 1;
    const d = x => new Date(Date.parse(x + 'T12:00:00Z')).toISOString().slice(0, 10);
    return [d(new Date(Date.parse(tol + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10)), d(new Date(Date.parse(tol + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10))]; }
const pzTartCim = (tol, ig) => `${tol.replace(/-/g, '.')}. – ${ig.replace(/-/g, '.')}.`;
const pzTartMezok = (elo, tol, ig) => `<div class="sf-szket"><input type="date" data-${elo}d="tol" value="${esc(tol)}" aria-label="Ettől"><input type="date" data-${elo}d="ig" value="${esc(ig)}" aria-label="Eddig"></div>`;
function pzPopRajz(){
    const el = pzPopEl; if(!el) return;
    // újrarajzoláskor a panel görgetése és a fókuszban lévő mező maradjon a helyén (ne ugorjon a tetejére)
    const b0 = el.querySelector('.sf-szp-b'), st = b0 ? b0.scrollTop : 0, st2 = el.scrollTop, fa = el.contains(document.activeElement) ? document.activeElement : null;
    const fk = fa && fa.dataset && fa.dataset.pzpop ? [fa.dataset.pzpop, fa.selectionStart, fa.selectionEnd] : null;
    el.innerHTML = el._rajz();
    const b1 = el.querySelector('.sf-szp-b'); if(b1) b1.scrollTop = st; el.scrollTop = st2;
    if(fk){ const f = el.querySelector(`[data-pzpop="${fk[0]}"]`); if(f){ f.focus({ preventScroll:true }); try { f.setSelectionRange(fk[1], fk[2]); } catch(_){} } }
    const g = (el._o === 'pz-pop-ho' || el._o === 'pz-pop-sz' ? document.querySelector('#pzFej ' + (el._o === 'pz-pop-ho' ? '[data-pzhovalaszt]' : '#pzSzGomb')) : el._gomb.id && document.getElementById(el._gomb.id)) || el._gomb;
    if(g && g.isConnected) el._gomb = g;
    const r = el._gomb.getBoundingClientRect(), w = el.offsetWidth;
    el.style.top = Math.round(r.bottom + 8) + 'px';
    el.style.left = Math.round(Math.max(12, Math.min(innerWidth - w - 12, r.right - w))) + 'px';
}
document.addEventListener('mousedown', e => { if(pzPopEl && !pzPopEl.contains(e.target) && !(pzPopEl._gomb && pzPopEl._gomb.contains(e.target))) pzPopZar(); }, true);
document.addEventListener('keydown', e => { if(e.key === 'Escape' && pzPopEl) pzPopZar(); });
addEventListener('resize', () => pzPopZar());
// --- hónapválasztó: év léptetése, 12 hónap rácsban (a böngésző saját hónap-mezője Safariban nem nyílik meg) ---
let pzPopEv = 0;
const PZ_HO_KIS = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
function pzHoPopHtml(){
    const ma = pzMaHo(), maEv = +ma.slice(0, 4);
    return `<div class="pz-pop-fej"><button type="button" data-pzpopev="-1" aria-label="Előző év">‹</button><b>${pzPopEv}</b>
            <button type="button" data-pzpopev="1" aria-label="Következő év"${pzPopEv >= maEv ? ' disabled' : ''}>›</button></div>
        <div class="pz-pop-hok">${PZ_HO_KIS.map((n, i) => { const h = `${pzPopEv}-${String(i + 1).padStart(2, '0')}`;
            return `<button type="button" data-pzpopho="${h}" class="${h === pzTHo ? 'on' : ''}${h === ma ? ' ma' : ''}"${h > ma ? ' disabled' : ''}>${n}</button>`; }).join('')}</div>
        ${pzTHo !== ma ? `<button type="button" class="pz-pop-link" data-pzpopho="${ma}">Ugrás a mai hónapra</button>` : ''}`;
}
// --- szűrők: a Célok szűrőjének mintájára chipekkel (fejléc: cím, törlés, ×; lent: „N tétel mutatása”) ---
let pzSzLatottDb = 0;
function pzSzPopHtml(){
    const osszes = Object.values(pzTranz).flat().filter(Boolean);
    const katok = [...new Set(osszes.map(t => t.k).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hu'));
    const alok = pzSz.kat.length === 1 ? [...new Set(osszes.filter(t => t.k === pzSz.kat[0] && t.a).map(t => t.a))].sort((a, b) => a.localeCompare(b, 'hu')) : [];
    const tagek = [...new Set(osszes.flatMap(pzTg))].sort((a, b) => a.localeCompare(b, 'hu'));
    const tarcak = pzTorzsData ? (pzTorzsGet().penztarca || []) : [];
    const db = pzSzAktivDb() + (pzKerTip !== 'mind' ? 1 : 0) + (pzNTarca ? 1 : 0) + (pzKerHat !== 'ho' ? 1 : 0);
    const ch = (k, v, n, on, szin) => `<button type="button" class="sf-szch${on ? ' on' : ''}" data-pzpopc="${k}" data-v="${esc(v)}" aria-pressed="${!!on}">${szin ? `<i style="background:${szin}"></i>` : ''}${esc(n)}</button>`;
    const blokk = (cim, belso) => `<div class="sf-szb"><b>${cim}</b><div class="sf-szchs">${belso}</div></div>`;
    const katSzin = k => { const x = pzKatOf('ki', k) || pzKatOf('bev', k); return x ? (PZ_SZIN_EROS[x.c] || '') : ''; };
    return `<div class="sf-szp-f"><b>Szűrő</b>${db ? '<button type="button" class="sf-szp-tor" data-pzpoptor>Szűrők törlése</button>' : ''}<button type="button" class="sf-szp-x" data-pzpopzar aria-label="Bezárás">×</button></div>
        <div class="sf-szp-b">
        ${blokk('Nézet', [['lista', 'Lista'], ['tabla', 'Táblázat']].map(([v, n]) => ch('nezet', v, n, pzNezet === v)).join(''))}
        ${blokk('Időszak', [['ho', 'Kiválasztott hónap'], ['ev', `${pzTHo.slice(0, 4)} egész éve`], ['idoszak', 'Tól–ig']].map(([v, n]) => ch('hat', v, n, pzKerHat === v)).join(''))}
        ${pzKerHat === 'idoszak' ? `<div class="sf-szket"><input type="date" data-pzpop="tol" value="${esc(pzKerTol)}" aria-label="Ettől"><input type="date" data-pzpop="ig" value="${esc(pzKerIg)}" aria-label="Eddig"></div>` : ''}
        ${blokk('Típus', [['mind', 'Mind'], ['ki', 'Kiadás'], ['bev', 'Bevétel'], ['atu', 'Átutalás']].map(([v, n]) => ch('tip', v, n, pzKerTip === v)).join(''))}
        ${tarcak.length ? blokk('Tárca', [ch('tarca', '', 'Összes', !pzNTarca), ...tarcak.map(w => ch('tarca', w.id, w.n || '—', pzNTarca === w.id)), ch('tarca', PZ_NINCS_TARCA, 'Nincs tárca', pzNTarca === PZ_NINCS_TARCA)].join('')) : ''}
        ${katok.length ? blokk('Kategória', [ch('kat', '', 'Mind', !pzSz.kat.length), ...katok.map(k => ch('kat', k, k, pzSz.kat.includes(k), katSzin(k)))].join('')) : ''}
        ${blokk('Alkategória', [ch('al', '', 'Mind', !pzSz.al.length && !pzSz.nincsAl), ch('nincsal', '1', 'Nincs alkategória', !!pzSz.nincsAl), ...alok.map(a => ch('al', pzSz.kat[0] + '|' + a, a, pzSz.al.includes(pzSz.kat[0] + '|' + a)))].join(''))}
        ${tagek.length ? blokk('Címke', [ch('tg', '', 'Mind', !(pzSz.tg || []).length), ...tagek.map(t => ch('tg', t, '#' + t, (pzSz.tg || []).includes(t)))].join('')) : ''}
        <div class="sf-szb"><b>Összeg (Ft)</b><div class="sf-szket"><input type="text" inputmode="numeric" data-pzpop="min" value="${pzSz.min != null ? esc(pzFt(pzSz.min)) : ''}" placeholder="legalább">
            <input type="text" inputmode="numeric" data-pzpop="max" value="${pzSz.max != null ? esc(pzFt(pzSz.max)) : ''}" placeholder="legfeljebb"></div></div>
        ${blokk('Egyéb', ch('ism', pzSz.ism ? '' : '1', 'Csak ismétlődő tételek', pzSz.ism) + ch('rf', pzSz.rf === 'fix' ? '' : 'fix', 'Fix kiadás', pzSz.rf === 'fix') + ch('rf', pzSz.rf === 'elofiz' ? '' : 'elofiz', 'Előfizetés', pzSz.rf === 'elofiz'))}
        ${blokk('Rendezés', [['uj', 'Legújabb elöl'], ['regi', 'Legrégebbi elöl'], ['nagy', 'Legnagyobb összeg'], ['kicsi', 'Legkisebb összeg']].map(([v, n]) => ch('rend', v, n, pzSz.rend === v)).join(''))}
        </div>
        <div class="sf-szp-l"><button type="button" class="btn primary" data-pzpopzar>${pzSzLatottDb} tétel mutatása</button></div>`;
}
const pzGepFej = () => document.body.classList.contains('pz-sb-aktiv');
// gépen a fejléc hónap-nyila és Szűrők gombja ezeket a paneleket nyitja (a lap többi kezelője előtt)
document.addEventListener('click', e => {
    if(!e.target.closest || !pzGepFej()) return;
    const ho = e.target.closest('#pzFej [data-pzhovalaszt]');
    if(ho){ e.stopImmediatePropagation(); e.preventDefault(); pzPopEv = +pzTHo.slice(0, 4); pzPopNyit(ho, 'pz-pop-ho', pzHoPopHtml); return; }
    const sz = e.target.closest('#pzFej #pzSzGomb');
    if(sz){ e.stopImmediatePropagation(); e.preventDefault(); pzSzNyit = false; pzPopNyit(sz, 'pz-pop-sz', pzSzPopHtml); }
}, true);
document.addEventListener('click', e => {
    if(!pzPopEl || !pzPopEl.contains(e.target)) return;
    const ev = e.target.closest('[data-pzpopev]');
    if(ev){ pzPopEv += +ev.dataset.pzpopev; pzPopRajz(); return; }
    const ho = e.target.closest('[data-pzpopho]');
    if(ho){ pzTHo = ho.dataset.pzpopho; pzKerHat = 'ho'; pzCNyitva = ''; pzAKat = ''; pzPopZar(); pzFrissit(); return; }
    if(e.target.closest('[data-pzpopzar]')){ pzPopZar(); return; }
    const c = e.target.closest('[data-pzpopc]');
    if(c){ const k = c.dataset.pzpopc, v = c.dataset.v;
        const valt = (l, x) => !x ? [] : l.includes(x) ? l.filter(y => y !== x) : [...l, x];
        if(k === 'hat'){ pzKerHat = v; if(v === 'idoszak' && !pzKerTol){ pzKerTol = pzTHo + '-01'; pzKerIg = pzMaStr(); } if(v === 'idoszak') pzStNaptar = false; renderPzFej(); }
        else if(k === 'tip') pzKerTip = v; else if(k === 'tarca') pzNTarca = v;
        else if(k === 'kat'){ pzSz.kat = valt(pzSz.kat, v); pzSz.al = []; }
        else if(k === 'al'){ pzSz.al = valt(pzSz.al, v); if(!v || pzSz.al.length) pzSz.nincsAl = false; }
        else if(k === 'nincsal'){ pzSz.nincsAl = !pzSz.nincsAl; if(pzSz.nincsAl) pzSz.al = []; }
        else if(k === 'tg') pzSz.tg = valt(pzSz.tg || [], v);
        else if(k === 'ism') pzSz.ism = !!v;
        else if(k === 'rf') pzSz.rf = v || '';
        else if(k === 'rend') pzSz.rend = v;
        else if(k === 'nezet'){ pzNezet = v; try { localStorage.setItem('sf_pz_nezet', pzNezet); } catch(_){} }
        renderPzFej(); renderPzNaplo().then(pzPopRajz); return; }
    if(e.target.closest('[data-pzpoptor]')){
        pzSz = { kat:[], al:[], tg:[], min:null, max:null, ism:false, rf:'', rend:'uj' }; pzKerTip = 'mind'; pzNTarca = ''; pzKerHat = 'ho';
        renderPzFej(); renderPzNaplo().then(pzPopRajz); return; }
});
document.addEventListener('change', e => {
    const t = e.target; if(!pzPopEl || !pzPopEl.contains(t) || !t.dataset || t.dataset.pzpop == null) return;
    const k = t.dataset.pzpop, v = t.type === 'checkbox' ? t.checked : t.value;
    if(k === 'hat'){ pzKerHat = v; if(v === 'idoszak' && !pzKerTol){ pzKerTol = pzTHo + '-01'; pzKerIg = pzMaStr(); } if(v === 'idoszak') pzStNaptar = false; renderPzFej(); }
    else if(k === 'tol') pzKerTol = v; else if(k === 'ig') pzKerIg = v;
    else if(k === 'tip') pzKerTip = v; else if(k === 'tarca') pzNTarca = v;
    else if(k === 'kat'){ pzSz.kat = v ? [v] : []; pzSz.al = []; }
    else if(k === 'al') pzSz.al = v ? [v] : [];
    else if(k === 'tg') pzSz.tg = v ? [v] : [];
    else if(k === 'min') pzSz.min = pzNum(v); else if(k === 'max') pzSz.max = pzNum(v);
    else if(k === 'rend') pzSz.rend = v; else if(k === 'ism') pzSz.ism = !!v;
    else if(k === 'nezet'){ pzNezet = v; try { localStorage.setItem('sf_pz_nezet', pzNezet); } catch(_){} }
    renderPzNaplo().then(pzPopRajz);
});
(() => {
    let fut = false;
    pzFvMo = new MutationObserver(() => { if(pzFvFut || fut) return; fut = true; queueMicrotask(() => { fut = false; pzFejVezerlok(); }); });
    for(const id of Object.values(PZ_PANEL)){ const el = document.getElementById(id); if(el) pzFvMo.observe(el, { childList:true, subtree:true, attributes:true, attributeFilter:['hidden'] }); }
    // az almenü a fejléc alatt indul: a fejléc magassága CSS-változóba
    const fej = document.getElementById('pzFej'), pg = document.getElementById('page-penzugyek');
    const meret = () => { if(!fej || !pg) return; pg.style.setProperty('--pz-fejh', fej.offsetHeight + 'px'); const al = pzAlja(); pg.style.setProperty('--pz-alja', al + 'px'); // a keret magassága: a lap tetejétől a főmenü aljáig (lebegő elrendezésben a lap nem a képernyő tetején indul)
        const w = pg.querySelector('.page-wrap'); const t = w ? w.getBoundingClientRect().top + window.scrollY : 0;
        pg.style.setProperty('--pz-mag', Math.max(320, innerHeight - al - t) + 'px'); };
    if(fej && pg && window.ResizeObserver) new ResizeObserver(meret).observe(fej);
    addEventListener('resize', meret);
})();
const pzAloldalNev = () => (window.stoaAktiv && window.stoaAktiv() && pzView === 'nyilv' && pzNyilv !== 'tarca' && PZ_VAGYON_OLDAL.includes(pzNyilv)) ? 'Vagyon' : pzView === 'beall' ? 'Beállítások' : pzView === 'nyilv' && pzNyilv === 'elofiz' && puStoa() ? 'Fix kiadások, előfizetések' : pzView === 'nyilv' ? (PZ_NYILV.find(([k]) => k === pzNyilv) || [, 'Nyilvántartások'])[1] : (PZ_TABS.find(([k]) => k === pzView) || [, 'Pénzügyek'])[1];
// Telefonon a felső sáv helyett a lap saját fejlécében van a menügomb; a valódi gombot nyomja meg.
const pzBurgerHtml = () => `<button type="button" class="pz-fej-burger" data-sfburger aria-label="Menü megnyitása"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button>`;
document.addEventListener('click', e => { if(e.target.closest('[data-sfburger]')) document.getElementById('mobileMenuBtn')?.click(); });
// Telefonos hónap-csúszka (a banki app mintája): az utolsó 12 hónap, a kiválasztott
// fehér gombként; ha régebbi hónapot nézel, körülötte ±3 hónap és a mai.
function pzMobHokHtml(id){
    const maHo = pzMaHo(), vegso = pzTHo > maHo ? pzTHo : maHo;
    let l = []; for(let h = vegso, i = 0; i < 12; i++, h = pzHoLep(h, -1)) l.unshift(h);
    if(!l.includes(pzTHo)){ l = []; for(let i = -3; i <= 3; i++) l.push(pzHoLep(pzTHo, i)); if(!l.includes(maHo)) l.push(maHo); }
    const akt = pzView !== 'naplo' || pzKerHat === 'ho';
    return `<div class="pz-mhok" id="${id}" role="group" aria-label="Hónap">${l.map(h =>
        `<button type="button" data-pzmho="${h}"${akt && h === pzTHo ? ' class="on" aria-current="true"' : ''}>${h === maHo ? 'Ez a hónap' : esc(pzHoNevKis(h))}</button>`).join('')}</div>`;
}
const pzHoNevKis = h => pzHoNev(h).replace(/ (\S+)$/, (_, m) => ' ' + m.toLowerCase());
function pzMobHokGorget(id){
    const el = typeof id === 'string' ? document.getElementById(id) : id, on = el && el.querySelector('.on');
    if(on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
}
const renderPzTabs = renderPzFej;       // régi név, hogy a meglévő hívások ne törjenek

/* =====================================================================
   HÓNAP (havi keretek) és NAPLÓ (tárcák + napló) – a két napi nézet.
   Mindkettő ugyanazt a hónapot mutatja (pzTHo), így a kettő között
   váltva nem ugrik el az ember. A tetejükön ugyanaz a gyors rögzítő sor:
   egy kávé felírása ne legyen három kattintás és egy ablak.
   ===================================================================== */
const PZ_NAPNEV = ['vasárnap','hétfő','kedd','szerda','csütörtök','péntek','szombat'];
const pzHoHossz = ho => { const [y,m] = ho.split('-').map(Number); return new Date(y, m, 0).getDate(); };
// A katalógus betöltése ELŐTT nem nyúlunk hozzá: a pzKatalogus() az alap-
// listával töltené fel, és akkor a pzLoadKat() már nem kérné le a szerverről.
const pzKeretOssz = () => pzKat ? pzLista('ki').reduce((s,k) => s + (k.k || 0), 0) : 0;
const pzOsszKi = (lista) => lista.filter(pzKi).reduce((s,t) => s + (t.o||0), 0);
const pzOsszBe = (lista) => lista.filter(pzBe).reduce((s,t) => s + (t.o||0), 0);
const pzFinom = () => { try { return matchMedia('(pointer:fine)').matches; } catch(e){ return false; } };
let pzCNyitva = '';       // a Hónap nézetben kinyitott keret
let pzNTarca = '';        // a Napló tárca-szűrője ('' = összes, PZ_NINCS_TARCA = tárca nélküli tételek)
const PZ_NINCS_TARCA = '__nincs';
const pzNTarcaId = () => pzNTarca === PZ_NINCS_TARCA ? '' : pzNTarca;   // egyenleg- és előjel-számításhoz: a „nincs tárca” szűrő úgy számol, mint az összes

function pzNapCim(d){
    if(d === pzMaStr()) return 'Ma';
    const teg = new Date(); teg.setDate(teg.getDate() - 1);
    if(d === pzNapStr(teg)) return 'Tegnap';
    const x = new Date(d + 'T12:00:00');
    return `${PZ_MONTHS[x.getMonth()].toLowerCase()} ${x.getDate()}., ${PZ_NAPNEV[x.getDay()]}`;
}

// A tervező TÉNY oszlopai a naplóból számolódnak, ha abban a hónapban van
// tétel. Ezért nincs többé "átemelés" gomb, és a két hely nem tud elcsúszni
// egymástól. A szinkronizált hónap tény-cellái a tervezőben csak olvashatók.
function pzSyncTervezo(ho){
    if(!ho || pzAdatAllapot !== 'ok') return;
    const [y, m] = ho.split('-').map(Number);
    const lista = pzTranz[ho] || [];
    const sor = pzMonths(y)[m - 1];
    if(!lista.length){
        // Kiürült a hónap (pl. minden tételt töröltek): a naplóból számolt tény-
        // értékek is törlődnek, különben a Tervező egy már nem létező költést mutatna.
        // Ha a hónapot nem sikerült beolvasni, nem nyúlunk hozzá – a lista csak üresnek LÁTSZIK.
        if(sor.naplo && !pzTranzNemFriss(ho)){
            ['bevFo','bevOvb','bevExtra','kolt','naplo'].forEach(k => delete sor[k]);
            savePenzugyekData();
        }
        return;
    }
    const ossz = { fo:0, ovb:0, extra:0, kolt:0 };
    for(const t of lista){
        if(pzBe(t)){ const c = pzBevCel(t.k); ossz[c in ossz ? c : 'extra'] += (t.o || 0); }
        else if(pzKi(t)) ossz.kolt += (t.o || 0);       // az átutalás a tervezőben nem költség
    }
    if(sor.naplo && sor.bevFo === ossz.fo && sor.bevOvb === ossz.ovb
       && sor.bevExtra === ossz.extra && sor.kolt === ossz.kolt) return;
    Object.assign(sor, { bevFo:ossz.fo, bevOvb:ossz.ovb, bevExtra:ossz.extra, kolt:ossz.kolt, naplo:true });
    delete sor.bev;
    savePenzugyekData();
}

// Újrarajzolja azt a nézetet, amelyik éppen látszik.
function pzFrissit(){
    if(typeof prvLap === 'function' && prvLap('privma')) renderPrivMa();
    renderPzFej();
    if(pzView === 'attek') return renderPzAttek();
    if(pzView === 'honap') return renderPzHonap();
    if(pzView === 'naplo') return renderPzNaplo();
    return renderPzView();
}

// ===== Telefonos alsó fülsáv – a Pénzügyek, Célok, Edzések és Jegyzetek közös eleme =====
// Két fül, középen +, egy fül, és a "Több" gomb, ami alulról felcsúszó lapot nyit.
// A fülek és a lap gombjai az oldal saját data-attribútumait viszik (data-pzview,
// data-clnez, data-eztab…), így az oldal meglévő kattintás-kezelője váltja a nézetet.
const SF_IK = {
    attek:'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z', naptar:'M3 5h18v16H3zM3 9h18M8 3v4M16 3v4', tranz:'M4 7h13M13 3l4 4-4 4M20 17H7M11 13l-4 4 4 4',
    tobb:'M5 12h.01M12 12h.01M19 12h.01', ter:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 3v18M3 12h18', galeria:'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
    ido:'M12 3v18M12 7h6M6 12h6M12 17h6', tabla:'M3 5h18v14H3zM3 10h18M9 5v14', mero:'M4 18a8 8 0 1 1 16 0M12 18l4-6', fal:'M3 5h18v14H3zM8.5 10a1.5 1.5 0 1 0 .01 0M21 16l-5-5-9 9',
    import:'M12 3v12M7 10l5 5 5-5M5 21h14', ma:'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2', csucs:'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
    verseny:'M4 21V4M4 4h12l-2 4 2 4H4', sablon:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', jegyzet:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
    suly:'M5 21h14l-2-12H7zM9 9a3 3 0 0 1 6 0M12 13v3', cimke:'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01', ember:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
};
const sfIk = k => window.stoaIkon('sfik', k) || `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SF_IK[k] || SF_IK.tobb}"/></svg>`;
// o = { id, cim, bal:[fül,fül], jobb:fül, plusz:{ attr, cim }, tobb:[[csoportcím, [[attr, felirat, ikon, alcím?]…]]…], tobbOn }
// fül = [attr, felirat, ikon, aktív?]
// A felső sáv címe telefonon: az aloldal neve (pl. "Tranzakciók"), nem a modulé –
// azt már tudod, arra nyomtál. Csak akkor írjuk át, ha a lap épp látszik; a
// mikrotaszk miatt a lapváltó saját címírása után fut, így az aloldal neve marad.
function sfMbCim(lap, cim){
    // telefonon az aloldal neve már a cím alatti fülsoron látszik – a cím az oldal neve marad
    if(matchMedia('(max-width:760px)').matches) return;
    queueMicrotask(() => {
        const pg = document.getElementById('page-' + lap), mbt = document.getElementById('mbTitle');
        if(pg && !pg.hidden && mbt && cim) mbt.textContent = cim;
    });
}
function sfAlsoHtml(o){
    { const akt = [...o.bal, o.jobb].find(x => x[3]) || o.tobb.flatMap(([, l]) => l).find(x => x[4]);
      const lap = { ezTobb:'edzes', clTobb:'celok', jgTobb:'jegyzetek', nlTobb:'enaplo' }[o.id];
      // Ami magában túl szűkszavú lenne a fejlécben, azt kiegészítjük.
      const pontos = { edzes:{ 'Ma':'Mai edzés' }, jegyzetek:{ 'Összes':'Összes jegyzet', 'Évek':'Jegyzetek évenként' }, celok:{ 'Tábla':'Céltábla' } };
      if(akt && lap) sfMbCim(lap, (pontos[lap] || {})[akt[1]] || akt[1]); }
    const ful = ([attr, n, ik, on]) => `<button type="button" class="sf-also-t${on ? ' on' : ''}" ${attr}${on ? ' aria-current="page"' : ''}>${sfIk(ik)}<span>${n}</span></button>`;
    return `<nav class="sf-also" aria-label="${o.cim}">${o.bal.map(ful).join('')}
        <button type="button" class="sf-also-plusz" ${o.plusz.attr} aria-label="${o.plusz.cim}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></i></button>
        ${ful(o.jobb)}<button type="button" class="sf-also-t${o.tobbOn ? ' on' : ''}" data-sftobb="${o.id}" aria-haspopup="dialog" aria-expanded="false">${sfIkon('tobb')}<span>Több</span></button></nav>
    <div class="sf-tobb-h" id="${o.id}" hidden><div class="sf-tobb" role="dialog" aria-modal="true" aria-label="Több"><span class="sf-tobb-fogo" aria-hidden="true"></span><div class="sf-tobb-fcim">Továbbiak</div>
        ${o.tobb.map(([cim, l]) => `${cim && cim !== 'Továbbiak' ? `<div class="sf-tobb-cim">${cim}</div><div class="sf-tobb-racs">` : '<div class="sf-tobb-racs" style="margin-top:16px">'}${l.map(([attr, n, ik, al, on]) =>
            `<button type="button" ${attr}${on ? ' class="on"' : ''}>${sfIk(ik)}<span>${n}${al ? `<em>${al}</em>` : ''}</span></button>`).join('')}</div>`).join('')}
    </div></div>`;
}
function sfTobbNyit(h, ny){
    if(!h) return;
    document.querySelectorAll(`[data-sftobb="${h.id}"]`).forEach(g => g.setAttribute('aria-expanded', String(ny)));
    if(ny){ h.hidden = false; requestAnimationFrame(() => h.classList.add('nyitva')); h.querySelector('.sf-tobb button')?.focus(); }
    else if(!h.hidden){ h.classList.remove('nyitva'); setTimeout(() => { if(!h.classList.contains('nyitva')) h.hidden = true; }, 200); }
}
// Az oldal saját kezelője fut előbb (buborékolás), utána zárjuk a lapot és ugrunk az oldal tetejére.
document.addEventListener('click', e => {
    const g = e.target.closest('[data-sftobb]');
    if(g){ const h = document.getElementById(g.dataset.sftobb); sfTobbNyit(h, !(h && h.classList.contains('nyitva'))); return; }
    const h = e.target.closest('.sf-tobb-h');
    if(h){ if(e.target === h) sfTobbNyit(h, false); else if(e.target.closest('button')){ sfTobbNyit(h, false); window.scrollTo(0, 0); } return; }
    if(e.target.closest('.sf-also .sf-also-t')) window.scrollTo(0, 0);
});
document.addEventListener('keydown', e => { if(e.key === 'Escape') document.querySelectorAll('.sf-tobb-h.nyitva').forEach(h => sfTobbNyit(h, false)); });

/* ---- GYORS RÖGZÍTÉS ---- */
let pzGyTip = 'ki', pzGyKat = '', pzGyTarca = null;   // null = még nem olvastuk ki
let pzGyOsszes = false;                                // a teljes kategórialista kinyitva?
let pzGyAl = '';                                       // választott alkategória (nem kötelező)
let pzGyHova = '';                                     // átutalásnál a céltárca
const PZ_GY_ELOL = 10;                                 // ennyi kategória látszik csukva
function pzAktTarca(){
    if(pzGyTarca === null){
        try { pzGyTarca = localStorage.getItem('sf_pz_tarca_' + pzUid()) || ''; } catch(e){ pzGyTarca = ''; }
    }
    return pzTarcaOf(pzGyTarca) ? pzGyTarca : '';
}
// A gyakran használt kategóriák elöl. A rendezés stabil, így egyenlőségnél a
// katalógus sorrendje marad – nem ugrálnak a gombok minden mentés után.
function pzGyakoriKat(tipus){
    const db = new Map();
    for(const lista of Object.values(pzTranz))
        for(const t of lista || []) if(t.t !== 'atu' && (t.t === 'bev') === (tipus === 'bev')) db.set(t.k, (db.get(t.k) || 0) + 1);
    return pzLista(tipus).slice().sort((a,b) => (db.get(b.n) || 0) - (db.get(a.n) || 0));
}
// Rendezett űrlap: fejléc (cím + típus + részletes), egy sor mező (összeg,
// tárca, megjegyzés, gomb), alatta címkézett sorokban a kategória és az
// alkategória. Átutalásnál a kategóriasor helyett a Honnan/Hová választó él.
const pzGyorsHtml = () => `
    <div class="card pz-gyors" id="pzGyors">
        <div class="pz-gy-fej"><b>Új tétel</b><span class="pz-gy-info" id="pzGyInfo">mai dátummal · Enter = rögzítés</span>
            <div class="pz-seg2" id="pzGyTip"></div>
            <button type="button" class="link pz-gy-reszl" id="pzGyMind" title="Más dátum, minden mező">Részletes…</button></div>
        <div class="pz-gy-mezok">
            <label class="pz-gy-mezo pz-gy-mezo-o"><span>Összeg</span>
                <span class="pz-gy-osszeg"><input type="text" inputmode="numeric" id="pzGyO" placeholder="0" autocomplete="off"><em>Ft</em></span></label>
            <label class="pz-gy-mezo" id="pzGyTarcaWrap"><span id="pzGyTarcaCim">Tárca</span><select id="pzGyTarcaSel"></select></label>
            <label class="pz-gy-mezo" id="pzGyHovaWrap" hidden><span>Hová</span><select id="pzGyHovaSel"></select></label>
            <label class="pz-gy-mezo pz-gy-mezo-m"><span>Megjegyzés</span>
                <input type="text" id="pzGyM" placeholder="pl. Spar (nem kötelező)" maxlength="120" autocomplete="off" list="pzSzolgDl"><datalist id="pzSzolgDl"></datalist></label>
            <button type="button" class="btn primary pz-gy-ment" id="pzGyMent">Rögzítés</button>
        </div>
        <div class="pz-gy-sor" id="pzGyKatSor"><span class="pz-gy-cim">Kategória</span><div class="pz-chips" id="pzGyKat"></div></div>
        <div class="pz-gy-sor" id="pzGyAlSor" hidden><span class="pz-gy-cim">Alkategória</span><div class="pz-chips" id="pzGyAl"></div></div>
    </div>`;
function pzGyRajz(){
    const box = document.getElementById('pzGyors'); if(!box) return;
    { const dl = box.querySelector('#pzSzolgDl'); if(dl) dl.innerHTML = pzSzolgJavas('').slice(0, 60).map(x => `<option value="${esc(x.n)}"></option>`).join(''); }
    const tarca = pzAktTarca();
    box.querySelector('#pzGyTip').innerHTML = [['ki','↑ Kiadás'],['bev','↓ Bevétel'],['atu','⇄ Átutalás']].map(([v,l]) =>
        `<button type="button" data-pzgytip="${v}"${pzGyTip===v?' class="on"':''}>${l}</button>`).join('');
    const w = pzTorzsGet().penztarca, atu = pzGyTip === 'atu';
    if(atu && pzGyHova === tarca) pzGyHova = '';
    const opc = (akt, kizart) => w.map(x =>
        `<option value="${esc(x.id)}"${akt===x.id?' selected':''}${kizart && kizart===x.id?' disabled':''}>${esc(x.n)}</option>`).join('');
    const tw = box.querySelector('#pzGyTarcaWrap'), hw = box.querySelector('#pzGyHovaWrap');
    tw.hidden = !w.length;
    box.querySelector('#pzGyTarcaCim').textContent = atu ? 'Honnan' : 'Tárca';
    box.querySelector('#pzGyTarcaSel').innerHTML = (atu ? `<option value="">Válassz…</option>` : `<option value="">Nincs tárca</option>`) + opc(tarca, '');
    hw.hidden = !atu || w.length < 2;
    box.querySelector('#pzGyHovaSel').innerHTML = `<option value="">Válassz…</option>` + opc(pzGyHova, tarca);
    box.classList.toggle('atu', atu);
    // Átutalásnál nincs kategória: a két tárca a lényeg (honnan → hová).
    if(atu){
        const ks = box.querySelector('#pzGyKatSor');
        ks.hidden = w.length >= 2;
        box.querySelector('#pzGyKat').innerHTML = w.length >= 2 ? ''
            : `<span class="pz-gy-info">Átutaláshoz legalább két pénztárca kell. <a class="link" href="#" data-pzview="tarca">Pénztárca felvétele ↗</a></span>`;
        box.querySelector('#pzGyAlSor').hidden = true;
        return;
    }
    box.querySelector('#pzGyKatSor').hidden = false;
    // A gyakoriak elöl; a többi egy kattintással kinyílik (előzmény nélkül a
    // katalógus első tíze látszana, és a többi egyáltalán nem lenne elérhető).
    const mind = pzGyakoriKat(pzGyTip);
    const elol = pzGyOsszes ? mind : mind.slice(0, PZ_GY_ELOL);
    if(pzGyKat && !elol.some(k => k.n === pzGyKat)){
        const k = pzKatOf(pzGyTip, pzGyKat); if(k) elol.push(k); else pzGyKat = '';
    }
    const tobb = mind.length - PZ_GY_ELOL;
    box.querySelector('#pzGyKat').innerHTML = elol.map(k =>
        `<button type="button" class="pz-chip pz-gy-kat${pzGyKat===k.n?' on':''}" data-pzgykat="${esc(k.n)}">${pzIk(k.i, k.c)}${esc(k.n)}</button>`).join('')
        + (tobb > 0 ? `<button type="button" class="pz-chip pz-gy-tobb" id="pzGyTobb" aria-expanded="${pzGyOsszes}">${pzGyOsszes ? 'Kevesebb' : `+${tobb} további`}</button>` : '');
    // Alkategóriák – csak ha a választott kategóriának van. A gyakoriak elöl.
    const alok = pzGyKat ? (pzKatOf(pzGyTip, pzGyKat) || {}).al || [] : [];
    if(pzGyAl && !alok.includes(pzGyAl)) pzGyAl = '';
    const alDb = new Map();
    for(const l of Object.values(pzTranz)) for(const t of l || []) if(t.k === pzGyKat && t.a) alDb.set(t.a, (alDb.get(t.a) || 0) + 1);
    const szin = (pzKatOf(pzGyTip, pzGyKat) || {}).c || 'szurke';
    box.querySelector('#pzGyAlSor').hidden = !alok.length;
    box.querySelector('#pzGyAl').innerHTML = alok.slice().sort((x, y) => (alDb.get(y) || 0) - (alDb.get(x) || 0))
        .map(a => `<button type="button" class="pz-gy-al sz-${esc(szin)}${pzGyAl===a?' on':''}" data-pzgyal="${esc(a)}">${esc(a)}</button>`).join('');
}
async function pzGyMent(){
    const box = document.getElementById('pzGyors'); if(!box) return;
    const info = box.querySelector('#pzGyInfo');
    const o = pzNum(box.querySelector('#pzGyO').value);
    if(o == null || o <= 0){ info.innerHTML = '<span class="pz-hibaszo">Írd be az összeget.</span>'; box.querySelector('#pzGyO').focus(); return; }
    const tarca = pzAktTarca();
    if(pzGyTip === 'atu'){
        if(!tarca || !pzGyHova){ info.innerHTML = '<span class="pz-hibaszo">Válaszd ki, melyik tárcából melyikbe megy a pénz.</span>'; return; }
        const ho = pzMaHo(); await pzLoadTranz(ho);
        const uj = { id:'t' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), t:'atu', d:pzMaStr(), ido:pzMostIdo(),
                     k:'', a:'', m:box.querySelector('#pzGyM').value.trim(), o, p:tarca, p2:pzGyHova };
        pzTranz[ho].push(uj); pzSaveTranz(ho);
        if(pzTarcaHat(uj, 1)) pzSaveTorzs();
        const kesz = `✓ Átutalva: ${pzFt(o)} Ft · ${esc(pzTarcaOf(tarca).n)} → ${esc(pzTarcaOf(pzGyHova).n)}`;
        pzTHo = ho; await pzFrissit();
        const box2 = document.getElementById('pzGyors');
        if(box2){ box2.querySelector('#pzGyInfo').innerHTML = `<span class="pz-okszo">${kesz}</span>`; if(pzFinom()) box2.querySelector('#pzGyO').focus(); }
        return;
    }
    if(!pzGyKat){ info.innerHTML = '<span class="pz-hibaszo">Válassz kategóriát – enélkül a keretekben nem jelenne meg.</span>'; return; }
    const ho = pzMaHo();
    await pzLoadTranz(ho);
    const uj = { id:'t' + Date.now().toString(36) + Math.random().toString(36).slice(2,6),
                 t:pzGyTip, d:pzMaStr(), ido:pzMostIdo(), k:pzGyKat, a:pzGyAl, m:box.querySelector('#pzGyM').value.trim(), o,
                 ...(tarca ? { p:tarca } : {}) };
    pzTranz[ho].push(uj);
    pzSaveTranz(ho);
    if(pzTarcaHat(uj, 1)) pzSaveTorzs();
    pzSyncTervezo(ho);
    const kesz = `✓ Rögzítve: ${pzGyTip==='bev'?'+':'−'}${pzFt(o)} Ft · ${esc(pzGyKat)}${pzGyAl ? ' › ' + esc(pzGyAl) : ''}${tarca ? ' · ' + esc(pzTarcaOf(tarca).n) : ''}`;
    pzGyKat = ''; pzGyAl = '';
    pzTHo = ho;                  // a mai tétel a mai hónapban jelenik meg
    await pzFrissit();
    const box2 = document.getElementById('pzGyors');
    if(box2){
        box2.querySelector('#pzGyInfo').innerHTML = `<span class="pz-okszo">${kesz}</span>`;
        if(pzFinom()) box2.querySelector('#pzGyO').focus();
    }
}

/* ---- FIX KIFIZETÉSEK ----
   Előfizetés és hiteltörlesztő. Kipipálva tételként rögzül a naplóban (a
   tétel azonosítója hónaponként egyedi), visszavéve törlődik. Így nincs
   külön "fizetve" állapot, amit szinkronban kellene tartani. */
const pzSlug = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-');
// ho = melyik hónap kifizetései (alapból a kiválasztott hónap); az éves előfizetés csak a saját hónapjában van benne.
function pzFixek(ho = pzTHo){
    const t = pzTorzsGet(), hoSz = +String(ho || pzMaHo()).slice(5, 7);
    return [
        ...t.elofiz.map((x, ei) => [x, ei]).filter(([x]) => !pzElofizEves(x) || (x.evho || 1) === hoSz)
            .map(([x, ei]) => ({ n:x.n, o:x.o, nap:x.nap || 1, tip:'elofiz', fajta:pzElofizFajta(x), ei, k:x.k || '', ik:pzElofizIkon(x), c:pzElofizSzin(x), ...(pzElofizEves(x) ? { ev:true } : {}) })),
        ...t.hitel.map((x, ei) => [x, ei]).filter(([x]) => x.torleszto).map(([x, ei]) => ({ n:x.n, o:x.torleszto, nap:x.nap || 1, tip:'hitel', fajta:'fix', ei, k:'Hitel', ik:'bank', c:'piros' })),
    ];
}
const pzFixId = (x, ho) => `fix_${x.tip}_${pzSlug(x.n)}_${ho}`;
// A pipálással létrejött tétel (fix_… azonosító), VAGY egy kézzel rögzített
// tétel, amit előfizetésnek jelöltek (elo = az előfizetés nevének kulcsa).
const pzFixTetel = (x, ho) => (pzTranz[ho] || []).find(t =>
    t.id === pzFixId(x, ho) || (x.tip === 'elofiz' && t.elo && t.elo === pzSlug(x.n))) || null;
async function pzFixValt(i){
    const x = pzFixek()[i]; if(!x) return;
    const ho = pzTHo; await pzLoadTranz(ho);
    const id = pzFixId(x, ho), volt = pzFixTetel(x, ho);
    if(volt){
        if(!confirm(`Visszavonod? A(z) „${x.n}” tétel törlődik a naplóból.`)) return;
        if(pzTarcaHat(volt, -1)) pzSaveTorzs();
        pzTranz[ho] = pzTranz[ho].filter(t => t !== volt);
    } else {
        // Ha a név valamelyik alkategória (pl. Spotify a Szolgáltatásokban), oda kerül.
        // A megadott kategória nyer; ha nincs, az a kategória, amelynek alkategóriája a név.
        const kicsi = x.n.toLowerCase();
        let kat = (x.k && pzKatOf('ki', x.k)) || pzLista('ki').find(k => (k.al || []).some(a => a.toLowerCase() === kicsi));
        const al = kat ? ((kat.al || []).find(a => a.toLowerCase() === kicsi) || '') : '';
        if(!kat) kat = pzKatOf('ki', x.tip === 'hitel' ? 'Hitel' : 'Szolgáltatások') || pzKatOf('ki','Egyéb') || pzLista('ki')[0];
        // Esedékesség napja – de jövőbeli dátumot nem adunk: ha előre fizetted, ma volt.
        const nap = Math.min(x.nap, pzHoHossz(ho), ho === pzMaHo() ? new Date().getDate() : 99);
        const tarca = pzAktTarca();
        const uj = { id, t:'ki', d:`${ho}-${String(nap).padStart(2,'0')}`, k: kat ? kat.n : 'Egyéb', a: al || '',
                     m: x.n, o: x.o || 0, ...(tarca ? { p:tarca } : {}) };
        pzTranz[ho].push(uj);
        if(pzTarcaHat(uj, 1)) pzSaveTorzs();
    }
    pzSaveTranz(ho); pzSyncTervezo(ho); pzFrissit();
}

async function pzNezetBetolt(){
    await pzLoadKat(); await pzLoadTorzs(); await pzLoadTranz(pzTHo);
    if(pzAdatIgeret) await pzAdatIgeret;
    // Esedékes automatikus cél-utalások (csak a saját nézetben).
    if(pzTorzsGet().cel.some(c => c.auto) && !(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid)){
        await pzLoadTranz(pzMaHo()).catch(() => null);
        pzCelAuto();
    }
    pzSyncTervezo(pzTHo);       // a korábban rögzített hónapokat is behúzza a tervezőbe
}
function pzGyFokusz(){ if(pzFinom()){ const i = document.getElementById('pzGyO'); if(i && document.activeElement?.tagName !== 'INPUT') i.focus(); } }

/* ---- HÓNAP NÉZET ---- */
// A havi keret sáv háttere: esti hegyvonulat rétegekben, havas csúcsokkal.
// Rajzolt SVG, nem kép – nincs külső letöltés, és bármilyen szélességen éles.
const PZ_HEGY_SVG = `<svg class="pz-hb-bg" viewBox="0 0 1200 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
        <linearGradient id="pzHegyEg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4a78"/><stop offset="1" stop-color="#1a2f55"/></linearGradient>
        <linearGradient id="pzHegyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7299"/><stop offset="1" stop-color="#34507d"/></linearGradient>
        <linearGradient id="pzHegyB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d5885"/><stop offset="1" stop-color="#243f6a"/></linearGradient>
        <linearGradient id="pzHegyC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#28426d"/><stop offset="1" stop-color="#1b3055"/></linearGradient>
        <linearGradient id="pzHegyF" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#14264a" stop-opacity=".75"/><stop offset=".45" stop-color="#14264a" stop-opacity=".15"/><stop offset="1" stop-color="#14264a" stop-opacity=".35"/></linearGradient>
    </defs>
    <rect width="1200" height="160" fill="url(#pzHegyEg)"/>
    <path fill="url(#pzHegyA)" opacity=".75" d="M0 92 L60 70 L110 84 L175 38 L215 62 L260 50 L330 20 L380 58 L430 44 L500 72 L560 30 L610 55 L660 42 L720 12 L775 50 L830 38 L900 66 L950 34 L1010 58 L1070 26 L1130 60 L1200 44 V160 H0Z"/>
    <path fill="#dfe8f5" opacity=".28" d="M175 38 L190 48 L182 50 L196 58 L215 62 L200 50 Z M330 20 L346 34 L338 36 L356 44 L380 58 L352 32 Z M720 12 L736 26 L728 30 L748 38 L775 50 L746 26 Z M1070 26 L1086 40 L1078 42 L1100 50 L1130 60 L1098 38 Z M560 30 L574 42 L566 44 L588 48 L610 55 L584 40 Z"/>
    <path fill="url(#pzHegyB)" d="M0 118 L70 90 L130 104 L200 72 L270 100 L340 80 L400 108 L470 76 L540 98 L610 70 L680 102 L760 74 L830 100 L900 78 L970 106 L1040 72 L1110 98 L1200 84 V160 H0Z"/>
    <path fill="url(#pzHegyC)" d="M0 140 L90 118 L160 132 L250 108 L330 136 L420 116 L500 138 L590 112 L670 134 L760 110 L850 136 L940 118 L1030 140 L1110 116 L1200 130 V160 H0Z"/>
    <rect width="1200" height="160" fill="url(#pzHegyF)"/>
</svg>`;
// ===== Áttekintés (Stoa): havi keretek kártya =====
// Hónap végi előrejelzés: a változó költés az eddigi napi tempóval megy tovább, a fix jellegű tételek nem szaporodnak,
// a még nem rögzített fix kifizetések hozzáadódnak. Csak a folyó hónapban, a 3. naptól.
function pzElorejelzes(ho){
    const hossz = pzHoHossz(ho), nap = new Date().getDate();
    if(ho !== pzMaHo() || nap < 3 || nap >= hossz) return null;
    const lista = pzTranz[ho] || [], fixSzeru = pzFixSzeru(ho), m = new Map(), ad = (k, v) => m.set(k || 'Egyéb', (m.get(k || 'Egyéb') || 0) + v);
    for(const t of lista) if(pzKi(t)) ad(t.k, (t.o || 0) + (fixSzeru(t) ? 0 : (t.o || 0) / nap * (hossz - nap)));
    for(const x of pzFixek(ho)) if(!pzFixMegvan(x, ho)) ad(x.k, x.o || 0);
    return { kat: n => Math.round(m.get(n) || 0), ossz: Math.round([...m.values()].reduce((a, b) => a + b, 0)) };
}
function puKeretKartya(ho){
    const lista = pzTranz[ho] || [], most = ho === pzMaHo(), idoPct = Math.round(new Date().getDate() / pzHoHossz(ho) * 100);
    const koltes = new Map(); for(const t of lista) if(pzKi(t)) koltes.set(t.k || 'Egyéb', (koltes.get(t.k || 'Egyéb') || 0) + (t.o || 0));
    const katok = pzLista('ki').filter(k => (k.k || 0) > 0 || koltes.get(k.n));
    for(const [n] of koltes) if(!katok.some(k => k.n === n)) katok.push({ n, i:'cimke', c:'szurke', k:0 });      // átnevezett / törölt kategória
    const v = n => koltes.get(n) || 0, elore = pzElorejelzes(ho);
    const rang = k => { const p = v(k.n) / k.k; return p > 1 ? 10 + p : p; };
    const keretes = katok.filter(k => (k.k || 0) > 0).sort((a, b) => rang(b) - rang(a));
    const nelkul = katok.filter(k => !(k.k > 0)).sort((a, b) => v(b.n) - v(a.n)), mind = pzAKat === '__mind', N = keretes.length ? 5 : 10;
    const latszik = nelkul.filter((k, i) => mind || i < N || k.n === pzCNyitva);
    const tetelek = k => { if(pzCNyitva !== k.n) return '';
        const t = lista.filter(t => pzKi(t) && (t.k || 'Egyéb') === k.n).sort((a, b) => String(b.d).localeCompare(String(a.d)));
        return `<div class="pz-e-tetelek">${t.length ? t.map(pzNaploSorHtml).join('') : '<p class="pu-ures">Ebben a hónapban nincs tétel ebben a kategóriában.</p>'}<button type="button" class="pu-l" data-pzstkatr="${esc(k.n)}">Fél éves alakulás és bontás</button></div>`; };
    const sor = k => { const kolt = v(k.n), p = kolt / k.k, marad = k.k - kolt, varh = elore ? elore.kat(k.n) : 0;
        return `<button type="button" class="pu-ker ${p > 1 ? 'tul' : p === 1 ? 'tele' : ''}" data-pzkeret="${esc(k.n)}" aria-expanded="${pzCNyitva === k.n}">${puIk(k.i, p > 1 ? 'rossz' : '')}<span class="t">
            <span class="f"><b>${esc(k.n)}</b><strong>${p > 1 ? `Túllépve ${puFt(-marad)}-tal` : p === 1 ? 'Betelt' : `Még ${puFt(marad)}`}</strong></span>
            <span class="cs"><i style="width:${Math.min(100, p * 100).toFixed(1)}%"></i>${most ? `<u style="left:${idoPct}%"></u>` : ''}</span>
            <span class="f al"><span>${pzFt(kolt)} / ${puFt(k.k)}${varh > k.k && p < 1 ? ` · <b>várhatóan ${puFt(varh)}</b>` : ''}</span><span>${Math.round(p * 100)}%</span></span></span></button>` + tetelek(k); };
    const nsor = k => `<button type="button" class="pu-ker nelkul" data-pzkeret="${esc(k.n)}" aria-expanded="${pzCNyitva === k.n}">${puIk(k.i)}<span class="t"><span class="f"><b>${esc(k.n)}</b><strong>${puFt(v(k.n))}</strong></span></span></button>` + tetelek(k);
    const nOssz = nelkul.reduce((a, k) => a + v(k.n), 0);
    return `<section class="pu-k pu-keretek" id="puKeretek"><div>
        ${keretes.length ? `<div class="pu-fej"><h3>Havi keretek</h3><button type="button" class="pu-l" data-pzkeretbtn>Keretek beállítása</button></div>
            ${most ? `<div class="pu-jelolo"><u></u><span>A jelölő a mai nap: a hónap ${idoPct}%-a telt el.${elore ? ` Ezzel a tempóval a hónap végére kb. ${puFt(elore.ossz)} lesz az összes kiadás.` : ''}</span></div>` : '<div class="pu-jelolo"></div>'}${keretes.map(sor).join('')}` : ''}
        ${nelkul.length ? `<div class="pu-fej pu-fej2${keretes.length ? '' : ' elso'}"><h3>${keretes.length ? 'Keret nélkül' : 'Hová ment a pénz'} <span>${puFt(nOssz)}</span></h3>${keretes.length ? '' : '<button type="button" class="pu-l" data-pzkeretbtn>Keretet adok</button>'}</div>${latszik.map(nsor).join('')}
            ${nelkul.length > N ? `<button type="button" class="pu-l pu-mind" data-pzakat="__mind">${mind ? 'Kevesebb' : `Mind a ${nelkul.length} kategória`}</button>` : ''}` : ''}
        ${katok.length ? '' : '<div class="pu-fej"><h3>Havi keretek</h3><button type="button" class="pu-l" data-pzkeretbtn>Keretek beállítása</button></div><p class="pu-ures">Ebben a hónapban még nincs kiadás.</p>'}
        ${keretes.length ? '' : '<div class="pz-kr-szink" id="pzHSzink">Keretek szinkronjának ellenőrzése…</div>'}</div></section>`;
}
// ===== Havi keretek (Stoa): külön szerkesztő oldal =====
// Az Áttekintés „Havi keretek” kártyájának szerkesztője: kategóriánként a hónap eddigi költése a kerethez mérve,
// mellette a keret összege (beírható vagy csúszkával), a múlt havi és a 3 havi átlag. A változás azonnal mentődik.
let pzKoTetel = '', pzKoZart = false, pzKoMentId = 0, pzKoNyit = '', pzKoAl = '', pzKoRend = 'uj', pzKoJel = new Set();   // a kinyitott keret (kategória) és tételtáblázatának állapota
async function renderPzKeretOldal(){
    const host = document.getElementById('pzHonap'); if(!host) return;
    if(!host.innerHTML) host.innerHTML = sfVaz();
    await pzNezetBetolt(); await pzLoadKat();
    const ma = pzMaHo(), ho = pzTHo, elozo = pzHoLep(ho, -1), hok = [1, 2, 3].map(d => pzHoLep(ho, -d));
    await Promise.all(hok.map(h => pzLoadTranz(h))).catch(() => null);
    if(pzView !== 'honap') return;
    const tenyOf = (h, n) => (pzTranz[h] || []).filter(t => pzKi(t) && !t.kh && (t.k || 'Egyéb') === n).reduce((x, t) => x + (t.o || 0), 0);
    const katok = pzLista('ki');
    const most = katok.map(k => tenyOf(ho, k.n)), mult = katok.map(k => tenyOf(elozo, k.n)), atl = katok.map(k => Math.round(hok.reduce((x, h) => x + tenyOf(h, k.n), 0) / 3));
    const napok = new Date(+ho.slice(0, 4), +ho.slice(5, 7), 0).getDate(), eltelt = ho < ma ? 1 : ho > ma ? 0 : new Date().getDate() / napok;
    const hoN = PZ_MONTHS[+ho.slice(5, 7) - 1].toLowerCase(), elN = PZ_MONTHS[+elozo.slice(5, 7) - 1].toLowerCase();
    const koGep = matchMedia('(min-width:1001px)').matches;
    if(koGep && !pzKoZart && !katok.some(k => k.n === pzKoNyit)){ const i = most.reduce((bi, v, j) => v > (most[bi] || 0) ? j : bi, 0); pzKoNyit = katok[i] ? katok[i].n : ''; }
    const sor = (k, i) => { const v = k.k || 0, m = most[i], p = v ? m / v : 0, tul = v && m > v, figy = v && !tul && p > eltelt + .1;
        const max = Math.max(50000, Math.ceil(Math.max(v * 2, mult[i] * 1.5, atl[i] * 2, m * 1.3) / 10000) * 10000);
        // gépen a részletek a jobb oldali dobozba kerülnek (mint a Tranzakcióknál), telefonon a kártya alatt nyílnak le
        const nyit = !koGep && pzKoNyit === k.n, sel = koGep && pzKoNyit === k.n;
        return `<div class="pz-ko-s${v ? '' : ' nincs'}${tul ? ' tul' : figy ? ' figy' : ''}${nyit ? ' nyit' : ''}${sel ? ' sel' : ''}" data-i="${i}" title="${nyit || sel ? '' : 'Koppints a részletekhez'}">${nyit ? '<div class="pz-ko-xb">' : ''}
            <div class="f">${pzIk(k.i, k.c)}<b>${esc(k.n)}</b>
                <label class="pz-ko-in"><input type="text" inputmode="numeric" data-pzko="${i}" value="${v ? esc(pzFt(v)) : ''}" placeholder="nincs keret" aria-label="${esc(k.n)} havi kerete"><span>Ft</span></label></div>
            <div class="sav" title="${hoN}: ${pzFt(m)} Ft${v ? ' / ' + pzFt(v) + ' Ft' : ''}"><i style="width:${v ? Math.min(100, Math.round(p * 100)) : 0}%"></i>${v && eltelt > 0 && eltelt < 1 ? `<u style="left:${Math.round(eltelt * 100)}%"></u>` : ''}</div>
            <div class="a"><span>${hoN}ban <b>${pzFt(m)} Ft</b>${v ? (tul ? ` · <em>${pzFt(m - v)} Ft-tal túllépve</em>` : ` · még ${pzFt(v - m)} Ft`) : ''}</span>
                <span class="g">${elN}: ${pzFt(mult[i])} · ${atl[i] ? `<button type="button" data-pzkoatl="${i}" title="Beírja a 3 havi átlagot">átlag ${pzFt(atl[i])}</button>` : 'átlag —'}</span></div>
            <input type="range" min="0" max="${max}" step="1000" value="${v}" data-pzkor="${i}" aria-label="${esc(k.n)} havi kerete csúszkával">${nyit ? koBal(k) + '</div>' + koJobb(k) : ''}</div>`; };
    // ---- kinyitott keret: alkategória-bontás, 6 havi grafikon, tételtáblázat
    const koTetelek = k => (pzTranz[ho] || []).filter(t => pzKi(t) && !t.kh && (t.k || 'Egyéb') === k.n);
    const hat = [5, 4, 3, 2, 1, 0].map(d => pzHoLep(ho, -d));
    const koBal = k => { const l = koTetelek(k), osszes = l.reduce((x, t) => x + (t.o || 0), 0) || 1, m = {};
        for(const t of l) m[t.a || ''] = (m[t.a || ''] || 0) + (t.o || 0);
        const al = Object.entries(m).sort((a, b) => b[1] - a[1]);
        const h6 = hat.map(h => pzTranz[h] ? tenyOf(h, k.n) : null), mx = Math.max(1, ...h6.map(v => v || 0));
        return `${al.length ? `<div class="pz-ko-xc">Alkategóriák</div><div class="pz-ko-al">${al.map(([a, v]) => `<div><span>${esc(a || 'Nincs alkategória')}</span><b>${pzFt(v)} Ft</b></div><div class="sv"><i style="width:${Math.round(v / osszes * 100)}%"></i></div>`).join('')}</div>` : ''}
            <div class="pz-ko-xc">Elmúlt 6 hónap</div><div class="pz-ko-h6">${h6.map((v, j) => `<i class="${hat[j] === ho ? 'on' : ''}" style="height:${v ? Math.max(4, Math.round(v / mx * 100)) : 2}%" title="${esc(pzHoNev(hat[j]))}: ${v == null ? 'betöltés…' : pzFt(v) + ' Ft'}"></i>`).join('')}</div>
            <div class="pz-ko-h6n">${hat.map(h => `<span>${(PZ_MONTHS[+h.slice(5, 7) - 1] || '').slice(0, 3).toLowerCase()}</span>`).join('')}</div>`; };
    const koJobb = k => { const l0 = koTetelek(k), db = {}; for(const t of l0) db[t.a || ''] = (db[t.a || ''] || 0) + 1;
        const l = l0.filter(t => !pzKoAl || (pzKoAl === '__' ? !t.a : t.a === pzKoAl))
            .sort((a, b) => pzKoRend === 'nagy' ? (b.o || 0) - (a.o || 0) : String(b.d).localeCompare(String(a.d)) || String(b.ido || '').localeCompare(String(a.ido || '')));
        const alok = pzAlkat('ki', k.n) || [], katok2 = pzLista('ki');
        const opt = (lst, v) => lst.map(x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
        const jel = l.filter(t => pzKoJel.has(t.id)).length;
        return `<div class="pz-ko-xj">
            <div class="pz-ko-xt"><div class="pz-ko-chip"><button type="button" data-pzkoal=""${!pzKoAl ? ' class="on"' : ''}>Mind <em>${l0.length}</em></button>${Object.entries(db).filter(([a]) => a).sort((a, b) => b[1] - a[1]).map(([a, n]) => `<button type="button" data-pzkoal="${esc(a)}"${pzKoAl === a ? ' class="on"' : ''}>${esc(a)} <em>${n}</em></button>`).join('')}${db[''] && Object.keys(db).length > 1 ? `<button type="button" data-pzkoal="__"${pzKoAl === '__' ? ' class="on"' : ''}>Nincs alkat. <em>${db['']}</em></button>` : ''}</div>
                <button type="button" class="pz-ko-rend" data-pzkorend>${pzKoRend === 'nagy' ? '↕ Legnagyobb' : '↕ Legújabb'}</button><button type="button" class="pz-ko-zar" data-pzkozar aria-label="Bezárás" title="Bezárás">×</button></div>
            ${l.length ? `<table class="pz-ko-tab"><thead><tr><th><input type="checkbox" data-pzkojmind${jel && jel === l.length ? ' checked' : ''} aria-label="Mind kijelölése"></th><th>Dátum</th><th>Megnevezés</th><th>Alkategória</th><th>Kategória</th><th class="o">Összeg</th></tr></thead><tbody>
                ${l.map(t => { const d = new Date(t.d + 'T12:00:00'); return `<tr data-pzkot="${esc(t.id)}"${pzKoJel.has(t.id) ? ' class="sel"' : ''}><td><input type="checkbox" data-pzkoj${pzKoJel.has(t.id) ? ' checked' : ''} aria-label="Kijelölés"></td>
                    <td class="d">${PZ_HO_ROV[d.getMonth()]} ${d.getDate()}.</td><td class="n"><button type="button" data-pzkonyit title="Tétel megnyitása">${pzNevLogo(t.m || '', 'mini') || ''}<span>${esc(pzNevRovid(t.m || '') || t.a || '—')}</span></button></td>
                    <td><select data-pzkoa aria-label="Alkategória"><option value="">—</option>${opt(t.a && !alok.includes(t.a) ? [t.a, ...alok] : alok, t.a || '')}</select></td>
                    <td><select data-pzkok aria-label="Kategória">${opt(katok2.map(x => x.n), t.k || 'Egyéb')}</select></td><td class="o">−${pzFt(t.o)} Ft</td></tr>`; }).join('')}</tbody></table>`
              : '<p class="pu-ures">Ebben a hónapban nincs ilyen tétel.</p>'}
            <div class="pz-ko-xf">${jel ? `<b>${jel} kijelölve →</b><select data-pzkotomeg aria-label="Áthelyezés kategóriába"><option value="">Áthelyezés…</option>${opt(katok2.map(x => x.n).filter(n => n !== k.n), '')}</select><button type="button" class="p" data-pzkotomegok>Alkalmaz</button>` : '<span class="pz-halvany">Jelölj ki tételeket a csoportos áthelyezéshez.</span>'}
                <span style="flex:1"></span><button type="button" data-pzkonaplo>Megnyitás a Tranzakciókban ›</button></div></div>`; };
    const ossz = () => { const K = katok.reduce((x, k) => x + (k.k || 0), 0), M = katok.reduce((x, k, i) => x + (k.k ? most[i] : 0), 0), MI = most.reduce((a, b) => a + b, 0);
        return `<div class="pz-ko-h"><span class="c">${koGep ? 'Havi keret' : 'Havi keret összesen'}</span><b>${pzFt(K)} Ft</b><span class="s">${katok.filter(k => k.k).length} kategóriának van kerete</span></div>
            <div class="pz-ko-h"><span class="c">${koGep ? 'Elköltve' : hoN.charAt(0).toUpperCase() + hoN.slice(1) + 'ban elköltve'}</span><b>${pzFt(MI)} Ft</b><span class="s">ebből keretes kategóriákban ${pzFt(M)} Ft</span></div>
            <div class="pz-ko-h"><span class="c">Még elkölthető</span><b class="${K - M < 0 ? 'neg' : ''}">${K - M < 0 ? '−' : ''}${pzFt(Math.abs(K - M))} Ft</b><span class="s">${eltelt > 0 && eltelt < 1 ? `a hónap ${Math.round(eltelt * 100)}%-a telt el` : ho < ma ? 'lezárt hónap' : 'a hónap még nem kezdődött el'}</span></div>
            <div class="pz-ko-h"><span class="c">${koGep ? 'Előző hónap' : elN.charAt(0).toUpperCase() + elN.slice(1) + 'ban'}</span><b>${pzFt(mult.reduce((a, b) => a + b, 0))} Ft</b><span class="s">3 havi átlag ${pzFt(atl.reduce((a, b) => a + b, 0))} Ft</span></div>`; };
    // Bezárt részletdoboz helyett: a hónap összképe (várható költés, túllépések, legjobban fogyó keretek, keret nélküli költések, 6 havi trend)
    const koOsszkep = () => {
        const MI = most.reduce((a, b) => a + b, 0), K = katok.reduce((x, k) => x + (k.k || 0), 0);
        const varhato = eltelt > 0 && eltelt < 1 ? Math.round(MI / eltelt) : 0;
        const sorok = katok.map((k, i) => ({ k, i, v: k.k || 0, m: most[i] }));
        const tul = sorok.filter(x => x.v && x.m > x.v).sort((a, b) => (b.m - b.v) - (a.m - a.v)).slice(0, 4);
        const fogy = sorok.filter(x => x.v && x.m <= x.v && x.m > 0).sort((a, b) => b.m / b.v - a.m / a.v).slice(0, 3);
        const nincs = sorok.filter(x => !x.v && x.m > 0).sort((a, b) => b.m - a.m).slice(0, 3);
        const h6 = hat.map(h => pzTranz[h] ? (pzTranz[h] || []).filter(t => pzKi(t) && !t.kh).reduce((a, t) => a + (t.o || 0), 0) : null), mx = Math.max(1, ...h6.map(x => x || 0));
        const van6 = h6.filter(x => x).length, ossz6 = h6.reduce((a, x) => a + (x || 0), 0);
        const sor = (x, jobb, cls) => `<button type="button" class="pz-ko-os" data-pzkosel="${x.i}">${pzIk(x.k.i, x.k.c)}<span class="n"><b>${esc(x.k.n)}</b><em>${pzFt(x.m)} Ft${x.v ? ' / ' + pzFt(x.v) + ' Ft' : ''}</em></span><span class="o${cls ? ' ' + cls : ''}">${jobb}</span></button>`;
        return `<aside class="card pz-reszlet pz-ko-p" aria-label="A hónap összképe">
        <div class="pz-r-fej"><i class="pz-ko-oik">${pzSvg('csuszka')}</i><div class="pz-r-cim"><b>Havi keretek</b><span>${esc(pzHoNev(ho).toLowerCase())} · összkép</span></div></div>
        <div class="pz-r-o"><span>−</span><b>${pzFt(MI)}</b><span>Ft</span></div>
        ${K ? `<div class="pz-ko-psav${MI > K ? ' tul' : ''}"><i style="width:${Math.min(100, Math.round(MI / K * 100))}%"></i>${eltelt > 0 && eltelt < 1 ? `<u style="left:${Math.round(eltelt * 100)}%"></u>` : ''}</div>
        <div class="pz-ko-pal">${MI > K ? `<em>${pzFt(MI - K)} Ft-tal az összes keret felett</em>` : `még <b>${pzFt(K - MI)} Ft</b> az összes keretből`} · ${Math.round(MI / K * 100)}%</div>` : ''}
        ${varhato ? `<div class="pz-r-tipp">Ebben a tempóban a hónap végére <b>${pzFt(varhato)} Ft</b> lesz${K ? ` – ${varhato > K ? `<b>${pzFt(varhato - K)} Ft-tal</b> a keret felett` : `<b>${pzFt(K - varhato)} Ft-tal</b> a keret alatt`}` : ''}.</div>` : ''}
        ${tul.length ? `<div class="pz-ko-pblk"><b class="pz-ko-pc">Túllépett keretek <em>${sorok.filter(x => x.v && x.m > x.v).length}</em></b>${tul.map(x => sor(x, '+' + pzFt(x.m - x.v) + ' Ft', 'tul')).join('')}</div>` : ''}
        ${fogy.length ? `<div class="pz-ko-pblk"><b class="pz-ko-pc">Legjobban fogyó keretek</b>${fogy.map(x => sor(x, Math.round(x.m / x.v * 100) + '%', x.m / x.v > eltelt + .1 ? 'figy' : '')).join('')}</div>` : ''}
        ${nincs.length ? `<div class="pz-ko-pblk"><b class="pz-ko-pc">Keret nélkül a legtöbb</b>${nincs.map(x => sor(x, pzFt(x.m) + ' Ft', '')).join('')}</div>` : ''}
        <div class="pz-r-tort"><b>Összes kiadás – elmúlt 6 hónap</b>
            <div class="pz-r-osz">${h6.map((x, j) => `<i style="height:${x ? Math.max(6, Math.round(x / mx * 100)) : 3}%"${hat[j] === ho ? ' class="on"' : ''} title="${esc(pzHoNev(hat[j]))}: ${x == null ? 'betöltés…' : pzFt(x) + ' Ft'}"></i>`).join('')}</div>
            <div class="pz-r-hok">${hat.map(h => `<span>${(PZ_MONTHS[+h.slice(5, 7) - 1] || '').slice(0, 3).toLowerCase()}</span>`).join('')}</div>
            <div class="pz-r-tipp">Átlag <b>${van6 ? pzFt(Math.round(ossz6 / van6)) : 0} Ft/hó</b>${van6 ? ` · ${van6} hónap adataiból` : ''}</div></div>
    </aside>`; };
    // Gépen a jobb oldali doboz ugyanaz a részletpanel, mint a Tranzakcióknál (pz-reszlet): fejléc, nagy összeg, 6 havi grafikon, tételek
    const koPanel = () => {
        // gépen egy tételre kattintva ugyanaz a részletpanel nyílik meg itt, mint a Tranzakcióknál (az × visszavisz a kerethez)
        if(koGep && pzKoTetel && pzReszletId === pzKoTetel && pzReszletTalal()) return pzReszletHtml().replace('class="card pz-reszlet"', 'class="card pz-reszlet pz-ko-p pz-ko-tet"');
        const i = katok.findIndex(k => k.n === pzKoNyit), k = katok[i];
        if(!k) return koOsszkep();
        const v = k.k || 0, m = most[i], tul = v && m > v, l0 = koTetelek(k), db = {}, osszes = m || 1;
        for(const t of l0) db[t.a || ''] = (db[t.a || ''] || 0) + (t.o || 0);
        const al = Object.entries(db).sort((a, b) => b[1] - a[1]);
        const l = l0.filter(t => !pzKoAl || (pzKoAl === '__' ? !t.a : t.a === pzKoAl))
            .sort((a, b) => pzKoRend === 'nagy' ? (b.o || 0) - (a.o || 0) : String(b.d).localeCompare(String(a.d)) || String(b.ido || '').localeCompare(String(a.ido || '')));
        const h6 = hat.map(h => pzTranz[h] ? tenyOf(h, k.n) : null), mx = Math.max(1, ...h6.map(x => x || 0)), van6 = h6.filter(x => x).length, ossz6 = h6.reduce((a, x) => a + (x || 0), 0);
        return `<aside class="card pz-reszlet pz-ko-p" aria-label="Keret részletei">
        <div class="pz-r-fej">${pzIk(k.i, k.c)}<div class="pz-r-cim"><b>${esc(k.n)}</b><span>${esc(pzHoNev(ho).toLowerCase())} · ${v ? 'havi keret ' + pzFt(v) + ' Ft' : 'nincs keret'}</span></div>
            <button type="button" class="pz-r-x" data-pzkopzar title="Bezárás – a hónap összképe" aria-label="Bezárás">×</button></div>
        <div class="pz-r-o${tul ? ' pz-ko-tulo' : ''}"><span>−</span><b>${pzFt(m)}</b><span>Ft</span></div>
        ${v ? `<div class="pz-ko-psav${tul ? ' tul' : ''}"><i style="width:${Math.min(100, Math.round(m / v * 100))}%"></i>${eltelt > 0 && eltelt < 1 ? `<u style="left:${Math.round(eltelt * 100)}%"></u>` : ''}</div>
        <div class="pz-ko-pal">${tul ? `<em>${pzFt(m - v)} Ft-tal túllépve</em>` : `még <b>${pzFt(v - m)} Ft</b> költhető`} · a keret ${Math.round(m / v * 100)}%-a</div>` : ''}
        ${al.length > 1 || (al[0] && al[0][0]) ? `<div class="pz-ko-pblk"><b class="pz-ko-pc">Alkategóriák</b>${al.map(([a, x]) => `<button type="button" class="pz-ko-pa${pzKoAl === (a || '__') ? ' on' : ''}" data-pzkoal="${pzKoAl === (a || '__') ? '' : esc(a || '__')}"><span>${esc(a || 'Nincs alkategória')}</span><b>${pzFt(x)} Ft</b><i style="width:${Math.round(x / osszes * 100)}%"></i></button>`).join('')}</div>` : ''}
        <div class="pz-r-tort"><b>${esc(k.n)} – elmúlt 6 hónap</b>
            <div class="pz-r-osz">${h6.map((x, j) => `<i style="height:${x ? Math.max(6, Math.round(x / mx * 100)) : 3}%"${hat[j] === ho ? ' class="on"' : ''} title="${esc(pzHoNev(hat[j]))}: ${x == null ? 'betöltés…' : pzFt(x) + ' Ft'}"></i>`).join('')}</div>
            <div class="pz-r-hok">${hat.map(h => `<span>${(PZ_MONTHS[+h.slice(5, 7) - 1] || '').slice(0, 3).toLowerCase()}</span>`).join('')}</div>
            <div class="pz-r-tipp">Összesen <b>${pzFt(ossz6)} Ft</b>${van6 ? ` · ${van6} hónapban · átlag <b>${pzFt(Math.round(ossz6 / van6))} Ft/hó</b>` : ''}</div></div>
        <div class="pz-ko-pblk"><div class="pz-ko-pfej"><b class="pz-ko-pc">Tételek <em>${l.length}</em></b><button type="button" class="pz-ko-prend" data-pzkorend>${pzKoRend === 'nagy' ? 'Legnagyobb elöl' : 'Legújabb elöl'}</button></div>
            ${l.length ? l.map(t => { const d = new Date(t.d + 'T12:00:00'); return `<div class="pz-ko-pt" data-pzkot="${esc(t.id)}"><button type="button" data-pzkonyit title="Tétel megnyitása">${pzSzolgAv(t.m || t.a || '?', 'kicsi')}<span class="n"><b>${esc(pzNevRovid(t.m || '') || t.a || '—')}</b><em>${PZ_HO_ROV[d.getMonth()]} ${d.getDate()}.${t.a ? ' · ' + esc(t.a) : ''}</em></span><span class="o">−${pzFt(t.o)} Ft</span></button></div>`; }).join('')
              : '<p class="pu-ures">Ebben a hónapban nincs ilyen tétel.</p>'}</div>
        <div class="pz-r-gombok">${atl[i] ? `<button type="button" class="pz-chip" data-pzkoatl="${i}" title="A 3 havi átlag (${pzFt(Math.round(atl[i] / 1000) * 1000)} Ft) beírása keretnek">Átlag beírása</button>` : ''}<button type="button" class="pz-chip" data-pzkonaplo>Megnyitás a Tranzakciókban</button></div>
    </aside>`; };
    const koSc = host.querySelector('.pz-ko-l')?.scrollTop || 0, koPSc = host.querySelector('.pz-ko-p')?.scrollTop || 0;
    host.innerHTML = `<div class="pz-ko${koGep ? ' ket' : ''}"><div class="pz-ko-b">
        <section class="pz-ko-fej">${ossz()}<div class="pz-ko-gb"><button type="button" data-pzkoatlmind>Átlagok az üresekbe</button><button type="button" data-pzkovissza>‹ Áttekintés</button></div></section>
        <section class="pz-ko-l">${katok.length ? katok.map(sor).join('') : '<p class="pu-ures">Még nincs kiadási kategória. A Tranzakciók → Kategóriák alatt veheted fel őket.</p>'}</section>
</div>${koGep ? koPanel() : ''}</div>`;
    // gépen a jobb oldali doboz pontosan a képernyő aljáig ér (a fejléc magasságától függetlenül)
    const koIgazit = () => { if(!koGep) return; const pp = host.querySelector('.pz-ko-p'), ll = host.querySelector('.pz-ko-l');
        if(pp) pp.style.height = Math.max(320, innerHeight - pp.getBoundingClientRect().top - 12) + 'px';
        if(ll){ ll.style.maxHeight = 'none'; ll.style.height = Math.max(240, innerHeight - ll.getBoundingClientRect().top - 12) + 'px'; } };   // a középső lista is a képernyő aljáig ér
    koIgazit(); { const l = host.querySelector('.pz-ko-l'), pp = host.querySelector('.pz-ko-p'); if(l && koSc) l.scrollTop = koSc; if(pp && koPSc) pp.scrollTop = koPSc; }
    requestAnimationFrame(koIgazit);
    const ment = () => { clearTimeout(pzKoMentId); pzKoMentId = setTimeout(() => { pzSaveKat(); if(typeof stoaToast === 'function') stoaToast('Havi keretek elmentve'); }, 700); };
    const allit = (i, v, rajz) => { const k = pzKatOf('ki', katok[i].n) || katok[i]; if(v > 0) { k.k = Math.round(v); katok[i].k = k.k; } else { delete k.k; delete katok[i].k; }
        const d = host.querySelector(`.pz-ko-s[data-i="${i}"]`), t = document.createElement('div'); t.innerHTML = sor(katok[i], i);
        if(rajz) d.replaceWith(t.firstElementChild); else { const uj = t.firstElementChild; d.className = uj.className; d.querySelector('.sav').innerHTML = uj.querySelector('.sav').innerHTML; d.querySelector('.a').innerHTML = uj.querySelector('.a').innerHTML; }
        host.querySelector('.pz-ko-fej').firstElementChild && (host.querySelectorAll('.pz-ko-h').forEach(x => x.remove()), host.querySelector('.pz-ko-fej').insertAdjacentHTML('afterbegin', ossz()));
        ment(); };
    host.oninput = e => {
        const r = e.target.closest('[data-pzkor]'); if(r){ const i = +r.dataset.pzkor; allit(i, +r.value, false); const inp = host.querySelector(`[data-pzko="${i}"]`); if(inp) inp.value = +r.value ? pzFt(+r.value) : ''; return; }
        const t = e.target.closest('[data-pzko]'); if(t){ const i = +t.dataset.pzko, v = pzNum(t.value) || 0; allit(i, v, false); const rr = host.querySelector(`[data-pzkor="${i}"]`); if(rr){ if(v > +rr.max) rr.max = Math.ceil(v * 1.5 / 10000) * 10000; rr.value = v; } }
    };
    const koTetel = el => { const id = el.closest('[data-pzkot]').dataset.pzkot; return (pzTranz[ho] || []).find(t => t.id === id); };
    const koMent = () => { pzSaveTranz(ho); pzSyncTervezo(ho); const sc = host.querySelector('.pz-ko-l')?.scrollTop || 0; renderPzKeretOldal().then(() => { const l = host.querySelector('.pz-ko-l'); if(l) l.scrollTop = sc; }); };
    const koRajz = () => { if(koGep){ const p = host.querySelector('.pz-ko-p'); if(p){ const sc = p.scrollTop; p.outerHTML = koPanel(); koIgazit(); const u = host.querySelector('.pz-ko-p'); if(u) u.scrollTop = sc; } return; }
        const i = katok.findIndex(k => k.n === pzKoNyit); const d = i >= 0 && host.querySelector(`.pz-ko-s[data-i="${i}"]`); if(d){ const t = document.createElement('div'); t.innerHTML = sor(katok[i], i); d.replaceWith(t.firstElementChild); } };
    host.onchange = e => { const t = e.target.closest('[data-pzko]'); if(t){ const v = pzNum(t.value) || 0; t.value = v ? pzFt(v) : ''; return; }
        if(e.target.matches('[data-pzkoa]')){ const x = koTetel(e.target); if(x){ x.a = e.target.value; pzSzabalyTanul(x); koMent(); } return; }
        if(e.target.matches('[data-pzkok]')){ const x = koTetel(e.target); if(x){ const uj = e.target.value; if(!(pzAlkat('ki', uj) || []).includes(x.a)) x.a = ''; x.k = uj; pzKoJel.delete(x.id); pzSzabalyTanul(x); koMent(); } return; }
        if(e.target.matches('[data-pzkoj]')){ const id = e.target.closest('[data-pzkot]').dataset.pzkot; if(e.target.checked) pzKoJel.add(id); else pzKoJel.delete(id); koRajz(); return; }
        if(e.target.matches('[data-pzkojmind]')){ const ids = [...host.querySelectorAll('.pz-ko-s.nyit [data-pzkot], .pz-ko-p [data-pzkot]')].map(r => r.dataset.pzkot); ids.forEach(id => e.target.checked ? pzKoJel.add(id) : pzKoJel.delete(id)); koRajz(); return; }
    };
    host.onclick = e => {
        const a = e.target.closest('[data-pzkoatl]'); if(a){ const i = +a.dataset.pzkoatl; allit(i, Math.round(atl[i] / 1000) * 1000, true); if(koGep) koRajz(); return; }
        if(e.target.closest('[data-pzkoatlmind]')){ katok.forEach((k, i) => { if(!k.k && atl[i]) allit(i, Math.round(atl[i] / 1000) * 1000, true); }); return; }
        if(e.target.closest('[data-pzkovissza]')){ pzView = 'attek'; renderPzView(); return; }
        const al = e.target.closest('[data-pzkoal]'); if(al){ pzKoAl = al.dataset.pzkoal; koRajz(); return; }
        if(e.target.closest('[data-pzkorend]')){ pzKoRend = pzKoRend === 'nagy' ? 'uj' : 'nagy'; koRajz(); return; }
        if(e.target.closest('[data-pzkopzar]')){ pzKoZart = true; pzKoNyit = ''; pzKoAl = ''; host.querySelectorAll('.pz-ko-s.sel').forEach(d => d.classList.remove('sel')); koRajz(); return; }
        const osel = e.target.closest('[data-pzkosel]'); if(osel){ const i = +osel.dataset.pzkosel, k = katok[i]; if(k){ pzKoZart = false; pzKoNyit = k.n; pzKoAl = '';
            host.querySelectorAll('.pz-ko-s.sel').forEach(d => d.classList.remove('sel')); const d = host.querySelector(`.pz-ko-s[data-i="${i}"]`); if(d){ d.classList.add('sel'); d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } koRajz(); } return; }
        if(e.target.closest('[data-pzkozar]')){ pzKoNyit = ''; pzKoJel.clear(); renderPzKeretOldal(); return; }
        if(e.target.closest('[data-pzkonyit]')){ const x = koTetel(e.target); if(!x) return;
            if(koGep){ pzKoTetel = x.id; pzReszletId = x.id; pzRAtu = ''; pzRSzab = ''; koRajz(); return; }
            pzTetelModal(x); return; }
        if(pzKoTetel && e.target.closest('.pz-ko-tet [data-pzrzar]')){ e.stopPropagation(); pzKoTetel = ''; pzReszletId = ''; koRajz(); return; }
        if(e.target.closest('[data-pzkonaplo]')){ const n = pzKoNyit; pzSz = { ...pzSz, kat: [n], al: [] }; pzKerHat = 'ho'; pzView = 'naplo'; renderPzView(); return; }
        if(e.target.closest('[data-pzkotomegok]')){ const uj = host.querySelector('[data-pzkotomeg]')?.value; if(!uj) return;
            for(const t of pzTranz[ho] || []) if(pzKoJel.has(t.id)){ if(!(pzAlkat('ki', uj) || []).includes(t.a)) t.a = ''; t.k = uj; pzSzabalyTanul(t, true); }
            pzKoJel.clear(); koMent(); return; }
        // a kártyára koppintás kinyitja / becsukja (a mezők, gombok és a táblázat kivételével)
        const kar = e.target.closest('.pz-ko-s');
        if(kar && !e.target.closest('input, select, button, label, .pz-ko-xj')){
            const n = katok[+kar.dataset.i].n; pzKoZart = false; pzKoNyit = koGep ? n : pzKoNyit === n ? '' : n; pzKoAl = ''; pzKoJel.clear();
            // gépen csak a kijelölés és a jobb doboz változik – a lista nem rajzolódik újra, így nem ugrik fel
            if(koGep){ host.querySelectorAll('.pz-ko-s.sel').forEach(d => d.classList.remove('sel')); kar.classList.add('sel'); koRajz();
                const hi = hat.filter(h => !pzTranz[h]); if(hi.length) Promise.all(hi.map(h => pzLoadTranz(h).catch(() => null))).then(() => { if(pzView === 'honap' && pzKoNyit === n) koRajz(); });
                return; }
            renderPzKeretOldal().then(() => { const d = host.querySelector('.pz-ko-s.nyit'); if(d) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
            const hi = hat.filter(h => !pzTranz[h]); if(pzKoNyit && hi.length) Promise.all(hi.map(h => pzLoadTranz(h).catch(() => null))).then(() => { if(pzView === 'honap' && pzKoNyit === n) koRajz(); });
        }
    };
}
async function renderPzHonap(){
    if(puStoa()) return renderPzKeretOldal();
    const host = document.getElementById('pzHonap'); if(!host) return;
    if(!host.innerHTML) host.innerHTML = sfVaz();
    await pzNezetBetolt();
    if(pzView !== 'honap') return;          // közben fület váltott

    const ho = pzTHo, lista = pzTranz[ho] || [];
    const ki = pzOsszKi(lista), be = pzOsszBe(lista), keret = pzKeretOssz();
    const ma = pzMaHo(), hossz = pzHoHossz(ho);
    const allas = ho === ma ? 'most' : ho < ma ? 'mult' : 'jovo';
    const nap = allas === 'most' ? new Date().getDate() : allas === 'mult' ? hossz : 0;
    const idoPct = Math.round(nap / hossz * 100);
    // A "még elkölthető" csak a keretes kategóriákat méri a keretükhöz: ha a
    // keret nélküli költés (pl. céges kiadás) is levonódna, a szám értelmetlen
    // mínuszba menne. Azt külön soron mutatjuk.
    const keretesKat = new Set(pzLista('ki').filter(k => (k.k || 0) > 0).map(k => k.n));
    const kiKeretes = lista.reduce((s, t) => s + (pzKi(t) && keretesKat.has(t.k || 'Egyéb') ? (t.o || 0) : 0), 0);
    const kiKeretNelkul = ki - kiKeretes;
    const maradt = keret - kiKeretes;
    const hatraNap = allas === 'most' ? hossz - nap + 1 : allas === 'jovo' ? hossz : 0;
    const honev = PZ_MONTHS[+ho.slice(5,7) - 1].toLowerCase();

    // --- keretek ---
    const koltes = new Map();
    for(const t of lista) if(pzKi(t)) koltes.set(t.k || 'Egyéb', (koltes.get(t.k || 'Egyéb') || 0) + (t.o || 0));
    const katok = pzLista('ki').filter(k => (k.k || 0) > 0 || koltes.get(k.n));
    // Átnevezett / törölt kategória tételei se vesszenek el a nézetből.
    for(const [n] of koltes) if(!katok.some(k => k.n === n)) katok.push({ n, i:'🏷️', c:'szurke', k:0 });
    // Állapot. A 100% nem riasztás: a lakbér az első napon elfogy, és ez rendben van.
    // A folyó hónapban a tempót is nézzük: ha sokkal gyorsabban fogy, mint telik a hónap.
    const allapot = (kolt, kk) => {
        if(!kk) return ['nincs', '·', 'Nincs keret'];
        const p = kolt / kk * 100;
        if(p > 100) return ['tul', '⚠', 'Túllépve'];
        if(p >= 100) return ['tele', '■', 'Elfogyott'];
        if(p >= 85 || (allas === 'most' && p >= 50 && p > idoPct + 25)) return ['fig', '!', 'Figyelj'];
        return ['ok', '✓', 'Rendben'];
    };
    // Kinyitott kategória tételei – a csempék alatt, teljes szélességben.
    const tetelekHtml = k => {
        if(pzCNyitva !== k.n) return '';
        const t = lista.filter(t => pzKi(t) && (t.k || 'Egyéb') === k.n).sort((a,b) => String(b.d).localeCompare(String(a.d)));
        return `<div class="pz-e-tetelek">${t.length ? t.map(pzNaploSorHtml).join('')
            : `<div class="pz-ures">Ebben a hónapban nincs tétel ebben a kategóriában.</div>`}</div>`;
    };
    // Keretes kategóriák: gyűrűs csempe (felhasználás %), nagy számmal a maradék.
    const napiOszto = allas === 'most' ? hatraNap : allas === 'jovo' ? hossz : 0;
    const KOR = 2 * Math.PI * 28;
    const keretesek = katok.filter(k => (k.k || 0) > 0);
    const keretHtml = keretesek.map(k => {
        const kolt = koltes.get(k.n) || 0, kk = k.k, marad = kk - kolt;
        let [cls, , cim] = allapot(kolt, kk);
        if(!kolt){ cls = 'ures'; cim = 'Érintetlen'; }
        const p = Math.round(kolt / kk * 100), nyitva = pzCNyitva === k.n;
        const szin = cls === 'tul' ? 'piros' : (k.c || 'szurke');
        return `<button type="button" class="pz-k2${nyitva ? ' nyit' : ''}" data-pzkeret="${esc(k.n)}" aria-expanded="${nyitva}">
                <span class="pz-k2-gy sz-${esc(szin)}"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="28" class="h"></circle>${kolt ? `<circle cx="36" cy="36" r="28" class="f" stroke-dasharray="${(Math.min(100, p) / 100 * KOR).toFixed(1)} ${KOR.toFixed(1)}" transform="rotate(-90 36 36)"></circle>` : ''}</svg><b${p >= 100 ? ' class="h3"' : ''}>${p > 999 ? '999+' : p + '%'}</b></span>
                <span class="fej"><span class="nev">${esc(k.n)}</span><em class="pz-all pz-all-${cls}">${cim}</em></span>
                <span class="v${marad < 0 ? ' neg' : ''}">${marad < 0 ? `+${pzFt(-marad)} Ft <small>túllépés</small>` : `${pzFt(marad)} Ft <small>maradt</small>`}</span>
                <span class="s"><i>${pzFt(kolt)} / ${pzFt(kk)} Ft</i>${napiOszto && marad > 0 ? ` · <i>~${pzFt(marad / napiOszto)} Ft/nap</i>` : ''}</span>
            </button>` + tetelekHtml(k);
    }).join('');
    // Keret nélküli költés: halvány, szaggatott csempék, a legnagyobb elöl.
    const nelkul = katok.filter(k => !(k.k > 0)).sort((a,b) => (koltes.get(b.n) || 0) - (koltes.get(a.n) || 0));
    const nelkulHtml = nelkul.length ? `
        <div class="pz-kn-fej"><span>Keret nélkül · ${pzFt(kiKeretNelkul)} Ft</span>
            <button type="button" class="pz-gy-reszl" id="pzKeretBtn3">Keretet adok nekik</button></div>
        <div class="pz-kn">${nelkul.map(k => {
            const nyitva = pzCNyitva === k.n;
            return `<button type="button" class="pz-kn-e${nyitva ? ' nyit' : ''}" data-pzkeret="${esc(k.n)}" aria-expanded="${nyitva}">
                ${pzIk(k.i, k.c)}<span><em>${esc(k.n)}</em><b>${pzFt(koltes.get(k.n) || 0)} Ft</b></span></button>` + tetelekHtml(k);
        }).join('')}</div>` : '';

    // --- fő szám ---
    const pKolt = keret ? Math.round(kiKeretes / keret * 100) : 0;
    // --- hónap végi előrejelzés (csak a folyó hónapban, a 3. naptól) ---
    // A változó költés (ami nem fix kifizetés) az eddigi napi tempóval megy
    // tovább; a fix tételek (előfizetés, törlesztő) nem szaporodnak, a még
    // nem rögzítettek viszont hozzáadódnak.
    const elozoLista = await pzLoadTranz(pzHoLep(ho, -1));
    if(pzView !== 'honap') return;
    const elore = allas === 'most' && nap >= 3 && nap < hossz, fixSzeru = pzFixSzeru(ho);
    const fixHatra = new Map(), valtozo = new Map();
    if(elore){
        for(const x of pzFixek(ho)) if(!pzFixMegvan(x, ho)) fixHatra.set(x.k || 'Egyéb', (fixHatra.get(x.k || 'Egyéb') || 0) + (x.o || 0));
        for(const t of lista) if(pzKi(t) && !fixSzeru(t)) valtozo.set(t.k || 'Egyéb', (valtozo.get(t.k || 'Egyéb') || 0) + (t.o || 0));
    }
    const pzVarhato = kat => elore ? Math.round((koltes.get(kat) || 0) + (valtozo.get(kat) || 0) / nap * (hossz - nap) + (fixHatra.get(kat) || 0)) : null;
    const osszVar = m => [...m.values()].reduce((a, b) => a + b, 0);
    const kiVarhato = elore ? Math.round(ki + osszVar(valtozo) / nap * (hossz - nap) + osszVar(fixHatra)) : null;
    const keretVarhato = elore ? katok.filter(k => (k.k || 0) > 0).reduce((s2, k) => s2 + pzVarhato(k.n), 0) : null;
    // Havi keret sáv: sötét, hegyes háttér; balra a keret felhasználása, középen
    // a havi egyenleg (keret − keretes költés), jobbra a bevétel és a kiadás az
    // előző hónaphoz mért változással.
    const vanElozo = elozoLista.length > 0;
    const dBe = be - pzOsszBe(elozoLista), dKi = ki - pzOsszKi(elozoLista);
    const valt = (d, jo) => !vanElozo ? '' : `<span class="pz-hb-d ${d === 0 ? '' : (d > 0) === jo ? 'jo' : 'rossz'}" title="az előző hónaphoz képest">${d > 0 ? '↑ +' : d < 0 ? '↓ −' : '± '}${pzFt(Math.abs(d))} Ft</span>`;
    const savAll = allapot(kiKeretes, keret)[0];
    const hero = keret ? `
        <div class="pz-hb">
            ${PZ_HEGY_SVG}
            <div class="pz-hb-keret">
                <span class="c">Havi keret</span>
                <b class="p">${pKolt}%</b>
                <span class="pz-hb-sav pz-hb-${savAll}"><i style="width:${Math.min(100, pKolt)}%"></i></span>
                <span class="l"><span><b>${pzFt(kiKeretes)} Ft</b> elköltve</span><span><b>${pzFt(keret)} Ft</b> havi keret</span></span>
            </div>
            <div class="pz-hb-egy">
                <span class="c">Havi egyenleg</span>
                <b class="v">${maradt < 0 ? '−' : ''}${pzFt(Math.abs(maradt))} Ft</b>
                <span class="s">A keret ${pKolt}%-a felhasználva</span>
            </div>
            <div class="pz-hb-kpi">
                <span class="ik ik-be"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20v-6M12 20V8M18 20V4"/></svg></span>
                <span class="t"><span class="c">Bevételek</span><b>${pzFt(be)} Ft</b>${valt(dBe, true)}</span>
            </div>
            <div class="pz-hb-kpi">
                <span class="ik ik-ki"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20v-4M12 20v-8M18 20V6"/><path d="M14 4h4v4"/></svg></span>
                <span class="t"><span class="c">Kiadások</span><b>${pzFt(ki)} Ft</b>${valt(dKi, false)}</span>
            </div>
        </div>` : `
        <div class="card pz-hero pz-hero-ures">
            <div><div class="c">${honev} eddig</div><div class="v">${pzFt(ki)} Ft kiadás</div>
                <div class="s">${pzFt(be)} Ft bevétel · ${be - ki >= 0 ? '' : '−'}${pzFt(Math.abs(be - ki))} Ft ${be - ki >= 0 ? 'maradt' : 'hiány'}</div></div>
            <div class="napi"><button type="button" class="btn primary" id="pzKeretBtn2">Havi keretek beállítása</button>
                <span>és itt azt látod, mennyi költhető még</span></div>
        </div>`;

    // --- jobb sáv: bevételek ---
    const tervSor = pzMonths(+ho.slice(0,4))[+ho.slice(5,7) - 1];
    const bevTeny = { fo:0, ovb:0, extra:0 };
    for(const t of lista) if(pzBe(t)){ const c = pzBevCel(t.k); bevTeny[c in bevTeny ? c : 'extra'] += (t.o || 0); }
    const bevSorok = [['fo','epulet','Főállás', tervSor.bevFoT], ['ovb','iroda','Mellékállás', tervSor.bevOvbT], ['extra','penz','Extra', null]]
        .filter(([c,,,terv]) => bevTeny[c] || terv);
    // --- jobb sáv: fix kifizetések ---
    const fixek = pzFixek(ho);
    const fixSor = (x, i) => {
        const kesz = pzFixMegvan(x, ho);
        const esedekes = !kesz && (allas === 'mult' || (allas === 'most' && x.nap <= nap));
        // Csak lista (nincs pipa): név, nap, összeg; ha a naplóban már megvan, „rögzítve”. Kattintásra szerkeszthető.
        return `<div class="pz-fix pz-fix-lista" role="button" tabindex="0" data-pzfixszerk="${x.tip}|${x.ei}" data-fajta="${x.fajta}" title="Szerkesztés">
                ${(pzNevLogo(x.n, 'pz-ikon') || pzIk(x.ik, x.c))}
            <span class="n">${esc(pzNevRovid(x.n))}<em${esedekes ? ' class="pz-warn"' : ''}>${x.nap}. nap${esedekes ? ' · esedékes volt' : kesz ? ' · rögzítve' : ''}</em></span>
            <b>${pzFt(x.o)} Ft</b></div>`;
    };
    const fixL = fixek.filter(x => x.fajta === 'fix'), eloL = fixek.filter(x => x.fajta !== 'fix');
    const listaOssz = l => l.reduce((a, x) => a + (x.o || 0), 0);

    // Telefonos (C terv) fej: nagyban a havi kiadás, alatta bevétel és maradék, utána a hónapok;
    // a keretek egy kártyában soronként, színes csíkkal (zöld / sárga / piros).
    const mHos = `<div class="pz-h-mfej"><div class="pz-a-hos"><span class="c">${esc(PZ_MONTHS[+ho.slice(5,7) - 1])} ${allas === 'most' ? 'eddig' : ''} · kiadás</span>
            <b>${pzFt(ki)}<small> Ft</small></b>
            <span class="s">${pzFt(be)} Ft bevétel · <b class="${be - ki < 0 ? 'neg' : 'poz'}">${be - ki < 0 ? '−' : ''}${pzFt(Math.abs(be - ki))} Ft ${be - ki < 0 ? 'hiány' : 'maradt'}</b>${keret ? `<br>a havi keret ${pKolt}%-a elfogyott` : ''}</span>
            ${elore ? `<span class="pz-elore"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>Hónap végére várhatóan <b>${pzFt(kiVarhato)} Ft</b>${keret ? ` · a keretből <b class="${keret - keretVarhato < 0 ? 'neg' : 'poz'}">${keret - keretVarhato < 0 ? `~${pzFt(keretVarhato - keret)} Ft túllépés` : `~${pzFt(keret - keretVarhato)} Ft marad`}</b>` : ''}</span>` : ''}</div>
        ${pzMobHokHtml('pzHMhok')}</div>`;
    const mSor = (k, kolt, kk) => {
        const nyitva = pzCNyitva === k.n, marad = kk - kolt, p = kk ? Math.round(kolt / kk * 100) : 0;
        const [cls] = kk ? allapot(kolt, kk) : ['nincs'];
        return `<button type="button" class="pz-hk-sor${nyitva ? ' nyit' : ''}" data-pzkeret="${esc(k.n)}" aria-expanded="${nyitva}">${pzIk(k.i, k.c)}
            <span class="n"><b>${esc(k.n)}</b><em class="${kk && marad < 0 ? 'neg' : ''}">${kk ? `${p}% · ` + (marad < 0 ? `túllépve ${pzFt(-marad)} Ft-tal` : `még ${pzFt(marad)} Ft`) : 'nincs keret'}${kk && elore && marad >= 0 ? (v => ` · <span class="pz-var${v > kk ? ' tul' : ''}" title="Az eddigi tempóval a hónap végére">várhatóan ${pzFt(v)} Ft</span>`)(pzVarhato(k.n)) : ''}</em>
                ${kk ? `<span class="pz-hk-csik pz-hk-${cls}"><i style="width:${Math.min(100, p)}%"></i></span>` : ''}</span>
            <span class="o${kk ? ' kk' : ''}">${kk ? `<b>${pzFt(kolt)} Ft</b><small>/ ${pzFt(kk)} Ft</small>` : `${pzFt(kolt)} Ft`}</span></button>` + tetelekHtml(k);
    };
    const mKeretek = katok.length ? `<section class="card pz-sec pz-hk-m">
        ${keretesek.length ? `<h4 class="pz-sec-title">Havi keretek<button type="button" class="link pz-sec-link" id="pzKeretBtn4" data-pzkeretbtn>Beállítás</button></h4>
            ${keretesek.map(k => mSor(k, koltes.get(k.n) || 0, k.k)).join('')}` : ''}
        ${keretesek.length ? '' : '<div class="pz-kr-szink" id="pzHSzink">Keretek szinkronjának ellenőrzése…</div>'}
        ${nelkul.length ? `<h4 class="pz-sec-title">Keret nélkül<span class="pz-sec-note">${pzFt(kiKeretNelkul)} Ft</span>${keretesek.length ? '' : '<button type="button" class="link pz-sec-link" data-pzkeretbtn>Keretet adok</button>'}</h4>
            ${nelkul.map(k => mSor(k, koltes.get(k.n) || 0, 0)).join('')}` : ''}
        </section>` : '';
    host.innerHTML = mHos + hero + mKeretek + `
        <div class="pz-c-lay">
            <div>
                ${katok.length ? `${keretesek.length ? `<div class="pz-k2-fej"><span>Költségkeretek</span><span>${keretesek.length} keret · <b>${pzFt(Math.abs(maradt))} Ft</b> ${maradt < 0 ? 'túllépés' : 'maradt'} összesen</span></div>
                    <div class="pz-k2-racs">${keretHtml}</div>` : ''}${nelkulHtml}`
                    : `<section class="card pz-sec"><div class="pz-ures">Ebben a hónapban még nincs kiadás, és keret sincs beállítva.</div></section>`}
            </div>
            <div class="pz-rail pz-h3">
                <section class="card pz-sec"><h4 class="pz-sec-title">Bevételek<span class="pz-sec-note pz-jobbra">${pzFt(be)} Ft</span></h4>
                    ${bevSorok.length ? `<div class="pz-rs">${bevSorok.map(([c,ik,n,terv]) => `
                        <div class="pz-rs-sor">${pzIk(ik, 'zold')}
                            <span class="n">${n}<em>${terv ? `terv: ${pzFt(terv)} Ft` : 'nem tervezett'}</em></span>
                            <b class="pz-up">+${pzFt(bevTeny[c])}</b></div>`).join('')}</div>`
                    : `<div class="pz-ures">Nincs rögzített bevétel.</div>`}
                </section>
                ${[['fix', 'Fix kiadások', fixL, 'Nincs fix kiadás (pl. adó, biztosítás, törlesztő).'], ['elofiz', 'Előfizetések', eloL, 'Nincs előfizetés.']].map(([f, cim, l, ures]) => `
                <section class="card pz-sec"><h4 class="pz-sec-title">${cim}<span class="pz-sec-note">${l.length ? pzFt(listaOssz(l)) + ' Ft' : ''}</span><button type="button" class="link pz-sec-link pz-jobbra" data-pzfixuj="${f}">+ Új</button></h4>
                    ${l.length ? `<div class="pz-rs">${l.map(fixSor).join('')}</div>` : `<div class="pz-ures">${ures}</div>`}
                </section>`).join('')}
            </div>
        </div>`;
    pzMobHokGorget('pzHMhok');
    puSzink();
}
// Keret nélkül: megnézi, a szerveren van-e beállított keret (másik eszközről).
function puSzink(){
    const hsz = document.getElementById('pzHSzink');
    if(hsz) pzKatSzinkronInfo().then(x => {
        if(!hsz.isConnected) return;
        hsz.className = 'pz-kr-szink ' + (x.hiba ? 'hiba' : x.szerverDb ? 'elter' : '');
        hsz.innerHTML = x.hiba ? `<b>A kategóriák nem olvashatók a szerverről:</b> ${esc(x.hiba)}`
            : x.szerverDb ? `<b>A szerveren ${x.szerverDb} keret van, itt mégsem látszik.</b> <span class="g"><button type="button" class="btn" data-pzszle2>Keretek letöltése</button></span>`
            : `A szerveren ${x.szerverVan ? `nincs beállított keret (${x.szerverKat} kategória, mentve ${esc(x.szerverIdo)})` : 'még nincs mentett kategória-lista'}. Ha gépen látod a kereteidet, nyisd meg ott a Pénzügyeket – onnan felkerülnek.`;
    });
}

/* ---- NAPLÓ NÉZET ---- */
// A kategória szövegként, az alkategória a kategória SZÍNÉBEN chipként –
// így egy pillantásra elválik, és színben is összetartozik a kettő.
// (Az Áttekintés "Legutóbbi tételek" listája is ezt használja.)
function pzCimkekHtml(t, tarcaNev, elotag){
    const ik = pzIkon(t.k);
    return `<span class="pz-cimkek">${elotag ? `<span class="pz-cimke-halv">${esc(elotag)}</span>` : ''}`
        + `${t.k ? `<span class="pz-kat-szoveg">${esc(t.k)}</span>` : ''}`
        + `${t.a ? `<span class="pz-tag sz-${esc(ik.c)}">${esc(t.a)}</span>` : ''}`
        + `${tarcaNev ? `<span class="pz-cimke-halv">${pzSvg('penztarca')}${esc(tarcaNev)}</span>` : ''}</span>`;
}
// Tételsor (a "B · Banki app" minta): nagy kerek kategória-ikon; fent név +
// összeg, lent kategória · alkategória-chip, az összeg alatt a tárca.
// Kijelölő módban jelölőnégyzet kerül elé. Nem <button>, mert jelölőnégyzet
// nem lehet gombban – ezért role="button" és billentyűvel is nyitható.
function pzSorKeret(t, tartalom){
    const jel = pzJelol && pzView === 'naplo';
    return `<div class="pz-nt pz-ntb pz-sorgomb${t.t === 'atu' ? ' pz-nt-atu' : ''}${t.kh ? ' pz-kh' : ''}${jel && pzJelolt.has(t.id) ? ' jelolt' : ''}" data-pztid="${esc(t.id)}" role="button" tabindex="0"
        title="${jel ? 'Kijelölés' : 'Szerkesztés'}">${jel ? `<span class="pz-jelolo" aria-hidden="true">${pzJelolt.has(t.id) ? '✓' : ''}</span>` : ''}${tartalom}</div>`;
}
// Átutalás-sor. Tárca-szűrővel az adott tárca szemszögéből kap előjelet.
function pzAtuSorHtml(t, tarcaSzuro, datum){
    const a = pzTarcaOf(t.p), b = pzTarcaOf(t.p2);
    const jel = typeof tarcaSzuro === 'string' && tarcaSzuro ? (t.p2 === tarcaSzuro ? '+' : '−') : '';
    return pzSorKeret(t, `${pzAtuAvHtml(t) || `<i class="pz-nt-ik sz-kek">${pzSvg('atutal')}</i>`}
        <span class="n"><b>${esc(pzNevRovid(t.m) || 'Átutalás')}</b><span class="pz-al">${[typeof datum === 'string' ? datum : '', 'Átutalás', `${a ? a.n : '?'} → ${b ? b.n : '?'}`].filter(Boolean).map(esc).join(' · ')}</span>${pzMobAlsor(`${a ? a.n : '?'} → ${b ? b.n : '?'}`, typeof datum === 'string' ? datum : '')}</span>
        <span class="jobb"><b class="o pz-atu-o">${jel}${pzFt(t.o)} Ft</b></span>`);
}
// A banki importból jövő megnevezés gyakran duplázott ("Orlen Hu, Orlen Hu") – megjelenítéskor egyszer.
// A bankok a megnevezésbe számlaszámot, IBAN-t, kártyaszámot, tranzakció-azonosítót
// tesznek – ezek a listában csak a helyet foglalják. Megjelenítéskor (és importnál)
// kiszűrjük őket; ha semmi sem maradna, az eredeti marad.
function pzMegjRovid(m){
    const eredeti = String(m || '').trim();
    let s = ' ' + eredeti + ' ';
    s = s.replace(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,8}(?:[ ]?[A-Z0-9]{1,4})?\b/g, ' ')                 // IBAN
         .replace(/\b\d{8}-\d{8}(?:-\d{8})?\b/g, ' ')                                                      // belföldi számlaszám
         .replace(/\b\d{4,6}[X*•]{4,}\d{0,4}\b|[X*•]{4,}\d{2,4}\b/gi, ' ')                               // kártyaszám-maszk
         .replace(/\b(?:ref(?:erence)?|közl(?:emény)?|azonosító|tranz(?:akció)?(?:[ .-]*az(?:onosító)?)?|trx|id|ügyl(?:et)?(?:[ .-]*az)?|auth(?:orizáció)?)[ .]*[:#]?[ ]*(?=[A-Z\/\-_.]*\d)[A-Z0-9][A-Z0-9\/\-_.]{4,}/gi, ' ');
    s = s.split(/\s+/).map(w => {
        w = w.replace(/[\/\-_#:]\d{5,}$/, '');                                   // "bolt.eu/o/2510271234" → "bolt.eu/o"
        const sz = (w.match(/\d/g) || []).length;
        if(sz >= 5 && sz / w.length >= 0.4) return '';                         // főleg számjegyből álló hosszú szó
        if(/^[A-Z0-9]{10,}$/i.test(w) && sz >= 3) return '';                    // hosszú vegyes azonosító
        return w;
    }).filter(Boolean).join(' ');
    s = s.replace(/\s+([,;:])/g, '$1').replace(/^[\s,;:\-–]+|[\s,;:\-–\/]+$/g, '').replace(/\s{2,}/g, ' ');
    return s.length >= 2 ? s : eredeti;
}
// Ismétlődőnek jelölt tétel előfizetéshez kötése. Ugyanannál a szolgáltatónál több külön előfizetés is
// lehet (pl. több biztosítás): a meglévőhöz csak hasonló összeg (±15%) mellett kötjük, és ha abban a
// hónapban még nincs hozzá kötött másik tétel; különben új előfizetés jön létre (a név kiegészítve).
// Visszaadja, változott-e az előfizetés-lista.
function pzEloKot(t){
    const lista = pzTorzsGet().elofiz, ho = String(t.d || '').slice(0, 7);
    const alap = String(pzNevTiszta(t.m || '') || t.a || t.k || 'Előfizetés').slice(0, 60), sl = v => pzSlug(v).replace(/^-+|-+$/g, ''), as = sl(alap);
    const foglalt = x => (pzTranz[ho] || []).some(y => y.id !== t.id && y.elo && y.elo === pzSlug(x.n));
    const rs = sl(pzNevRovid(t.m || ''));
    const x0 = lista.find(x => { const ok = [x.n, ...(x.al || [])].some(v => { const n = sl(v); return n === as || n.startsWith(as + '-') || (rs && sl(pzNevRovid(v)) === rs); }); return ok && Math.abs((x.o || 0) - (t.o || 0)) <= (t.o || 0) * 0.15 && !foglalt(x); });
    if(x0){ t.elo = pzSlug(x0.n); return false; }
    const van = n => lista.some(y => pzSlug(y.n) === pzSlug(n));
    let n = alap;
    if(van(n)){ n = t.a && !van(alap + ' – ' + t.a) ? alap + ' – ' + t.a : alap + ' – ' + pzFt(t.o) + ' Ft'; for(let i = 2; van(n); i++) n = `${alap} – ${pzFt(t.o)} Ft (${i})`; }
    lista.push({ n, o: t.o, nap: +String(t.d).slice(8, 10) || 1, k: t.k });
    t.elo = pzSlug(n); return true;
}
// Régi hiba javítása: egy hónapban több tétel ugyanahhoz az előfizetéshez kötve (eltérő összeggel) –
// a legközelebbi összegű marad, a többi saját előfizetést kap.
let pzEloJavitva = false;
async function pzEloJavitEgyszer(){
    if(pzEloJavitva) return; pzEloJavitva = true;
    const ma = pzMaHo(), hok = [0, 1, 2, 3, 4, 5].map(i => pzHoLep(ma, -i));
    try { await pzLoadTorzs(); await Promise.all(hok.map(h => pzLoadTranz(h))); } catch(e){ pzEloJavitva = false; return; }
    if(pzEloSzetvalaszt()){ if(pzView === 'nyilv' && pzNyilv === 'elofiz') renderPzTorzs(); else if(pzView === 'naplo') renderPzNaplo(); }
}
function pzEloSzetvalaszt(){
    const lista = pzTorzsGet().elofiz; let torzsValt = false; const hok = new Set();
    for(const [ho, l] of Object.entries(pzTranz)){
        const csop = {};
        for(const t of l || []) if(t.elo && pzKi(t) && !String(t.id).startsWith('fix_')) (csop[t.elo] = csop[t.elo] || []).push(t);
        for(const [slug, ts] of Object.entries(csop)){ if(ts.length < 2) continue;
            const x = lista.find(y => pzSlug(y.n) === slug), o = x ? x.o || 0 : ts[0].o;
            ts.sort((a, b) => Math.abs((a.o || 0) - o) - Math.abs((b.o || 0) - o));
            for(const t of ts.slice(1)){ delete t.elo; torzsValt = pzEloKot(t) || torzsValt; hok.add(ho); }
        }
    }
    if(torzsValt) pzSaveTorzs();
    for(const h of hok) pzSaveTranz(h);
    return hok.size > 0;
}
// Megjelenítéshez rövidített név: a banki kivonat „To UNIQA Biztosító Zrt., UNIQA Biztosító Zrt.” nevéből „UNIQA Biztosító”.
// Csak a kiírásra – a kulcsok, előfizetés-kötések és logó-beállítások továbbra is a teljes névből (pzNevTiszta) számolnak.
const PZ_CEGFORMA = /[\s,]+(?:k\.?\s?f\.?\s?t\.?|z\.?\s?r\.?\s?t\.?|ny\.?\s?rt\.?|b\.?\s?t\.?|kkt\.?|e\.?\s?v\.?|ltd\.?|limited|gmbh|inc\.?|llc|s\.?\s?a\.?|s\.?r\.?o\.?|b\.?\s?v\.?|plc|ag|oy|ab|sp\.?\s?z\s?o\.?\s?o\.?)\.?$/i;
const pzNevRovidCache = new Map();
function pzNevRovid(m){
    m = String(m || ''); if(pzNevRovidCache.has(m)) return pzNevRovidCache.get(m);
    const teljes0 = pzNevTiszta(m), vg = teljes0.match(/\s+[–—]\s+(.+)$/), teljes = vg ? teljes0.slice(0, vg.index) : teljes0, kis = v => pzNorm(v).replace(/[^a-z0-9]+/g, ' ').trim(), l = [];
    for(let r of teljes.split(/\s*[,;]\s*/)){
        const szemely = /^(?:to|from|payment (?:to|from)|transfer (?:to|from))\s+/i.test(r);
        r = r.replace(/^(?:to|from|payment (?:to|from)|transfer (?:to|from)|card payment(?: to)?|átutalás|utalás|kártyás vásárlás)\s*[:\-–]?\s+/i, '');
        // „From Balázs Kecskeméti” (Revolut, angol sorrend) → „Kecskeméti Balázs”
        if(szemely && /^\p{Lu}[\p{L}'-]+\s+\p{Lu}[\p{L}'-]+$/u.test(r) && !PZ_CEGFORMA.test(' ' + r) && !PZ_SZOLG_WEB[pzNorm(r.split(/\s+/)[0])]) r = r.split(/\s+/).reverse().join(' ');
        for(let i = 0; i < 3 && PZ_CEGFORMA.test(r); i++) r = r.replace(PZ_CEGFORMA, '');
        r = r.replace(/[\s,\-–]+$/, '').trim(); if(!r || /^(?:k\.?ft|z\.?rt|b\.?t|ny\.?rt)\.?$/i.test(r)) continue;
        const k = kis(r); if(!k) continue;
        const j = l.findIndex(x => { const kx = kis(x); return kx === k || kx.includes(k) || k.includes(kx); });
        if(j < 0) l.push(r); else if(r.length < l[j].length) l[j] = r;     // ismétlődő név: a rövidebb változat marad
    }
    let v = (l.join(', ') || teljes) + (vg ? ' – ' + vg[1] : '');
    { const sz = pzTorzsData && pzSzolgOf(m); if(sz && sz.nev) v = sz.nev + (vg ? ' – ' + vg[1] : ''); }   // a szolgáltatói profilban megadott név     // a „ – 5 000 Ft” megkülönböztető vég marad
    if(pzNevRovidCache.size > 3000) pzNevRovidCache.clear(); pzNevRovidCache.set(m, v); return v;
}
const pzNevTiszta = m => { const l = []; for(const r of pzMegjRovid(m).split(/\s*,\s*/)) if(r && !l.some(x => x.toLowerCase() === r.toLowerCase())) l.push(r); return l.join(', '); };

/* ---- CÍMKÉK ----
   Egy tételhez több címke is tartozhat (pl. „Valencia 2026”), kategóriától
   függetlenül: így egy nyaralás szállása, repjegye, éttermei és taxija egyben
   összesíthető. A tételen: tg:['Valencia 2026']. A címkék listája a
   törzsadatokban (cimke:[{n, hok:[…]}]) – a hok azokat a hónapokat jegyzi, ahol
   a címke előfordul, hogy az összesítőhöz ne kelljen minden hónapot betölteni. */
const pzTg = t => Array.isArray(t && t.tg) ? t.tg.filter(Boolean) : [];
function pzCimkeLista(){
    const l = pzTorzsGet().cimke || (pzTorzsGet().cimke = []);
    const nevek = new Map(l.map(x => [pzNorm(x.n), x]));
    // a betöltött tételekben szereplő, de még nem nyilvántartott címkék is
    for(const lista of Object.values(pzTranz)) for(const t of lista || []) for(const n of pzTg(t)) if(!nevek.has(pzNorm(n))){ const x = { n, hok:[] }; nevek.set(pzNorm(n), x); }
    return [...nevek.values()];
}
// A tételek mentésekor: a címkék és a hónapjuk bekerül a nyilvántartásba. Igaz, ha változott.
function pzCimkeJegyez(tetelek){
    const l = pzTorzsGet().cimke || (pzTorzsGet().cimke = []); let valt = false;
    for(const t of tetelek) for(const n of pzTg(t)){
        let x = l.find(y => pzNorm(y.n) === pzNorm(n));
        if(!x){ x = { n, hok:[] }; l.push(x); valt = true; }
        const h = String(t.d || '').slice(0, 7);
        if(h && !(x.hok || (x.hok = [])).includes(h)){ x.hok.push(h); x.hok.sort(); valt = true; }
    }
    if(valt) pzSaveTorzs();
    return valt;
}
// Címke-normalizálás: a már létező írásmódot használjuk („valencia 2026” → „Valencia 2026”).
const pzCimkeNev = n => { n = String(n || '').trim().replace(/^#/, '').replace(/\s+/g, ' ').slice(0, 40); if(!n) return '';
    const x = pzCimkeLista().find(y => pzNorm(y.n) === pzNorm(n)); return x ? x.n : n; };
const pzTgHtml = t => pzTg(t).map(n => `<span class="pz-tg" title="Címke: ${esc(n)}">${esc(n)}</span>`).join('');
// Címke-választó (új tétel ablak, tömeges szerkesztés): a kiválasztottak és a legutóbbiak chipként, mellette új címke mező.
function pzCimkeValasztoHtml(kijelolt, attr){
    const kij = new Set(kijelolt.map(pzNorm));
    const l = pzCimkeLista().slice().sort((a, b) => String((b.hok || []).slice(-1)[0] || '').localeCompare(String((a.hok || []).slice(-1)[0] || '')));
    const lat = [...kijelolt.map(n => ({ n })), ...l.filter(x => !kij.has(pzNorm(x.n))).slice(0, 8)];
    return lat.map(x => `<button type="button" class="pz-chip pz-tg-chip${kij.has(pzNorm(x.n)) ? ' on' : ''}" ${attr}="${esc(x.n)}">#${esc(x.n)}</button>`).join('')
        + `<input type="text" class="pz-tg-uj" data-pztguj placeholder="+ új címke (pl. Valencia 2026)" maxlength="40" autocomplete="off" aria-label="Új címke">`;
}

// Tömeges címkézés: a kijelölt tételekre rátesz / levesz egy címkét.
// ===== Címkék összesítő: mennyibe került az egész nyaralás? =====
async function pzCimkeOsszesito(nyitott){
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal pz-tg-modal" style="max-width:720px;">
        <div class="modal-head"><h3>Címkék</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body" id="pzTgBody"><p class="pz-sec-note">Betöltés…</p></div>
    </div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-pzx]')) ov.remove(); });
    await pzLoadTorzs().catch(() => null);
    const hok = new Set();
    for(const x of pzTorzsGet().cimke || []) for(const h of x.hok || []) hok.add(h);
    for(let i = 0; i < 12; i++) hok.add(pzHoLep(pzMaHo(), -i));
    await Promise.all([pzLoadKat(), ...[...hok].map(h => pzLoadTranz(h).catch(() => null))]);
    if(!ov.isConnected) return;
    const body = ov.querySelector('#pzTgBody'), head = ov.querySelector('.modal-head h3');
    const tetelek = n => Object.values(pzTranz).flatMap(l => l || []).filter(t => pzTg(t).some(x => pzNorm(x) === pzNorm(n)));
    const ossz = l => { const ki = l.filter(t => t.t === 'ki').reduce((s, t) => s + (t.o || 0), 0), be = l.filter(t => t.t === 'bev').reduce((s, t) => s + (t.o || 0), 0);
        const d = l.map(t => t.d).sort(); return { ki, be, db: l.length, tol: d[0] || '', ig: d[d.length - 1] || '' }; };
    const idoszak = o => !o.tol ? '' : o.tol === o.ig ? o.tol.replace(/-/g, '.') + '.' : `${o.tol.replace(/-/g, '.')}. – ${o.ig.slice(o.tol.slice(0,4) === o.ig.slice(0,4) ? 5 : 0).replace(/-/g, '.')}.`;
    const lista = () => {
        head.textContent = 'Címkék';
        const l = pzCimkeLista().map(x => ({ n: x.n, ...ossz(tetelek(x.n)) })).filter(x => x.db).sort((a, b) => b.ig.localeCompare(a.ig));
        body.innerHTML = l.length ? `<p class="pz-sec-note" style="margin:0 0 12px;">Egy címke több kategórián átívelő kiadásokat fog össze – pl. egy nyaralás szállása, repjegye, étkezései és programjai.</p>
            <div class="pz-tg-lista">${l.map(x => `<button type="button" class="pz-tg-kartya" data-pztgnyit="${esc(x.n)}">
                <span class="n"><b>#${esc(x.n)}</b><em>${esc(idoszak(x))} · ${x.db} tétel</em></span>
                <span class="o">−${pzFt(x.ki)} Ft${x.be ? `<em class="pz-up">+${pzFt(x.be)} Ft</em>` : ''}</span></button>`).join('')}</div>`
            : `<div class="pz-ures" style="padding:24px 8px;line-height:1.6;"><b>Még nincs címkéd.</b><br>Egy tételhez a szerkesztőben adhatsz címkét (pl. „Valencia 2026”),
                vagy a Tranzakcióknál a <b>Kijelölés</b> gombbal egyszerre többhöz is – utána itt látod, mennyibe került az egész.</div>`;
    };
    const reszlet = n => {
        const l = tetelek(n).sort((a, b) => String(a.d).localeCompare(String(b.d))), o = ossz(l);
        head.textContent = '#' + n;
        const kiL = l.filter(t => t.t === 'ki'), katok = new Map();
        for(const t of kiL){ const k = t.k || 'Egyéb'; const x = katok.get(k) || { o:0, al:new Map() }; x.o += t.o || 0; if(t.a) x.al.set(t.a, (x.al.get(t.a) || 0) + (t.o || 0)); katok.set(k, x); }
        const max = Math.max(1, ...[...katok.values()].map(x => x.o));
        const napok = o.tol ? Math.round((Date.parse(o.ig) - Date.parse(o.tol)) / 864e5) + 1 : 0;
        body.innerHTML = `<button type="button" class="pz-link" data-pztgvissza style="margin-bottom:12px;">‹ Összes címke</button>
            <div class="pz-tg-fo"><div><small>Összes kiadás</small><b>${pzFt(o.ki)} Ft</b></div>
                <div><small>Időszak</small><b>${esc(idoszak(o))}</b>${napok > 1 ? `<em>${napok} nap · ${pzFt(Math.round(o.ki / napok))} Ft/nap</em>` : ''}</div>
                <div><small>Tételek</small><b>${o.db}</b>${o.be ? `<em class="pz-up">+${pzFt(o.be)} Ft bevétel / visszatérítés</em>` : ''}</div></div>
            <h4 class="pz-im-cim">Kategóriánként</h4>
            <div class="pz-tg-kat">${[...katok.entries()].sort((a, b) => b[1].o - a[1].o).map(([k, x]) => { const ik = pzIkon(k); return `
                <div class="pz-tg-ks">${pzIk(ik.i, ik.c)}<span class="n"><b>${esc(k)}</b>${x.al.size ? `<em>${[...x.al.entries()].sort((a, b) => b[1] - a[1]).map(([a, v]) => `${esc(a)} ${pzFt(v)}`).join(' · ')}</em>` : ''}
                    <span class="sv"><i class="sz-${esc(ik.c)}" style="width:${Math.round(x.o / max * 100)}%"></i></span></span>
                    <span class="o">${pzFt(x.o)} Ft<em>${o.ki ? Math.round(x.o / o.ki * 100) : 0}%</em></span></div>`; }).join('')}</div>
            <h4 class="pz-im-cim">Tételek</h4>
            <div class="pz-tg-tetelek">${l.map(t => `<div class="pz-tg-t"><span class="d">${esc(t.d.slice(5).replace('-', '.'))}.</span><span class="n">${esc(pzNevRovid(t.m) || t.a || t.k || '—')}<em>${esc([t.k, t.a].filter(Boolean).join(' › '))}</em></span><b class="${t.t === 'bev' ? 'pz-up' : ''}">${t.t === 'bev' ? '+' : '−'}${pzFt(t.o)} Ft</b></div>`).join('')}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;"><button type="button" class="btn" data-pztgszur="${esc(n)}">Megnyitás a Tranzakciók listában</button>
                <button type="button" class="btn" data-pztgatnev="${esc(n)}">Átnevezés</button><button type="button" class="btn pz-jtorol" data-pztgtorol="${esc(n)}">Címke törlése</button></div>`;
    };
    // a címke átnevezése / törlése minden érintett tételen
    const modosit = async (n, uj) => {
        const hoSet = new Set();
        for(const [h, l] of Object.entries(pzTranz)) for(const t of l || []){
            if(!pzTg(t).some(x => pzNorm(x) === pzNorm(n))) continue;
            const m = pzTg(t).filter(x => pzNorm(x) !== pzNorm(n)); if(uj && !m.some(x => pzNorm(x) === pzNorm(uj))) m.push(uj);
            if(m.length) t.tg = m; else delete t.tg; hoSet.add(h);
        }
        const r = pzTorzsGet().cimke || [], i = r.findIndex(x => pzNorm(x.n) === pzNorm(n));
        if(i >= 0){ if(uj && !r.some(x => pzNorm(x.n) === pzNorm(uj))) r[i].n = uj; else r.splice(i, 1); }
        pzSaveTorzs();
        for(const h of hoSet) pzSaveTranz(h);
    };
    if(nyitott && tetelek(nyitott).length) reszlet(nyitott); else lista();
    body.addEventListener('click', async e => {
        const ny = e.target.closest('[data-pztgnyit]'); if(ny){ reszlet(ny.dataset.pztgnyit); return; }
        if(e.target.closest('[data-pztgvissza]')){ lista(); return; }
        const sz = e.target.closest('[data-pztgszur]');
        if(sz){ const o = ossz(tetelek(sz.dataset.pztgszur)); ov.remove();
            pzSz.tg = [sz.dataset.pztgszur]; pzKerHat = 'idoszak'; pzKerTol = o.tol; pzKerIg = o.ig;
            pzView = 'naplo'; pzJelol = false; pzJelolt.clear(); renderPzView();
            return; }
        const at = e.target.closest('[data-pztgatnev]');
        if(at){ const uj = (prompt('A címke új neve:', at.dataset.pztgatnev) || '').trim().replace(/^#/, '').slice(0, 40); if(!uj || uj === at.dataset.pztgatnev) return;
            await modosit(at.dataset.pztgatnev, uj); reszlet(uj); return; }
        const tr = e.target.closest('[data-pztgtorol]');
        if(tr){ if(!confirm(`Leveszed a(z) „${tr.dataset.pztgtorol}” címkét minden tételről? A tételek megmaradnak.`)) return;
            await modosit(tr.dataset.pztgtorol, ''); lista(); }
    });
}
window.pzCimkeOsszesito = pzCimkeOsszesito;
// Második sor: "Kategória › Alkategória · Tárca" – halvány, egyszerű szöveg (A terv).
const pzAlsor = (t, datum, w) => [datum, t.k ? t.k + (t.a ? ' › ' + t.a : '') : t.a, w ? w.n : ''].filter(Boolean).map(esc).join(' · ');
// ===== Felosztott vásárlás =====
// Egy vásárlás több kategóriára bontva: a részek külön tételek (a kimutatások, keretek így pontosak),
// de közös „fo” azonosítójuk van (= a fő rész id-je). A Tranzakciók listában egy sorként, egyben szerkeszthetők.
const pzFoReszek = t => t && t.fo ? (pzTranz[String(t.d).slice(0, 7)] || []).filter(x => x && x.fo === t.fo) : (t ? [t] : []);
const pzFoFo = t => { const l = pzFoReszek(t); return l.find(x => x.id === t.fo) || l[0] || t; };
// ugyanakkor, ugyanannál a boltnál, ugyanarról a tárcáról – valószínűleg egy vásárlás (régi felosztás)
const pzFoTars = t => !t || t.fo || t.t === 'atu' || !t.m ? [] : (pzTranz[String(t.d).slice(0, 7)] || [])
    .filter(x => x && x !== t && x.id !== t.id && !x.fo && x.t === t.t && x.m === t.m && x.d === t.d && (x.ido || '') === (t.ido || '') && (x.p || '') === (t.p || ''));
function pzFoCsop(lista){
    const volt = new Map(), ki = [];
    for(const t of lista){
        if(!t.fo){ ki.push(t); continue; }
        let g = volt.get(t.fo);
        if(!g){ g = { ...t, _fo: [] }; volt.set(t.fo, g); ki.push(g); }
        g._fo.push(t);
    }
    for(const g of volt.values()){
        if(g._fo.length < 2){ delete g._fo; continue; }
        const fo = g._fo.find(x => x.id === g.fo) || g._fo[0];
        Object.assign(g, { ...fo, _fo: g._fo, o: g._fo.reduce((a, x) => a + (x.o || 0), 0) });
    }
    return ki;
}
function pzNaploSorHtml(t, tarcaSzuro, datum){
    if(t.t === 'atu') return pzAtuSorHtml(t, tarcaSzuro, datum);
    if(t._fo){ const kat = [...new Set(t._fo.map(x => x.k).filter(Boolean))];
        t = { ...t, k: `Felosztva`, a: kat.join(', '), _ik: pzIkon(t.k) }; }
    const ik = t._ik || pzIkon(t.k), w = t.p ? pzTarcaOf(t.p) : null, bev = t.t === 'bev';
    const memo = pzNevTiszta(t.m);
    const cimM = memo || t.a || t.k || '—';       // telefonon is a megjegyzés a cím (hosszúnál levágva)
    const cimD = memo || t.a || t.k || '—';
    const ism = (pzIsmetlodo(t) ? `<i class="pz-ism" title="Ismétlődő – előfizetés vagy törlesztő">${pzSvg('ismetles')}</i>` : '')
        + (t.sz && t.sz.length ? `<i class="pz-ism pz-csatolt" title="${t.sz.length} csatolt számla">${PZ_CLIP}</i>` : '')
        + (t.kh ? `<i class="pz-ism pz-kh-ik" title="Kihagyva a kimutatásokból">${pzKhIk}</i>` : '');
    return pzSorKeret(t, `${pzTetelIkHtml(t, ik, 'pz-nt-av') || `<i class="pz-nt-ik sz-${esc(ik.c)}">${pzSvg(ik.i)}</i>`}
        <span class="n"><b>${cimM !== cimD ? `<span class="pz-cim-d">${esc(cimD)}</span><span class="pz-cim-m">${esc(cimM)}</span>` : esc(cimD)}${ism}</b><span class="pz-al">${pzAlsor(t, typeof datum === 'string' ? datum : '', w)}</span>${pzMobAlsor(w ? w.n : '', typeof datum === 'string' ? datum : '', t.k, ik.c, t.a, pzTgHtml(t), t.ido)}</span>
        <span class="jobb"><b class="o${bev ? ' pz-up' : ''}">${bev ? '+' : '−'}${pzFt(t.o)} Ft</b></span>`);
}
// Telefonos második sor (két soros tétel): fent a megjegyzés, alatta egy halvány sorban
// „Revolut · ● Autó · Parkolás” – tárca, a kategória (színpöttyel), az alkategória.
// Ha nem fér ki, az alkategória vágódik le.
function pzMobAlsor(tarca, datum, kat, szin, alkat, tg, ido){
    const r = [ido ? `<span class="f pz-ido">${esc(ido)}</span>` : '', tarca ? `<span class="f">${esc(tarca)}</span>` : '',
        kat ? `<span class="f pz-mcimke"><i class="pz-mpont sz-${esc(szin || 'szurke')}"></i>${esc(kat)}</span>` : '',
        alkat ? `<span class="t">${esc(alkat)}</span>` : ''].filter(Boolean);
    return `<span class="pz-mal">${r.join('<span class="f pz-msep">·</span>')}${tg || ''}${datum ? `<em>${esc(datum)}</em>` : ''}</span>`;
}
/* A Napló keresésre való: rögzíteni a Hónap fülön lehet. Keres a megjegyzésben,
   a kategóriában, az alkategóriában, a tárca nevében és az összegben –
   ékezet és kis/nagybetű nélkül. Hatókör: a kiválasztott hónap, vagy az egész év. */
let pzKer = '', pzKerTip = 'mind';
let pzKerHat = 'ho', pzKerTol = '', pzKerIg = '';        // hatókör: ho | ev | idoszak
// Szűrők: kategóriák, alkategóriák ("Kategória|Alkategória"), összeghatár,
// csak ismétlődő, rendezés. A panel nyitva-állapota is itt van.
let pzSz = { kat:[], al:[], tg:[], min:null, max:null, ism:false, rf:'', rend:'uj' }, pzSzNyit = false;
// Tömeges szerkesztés: kijelölő mód és a kijelölt tételek azonosítói.
let pzJelol = false, pzJelolt = new Set(), pzLathatoIdk = [];
let pzHuzhato = false;   // a Napló tételei húzással rendezhetők (lásd PZ HÚZÁS)
// A Napló nézete: lista (kártyás két sor) | tabla. A választás megmarad.
let pzNezet = 'lista';
try { const v = localStorage.getItem('sf_pz_nezet'); if(['lista','tabla'].includes(v)) pzNezet = v; /* a régi „kompakt” nézet megszűnt: helyette lista */ } catch(e){}
const pzSzAktivDb = () => pzSz.kat.length + pzSz.al.length + (pzSz.nincsAl ? 1 : 0) + (pzSz.tg || []).length + (pzSz.min != null || pzSz.max != null ? 1 : 0) + (pzSz.ism ? 1 : 0) + (pzSz.rf ? 1 : 0);
const pzIsmetlodo = t => !!(t.elo || String(t.id || '').startsWith('fix_'));
// Melyik rendszeres csoportba tartozik a tétel: 'fix', 'elofiz' vagy '' (a jelölt előfizetés-tétel fajtája; törlesztő → fix).
function pzRendFajta(t){
    const id = String(t.id || '');
    if(id.startsWith('fix_hitel_')) return 'fix';
    const slug = t.elo || (id.match(/^fix_elofiz_(.+)_\d{4}-\d{2}$/) || [])[1];
    if(!slug) return '';
    const x = ((pzTorzsData && pzTorzsData.elofiz) || []).find(y => pzSlug(y.n) === slug);
    return x ? pzElofizFajta(x) : 'elofiz';
}
function pzKerIlleszk(t, szavak){
    if(!szavak.length) return true;
    const w1 = t.p ? pzTarcaOf(t.p) : null, w2 = t.p2 ? pzTarcaOf(t.p2) : null;
    const szoveg = pzNorm([t.m, t.k, t.a, w1 && w1.n, w2 && w2.n, t.t === 'atu' ? 'átutalás' : '', ...pzTg(t)].filter(Boolean).join(' '));
    const osszeg = String(Math.round(t.o || 0));
    // Minden szónak illeszkednie kell (ÉS). A szám az összegben is kereshető, szóközzel vagy anélkül.
    return szavak.every(sz => szoveg.includes(sz) || (/^[\d\s]+$/.test(sz) && osszeg.includes(sz.replace(/\s/g, ''))));
}

let pzTovabb = 0, pzTovabbAlap = '', pzTovabbIO = null, pzTovabbFut = false;
// ===== Gépen: a kijelölt tétel részletei a jobb oldalon (Postafiók) =====
let pzReszletId = '', puReszletZart = false, pzRAtu = '', pzRSzab = '';   // pzRSzab: ennél a tételnél nyitva a szabály-doboz
   // pzRAtu: ennél a tételnél nyitva az átutalás-párosító   // zárt: a felhasználó ×-szel bezárta, ne nyissuk ki magától
function pzReszletTalal(){
    if(!pzReszletId) return null;
    if(pzRUjT && pzRUjT.id === pzReszletId) return pzRUjT;   // új tétel piszkozata (még nincs a listában)
    for(const l of Object.values(pzTranz)){ const t = (l || []).find(x => x.id === pzReszletId); if(t) return t; }
    return null;
}
const pzKereskKulcs = x => pzSlug(pzNevTiszta(x.m || '')) || ('k:' + (x.k || '') + '|' + (x.a || ''));
const pzReszletHonapok = () => { const l = []; for(let i = 5; i >= 0; i--) l.push(pzHoLep(pzMaHo(), -i)); return l; };
// Átutalássá alakítás az oldalsó panelben: a párja (ellentétes irányú, azonos összegű tétel másik tárcán,
// ±7 nap) kiválasztható, vagy pár nélkül csak a másik tárca adható meg.
function pzRAtuJeloltek(t){
    const ellen = t.t === 'ki' ? 'bev' : 'ki', l = [];
    for(const [ho, lista] of Object.entries(pzTranz)) for(const y of lista || [])
        if(y && y.id !== t.id && y.t === ellen && y.o === t.o && y.d && pzNapKul(y.d, t.d) <= 7 && (!y.p || !t.p || y.p !== t.p)) l.push({ y, ho });
    return l.sort((a, b) => pzNapKul(a.y.d, t.d) - pzNapKul(b.y.d, t.d)).slice(0, 8);
}
function pzRAtuHtml(t){
    const l = pzRAtuJeloltek(t), tw = pzTorzsGet().penztarca.filter(w => w.id !== t.p);
    const sor = ({ y }) => { const d = new Date(y.d + 'T12:00:00'), w = pzTarcaOf(y.p);
        return `<button type="button" class="pz-ra-sor" data-pzrapar="${esc(y.id)}">${pzSzolgAv(y.m || w?.n || '?', 'mini')}<span><b>${esc(pzNevRovid(y.m || '') || y.k || '—')}</b><em>${esc(w ? w.n : 'tárca nélkül')} · ${PZ_HO_ROV[d.getMonth()]} ${d.getDate()}.</em></span><b class="${y.t === 'bev' ? 'pz-up' : ''}">${y.t === 'bev' ? '+' : '−'}${pzFt(y.o)} Ft</b></button>`; };
    return `<div class="pz-ra">
        <b class="pz-ra-cim">${t.t === 'ki' ? 'Hová ment a pénz?' : 'Honnan jött a pénz?'}</b>
        ${l.length ? `<div class="pz-ra-al">A párja – ${t.t === 'ki' ? 'bevétel' : 'kiadás'} ugyanennyivel, a másik tárcán:</div><div class="pz-ra-lista">${l.map(sor).join('')}</div>`
            : '<div class="pz-ra-al">Nincs ugyanekkora ellentétes tétel ±7 napon belül.</div>'}
        <div class="pz-ra-al">${l.length ? 'Vagy pár nélkül, csak a tárca:' : 'Válaszd ki a másik tárcát:'}</div>
        <div class="pz-ra-tw"><select data-pzratw><option value="">${t.t === 'ki' ? 'Cél tárca…' : 'Forrás tárca…'}</option>${tw.map(w => `<option value="${esc(w.id)}">${esc(w.n)}</option>`).join('')}</select>
            <button type="button" class="pz-chip" data-pzramegse>Mégse</button></div>
        <p class="pz-ra-megj">Az átutalás nem számít se kiadásnak, se bevételnek; a tárcák egyenlege helyes marad.</p></div>`;
}
function pzRAtuNyit(t){
    pzRAtu = t.id; const ho = String(t.d).slice(0, 7);
    const hok = [pzHoLep(ho, -1), ho, pzHoLep(ho, 1)].filter(h => !pzTranz[h]);
    pzReszletFrissit();
    if(hok.length) Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null))).then(() => { if(pzRAtu === t.id) pzReszletFrissit(); });
}
function pzRAtuPar(id){
    const t = pzReszletTalal(); if(!t) return;
    const j = pzRAtuJeloltek(t).find(x => x.y.id === id); if(!j) return;
    if(!t.p || !j.y.p){ alert('Az összevonáshoz mindkét tételnek legyen tárcája.'); return; }
    const uj = pzAtuOsszevon(t, j.y, j.ho); pzRAtu = ''; pzReszletId = uj.id; renderPzNaplo();
}
function pzRAtuTarca(wid){
    const t = pzReszletTalal(); if(!t || !wid) return;
    const regi = { ...t }, ho = String(t.d).slice(0, 7);
    if(t.t === 'ki'){ t.p2 = wid; } else { t.p2 = t.p; t.p = wid; }
    t.t = 'atu'; t.k = ''; t.a = ''; delete t.elo;
    let v = pzTarcaHat(regi, -1); v = pzTarcaHat(t, 1) || v; if(v) pzSaveTorzs();
    pzRAtu = ''; pzSaveTranz(ho); pzSyncTervezo(ho); renderPzNaplo();
}
// Csak az oldalsó panelt rajzolja újra (sorra kattintáskor ne az egész lista).
function pzReszletFrissit(){
    if(pzRModalNyitva()) return pzRModalFrissit();
    if(pzView === 'honap'){ if(document.querySelector('#pzHonap .pz-ko-tet')){ renderPzKeretOldal(); return true; } return false; }
    const el = document.querySelector('#pzNaplo .pz-reszlet:not(.pz-tp)'); if(!el) return false;
    const tmp = document.createElement('div'); tmp.innerHTML = pzReszletHtml(); const uj = tmp.firstElementChild;
    const st = el.getAttribute('style'); if(st) uj.setAttribute('style', st);
    el.replaceWith(uj); return true;
}
function pzReszletHtml(){
    const t = pzReszletTalal();
    // Üresen is ott a hely (a lista szélessége ne változzon kijelöléskor, ne ugorjon a sor).
    if(!t) return `<aside class="card pz-reszlet pz-reszlet-ures" aria-label="Tétel részletei"><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg><b>Válassz ki egy tételt</b><span>Itt szerkesztheted az összegét, kategóriáját, tárcáját, dátumát, és csatolhatsz hozzá számlát.</span><small>↑ ↓ – lépkedés a tételek között</small></div></aside>`;
    const atu = t.t === 'atu', ik = atu ? { i:'atutal', c:'kek' } : pzIkon(t.k), x = new Date(t.d + 'T12:00:00');
    const w = t.p ? pzTarcaOf(t.p) : null, a = atu ? pzTarcaOf(t.p) : null, b2 = atu ? pzTarcaOf(t.p2) : null;
    const nev = pzNevRovid(t.m) || t.a || t.k || (atu ? 'Átutalás' : '—');
    const tarcak = pzTorzsGet().penztarca;
    const opt = (l, v) => l.map(o => `<option value="${esc(o[0])}"${o[0] === v ? ' selected' : ''}>${esc(o[1])}</option>`).join('');
    const katok = atu ? [] : pzLista(t.t).map(k => [k.n, k.n]);
    if(t.k && !katok.some(k => k[0] === t.k)) katok.unshift([t.k, t.k]);
    const alok = atu ? [] : (pzAlkat(t.t, t.k) || []).map(v => [v, v]);
    if(t.a && !alok.some(k => k[0] === t.a)) alok.unshift([t.a, t.a]);
    // ugyanannál a kereskedőnél / kategóriánál az elmúlt 6 hónapban
    const kulcs = pzKereskKulcs(t), hok = pzReszletHonapok();
    const osszegek = hok.map(h => pzTranz[h] ? pzTranz[h].filter(y => y.t === t.t && pzKereskKulcs(y) === kulcs).reduce((s, y) => s + (y.o || 0), 0) : null);
    const max = Math.max(1, ...osszegek.map(v => v || 0)), osszes = osszegek.reduce((s, v) => s + (v || 0), 0), db = osszegek.filter(v => v).length;
    const tH = String(t.d).slice(0, 7);
    const fo = !atu && t.fo && pzFoReszek(t).length > 1 ? pzFoReszek(t) : null, foO = fo ? fo.reduce((s, y) => s + (y.o || 0), 0) : 0, tars = fo || atu ? [] : pzFoTars(t);
    const foHtml = fo ? `<label>Felosztás</label><div class="pz-r-fo">${fo.slice().sort((a, b) => (b.o || 0) - (a.o || 0)).map(y => { const k = pzKatOf(y.t === 'bev' ? 'bev' : 'ki', y.k) || {};
            return `<span class="pz-r-fo-s"><i class="pz-mpont sz-${esc(k.c || 'szurke')}"></i><em>${esc(pzKatSzo(y.k || '—', y.a))}</em><b>${pzFt(y.o)} Ft</b></span>`; }).join('')}
            <button type="button" class="pz-chip" data-pzstfeloszt="${esc(t.id)}">Felosztás szerkesztése</button></div>`
        : tars.length ? `<label>Felosztás</label><div class="pz-r-fo"><span class="pz-r-fo-t">Ugyanekkor még ${tars.length} tétel ennél a boltnál (${pzFt(tars.reduce((s, y) => s + (y.o || 0), t.o || 0))} Ft együtt).</span>
            <button type="button" class="pz-chip" data-pzfoossz="${esc(t.id)}">Összevonás egy vásárlássá</button></div>` : '';
    return `<aside class="card pz-reszlet" aria-label="Tétel részletei">
        <div class="pz-r-fej">${pzTetelIkHtml(t, ik, 'pz-ikon') || pzIk(ik.i, ik.c)}
            <div class="pz-r-cim"><b>${esc(nev)}</b><span>${x.getFullYear()}. ${PZ_MONTHS[x.getMonth()].toLowerCase()} ${x.getDate()}. · ${PZ_NAPNEV[x.getDay()]}${t.ido ? ' · ' + esc(t.ido) : ''}</span></div>
            <button type="button" class="pz-r-x" data-pzrzar title="Bezárás (Esc)" aria-label="Bezárás">×</button></div>
        <label class="pz-r-o${t.t === 'bev' ? ' pz-up' : atu ? ' pz-atu-o' : ''}"><span>${atu ? '' : t.t === 'bev' ? '+' : '−'}</span><input type="text" inputmode="numeric" ${fo ? 'readonly title="Felosztott vásárlás: az összeg a részekből jön – a Felosztásban módosítható"' : 'data-pzr="o"'} value="${esc(pzFt(fo ? foO : t.o))}" size="${Math.max(2, pzFt(t.o).length)}" aria-label="Összeg"><span>Ft</span></label>
        <div class="pz-r-tip"><button type="button" data-pzrtip="ki"${t.t === 'ki' ? ' class="on"' : ''}>Kiadás</button><button type="button" data-pzrtip="bev"${t.t === 'bev' ? ' class="on"' : ''}>Bevétel</button><button type="button" data-pzrtip="atu"${atu || pzRAtu === t.id ? ' class="on"' : ''}>Átutalás</button></div>
        ${!atu && pzRAtu === t.id ? pzRAtuHtml(t) : ''}
        <div class="pz-r-mezok">
            <label>Megnevezés</label><input type="text" data-pzr="m" value="${esc(pzMegjRovid(t.m))}" maxlength="120" placeholder="Kinél? Megjegyzés">
            ${atu ? '' : `<label>Logó</label><span class="pz-r-mnev">${pzSzolgAv(t.m || nev, 'mini')}${pzSzolgNevOk(t.m || '') && !(pzSzolgOf(t.m) && pzSzolgKep(pzSzolgOf(t.m))) && !pzSzolgSajatKep(t.m) && !pzSzolgAutoWeb(t.m) ? '<button type="button" class="pz-r-logo" data-pzrlogo>+ logó</button>' : '<span class="pz-halvany" style="font-size:12.5px;">a szolgáltató logója</span>'}</span>`}
            <label>Dátum</label><span class="pz-r-dido"><input type="date" data-pzr="d" value="${esc(t.d)}"><input type="time" data-pzr="ido" value="${esc(t.ido || '')}" aria-label="Időpont" title="Pontos időpont – ebből lesz a sorrend a napon belül"></span>
            ${atu ? `<label>Átutalás</label><div class="pz-r-ert">${esc(a ? a.n : '?')} → ${esc(b2 ? b2.n : '?')}</div>` : `
            ${fo ? foHtml : `<label>Kategória</label><select data-pzr="k"><option value="">— nincs —</option>${opt(katok, t.k || '')}</select>
            <label>Alkategória</label><select data-pzr="a"${alok.length ? '' : ' disabled'}><option value="">—</option>${opt(alok, t.a || '')}</select>${foHtml}`}
            <label>Tárca</label><select data-pzr="p"><option value="">— nincs —</option>${opt(tarcak.map(v => [v.id, v.n]), t.p || '')}</select>`}
            <label>Címke</label><div class="pz-r-tg">${pzTg(t).map(n => `<span class="pz-tg pz-tg-x"><button type="button" data-pztgossz="${esc(n)}" title="Összesítő: mennyi ment el erre a címkére">#${esc(n)}</button><button type="button" data-pzrtgdel="${esc(n)}" aria-label="Címke levétele">×</button></span>`).join('')}<input type="text" data-pzrtg list="pzTgLista" placeholder="+ címke" maxlength="40" autocomplete="off" aria-label="Címke hozzáadása"><datalist id="pzTgLista">${pzCimkeLista().map(x => `<option value="${esc(x.n)}">`).join('')}</datalist></div>
            <label>Számla</label><div class="pz-r-sz">${(t.sz || []).map((x, i) => `<span class="pz-sz-chip"><button type="button" class="pz-sz-nez" data-pzrsznez="${i}" title="${esc(x.nev || '')}">${x.mime === 'application/pdf' ? '<b class="pz-sz-pdfik">PDF</b>' : PZ_CLIP}<span>${esc(x.nev || 'számla')}</span></button><button type="button" class="pz-sz-x" data-pzrszdel="${i}" aria-label="Csatolás eltávolítása">×</button></span>`).join('')}${pzReszletFeltolt ? '<span class="pz-sz-chip tolt">Feltöltés…</span>' : ''}<label class="pz-r-szadd"><input type="file" data-pzrszf accept="image/*,application/pdf" multiple hidden>+ Számla / blokk</label></div>
            ${pzRTetelekHtml(t, fo)}
        </div>
        ${atu ? '' : `<div class="pz-r-kapcsok">
            <label class="pz-r-kap"><i class="pz-uj-ik szurke">${pzKhIk}</i><span>Kihagyás a kimutatásokból<em>A tárcában számít, az összesítőkbe nem.</em></span><input type="checkbox" class="pz-kapcsolo" data-pzrkh${t.kh ? ' checked' : ''}></label>
            ${t.t === 'ki' ? `<label class="pz-r-kap"><i class="pz-uj-ik piros">${pzSvg('ismetles')}</i><span>Havonta ismétlődik<em>Felkerül az Előfizetések közé.</em></span><input type="checkbox" class="pz-kapcsolo" data-pzrelo${t.elo || String(t.id || '').startsWith('fix_elofiz_') ? ' checked' : ''}></label>` : ''}
        </div>`}
        ${atu ? '' : `<div class="pz-r-tort"><b>${esc(nev)} – elmúlt 6 hónap</b>
            <div class="pz-r-osz">${osszegek.map((v, i) => `<i style="height:${v ? Math.max(6, Math.round(v / max * 100)) : 3}%"${hok[i] === tH ? ' class="on"' : ''} title="${esc(pzHoNev(hok[i]))}: ${v == null ? 'nincs betöltve' : pzFt(v) + ' Ft'}"></i>`).join('')}</div>
            <div class="pz-r-hok">${hok.map(h => `<span>${(PZ_MONTHS[+h.slice(5,7) - 1] || '').slice(0, 3).toLowerCase()}</span>`).join('')}</div>
            <div class="pz-r-tipp">Összesen <b>${pzFt(osszes)} Ft</b>${db ? ` · ${db} hónapban · átlag <b>${pzFt(Math.round(osszes / db))} Ft/hó</b>` : ''}</div></div>`}
        ${pzRSzab === t.id && !atu ? pzRSzabHtml(t) : ''}
        <div class="pz-r-gombok"><button type="button" class="pz-chip pz-r-torol" data-pzrtorol>Törlés</button>${atu ? '' : `${(t.o || 0) >= 2 ? `<button type="button" class="pz-chip" data-pzstfeloszt="${esc(t.id)}" title="A tétel több kategóriára bontása (pl. Lidl: étel + háztartás)">Felosztás</button>` : ''}<button type="button" class="pz-chip${pzRSzab === t.id ? ' on' : ''}" data-pzrszab title="Ami ugyanettől a szolgáltatótól jön, mindig ebbe a kategóriába kerüljön">Szabály</button>`}<span style="flex:1"></span>
            <span class="pz-r-lepo"><button type="button" class="pz-chip" data-pzrlep="-1" title="Előző (↑)">↑</button><button type="button" class="pz-chip" data-pzrlep="1" title="Következő (↓)">↓</button></span></div>
    </aside>`;
}
// A blokk tételei (a Quick csevegésében látott formában): kategóriánként csoportosítva, felosztott vásárlásnál
// minden rész tételeivel. A tétel saját kategóriája (k/a) az erősebb, különben annak a résznek a kategóriája, amelyiken van.
function pzRTetelekHtml(t, fo){
    const l = [];
    for(const r of fo || [t]) for(const x of (Array.isArray(r.tl) ? r.tl : [])) if(x && x.n) l.push({ n: x.n, o: Math.round(+x.o || 0), k: x.k || (fo ? r.k : ''), a: x.k ? x.a || '' : (fo ? r.a || '' : '') });
    if(!l.length) return '';
    const cs = new Map(); for(const x of l){ const kk = x.k + '|' + x.a; const c = cs.get(kk) || { k: x.k, a: x.a, o: 0, tl: [] }; c.o += x.o; c.tl.push(x); cs.set(kk, c); }
    const csop = [...cs.values()].sort((a, b) => b.o - a.o), fejek = csop.length > 1 || (csop[0] && csop[0].k);
    return `<label>Tételek</label><div class="pz-r-tl2">${csop.map(c => `<div class="pz-r-tl2-cs">${fejek ? `<div class="pz-r-tl2-f"><b>${esc(c.k ? pzKatSzo(c.k, c.a) : 'Egyéb')}</b><em>${pzFt(c.o)} Ft</em></div>` : ''}
        ${c.tl.map(x => `<div class="pz-r-tl2-t"><span>${esc(x.n)}</span><em>${pzFt(x.o)}</em></div>`).join('')}</div>`).join('')}</div>`;
}
// Szabály a részletpanelből: „ami Wigo, az mindig Közlekedés › Car sharing”. A kulcsszó a név első értelmes szava, átírható.
function pzRSzabHtml(t){
    const tip = t.t === 'bev' ? 'bev' : 'ki', van = pzSzabalyKeres(tip, t.m), kulcs = van ? van.m : pzSzabalyJavas(pzNevRovid(t.m) || t.m || '');
    const k = pzKatOf(tip, t.k) || {};
    return `<div class="pz-rsz">
        ${van ? `<div class="pz-rsz-van">Már van szabály: <b>„${esc(van.m)}”</b> → ${esc(pzKatSzo(van.k, van.a))}${van.szolg ? ' <em>(a szolgáltató alapkategóriája)</em>' : `<button type="button" data-pzrszabdel="${esc(van.id || '')}">Törlés</button>`}</div>` : ''}
        <label class="pz-rsz-l">Ha a név tartalmazza<input type="text" id="pzRSzM" value="${esc(kulcs)}" maxlength="40" placeholder="pl. wigo"></label>
        <div class="pz-rsz-cel">${pzIk(k.i || 'cimke', k.c || 'szurke')}<span>akkor mindig <b>${esc(pzKatSzo(t.k || 'Egyéb', t.a))}</b></span></div>
        <label class="pz-rsz-cb"><input type="checkbox" id="pzRSzA" checked> az idei korábbi tételekre is</label>
        <div class="pz-rsz-g"><button type="button" class="pz-chip" data-pzrszab>Mégse</button><button type="button" class="pz-chip p" data-pzrszabok>Szabály mentése</button></div></div>`;
}
function pzReszletNyit(id){
    // A kijelölt sor maradjon a helyén a képernyőn (az újrarajzolás ne görgessen el).
    const sorEl = id && document.querySelector(`#pzNaplo [data-pztid="${CSS.escape(id)}"]`), elotte = sorEl ? sorEl.getBoundingClientRect().top : null;
    pzReszletId = id || ''; if(pzRAtu !== pzReszletId) pzRAtu = ''; if(pzRSzab !== pzReszletId) pzRSzab = '';
    if(!pzJelol && pzReszletFrissit()){
        document.querySelectorAll('#pzNaplo .pz-fk-sor.sel').forEach(x => x.classList.remove('sel'));
        if(sorEl) sorEl.classList.add('sel');
        if(id){ const hok = pzReszletHonapok().filter(h => !pzTranz[h]);
            if(hok.length) Promise.all(hok.map(h => pzLoadTranz(h))).then(() => { if(pzReszletId === id && pzView === 'naplo') pzReszletFrissit(); }); }
        return;
    }
    const r = renderPzNaplo();
    if(elotte != null) Promise.resolve(r).then(() => { const uj = document.querySelector(`#pzNaplo [data-pztid="${CSS.escape(id)}"]`); if(uj){ const d = uj.getBoundingClientRect().top - elotte; if(Math.abs(d) > 1) window.scrollBy(0, d); } });
    if(id){ const hok = pzReszletHonapok().filter(h => !pzTranz[h]);
        if(hok.length) Promise.all(hok.map(h => pzLoadTranz(h))).then(() => { if(pzReszletId === id && pzView === 'naplo') renderPzNaplo(); }); }
}
let pzReszletFeltolt = 0;
let pzFoBelso = 0;
function pzReszletMent(mezo, ertek){
    const t = pzReszletTalal(); if(!t) return;
    if(t === pzRUjT) return pzRUjMezo(mezo, ertek);
    if(t.fo && !pzFoBelso && pzFoReszek(t).length > 1){
        if(['o', 'k', 'a', 't'].includes(mezo)) return renderPzNaplo();          // ezek a Felosztásban módosíthatók
        if(['m', 'd', 'ido', 'p', 'kh', 'tg+', 'tg-'].includes(mezo)){           // a vásárlás közös adatai: minden részen
            const id0 = pzReszletId; pzFoBelso = 1;
            try { for(const x of pzFoReszek(t).filter(x => x !== t)){ pzReszletId = x.id; pzReszletMent(mezo, ertek); } } finally { pzFoBelso = 0; pzReszletId = id0; }
        }
    }
    const regi = { p:t.p, p2:t.p2, t:t.t, o:t.o }, ho = String(t.d).slice(0, 7);
    const hatValt = () => { let v = pzTarcaHat(regi, -1); v = pzTarcaHat(t, 1) || v; if(v) pzSaveTorzs(); };
    if(mezo === 'k'){ t.k = ertek; t.a = ''; }
    else if(mezo === 'p'){ if(ertek) t.p = ertek; else delete t.p; hatValt(); }
    else if(mezo === 'o'){ const o = pzNum(ertek); if(o == null || o <= 0){ renderPzNaplo(); return; } t.o = o; hatValt(); }
    else if(mezo === 't'){ if(t.t === ertek) return;
        // átutalásból vissza: kiadás a forrás tárcáról, illetve bevétel a cél tárcára
        if(t.t === 'atu'){ if(ertek === 'bev') t.p = t.p2; delete t.p2; if(!t.p) delete t.p; }
        t.t = ertek; t.k = ''; t.a = ''; if(ertek !== 'ki') delete t.elo; hatValt(); }
    else if(mezo === 'd'){
        if(!/^\d{4}-\d{2}-\d{2}$/.test(ertek)){ renderPzNaplo(); return; }
        const uj = ertek.slice(0, 7); t.d = ertek;
        if(uj !== ho){   // másik hónapba költözik
            pzTranz[ho] = (pzTranz[ho] || []).filter(x => x.id !== t.id); pzSaveTranz(ho); pzSyncTervezo(ho);
            pzLoadTranz(uj).then(() => { pzTranz[uj] = (pzTranz[uj] || []).filter(x => x.id !== t.id); pzTranz[uj].push(t); pzSaveTranz(uj); pzSyncTervezo(uj); renderPzNaplo(); });
            return;
        }
    }
    else if(mezo === 'kh'){ if(ertek) t.kh = true; else delete t.kh; }
    else if(mezo === 'ido'){ if(/^\d{2}:\d{2}$/.test(ertek)) t.ido = ertek; else delete t.ido; }
    else if(mezo === 'tg+' || mezo === 'tg-'){
        const n = mezo === 'tg+' ? pzCimkeNev(ertek) : ertek; if(!n) return;
        const l = pzTg(t).filter(x => pzNorm(x) !== pzNorm(n)); if(mezo === 'tg+') l.push(n);
        if(l.length) t.tg = l; else delete t.tg;
        if(mezo === 'tg+') pzCimkeJegyez([t]);
    }
    else if(mezo === 'elo'){
        if(ertek){ if(pzEloKot(t)) pzSaveTorzs(); }
        else { delete t.elo; if(String(t.id).startsWith('fix_elofiz_')){ t.id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2,6); pzReszletId = t.id; } }
    }
    else { t[mezo] = ertek; if(mezo === 'm' && t.t !== 'atu' && ertek) pzSzolgFelvesz(ertek); }
    if(mezo === 'k' || mezo === 'a') pzSzabalyTanul(t);
    pzSaveTranz(ho); pzSyncTervezo(ho); renderPzNaplo();
}
function pzReszletTorol(){
    const t0 = pzReszletTalal(); if(!t0) return;
    const reszek = t0.fo ? pzFoReszek(t0) : [t0];
    if(!confirm(reszek.length > 1 ? `Biztosan törlöd ezt a vásárlást (${reszek.length} kategóriára osztva, ${pzFt(reszek.reduce((s, y) => s + (y.o || 0), 0))} Ft)?` : 'Biztosan törlöd ezt a tételt?')) return;
    const ho = String(t0.d).slice(0, 7);
    for(const t of reszek.filter(x => x !== t0)){ if(pzTarcaHat(t, -1)) pzSaveTorzs(); if(window.sfPzSzamla) (t.sz || []).forEach(x => window.sfPzSzamla.del(x.id)); pzTranz[ho] = (pzTranz[ho] || []).filter(x => x.id !== t.id); }
    const t = t0;
    if(pzTarcaHat(t, -1)) pzSaveTorzs();
    const celx = t.cel && pzTorzsGet().cel.find(c => c.id === t.cel);
    if(celx){ celx.jelen = Math.max(0, (celx.jelen || 0) - (t.o || 0)); pzSaveTorzs(); }
    if(window.sfPzSzamla) (t.sz || []).forEach(x => window.sfPzSzamla.del(x.id));
    const ids = [...document.querySelectorAll('#pzNaplo .pz-fk [data-pztid]')].map(x => x.dataset.pztid), i = ids.indexOf(t.id);
    pzTranz[ho] = (pzTranz[ho] || []).filter(x => x.id !== t.id);
    pzSaveTranz(ho); pzSyncTervezo(ho);
    if(pzRModalNyitva()){ if(pzRModal.dataset.elozo === t.id) pzRModal.dataset.elozo = ''; pzRModalZar(); pzFrissit(); return; }
    pzReszletId = ids[i + 1] || ids[i - 1] || ''; renderPzNaplo();
}
async function pzReszletSzamla(fajlok){
    const t = pzReszletTalal(); if(!t) return;
    for(const f of fajlok){
        pzReszletFeltolt++; renderPzNaplo();
        try {
            const d = await pzSzamlaFajlbol(f);
            if(!window.sfPzSzamla) throw new Error('A tárhely nem érhető el.');
            const id = await window.sfPzSzamla.add(d); pzSzCache.set(id, d);
            t.sz = [...(t.sz || []), { id, nev: d.nev, mime: d.mime }];
            pzSaveTranz(String(t.d).slice(0, 7));
        } catch(e){ alert('A számla feltöltése nem sikerült: ' + (e.message || e)); }
        pzReszletFeltolt--; renderPzNaplo();
    }
}
document.addEventListener('change', e => {
    if(!e.target.closest || !e.target.closest('#pzNaplo .pz-reszlet, #pzHonap .pz-ko-tet, .pz-rmodal')) return;
    const el = e.target.closest('[data-pzr]'); if(el){ pzReszletMent(el.dataset.pzr, el.value.trim()); return; }
    if(e.target.matches('[data-pzratw]')){ const v = e.target.value, w = pzTarcaOf(v); if(v && confirm(`Átutalássá alakítod (${w ? w.n : 'tárca'})?`)) pzRAtuTarca(v); else e.target.value = ''; return; }
    if(e.target.matches('[data-pzrkh]')){ pzReszletMent('kh', e.target.checked); return; }
    if(e.target.matches('[data-pzrtg]')){ const v = e.target.value.trim(); if(v) pzReszletMent('tg+', v); return; }
    if(e.target.matches('[data-pzrelo]')){ pzReszletMent('elo', e.target.checked); return; }
    if(e.target.matches('[data-pzrszf]')){ const f = [...e.target.files]; e.target.value = ''; if(f.length) pzReszletSzamla(f); }
});
document.addEventListener('keydown', e => {
    if(pzView !== 'naplo' || window.innerWidth <= 760 || !pzReszletId || document.querySelector('.modal-overlay')) return;
    if(e.target.closest && e.target.closest('input, textarea, select')){ if(e.key === 'Enter' && e.target.matches('[data-pzr]')) e.target.blur(); return; }
    if(e.key === 'Escape'){ pzReszletNyit(''); return; }
    if(e.key === 'Enter'){ document.querySelector('#pzNaplo .pz-reszlet [data-pzr="m"]')?.focus(); return; }
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); pzReszletLep(e.key === 'ArrowDown' ? 1 : -1); }
});
// A részletpanel gombjai – a Tranzakciók oldalsó paneljén, a Havi keretekben és a tétel-ablakban is ugyanez.
function pzReszletKatt(e){
        const tgo = e.target.closest('[data-pztgossz]'); if(tgo){ pzCimkeOsszesito(tgo.dataset.pztgossz || ''); return true; }
        const lep = e.target.closest('[data-pzrlep]'); if(lep){ pzReszletLep(+lep.dataset.pzrlep); return true; }
        if(e.target.closest('[data-pzrszab]')){ const t = pzReszletTalal(); if(t){ pzRSzab = pzRSzab === t.id ? '' : t.id; pzReszletFrissit(); if(pzRSzab) document.getElementById('pzRSzM')?.focus(); } return true; }
        if(e.target.closest('[data-pzrszabdel]')){ const id = e.target.closest('[data-pzrszabdel]').dataset.pzrszabdel, l = pzSzabalyok(), i = l.findIndex(r => (r.id || '') === id);
            if(i >= 0){ l.splice(i, 1); pzSaveTorzs(); } pzReszletFrissit(); return true; }
        if(e.target.closest('[data-pzrszabok]')){ const t = pzReszletTalal(); if(!t) return true;
            const m = (document.getElementById('pzRSzM')?.value || '').trim(), reg = document.getElementById('pzRSzA')?.checked;
            if(pzNorm(m).length < 2){ document.getElementById('pzRSzM')?.focus(); return true; }
            pzSzabalyMent(t.t === 'bev' ? 'bev' : 'ki', m, t.k || 'Egyéb', t.a || ''); pzRSzab = '';
            if(!reg){ pzReszletFrissit(); if(typeof stoaToast === 'function') stoaToast(`Szabály mentve: „${m}” → ${pzKatSzo(t.k || 'Egyéb', t.a)}`); return true; }
            pzSzabalyAlkalmaz().then(n => { renderPzNaplo(); if(typeof stoaToast === 'function') stoaToast(`Szabály mentve${n ? ` · ${n} korábbi tétel átsorolva` : ''}`); });
            return true; }
        if(e.target.closest('[data-pzrszerk]')){ const t = pzReszletTalal(); if(t){ pzTHo = String(t.d).slice(0, 7); pzTetelModal(t, { _regi:true }); } return true; }
        if(e.target.closest('[data-pzrtorol]')){ pzReszletTorol(); return true; }
        const rtg = e.target.closest('[data-pzrtgdel]'); if(rtg){ pzReszletMent('tg-', rtg.dataset.pzrtgdel); return true; }
        const rtip = e.target.closest('[data-pzrtip]');
        if(rtip){ const t = pzReszletTalal(); if(!t) return true;
            if(rtip.dataset.pzrtip === 'atu'){ if(t.t === 'atu') return true; if(pzRAtu === t.id){ pzRAtu = ''; pzReszletFrissit(); } else pzRAtuNyit(t); return true; }
            if(t.t === 'atu' && !confirm('Visszaalakítod sima ' + (rtip.dataset.pzrtip === 'ki' ? 'kiadássá' : 'bevétellé') + '? Utána kiadásnak / bevételnek számít a kimutatásokban.')) return true;
            pzRAtu = ''; pzReszletMent('t', rtip.dataset.pzrtip); return true; }
        const rap = e.target.closest('[data-pzrapar]'); if(rap){ pzRAtuPar(rap.dataset.pzrapar); return true; }
        if(e.target.closest('[data-pzramegse]')){ pzRAtu = ''; pzReszletFrissit(); return true; }
        if(e.target.closest('[data-pzrlogo]')){ const t = pzReszletTalal(); if(t) pzSzolgKepValaszt().then(d => { if(!d) return true; const x = pzSzolgOf(t.m) || pzSzolgFelvesz(t.m, false); if(x){ x.kep = d; pzSaveTorzs(); renderPzNaplo(); } }); return true; }
        const rsn = e.target.closest('[data-pzrsznez]'); if(rsn){ const t = pzReszletTalal(); if(t && t.sz) pzSzamlaNez(t.sz[+rsn.dataset.pzrsznez]); return true; }
        const rsd = e.target.closest('[data-pzrszdel]'); if(rsd){ const t = pzReszletTalal(); if(t && t.sz && confirm('Leveszed ezt a csatolt számlát?')){ const x = t.sz.splice(+rsd.dataset.pzrszdel, 1)[0]; if(!t.sz.length) delete t.sz; if(x && window.sfPzSzamla) window.sfPzSzamla.del(x.id); pzSaveTranz(String(t.d).slice(0, 7)); renderPzNaplo(); } return true; }
    return false;
}
// Meglévő tétel szerkesztése: ugyanaz a részletpanel, mint a Tranzakcióknál –
// gépen középen nyíló ablakban, telefonon alsó lapon. A ⋯ gomb a régi, teljes űrlap.
let pzRModal = null;
const pzRModalNyitva = () => !!(pzRModal && pzRModal.isConnected);
function pzRModalFrissit(){
    if(!pzRModalNyitva()) return false;
    if(!pzReszletTalal()){ pzRModalZar(); return true; }
    const d = pzRModal.querySelector('.pz-rm-d'), sc = d.querySelector('.pz-reszlet')?.scrollTop || 0;
    d.innerHTML = pzReszletHtml().replace('class="card pz-reszlet"', 'class="card pz-reszlet pz-rm"');
    const r = d.querySelector('.pz-reszlet'); if(r && sc) r.scrollTop = sc;
    if(r && pzRUjT && pzReszletId === pzRUjT.id) pzRUjDisz(r);
    return true;
}
function pzRModalZar(){
    const ov = pzRModal; if(!ov) return; pzRModal = null; pzRUjT = null;
    document.removeEventListener('keydown', pzRModalEsc, true);
    ov.remove(); pzReszletId = ov.dataset.elozo || ''; pzRAtu = ''; pzRSzab = '';
    if(pzView === 'naplo') pzReszletFrissit();
}
function pzRModalEsc(e){
    if(e.key !== 'Escape' || !pzRModalNyitva()) return;
    const ovs = [...document.querySelectorAll('.modal-overlay')]; if(ovs[ovs.length - 1] !== pzRModal) return;
    e.stopPropagation(); e.preventDefault(); pzRModalZar();
}
// Új tétel: ugyanaz a panel, egy még el nem mentett piszkozattal; a „Hozzáadás” teszi a listába.
let pzRUjT = null;
const pzRUjAlapKat = tip => tip === 'bev' ? ((pzLista('bev')[0] || {}).n || '') : (pzKatOf('ki', 'Egyéb') ? 'Egyéb' : ((pzLista('ki')[0] || {}).n || ''));
async function pzUjLap(elo = {}){
    await Promise.all([pzLoadKat(), pzLoadTorzs(), pzLoadTranz(pzMaHo())]).catch(() => null);
    const tip = elo.t === 'bev' ? 'bev' : 'ki', p = elo.p || pzAktTarca() || '';
    const t = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: tip, d: elo.d || pzMaStr(), ido: elo.ido || pzMostIdo(),
                k: elo.k || pzRUjAlapKat(tip), a: elo.k ? (elo.a || '') : '', m: elo.m || '', o: +elo.o || 0, ...(p ? { p } : {}) };
    if(elo.k) t._kKezi = true;
    pzTetelLap(t, true);
    setTimeout(() => pzRModal?.querySelector('[data-pzr="o"]')?.focus(), 60);
}
function pzRUjDisz(r){
    const t = pzRUjT; r.classList.add('pz-rm-uj');
    const b = r.querySelector('.pz-r-cim b'); if(b && !t.m) b.textContent = t.t === 'bev' ? 'Új bevétel' : 'Új kiadás';
    const oi = r.querySelector('[data-pzr="o"]'); if(oi && !t.o){ oi.value = ''; oi.placeholder = ''; }
    r.querySelector('.pz-r-tort')?.remove();
    if(!t.m){ const ln = r.querySelector('.pz-r-mnev'); if(ln){ ln.previousElementSibling?.remove(); ln.remove(); } }   // név nélkül nincs mit logóként mutatni
    const g = r.querySelector('.pz-r-gombok');
    if(g) g.innerHTML = `<button type="button" class="pz-chip" data-pzrujmegse>Mégse</button><button type="button" class="pz-chip pz-r-tobb" data-pzrszerk title="A teljes űrlap" aria-label="A teljes űrlap">⋯</button><span style="flex:1"></span><button type="button" class="pz-chip pz-r-ujment" data-pzrujment>Hozzáadás</button>`;
}
function pzRUjMezo(mezo, ertek){
    const t = pzRUjT; let rajz = true;
    if(mezo === 'o'){ const o = pzNum(ertek); t.o = o != null && o > 0 ? o : 0; rajz = false; }
    else if(mezo === 'k'){ t.k = ertek; t.a = ''; t._kKezi = true; }
    else if(mezo === 'a'){ t.a = ertek; t._kKezi = true; rajz = false; }
    else if(mezo === 't'){ if(ertek === 'atu' || ertek === t.t) return; t.t = ertek; t.a = ''; delete t._kKezi; if(ertek !== 'ki') delete t.elo;
        const r = t.m && pzSzabalyKeres(ertek, t.m); t.k = r ? r.k : pzRUjAlapKat(ertek); if(r) t.a = r.a || ''; }
    else if(mezo === 'p'){ if(ertek) t.p = ertek; else delete t.p; rajz = false; }
    else if(mezo === 'd'){ if(/^\d{4}-\d{2}-\d{2}$/.test(ertek)) t.d = ertek; }
    else if(mezo === 'ido'){ if(/^\d{2}:\d{2}$/.test(ertek)) t.ido = ertek; else delete t.ido; rajz = false; }
    else if(mezo === 'kh'){ if(ertek) t.kh = true; else delete t.kh; rajz = false; }
    else if(mezo === 'elo'){ if(ertek) t.elo = true; else delete t.elo; rajz = false; }
    else if(mezo === 'tg+' || mezo === 'tg-'){ const n = mezo === 'tg+' ? pzCimkeNev(ertek) : ertek; if(!n) return;
        const l = pzTg(t).filter(x => pzNorm(x) !== pzNorm(n)); if(mezo === 'tg+') l.push(n); if(l.length) t.tg = l; else delete t.tg; }
    else if(mezo === 'm'){ t.m = ertek; rajz = false;
        const b = pzRModal?.querySelector('.pz-r-cim b'); if(b) b.textContent = pzNevRovid(ertek) || (t.t === 'bev' ? 'Új bevétel' : 'Új kiadás');
        if(!t._kKezi){ const r = pzSzabalyKeres(t.t, ertek); if(r && (r.k !== t.k || (r.a || '') !== (t.a || ''))){ t.k = r.k; t.a = r.a || ''; rajz = true; } } }
    else t[mezo] = ertek;
    if(rajz){ const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.pzr : '';
        pzRModalFrissit(); if(f) pzRModal?.querySelector(`[data-pzr="${f}"]`)?.focus(); }
}
async function pzRUjMent(){
    const t = pzRUjT; if(!t || !pzRModal) return;
    const oi = pzRModal.querySelector('[data-pzr="o"]');
    if(oi && oi.value.trim()){ const o = pzNum(oi.value); t.o = o != null && o > 0 ? o : 0; }
    if(!(t.o > 0)){ if(oi){ oi.focus(); oi.closest('.pz-r-o')?.classList.add('hiba'); } return; }
    const mi = pzRModal.querySelector('[data-pzr="m"]'); if(mi) t.m = mi.value.trim();
    const ho = t.d.slice(0, 7); await pzLoadTranz(ho);
    const kezi = t._kKezi, elo = t.elo === true, uj = { ...t }; delete uj._kKezi; delete uj.elo;
    if(!uj.k) uj.k = pzRUjAlapKat(uj.t) || 'Egyéb'; if(!uj.a) uj.a = '';
    pzTranz[ho] = pzTranz[ho] || []; pzTranz[ho].push(uj); pzSaveTranz(ho);
    let tz = pzTarcaHat(uj, 1); if(uj.m){ try { if(pzSzolgFelvesz(uj.m)) tz = true; } catch(_){} }
    if(uj.tg) pzCimkeJegyez([uj]);
    if(elo && uj.t === 'ki' && pzEloKot(uj)) tz = true;
    if(tz) pzSaveTorzs(); pzSyncTervezo(ho);
    if(kezi) try { pzSzabalyTanul(uj, true); } catch(_){}
    if(uj.p){ pzGyTarca = uj.p; try { localStorage.setItem('sf_pz_tarca_' + pzUid(), uj.p); } catch(_){} }
    if(uj.t === 'ki' && typeof stRIsmMent === 'function') try { stRIsmMent({ tip:'koltes', cim:`${uj.m || uj.k} · ${pzFt(uj.o)} Ft`, t:{ k:uj.k, a:uj.a, m:uj.m, o:uj.o, p:uj.p } }); } catch(_){}
    pzRModalZar();
    if(typeof stRUtan === 'function') stRUtan(); else pzFrissit();
    if(typeof stoaToast === 'function') stoaToast(`${uj.t === 'bev' ? 'Bevétel' : 'Kiadás'} mentve · ${uj.t === 'bev' ? '+' : ''}${pzFt(uj.o)} Ft`);
}
function pzTetelLap(t, uj){
    if(pzRModalNyitva()) pzRModalZar();
    const elozo = pzReszletId; pzRUjT = uj ? t : null;
    pzTHo = String(t.d).slice(0, 7); pzReszletId = t.id; pzRAtu = ''; pzRSzab = '';
    const ov = document.createElement('div'); ov.className = 'modal-overlay pz-rmodal'; ov.dataset.elozo = elozo || '';
    ov.innerHTML = `<div class="pz-rm-d" role="dialog" aria-modal="true" aria-label="Tétel szerkesztése"></div>`;
    document.body.appendChild(ov); pzRModal = ov; pzRModalFrissit();
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzrzar], [data-pzrujmegse]')){ pzRModalZar(); return; }
        if(pzRUjT){
            if(e.target.closest('[data-pzrujment]')){ pzRUjMent(); return; }
            if(e.target.closest('[data-pzrtip="atu"]')){ const x = pzRUjT; pzRModalZar(); pzStLap({ t:'atu', ...(x.o ? { o:x.o } : {}), ...(x.p ? { p:x.p } : {}) }); return; }
            if(e.target.closest('[data-pzrszerk]')){ const x = pzRUjT; pzRModalZar(); pzTHo = x.d.slice(0, 7);
                pzTetelModal(null, { _regi:true, _teljes:true, t:x.t, o:x.o || null, d:x.d, ido:x.ido, k:x.k, a:x.a, m:x.m, ...(x.p ? { p:x.p } : {}), ...(x.tg ? { tg:x.tg } : {}) }); return; }
        }
        if(e.target.closest('[data-pzrszerk]')){ const x = pzReszletTalal(); pzRModalZar(); if(x){ pzTHo = String(x.d).slice(0, 7); pzTetelModal(x, { _regi:true }); } return; }
        pzReszletKatt(e);
    });
    document.addEventListener('keydown', pzRModalEsc, true);
    ov.addEventListener('keydown', e => { if(e.key !== 'Enter' || !e.target.matches('input[data-pzr]')) return; e.preventDefault();
        const uj = pzRUjT && e.target.dataset.pzr === 'o'; e.target.blur(); if(uj) setTimeout(() => pzRModal?.querySelector('[data-pzr="m"]')?.focus(), 0); });
    const hok = pzReszletHonapok().filter(h => !pzTranz[h]);
    if(hok.length) Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null))).then(() => { if(pzRModal === ov) pzRModalFrissit(); });
}
function pzReszletLep(d){
    const ids = [...document.querySelectorAll('#pzNaplo .pz-fk [data-pztid]')].map(x => x.dataset.pztid);
    const i = ids.indexOf(pzReszletId), j = Math.max(0, Math.min(ids.length - 1, (i < 0 ? 0 : i + d)));
    if(ids[j]) pzReszletNyit(ids[j]);
}
// a széles/keskeny határon átlépve más elrendezés kell
{ let szeles = window.innerWidth > 760; window.addEventListener('resize', () => { const most = window.innerWidth > 760; if(most !== szeles){ szeles = most; if(pzView === 'naplo') renderPzNaplo(); } }); }
let pzGorgKulcs = '';
// Napon belül az időpont szerint (ha mindkettőnek van); különben a rögzítési sorrend dönt.
const pzIdoRend = (a, b) => a.ido && b.ido ? a.ido.localeCompare(b.ido) : 0;
// aktív szűrők száma (a szűrő gomb jelvénye)
const pzStSzurDb = () => (pzKerTip !== 'mind' ? 1 : 0) + pzSz.kat.length + pzSz.al.length + (pzNTarca ? 1 : 0);
// élő találatszám a szűrő panel gombjához
function pzStSzurSzam(D){
    const ev = pzTHo.slice(0, 4), hok = pzKerHat === 'ev' ? Array.from({ length: 12 }, (_, i) => `${ev}-${String(i + 1).padStart(2, '0')}`) : pzKerHat === 'idoszak' ? (() => { const l = []; let h = pzKerTol.slice(0, 7); while(h <= pzKerIg.slice(0, 7) && l.length < 36){ l.push(h); h = pzHoLep(h, 1); } return l; })() : [pzTHo];
    const szavak = pzNorm(pzKer).split(' ').filter(Boolean);
    return pzStSzurLista(D).length;
}
function pzStSzurLista(D){
    const ev = pzTHo.slice(0, 4), hok = pzKerHat === 'ev' ? Array.from({ length: 12 }, (_, i) => `${ev}-${String(i + 1).padStart(2, '0')}`) : pzKerHat === 'idoszak' ? (() => { const l = []; let h = pzKerTol.slice(0, 7); while(h <= pzKerIg.slice(0, 7) && l.length < 36){ l.push(h); h = pzHoLep(h, 1); } return l; })() : [pzTHo];
    const szavak = pzNorm(pzKer).split(' ').filter(Boolean);
    return hok.flatMap(h => pzTranz[h] || []).filter(t => (pzKerHat !== 'idoszak' || (t.d >= pzKerTol && t.d <= pzKerIg))
        && (!D.p || (D.p === PZ_NINCS_TARCA ? (!t.p || !pzTarcaOf(t.p) || (t.t === 'atu' && !t.p2)) : t.p === D.p || (t.t === 'atu' && t.p2 === D.p)))
        && (D.kt === 'mind' || (D.kt === 'ki' ? (t.t !== 'bev' && t.t !== 'atu') : t.t === D.kt))
        && (!D.kat.length || D.kat.includes(t.k)) && (!(D.al || []).some(a => a.split('|')[0] === t.k) || D.al.includes(t.k + '|' + (t.a || ''))) && pzKerIlleszk(t, szavak));
}
document.addEventListener('click', e => {
    if(e.target.closest('[data-pzstszur]')){ stRogNyit('pzszur'); return; }
    if(e.target.closest('[data-pzstido]')){ stRogNyit('pzido'); return; }
    if(e.target.closest('[data-pzstkez]')){ stRogNyit('pzkez'); return; }
    const x = e.target.closest('[data-pzstx]');
    if(x){ const k = x.dataset.pzstx;
        if(k === 'tip') pzKerTip = 'mind'; else if(k === 'p') pzNTarca = ''; else if(k === 'hat') pzKerHat = 'ho';
        else if(k.startsWith('al:')){ const a = k.slice(3), kat = a.split('|')[0]; pzSz.al = pzSz.al.filter(y => y !== a); if(!pzSz.al.some(y => y.startsWith(kat + '|'))) pzSz.kat = pzSz.kat.filter(y => y !== kat); }
        else if(k.startsWith('kat:')){ pzSz.kat = pzSz.kat.filter(y => y !== k.slice(4)); pzSz.al = pzSz.al.filter(y => !y.startsWith(k.slice(4) + '|')); }
        renderPzNaplo(); return; }
    if(e.target.closest('[data-pzstxall]')){ pzKerTip = 'mind'; pzSz.kat = []; pzSz.al = []; pzNTarca = ''; pzKerHat = 'ho'; renderPzNaplo(); }
});
// ---- Stoa Tranzakciók: hónapváltó, Lista | Naptár váltó, kategória-chipek, naptár-hőtérkép ----
let pzStNaptar = false, pzStNap = '';
function pzStTranzFejHtml(katDb){
    const ho = pzTHo, hossz = pzHoHossz(ho);
    const nezet = `<div class="st-nezet" role="group" aria-label="Nézet">
        <button type="button" data-pzstnezet="lista" class="${pzStNaptar ? '' : 'on'}" aria-pressed="${!pzStNaptar}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>Lista</button>
        <button type="button" data-pzstnezet="naptar" class="${pzStNaptar ? 'on' : ''}" aria-pressed="${pzStNaptar}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>Naptár</button></div>`;
    const TIPN = { ki:'Kiadás', bev:'Bevétel', atu:'Átutalás' }, ak = [];
    if(pzKerTip !== 'mind') ak.push([TIPN[pzKerTip] || pzKerTip, 'tip']);
    for(const k of pzSz.kat){ const al = pzSz.al.filter(a => a.split('|')[0] === k); if(al.length) al.forEach(a => ak.push([`${k} › ${a.split('|')[1]}`, 'al:' + a])); else ak.push([k, 'kat:' + k]); }
    if(pzNTarca === PZ_NINCS_TARCA) ak.push(['Nincs tárca', 'p']); else if(pzNTarca && pzTarcaOf(pzNTarca)) ak.push([pzTarcaOf(pzNTarca).n, 'p']);
    if(pzKerHat === 'ev') ak.push([`${pzTHo.slice(0, 4)} egész éve`, 'hat']);
    if(pzKerHat === 'idoszak') ak.push([`${pzKerTol.slice(5).replace('-', '.')}–${pzKerIg.slice(5).replace('-', '.')}`, 'hat']);
    const chipek = ak.length ? `<div class="st-aktiv">${ak.map(([n, k]) => `<button type="button" data-pzstx="${esc(k)}">${esc(n)}<i>×</i></button>`).join('')}<button type="button" class="t" data-pzstxall>Törlés</button></div>` : '';
    let naptar = '';
    if(pzStNaptar && pzKerHat === 'ho'){
        const nap = {}; for(const t of (pzTranz[ho] || [])) if(pzKi(t)) nap[+String(t.d).slice(8, 10)] = (nap[+String(t.d).slice(8, 10)] || 0) + (t.o || 0);
        const max = Math.max(1, ...Object.values(nap));
        const elso = (new Date(+ho.slice(0, 4), +ho.slice(5, 7) - 1, 1).getDay() + 6) % 7;
        const ma = pzMaStr();
        const cellak = [...Array(elso).fill(0), ...Array.from({ length: hossz }, (_, i) => i + 1)].map(d => {
            if(!d) return '<span></span>';
            const v = nap[d] || 0, r = v / max, ds = `${ho}-${String(d).padStart(2, '0')}`;
            return `<button type="button" data-pzstnap="${ds}" class="${pzStNap === ds ? 'on' : ''}${ds === ma ? ' ma' : ''}" style="${v ? `background:color-mix(in srgb, var(--oc-ac2) ${Math.round(15 + r * 70)}%, var(--oc-bg));${r > .6 ? 'color:#fff;' : ''}` : ''}" aria-label="${d}. – ${pzFt(v)} Ft kiadás"><b>${d}</b>${v ? `<em>${v >= 1000 ? Math.round(v / 1000) + 'e' : v}</em>` : ''}</button>`;
        }).join('');
        // Gépen: a hónap egyetlen sorban, naponként egy kiadás-oszloppal. Telefonon: a megszokott rács, alacsony sorokkal.
        if(window.innerWidth > 760){
            const HN = ['H','K','Sz','Cs','P','Sz','V'];
            const napok = Array.from({ length: hossz }, (_, i) => { const d = i + 1, v = nap[d] || 0, w = (elso + i) % 7, ds = `${ho}-${String(d).padStart(2, '0')}`;
                return `<button type="button" data-pzstnap="${ds}" class="${pzStNap === ds ? 'on ' : ''}${ds === ma ? 'ma ' : ''}${w > 4 ? 'hv ' : ''}${w === 0 && d > 1 ? 'het' : ''}" aria-pressed="${pzStNap === ds}" title="${PZ_HO_ROV[+ho.slice(5, 7) - 1]} ${d}. · ${pzFt(v)} Ft kiadás" aria-label="${d}. – ${pzFt(v)} Ft kiadás"><small>${HN[w]}</small><b>${d}</b><i>${v ? `<u style="height:${Math.max(3, Math.round(Math.sqrt(v / max) * 26))}px"></u>` : ''}</i></button>`; }).join('');
            naptar = `<div class="pu-szalag"><div class="napok" style="grid-template-columns:repeat(${hossz}, minmax(0, 1fr))">${napok}</div>
                ${pzStNap ? `<div class="info"><span><b>${PZ_HO_ROV[+ho.slice(5, 7) - 1]} ${+pzStNap.slice(8)}.</b> · ${pzFt(nap[+pzStNap.slice(8)] || 0)} Ft kiadás</span><button type="button" class="pu-l" data-pzstnap="${pzStNap}">Egész hónap</button></div>` : ''}</div>`;
        } else
        naptar = `<div class="st-naptar"><div class="fej">${['H','K','Sze','Cs','P','Szo','V'].map(n => `<span>${n}</span>`).join('')}</div><div class="racs">${cellak}</div>
            <div class="info">${pzStNap ? `${+pzStNap.slice(8)}. · ${pzFt(nap[+pzStNap.slice(8)] || 0)} Ft kiadás · a lista erre a napra szűrve <button type="button" data-pzstnap="${pzStNap}">✕</button>` : 'Koppints egy napra, a lista arra szűrődik'}</div></div>`;
    }
    return pzHoValtoHtml() + nezet + chipek + naptar;
}
document.addEventListener('click', e => {
    const n = e.target.closest('[data-pzstnezet]');
    if(n){ pzStNaptar = n.dataset.pzstnezet === 'naptar'; if(!pzStNaptar) pzStNap = ''; if(pzStNaptar && pzKerHat !== 'ho') pzKerHat = 'ho'; renderPzNaplo(); return; }
    const d = e.target.closest('[data-pzstnap]');
    if(d){ pzStNap = pzStNap === d.dataset.pzstnap ? '' : d.dataset.pzstnap; renderPzNaplo(); return; }
    if(e.target.closest('[data-pzstkatmind]')){ pzSz.kat = []; pzSz.al = []; renderPzNaplo(); }
});
async function renderPzNaplo(){
    if(pzRModalNyitva()){ pzRModalFrissit(); if(pzView !== 'naplo') return pzFrissit(); if(typeof prvLap === 'function' && prvLap('privma')) renderPrivMa(); }
    if(pzView === 'honap' && document.querySelector('#pzHonap .pz-ko-tet')) return renderPzKeretOldal();   // a Havi keretekben nyitott tétel mentése után
    const host = document.getElementById('pzNaplo'); if(!host) return;
    if(!host.innerHTML) host.innerHTML = sfVaz();
    await pzNezetBetolt();
    const ev = pzTHo.slice(0, 4);
    // Időszak: az alapértelmezés az elmúlt 3 hónap; legfeljebb 36 hónapot töltünk be.
    if(pzKerHat === 'idoszak'){
        if(!pzKerIg) pzKerIg = pzMaStr();
        if(!pzKerTol) pzKerTol = pzHoLep(pzMaHo(), -2) + '-01';
        if(pzKerTol > pzKerIg) [pzKerTol, pzKerIg] = [pzKerIg, pzKerTol];
    }
    const hok = pzKerHat === 'ev' ? Array.from({ length: 12 }, (_, i) => `${ev}-${String(i + 1).padStart(2, '0')}`)
        : pzKerHat === 'idoszak' ? (() => { const l = []; let h = pzKerTol.slice(0, 7);
              while(h <= pzKerIg.slice(0, 7) && l.length < 36){ l.push(h); h = pzHoLep(h, 1); } return l; })()
        : [pzTHo];
    if(hok.length > 1) await Promise.all(hok.map(h => pzLoadTranz(h)));
    pzEloJavitEgyszer();
    // Folytatólagos görgetés: havi nézetben (legújabb elöl) a lista alján az előző
    // hónap(ok) tételei is betöltődnek, így a hónap elejéről tovább lehet görgetni.
    if(pzTovabbAlap !== pzTHo){ pzTovabbAlap = pzTHo; pzTovabb = 0; }
    const vegtelen = pzKerHat === 'ho' && pzNezet !== 'tabla' && pzSz.rend === 'uj';
    const plusz = vegtelen ? Array.from({ length: pzTovabb }, (_, i) => pzHoLep(pzTHo, -(i + 1))) : [];
    if(plusz.length) await Promise.all(plusz.map(h => pzLoadTranz(h)));
    // a kiválasztott és a mai hónap közötti hónapok is kellenek a futó egyenleghez
    const lanc = []; if(vegtelen) for(let h = pzMaHo(); h > pzTHo && lanc.length < 36; h = pzHoLep(h, -1)) lanc.push(h);
    if(lanc.length) await Promise.all(lanc.map(h => pzLoadTranz(h)));
    if(pzView !== 'naplo') return;
    const pzKerEv = pzKerHat !== 'ho';       // több hónap: hónaponként csoportosítunk

    const torzs = pzTorzsGet();
    if(pzNTarca && pzNTarca !== PZ_NINCS_TARCA && !pzTarcaOf(pzNTarca)) pzNTarca = '';
    const osszes = hok.concat(plusz).flatMap(h => (pzTranz[h] || []).map((t, i) => ({ ...t, _i:i })));
    const szavak = pzNorm(pzKer).split(' ').filter(Boolean);
    const keres = szavak.length > 0 || pzKerTip !== 'mind' || pzSzAktivDb() > 0;
    // Húzással rendezni a havi listában lehet, tárcára szűrve is (a nem látszó tételek a helyükön
    // maradnak); kereséssel / szűrőkkel nem, mert ott a lista nem napokra bontott teljes kép.
    pzHuzhato = pzNezet !== 'tabla' && !pzJelol && pzKerHat === 'ho' && !keres && !plusz.length && (pzSz.rend === 'uj' || pzSz.rend === 'regi');
    // Alap: tárca, típus, időszak és a szöveg. Ebből számoljuk a kategória-
    // címkék darabszámát, hogy lásd, mire érdemes még szűkíteni.
    const alap = osszes.filter(t => !pzNTarca || (pzNTarca === PZ_NINCS_TARCA ? (!t.p || !pzTarcaOf(t.p) || (t.t === 'atu' && !t.p2)) : t.p === pzNTarca) || (t.t === 'atu' && t.p2 === pzNTarca))
        .filter(t => pzKerTip === 'mind' || (pzKerTip === 'ki' ? (t.t !== 'bev' && t.t !== 'atu') : t.t === pzKerTip))
        .filter(t => pzKerHat !== 'idoszak' || (t.d >= pzKerTol && t.d <= pzKerIg))
        .filter(t => pzKerIlleszk(t, szavak));
    const alSzuro = new Set(pzSz.al);
    if(pzStNap && (!pzStNaptar || !pzStNap.startsWith(pzTHo) || pzKerHat !== 'ho')) pzStNap = '';
    const lista0 = alap
        .filter(t => !pzStNap || t.d === pzStNap)
        .filter(t => !pzSz.kat.length || pzSz.kat.includes(t.k))
        .filter(t => !alSzuro.size || alSzuro.has(t.k + '|' + (t.a || '')))
        .filter(t => !pzSz.nincsAl || (t.t !== 'atu' && !t.a))
        .filter(t => !(pzSz.tg || []).length || pzTg(t).some(n => pzSz.tg.includes(n)))
        .filter(t => (pzSz.min == null || (t.o || 0) >= pzSz.min) && (pzSz.max == null || (t.o || 0) <= pzSz.max))
        .filter(t => !pzSz.ism || pzIsmetlodo(t))
        .filter(t => !pzSz.rf || pzRendFajta(t) === pzSz.rf)
        .sort(pzSz.rend === 'regi' ? ((a,b) => String(a.d).localeCompare(String(b.d)) || pzIdoRend(a, b) || a._i - b._i)
            : pzSz.rend === 'nagy' ? ((a,b) => (b.o || 0) - (a.o || 0))
            : pzSz.rend === 'kicsi' ? ((a,b) => (a.o || 0) - (b.o || 0))
            : ((a,b) => String(b.d).localeCompare(String(a.d)) || pzIdoRend(b, a) || b._i - a._i));
    // felosztott vásárlás: a részei egy sorban (kategóriára szűrve a részek külön látszanak)
    const lista = pzSz.kat.length || alSzuro.size ? lista0 : pzFoCsop(lista0);
    // kategória- és alkategória-darabszámok a címkékhez
    const katDb = new Map(), alDb = new Map();
    const tgDb = new Map(); for(const t of alap) for(const n of pzTg(t)) tgDb.set(n, (tgDb.get(n) || 0) + 1);
    for(const n of pzSz.tg || []) if(!tgDb.has(n)) tgDb.set(n, 0);
    for(const t of alap){ if(!t.k) continue; katDb.set(t.k, (katDb.get(t.k) || 0) + 1);
        if(pzSz.kat.includes(t.k) && t.a) alDb.set(t.k + '|' + t.a, (alDb.get(t.k + '|' + t.a) || 0) + 1); }
    const listaHo = plusz.length ? lista.filter(t => String(t.d).startsWith(pzTHo)) : lista;   // az összesítők csak a kiválasztott hónapé
    // görgetéskor a fejléc (cash-flow, hónap-kapszula) annak a hónapnak az adatait mutatja, ahol éppen jársz
    // Futó egyenleg (mint a Revolutban): a mai tárca-egyenlegből visszafelé levonjuk a
    // későbbi tételek hatását → minden nap végén mennyi volt (összesen vagy a szűrt tárcában).
    pzNapEgyl = {};
    if(vegtelen){
        const hat = t => { const o = t.o || 0;
            if(t.t === 'atu') return pzNTarcaId() ? (t.p2 === pzNTarcaId() ? o : 0) - (t.p === pzNTarcaId() ? o : 0)
                : (pzTarcaOf(t.p2) ? o : 0) - (pzTarcaOf(t.p) ? o : 0);
            if(!t.p || (pzNTarcaId() ? t.p !== pzNTarcaId() : !pzTarcaOf(t.p))) return 0;
            return t.t === 'bev' ? o : -o; };
        let e = pzNTarcaId() ? ((pzTarcaOf(pzNTarcaId()) || {}).o || 0) : pzTarcaOssz();
        const mind = lanc.concat([pzTHo], plusz).flatMap(h => pzTranz[h] || []).slice().sort((a, b) => String(b.d).localeCompare(String(a.d)));
        let i = 0;
        while(i < mind.length){ const d = mind[i].d; pzNapEgyl[d] = e; while(i < mind.length && mind[i].d === d){ e -= hat(mind[i]); i++; } }
    }
    pzGorgOssz = {};
    [pzTHo].concat(plusz).forEach(m => { const ml = m === pzTHo ? listaHo : lista.filter(t => String(t.d).startsWith(m)); pzGorgOssz[m] = { be: pzOsszBe(ml), ki: pzOsszKi(ml) }; });
    const be = pzOsszBe(listaHo), ki = pzOsszKi(listaHo), nagy = Math.max(be, ki, 1);
    pzSzLatottDb = (pzKerHat === 'ho' ? listaHo : lista).length;
    const szuro = pzNTarca === PZ_NINCS_TARCA ? 'Nincs tárca' : pzNTarcaId() ? pzTarcaOf(pzNTarcaId()).n : '';

    // Hetekre, azon belül napokra bontva – hétfővel kezdődő hetek, a hónapon belül.
    const hetek = pzHetek(pzTHo).slice().reverse();
    const nap = d => +String(d || '').slice(8, 10);
    const elojel = n => `${n >= 0 ? '+' : '−'}${pzFt(Math.abs(n))} Ft`;
    // Összes tárcánál az átutalás nulla (csak áthelyez); egy tárcánál ki vagy be.
    const egyenleg = l => l.reduce((s,t) => s + (t.kh ? 0 : t.t === 'atu'
        ? (pzNTarcaId() ? (t.p2 === pzNTarcaId() ? 1 : -1) : 0) : (t.t === 'bev' ? 1 : -1)) * (t.o || 0), 0);
    const hoRov = PZ_MONTHS[+pzTHo.slice(5,7) - 1].toLowerCase();
    // Napfejléc: egy nyugodt sáv – kiemelve a nap ("Tegnap", "Szeptember 26."),
    // mellette halványan a teljes dátum, jobbra a napi tételszám és egyenleg.
    // Görgetéskor a lista tetejére tapad, így látszik, melyik napnál jársz.
    const napFej = (d, nt) => {
        const x = new Date(d + 'T12:00:00'), rel = d === pzMaStr() ? 'Ma' : pzNapCim(d) === 'Tegnap' ? 'Tegnap' : '';
        const honap = PZ_MONTHS[x.getMonth()], nap = PZ_NAPNEV[x.getDay()];
        const evSzo = x.getFullYear() !== new Date().getFullYear() ? ` · ${x.getFullYear()}` : '';
        return `<div class="pz-napfej">
            <span class="cim"><b>${rel || `${honap} ${x.getDate()}.`}</b><span>${rel ? `${honap.toLowerCase()} ${x.getDate()}., ${nap}` : nap}${evSzo}</span></span>
            <span class="ossz"><span class="db">${nt.length} tétel · </span><b>${elojel(egyenleg(nt))}</b></span>
        </div>`;
    };
    // A nap sorai külön dobozban: telefonon a napfejléc a doboz fölött áll, a sorok egy lekerekített kártyában.
    const napokHtml = ht => [...new Set(ht.map(t => t.d))].map(d => {
        const nt = ht.filter(t => t.d === d);
        return `<div class="pz-nap-blokk">${napFej(d, nt)}<div class="pz-nap-sorok" data-pznap="${esc(d)}">${nt.map(t => pzNaploSorHtml(t, pzNTarcaId())).join('')}</div></div>`;
    }).join('');
    pzLathatoIdk = lista.map(t => t.id);
    // Táblázat nézet: igazított oszlopok, napokra bontás nélkül, alul összesítő sorral.
    // Táblázat nézet: napok szerint csoportosítva – a nap fejlécében a dátum és a napi egyenleg,
    // soronként időpont · ikon + név (alatta a tárca) · színes kategóriacímke · összeg.
    const tablaHtml = () => {
        const tel = window.innerWidth <= 760, jel = pzJelol, N = (jel ? 5 : 4) - (tel ? 1 : 0);   // telefonon a kategória a név alá kerül
        const tobbEv = new Set(lista.map(t => String(t.d).slice(0, 4))).size > 1;
        const HO = ['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
        const NAP = ['vasárnap','hétfő','kedd','szerda','csütörtök','péntek','szombat'];
        const netto = t => t.t === 'bev' ? (t.o || 0) : t.t === 'atu' ? (pzNTarcaId() ? (t.p2 === pzNTarcaId() ? (t.o || 0) : -(t.o || 0)) : 0) : -(t.o || 0);
        const ftJ = v => (v > 0 ? '+' : v < 0 ? '−' : '') + pzFt(Math.abs(v)) + ' Ft';
        const sor = t => {
            const atu = t.t === 'atu', ik = atu ? { i:'atutal', c:'kek' } : pzIkon(t.k), w = t.p ? pzTarcaOf(t.p) : null;
            const a = atu ? pzTarcaOf(t.p) : null, b2 = atu ? pzTarcaOf(t.p2) : null;
            const jelO = atu ? (pzNTarcaId() ? (t.p2 === pzNTarcaId() ? '+' : '−') : '') : t.t === 'bev' ? '+' : '−';
            const al = atu ? `${esc(a ? a.n : '?')} → ${esc(b2 ? b2.n : '?')}` : w ? esc(w.n) : '';
            const kat = atu ? 'Átutalás' : t.k ? esc(t.k) + (t.a ? ` · ${esc(t.a)}` : '') : '<b>Kategorizálatlan</b>';
            return `<tr class="pz-sorgomb${jel && pzJelolt.has(t.id) ? ' jelolt' : ''}${t.kh ? ' pz-kh' : ''}" data-pztid="${esc(t.id)}" role="button" tabindex="0">
                ${jel ? `<td class="j"><span class="pz-jelolo" aria-hidden="true">${pzJelolt.has(t.id) ? '✓' : ''}</span></td>` : ''}
                <td class="d">${t.ido ? esc(t.ido) : ''}</td>
                <td class="nev"><span class="pz-t2-n">${pzTetelIkHtml(t, ik, 'pz-ikon') || pzIk(ik.i, ik.c)}<span class="pz-t2-nt"><span class="t">${esc(pzNevRovid(t.m) || t.a || t.k || (atu ? 'Átutalás' : '—'))}${pzTgHtml(t)}${pzIsmetlodo(t) ? `<i class="pz-ism" title="Ismétlődő">${pzSvg('ismetles')}</i>` : ''}${t.kh ? `<i class="pz-ism pz-kh-ik" title="Kihagyva a kimutatásokból">${pzKhIk}</i>` : ''}</span>${al ? `<small>${al}</small>` : ''}${tel ? `<small class="pz-t2-mk">${kat}</small>` : ''}</span></span></td>
                ${tel ? '' : `<td class="kat"><span class="pz-t2-chip"><i style="background:${atu ? '#3b82f6' : PZ_SZIN_EROS[ik.c] || '#8a97a8'}"></i>${kat}</span></td>`}
                <td class="r o${t.t === 'bev' ? ' pz-up' : atu ? ' pz-atu-o' : ''}">${jelO}${pzFt(t.o)} Ft</td>
            </tr>`;
        };
        let body = '', i = 0;
        while(i < lista.length){
            const d = lista[i].d; let j = i; while(j < lista.length && lista[j].d === d) j++;
            const nap = lista.slice(i, j), x = new Date(d + 'T12:00:00'), ossz = nap.reduce((s, t) => s + netto(t), 0);
            body += `<tr class="pz-t2-nap"><td colspan="${N - 1}">${tobbEv ? x.getFullYear() + '. ' : ''}${HO[x.getMonth()].replace(/^./, c => c.toUpperCase())} ${x.getDate()}. <span>· ${NAP[x.getDay()]} · ${nap.length} tétel</span></td><td class="r${ossz > 0 ? ' pz-up' : ''}">${ftJ(ossz)}</td></tr>` + nap.map(sor).join('');
            i = j;
        }
        return `<table class="pz-tabla pz-tabla2"><colgroup>${jel ? '<col style="width:38px">' : ''}<col style="width:${tel ? 52 : 72}px"><col>${tel ? '' : '<col style="width:26%">'}<col style="width:${tel ? 112 : 150}px"></colgroup>
            <thead><tr>${jel ? '<th class="j"></th>' : ''}<th>Idő</th><th>Megnevezés</th>${tel ? '' : '<th>Kategória</th>'}<th class="r">Összeg</th></tr></thead>
            <tbody>${body}</tbody>
            <tfoot><tr><td colspan="${N - 2}">${lista.length} tétel</td><td colspan="2" class="r">kiadás <b>−${pzFt(ki)} Ft</b> · bevétel <b class="pz-up">+${pzFt(be)} Ft</b></td></tr></tfoot></table>`;
    };
    const tovHtml = !vegtelen ? '' : pzTovabb < 24 && !(plusz.length >= 3 && plusz.slice(-3).every(m => !(pzTranz[m] || []).length))
        ? `<div class="pz-tovabb" id="pzTovabb">Előző hónap betöltése…</div>` : `<div class="pz-tovabb">Nincs korábbi tétel.</div>`;
    // ===== Gépen: „Főkönyv” – tömör táblázat napsorokkal (A terv) =====
    const pzAszt = window.innerWidth > 760;
    // Ha a kijelölt tétel kiesett a listából (pl. átutalássá vonva, így a szűrő már nem mutatja), az első tétel
    // kerül a részletekbe – de ettől a lista NE ugorjon a tetejére.
    let pzRAuto = false;
    if(pzAszt && puStoa() && !pzJelol && !puReszletZart && !lista.some(t => t.id === pzReszletId)){ pzRAuto = !!pzReszletId; pzReszletId = lista.length ? lista[0].id : ''; }
    const fkHtml = () => {
        const N = (pzJelol ? 1 : 0) + 4;
        const ism = `<i class="pz-ism" title="Ismétlődő">${pzSvg('ismetles')}</i>`;
        // a név alatti sor: időpont · kategória · alkategória · címkék
        const al2 = (t, atu, ik) => [t.ido ? esc(t.ido) : '', atu ? 'Átutalás' : t.k ? `<i style="background:${PZ_SZIN_EROS[ik.c] || '#8a97a8'}"></i>${esc(t.k)}` : '<b>Kategorizálatlan</b>', atu || !t.a ? '' : esc(t.a)].filter(Boolean).join(' · ').replace(' · <i', ' <i') + pzTgHtml(t);   // az időpont után a színes pötty az elválasztó
        const sor = t => {
            const atu = t.t === 'atu', ik = atu ? { i:'atutal', c:'kek' } : pzIkon(t.k), w = t.p ? pzTarcaOf(t.p) : null;
            const a = atu ? pzTarcaOf(t.p) : null, b2 = atu ? pzTarcaOf(t.p2) : null, x = new Date(t.d + 'T12:00:00');
            const jelO = atu ? (pzNTarcaId() ? (t.p2 === pzNTarcaId() ? '+' : '−') : '') : t.t === 'bev' ? '+' : '−';
            return `<div class="pz-sorgomb pz-fk-sor${pzReszletId === t.id ? ' sel' : ''}${pzJelol && pzJelolt.has(t.id) ? ' jelolt' : ''}${t.kh ? ' pz-kh' : ''}" data-pztid="${esc(t.id)}" tabindex="0">
                ${pzJelol ? `<span class="j"><span class="pz-jelolo" aria-hidden="true">${pzJelolt.has(t.id) ? '✓' : ''}</span></span>` : ''}
                <span class="nev"><span class="pz-fk-n">${pzTetelIkHtml(t, ik, 'pz-ikon') || pzIk(ik.i, ik.c)}<span class="pz-fk-nt"><span class="t">${esc(pzNevRovid(t.m) || t.a || t.k || (atu ? 'Átutalás' : '—'))}</span><small class="pu-al2">${al2(t._fo ? { ...t, k: 'Felosztva', a: [...new Set(t._fo.map(x => x.k).filter(Boolean))].join(', ') } : t, atu, ik)}</small></span>${pzIsmetlodo(t) ? ism : ''}${t.kh ? `<i class="pz-ism pz-kh-ik" title="Kihagyva a kimutatásokból">${pzKhIk}</i>` : ''}</span></span>
                <span class="w" title="${esc(atu ? `${a ? a.n : '?'} → ${b2 ? b2.n : '?'}` : w ? w.n : '')}">${atu ? `<span class="pz-w2"><span>${esc(a ? a.n : '?')} →</span><span>${esc(b2 ? b2.n : '?')}</span></span>` : w ? esc(w.n) : '<span class="pz-halvany">—</span>'}</span>
                <span class="r o${t.t === 'bev' ? ' pz-up' : atu ? ' pz-atu-o' : ''}">${jelO}${pzFt(t.o)} Ft</span>
            </div>`;
        };
        const napSor = (d, nt) => {
            const x = new Date(d + 'T12:00:00'), rel = d === pzMaStr() ? 'Ma' : pzNapCim(d) === 'Tegnap' ? 'Tegnap' : '';
            return `<div class="pz-fk-nap"><span>${rel ? rel + ' · ' : ''}${PZ_MONTHS[x.getMonth()].toLowerCase()} ${x.getDate()}.</span><span>${elojel(egyenleg(nt))}</span></div>`;
        };
        const sorok = l => (pzSz.rend === 'nagy' || pzSz.rend === 'kicsi') ? `<div class="pz-nap-sorok pz-fk-kartya">${l.map(sor).join('')}</div>`
            : [...new Set(l.map(t => t.d))].map(d => { const nt = l.filter(t => t.d === d);
                return `<div class="pz-fk-blokk">${napSor(d, nt)}<div class="pz-nap-sorok pz-fk-kartya" data-pznap="${esc(d)}">${nt.map(sor).join('')}</div></div>`; }).join('');
        const hoLista = pzKerEv ? (pzSz.rend === 'regi' ? hok.slice() : hok.slice().reverse()) : [pzTHo].concat(plusz);
        const test = hoLista.map((m, mi) => { const ml = lista.filter(t => String(t.d).startsWith(m));
            const ures = !pzKerEv && !mi && !ml.length ? `<div class="pz-fk-ures"><b>${['Januárban','Februárban','Márciusban','Áprilisban','Májusban','Júniusban','Júliusban','Augusztusban','Szeptemberben','Októberben','Novemberben','Decemberben'][+m.slice(5, 7) - 1]} még nincs tétel.</b>${plusz.some(x => lista.some(t => String(t.d).startsWith(x))) ? ' Lent a korábbi hónapok tételei.' : ''}</div>` : '';
            return `<div data-pzhojel="${m}"></div>` + ures + ((pzKerEv || mi) && ml.length ? `<div class="pz-ho-valt"><b>${esc(pzHoNevKis(m))}</b><span>${ml.length} tétel · ${elojel(egyenleg(ml))}</span></div>` : '') + sorok(ml); }).join('');
        return `<div class="pz-fk${pzJelol ? ' jel' : ''}"><div class="pz-fk-fej">${pzJelol ? '<span></span>' : ''}<span>Megnevezés</span><span>Tárca</span><span class="r">Összeg</span></div>${test}</div>${tovHtml}`;
    };
    const feed = (pzSz.rend === 'nagy' || pzSz.rend === 'kicsi')
        ? `<div class="pz-nap-sorok">${lista.map(t => pzNaploSorHtml(t, pzNTarcaId(), pzNapCim(t.d))).join('')}</div>`
        : pzKerEv
        ? (pzSz.rend === 'regi' ? hok.slice() : hok.slice().reverse()).map(h => {
            const ht = lista.filter(t => String(t.d).startsWith(h));
            return ht.length ? `<div class="pz-het"><span>${pzHoNevKis(h)}</span><span>${ht.length} tétel · ${elojel(egyenleg(ht))}</span></div>` + napokHtml(ht) : '';
        }).join('')
        : [pzTHo].concat(plusz).map((m, mi) => {
            const ml = lista.filter(t => String(t.d).startsWith(m)), mr = PZ_MONTHS[+m.slice(5, 7) - 1].toLowerCase();
            const mh = m === pzTHo ? hetek : pzHetek(m).slice().reverse();
            return `<div data-pzhojel="${m}"></div>` + (mi && ml.length ? `<div class="pz-ho-valt"><b>${esc(pzHoNevKis(m))}</b><span>${ml.length} tétel · ${elojel(egyenleg(ml))}</span></div>` : '')
                + (pzSz.rend === 'regi' ? mh.slice().reverse() : mh).map(h => {
                const ht = ml.filter(t => nap(t.d) >= h.tol && nap(t.d) <= h.ig);
                return ht.length ? `<div class="pz-het"><span>${mr} ${h.tol}–${h.ig}.</span><span>${ht.length} tétel · ${elojel(egyenleg(ht))}</span></div>` + napokHtml(ht) : '';
            }).join('');
        }).join('') + tovHtml;
    const hatokor = pzKerHat === 'ev' ? `${ev} egész éve` : pzKerHat === 'idoszak' ? `${pzKerTol.replace(/-/g,'.')}. – ${pzKerIg.replace(/-/g,'.')}.` : pzHoNev(pzTHo);

    const kovetkezo = pzFixek().map((x, i) => ({ ...x, i, h: pzHatra(x.nap),
            kesz: !!pzFixTetel(x, pzTHo) }))
        .sort((a,b) => a.h - b.h).slice(0, 4);

    const szDb = pzSzAktivDb() + (pzKerHat !== 'ho' ? 1 : 0) + (pzKerTip !== 'mind' ? 1 : 0) + (pzNTarca ? 1 : 0);   // mint a szűrőpanel: minden aktív szűrő
    // Telefonos fejléc: cash-flow összesítő és vízszintesen görgethető hónapválasztó.
    const maHo = pzMaHo();
    const mobCim = (pzKerHat === 'ho' ? (pzTHo === maHo ? 'Ez a hónap' : pzHoNevKis(pzTHo)) : hatokor)
        + (szuro ? ' · ' + szuro : '') + (keres ? ' · szűrve' : '');
    // Szerkesztés / mentés utáni újrarajzolás ne ugorjon el: ha ugyanazt a listát
    // rajzoljuk újra (hónap, szűrők, nézet változatlan), a görgetés a helyén marad.
    const gKulcs = JSON.stringify([pzTHo, pzKerHat, pzKerTol, pzKerIg, pzKer, pzKerTip, pzSz, pzNTarca, pzNezet, pzAszt]);
    const gRegi = document.getElementById('pzFeedLista'), gMarad = gKulcs === pzGorgKulcs && !!gRegi;
    const gLista = gRegi ? gRegi.scrollTop : 0, gAblak = window.scrollY, gRsz = document.querySelector('#pzNaplo .pz-reszlet')?.scrollTop || 0;
    pzGorgKulcs = gKulcs;
    host.innerHTML = `
    <div class="pz-mini" id="pzMini" aria-hidden="true">
        <span class="pz-mini-o"><b></b><span></span></span>
        <button type="button" class="pz-mini-g" data-pzmini="ker" aria-label="Keresés">${pzSvg('kereses')}</button>
        <button type="button" class="pz-mini-g" data-pzmini="sz" aria-label="Szűrők">${pzSvg('szuro')}</button>
    </div>
    <div class="pz-b-lay${pzNezet === 'tabla' ? ' tabla' : ''}${pzHuzhato ? ' pz-huzhato' : ''}${pzAszt && pzNezet !== 'tabla' ? ' fk' : ''}${pzAszt && pzNezet !== 'tabla' ? ' reszlet' : ''}">
        <aside class="card pz-b-bal">
            <div class="pz-netto"><span class="c">Nettó vagyon</span><b>${pzNetto() < 0 ? '−' : ''}${pzFt(Math.abs(pzNetto()))} Ft</b>
                <span class="s">${pzTarcaOssz() < 0 ? '−' : ''}${pzFt(Math.abs(pzTarcaOssz()))} Ft a tárcákban</span></div>
            <div class="pz-wl">
                <button type="button" class="pz-w${pzNTarca ? '' : ' on'}" data-pzntarca="">${pzIk('szumma', 'szurke')}
                    <span class="n">Összes<em>${torzs.penztarca.length} tárca</em></span><span></span></button>
                ${torzs.penztarca.map(w => `<button type="button" class="pz-w${pzNTarca === w.id ? ' on' : ''}" data-pzntarca="${esc(w.id)}">
                    ${pzTarcaLogo(w, 'pz-w-logo') || pzIk(w.ikon || pzTarcaTip(w.tipus)[2], 'szurke')}
                    <span class="n">${esc(w.n)}<em>${esc(pzTarcaTip(w.tipus)[1])}</em></span>
                    <b class="${(w.o || 0) < 0 ? 'pz-down' : 'pz-up'}">${(w.o || 0) < 0 ? '−' : ''}${pzFt(Math.abs(w.o || 0))}</b></button>`).join('')}
                <button type="button" class="pz-w${pzNTarca === PZ_NINCS_TARCA ? ' on' : ''}" data-pzntarca="${PZ_NINCS_TARCA}">${pzIk('penztarca', 'szurke')}<span class="n">Nincs tárca<em>tárcához nem kötött tételek</em></span><span></span></button>
            </div>
            <a class="link pz-wl-kez" href="#" data-pzview="tarca">${torzs.penztarca.length ? 'Tárcák kezelése' : '+ Pénztárca felvétele'} ↗</a>
            ${pzAszt && pzNezet !== 'tabla' && kovetkezo.length ? `<div class="pz-bal-kov"><div class="c">Következő fizetések</div>${kovetkezo.map(x => `
                <div class="pz-w pz-bal-kovs">${pzNevLogo(x.n, 'pz-ikon') || pzIk(x.ik, x.c)}<span class="n">${esc(pzNevRovid(x.n))}<em>${x.kesz ? 'rögzítve' : pzHatraSzo(x.h)}</em></span><b>${pzFt(x.o)}</b></div>`).join('')}</div>` : ''}
        </aside>
        <div class="pz-b-kozep">
            ${window.stoaAktiv && window.stoaAktiv() ? pzEvGrafHtml() : ''}
            <div class="card pz-kereso${pzSzNyit ? ' nyitva' : ''}">
                <div class="pz-ker-fo">
                    ${pzBurgerHtml()}
                    <label class="pz-ker-mezo">${pzSvg('kereses')}
                        <input type="search" id="pzKer" value="${esc(pzKer)}" placeholder="${window.stoaAktiv && window.stoaAktiv() ? 'Név, tárca, kategória…' : 'Keresés…'}" title="Megjegyzés, kategória, alkategória, tárca vagy összeg" autocomplete="off" aria-label="Keresés a tételek között (megjegyzés, kategória, tárca, összeg)">
                        ${pzKer ? `<button type="button" id="pzKerTorol" title="Keresés törlése" aria-label="Keresés törlése">×</button>` : ''}
                    </label>
                    ${window.stoaAktiv && window.stoaAktiv() ? `<button type="button" class="pz-ker-ik st-nap-ik${pzKerHat !== 'ho' ? ' on' : ''}" data-pzstido aria-label="Időszak"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg></button>
                    <button type="button" class="pz-ker-ik st-szur-ik" data-pzstszur aria-label="Szűrés"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 3H2l8 9.46V19l4 2v-8.54z"/></svg>${pzStSzurDb() ? `<b>${pzStSzurDb()}</b>` : ''}</button>` : ''}
                    <button type="button" class="pz-ker-ik${pzJelol ? ' on' : ''}" id="pzJelolBtn" aria-pressed="${pzJelol}" title="Több tétel kijelölése és egyszerre szerkesztése" aria-label="Kijelölés"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12 3 3 5-6"/></svg><span>Kijelölés</span></button>
                    <button type="button" class="pz-ker-ik${pzSzNyit ? ' on' : ''}" id="pzSzGomb" aria-expanded="${pzSzNyit}" title="Szűrők, időszak, nézet, rendezés" aria-label="Szűrők${szDb ? ` (${szDb} aktív)` : ''}">${pzSvg('szuro')}<span>Szűrők</span>${szDb ? `<b>${szDb}</b>` : ''}</button>
                </div>
                <div class="pz-mcf">
                    <div class="bal"><b class="${be - ki < 0 ? 'neg' : ''}">${be - ki < 0 ? '−' : ''}${pzFt(Math.abs(be - ki))} Ft</b>
                        <span>Cash-flow · ${esc(mobCim)}</span></div>
                    <div class="jobb">
                        <button type="button" class="pz-mcf-p be${pzKerTip === 'bev' ? ' on' : ''}" data-pzkertip="${pzKerTip === 'bev' ? 'mind' : 'bev'}" aria-pressed="${pzKerTip === 'bev'}" title="Csak a bevételek"><i>+</i>${pzFt(be)} Ft</button>
                        <button type="button" class="pz-mcf-p ki${pzKerTip === 'ki' ? ' on' : ''}" data-pzkertip="${pzKerTip === 'ki' ? 'mind' : 'ki'}" aria-pressed="${pzKerTip === 'ki'}" title="Csak a kiadások"><i>−</i>${pzFt(ki)} Ft</button>
                    </div>
                </div>
                ${(window.stoaAktiv && window.stoaAktiv()) ? pzStTranzFejHtml(katDb) : pzMobHokHtml('pzMhok')}
                ${pzAszt ? `<div class="pz-akpi">
                    <div><small>Cash-flow · ${esc(pzKerHat === 'ho' ? (PZ_MONTHS[+pzTHo.slice(5,7) - 1] || '').toLowerCase() : hatokor)}</small><b class="${be - ki < 0 ? 'pz-down' : 'pz-up'}">${be - ki < 0 ? '−' : '+'}${pzFt(Math.abs(be - ki))} Ft</b></div>
                    <div><small>Bevétel</small><b class="pz-up">${pzFt(be)} Ft</b></div>
                    <div><small>Kiadás</small><b class="pz-down">${pzFt(ki)} Ft</b></div>
                    <div><small>Megtakarítási ráta</small><b>${be > 0 ? Math.round((be - ki) / be * 100) : 0}%</b></div>
                    ${pzKerHat === 'ho' ? `<div class="pz-akpi-ho"><button type="button" data-pzmho="${pzHoLep(pzTHo, -1)}" aria-label="Előző hónap">‹</button><span>${esc(pzHoNev(pzTHo))}</span><button type="button" data-pzmho="${pzHoLep(pzTHo, 1)}" aria-label="Következő hónap"${pzTHo >= maHo ? ' disabled' : ''}>›</button></div>` : ''}
                </div>` : ''}
                <div class="pz-ker-tip" role="group" aria-label="Típus">${[['mind','Mind'],['ki','↑ Kiadás'],['bev','↓ Bevétel'],['atu','⇄ Átutalás']].map(([v,l]) =>
                    `<button type="button" data-pzkertip="${v}"${pzKerTip===v?' class="on"':''} aria-pressed="${pzKerTip===v}">${l}</button>`).join('')}</div>
                ${pzKerHat === 'idoszak' && !puStoa() ? `<div class="pz-sz-sor"><span class="pz-sz-cim">Időszak</span>
                    <label class="pz-sz-mezo">tól<input type="date" id="pzKerTolD" value="${esc(pzKerTol)}"></label>
                    <label class="pz-sz-mezo">ig<input type="date" id="pzKerIgD" value="${esc(pzKerIg)}"></label>
                    ${[['3h','Utolsó 3 hónap'],['6h','Utolsó 6 hónap'],['12h','Utolsó 12 hónap']].map(([v,l]) => `<button type="button" class="pz-chip" data-pzidogyors="${v}">${l}</button>`).join('')}
                </div>` : ''}
                ${pzSzNyit ? `<div class="pz-sz-panel">
                    <div class="pz-sz-sor pz-sz-mob"><span class="pz-sz-cim">Típus</span><div class="pz-seg2">${[['mind','Mind'],['ki','Kiadás'],['bev','Bevétel'],['atu','Átutalás']].map(([v,l]) =>
                        `<button type="button" data-pzkertip="${v}"${pzKerTip===v?' class="on"':''} aria-pressed="${pzKerTip===v}">${l}</button>`).join('')}</div></div>
                    <div class="pz-sz-sor pz-sz-mob"><span class="pz-sz-cim">Tárca</span><div class="pz-sz-chipek">
                        <button type="button" class="pz-chip${pzNTarca ? '' : ' on'}" data-pzntarca="">Összes</button>
                        ${torzs.penztarca.map(w => `<button type="button" class="pz-chip${pzNTarca === w.id ? ' on' : ''}" data-pzntarca="${esc(w.id)}">${esc(w.n)}<em>${(w.o || 0) < 0 ? '−' : ''}${pzFt(Math.abs(w.o || 0))}</em></button>`).join('')}<button type="button" class="pz-chip${pzNTarca === PZ_NINCS_TARCA ? ' on' : ''}" data-pzntarca="${PZ_NINCS_TARCA}">Nincs tárca</button></div></div>
                    <div class="pz-sz-sor pz-sz-mob"><span class="pz-sz-cim">Egyéb</span><div class="pz-sz-chipek">
                        <button type="button" class="pz-chip" data-pzkatbtn>${pzSvg('cimke')} Kategóriák</button>
                        <button type="button" class="pz-chip" data-pzszabbtn>${pzSvg('ismetles')} Szabályok</button>
                        <button type="button" class="pz-chip" data-pzikonbtn>${pzSvg('cimke')} Ikonok</button>
                        <button type="button" class="pz-chip" data-pzimportbtn>${pzSvg('importal')} Importálás</button>
                        <button type="button" class="pz-chip" data-pzduplabtn>${pzSvg('ismetles')} Duplikátumok</button>
                        <button type="button" class="pz-chip" data-pztgossz="">${pzSvg('cimke')} Címkék</button></div></div>
                    <div class="pz-sz-sor"><span class="pz-sz-cim">Időszak</span><div class="pz-seg2">${[['ho','Hónap'],['ev',`Év (${ev})`],['idoszak','Tól–ig']].map(([v,l]) =>
                        `<button type="button" data-pzkerhat="${v}"${pzKerHat===v?' class="on"':''}>${l}</button>`).join('')}</div></div>
                    <div class="pz-sz-sor"><span class="pz-sz-cim">Nézet</span><div class="pz-seg2 pz-nezetvalto" role="group" aria-label="Nézet">${[['lista','Lista','Kártyás lista, két sor tételenként'],['tabla','Táblázat','Igazított oszlopok, összesítő sorral']].map(([v,l,c]) =>
                        `<button type="button" data-pznezet="${v}" title="${c}"${pzNezet===v?' class="on"':''} aria-pressed="${pzNezet===v}">${l}</button>`).join('')}</div></div>
                    <div class="pz-sz-sor"><span class="pz-sz-cim">Kategória</span><div class="pz-sz-chipek">${[...katDb.entries()].sort((a,b) => b[1] - a[1]).map(([k, db]) => { const ik = pzIkon(k);
                        return `<button type="button" class="pz-chip pz-sz-kat${pzSz.kat.includes(k) ? ' on' : ''}" data-pzszkat="${esc(k)}">${pzIk(ik.i, ik.c)}${esc(k)}<em>${db}</em></button>`; }).join('')
                        || '<span class="pz-halvany">Ebben az időszakban nincs kategorizált tétel.</span>'}</div></div>
                    <div class="pz-sz-sor"><span class="pz-sz-cim">Alkategória</span><div class="pz-sz-chipek"><button type="button" class="pz-chip${pzSz.nincsAl ? ' on' : ''}" data-pzsznincsal="t">Nincs alkategória</button>${pzSz.kat.length ? [...alDb.entries()].sort((a,b) => b[1] - a[1]).map(([k, db]) =>
                        `<button type="button" class="pz-chip${alSzuro.has(k) ? ' on' : ''}" data-pzszal="${esc(k)}">${pzSz.kat.length > 1 ? `<span class="pz-halvany">${esc(k.split('|')[0])} ›</span> ` : ''}${esc(k.split('|')[1])}<em>${db}</em></button>`).join('') : ''}</div></div>
                    ${tgDb.size ? `<div class="pz-sz-sor"><span class="pz-sz-cim">Címke</span><div class="pz-sz-chipek">${[...tgDb.entries()].sort((a,b) => b[1] - a[1]).map(([k, db]) =>
                        `<button type="button" class="pz-chip pz-tg-chip${pzSz.tg.includes(k) ? ' on' : ''}" data-pzsztg="${esc(k)}">#${esc(k)}<em>${db}</em></button>`).join('')}
                        <button type="button" class="pz-chip" data-pztgossz="">Összesítő ›</button></div></div>` : ''}
                    <div class="pz-sz-sor"><span class="pz-sz-cim">Összeg</span>
                        <label class="pz-sz-mezo"><input type="text" inputmode="numeric" id="pzSzMin" value="${pzSz.min != null ? esc(pzFt(pzSz.min)) : ''}" placeholder="0" aria-label="Legalább">Ft</label>
                        <span class="pz-halvany">–</span>
                        <label class="pz-sz-mezo"><input type="text" inputmode="numeric" id="pzSzMax" value="${pzSz.max != null ? esc(pzFt(pzSz.max)) : ''}" placeholder="bármennyi" aria-label="Legfeljebb">Ft</label>
                        <button type="button" class="pz-chip${pzSz.ism ? ' on' : ''}" id="pzSzIsm" aria-pressed="${pzSz.ism}">${pzSvg('ismetles')} Csak ismétlődő</button>
                        <button type="button" class="pz-chip${pzSz.rf === 'fix' ? ' on' : ''}" data-pzszrf="fix" aria-pressed="${pzSz.rf === 'fix'}">Fix</button>
                        <button type="button" class="pz-chip${pzSz.rf === 'elofiz' ? ' on' : ''}" data-pzszrf="elofiz" aria-pressed="${pzSz.rf === 'elofiz'}">Előfizetés</button>
                    </div>
                    <div class="pz-sz-sor"><span class="pz-sz-cim">Rendezés</span><div class="pz-seg2">${[['uj','Legújabb'],['regi','Legrégebbi'],['nagy','Legnagyobb'],['kicsi','Legkisebb']].map(([v,l]) =>
                        `<button type="button" data-pzszrend="${v}"${pzSz.rend===v?' class="on"':''}>${l}</button>`).join('')}</div></div>
                </div>` : ''}
                ${szDb && !puStoa() ? `<div class="pz-sz-aktiv">${pzKerHat !== 'ho' ? `<button type="button" class="pz-sz-cimke" data-pzkerhat="ho" title="Vissza a hónapra">${pzKerHat === 'ev' ? `${ev} egész éve` : 'Tól–ig'} ×</button>` : ''}${pzSz.kat.map(k => `<button type="button" class="pz-sz-cimke" data-pzszkat="${esc(k)}" title="Szűrő törlése">${esc(k)} ×</button>`).join('')}${pzSz.al.map(k => `<button type="button" class="pz-sz-cimke" data-pzszal="${esc(k)}" title="Szűrő törlése">${esc(k.split('|')[1] || k)} ×</button>`).join('')}${pzSz.nincsAl ? '<button type="button" class="pz-sz-cimke" data-pzsznincsal title="Szűrő törlése">Nincs alkategória ×</button>' : ''}${(pzSz.tg || []).map(k => `<button type="button" class="pz-sz-cimke" data-pzsztg="${esc(k)}" title="Szűrő törlése">#${esc(k)} ×</button>`).join('')}${pzSz.min != null || pzSz.max != null ? `<button type="button" class="pz-sz-cimke" id="pzSzOsszTorol">${pzSz.min != null ? pzFt(pzSz.min) : '0'} – ${pzSz.max != null ? pzFt(pzSz.max) : '∞'} Ft ×</button>` : ''}${pzSz.ism ? `<button type="button" class="pz-sz-cimke" id="pzSzIsm2">Csak ismétlődő ×</button>` : ''}${pzSzAktivDb() ? '<button type="button" class="link pz-sz-mind" id="pzSzMind">Összes szűrő törlése</button>' : ''}</div>` : ''}
                ${keres || pzKerEv ? `<div class="pz-ker-info"><b>${lista.length}</b> találat · ${esc(hatokor)}${szuro ? ' · ' + esc(szuro) : ''}
                    ${lista.length ? ` · kiadás <b class="pz-down">−${pzFt(ki)} Ft</b> · bevétel <b class="pz-up">+${pzFt(be)} Ft</b>` : ''}</div>` : ''}
            </div>
            <section class="card pz-feed">
                ${pzJelol ? `<div class="pz-tomeg" id="pzTomeg">${pzTomegSavHtml()}</div>` : ''}
                ${szuro && !puStoa() ? `<div class="pz-szuro">Csak: <b>${esc(szuro)}</b> <button type="button" class="pz-chip" data-pzntarca="">× Összes</button></div>` : ''}
                <div class="pz-feed-lista pz-nezet-${pzNezet}" id="pzFeedLista">
                ${!lista.length && !vegtelen ? `<div class="pz-ures">${keres ? 'Nincs a keresésnek megfelelő tétel.' : `${szuro ? 'Ebben a tárcában' : (pzKerHat === 'ev' ? 'Ebben az évben' : pzKerHat === 'idoszak' ? 'Ebben az időszakban' : 'Ebben a hónapban')} még nincs tétel.`}
                    ${!keres ? '<br><button type="button" class="link pz-ures-uj" data-pzuj>+ Új tétel felvétele</button>' : ''}</div>`
                  : pzNezet === 'tabla' ? tablaHtml() : pzAszt ? fkHtml() : feed}
                </div>
            </section>
        </div>
        ${pzAszt && pzNezet !== 'tabla' ? (pzJelol ? pzTomegPanelHtml(false) : pzReszletHtml()) : ''}
        <div class="pz-b-jobb"${pzAszt && pzNezet !== 'tabla' ? ' hidden' : ''}>
            <section class="card pz-sec"><h4 class="pz-sec-title">${esc(szuro || hatokor)}${keres ? '<span class="pz-sec-note">a találatokból</span>' : ''}</h4>
                <div class="pz-ossz">
                    <div><span>↓ Bevétel</span><b>${pzFt(be)} Ft</b></div><span class="sv"><i style="width:${Math.round(be/nagy*100)}%;background:${PZ_SOROZAT.bev}"></i></span>
                    <div><span>↑ Kiadás</span><b>${pzFt(ki)} Ft</b></div><span class="sv"><i style="width:${Math.round(ki/nagy*100)}%;background:${PZ_SOROZAT.ki}"></i></span>
                    <div class="egy"><span>${be - ki >= 0 ? '+ Maradt' : '− Hiány'}</span><b>${pzFt(Math.abs(be - ki))} Ft</b></div>
                </div>
            </section>
            <section class="card pz-sec"><h4 class="pz-sec-title">Következő fizetések</h4>
                ${kovetkezo.length ? `<div class="pz-rs">${kovetkezo.map(x => `
                    <div class="pz-fix pz-fix-lista">
                ${(pzNevLogo(x.n, 'pz-ikon') || pzIk(x.ik, x.c))}
                        <span class="n">${esc(x.n)}<em>${x.kesz ? 'rögzítve' : pzHatraSzo(x.h)}</em></span><b>${pzFt(x.o)} Ft</b></div>`).join('')}</div>`
                : `<div class="pz-ures">Nincs előfizetés vagy törlesztő.<br><a class="link" href="#" data-pzview="elofiz">Felvétel ↗</a></div>`}
            </section>
        </div>
    </div>`;
    pzMobHokGorget('pzMhok');
    pzNaploMagassag();
    if(gMarad){ const fl = document.getElementById('pzFeedLista'); if(fl) fl.scrollTop = gLista; if(Math.abs(window.scrollY - gAblak) > 1) window.scrollTo(0, gAblak);
        const rsz = document.querySelector('#pzNaplo .pz-reszlet'); if(rsz && gRsz) rsz.scrollTop = gRsz; }
    pzTovabbFigyel();
    pzHoAkt = '';
    document.getElementById('pzFeedLista')?.addEventListener('scroll', pzHoKovet, { passive:true });
    if(pzReszletId && !(pzRAuto && gMarad)) document.querySelector('#pzNaplo .pz-fk .sel')?.scrollIntoView({ block:'nearest' });
    requestAnimationFrame(pzHoKovet);
}
// Telefonon a teljes fejléc a lappal együtt elgörög; helyette egy egysoros sáv áll fent
// (egyenleg / cash-flow · keresés · szűrő). A lap tetején újra a teljes fejléc látszik.
function pzMiniFrissit(){
    const mini = document.getElementById('pzMini'), fej = document.querySelector('#pzNaplo .pz-kereso'); if(!mini || !fej) return;
    const kicsi = window.innerWidth <= 760;
    const on = kicsi && fej.getBoundingClientRect().bottom < (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sf-felul')) || 0) + 8;
    if(mini.classList.contains('on') !== on){ mini.classList.toggle('on', on); mini.setAttribute('aria-hidden', on ? 'false' : 'true'); }
    if(!kicsi) return;
    const b = document.querySelector('#pzNaplo .pz-mcf .bal b'), sz = document.querySelector('#pzNaplo .pz-mcf .bal span');
    const mb = mini.querySelector('.pz-mini-o b'), ms = mini.querySelector('.pz-mini-o span');
    if(b && mb && mb.textContent !== b.textContent) mb.textContent = b.textContent;
    if(sz && ms && ms.textContent !== sz.textContent) ms.textContent = sz.textContent;
}
document.addEventListener('click', e => {
    const g = e.target.closest('[data-pzmini]'); if(!g) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => { if(g.dataset.pzmini === 'ker') document.getElementById('pzKer')?.focus(); else document.getElementById('pzSzGomb')?.click(); }, 350);
});
// Melyik hónapnál jár a görgetés: az utolsó hónap-jelölő, ami már a fejléc alá ért.
let pzGorgOssz = {}, pzHoAkt = '', pzNapEgyl = {};
// görgetéskor képkockánként legfeljebb egyszer mérünk (a sok getBoundingClientRect akadást okozott)
let pzHoKovetVar = 0;
function pzHoKovetUtem(){ if(!pzHoKovetVar) pzHoKovetVar = requestAnimationFrame(() => { pzHoKovetVar = 0; pzHoKovetMost(); }); }
function pzHoKovet(){ pzHoKovetUtem(); }
function pzHoKovetMost(){
    if(pzView !== 'naplo') return;
    if(!document.querySelector('#pzNaplo [data-pzhojel]')){ pzMiniFrissit(); return; }
    const fej = document.querySelector('#pzNaplo .pz-kereso'), mini = document.getElementById('pzMini');
    const hatar = Math.max(fej ? fej.getBoundingClientRect().bottom : 0, mini && mini.classList.contains('on') ? mini.getBoundingClientRect().bottom : 0) + 8;
    let m = pzTHo;
    const jel = document.querySelectorAll('#pzNaplo [data-pzhojel]');
    for(let lo = 0, hi = jel.length - 1; lo <= hi;){ const k = (lo + hi) >> 1; if(jel[k].getBoundingClientRect().top <= hatar){ m = jel[k].dataset.pzhojel; lo = k + 1; } else hi = k - 1; }
    // ha a lista már a fejléc alá görgött: a legfelső látható nap végi egyenleg
    const napok = document.querySelectorAll('#pzNaplo .pz-nap-sorok[data-pznap]');
    let nap = '';
    if(napok.length && napok[0].getBoundingClientRect().top < hatar){
        let x = null; for(let lo = 0, hi = napok.length - 1; lo <= hi;){ const k = (lo + hi) >> 1; if(napok[k].getBoundingClientRect().bottom > hatar){ x = napok[k]; hi = k - 1; } else lo = k + 1; }
        if(x) nap = x.dataset.pznap; }
    if(nap && pzNapEgyl[nap] == null) nap = '';
    if(m + '|' + nap === pzHoAkt){ pzMiniFrissit(); return; }
    pzHoAkt = m + '|' + nap;
    const o = pzGorgOssz[m]; if(!o) return;
    const b = document.querySelector('#pzNaplo .pz-mcf .bal b'), sz = document.querySelector('#pzNaplo .pz-mcf .bal span');
    const n = nap ? pzNapEgyl[nap] : o.be - o.ki;
    if(b){ b.textContent = `${n < 0 ? '−' : ''}${pzFt(Math.abs(n))} Ft`; b.classList.toggle('neg', n < 0); }
    if(sz){ const x = nap ? new Date(nap + 'T12:00:00') : null;
        sz.textContent = nap ? `Egyenleg · ${PZ_MONTHS[x.getMonth()].toLowerCase()} ${x.getDate()}. végén${pzNTarcaId() ? ' · ' + ((pzTarcaOf(pzNTarcaId()) || {}).n || '') : ''}`
            : 'Cash-flow · ' + (m === pzMaHo() ? 'Ez a hónap' : pzHoNevKis(m)); }
    const pb = document.querySelector('#pzNaplo .pz-mcf-p.be'), pk = document.querySelector('#pzNaplo .pz-mcf-p.ki');
    if(pb) pb.innerHTML = `<i>+</i>${pzFt(o.be)} Ft`;
    if(pk) pk.innerHTML = `<i>−</i>${pzFt(o.ki)} Ft`;
    const hs = document.getElementById('pzMhok');
    if(hs){ hs.querySelectorAll('[data-pzmho]').forEach(x => { const on = x.dataset.pzmho === m; x.classList.toggle('on', on); on ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); });
        pzMobHokGorget(hs); }
    pzMiniFrissit();
}
window.addEventListener('scroll', pzHoKovet, { passive:true });
function pzTovabbFigyel(){
    if(pzTovabbIO){ pzTovabbIO.disconnect(); pzTovabbIO = null; }
    const el = document.getElementById('pzTovabb'); if(!el || !window.IntersectionObserver) return;
    pzTovabbIO = new IntersectionObserver(async es => {
        if(!es.some(e => e.isIntersecting) || pzTovabbFut) return;
        pzTovabbFut = true;
        const fl = document.getElementById('pzFeedLista'), st = fl ? fl.scrollTop : 0, y = window.scrollY;
        pzTovabb++;
        try { await renderPzNaplo(); } finally { pzTovabbFut = false; }
        const fl2 = document.getElementById('pzFeedLista'); if(fl2) fl2.scrollTop = st;
        window.scrollTo(0, y);
    }, { rootMargin: '300px 0px' });
    pzTovabbIO.observe(el);
}
// Csak a lista görög: a lista annyi magas, hogy az oldal alja a képernyő aljára
// essen – így az oldal maga nem görög, a fejléc, a kereső és a sávok a helyükön
// maradnak. Telefonon (egymás alatti elrendezés) a megszokott oldal-görgetés marad.
function pzNaploMagassag(){
    const lista = document.getElementById('pzFeedLista');
    const oldalsok = document.querySelectorAll('#pzNaplo .pz-b-bal, #pzNaplo .pz-b-jobb');
    const wrap = document.querySelector('#page-penzugyek .page-wrap');
    if(!lista){ if(wrap) wrap.style.paddingBottom = ''; return; }
    if(window.innerWidth <= 760 || pzView !== 'naplo'){
        lista.style.height = ''; oldalsok.forEach(x => { x.style.maxHeight = ''; }); if(wrap) wrap.style.paddingBottom = ''; return;
    }
    // Az oldal alsó helye (a lebegő gombnak) itt nem kell: a lista a képernyő aljáig ér, az oldal nem görög.
    if(wrap) wrap.style.paddingBottom = '0px';
    const alja = document.body.classList.contains('pz-sb-aktiv') ? pzAlja() : 22;   // almenüvel: a főmenü aljával egy vonalban
    const teteje = lista.getBoundingClientRect().top + window.scrollY;
    let mag = Math.max(320, window.innerHeight - teteje - alja);
    lista.style.height = mag + 'px';
    // Ami a lista alatt még van (a kártya alsó része), azt is levonjuk: a kártya
    // alja essen pontosan a képernyő aljára (az oldal egyéb alsó margója nem számít,
    // különben a lista feleslegesen rövidebb lenne, és nem érne le a képernyő végére).
    const kartya = lista.closest('.pz-feed') || lista;
    const tul = kartya.getBoundingClientRect().bottom - (window.innerHeight - alja);
    if(tul > 0 && mag > 320){ mag = Math.max(320, mag - tul); lista.style.height = mag + 'px'; }
    oldalsok.forEach(x => { const t = x.getBoundingClientRect().top + window.scrollY; x.style.maxHeight = Math.max(260, teteje + mag - t) + 'px'; });
}
{ let ido = null; window.addEventListener('resize', () => { clearTimeout(ido); ido = setTimeout(pzNaploMagassag, 120); }); }

/* ---- TÖMEGES SZERKESZTÉS ----
   Kijelölő módban a sorra kattintás kijelöl (nem nyit ablakot). A kijelölt
   tételek az oldalsó csoportos panelben (telefonon alsó lapon) szerkeszthetők
   egyszerre, vagy törölhetők. A tételek több hónapból is jöhetnek (év / időszak nézet):
   hónaponként mentünk, és a Tervező is hónaponként frissül. */
function pzTetelKeres(id){
    for(const [ho, l] of Object.entries(pzTranz)){ const t = (l || []).find(x => x.id === id); if(t) return { ho, t }; }
    return null;
}
const pzJeloltTetelek = () => [...pzJelolt].map(pzTetelKeres).filter(Boolean);
function pzTomegSavHtml(){
    const db = pzJelolt.size, mind = pzLathatoIdk.length && pzLathatoIdk.every(id => pzJelolt.has(id));
    return `<b id="pzJDb">${db} kijelölve</b>
        <button type="button" class="link" id="pzJMind">${mind ? 'Kijelölés törlése' : `Mind kijelölése (${pzLathatoIdk.length})`}</button>
        <span class="jobb">
            ${pzTpOldalt() ? '' : `<button type="button" class="btn" id="pzJSzerk"${db ? '' : ' disabled'}>Szerkesztés</button>`}
            <button type="button" class="btn primary pz-a-kesz" id="pzJKesz">Kész</button>
        </span>`;
}
function pzTomegFrissit(){ const sav = document.getElementById('pzTomeg'); if(sav) sav.innerHTML = pzTomegSavHtml(); pzTpRajz(); }
// ---- Csoportos szerkesztő panel: a kijelölt tételek közös szerkesztése az oldalsó panelben
// (telefonon és táblázat nézetben ugyanez alulról felcsúszó lapon). Csak a módosított mezők íródnak át.
let pzTp = {}, pzTpVissza = null;
const pzTpOldalt = () => window.innerWidth > 760 && pzNezet !== 'tabla';
function pzTpUres(){ pzTp = { tgAdd: [], tgDel: [] }; }
pzTpUres();
function pzTomegPanelHtml(lap){
    const tt = pzJeloltTetelek(), db = tt.length, nem = tt.filter(x => x.t.t !== 'atu');
    const fej = (cim, al) => `<div class="pz-r-fej"><span class="pz-tp-db">${db}</span><div class="pz-r-cim"><b>${cim}</b><span>${al}</span></div>
        <button type="button" class="pz-r-x" data-tpzar title="${lap ? 'Bezárás' : 'Kijelölés vége'}" aria-label="Bezárás">×</button></div>`;
    const vissza = pzTpVissza ? `<div class="pz-tp-vissza">${pzTpVissza.db} tétel módosítva <button type="button" data-tpvissza>Visszavonás</button></div>` : '';
    if(!db) return `<aside class="card pz-reszlet pz-tp${lap ? ' pz-tp-lap' : ''}" aria-label="Csoportos szerkesztés">${fej('Csoportos szerkesztés', 'Jelölj ki tételeket a listában')}${vissza}
        <p class="pz-sec-note">Koppints a tételekre a listában: a kijelöltek kategóriáját, tárcáját, címkéit egyszerre állíthatod itt.</p></aside>`;
    const egyfele = f => { const l = [...new Set(tt.map(x => f(x.t) || ''))]; return l.length === 1 ? { v: l[0], n: 1 } : { v: null, n: l.length }; };
    const ds = tt.map(x => String(x.t.d)).sort(), dn = d => { const x = new Date(d + 'T12:00:00'); return `${x.getFullYear()}. ${(PZ_MONTHS[x.getMonth()] || '').slice(0, 3).toLowerCase()}. ${x.getDate()}.`; };
    const nev = egyfele(t => pzNevTiszta(t.m || '')), ossz = tt.reduce((a, x) => a + (x.t.t === 'bev' ? 1 : x.t.t === 'atu' ? 0 : -1) * (x.t.o || 0), 0);
    const tarcaK = egyfele(t => t.p), tw = pzTorzsGet().penztarca, twNev = id => { const w = tw.find(x => x.id === id); return w ? w.n : 'nincs'; };
    const tipusok = new Set(nem.map(x => x.t.t === 'bev' ? 'bev' : 'ki')), tipus = tipusok.size === 1 ? [...tipusok][0] : '';
    const katK = egyfele(t => t.k), alK = egyfele(t => t.a);
    const opt = (l, v) => l.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('');
    const valt = v => v !== undefined, cls = k => valt(pzTp[k]) ? ' class="pz-tp-v"' : '';
    const marad = (k, n) => k.v !== null ? `${k.v ? n(k.v) : 'nincs'} – változatlan` : `vegyes (${k.n} féle) – változatlan`;
    const aktK = valt(pzTp.k) ? pzTp.k : katK.v, alok = tipus && aktK ? (pzAlkat(tipus, aktK) || []) : [];
    const tgL = [...new Set(tt.flatMap(x => pzTg(x.t)))];
    const kapcs = (k, ik, cim, f) => { const be = nem.filter(x => f(x.t)).length, eff = valt(pzTp[k]) ? pzTp[k] : be === nem.length && be > 0;
        const al = valt(pzTp[k]) ? (pzTp[k] ? `→ mind a ${nem.length} tételnél bekapcsolva` : `→ mind a ${nem.length} tételnél kikapcsolva`) : be === 0 ? 'változatlan (egyiknél sincs bekapcsolva)' : be === nem.length ? 'változatlan (mindegyiknél be van kapcsolva)' : `vegyes – ${be} tételnél be van kapcsolva`;
        return `<label class="pz-r-kap${valt(pzTp[k]) ? ' pz-tp-vk' : ''}">${ik}<span>${cim}<em>${al}</em></span><input type="checkbox" class="pz-kapcsolo" data-tpkap="${k}"${eff ? ' checked' : ''}></label>`; };
    const vanValt = ['k', 'a', 'p', 'kh', 'elo'].some(k => valt(pzTp[k])) || (pzTp.m || '').trim() || pzTp.tgAdd.length || pzTp.tgDel.length;
    return `<aside class="card pz-reszlet pz-tp${lap ? ' pz-tp-lap' : ''}" aria-label="Csoportos szerkesztés">
        ${fej(`${db} tétel szerkesztése`, esc(`${dn(ds[0])}${ds[0] !== ds[db - 1] ? ' – ' + dn(ds[db - 1]) : ''}${nev.v ? ' · mind ' + nev.v : ''}`))}${vissza}
        <div class="pz-tp-ossz"><div><small>Összesen</small><b>${ossz < 0 ? '−' : ossz > 0 ? '+' : ''}${pzFt(Math.abs(ossz))} Ft</b></div><div><small>Átlag</small><b>${pzFt(Math.round(Math.abs(ossz) / db))} Ft</b></div>
            <div><small>Tárca</small><b>${esc(tarcaK.v !== null ? twNev(tarcaK.v) : 'vegyes')}</b></div></div>
        <div class="pz-r-mezok">
            ${!nem.length ? '' : tipus ? `<label>Kategória</label><select data-tp="k"${cls('k')}><option value="__">${esc(marad(katK, v => v))}</option>${opt(pzLista(tipus).map(k => [k.n, k.n]), pzTp.k)}</select>
            <label>Alkategória</label><select data-tp="a"${cls('a')}${alok.length ? '' : ' disabled'}><option value="__">${esc(valt(pzTp.k) ? 'ahol nem illik: nincs' : marad(alK, v => v))}</option><option value=""${pzTp.a === '' ? ' selected' : ''}>— nincs —</option>${opt(alok.map(a => [a, a]), pzTp.a)}</select>`
                : `<label>Kategória</label><div class="pz-r-ert pz-halvany">Kiadás és bevétel vegyesen – szűkíts típusra</div>`}
            ${nem.length ? `<label>Tárca</label><select data-tp="p"${cls('p')}><option value="__">${esc(marad(tarcaK, twNev))}</option><option value=""${pzTp.p === '' ? ' selected' : ''}>— nincs —</option>${opt(tw.map(w => [w.id, w.n]), pzTp.p)}</select>` : ''}
            <label>Megnevezés</label><input type="text" data-tp="m" value="${esc(pzTp.m || '')}" maxlength="120" placeholder="${esc(nev.v !== null ? (nev.v || '—') + ' – változatlan' : `vegyes (${nev.n} féle) – változatlan`)}"${(pzTp.m || '').trim() ? ' class="pz-tp-v"' : ''}>
            <label>Címke</label><div class="pz-tp-tg">${tgL.map(n => `<button type="button" class="pz-tg pz-tp-tgc${pzTp.tgDel.some(x => pzNorm(x) === pzNorm(n)) ? ' del' : ''}" data-tptgdel="${esc(n)}" title="Levétel mindegyikről">${esc(n)} ×</button>`).join('')}
                ${pzTp.tgAdd.map(n => `<button type="button" class="pz-tg pz-tp-tgc add" data-tptgadd="${esc(n)}" title="Mégse">${esc(n)} ×</button>`).join('')}
                <input type="text" class="pz-tp-tgi" data-tptgi placeholder="+ címke" maxlength="40" list="pzTpTgL" aria-label="Új címke mindegyikre"><datalist id="pzTpTgL">${pzCimkeLista().map(x => `<option value="${esc(x.n)}">`).join('')}</datalist></div>
        </div>
        ${nem.length ? `<div class="pz-r-kapcsok">${kapcs('kh', `<i class="pz-uj-ik szurke">${pzKhIk}</i>`, 'Kihagyás a kimutatásokból', t => t.kh)}
            ${tipus === 'ki' ? kapcs('elo', `<i class="pz-uj-ik piros">${pzSvg('ismetles')}</i>`, 'Havonta ismétlődik', t => t.elo || String(t.id || '').startsWith('fix_elofiz_')) : ''}</div>` : ''}
        <p class="pz-tp-megj">Csak a módosított mezők (kék keret) íródnak át mind a ${db} tételen, a többi tételenként megmarad. Az alkalmazás visszavonható.</p>
        <div class="pz-tp-gombok"><button type="button" class="pz-chip pz-r-torol" data-tptorol>${db} tétel törlése</button>
            <button type="button" class="btn primary" data-tpment${vanValt ? '' : ' disabled'}>Alkalmazás ${db} tételre</button></div>
    </aside>`;
}
function pzTpRajz(){
    document.querySelectorAll('.pz-tp').forEach(el => {
        const lap = el.classList.contains('pz-tp-lap'), f = document.activeElement, fk = f && el.contains(f) ? (f.dataset.tp || (f.matches('[data-tptgi]') ? 'tgi' : '')) : '';
        const tmp = document.createElement('div'); tmp.innerHTML = pzTomegPanelHtml(lap); const uj = tmp.firstElementChild;
        uj.scrollTop = el.scrollTop; el.replaceWith(uj); uj.scrollTop = el.scrollTop;
        if(fk){ const i = uj.querySelector(fk === 'tgi' ? '[data-tptgi]' : `[data-tp="${fk}"]`); if(i){ i.focus(); if(i.setSelectionRange && i.type === 'text') i.setSelectionRange(i.value.length, i.value.length); } }
    });
}
function pzTpLap(){
    const ov = document.createElement('div'); ov.className = 'modal-overlay pz-tp-ov';
    ov.innerHTML = `<div class="modal pz-modal pz-tp-modal">${pzTomegPanelHtml(true)}</div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
}
function pzTpAlkalmaz(){
    const tt = pzJeloltTetelek(); if(!tt.length) return;
    const d = pzTp, valt = v => v !== undefined, hok = [...new Set(tt.map(x => x.ho))];
    const torzs = pzTorzsGet();
    pzTpVissza = { db: tt.length, hok: Object.fromEntries(hok.map(h => [h, JSON.parse(JSON.stringify(pzTranz[h] || []))])),
        tw: JSON.parse(JSON.stringify(torzs.penztarca)), elofiz: JSON.parse(JSON.stringify(torzs.elofiz)) };
    let torzsValt = false; const m = (d.m || '').trim();
    for(const { t } of tt){
        const atu = t.t === 'atu';
        if(!atu){
            if(valt(d.k)){ t.k = d.k; if(!valt(d.a) && !(pzAlkat(t.t === 'bev' ? 'bev' : 'ki', d.k) || []).includes(t.a)) t.a = ''; }
            if(valt(d.a)) t.a = d.a;
            if(valt(d.k) || valt(d.a)) pzSzabalyTanul(t, true);
            if(valt(d.p)){ torzsValt = pzTarcaHat(t, -1) || torzsValt; if(d.p) t.p = d.p; else delete t.p; torzsValt = pzTarcaHat(t, 1) || torzsValt; }
            if(valt(d.kh)){ if(d.kh) t.kh = true; else delete t.kh; }
            if(valt(d.elo) && t.t === 'ki'){
                if(d.elo){ if(!t.elo) torzsValt = pzEloKot(t) || torzsValt; }
                else { delete t.elo; if(String(t.id).startsWith('fix_elofiz_')) t.id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
            }
        }
        if(m) t.m = m;
        if(d.tgAdd.length || d.tgDel.length){
            const ki = new Set([...d.tgDel, ...d.tgAdd].map(pzNorm)), l = pzTg(t).filter(n => !ki.has(pzNorm(n))).concat(d.tgAdd);
            if(l.length) t.tg = l; else delete t.tg;
        }
    }
    if(d.tgAdd.length) pzCimkeJegyez(tt.map(x => x.t));
    pzTpUres();
    pzTomegMent(hok, torzsValt);
}
function pzTpVisszavon(){
    const v = pzTpVissza; if(!v) return;
    const torzs = pzTorzsGet();
    for(const [h, l] of Object.entries(v.hok)) pzTranz[h] = l;
    torzs.penztarca = v.tw; torzs.elofiz = v.elofiz;
    pzTpVissza = null;
    pzTomegMent(Object.keys(v.hok), true);
}
document.addEventListener('click', e => {
    const p = e.target.closest('.pz-tp'); if(!p) return;
    const lap = p.classList.contains('pz-tp-lap');
    if(e.target.closest('[data-tpzar]')){ if(lap) p.closest('.modal-overlay')?.remove(); else { pzJelol = false; pzJelolt.clear(); pzTpUres(); pzTpVissza = null; renderPzNaplo(); } return; }
    if(e.target.closest('[data-tpment]')){ pzTpAlkalmaz(); if(lap) setTimeout(pzTpRajz); return; }
    if(e.target.closest('[data-tpvissza]')){ pzTpVisszavon(); if(lap) setTimeout(pzTpRajz); return; }
    if(e.target.closest('[data-tptorol]')){ const db = pzJelolt.size; pzTomegTorol(); if(pzJelolt.size !== db){ pzTpVissza = null; if(lap) p.closest('.modal-overlay')?.remove(); } return; }
    const td = e.target.closest('[data-tptgdel]');
    if(td){ const n = td.dataset.tptgdel; pzTp.tgDel = pzTp.tgDel.some(x => pzNorm(x) === pzNorm(n)) ? pzTp.tgDel.filter(x => pzNorm(x) !== pzNorm(n)) : [...pzTp.tgDel, n]; pzTpRajz(); return; }
    const ta = e.target.closest('[data-tptgadd]');
    if(ta){ pzTp.tgAdd = pzTp.tgAdd.filter(x => x !== ta.dataset.tptgadd); pzTpRajz(); return; }
});
document.addEventListener('change', e => {
    if(!e.target.closest('.pz-tp')) return;
    const k = e.target.dataset.tp;
    if(k === 'k' || k === 'a' || k === 'p'){ const v = e.target.value; if(v === '__') delete pzTp[k]; else pzTp[k] = v; if(k === 'k') delete pzTp.a; pzTpRajz(); return; }
    const kp = e.target.dataset.tpkap; if(kp){ pzTp[kp] = e.target.checked; pzTpRajz(); return; }
    if(e.target.matches('[data-tptgi]') && e.target.value.trim()){ const n = pzCimkeNev(e.target.value); if(n && !pzTp.tgAdd.some(x => pzNorm(x) === pzNorm(n))) pzTp.tgAdd.push(n); e.target.value = ''; pzTpRajz(); }
});
document.addEventListener('input', e => {
    if(!e.target.closest('.pz-tp') || e.target.dataset.tp !== 'm') return;
    pzTp.m = e.target.value; e.target.classList.toggle('pz-tp-v', !!pzTp.m.trim());
    const b = e.target.closest('.pz-tp').querySelector('[data-tpment]');
    if(b) b.disabled = !(['k', 'a', 'p', 'kh', 'elo'].some(x => pzTp[x] !== undefined) || pzTp.m.trim() || pzTp.tgAdd.length || pzTp.tgDel.length);
});
document.addEventListener('keydown', e => {
    if(e.key === 'Enter' && e.target.matches('.pz-tp [data-tptgi]')){ e.preventDefault(); e.target.blur(); const i = document.querySelector('.pz-tp [data-tptgi]'); if(i) i.focus(); }
});
function pzTomegMent(hok, torzsValt){
    [...new Set(hok)].forEach(h => { pzSaveTranz(h); pzSyncTervezo(h); });
    if(torzsValt) pzSaveTorzs();
    renderPzNaplo();
}
function pzTomegTorol(){
    const tt = pzJeloltTetelek();
    if(!tt.length) return;
    const ossz = tt.reduce((s, x) => s + (x.t.o || 0), 0);
    if(!confirm(`Biztosan törlöd a kijelölt ${tt.length} tételt (összesen ${pzFt(ossz)} Ft)?\n\nA tárcák egyenlege visszaáll, a Tervező frissül.`)) return;
    let torzsValt = false; const hok = [];
    for(const { ho, t } of tt){
        torzsValt = pzTarcaHat(t, -1) || torzsValt;
        pzTranz[ho] = (pzTranz[ho] || []).filter(x => x.id !== t.id);
        hok.push(ho);
    }
    pzJelolt.clear();
    pzTomegMent(hok, torzsValt);
}

/* ---- KERETEK SZERKESZTŐJE ----
   Az elmúlt 3 hónap átlaga mellé kerül, hogy reális keretet lehessen adni,
   ne hasraütéseset. */
// Stoa: Keretek szerkesztése – összkeret fejléc, kategóriánként csúszka (1000 Ft lépés), az előző havi tény referenciaként
async function pzStKeretek(){
    await pzLoadKat();
    const elozo = pzHoLep(pzMaHo(), -1), hok = [1, 2, 3].map(d => pzHoLep(pzMaHo(), -d));
    await Promise.all(hok.map(h => pzLoadTranz(h))).catch(() => null);
    const tenyOf = (h, n) => (pzTranz[h] || []).filter(t => pzKi(t) && (t.k || 'Egyéb') === n).reduce((s, t) => s + (t.o || 0), 0);
    const katok = pzLista('ki');
    const ert = katok.map(k => k.k || 0);
    const ref = katok.map(k => tenyOf(elozo, k.n));
    const atl = katok.map(k => Math.round(hok.reduce((s, h) => s + tenyOf(h, k.n), 0) / 3));
    const max = katok.map((k, i) => Math.max(50000, Math.ceil(Math.max((k.k || 0) * 2, ref[i] * 1.5, atl[i] * 2) / 10000) * 10000));
    const hoNev = PZ_MONTHS[+elozo.slice(5, 7) - 1].toLowerCase();
    const osszRef = ref.reduce((a, b) => a + b, 0);
    const sor = i => { const k = katok[i], v = ert[i], r = ref[i], tul = v > 0 && r > v;
        return `<div class="st-kk" data-i="${i}"><div class="f">${pzIk(k.i, k.c)}<b>${esc(k.n)}</b><span class="v">${v ? pzFt(v) + ' Ft' : 'nincs keret'}</span></div>
            <input type="range" min="0" max="${max[i]}" step="1000" value="${v}" data-pzstkk="${i}" aria-label="${esc(k.n)} havi kerete">
            <span class="r${tul ? ' tul' : ''}">${hoNev}ban ${pzFt(r)} Ft${tul ? ` · ${pzFt(r - v)} Ft-tal több a keretnél` : ''}${atl[i] ? ` · 3 havi átlag ${pzFt(atl[i])} Ft` : ''}</span></div>`; };
    const fej = () => `<span class="c">Havi keret összesen</span><b>${pzFt(ert.reduce((a, b) => a + b, 0))} Ft</b><span class="s">${hoNev}ban ${pzFt(osszRef)} Ft volt a kiadás</span>`;
    const p = stPanel('Havi keretek', `<div class="st-kk-fej" id="pzStKkFej">${fej()}</div>
        <section class="st-pz-kartya pad st-kk-l">${katok.map((_, i) => sor(i)).join('')}</section>
        <div class="st-ef-g"><button type="button" data-pzstkkatl>Átlagok az üresekbe</button><button type="button" class="p" data-pzstkkment>Mentés</button></div>
        <button type="button" class="st-kk-regi" data-pzstkkregi>Pontos összegek beírása (régi űrlap) ›</button>`);
    p.addEventListener('input', e => {
        const r = e.target.closest('[data-pzstkk]'); if(!r) return;
        const i = +r.dataset.pzstkk; ert[i] = +r.value;
        const d = r.closest('.st-kk'), t = document.createElement('div'); t.innerHTML = sor(i);
        d.querySelector('.v').textContent = t.querySelector('.v').textContent;
        const rr = d.querySelector('.r'), ur = t.querySelector('.r'); rr.className = ur.className; rr.textContent = ur.textContent;
        p.querySelector('#pzStKkFej').innerHTML = fej();
    });
    p.addEventListener('click', e => {
        if(e.target.closest('[data-pzstkkatl]')){ katok.forEach((_, i) => { if(!ert[i] && atl[i]) ert[i] = Math.round(atl[i] / 1000) * 1000; });
            p.querySelector('.st-kk-l').innerHTML = katok.map((_, i) => sor(i)).join(''); p.querySelector('#pzStKkFej').innerHTML = fej(); return; }
        if(e.target.closest('[data-pzstkkregi]')){ stPanelZar(); pzKeretModal(true); return; }
        if(e.target.closest('[data-pzstkkment]')){
            katok.forEach((k0, i) => { const k = pzKatOf('ki', k0.n) || k0; if(ert[i] > 0) k.k = ert[i]; else delete k.k; });
            pzSaveKat(); stPanelZar(); pzFrissit(); if(typeof stoaToast === 'function') stoaToast('Havi keretek elmentve');
        }
    });
}
async function pzKeretModal(regi){
    if(!regi && window.stoaAktiv && window.stoaAktiv()){ document.querySelectorAll('.modal-overlay').forEach(x => { if(x.getClientRects().length) x.remove(); }); pzView = 'honap'; pzAEdit = false; return renderPzView(); }
    await pzLoadKat();
    const hok = [1,2,3].map(d => pzHoLep(pzMaHo(), -d));
    await Promise.all(hok.map(h => pzLoadTranz(h)));
    const atlag = n => Math.round(hok.reduce((s,h) =>
        s + (pzTranz[h] || []).filter(t => pzKi(t) && t.k === n).reduce((a,t) => a + (t.o || 0), 0), 0) / 3);
    const katok = pzLista('ki');
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:600px;">
        <div class="modal-head"><h3>Havi keretek</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body">
            <p class="pz-sec-note" style="margin:0 0 12px;">Mennyit szánsz egy hónapban az egyes kategóriákra. Az üresen hagyott kategóriának nincs kerete. A keretek összege lesz a Tervező havi költség-terve is, ahol nem írtál be mást.</p>
            <div class="pz-kr-szink" id="pzKrSzink">Szinkron ellenőrzése…</div>
            <div class="pz-kr-lista">${katok.map((k, i) => { const a = atlag(k.n); return `
                <div class="pz-kr">
                    ${pzIk(k.i, k.c)}
                    <span class="n">${esc(k.n)}<em>${a ? `3 havi átlag: <button type="button" class="pz-kr-atl" data-pzatl="${i}" data-v="${a}" title="Beírja az átlagot">${pzFt(a)} Ft</button>` : 'nincs korábbi adat'}</em></span>
                    <label class="pz-kr-inp"><input type="text" inputmode="numeric" data-pzkr="${i}" value="${k.k ? esc(pzFt(k.k)) : ''}" placeholder="—" aria-label="${esc(k.n)} havi kerete"><span>Ft</span></label>
                </div>`; }).join('')}</div>
        </div>
        <div class="modal-foot">
            <span class="pz-kr-ossz" id="pzKrOssz"></span>
            <button class="btn" id="pzKrAtl" title="Az üresen hagyott kategóriákba beírja a 3 havi átlagot">Átlagok az üresekbe</button>
            <button class="btn" data-pzx>Mégse</button>
            <button class="btn primary" id="pzKrMent" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button>
        </div>
    </div>`;
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    const szinkRajz = async () => {
        const el = ov.querySelector('#pzKrSzink'); if(!el) return;
        const x = await pzKatSzinkronInfo();
        const egyezik = !x.hiba && x.szerverVan && x.szerverDb === x.helyiDb;
        el.className = 'pz-kr-szink ' + (x.hiba ? 'hiba' : egyezik ? 'ok' : 'elter');
        el.innerHTML = x.hiba ? `<b>A szerver nem olvasható:</b> ${esc(x.hiba)}<br>Ezen az eszközön ${x.helyiDb} keret van.`
            : `<b>${egyezik ? '✓ Szinkronban' : 'Eltérés!'}</b> Szerveren: ${x.szerverVan ? `${x.szerverDb} keret (${x.szerverKat} kategória, mentve ${esc(x.szerverIdo)})` : 'nincs mentett katalógus'} · Ezen az eszközön: ${x.helyiDb} keret (${x.helyiKat} kategória)
               ${egyezik ? '' : `<span class="g"><button type="button" class="btn" data-pzszfel>Ennek az eszköznek a keretei → szerver</button>${x.szerverVan ? '<button type="button" class="btn" data-pzszle>Szerver → erre az eszközre</button>' : ''}</span>`}`;
    };
    szinkRajz();
    ov.addEventListener('click', async e => {
        if(e.target.closest('[data-pzszfel]')){
            if(!confirm('Ennek az eszköznek a kategóriái és keretei felülírják a szerveren lévőket. Mehet?')) return;
            await pzSaveKat();
            szinkRajz(); pzFrissit(); return;
        }
        if(e.target.closest('[data-pzszle]')){
            pzKat = null; store.save(pzTKey() + '_kat', null);
            await pzLoadKat(); zar(); pzFrissit(); pzKeretModal(); return;
        }
    });
    const osszeg = () => { ov.querySelector('#pzKrOssz').innerHTML = `Összesen: <b>${pzFt([...ov.querySelectorAll('[data-pzkr]')].reduce((s,x) => s + (pzNum(x.value) || 0), 0))} Ft</b> / hó`; };
    osszeg();
    ov.addEventListener('input', osszeg);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        const a = e.target.closest('[data-pzatl]');
        if(a){ ov.querySelector(`[data-pzkr="${a.dataset.pzatl}"]`).value = pzFt(+a.dataset.v); osszeg(); return; }
        if(e.target.closest('#pzKrAtl')){
            ov.querySelectorAll('[data-pzatl]').forEach(b => { const inp = ov.querySelector(`[data-pzkr="${b.dataset.pzatl}"]`); if(!pzNum(inp.value)) inp.value = pzFt(+b.dataset.v); });
            osszeg(); return;
        }
    });
    ov.querySelector('#pzKrMent').addEventListener('click', () => {
        ov.querySelectorAll('[data-pzkr]').forEach(inp => {
            const k = pzKatOf('ki', katok[+inp.dataset.pzkr].n) || katok[+inp.dataset.pzkr], v = pzNum(inp.value);
            if(v && v > 0) k.k = Math.round(v); else delete k.k;
        });
        pzSaveKat(); zar(); pzFrissit();
    });
    setTimeout(() => { const i = ov.querySelector('[data-pzkr]'); if(i && pzFinom()) i.focus(); }, 30);
}


// Egy fül – egy panel. A négy nyilvántartás ugyanazt a #pzTorzs panelt
// használja, mert egy motor rajzolja mindet.
// A saját fület kapott (használt) nyilvántartás fölött nincs választósor; a
// "Továbbiak" alatt a még üresek közül lehet választani.
const pzNyilvSegHtml = () => {
    const hasz = pzHasznaltNyilv();
    if(hasz.includes(pzNyilv) || puStoa()) return '';
    const l = hasz.length ? PZ_NYILV.filter(([k]) => !hasz.includes(k)) : PZ_NYILV;
    return `<div class="pz-seg2 pz-nyilvseg" role="tablist">${l.map(([k,c]) =>
        `<button type="button" data-pznyilv="${k}"${k===pzNyilv?' class="on"':''}>${c}</button>`).join('')}</div>`;
};

// A Tervező tény-számai a naplóból jönnek, de csak a szerkesztett hónap számolódik újra. A Tervező megnyitásakor
// az év eddigi hónapjait újraszámoljuk (pl. hogy a „kihagyva a kimutatásokból” tételek se számítsanak bele).
let pzTervSyncKulcs = '';
function pzTervSyncEv(ev){
    const k = ev + '|' + pzUid(); if(pzTervSyncKulcs === k || pzAdatAllapot !== 'ok') return; pzTervSyncKulcs = k;
    const ma = pzMaHo(), hok = Array.from({ length:12 }, (_, i) => `${ev}-${String(i + 1).padStart(2, '0')}`).filter(h => h <= ma);
    Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null))).then(() => {
        const elotte = JSON.stringify(pzData.months[String(ev)] || []);
        // csak a naplóból töltött hónapok – a kézzel beírt tény-számokat nem írjuk felül
        for(const h of hok) if(!pzTranzNemFriss(h) && pzMonths(ev)[+h.slice(5) - 1].naplo) pzSyncTervezo(h);
        if(JSON.stringify(pzData.months[String(ev)] || []) !== elotte && pzView === 'terv') renderPenzugyek();
    });
}
function renderPzView(){
    const panel = { honap:'pzHonap', naplo:'pzNaplo', attek:'pzAttek', terv:'pzTerv', nyilv:'pzTorzs', beall:'pzBeall', partner:'pzPartner', kimut:'pzKimut' };
    if(!panel[pzView]) pzView = 'attek';
    if(pzView !== 'terv') pzTervSyncKulcs = '';   // a Tervező minden megnyitásakor újraszámolunk
    const aktiv = panel[pzView];
    if(pzView !== 'naplo'){ const w = document.querySelector('#page-penzugyek .page-wrap'); if(w) w.style.paddingBottom = ''; }
    for(const id of Object.values(panel)){
        const el = document.getElementById(id); if(!el) continue;
        el.hidden = id !== aktiv;
        // A Hónap és a Napló ugyanazt a gyors sort tartalmazza, azonos
        // azonosítókkal. A rejtett példány kiürül, különben a kód azt
        // találná meg a látható helyett.
        if(id !== aktiv && (id === 'pzHonap' || id === 'pzNaplo')) el.innerHTML = '';
    }
    renderPzTabs();

    const hiba = e => console.warn('Pénzügyek:', e);
    if(pzView !== 'beall') pzProfVissza = '';      // a partnerprofil „vissza” gombja csak közvetlenül odalépve érvényes
    if(pzView === 'honap') renderPzHonap().catch(hiba);
    else if(pzView === 'naplo') renderPzNaplo().catch(hiba);
    else if(pzView === 'attek') renderPzAttek().catch(hiba);
    else if(pzView === 'beall') renderPzBeall().catch(hiba);
    else if(pzView === 'partner') renderPzPartner().catch(hiba);
    else if(pzView === 'kimut') renderPzKimut().catch(hiba);
    // A keretek összege a tervező költség-terve is – ehhez kell a katalógus.
    else if(pzView === 'terv') pzLoadKat().then(renderPenzugyek).catch(hiba);
    else Promise.all([pzLoadTorzs(), pzLoadKat()]).then(pzNyilv === 'tarca' ? renderPzTarcak : pzNyilv === 'kivan' ? renderPzKivan : pzNyilv === 'kint' ? renderPzKint : renderPzTorzs).catch(hiba);
}

// Pénzügyek · Beállítások fül: az Összkép elrendezése, keretek, kategóriák, import és a tranzakció-logók egy helyen
// Aloldalak: '' (menü), 'szolg' (szolgáltatók listája), 'logo' (logó-szabályok), 'prof' (egy szolgáltató profilja: pzBeallSzolg)
let pzBeallAl = '', pzBeallSzolg = '', pzProfVissza = '';   // pzProfVissza: melyik oldalról nyílt a partnerprofil (oda visz vissza)
const PZ_PROF_HONNAN = { partner: 'Partnerek', kimut: 'Kimutatás', attek: 'Áttekintés' };
function pzPartnerProfil(n){ pzProfVissza = PZ_PROF_HONNAN[pzView] ? pzView : ''; pzBeallAl = 'prof'; pzBeallSzolg = n; pzView = 'beall'; renderPzView(); window.scrollTo(0, 0); }
async function renderPzBeall(){
    const host = document.getElementById('pzBeall'); if(!host) return;
    const sor = (attr, ik, cim, al) => `<button type="button" class="pz-bl-sor" ${attr}><i>${pzSvg(ik)}</i><span><b>${cim}</b><small>${al}</small></span><em>›</em></button>`;
    const vissza = (cim, hova = '') => `<div class="pz-bl-fej"><button type="button" class="pz-bl-vissza" data-pzbeallal="${hova}">‹ ${hova === 'szolg' ? 'Szolgáltatók' : 'Beállítások'}</button><h3>${cim}</h3></div>`;
    if(pzBeallAl === 'szolg' || pzBeallAl === 'logo'){
        host.innerHTML = `${vissza(pzBeallAl === 'szolg' ? 'Szolgáltatók' : 'Logó-szabályok')}<section class="card pz-bl pz-bl-logo"><div class="pz-bl-beagy">${typeof sfVaz === 'function' ? sfVaz(1) : ''}</div></section>`;
        await pzIkonModal(host.querySelector('.pz-bl-beagy'), pzBeallAl === 'szolg' ? 'lista' : 'szab'); return;
    }
    if(pzBeallAl === 'prof'){ host.innerHTML = (pzProfVissza ? `<div class="pz-bl-fej"><button type="button" class="pz-bl-vissza" data-pzprofvissza>‹ ${PZ_PROF_HONNAN[pzProfVissza]}</button><h3>Partnerprofil</h3></div>` : vissza('Partnerprofil', 'szolg')) + `<div id="pzSzpHost">${typeof sfVaz === 'function' ? sfVaz(1) : ''}</div>`; await pzSzolgProfil(host.querySelector('#pzSzpHost'), pzBeallSzolg); return; }
    host.innerHTML = `<section class="card pz-bl">
            ${sor('data-pzbeall="elrend"', 'racs', 'Áttekintés elrendezése', 'A kártyák sorrendje, mérete, láthatósága')}
            ${sor('data-pzkeretbtn', 'csuszka', 'Havi keretek', 'Mennyit szánsz egy hónapban kategóriánként')}
            ${sor('data-pzkatbtn', 'cimke', 'Kategóriák', 'Kategóriák és alkategóriák szerkesztése')}
            ${sor('data-pzimportbtn', 'importal', 'Tranzakciók importálása', 'Bankszámlakivonat (CSV) behozása')}
        </section>
        <section class="card pz-bl"><h3 class="pz-bl-h">Szolgáltatók és szabályok</h3>
            ${sor('data-pzbeallal="szolg"', 'taska', 'Szolgáltatók', 'Profil szolgáltatónként: név, logó, alapkategória, tételek')}
            ${sor('data-pzszabbtn', 'ismetles', 'Kategória-szabályok', 'Tanult és kézi besorolási szabályok')}
            ${sor('data-pzbeallal="logo"', 'kereses', 'Logó-szabályok', 'Ha a név tartalmaz egy szöveget, mindig ez a logó')}
        </section>`;
}
document.addEventListener('click', e => { if(e.target.closest('[data-pzprofvissza]')){ const v = pzProfVissza || 'partner'; pzBeallAl = ''; pzView = v; renderPzView(); return; } });
document.addEventListener('click', e => { const b = e.target.closest('[data-pzbeallal]'); if(!b) return; pzBeallAl = b.dataset.pzbeallal; pzView = 'beall'; renderPzView(); window.scrollTo(0, 0); });
function pzSzolgProfilNyit(n){ pzBeallAl = 'prof'; pzBeallSzolg = n; pzView = 'beall'; renderPzView(); window.scrollTo(0, 0); }

// ===== Szolgáltatói profil =====
// Egy szolgáltató (a tételek tisztított neve alapján) minden beállítása egy helyen: megjelenő név, logó,
// alapkategória (kategória-szabály), megjegyzés; mellette az elmúlt 6 hónap költése, a kötött előfizetések és a tételek.
async function pzSzolgProfil(host, n){
    await Promise.all([pzLoadKat(), pzLoadTorzs()]).catch(() => null);
    const ma = pzMaHo(), hok = [5, 4, 3, 2, 1, 0].map(i => pzHoLep(ma, -i)), hokT = Array.from({ length: 12 }, (_, i) => pzHoLep(ma, -i));   // grafikon: 6 hónap, tételek: 12 hónap
    await Promise.all(hokT.map(h => pzLoadTranz(h).catch(() => null)));
    const kulcs = pzSzolgKulcs(n);
    const kulcsok = () => { const x = pzSzolgOf(n); return new Set([kulcs, ...(x && x.al ? x.al : []), ...(x ? [pzSzolgKulcs(x.n)] : [])]); };
    const tetelek = () => { const K = kulcsok(), P = pzSzolgOf(n); return hokT.flatMap(h => (pzTranz[h] || []).filter(t => t && t.m && t.t !== 'atu' && !t.kh && (K.has(pzSzolgKulcs(t.m)) || (P && pzSzolgOf(t.m) === P))))   /* átutalás nélkül, mint a Partnerek oldalon */.sort((a, b) => String(b.d).localeCompare(String(a.d))); };
    const sz = () => pzSzolgOf(n) || pzSzolgFelvesz(n, false);
    let mindT = false, logoNyit = false;
    const rajz = () => {
        const l = tetelek(), x = sz() || {}, tip = (l[0] && l[0].t === 'bev') ? 'bev' : 'ki';
        const ossz = l.reduce((a, t) => a + (t.o || 0), 0), havi = hok.map(h => l.filter(t => String(t.d).slice(0, 7) === h).reduce((a, t) => a + (t.o || 0), 0)), mx = Math.max(1, ...havi);
        const honap = havi.filter(Boolean).length;
        const szab = pzSzabalyKeres(tip, l[0] ? l[0].m : n), kat = x.kat || (szab ? szab.k + (szab.a ? '\u241E' + szab.a : '') : '');
        const gyak = {}; for(const t of l) if(t.k) gyak[t.k + (t.a ? ' › ' + t.a : '')] = (gyak[t.k + (t.a ? ' › ' + t.a : '')] || 0) + 1;
        const fo = Object.entries(gyak).sort((a, b) => b[1] - a[1])[0];
        const elok = (pzTorzsGet().elofiz || []).filter(e => l.some(t => t.elo && t.elo === pzSlug(e.n)) || (e.al || []).some(a => pzSzolgKulcs(a) === kulcs));
        const opt = pzLista(tip).flatMap(k => [[k.n, k.n], ...(k.al || []).map(a => [k.n + '\u241E' + a, `${k.n} › ${a}`])]).map(([v, nn]) => `<option value="${esc(v)}"${v === kat ? ' selected' : ''}>${esc(nn)}</option>`).join('');
        const lat = mindT ? l : l.slice(0, 8);
        host.innerHTML = `<div class="pz-szp">
          <section class="card pz-szp-fej">${pzSzolgAv(n)}<div class="n"><input type="text" class="pz-szp-nev" data-szpnev value="${esc(x.nev || pzNevRovid(n))}" maxlength="40" aria-label="Megjelenő név"><small>Eredeti név a tételekben: ${esc(n)}</small></div>
            <div class="pz-szp-kpi"><div><span>12 hónap</span><b>${pzFt(ossz)} Ft</b></div><div><span>Tételek</span><b>${l.length}</b></div><div><span>Átlag / hó</span><b>${honap ? pzFt(Math.round(ossz / honap)) : 0} Ft</b></div></div></section>
          <div class="pz-szp-racs">
            <section class="card pz-szp-k"><h4>Logó</h4>
              <div class="pz-szp-logo">${pzSzolgAv(n)}<span>${x.kep ? 'Saját kép' : x.web ? esc(x.web) : pzVanLogo(n) ? 'Automatikus' : 'Nincs logó'}</span>
                <button type="button" class="pz-szl-g" data-szplogo>${logoNyit ? 'Bezárás' : 'Módosítás'}</button>${x.kep || x.web ? '<button type="button" class="pz-szl-g" data-szpvissza>Visszaállítás</button>' : ''}</div>
              ${logoNyit ? `<div class="pz-szp-logov"><span class="pz-ik-jel">${pzIkonJeloltek(n).map(d => `<button type="button" class="pz-ik-j" data-szpweb="${esc(d)}" title="${esc(d)}" hidden><img src="${esc(pzFavicon(d))}" alt="" referrerpolicy="no-referrer" onload="this.naturalWidth>16?this.parentNode.hidden=false:0"></button>`).join('')}</span>
                <input type="text" class="pz-szl-web" data-szpwebi value="${esc(x.web || '')}" placeholder="weboldal (pl. parkl.hu)" maxlength="80" aria-label="Weboldal"><button type="button" class="pz-szl-g" data-szpkep>Kép feltöltése</button></div>` : ''}
            </section>
            <section class="card pz-szp-k"><h4>Alapkategória</h4>
              <select data-szpkat aria-label="Alapkategória"><option value="">— nincs (${fo ? 'leggyakoribb: ' + esc(fo[0]) : 'nincs adat'}) —</option>${opt}</select>
              <p class="pz-szp-tipp">${szab ? `Szabály: ha a név tartalmazza <b>„${esc(szab.m)}”</b>${szab.auto ? ' (tanult)' : ''}. Az új tételek (import, Quick, Apple Pay) ide kerülnek.` : 'Ha beállítod, az új tételek ennél a szolgáltatónál magától ide kerülnek.'}</p>
              ${szab && l.some(t => t.k !== szab.k || (t.a || '') !== (szab.a || '')) ? `<button type="button" class="pz-szl-g" data-szpatsorol>A ${l.filter(t => t.k !== szab.k || (t.a || '') !== (szab.a || '')).length} eltérő tétel átsorolása ide</button>` : ''}
            </section>
            ${(x.al || []).length ? `<section class="card pz-szp-k"><h4>Összevont nevek</h4><p class="pz-szp-tipp">Ezek a nevek mind ehhez a szolgáltatóhoz tartoznak.</p>
              <div class="pz-szp-al"><span class="pz-szp-alc"><b>${esc(pzSzolgKulcs(x.n))}</b> <em>alap</em></span>${x.al.map((a, i) => `<span class="pz-szp-alc">${esc(a)}<button type="button" data-szpalx="${i}" aria-label="Leválasztás" title="Leválasztás">×</button></span>`).join('')}</div></section>` : ''}
            <section class="card pz-szp-k"><h4>Megjegyzés</h4><textarea data-szpmegj rows="3" maxlength="300" placeholder="pl. ügyfélszám, szerződés, lemondás módja…">${esc(x.megj || '')}</textarea></section>
            <section class="card pz-szp-k"><h4>Rendszeres fizetések</h4>
              ${elok.length ? elok.map(e => `<div class="pz-szp-elo"><span><b>${esc(pzNevRovid(e.n))}</b><em>${pzFt(e.o)} Ft · ${pzElofizFajta(e) === 'fix' ? 'fix kiadás' : 'előfizetés'} · ${e.nap || 1}. nap</em></span></div>`).join('') + '<button type="button" class="pz-szl-g" data-szpelo>Előfizetések ›</button>'
                : '<p class="pz-szp-tipp">Nincs ehhez a szolgáltatóhoz kötött előfizetés vagy fix kiadás. A tételnél a „Havonta ismétlődik” kapcsolóval jelölheted.</p>'}
            </section>
          </div>
          <section class="card pz-szp-k"><h4>Havi költés</h4><div class="pz-szp-oszl">${havi.map((v, i) => `<div><i style="height:${v ? Math.max(4, Math.round(v / mx * 100)) : 2}%"${hok[i] === ma ? ' class="on"' : ''} title="${esc(pzHoNev(hok[i]))}: ${pzFt(v)} Ft"></i><span>${(PZ_MONTHS[+hok[i].slice(5, 7) - 1] || '').slice(0, 3).toLowerCase()}</span></div>`).join('')}</div></section>
          <section class="card pz-szp-k"><h4>Tételek <span>${l.length}</span></h4>
            ${lat.map(t => `<button type="button" class="pz-szp-t" data-szpt="${esc(t.id)}"><span class="d">${esc(pzNapCim(t.d))}</span><span class="k">${esc(pzKatSzo(t.k || '—', t.a))}</span><b class="${t.t === 'bev' ? 'bev' : ''}">${t.t === 'bev' ? '+' : '−'}${pzFt(t.o)} Ft</b></button>`).join('') || '<p class="pz-szp-tipp">Az elmúlt 6 hónapban nincs tétel.</p>'}
            ${l.length > 8 ? `<button type="button" class="pz-szl-g" data-szpmind>${mindT ? 'Kevesebb' : `Mind a ${l.length} tétel`}</button>` : ''}</section></div>`;
    };
    const ment = () => { pzSzolgWebCache.clear(); pzNevRovidCache.clear(); pzSaveTorzs(); };
    host.onclick = async e => {
        const x = sz(); let b;
        if(e.target.closest('[data-szplogo]')){ logoNyit = !logoNyit; return rajz(); }
        if((b = e.target.closest('[data-szpweb]')) && x){ x.web = b.dataset.szpweb; delete x.kep; logoNyit = false; ment(); return rajz(); }
        if(e.target.closest('[data-szpkep]') && x){ const d = await pzSzolgKepValaszt(); const y = d && sz(); if(y){ y.kep = d; logoNyit = false; ment(); rajz(); } return; }
        if(e.target.closest('[data-szpvissza]') && x){ delete x.kep; delete x.web; ment(); return rajz(); }
        if(e.target.closest('[data-szpmind]')){ mindT = !mindT; return rajz(); }
        if((b = e.target.closest('[data-szpalx]')) && x && x.al){ x.al.splice(+b.dataset.szpalx, 1); if(!x.al.length) delete x.al; ment(); return rajz(); }
        if(e.target.closest('[data-szpelo]')){ pzView = 'nyilv'; pzNyilv = 'elofiz'; renderPzView(); return; }
        if(e.target.closest('[data-szpatsorol]')){ const l = tetelek(), r = pzSzabalyKeres(l[0] && l[0].t === 'bev' ? 'bev' : 'ki', l[0] ? l[0].m : n); if(!r) return;
            const hk = new Set(); for(const t of l) if(t.k !== r.k || (t.a || '') !== (r.a || '')){ t.k = r.k; t.a = r.a || ''; hk.add(String(t.d).slice(0, 7)); }
            for(const h of hk){ pzSaveTranz(h); pzSyncTervezo(h); } if(typeof stoaToast === 'function') stoaToast('Tételek átsorolva'); return rajz(); }
        if((b = e.target.closest('[data-szpt]'))){ const t = tetelek().find(y => y.id === b.dataset.szpt); if(t){ pzTHo = String(t.d).slice(0, 7); pzTetelModal(t); } }
    };
    host.onchange = e => {
        const x = sz();
        if(e.target.matches('[data-szpnev]') && x){ const v = e.target.value.trim(); if(v && v !== pzNevRovid(n).replace(/ – .*$/, '')) x.nev = v.slice(0, 40); else delete x.nev; ment(); return; }
        if(e.target.matches('[data-szpmegj]') && x){ const v = e.target.value.trim(); if(v) x.megj = v; else delete x.megj; ment(); return; }
        if(e.target.matches('[data-szpwebi]') && x){ const v = e.target.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase(); if(v){ x.web = v; delete x.kep; } else delete x.web; logoNyit = false; ment(); return rajz(); }
        if(e.target.matches('[data-szpkat]')){ const l = tetelek(), tip = l[0] && l[0].t === 'bev' ? 'bev' : 'ki', r = pzSzabalyKeres(tip, l[0] ? l[0].m : n);
            // a profilon tároljuk: így minden hozzá tartozó (összevont) névre és az új tételekre is érvényes
            const xs = sz(); if(!xs) return;
            if(!e.target.value){ delete xs.kat; const r2 = pzSzabalyKeres(tip, l[0] ? l[0].m : n); if(r2 && !r2.szolg){ const L = pzSzabalyok(), i = L.indexOf(r2); if(i >= 0) L.splice(i, 1); } pzSaveTorzs(); return rajz(); }
            xs.kat = e.target.value; pzSaveTorzs(); return rajz(); }
    };
    rajz();
}
document.addEventListener('click', e => {
    if(!e.target.closest('[data-pzbeall="elrend"]')) return;
    pzView = 'attek'; pzAEdit = true; renderPzView(); renderPzFej(); window.scrollTo(0, 0);
});
function savePenzugyekData(){
    store.save(pzKey(), pzData);
    const uid = window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid);
    // Csak akkor megy a szerverre, ha onnan előbb sikerült betölteni – különben
    // a helyi (esetleg üres) évvel írná felül a szerveren lévőt.
    if(pzAdatAllapot !== 'ok'){ console.warn('Pénzügyek: a tervező még nem töltődött be, csak helyben mentve.'); return; }
    if(uid && typeof window.sfSavePenzugyek === 'function'){
        window.sfSavePenzugyek(uid, pzData).catch(e => console.warn('Pénzügyek mentése sikertelen:', e));
    }
}
let pzCacheUid = null;
// A napló, a katalógus és a törzsadatok a memóriában gyorsítótárazódnak.
// Ha közben másik munkatárs nézetére váltottak, ezeket el kell dobni –
// különben az előző ember tételei látszanának (és íródnának vissza).
function pzCacheEllenor(){
    if(pzCacheUid === pzUid()) return;
    pzCacheUid = pzUid();
    pzTranz = {}; pzTranzKesik.clear(); pzKat = null; pzTorzsData = null; pzGyTarca = null; pzNTarca = ''; pzCNyitva = '';
    pzAdatAllapot = 'nincs';
    ['pzHonap','pzNaplo','pzAttek','pzTorzs'].forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = ''; });
}
// A telefonra telepített app a háttérből visszatérve NEM töltődik újra – napokig is
// futhat ugyanaz a példány. Ezért ha 30 mp-nél tovább volt a háttérben, a memóriában
// tartott katalógust (benne a havi keretekkel), törzsadatokat és tételeket eldobjuk:
// a helyi másolatból azonnal rajzolunk, és közben a szerverről frissül, így a gépen
// beállított keretek és rögzített tételek telefonon is megjelennek.
let pzRejtveOta = 0;
document.addEventListener('visibilitychange', () => {
    if(document.hidden){ pzRejtveOta = Date.now(); return; }
    if(!pzRejtveOta || Date.now() - pzRejtveOta < 30000) return;
    pzRejtveOta = 0;
    // a még úton lévő hónapokat megtartjuk – a közben rögzített tételeik a válasz megérkezésekor kerülnek fel
    pzKat = null; pzTorzsData = null; pzTranz = Object.fromEntries(Object.entries(pzTranz).filter(([h]) => pzTranzKesik.has(h)));
    const pg = document.getElementById('page-penzugyek');
    if(pg && !pg.hidden) pzFrissit();
});
// A tervező adatának betöltése. Az állapot azért kell, mert a Napló a tervezőbe
// is ír (pzSyncTervezo): ha a szerverről még nem jött meg, vagy nem sikerült
// olvasni, akkor a mentés a helyi – esetleg üres – évvel írná felül a szervert.
let pzAdatAllapot = 'nincs', pzAdatUid = '', pzAdatIgeret = null;   // nincs | tolt | ok | hiba
function pzAdatToltes(){
    const uid = pzUid();
    pzAdatUid = uid;
    pzData = store.load(pzKey(), { kezdo:{}, months:{} });
    pzData.kezdo = pzData.kezdo || {}; pzData.months = pzData.months || {}; pzData.ot = pzData.ot || {};
    const olvas = window.sfGetPenzugyekStrict || window.sfGetPenzugyek;
    if(!uid || typeof olvas !== 'function'){ pzAdatAllapot = 'ok'; return (pzAdatIgeret = Promise.resolve()); }
    pzAdatAllapot = 'tolt';
    return (pzAdatIgeret = olvas(uid).then(remote => {
        if(pzUid() !== uid) return;          // közben másik munkatársra váltottak
        if(remote){
            pzData = { kezdo: remote.kezdo || {}, months: remote.months || {}, ot: remote.ot || {} };
            store.save(pzKey(), pzData);
        }
        pzAdatAllapot = 'ok';
    }).catch(e => { if(pzUid() === uid) pzAdatAllapot = 'hiba'; console.warn('Pénzügyek betöltése sikertelen:', e); }));
}
window.sfShowPenzugyek = function(){
    pzCacheEllenor();
    pzView = 'attek';        // a lap megnyitásakor mindig az Áttekintés jön be
    pzAdatToltes().then(async () => {
        if(pzAdatAllapot !== 'ok') return;
        renderPzView();
        // a máshol (pl. másik eszközön) rögzített tételek is bekerülnek a Tervező havi összegeibe
        try { for(const h of [pzMaHo(), pzHoLep(pzMaHo(), -1)]){ await pzLoadTranz(h); if(!pzTranzNemFriss(h)) pzSyncTervezo(h); } } catch(e){ console.warn('Tervező-szinkron:', e); }
    });
    renderPzView();          // a helyi adattal azonnal, a szerverről jövővel újra
};
(function(){
    const page = document.getElementById('page-penzugyek'); if(!page) return;
    page.addEventListener('input', e => {
        const t = e.target;
        if(t.id === 'pzKezdo'){
            const v = pzNum(t.value);
            if(v == null) delete pzData.kezdo[String(pzYear)]; else pzData.kezdo[String(pzYear)] = v;
            savePenzugyekData();
            // Csak a származtatott részek frissülnek – a mező ne veszítse el a fókuszt.
            const rows = pzRows(pzYear); renderPzKpis(rows); renderPzChart(rows); renderPzFive();
            return;
        }
        if(t.dataset.pzot){   // Öt éves terv: évente tervezett bevétel / félretétel
            const [y, f] = t.dataset.pzot.split('|'), v = pzNum(t.value);
            pzData.ot = pzData.ot || {}; const o = pzData.ot[y] = pzData.ot[y] || {};
            if(v == null) delete o[f]; else o[f] = v;
            if(!Object.keys(o).length) delete pzData.ot[y];
            savePenzugyekData(); return;
        }
        if(t.dataset.pz === undefined) return;
        const m = pzMonths(pzYear)[+t.dataset.pzm];
        const v = pzNum(t.value);
        const f = t.dataset.pz;
        if(v == null) delete m[f]; else m[f] = v;
        // Ha a bontást kezdi el tölteni, a régi összevont érték törlődik –
        // különben az összeg és a korábbi szám egymás mellett élne tovább.
        if(f === 'bevFoT' || f === 'bevOvbT') delete m.bevT;
        if(f === 'bevFo'  || f === 'bevOvb' || f === 'bevExtra') delete m.bev;
        savePenzugyekData();
        const rows = pzRows(pzYear); renderPzKpis(rows); renderPzChart(rows); renderPzFive();
    });
    // A tábla teljes újrarajzolása csak a mező elhagyásakor, hogy gépelés közben
    // ne ugráljon a kurzor, de a formázott érték és a számolt oszlopok frissüljenek.
    // A Tervező hónap-kártyájánál kis késéssel: így a Tab a következő mezőre lép, és a gombra kattintás sem vész el.
    page.addEventListener('change', e => { if(e.target.closest('#puTerv')){ setTimeout(renderPenzugyek, 200); return; }
        if(e.target.dataset.pz !== undefined || e.target.id === 'pzKezdo') renderPenzugyek(); });
    page.addEventListener('keydown', e => {
        if(e.key === 'Enter' && (e.target.id === 'pzGyO' || e.target.id === 'pzGyM')){ e.preventDefault(); pzGyMent(); }
        if(e.key === 'Escape' && e.target.id === 'pzKer' && pzKer){ pzKer = ''; pzKerFrissit(); }
        if((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('pz-sorgomb')){ e.preventDefault(); e.target.click(); }
    });
    // Keresés gépelés közben: rövid késleltetéssel rajzol újra, utána a mező
    // visszakapja a fókuszt és a kurzor a helyére kerül.
    let kerIdo = null;
    const pzKerFrissit = () => {
        const inp = document.activeElement, id = inp && inp.id, poz = inp && inp.selectionStart;
        renderPzNaplo().then(() => {
            const u = id && document.getElementById(id);
            if(u){ u.focus(); if(poz != null && u.setSelectionRange) try { u.setSelectionRange(poz, poz); } catch(_){} }
        });
    };
    page.addEventListener('input', e => {
        const id = e.target.id;
        if(id === 'pzKer') pzKer = e.target.value;
        else if(id === 'pzSzMin') pzSz.min = pzNum(e.target.value);
        else if(id === 'pzSzMax') pzSz.max = pzNum(e.target.value);
        else return;
        clearTimeout(kerIdo); kerIdo = setTimeout(pzKerFrissit, id === 'pzKer' ? 180 : 450);
    });
    page.addEventListener('change', e => {
        if(e.target.id === 'pzKerTolD'){ pzKerTol = e.target.value; renderPzNaplo(); }
        if(e.target.id === 'pzKerIgD'){ pzKerIg = e.target.value; renderPzNaplo(); }
        if(e.target.id === 'pzGyTarcaSel'){
            pzGyTarca = e.target.value;
            try { localStorage.setItem('sf_pz_tarca_' + pzUid(), pzGyTarca); } catch(_){}
            pzGyRajz();
        }
        if(e.target.id === 'pzGyHovaSel'){ pzGyHova = e.target.value; }
    });
    page.addEventListener('click', e => {
        if(e.target.closest('[data-pzuj]')){
            e.preventDefault();
            // a Tranzakciókon a kiválasztott tárca és típus előre beállítva
            const elo = pzView === 'naplo' ? { ...(pzNTarcaId() ? { p:pzNTarcaId() } : {}), ...(['ki', 'bev', 'atu'].includes(pzKerTip) ? { t:pzKerTip } : {}) } : null;
            if(pzTorzsData && pzTranz[pzTHo]) pzTetelModal(null, elo);
            else { pzBillentyuElo(); Promise.all([pzLoadTorzs(), pzLoadTranz(pzTHo)]).then(() => pzTetelModal(null, elo)); }
            return;
        }
        const y = e.target.closest('[data-pzyear]');
        if(y){ pzYear = +y.dataset.pzyear; renderPenzugyek(); return; }
        if(e.target.closest('#pzChartToggle')) document.getElementById('pzChartPanel').classList.toggle('open');
        const nez = e.target.closest('[data-pzview]');
        if(nez){
            e.preventDefault();
            const v = nez.dataset.pzview;
            // A régi fülnevekre mutató linkek (pl. "vagyon", "kovet") is célba érjenek.
            pzAEdit = false; pzJelol = false; pzJelolt.clear();
            if(PZ_NYILV.some(x => x[0] === v)){ pzView = 'nyilv'; pzNyilv = v; }
            else pzView = v === 'kovet' ? 'naplo' : v;
            renderPzView(); return;
        }
        const ny = e.target.closest('[data-pznyilv]');
        if(ny){ pzNyilv = ny.dataset.pznyilv; renderPzView(); return; }
        // --- gyors rögzítés ---
        const gyt = e.target.closest('[data-pzgytip]');
        if(gyt){ if(pzGyTip !== gyt.dataset.pzgytip){ pzGyTip = gyt.dataset.pzgytip; pzGyKat = ''; pzGyAl = ''; } pzGyRajz(); return; }
        const gyk = e.target.closest('[data-pzgykat]');
        if(gyk){
            pzGyKat = pzGyKat === gyk.dataset.pzgykat ? '' : gyk.dataset.pzgykat; pzGyAl = ''; pzGyRajz();
            const o = document.getElementById('pzGyO'); if(o && !pzNum(o.value) && pzFinom()) o.focus();
            return;
        }
        if(e.target.closest('#pzGyMent')){ pzGyMent(); return; }
        if(e.target.closest('#pzGyTobb')){ pzGyOsszes = !pzGyOsszes; pzGyRajz(); return; }
        const gya = e.target.closest('[data-pzgyal]');
        if(gya){ pzGyAl = pzGyAl === gya.dataset.pzgyal ? '' : gya.dataset.pzgyal; pzGyRajz(); return; }
        if(e.target.closest('#pzGyMind')){
            pzTetelModal(null, { _teljes:true, t:pzGyTip, k:pzGyKat, a:pzGyAl, p2:pzGyHova, o:pzNum(document.getElementById('pzGyO')?.value),
                                 m:document.getElementById('pzGyM')?.value.trim(), p:pzAktTarca() });
            return;
        }
        // --- hónap / napló ---
        const ak = e.target.closest('[data-pzakat]') || e.target.closest('[data-pzfank]');
        if(ak && ak.closest('#pzAttek')){
            const k = ak.dataset.pzakat ?? ak.dataset.pzfank;
            // csak a kategória-kártya frissül, így a lap nem ugrik el (telefonon a teljes újrarajzolás felgörgetett)
            if(k){ pzAKat = pzAKat === k ? '' : k; const y = scrollY; renderPzAttek('kat').then(() => { if(Math.abs(scrollY - y) > 2) scrollTo(0, y); }); }
            return;
        }
        const kr = e.target.closest('[data-pzkeret]');
        if(kr){ pzCNyitva = pzCNyitva === kr.dataset.pzkeret ? '' : kr.dataset.pzkeret; if(puStoa()) renderPzAttek('kat'); else renderPzHonap(); return; }
        const fx = e.target.closest('[data-pzfix]');
        if(fx){ pzFixValt(+fx.dataset.pzfix); return; }
        const fsz = e.target.closest('[data-pzfixszerk]');
        if(fsz){ const [tip, ei] = fsz.dataset.pzfixszerk.split('|'); pzNyilv = tip === 'hitel' ? 'hitel' : 'elofiz'; pzTorzsModal(+ei); return; }
        const fu = e.target.closest('[data-pzfixuj]');
        if(fu){ pzNyilv = 'elofiz'; pzTorzsModal(null, { fajta: fu.dataset.pzfixuj }); return; }
        if(e.target.closest('#pzKeretBtn, #pzKeretBtn2, #pzKeretBtn3, [data-pzkeretbtn]')){ pzKeretModal(); return; }
        const kt = e.target.closest('[data-pzkertip]');
        if(kt){ pzKerTip = kt.dataset.pzkertip; renderPzNaplo(); return; }
        const kh = e.target.closest('[data-pzkerhat]');
        if(kh){ pzKerHat = kh.dataset.pzkerhat; renderPzFej(); renderPzNaplo(); return; }
        const ig = e.target.closest('[data-pzidogyors]');
        if(ig){ const n = { '3h':2, '6h':5, '12h':11 }[ig.dataset.pzidogyors]; pzKerTol = pzHoLep(pzMaHo(), -n) + '-01'; pzKerIg = pzMaStr(); renderPzNaplo(); return; }
        if(e.target.closest('#pzSzGomb')){ pzSzNyit = !pzSzNyit; renderPzNaplo(); return; }
        const sk = e.target.closest('[data-pzszkat]');
        if(sk){ const k = sk.dataset.pzszkat, i = pzSz.kat.indexOf(k);
            if(i >= 0){ pzSz.kat.splice(i, 1); pzSz.al = pzSz.al.filter(a => !a.startsWith(k + '|')); } else pzSz.kat.push(k);
            renderPzNaplo(); return; }
        const sa = e.target.closest('[data-pzszal]');
        if(sa){ const k = sa.dataset.pzszal, i = pzSz.al.indexOf(k); if(i >= 0) pzSz.al.splice(i, 1); else pzSz.al.push(k); if(pzSz.al.length) pzSz.nincsAl = false; renderPzNaplo(); return; }
        const na = e.target.closest('[data-pzsznincsal]');
        if(na){ pzSz.nincsAl = na.dataset.pzsznincsal === 't' ? !pzSz.nincsAl : false; if(pzSz.nincsAl) pzSz.al = []; renderPzNaplo(); return; }
        const sr = e.target.closest('[data-pzszrend]');
        if(sr){ pzSz.rend = sr.dataset.pzszrend; renderPzNaplo(); return; }
        const srf = e.target.closest('[data-pzszrf]');
        if(srf){ pzSz.rf = pzSz.rf === srf.dataset.pzszrf ? '' : srf.dataset.pzszrf; renderPzNaplo(); return; }
        if(e.target.closest('#pzSzIsm') || e.target.closest('#pzSzIsm2')){ pzSz.ism = !pzSz.ism; renderPzNaplo(); return; }
        if(e.target.closest('#pzSzOsszTorol')){ pzSz.min = pzSz.max = null; renderPzNaplo(); return; }
        if(e.target.closest('#pzSzMind')){ pzSz = { kat:[], al:[], tg:[], min:null, max:null, ism:false, rf:'', rend:pzSz.rend }; renderPzNaplo(); return; }
        const stg = e.target.closest('[data-pzsztg]');
        if(stg){ const k = stg.dataset.pzsztg, i = pzSz.tg.indexOf(k); if(i >= 0) pzSz.tg.splice(i, 1); else pzSz.tg.push(k); renderPzNaplo(); return; }
        const tgo = e.target.closest('[data-pztgossz]');
        if(tgo){ pzCimkeOsszesito(tgo.dataset.pztgossz || ''); return; }
        if(e.target.closest('#pzKerTorol')){ pzKer = ''; renderPzNaplo().then(() => document.getElementById('pzKer')?.focus()); return; }
        const nw = e.target.closest('[data-pzntarca]');
        if(nw){ pzNTarca = nw.dataset.pzntarca; renderPzNaplo(); return; }
        if(e.target.closest('#pzTorzsUj, [data-pztorzsuj]')){ pzTorzsModal(null); return; }
        if(e.target.closest('#pzTarcaUj, #pzTarcaUj2, #pzTarcaUj3')){ pzTarcaModal(null); return; }
        if(e.target.closest('[data-pzegyeztet]')){ pzEgyeztetModal(); return; }
        const wk = e.target.closest('[data-pztarca]');
        if(wk){ pzTarcaModal(+wk.dataset.pztarca); return; }
        const tdel = e.target.closest('[data-pztorzsdel]');
        if(tdel){
            e.stopPropagation();
            if(!confirm('Biztosan törlöd ezt a sort?')) return;
            pzTorzsGet()[pzNyilv].splice(+tdel.dataset.pztorzsdel, 1);
            pzSaveTorzs(); renderPzTorzs(); return;
        }
        const tsor = e.target.closest('[data-pztorzsi]');
        if(tsor){ pzTorzsModal(+tsor.dataset.pztorzsi); return; }
        const ho = e.target.closest('[data-pzho]');
        if(ho){ pzTHo = ho.dataset.pzho; pzCNyitva = ''; pzAKat = ''; pzFrissit(); return; }
        if(e.target.closest('#pzKatBtn, [data-pzkatbtn]')){ pzKatModal(); return; }
        if(e.target.closest('[data-pzszabbtn]')){ Promise.all([pzLoadKat(), pzLoadTorzs()]).then(pzSzabalyModal); return; }
        if(e.target.closest('[data-pzikonbtn]')){ pzIkonModal(); return; }
        const rsz = e.target.closest('[data-pzrendsz]');
        if(rsz){ pzRendszModal(rsz.dataset.pzrendsz || ''); return; }
        if(e.target.closest('[data-pzismkeres]')){ pzIsmetlodoKeres().then(j => j.length ? pzIsmetlodoModal(j) : alert('Nem találtam új ismétlődő fizetést az elmúlt 4 hónapban.')); return; }
        if(e.target.closest('[data-pzszle2]')){ pzKat = null; store.save(pzTKey() + '_kat', null); pzLoadKat().then(() => pzFrissit()); return; }
        const mh = e.target.closest('[data-pzmho]');
        if(mh){ pzTHo = mh.dataset.pzmho; pzKerHat = 'ho'; pzCNyitva = ''; pzAKat = ''; pzFrissit(); return; }
        if(e.target.closest('#pzAEditBtn')){ pzAEdit = !pzAEdit; renderPzFej(); renderPzAttek(); return; }
        if(e.target.closest('#pzAAlap')){
            if(!confirm('Visszaállítod az eredeti sorrendet és láthatóságot?')) return;
            delete pzTorzsGet().attek; pzSaveTorzs(); renderPzAttek(); return;
        }
        if(e.target.closest('[data-pzduplabtn]')){ pzOpenDuplaKereso(); return; }
        if(e.target.closest('#pzImportBtn, [data-pzimportbtn]')){ if(typeof window.pzOpenTranzImport === 'function') window.pzOpenTranzImport(); return; }
        const del = e.target.closest('[data-pztorol]');
        if(del){
            if(!confirm('Biztosan törlöd ezt a tételt?')) return;
            const volt = (pzTranz[pzTHo] || []).find(x => x.id === del.dataset.pztorol);
            if(pzTarcaHat(volt, -1)) pzSaveTorzs();
            pzTranz[pzTHo] = (pzTranz[pzTHo] || []).filter(x => x.id !== del.dataset.pztorol);
            pzSaveTranz(pzTHo); pzSyncTervezo(pzTHo); pzFrissit(); return;
        }
        // --- tömeges szerkesztés ---
        const nz = e.target.closest('[data-pznezet]');
        if(nz){ pzNezet = nz.dataset.pznezet; try { localStorage.setItem('sf_pz_nezet', pzNezet); } catch(_){} renderPzNaplo(); return; }
        if(e.target.closest('#pzJelolBtn')){ pzJelol = !pzJelol; if(!pzJelol) pzJelolt.clear(); renderPzNaplo(); return; }
        if(e.target.closest('#pzJKesz')){ pzJelol = false; pzJelolt.clear(); pzTpUres(); pzTpVissza = null; renderPzNaplo(); return; }
        if(e.target.closest('#pzJMind')){
            const mind = pzLathatoIdk.every(id => pzJelolt.has(id));
            pzLathatoIdk.forEach(id => mind ? pzJelolt.delete(id) : pzJelolt.add(id));
            document.querySelectorAll('#pzNaplo .pz-sorgomb').forEach(r => { const on = pzJelolt.has(r.dataset.pztid); r.classList.toggle('jelolt', on); const j = r.querySelector('.pz-jelolo'); if(j) j.textContent = on ? '✓' : ''; });
            pzTomegFrissit(); return;
        }
        if(e.target.closest('#pzJSzerk')){ pzTpLap(); return; }
        const jsor = pzJelol && e.target.closest('#pzNaplo .pz-sorgomb');
        if(jsor){
            const id = jsor.dataset.pztid, on = !pzJelolt.has(id);
            if(on) pzJelolt.add(id); else pzJelolt.delete(id);
            jsor.classList.toggle('jelolt', on); jsor.querySelector('.pz-jelolo').textContent = on ? '✓' : '';
            pzTomegFrissit(); return;
        }
        if(e.target.closest('[data-pzrzar]')){ puReszletZart = true; pzReszletNyit(''); return; }
        if(pzReszletKatt(e)) return;
        const fks = e.target.closest('#pzNaplo .pz-fk [data-pztid]');
        if(fks && window.innerWidth > 760){ pzReszletNyit(pzReszletId === fks.dataset.pztid && e.detail > 1 ? fks.dataset.pztid : fks.dataset.pztid);
            return; }
        const sor = e.target.closest('[data-pztid]');
        if(sor){
            // Az éves keresés találata más hónapban is lehet: a tételablak a
            // tétel saját hónapjában dolgozik, ezért arra állunk át.
            let t = (pzTranz[pzTHo] || []).find(x => x.id === sor.dataset.pztid);
            if(!t) for(const [h, l] of Object.entries(pzTranz)){
                const x = (l || []).find(y => y.id === sor.dataset.pztid);
                if(x){ t = x; pzTHo = h; break; }
            }
            if(t) pzTetelModal(t);
            return;
        }
    });
})();

// ===== PZ HÚZÁS: a Napló tételeinek sorrendje (és napja) húzással =====
// Egérrel: lenyomva elhúzva indul (sima kattintás = szerkesztés). Telefonon: hosszan
// nyomva, majd húzva. A sorrend a hónap tömbjében tárolódik (a Napló a napon belül
// a tömb sorrendjében mutat); másik nap listájába ejtve a tétel dátuma is átáll.
(function(){
    let jel = null, huz = null, elnyel = false, gorgeto = 0;
    const sorok = () => [...document.querySelectorAll('#pzNaplo .pz-huzhato .pz-nap-sorok[data-pznap]')];
    function indit(sor, x, y){
        const r = sor.getBoundingClientRect(), klon = sor.cloneNode(true);
        klon.classList.add('pz-huz-klon'); klon.style.width = r.width + 'px'; klon.style.left = r.left + 'px'; klon.style.top = r.top + 'px';
        document.body.appendChild(klon); sor.classList.add('pz-huz-hely'); document.body.classList.add('pz-huz-aktiv');
        huz = { sor, klon, dy: y - r.top, regiNap: sor.parentElement.dataset.pznap, regiIdx: [...sor.parentElement.children].indexOf(sor) };
        try { navigator.vibrate && navigator.vibrate(15); } catch(e){}
        mozgat(x, y);
    }
    function mozgat(x, y){
        if(!huz) return;
        huz.y = y; huz.klon.style.top = (y - huz.dy) + 'px';
        // a mutató alatti nap listája: a legközelebbi, amelyik függőlegesen a legközelebb esik
        const l = sorok(); if(!l.length) return;
        let cel = null, tav = Infinity;
        for(const c of l){ const b = c.closest('.pz-nap-blokk').getBoundingClientRect(); const t = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0; if(t < tav){ tav = t; cel = c; } }
        const tobbi = [...cel.children].filter(r => r !== huz.sor);
        const ele = tobbi.find(r => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2; });
        if(ele){ if(huz.sor.nextElementSibling !== ele || huz.sor.parentElement !== cel) cel.insertBefore(huz.sor, ele); }
        else if(cel.lastElementChild !== huz.sor) cel.appendChild(huz.sor);
    }
    function gorget(){
        if(!huz){ gorgeto = 0; return; }
        const y = huz.y, h = innerHeight, z = 70;
        const v = y < z ? -Math.ceil((z - y) / 6) : y > h - z ? Math.ceil((y - (h - z)) / 6) : 0;
        if(v){ scrollBy(0, v); mozgat(0, y); }
        gorgeto = requestAnimationFrame(gorget);
    }
    function vege(ment){
        clearTimeout(jel && jel.ido); jel = null;
        if(!huz) return;
        const { sor, klon, regiNap, regiIdx } = huz; huz = null; cancelAnimationFrame(gorgeto); gorgeto = 0;
        klon.remove(); sor.classList.remove('pz-huz-hely'); document.body.classList.remove('pz-huz-aktiv');
        elnyel = true; setTimeout(() => { elnyel = false; }, 350);
        const c = sor.parentElement, nap = c && c.dataset.pznap, idx = c ? [...c.children].indexOf(sor) : -1;
        if(!ment || !nap || (nap === regiNap && idx === regiIdx)){ if(nap !== regiNap || idx !== regiIdx) renderPzNaplo(); return; }
        pzHuzMent(sor.dataset.pztid, nap, [...c.children].map(r => r.dataset.pztid));
    }
    document.addEventListener('pointerdown', e => {
        if(huz || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const sor = e.target.closest('#pzNaplo .pz-huzhato .pz-nap-sorok[data-pznap] > [data-pztid]'); if(!sor) return;
        jel = { sor, x: e.clientX, y: e.clientY, tip: e.pointerType };
        if(e.pointerType !== 'mouse') jel.ido = setTimeout(() => { if(jel && jel.sor === sor) indit(sor, jel.x, jel.y), gorget(); }, 380);
    });
    document.addEventListener('pointermove', e => {
        if(huz){ e.preventDefault(); mozgat(e.clientX, e.clientY); return; }
        if(!jel) return;
        const d = Math.hypot(e.clientX - jel.x, e.clientY - jel.y);
        if(jel.tip === 'mouse'){ if(d > 6){ const s = jel.sor; indit(s, e.clientX, e.clientY); gorget(); } }
        else { jel.x = e.clientX; jel.y = e.clientY; if(d > 10 && !huz){ clearTimeout(jel.ido); jel = null; } }
    });
    document.addEventListener('pointerup', () => vege(true));
    document.addEventListener('pointercancel', () => vege(false));
    document.addEventListener('keydown', e => { if(e.key === 'Escape' && huz) vege(false); });
    // húzás közben a lap ne görögjön az ujjal, és ne jöjjön fel a hosszú nyomás menüje
    document.addEventListener('touchmove', e => { if(huz) e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', e => { if(jel || huz) e.preventDefault(); });
    // a húzás végén keletkező kattintás ne nyissa meg a tételt
    document.addEventListener('click', e => { if(elnyel && e.target.closest('#pzNaplo')){ e.stopPropagation(); e.preventDefault(); elnyel = false; } }, true);
})();
// A húzás eredménye: a cél nap tételei a képernyőn látott sorrendben. A tömbben a cél nap
// (és az áthúzott tétel régi) helyeire rakjuk vissza őket, a többi nap érintetlen marad.
function pzHuzMent(id, nap, ids){
    const ho = pzTHo, arr = pzTranz[ho], t = arr && arr.find(x => x.id === id);
    if(!t || nap.slice(0, 7) !== ho){ renderPzNaplo(); return; }
    // Csak a látott (átrendezett) tételek helyei cserélődnek; ha tárcára szűrsz, a többi tárca
    // aznapi tételei ott maradnak, ahol voltak.
    const lat = new Set(ids);
    const helyek = arr.map((x, i) => ((x.d === nap && lat.has(x.id)) || x === t) ? i : -1).filter(i => i >= 0);
    const novekvo = pzSz.rend === 'regi' ? ids : ids.slice().reverse();
    const elemek = novekvo.map(i => arr.find(x => x.id === i)).filter(Boolean);
    if(elemek.length !== helyek.length){ renderPzNaplo(); return; }
    if(t.d !== nap) t.d = nap;
    helyek.forEach((h, k) => { arr[h] = elemek[k]; });
    pzSaveTranz(ho);
    renderPzNaplo();
}

// ===== PÉNZÜGYEK IMPORT =====
// Egy teljes év beolvasása JSON-ból. A pénzügyi adat személyes: a böngésződből
// megy egyenesen a saját Firestore-odba, sehol máshol nem tároljuk.
// Alak: { "kezdo": { "2025": 4000000 }, "months": { "2025": [ {…}×12 ] } }
window.pzOpenImport = pzOpenImport;
function pzOpenImport(){
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal" style="max-width:640px;">
        <div class="modal-head"><h3>Pénzügyek import</h3><button class="modal-x" data-pzimpclose>&times;</button></div>
        <div class="modal-body">
            <p style="color:var(--muted);font-size:12px;margin:0 0 10px;">
                Illeszd be az év adatait tartalmazó JSON-t. A meglévő évek érintetlenül maradnak –
                csak a fájlban szereplő év(ek) íródnak felül.</p>
            <textarea id="pzImpTxt" rows="9" placeholder='{ "kezdo": { "2025": 4000000 }, "months": { "2025": [ … ] } }'
                style="width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--border);border-radius:9px;font-family:ui-monospace,Menlo,monospace;font-size:11px;"></textarea>
            <div id="pzImpMsg" style="font-size:12px;margin-top:9px;"></div>
        </div>
        <div class="modal-foot">
            <button class="btn" data-pzimpclose>Mégse</button>
            <button class="btn primary" id="pzImpGo" style="background:var(--blue);color:#fff;border-color:var(--blue);">Beolvasás</button>
        </div>
    </div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelectorAll('[data-pzimpclose]').forEach(b => b.addEventListener('click', close));
    ov.addEventListener('click', e => { if(e.target === ov) close(); });
    ov.querySelector('#pzImpGo').addEventListener('click', async () => {
        const msg = ov.querySelector('#pzImpMsg');
        try { await pzAdatBetolt(); }
        catch(err){ msg.innerHTML = `<span style="color:var(--red);">Nem olvasható be: ${esc(err.message)}.</span>`; return; }
        let obj;
        try { obj = JSON.parse(ov.querySelector('#pzImpTxt').value); }
        catch(err){ msg.innerHTML = `<span style="color:var(--red);">Nem érvényes JSON: ${esc(err.message)}</span>`; return; }
        const months = (obj && obj.months) || {};
        const years = Object.keys(months);
        if(!years.length){ msg.innerHTML = '<span style="color:var(--red);">Nincs "months" adat a fájlban.</span>'; return; }
        let n = 0;
        years.forEach(y => {
            const src = Array.isArray(months[y]) ? months[y] : [];
            const arr = PZ_MONTHS.map((_, i) => {
                const m = src[i] && typeof src[i] === 'object' ? src[i] : {};
                const out = {};
                // Csak az ismert mezőket vesszük át, számmá alakítva.
                PZ_FIELDS.forEach(f => { const v = pzNum(m[f]); if(v != null){ out[f] = v; n++; } });
                return out;
            });
            pzData.months[String(y)] = arr;
            const k = pzNum((obj.kezdo || {})[y]);
            if(k != null) pzData.kezdo[String(y)] = k;
        });
        savePenzugyekData();
        pzYear = +years[0] || pzYear;
        renderPenzugyek();
        msg.innerHTML = `<span style="color:var(--green);">Kész: ${esc(years.join(', '))} – ${n} érték beolvasva.</span>`;
        setTimeout(close, 1200);
    });
}

// ===== TRANZAKCIÓ-IMPORT (CSV) =====
// Más alkalmazásból (Spendee, Wallet, bankszámla-kivonat…) exportált tételek
// beolvasása a Naplóba. Egy fájl, egy ablak: az oszlopokat, a kategóriákat
// és a tárcákat felismeri, de mindegyik felülbírálható, mielőtt bármi íródna.
// Ugyanazt a fájlt kétszer beolvasva sem duplikál (lásd pzUjjlenyomat).
window.pzOpenTranzImport = pzOpenTranzImport;

// A szinkron a tervezőt is menti – ezért előbb biztosan betöltve kell lennie.
async function pzAdatBetolt(){
    pzCacheEllenor();
    if(pzAdatAllapot !== 'ok' || pzAdatUid !== pzUid()) await pzAdatToltes();
    if(pzAdatAllapot !== 'ok') throw new Error('a tervező adatai nem töltődtek be a szerverről, ezért most nem mentünk semmit (különben felülírnánk). Ellenőrizd a netet, és próbáld újra');
}

// --- CSV ---
function pzCsvSorok(szoveg){
    szoveg = szoveg.replace(/^﻿/, '');
    const elso = szoveg.split(/\r?\n/, 1)[0] || '';
    const jelolt = [';', ',', '\t', '|'];
    const hatarolo = jelolt.map(h => [h, elso.split(h).length]).sort((a,b) => b[1] - a[1])[0][0];
    const sorok = []; let sor = [], mezo = '', idezet = false;
    for(let i = 0; i < szoveg.length; i++){
        const c = szoveg[i];
        if(idezet){
            if(c === '"'){ if(szoveg[i+1] === '"'){ mezo += '"'; i++; } else idezet = false; }
            else mezo += c;
        } else if(c === '"') idezet = true;
        else if(c === hatarolo){ sor.push(mezo); mezo = ''; }
        else if(c === '\n' || c === '\r'){
            if(c === '\r' && szoveg[i+1] === '\n') i++;
            sor.push(mezo); mezo = '';
            if(sor.some(x => x.trim() !== '')) sorok.push(sor);
            sor = [];
        } else mezo += c;
    }
    sor.push(mezo); if(sor.some(x => x.trim() !== '')) sorok.push(sor);
    return { sorok, hatarolo };
}
const pzNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

// Oszlop-felismerés a fejléc alapján. A sorrend számít: az első találat nyer.
const PZ_IMP_MEZOK = [
    ['d', 'Dátum',        /^(date|datum|started date|completed date|transaction date|booking date|konyvelesi datum|ertek ?nap|tranzakcio datuma)$/],
    ['i', 'Időpont',      /^(time|ido|idopont|ora|transaction time|tranzakcio ideje)$/],
    ['o', 'Összeg',       /^(amount|osszeg|value|ertek|amount \(huf\)|osszeg \(huf\))$/],
    ['t', 'Típus',        /^(type|tipus|irany|income\/expense|transaction type)$/],
    ['k', 'Kategória',    /^(category|category name|kategoria|fokategoria|main category)$/],
    ['a', 'Alkategória',  /^(subcategory|sub ?category|alkategoria|custom_category)$/],
    ['m', 'Megjegyzés',   /^(note|notes|megjegyzes|description|leiras|kozlemeny|payee|merchant|partner|name|nev)$/],
    ['w', 'Tárca',        /^(wallet|account|penztarca|tarca|szamla|product|bank account)$/],
    ['p', 'Pénznem',      /^(currency|penznem|deviza)$/],
];
function pzOszlopTalal(fejlec){
    const n = fejlec.map(pzNorm), ki = {};
    for(const [k,, re] of PZ_IMP_MEZOK){
        const i = n.findIndex((h, j) => re.test(h) && !Object.values(ki).includes(j));
        ki[k] = i;
    }
    // ha csak egy „Time” oszlop van (benne dátum és idő), az a dátum is
    if(ki.d < 0 && ki.i >= 0){ ki.d = ki.i; ki.i = -1; }
    return ki;
}
// Időpont egy dátum-idő vagy idő szövegből: "2026-10-24 13:45:12", "13:45", "1:05 PM" → "HH:MM".
function pzIdoBont(s){
    const m = String(s || '').match(/(?:^|[^\d])(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*(am|pm|de\.?|du\.?)?/i); if(!m) return '';
    let h = +m[1]; const p = (m[3] || '').toLowerCase();
    if((p === 'pm' || p.startsWith('du')) && h < 12) h += 12;
    if((p === 'am' || p.startsWith('de')) && h === 12) h = 0;
    if(h > 23 || +m[2] > 59) return '';
    return String(h).padStart(2, '0') + ':' + m[2];
}
const pzMostIdo = () => { const x = new Date(); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };

// Dátum: a mintákból választjuk ki a formátumot, amelyik MINDEGYIKRE illik.
// A 03/04/2026 önmagában kétértelmű – ezért nem soronként döntünk.
const PZ_DATUM_FORMA = [
    ['ymd', 'ÉÉÉÉ-HH-NN', /^(\d{4})[-./ ]\s?(\d{1,2})[-./ ]\s?(\d{1,2})/, m => [m[1], m[2], m[3]]],
    ['dmy', 'NN.HH.ÉÉÉÉ', /^(\d{1,2})[-./ ]\s?(\d{1,2})[-./ ]\s?(\d{4})/, m => [m[3], m[2], m[1]]],
    ['mdy', 'HH/NN/ÉÉÉÉ', /^(\d{1,2})[-./ ]\s?(\d{1,2})[-./ ]\s?(\d{4})/, m => [m[3], m[1], m[2]]],
];
function pzDatumBont(s, forma){
    const f = PZ_DATUM_FORMA.find(x => x[0] === forma); if(!f) return null;
    const m = String(s || '').trim().match(f[2]); if(!m) return null;
    const [y, mo, d] = f[3](m).map(Number);
    if(mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null;
    if(d > new Date(y, mo, 0).getDate()) return null;
    return `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
function pzDatumForma(minta){
    const jo = PZ_DATUM_FORMA.map(([k]) => [k, minta.filter(s => pzDatumBont(s, k)).length]);
    jo.sort((a,b) => b[1] - a[1]);
    return jo[0][1] ? jo[0][0] : 'ymd';
}
// Összeg: "1 234,56", "1,234.56", "-4200", "4 200 Ft", "(4200)" mind érthető.
function pzOsszegBont(s){
    let x = String(s == null ? '' : s).trim();
    if(!x) return null;
    const neg = /^\(.*\)$/.test(x) || /^-|^−|-$/.test(x.replace(/[^\d\-−()]/g, '').replace(/^\(/,''));
    x = x.replace(/[^\d.,]/g, '');
    if(!x) return null;
    const vesszo = x.lastIndexOf(','), pont = x.lastIndexOf('.');
    if(vesszo >= 0 && pont >= 0){
        const tized = vesszo > pont ? ',' : '.';
        x = x.split(tized === ',' ? '.' : ',').join('').replace(tized, '.');
    } else if(vesszo >= 0){
        x = /^\d{1,3}(,\d{3})+$/.test(x) ? x.replace(/,/g, '') : x.replace(',', '.');
    } else if(pont >= 0){
        x = /^\d{1,3}(\.\d{3})+$/.test(x) ? x.replace(/\./g, '') : x;
    }
    const n = parseFloat(x);
    if(isNaN(n)) return null;
    return (neg ? -1 : 1) * n;
}
// Típus-oszlop értéke → 'ki' / 'bev' / null (null = az előjel dönt).
function pzTipusBont(s){
    const n = pzNorm(s);
    if(/^(expense|expenses|kiadas|koltseg|debit|terheles|out|-)$/.test(n)) return 'ki';
    if(/^(income|bevetel|credit|jovairas|in|\+)$/.test(n)) return 'bev';
    return null;
}
// Ujjlenyomat: nap, irány, összeg, megjegyzés. A kategória szándékosan nincs
// benne – ha a második importnál másképp párosítod, attól még ugyanaz a tétel.
const pzUjjlenyomat = t => [t.d, t.t, Math.round(t.o), pzNorm(t.m)].join('|');

// ===== Kategória-szabályok =====
// torzs.szabalyok: [{ id, m: kulcsszó, t: 'ki'|'bev', k, a }]. Ha a tétel
// megjegyzése tartalmazza a kulcsszót (kis-nagybetű és ékezet nélkül), az
// import és az Új tétel ablak magától ebbe a kategóriába sorolja.
const pzSzabalyok = () => pzTorzsGet().szabalyok;
function pzSzabalyKeres(t, m){
    const n = pzNorm(m); if(!n || (t !== 'ki' && t !== 'bev')) return null;
    // a szolgáltatói profilon beállított alapkategória mindennél erősebb (az összevont nevekre is érvényes)
    { const sz = pzSzolgOf(m); if(sz && sz.kat){ const [k, a] = String(sz.kat).split('\u241E'); if(pzKatOf(t, k)) return { id:'__szolg', m: pzNevRovid(sz.nev || sz.n || m), t, k, a: a || '', szolg: true }; } }
    // A hosszabb (pontosabb) kulcsszó nyer: "wolt market" előbb, mint "wolt".
    const szavak = ' ' + n.replace(/[^a-z0-9]+/g, ' ') + ' ', teljes = r => n.includes(pzNorm(r.m));
    const szoIll = r => { const e = pzNorm(r.m).split(' ')[0]; return r.auto && e.length >= 4 && szavak.includes(' ' + e + ' '); };   // tanult szabály: az első szó is elég
    return pzSzabalyok().filter(r => r.t === t && r.m && (teljes(r) || szoIll(r)) && pzKatOf(t, r.k))
        .sort((a, b) => (teljes(b) - teljes(a)) || pzNorm(b.m).length - pzNorm(a.m).length)[0] || null;
}
// Javasolt kulcsszó egy megjegyzésből: az első "értelmes" szavak, számok és
// kártyaszám-töredékek nélkül (pl. "WOLT 1234 BUDAPEST" → "wolt").
const pzSzabalyJavas = m => (pzNorm(m).replace(/[0-9*#\/.,:;()\-_]+/g, ' ').split(' ').filter(w => w.length >= 3)[0] || '').slice(0, 30);
const pzKatSzo = (k, a) => k + (a ? ' › ' + a : '');
// Tanuló szabály: amikor egy tételt kézzel más kategóriába sorolsz, a szolgáltató neve (az első két értelmes szó)
// szabályként megjegyződik (auto:true), így az import, az Új tétel és a Quick (Apple Pay) legközelebb magától oda sorolja.
// Kézzel felvett szabályt nem ír felül; a tanult szabályt az újabb besorolás frissíti.
const pzSzabalyKulcs = m => pzNorm(pzNevRovid(m || '')).replace(/\s+[–—-]\s.*$/, '').replace(/[0-9*#\/.,:;()_'’"+&-]+/g, ' ')
    .split(/\s+/).filter(w => w.length >= 2).slice(0, 2).join(' ').slice(0, 30);
let pzSzabTanulId = 0;
function pzSzabalyTanul(t, csendes){
    if(!t || (t.t !== 'ki' && t.t !== 'bev') || !t.k || !t.m) return;
    const tip = t.t, kulcs = pzSzabalyKulcs(t.m); if(kulcs.length < 3) return;
    const l = pzSzabalyok(), van = pzSzabalyKeres(tip, t.m);
    if(van && van.k === t.k && (van.a || '') === (t.a || '')){ return; }
    if(van && !van.auto) return;                                   // kézi szabály: nem írjuk felül
    const r = van || l.find(x => x.t === tip && pzNorm(x.m) === kulcs);
    if(r){ r.k = t.k; r.a = t.a || ''; r.auto = true; r.db = (r.db || 0) + 1; r.ut = pzMaStr(); }
    else l.push({ id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), m: kulcs, t: tip, k: t.k, a: t.a || '', auto: true, db: 1, ut: pzMaStr() });
    clearTimeout(pzSzabTanulId); pzSzabTanulId = setTimeout(() => pzSaveTorzs(), 400);
    if(!csendes && typeof stoaToast === 'function') stoaToast(`Megjegyeztem: „${kulcs}” → ${pzKatSzo(t.k, t.a)}`);
}
function pzSzabalyModal(){
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    let tip = 'ki', q = '', szuro = 'mind';
    const katOpciok = t => pzLista(t).flatMap(k => [[k.n, k.n], ...(k.al || []).map(a => [k.n + '\u241E' + a, `${k.n} › ${a}`])]);
    const opt = (t, v) => { const l = katOpciok(t); if(v && !l.some(o => o[0] === v)) l.unshift([v, v.replace('\u241E', ' › ') + ' (nincs meg)']); return l.map(([o, n]) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(n)}</option>`).join(''); };
    const sorok = () => pzSzabalyok().map((r, i) => ({ r, i })).filter(({ r }) => (szuro === 'mind' || (szuro === 'auto') === !!r.auto)
        && (!q || pzNorm(r.m + ' ' + r.k + ' ' + (r.a || '')).includes(pzNorm(q))))
        .sort((a, b) => (b.r.ut || '').localeCompare(a.r.ut || '') || a.r.m.localeCompare(b.r.m));
    const listaHtml = () => { const l = sorok();
        return l.length ? l.map(({ r, i }) => { const k = pzKatOf(r.t, r.k) || {};
            return `<div class="pz-szl2" data-i="${i}">${pzIk(k.i || 'cimke', k.c || 'szurke')}
                <input type="text" class="m" data-szm value="${esc(r.m)}" maxlength="40" aria-label="Kulcsszó">
                <span class="nyil">→</span><select data-szk aria-label="Kategória">${opt(r.t, r.k + (r.a ? '\u241E' + r.a : ''))}</select>
                <span class="jel ${r.auto ? 'auto' : ''}" title="${r.auto ? 'Besorolásból tanulta' + (r.ut ? ', utoljára ' + esc(r.ut) : '') : 'Kézzel felvett szabály'}">${r.auto ? 'tanult' : 'kézi'}</span>
                <button type="button" class="pz-torol" data-pzszabdel="${i}" title="Törlés">×</button></div>`; }).join('')
            : `<div class="pz-ures">${pzSzabalyok().length ? 'Nincs találat.' : 'Még nincs szabályod. Ha egy tételt átsorolsz, a szabály magától létrejön.'}</div>`; };
    const db = f => pzSzabalyok().filter(r => f === 'mind' || (f === 'auto') === !!r.auto).length;
    const rajz = () => {
        ov.innerHTML = `<div class="modal pz-modal pz-szab-modal" style="max-width:640px;">
            <div class="modal-head"><h3>Kategória-szabályok</h3><button class="modal-x" data-pzx>&times;</button></div>
            <div class="modal-body">
                <p class="pz-sec-note" style="margin:0 0 10px;line-height:1.5;">Ha a tétel nevében szerepel a kulcsszó, az import, az Új tétel és a Quick (Apple Pay) magától ebbe a kategóriába sorolja. Amit kézzel átsorolsz, azt <b>megjegyzi</b> („tanult”).</p>
                <div class="pz-szab-szur"><input type="search" id="pzSzQ" placeholder="Keresés kulcsszóra vagy kategóriára…" value="${esc(q)}">
                    ${[['mind', 'Mind'], ['auto', 'Tanult'], ['kezi', 'Kézi']].map(([k, n]) => `<button type="button" class="pz-chip${szuro === k ? ' on' : ''}" data-pzszf="${k}">${n} <em>${db(k)}</em></button>`).join('')}</div>
                <div class="pz-szab-lista" id="pzSzL">${listaHtml()}</div>
                <details class="pz-szab-uj"><summary>+ Új szabály kézzel</summary>
                <div class="pz-seg2" style="margin:10px 0;"><button data-pzszabtip="ki"${tip === 'ki' ? ' class="on"' : ''}>Kiadás</button><button data-pzszabtip="bev"${tip === 'bev' ? ' class="on"' : ''}>Bevétel</button></div>
                <div class="pz-form2"><label>Ha a név tartalmazza<input type="text" id="pzSzM" placeholder="pl. wolt" maxlength="40"></label>
                    <label>Kategória<select id="pzSzK">${opt(tip, '')}</select></label></div>
                <div class="pz-hiba" id="pzSzH"></div>
                <button type="button" class="btn primary" id="pzSzAdd" style="background:var(--blue);color:#fff;border-color:var(--blue);border-radius:999px;">Szabály hozzáadása</button></details>
                ${pzSzabalyok().length ? `<div class="pz-szab-alk"><span>A már rögzített idei tételekre is alkalmazható.</span><button type="button" class="btn" id="pzSzAlk">Alkalmazás a meglévő tételekre</button></div>` : ''}
            </div>
            <div class="modal-foot"><button class="btn primary" data-pzx style="background:var(--blue);color:#fff;border-color:var(--blue);">Kész</button></div></div>`;
    };
    rajz();
    document.body.appendChild(ov);
    ov.addEventListener('input', e => { if(e.target.id === 'pzSzQ'){ q = e.target.value; ov.querySelector('#pzSzL').innerHTML = listaHtml(); } });
    ov.addEventListener('change', e => {
        const sor = e.target.closest('.pz-szl2'); if(!sor) return; const r = pzSzabalyok()[+sor.dataset.i]; if(!r) return;
        if(e.target.matches('[data-szm]')){ const v = e.target.value.trim(); if(pzNorm(v).length >= 2) r.m = v; else e.target.value = r.m; }
        if(e.target.matches('[data-szk]')){ const [k, a] = e.target.value.split('\u241E'); r.k = k; r.a = a || ''; }
        delete r.auto; r.ut = pzMaStr(); pzSaveTorzs();                       // amit kézzel szerkesztesz, kézi szabály lesz
        const j = sor.querySelector('.jel'); if(j){ j.className = 'jel'; j.textContent = 'kézi'; }
    });
    ov.addEventListener('click', async e => {
        if(e.target === ov || e.target.closest('[data-pzx]')){ ov.remove(); pzFrissit(); return; }
        const f = e.target.closest('[data-pzszf]'); if(f){ szuro = f.dataset.pzszf; rajz(); return; }
        const tb = e.target.closest('[data-pzszabtip]'); if(tb){ tip = tb.dataset.pzszabtip; rajz(); ov.querySelector('.pz-szab-uj').open = true; return; }
        const d = e.target.closest('[data-pzszabdel]');
        if(d){ pzSzabalyok().splice(+d.dataset.pzszabdel, 1); pzSaveTorzs(); rajz(); return; }
        if(e.target.closest('#pzSzAdd')){
            const m = ov.querySelector('#pzSzM').value.trim(), [k, a] = ov.querySelector('#pzSzK').value.split('\u241E');
            if(pzNorm(m).length < 2){ ov.querySelector('#pzSzH').textContent = 'Adj meg legalább 2 betűs kulcsszót.'; return; }
            pzSzabalyMent(tip, m, k, a || '');
            rajz(); return;
        }
        if(e.target.closest('#pzSzAlk')){
            const b = e.target.closest('#pzSzAlk'); b.disabled = true; b.textContent = 'Hónapok betöltése…';
            const r = await pzSzabalyAlkalmaz();
            b.textContent = r ? `${r} tétel átsorolva` : 'Nem volt mit átsorolni';
        }
    });
}
function pzSzabalyMent(t, m, k, a){
    const l = pzSzabalyok(), van = l.find(r => r.t === t && pzNorm(r.m) === pzNorm(m));
    if(van){ Object.assign(van, { k, a, ut: pzMaStr() }); delete van.auto; }
    else l.push({ id: 'r' + Date.now().toString(36), m: m.trim(), t, k, a, ut: pzMaStr() });
    pzSaveTorzs();
}
// A szabályok a már rögzített tételekre is: az idei hónapok (ma-ig), előbb rákérdezve.
async function pzSzabalyAlkalmaz(){
    const ma = pzMaHo(), hok = [];
    for(let h = ma.slice(0, 4) + '-01'; h <= ma; h = pzHoLep(h, 1)) hok.push(h);
    await Promise.all(hok.map(h => pzLoadTranz(h)));
    const valt = [];
    for(const h of hok) for(const t of pzTranz[h] || []){
        const r = pzSzabalyKeres(t.t === 'bev' ? 'bev' : t.t === 'atu' ? '' : 'ki', t.m);
        if(r && (t.k !== r.k || (t.a || '') !== (r.a || ''))) valt.push([h, t, r]);
    }
    if(!valt.length) return 0;
    if(!confirm(`${valt.length} tétel kerülne másik kategóriába a szabályaid szerint. Átsorolod őket?`)) return 0;
    const erint = new Set();
    for(const [h, t, r] of valt){ t.k = r.k; t.a = r.a || ''; erint.add(h); }
    for(const h of erint){ pzSaveTranz(h); pzSyncTervezo(h); }
    return valt.length;
}

// ===== Ismétlődő fizetések felismerése =====
// Ugyanaz a partner (a megjegyzés számok nélkül) legalább két különböző
// hónapban, ±15%-on belüli összeggel, és a legutóbbi az elmúlt két hónapban
// volt → valószínűleg előfizetés. Amit már felvettél, vagy amire azt mondtad,
// hogy nem az (torzs.ismNem), azt nem ajánljuk újra.
const pzIsmKulcs = m => pzNorm(m).replace(/[0-9]+/g, ' ').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28);
function pzIsmetlodoJeloltek(){
    const csop = new Map(), ma = pzMaHo(), hatar = pzHoLep(ma, -2);
    for(const [ho, lista] of Object.entries(pzTranz)) for(const t of lista || []){
        if(!pzKi(t) || t.elo || String(t.id).startsWith('fix_') || !(t.o > 0)) continue;
        const k = pzIsmKulcs(t.m); if(k.length < 3) continue;
        (csop.get(k) || csop.set(k, []).get(k)).push({ ho, t });
    }
    const t0 = pzTorzsGet(), nem = new Set(t0.ismNem || []);
    const van = new Set(t0.elofiz.flatMap(x => [x.n, ...(x.al || [])].map(pzIsmKulcs)));
    const ki = [];
    for(const [k, l] of csop){
        if(nem.has(k) || van.has(k) || [...van].some(v => v && (k.includes(v) || v.includes(k)))) continue;
        const hok = new Set(l.map(x => x.ho)); if(hok.size < 2) continue;
        const ossz = l.map(x => x.t.o), min = Math.min(...ossz), max = Math.max(...ossz);
        if(max > min * 1.15) continue;
        // Egy hónapban legfeljebb egyszer – a napi kávé nem előfizetés.
        if(l.length > hok.size * 1.2) continue;
        const ut = l.slice().sort((a, b) => String(b.t.d).localeCompare(String(a.t.d)))[0];
        if(ut.ho < hatar) continue;
        const napok = l.map(x => +String(x.t.d).slice(8, 10)).sort((a, b) => a - b);
        ki.push({ kulcs: k, n: (ut.t.m || k).replace(/\s+\d[\d\s*#]*$/, '').slice(0, 40), o: ut.t.o, nap: napok[Math.floor(napok.length / 2)] || 1, k: ut.t.k || '', db: hok.size });
    }
    return ki.sort((a, b) => b.db - a.db || b.o - a.o);
}
function pzIsmetlodoModal(jeloltek, utana){
    if(!jeloltek.length) return;
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:560px;">
        <div class="modal-head"><h3>Ismétlődő fizetések</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body">
            <p class="pz-sec-note" style="margin:0 0 12px;line-height:1.55;">Ezek havonta, hasonló összeggel jönnek – előfizetésnek tűnnek. A kipipáltak felkerülnek az Előfizetések közé, és a Hónap oldalon a fix kifizetéseknél látszanak.</p>
            ${jeloltek.map((x, i) => `<label class="pz-ism-sor"><input type="checkbox" data-pzism="${i}" checked>
                <span class="n"><input type="text" data-pzismn="${i}" value="${esc(x.n)}" maxlength="40"><em>${pzFt(x.o)} Ft · havonta ~${x.nap}-én · ${x.db} hónapban · ${esc(x.k || 'Egyéb')}</em></span></label>`).join('')}
        </div>
        <div class="modal-foot"><button class="btn" data-pzismnem>A kijelöltek nem előfizetések</button><span style="flex:1"></span><button class="btn" data-pzx>Később</button>
            <button class="btn primary" data-pzismok style="background:var(--blue);color:#fff;border-color:var(--blue);">Felvétel előfizetésnek</button></div></div>`;
    document.body.appendChild(ov);
    const zar = () => { ov.remove(); if(utana) utana(); };
    const kijelolt = () => jeloltek.map((x, i) => ov.querySelector(`[data-pzism="${i}"]`).checked ? { ...x, n: ov.querySelector(`[data-pzismn="${i}"]`).value.trim() || x.n } : null).filter(Boolean);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        if(e.target.closest('[data-pzismnem]')){
            const t = pzTorzsGet(); t.ismNem = [...new Set([...(t.ismNem || []), ...kijelolt().map(x => x.kulcs)])];
            pzSaveTorzs(); zar(); return;
        }
        if(e.target.closest('[data-pzismok]')){
            const l = kijelolt(); if(!l.length) return zar();
            const t = pzTorzsGet(), erint = new Set();
            for(const x of l){
                t.elofiz.push({ n: x.n, o: x.o, nap: x.nap, k: x.k });
                // A már rögzített tételei is az előfizetéshez kötődnek (a Hónapon "rögzítve" látszik).
                for(const [ho, lista] of Object.entries(pzTranz)) for(const y of lista || [])
                    if(pzKi(y) && !y.elo && pzIsmKulcs(y.m) === x.kulcs){ y.elo = pzSlug(x.n); erint.add(ho); }
            }
            pzSaveTorzs(); for(const h of erint) pzSaveTranz(h);
            zar(); pzFrissit();
        }
    });
}
// Az Előfizetések oldalon és import után: az idei hónapokat átnézi.
async function pzIsmetlodoKeres(){
    const ma = pzMaHo(), hok = [];
    for(let i = 0; i < 4; i++) hok.push(pzHoLep(ma, -i));
    await Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null)));
    return pzIsmetlodoJeloltek();
}

// ===== Rendszeres kiadások kijelölése =====
// Az elmúlt 3 hónap kiadásai kereskedőnként; soronként — / Fix / Előfizetés. A jelölés azonnal
// felveszi (vagy törli) a tételt az Előfizetések listájában (fajta: fix | elofiz), és a tranzakciókat hozzáköti (elo).
async function pzRendszModal(szuro){
    const ma = pzMaHo(), hok = [ma, pzHoLep(ma, -1), pzHoLep(ma, -2)];
    await Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null)));
    const torzs = pzTorzsGet(), lista = torzs.elofiz;
    const csop = new Map();
    for(const ho of hok) for(const t of pzTranz[ho] || []){
        if(!pzKi(t) || !(t.o > 0) || String(t.id).startsWith('fix_')) continue;
        const k = pzIsmKulcs(t.m || '') || pzIsmKulcs(t.a || t.k || ''); if(k.length < 3) continue;
        (csop.get(k) || csop.set(k, []).get(k)).push({ ho, t });
    }
    const sorok = [], hasznalt = new Set();
    for(const [k, l] of csop){
        const ut = l.slice().sort((a, b) => String(b.t.d).localeCompare(String(a.t.d)))[0].t;
        const hk = new Set(l.map(x => x.ho)), ossz = l.map(x => x.t.o), min = Math.min(...ossz), max = Math.max(...ossz);
        const napok = l.map(x => +String(x.t.d).slice(8, 10)).sort((a, b) => a - b);
        const x = lista.find(y => !hasznalt.has(y) && (l.some(z => z.t.elo && z.t.elo === pzSlug(y.n)) || [y.n, ...(y.al || [])].some(v => pzIsmKulcs(v) === k))) || null;
        if(x) hasznalt.add(x);
        sorok.push({ kulcs: k, n: x ? x.n : (pzNevTiszta(ut.m || '') || ut.m || ut.a || ut.k || k).replace(/\s+\d[\d\s*#]*$/, '').slice(0, 40),
            o: ut.o, nap: napok[Math.floor(napok.length / 2)] || 1, k: ut.k || '', a: ut.a || '', db: hk.size, ossz: ossz.reduce((a, b) => a + b, 0),
            jav: hk.size >= 2 && max <= min * 1.15 && l.length <= hk.size * 1.2, tl: l, x });
    }
    for(const x of lista) if(!hasznalt.has(x)) sorok.push({ kulcs: '', n: x.n, o: x.o || 0, nap: x.nap || 1, k: x.k || '', a: '', db: 0, ossz: 0, jav: false, tl: [], x });
    const fajta = r => r.x ? pzElofizFajta(r.x) : '';
    let f = szuro === 'fix' || szuro === 'elofiz' ? szuro : (sorok.some(r => r.jav || r.x) ? 'jav' : 'mind'), q = '', valt = false;
    const erint = new Set();
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal pz-rk"><div class="modal-head"><h3>Rendszeres kiadások kijelölése</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body"><p class="pz-sec-note pz-rk-sub">Az elmúlt 3 hónap kiadásai kereskedőnként. Jelöld meg, melyik fix kiadás és melyik előfizetés.</p>
            <div class="pz-rk-bar"><input type="search" class="pz-rk-q" placeholder="Keresés név, kategória, összeg…" aria-label="Keresés"><div class="pz-rk-chipek"></div></div>
            <div class="pz-rk-lista"></div></div>
        <div class="modal-foot pz-rk-foot"><div class="pz-rk-sum"></div><button type="button" class="link pz-rk-kezi" data-pzrkkezi>Kézzel adom hozzá</button>
            <button class="btn primary" data-pzx style="background:var(--blue);color:#fff;border-color:var(--blue);">Kész</button></div></div>`;
    document.body.appendChild(ov);
    const listaEl = ov.querySelector('.pz-rk-lista');
    const illik = r => { if(!q) return true; const sz = pzNorm([r.n, r.k, r.a].join(' ')), o = String(Math.round(r.o));
        return q.split(/\s+/).every(w => sz.includes(w) || o.includes(w.replace(/\s/g, ''))); };
    const szur = r => f === 'jav' ? (r.jav || !!r.x) : f === 'fix' ? fajta(r) === 'fix' : f === 'elofiz' ? fajta(r) === 'elofiz' : f === 'nincs' ? !r.x : true;
    const rajz = () => {
        const db = k => sorok.filter(r => k === 'jav' ? (r.jav || !!r.x) : k === 'fix' ? fajta(r) === 'fix' : k === 'elofiz' ? fajta(r) === 'elofiz' : k === 'nincs' ? !r.x : true).length;
        ov.querySelector('.pz-rk-chipek').innerHTML = [['jav', 'Javasolt'], ['mind', 'Mind'], ['fix', 'Fix'], ['elofiz', 'Előfizetés'], ['nincs', 'Jelöletlen']]
            .map(([k, n]) => `<button type="button" class="pz-chip${f === k ? ' on' : ''}" data-pzrkf="${k}">${n}<em>${db(k)}</em></button>`).join('');
        const l = sorok.filter(r => szur(r) && illik(r)).sort((a, b) => (b.jav - a.jav) || (b.db - a.db) || (b.ossz - a.ossz) || (b.o - a.o));
        listaEl.innerHTML = l.length ? l.map(r => { const i = sorok.indexOf(r), fj = fajta(r), ik = pzIkon(r.k);
            const al = [r.a ? r.k + ' · ' + r.a : r.k, `${r.nap}.`, r.db ? `${r.db}/3 hónap` : 'kézzel felvett'].filter(Boolean).map(esc).join(' · ');
            return `<div class="pz-rk-sor">${pzNevLogo(r.n, 'pz-rk-lg') || pzIk(ik.i, ik.c)}
                <span class="n"><b>${esc(r.n)}</b><span>${al}</span></span><b class="o">${pzFt(r.o)} Ft</b>
                <span class="pz-rk-seg" role="group" aria-label="Csoport">${[['', '—'], ['fix', 'Fix'], ['elofiz', 'Előfizetés']].map(([v, n]) =>
                    `<button type="button" data-pzrk="${i}|${v}" class="${fj === v ? 'on ' + (v || 'nincs') : ''}" aria-pressed="${fj === v}">${n}</button>`).join('')}</span></div>`; }).join('')
            : `<p class="pz-ures">${q ? 'Nincs találat.' : f === 'jav' ? 'Nincs javaslat – nézd meg a Mind listát.' : 'Nincs ilyen tétel.'}</p>`;
        const havi = fa => pzFt(lista.filter(x => pzElofizFajta(x) === fa).reduce((a, x) => a + pzElofizHaviResz(x), 0));
        ov.querySelector('.pz-rk-sum').innerHTML = `<span>Fix: <b>${havi('fix')} Ft/hó</b></span><span>Előfizetés: <b>${havi('elofiz')} Ft/hó</b></span>`;
    };
    const allit = (r, v) => {
        valt = true;
        if(!v){
            if(!r.x) return;
            const slug = pzSlug(r.x.n), ix = lista.indexOf(r.x); if(ix >= 0) lista.splice(ix, 1);
            for(const [ho, l] of Object.entries(pzTranz)) for(const t of l || []) if(t.elo === slug){ delete t.elo; erint.add(ho); }
            r.x = null; return;
        }
        if(r.x){ r.x.fajta = v; return; }
        r.x = { n: r.n, o: r.o, nap: r.nap, k: r.k, fajta: v }; lista.push(r.x);
        const slug = pzSlug(r.n);
        for(const { ho, t } of r.tl) if(!t.elo){ t.elo = slug; erint.add(ho); }
    };
    const zar = () => { ov.remove(); if(valt){ pzSaveTorzs(); for(const h of erint) pzSaveTranz(h); pzFrissit(); } };
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pzx]')) return zar();
        if(e.target.closest('[data-pzrkkezi]')){ zar(); pzNyilv = 'elofiz'; pzTorzsModal(null, { fajta: f === 'elofiz' ? 'elofiz' : 'fix' }); return; }
        const c = e.target.closest('[data-pzrkf]'); if(c){ f = c.dataset.pzrkf; rajz(); return; }
        const b = e.target.closest('[data-pzrk]');
        if(b){ const [i, v] = b.dataset.pzrk.split('|'); allit(sorok[+i], v); rajz(); }
    });
    ov.querySelector('.pz-rk-q').addEventListener('input', e => { q = pzNorm(e.target.value.trim()); rajz(); });
    rajz();
}

// ===== Import ↔ meglévő tételek párosítása =====
// A bankok exportja ugyanarra a tételre más leírást / könyvelési napot adhat, és
// a felhasználó is átírhatja a megjegyzést – ezért a pontos ujjlenyomat mellett
// összeg + irány + ±3 nap + hasonló megjegyzés alapján is párosítunk.
const pzSzavak = m => new Set(pzNorm(m).replace(/[0-9]+/g, ' ').replace(/[^a-z ]+/g, ' ').split(' ').filter(w => w.length >= 3));
function pzMegjHasonlo(a, b){
    const A = pzSzavak(a), B = pzSzavak(b);
    if(!A.size || !B.size) return (!A.size && !B.size) ? 1 : 0;
    let k = 0; for(const w of A) if(B.has(w) || [...B].some(v => v.length >= 5 && w.length >= 5 && (v.startsWith(w) || w.startsWith(v)))) k++;
    return k / Math.min(A.size, B.size);
}
const pzImNapKul = (a, b) => Math.round(Math.abs(Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 864e5);
const pzIrany = t => t === 'bev' ? 'bev' : 'ki';
// 0 = nem egyezik; különben pontszám (nagyobb = biztosabb)
function pzParPont(uj, regi){
    if(pzIrany(uj.t) !== pzIrany(regi.t) || Math.round(uj.o) !== Math.round(regi.o || 0)) return 0;
    const nap = pzImNapKul(uj.d, regi.d); if(nap > 3) return 0;
    const ures = !pzSzavak(uj.m).size || !pzSzavak(regi.m).size;
    const h = pzMegjHasonlo(uj.m, regi.m);
    const ido = uj.ido && regi.ido && nap === 0 ? (uj.ido === regi.ido ? 4 : -2) : 0;
    if(h >= 0.5 || (nap <= 1 && h >= 0.25) || (nap === 0 && ures) || (ido > 0 && h >= 0.15)) return 10 + h * 5 - nap + ido;
    return 0;
}
// Párosítás: minden meglévő tétel legfeljebb egy importált sorral párosul.
// Visszaad: tömb (ugyanabban a sorrendben) → { szint:'pontos'|'valoszinu'|'', regi }
function pzImParosit(ujak, meglevok){
    const ki = ujak.map(() => ({ szint:'', regi:null })), foglalt = new Set();
    // 1) pontos: eredeti import-ujjlenyomat (f) vagy a jelenlegi ujjlenyomat egyezik
    const index = new Map();
    meglevok.forEach((r, i) => { for(const u of new Set([r.f, pzUjjlenyomat(r)].filter(Boolean))) (index.get(u) || index.set(u, []).get(u)).push(i); });
    ujak.forEach((t, j) => {
        const i = (index.get(pzUjjlenyomat(t)) || []).find(i => !foglalt.has(i));
        if(i != null){ foglalt.add(i); ki[j] = { szint:'pontos', regi:meglevok[i] }; }
    });
    // 2) valószínű: a legjobb pontszámú párok előre
    const jeloltek = [];
    const osszegSzerint = new Map();
    meglevok.forEach((r, i) => { if(!foglalt.has(i)){ const k = pzIrany(r.t) + Math.round(r.o || 0); (osszegSzerint.get(k) || osszegSzerint.set(k, []).get(k)).push(i); } });
    ujak.forEach((t, j) => {
        if(ki[j].szint) return;
        for(const i of osszegSzerint.get(pzIrany(t.t) + Math.round(t.o)) || []){ const p = pzParPont(t, meglevok[i]); if(p) jeloltek.push([p, j, i]); }
    });
    jeloltek.sort((a, b) => b[0] - a[0]);
    for(const [, j, i] of jeloltek){
        if(ki[j].szint || foglalt.has(i)) continue;
        foglalt.add(i); ki[j] = { szint:'valoszinu', regi:meglevok[i] };
    }
    return ki;
}

// ===== Meglévő duplikátumok keresése =====
// Csak olyan párokat jelez, ahol legalább az egyik importból jött ('i' azonosító),
// és a kettő nem ugyanabból az importból (ugyanabban a fájlban két egyforma kávé
// valódi lehet). Az import-köteg az azonosító első 9 karaktere ('i' + időbélyeg).
const pzImKoteg = t => /^i/.test(t.id || '') ? String(t.id).slice(0, 9) : '';
function pzDuplaPark(forras = pzTranz){
    const mind = [];
    for(const [h, lista] of Object.entries(forras)) for(const t of lista || []) if(t && t.t !== 'atu') mind.push({ h, t });
    const csop = new Map();
    for(const x of mind){ const k = pzIrany(x.t.t) + Math.round(x.t.o || 0); (csop.get(k) || csop.set(k, []).get(k)).push(x); }
    const jeloltek = [];
    for(const lista of csop.values()){
        if(lista.length < 2) continue;
        for(let a = 0; a < lista.length; a++) for(let b = a + 1; b < lista.length; b++){
            const A = lista[a].t, B = lista[b].t, kA = pzImKoteg(A), kB = pzImKoteg(B);
            if(!kA && !kB) continue;
            if(kA && kA === kB) continue;
            const pontos = (A.f && (A.f === B.f || A.f === pzUjjlenyomat(B))) || (B.f && B.f === pzUjjlenyomat(A)) || pzUjjlenyomat(A) === pzUjjlenyomat(B);
            const p = pontos ? 20 : pzParPont(A, B);
            if(p) jeloltek.push([p, lista[a], lista[b]]);
        }
    }
    jeloltek.sort((x, y) => y[0] - x[0]);
    const foglalt = new Set(), park = [];
    for(const [p, x, y] of jeloltek){
        if(foglalt.has(x.t.id) || foglalt.has(y.t.id)) continue;
        foglalt.add(x.t.id); foglalt.add(y.t.id);
        // a megtartandó: a kézzel rögzített, különben a régebbi import
        const [tart, torol] = !pzImKoteg(x.t) ? [x, y] : !pzImKoteg(y.t) ? [y, x] : (pzImKoteg(x.t) <= pzImKoteg(y.t) ? [x, y] : [y, x]);
        park.push({ pont:p, tart, torol });
    }
    return park.sort((a, b) => b.torol.t.d.localeCompare(a.torol.t.d));
}
async function pzOpenDuplaKereso(){
    if(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid){
        alert('Most egy munkatárs nézetében vagy – a duplikátumokat csak a saját naplódban kereshetem.'); return;
    }
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal pz-impmodal" style="max-width:760px;">
        <div class="modal-head"><h3>Duplikált tételek</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body" id="pzDuBody"><p class="pz-sec-note">Tételek betöltése…</p></div>
        <div class="modal-foot"><span id="pzDuAll" class="pz-kr-ossz"></span><button class="btn" data-pzx>Bezár</button>
            <button class="btn primary" id="pzDuGo" disabled style="background:var(--blue);color:#fff;border-color:var(--blue);">Kijelöltek törlése</button></div>
    </div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-pzx]')) ov.remove(); });
    // az elmúlt 24 hónap + ami már be van töltve
    const ma = pzMaHo(), hok = [];
    for(let i = -1; i < 24; i++) hok.push(pzHoLep(ma, -i));
    await Promise.all(hok.map(h => pzLoadTranz(h).catch(() => null)));
    if(!ov.isConnected) return;
    const park = pzDuplaPark(), jelolt = new Set(park.map((_, i) => i));
    const body = ov.querySelector('#pzDuBody'), gomb = ov.querySelector('#pzDuGo');
    const sor = (x, cimke) => `<div class="pz-du-t"><em>${cimke}</em><span>${esc(x.t.d)} · ${esc(x.t.k || '')}${x.t.a ? ' › ' + esc(x.t.a) : ''}</span><span class="pz-megj">${esc(x.t.m || '—')}</span></div>`;
    function rajz(){
        if(!park.length){ body.innerHTML = '<div class="pz-im-kesz"><b>✓ Nem találtam duplikált tételt</b><span>Az elmúlt 2 év tételeit néztem át.</span></div>'; gomb.disabled = true; return; }
        body.innerHTML = `<p class="pz-sec-note" style="margin:0 0 10px;line-height:1.55;">${park.length} gyanús párt találtam: azonos irány és összeg, legfeljebb 3 nap eltérés, hasonló megjegyzés, és legalább az egyik importból jött.
            Párosonként a <b>kézzel rögzített</b> (vagy a korábban importált) tétel marad meg – a kijelölt, áthúzott tétel törlődik.</p>
            <label class="pz-du-mind"><input type="checkbox" id="pzDuMind"${jelolt.size === park.length ? ' checked' : ''}> Mind kijelölve</label>
            <label class="pz-du-mind"><input type="checkbox" id="pzDuHat"> A törlés a tárcák egyenlegét is igazítsa</label>
            <div class="pz-du-lista">${park.map((p, i) => `<label class="pz-du-par${jelolt.has(i) ? ' on' : ''}"><input type="checkbox" data-pzdu="${i}"${jelolt.has(i) ? ' checked' : ''}>
                <div class="pz-du-o ${p.torol.t.t === 'bev' ? 'pz-up' : ''}">${p.torol.t.t === 'bev' ? '+' : '−'}${pzFt(p.torol.t.o)} Ft${p.pont >= 20 ? '' : '<small>valószínű</small>'}</div>
                <div>${sor(p.tart, 'marad')}${sor(p.torol, 'törlődik')}</div></label>`).join('')}</div>`;
        gomb.disabled = !jelolt.size;
        gomb.textContent = jelolt.size ? `${jelolt.size} tétel törlése` : 'Kijelöltek törlése';
    }
    rajz();
    body.addEventListener('change', e => {
        const t = e.target;
        if(t.dataset.pzdu != null){ t.checked ? jelolt.add(+t.dataset.pzdu) : jelolt.delete(+t.dataset.pzdu); rajz(); }
        else if(t.id === 'pzDuMind'){ jelolt.clear(); if(t.checked) park.forEach((_, i) => jelolt.add(i)); rajz(); }
    });
    gomb.addEventListener('click', async () => {
        if(!jelolt.size || !confirm(`Biztosan törlöd a kijelölt ${jelolt.size} duplikált tételt?`)) return;
        const hat = ov.querySelector('#pzDuHat')?.checked, all = ov.querySelector('#pzDuAll');
        gomb.disabled = true;
        const hoTorol = {}; let torzsValt = false;
        for(const i of jelolt){ const { h, t } = park[i].torol; (hoTorol[h] ||= new Set()).add(t.id); if(hat && pzTarcaHat(t, -1)) torzsValt = true; }
        try {
            const hok = Object.keys(hoTorol);
            for(let i = 0; i < hok.length; i++){
                const h = hok[i];
                all.textContent = `Mentés: ${pzHoNev(h)} (${i+1}/${hok.length})…`;
                pzTranz[h] = (pzTranz[h] || []).filter(x => !hoTorol[h].has(x.id));
                store.save(pzTKey() + '_' + h, pzTranz[h]);
                if(pzUid() && typeof window.sfSavePzTranz === 'function') await window.sfSavePzTranz(pzUid(), h, { tetelek: pzTranz[h] });
                pzSyncTervezo(h);
            }
            if(torzsValt) pzSaveTorzs();
            body.innerHTML = `<div class="pz-im-kesz"><b>✓ ${jelolt.size} duplikált tétel törölve</b><span>${hok.length} hónap frissült, a Tervező tény-oszlopai is.</span></div>`;
            ov.querySelector('.modal-foot').innerHTML = `<button class="btn primary" data-pzx style="background:var(--blue);color:#fff;border-color:var(--blue);">Kész</button>`;
            if(document.getElementById('page-penzugyek') && !document.getElementById('page-penzugyek').hidden) pzFrissit();
        } catch(err){
            gomb.disabled = false;
            all.innerHTML = `<span class="pz-hibaszo">A törlés megszakadt: ${esc(err.message || String(err))}</span>`;
        }
    });
}
window.pzOpenDuplaKereso = pzOpenDuplaKereso;
window.pzImParosit = pzImParosit; window.pzDuplaPark = pzDuplaPark; window.pzMegjRovid = pzMegjRovid;

function pzOpenTranzImport(){
    if(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid){
        alert('Most egy munkatárs nézetében vagy. A tételek csak a saját fiókodba importálhatók – válts vissza a saját nézetedre.');
        return;
    }
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pz-modal pz-impmodal" style="max-width:860px;">
        <div class="modal-head"><h3>Tranzakciók importálása</h3><button class="modal-x" data-pzx>&times;</button></div>
        <div class="modal-body" id="pzImBody">
            <p class="pz-sec-note" style="margin:0 0 12px;line-height:1.6;">
                CSV-fájl egy másik alkalmazásból vagy a bankodból (pl. Spendee, Wallet, Revolut, OTP-kivonat).
                Az oszlopokat, a kategóriákat és a tárcákat felismeri; beolvasás előtt mindegyiket átállíthatod.
                A tételek a <b>saját</b> naplódba kerülnek. A már meglévő tételeket felismeri és kihagyja – akkor is, ha a megjegyzést
                vagy a kategóriát azóta átírtad, vagy a bank 1–3 nap eltéréssel könyvelte.
                <button type="button" class="pz-link" data-pzduplabtn>Korábbi duplikátumok keresése ›</button></p>
            <label class="pz-im-fajl"><input type="file" id="pzImFajl" accept=".csv,.tsv,.txt,text/csv"><span>CSV-fájl kiválasztása…</span></label>
            <div id="pzImTart"></div>
        </div>
        <div class="modal-foot">
            <span id="pzImAll" class="pz-kr-ossz"></span>
            <button class="btn" data-pzx>Mégse</button>
            <button class="btn primary" id="pzImGo" disabled style="background:var(--blue);color:#fff;border-color:var(--blue);">Importálás</button>
        </div>
    </div>`;
    document.body.appendChild(ov);
    if(window.stoaAktiv && window.stoaAktiv()){
        // Stoa: lépésjelző (1 fájl → 2 párosítás és előnézet → 3 importálás)
        const lep = document.createElement('div'); lep.className = 'st-imp-lep';
        lep.innerHTML = '<span class="on"><i></i>Fájl</span><span><i></i>Párosítás · előnézet</span><span><i></i>Importálás</span>';
        ov.querySelector('.modal-body').prepend(lep);
        const all = () => { const tart = ov.querySelector('#pzImTart'), go = ov.querySelector('#pzImGo');
            const n = !tart || !tart.innerHTML.trim() ? 1 : go && !go.disabled ? 3 : 2;
            lep.querySelectorAll('span').forEach((x, i) => x.classList.toggle('on', i < n)); };
        new MutationObserver(all).observe(ov, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
    }
    const zar = () => ov.remove();
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-pzx]')) zar(); });

    // Állapot: a beolvasott táblázat, és a felhasználó döntései.
    let fejlec = [], adat = [], osz = {}, forma = 'ymd', kihagyDeviza = true, tarcaHat = false;
    // biztonsági zár: csak a legkorábbi meglévő tétel ELŐTTI napok tételei jönnek be (alapból bekapcsolva)
    let csakKorabbi = true, legkorabbi = '', korai = [], betoltHiba = [];   // legkorabbi: a határnap (szerkeszthető); korai: a legkorábbi meglévő tételek
    let katPar = {}, tarcaPar = {};      // forrás → cél ('' = nincs, '+' = új)
    let tetelek = [];                    // az utolsó előnézet tételei
    const megis = new Set();             // valószínű egyezések, amelyeket mégis importálni kell (index)

    const oszlopErtek = (sor, k) => osz[k] >= 0 ? String(sor[osz[k]] ?? '').trim() : '';

    function feldolgoz(){
        const hibak = { datum:0, osszeg:0, deviza:0 };
        const ki = [];
        for(const sor of adat){
            const d = pzDatumBont(oszlopErtek(sor, 'd'), forma);
            if(!d){ hibak.datum++; continue; }
            const o = pzOsszegBont(oszlopErtek(sor, 'o'));
            if(o == null || o === 0){ hibak.osszeg++; continue; }
            const deviza = oszlopErtek(sor, 'p').toUpperCase();
            if(kihagyDeviza && deviza && !/^(HUF|FT|FORINT)$/.test(deviza)){ hibak.deviza++; continue; }
            const t = pzTipusBont(oszlopErtek(sor, 't')) || (o < 0 ? 'ki' : 'bev');
            const ido = pzIdoBont(oszlopErtek(sor, 'i')) || pzIdoBont(oszlopErtek(sor, 'd'));
            ki.push({ d, t, o: Math.round(Math.abs(o)), ...(ido ? { ido } : {}), fk: oszlopErtek(sor, 'k'), fa: oszlopErtek(sor, 'a'),
                      m: oszlopErtek(sor, 'm').slice(0, 120), fw: oszlopErtek(sor, 'w') });
        }
        return { ki, hibak };
    }

    // Kategória-párosítás: pontos név, aztán alkategória-név (pl. "Tankolás" → Autó / Tankolás).
    function katAlap(tipus, forras){
        const n = pzNorm(forras);
        if(!n) return tipus === 'bev' ? ((pzKatOf('bev','Extra bevétel') || pzLista('bev')[0] || {}).n || '') : ((pzKatOf('ki','Egyéb') || {}).n || '');
        const fo = pzLista(tipus).find(k => pzNorm(k.n) === n);
        if(fo) return fo.n;
        const al = pzLista(tipus).find(k => (k.al || []).some(a => pzNorm(a) === n));
        if(al) return al.n + '\u241E' + al.al.find(a => pzNorm(a) === n);
        return '+';
    }
    function tarcaAlap(forras){
        const n = pzNorm(forras); if(!n) return '';
        const w = pzTorzsGet().penztarca.find(x => pzNorm(x.n) === n);
        return w ? w.id : '+';
    }

    // Kategória-párosítás forrás-főkategória + -alkategória alapján: ha a fő
    // megvan, azon belül keressük az alkategóriát (az "Egyéb" alkategória több
    // helyen is létezik, globálisan keresve rossz helyre kerülne).
    function katAlapPar(tipus, fk, fa){
        const fo = pzLista(tipus).find(k => pzNorm(k.n) === pzNorm(fk));
        if(fo){ const al = (fo.al || []).find(a => pzNorm(a) === pzNorm(fa)); return al ? fo.n + '\u241E' + al : fo.n; }
        return katAlap(tipus, fk || fa);
    }

    function rajz(){
        const tart = ov.querySelector('#pzImTart');
        if(!adat.length){ tart.innerHTML = ''; return; }
        const { ki, hibak } = feldolgoz();
        // az új forrás-kategóriák és -tárcák alapértelmezett párosítása
        for(const t of ki){
            const kk = t.t + '|' + t.fk + '|' + t.fa;
            if(!(kk in katPar)) katPar[kk] = katAlapPar(t.t, t.fk, t.fa);
            if(!(t.fw in tarcaPar)) tarcaPar[t.fw] = tarcaAlap(t.fw);
        }
        const forrasKatok = [...new Set(ki.map(t => t.t + '|' + t.fk + '|' + t.fa))].sort();
        const forrasTarcak = [...new Set(ki.map(t => t.fw))].filter(Boolean).sort();
        const db = k => ki.filter(t => t.t + '|' + t.fk + '|' + t.fa === k).length;

        // ismétlődés-szűrés a meglévő hónapokkal szemben (betöltés után, lásd betoltHonapok)
        const meglevok = Object.values(pzTranz).flatMap(l => l || []).filter(Boolean);
        const parok = pzImParosit(ki, meglevok);
        tetelek = ki.map((t, i) => { const szab = pzSzabalyKeres(t.t === 'bev' ? 'bev' : 'ki', t.m);
            const x = szab ? { ...t, szab } : t, p = parok[i];
            if(csakKorabbi && legkorabbi && t.d >= legkorabbi) return { ...x, dup:true, kes:true };   // a meglévő időszakba esik: kimarad
            if(p.szint === 'pontos') return { ...x, dup:true, regi:p.regi };
            if(p.szint === 'valoszinu') return { ...x, dup:!megis.has(i), val:true, idx:i, regi:p.regi };
            return x; });
        const uj = tetelek.filter(t => !t.dup);
        const pontosDb = tetelek.filter(t => t.dup && !t.val && !t.kes).length, valok = tetelek.filter(t => t.val), kesDb = tetelek.filter(t => t.kes).length;
        const potol = tetelek.filter(t => t.dup && t.regi && t.ido && !t.regi.ido);   // a meglévő párba beírjuk az időpontot
        const hok = [...new Set(uj.map(t => t.d.slice(0,7)))].sort();
        const be = uj.filter(t => t.t === 'bev').reduce((s,t) => s + t.o, 0), kia = uj.filter(t => t.t !== 'bev').reduce((s,t) => s + t.o, 0);

        const opt = (ertek, lista) => lista.map(([v,l]) => `<option value="${esc(v)}"${v===ertek?' selected':''}>${esc(l)}</option>`).join('');
        const katOpciok = tipus => [['+', '+ új kategória ebből a névből'], ...pzLista(tipus).flatMap(k =>
            [[k.n, k.n], ...(k.al || []).map(a => [k.n + '\u241E' + a, `${k.n} › ${a}`])])];
        tart.innerHTML = `
            <h4 class="pz-im-cim">1. Oszlopok</h4>
            <div class="pz-im-osz">${PZ_IMP_MEZOK.map(([k, cim]) => `<label>${esc(cim)}${k==='d'||k==='o'?' *':''}
                <select data-pzimosz="${k}"><option value="-1">— nincs —</option>${fejlec.map((h,i) => `<option value="${i}"${osz[k]===i?' selected':''}>${esc(h || ('#' + (i+1)))}</option>`).join('')}</select></label>`).join('')}
                <label>Dátumformátum<select id="pzImForma">${opt(forma, PZ_DATUM_FORMA.map(x => [x[0], x[1]]))}</select></label>
            </div>
            <div class="pz-im-kapcs">
                <label title="Biztonsági zár: ami a meglévő tételeid időszakába esik, az nem jön be újra."><input type="checkbox" id="pzImKorabbi"${csakKorabbi ? ' checked' : ''}> Csak ennél a napnál korábbi tételek:</label>
                ${legkorabbi ? `<input type="date" id="pzImHatar" class="pz-im-hatar" value="${esc(legkorabbi)}"${csakKorabbi ? '' : ' disabled'} aria-label="Határnap">` : ''}
                ${korai.length ? `<p class="pz-sec-note pz-im-korai">A Pénzügyekben a legkorábbi tételeid: ${korai.map(t => `<b>${esc(String(t.d).slice(0, 10))}</b> ${esc(t.m ? pzNevRovid(t.m) : (t.k || '—'))} (${pzFt(t.o || 0)} Ft)`).join(' · ')}. Ha ezek elkóborolt régi tételek, írd át a határnapot arra, ahonnan a valódi adataid indulnak (pl. 2025-10-01) – ami már megvan, azt a duplikáció-szűrő akkor is kihagyja.</p>` : ''}
                ${osz.p >= 0 ? `<label><input type="checkbox" id="pzImDev"${kihagyDeviza?' checked':''}> Nem forintos tételek kihagyása</label>` : ''}
                <label title="Ha a tárcák egyenlegét már a mai állásra állítottad, ez maradjon kikapcsolva – különben a régi tételek még egyszer levonódnának."><input type="checkbox" id="pzImHat"${tarcaHat?' checked':''}> A tételek módosítsák a tárcák egyenlegét</label>
            </div>
            ${ki.length ? `
            <h4 class="pz-im-cim">2. Kategóriák <span>${forrasKatok.length} féle a fájlban</span></h4>
            <div class="pz-im-par">${forrasKatok.map(k => { const [tip, fk, fa] = k.split('|'); return `
                <div class="pz-im-sor"><span class="n">${tip === 'bev' ? '<b class="pz-up">↓</b>' : '<b class="pz-down">↑</b>'} ${esc(fk || '(üres)')}${fa ? ` › ${esc(fa)}` : ''}<em>${db(k)} tétel</em></span>
                    <span class="nyil">→</span><select data-pzimkat="${esc(k)}">${opt(katPar[k], katOpciok(tip))}</select></div>`; }).join('')}</div>
            ${forrasTarcak.length ? `
            <h4 class="pz-im-cim">3. Tárcák</h4>
            <div class="pz-im-par">${forrasTarcak.map(w => `
                <div class="pz-im-sor"><span class="n">${esc(w)}<em>${ki.filter(t => t.fw === w).length} tétel</em></span><span class="nyil">→</span>
                    <select data-pzimtarca="${esc(w)}">${opt(tarcaPar[w], [['', '— ne legyen tárcához kötve —'], ['+', '+ új tárca ebből a névből'], ...pzTorzsGet().penztarca.map(x => [x.id, x.n])])}</select></div>`).join('')}</div>` : ''}
            <h4 class="pz-im-cim">Előnézet</h4>
            <div class="pz-grid-wrap" style="padding:0;"><table class="pz-tab pz-tetel pz-torzs-tab"><thead><tr><th class="l">Dátum</th><th class="l">Kategória</th><th class="l">Megjegyzés</th><th class="r">Összeg</th></tr></thead>
                <tbody>${tetelek.slice(0, 8).map(t => { const [kn, an] = t.szab ? [t.szab.k, t.szab.a] : String(katPar[t.t + '|' + t.fk + '|' + t.fa] || '').split('\u241E'); return `<tr${t.dup ? ' class="pz-im-dup" title="Már szerepel a naplóban – kimarad"' : ''}>
                    <td class="l">${esc(t.d)}</td><td class="l">${esc(kn === '+' ? (t.fk || '?') + ' (új)' : kn)}${an ? ' › ' + esc(an) : ''}${t.szab ? ' <span class="pz-szab-jel" title="Szabály szerint">szabály</span>' : ''}</td>
                    <td class="l pz-megj">${esc(t.m)}</td><td class="r ${t.t==='bev'?'pz-up':''}">${t.t==='bev'?'+':'−'}${pzFt(t.o)} Ft</td></tr>`; }).join('')}</tbody></table></div>
            ${valok.length ? `
            <h4 class="pz-im-cim">Valószínű egyezések <span>${valok.length} tétel – azonos összeg, közeli dátum, hasonló megjegyzés</span></h4>
            <p class="pz-sec-note" style="margin:0 0 8px;">Ezek kimaradnak, mert a naplóban már van hozzájuk illő tétel. Ha valamelyik mégis új, pipáld be.</p>
            <div class="pz-du-lista">${valok.map(t => `<label class="pz-du-par${t.dup ? '' : ' on'}"><input type="checkbox" data-pzimmegis="${t.idx}"${t.dup ? '' : ' checked'}>
                <div class="pz-du-o ${t.t === 'bev' ? 'pz-up' : ''}">${t.t === 'bev' ? '+' : '−'}${pzFt(t.o)} Ft<small>mégis importálja</small></div>
                <div><div class="pz-du-t"><em>fájl</em><span>${esc(t.d)}</span><span class="pz-megj">${esc(t.m || '—')}</span></div>
                <div class="pz-du-t"><em>napló</em><span>${esc(t.regi.d)} · ${esc(t.regi.k || '')}</span><span class="pz-megj">${esc(t.regi.m || '—')}</span></div></div></label>`).join('')}</div>` : ''}` : ''}
            <div class="pz-im-oss">
                <b>${uj.length}</b> új tétel${hok.length ? `, ${pzHoNev(hok[0])} – ${pzHoNev(hok[hok.length-1])} (${hok.length} hónap)` : ''}
                ${uj.length ? ` · bevétel <b class="pz-up">+${pzFt(be)} Ft</b> · kiadás <b class="pz-down">−${pzFt(kia)} Ft</b>` : ''}
                ${uj.filter(t => t.szab).length ? `<br>${uj.filter(t => t.szab).length} tételt a kategória-szabályaid sorolnak be.` : ''}
                ${kesDb ? `<br>${kesDb} tétel ${esc(legkorabbi)} napján vagy utána van (ott már vannak tételeid) – kimarad.` : ''}
                ${pontosDb ? `<br>${pontosDb} tétel már szerepel a naplóban – kimarad.` : ''}
                ${betoltHiba.length ? `<br><span class="pz-hibaszo">${betoltHiba.length} hónapot nem sikerült betölteni a szerverről (${betoltHiba.slice(0, 4).map(h => esc(pzHoNev(h))).join(', ')}${betoltHiba.length > 4 ? '…' : ''}), ezért most nem importálok. Ellenőrizd a netet, és töltsd be újra a fájlt.</span>` : ''}
                ${valok.length ? `<br>${valok.length} tételnek valószínűleg már megvan a párja (alább) – ${valok.filter(t => t.dup).length} kimarad.` : ''}
                ${potol.length ? `<br>${potol.length} meglévő tételhez a pontos időpontot is beírja a fájlból.` : ''}
                ${hibak.datum ? `<br><span class="pz-hibaszo">${hibak.datum} sor kimarad: a dátum nem értelmezhető (nézd meg az oszlopot és a formátumot).</span>` : ''}
                ${hibak.osszeg ? `<br><span class="pz-hibaszo">${hibak.osszeg} sor kimarad: üres vagy nulla összeg.</span>` : ''}
                ${hibak.deviza ? `<br>${hibak.deviza} nem forintos tétel kimarad.` : ''}
            </div>`;
        ov.querySelector('#pzImGo').disabled = betoltHiba.length > 0 || (!uj.length && !potol.length);
        ov.querySelector('#pzImAll').textContent = '';
    }

    // Az ismétlődés-szűréshez az érintett hónapok meglévő tételei kellenek.
    async function betoltHonapok(){
        const { ki } = feldolgoz();
        // a szomszédos hónapok is: a hó végi tételt a bank a következő hónapra könyvelheti
        const hok = new Set(ki.flatMap(t => { const h = t.d.slice(0,7); return [pzHoLep(h, -1), h, pzHoLep(h, 1)]; }));
        // a fájl legkorábbi hónapjától máig minden hónap: így tudjuk, mi a legkorábbi meglévő tétel
        const elso = ki.reduce((a, t) => t.d.slice(0, 7) < a ? t.d.slice(0, 7) : a, pzMaHo());
        for(let h = pzHoLep(elso, -1); h <= pzMaHo(); h = pzHoLep(h, 1)) hok.add(h);
        ov.querySelector('#pzImAll').textContent = `Meglévő tételek ellenőrzése (${hok.size} hónap)…`;
        await Promise.all([...hok].map(h => pzLoadTranz(h).catch(() => null)));
        // ha valamelyik hónap nem jött meg a szerverről, nem engedjük az importot (különben nem látnánk a meglévőket)
        betoltHiba = pzUid() ? [...hok].filter(h => pzTranzHiba.has(h) || pzTranzKesik.has(h)).sort() : [];
        // egyszer számoljuk ki: egy félbeszakadt import után se tolódjon el (különben az újrapróbálás mindent kizárna)
        if(!legkorabbi){ const osszes = Object.values(pzTranz).flatMap(l => l || []).filter(t => t && t.d).sort((a, b) => String(a.d).localeCompare(String(b.d)));
            korai = osszes.slice(0, 3); }
        if(!legkorabbi) legkorabbi = Object.values(pzTranz).flatMap(l => l || []).reduce((a, t) => t && t.d && (!a || String(t.d).slice(0, 10) < a) ? String(t.d).slice(0, 10) : a, '');
        ov.querySelector('#pzImAll').textContent = '';
        megis.clear();
    }

    ov.querySelector('#pzImFajl').addEventListener('change', async e => {
        const f = e.target.files[0]; if(!f) return;
        ov.querySelector('.pz-im-fajl span').textContent = f.name;
        let szoveg = await f.text();
        // Régi magyar Excel-export: ha a UTF-8 olvasás cserekaraktert hoz, Windows-1250.
        if(szoveg.includes('�')){ try { szoveg = new TextDecoder('windows-1250').decode(await f.arrayBuffer()); } catch(_){} }
        const { sorok } = pzCsvSorok(szoveg);
        if(sorok.length < 2){ ov.querySelector('#pzImTart').innerHTML = '<p class="pz-hibaszo">A fájlban nincs adatsor (legalább egy fejléc és egy sor kell).</p>'; return; }
        fejlec = sorok[0].map(h => h.trim()); adat = sorok.slice(1);
        osz = pzOszlopTalal(fejlec);
        forma = pzDatumForma(adat.slice(0, 200).map(s => osz.d >= 0 ? s[osz.d] : ''));
        katPar = {}; tarcaPar = {};
        await Promise.all([pzLoadKat(), pzLoadTorzs()]);
        await betoltHonapok();
        rajz();
    });
    ov.addEventListener('change', async e => {
        const t = e.target;
        if(t.dataset.pzimosz){ osz[t.dataset.pzimosz] = +t.value; katPar = {}; tarcaPar = {}; if(t.dataset.pzimosz === 'd') forma = pzDatumForma(adat.slice(0,200).map(s => osz.d >= 0 ? s[osz.d] : '')); await betoltHonapok(); rajz(); }
        else if(t.id === 'pzImForma'){ forma = t.value; await betoltHonapok(); rajz(); }
        else if(t.id === 'pzImDev'){ kihagyDeviza = t.checked; rajz(); }
        else if(t.id === 'pzImHat'){ tarcaHat = t.checked; }
        else if(t.id === 'pzImKorabbi'){ csakKorabbi = t.checked; rajz(); }
        else if(t.id === 'pzImHatar'){ if(/^\d{4}-\d{2}-\d{2}$/.test(t.value)){ legkorabbi = t.value; rajz(); } }
        else if(t.dataset.pzimkat){ katPar[t.dataset.pzimkat] = t.value; rajz(); }
        else if(t.dataset.pzimtarca != null){ tarcaPar[t.dataset.pzimtarca] = t.value; }
        else if(t.dataset.pzimmegis != null){ t.checked ? megis.add(+t.dataset.pzimmegis) : megis.delete(+t.dataset.pzimmegis); rajz(); }
    });
    ov.addEventListener('click', e => { if(e.target.closest('[data-pzduplabtn]')){ ov.remove(); pzOpenDuplaKereso(); } });

    ov.querySelector('#pzImGo').addEventListener('click', async () => {
        const gomb = ov.querySelector('#pzImGo'), all = ov.querySelector('#pzImAll');
        const uj = tetelek.filter(t => !t.dup);
        const potol = tetelek.filter(t => t.dup && t.regi && t.ido && !t.regi.ido);
        if(!uj.length && !potol.length) return;
        gomb.disabled = true;
        try {
            all.textContent = 'Tervező betöltése…';
            await pzAdatBetolt();
            // új kategóriák és tárcák létrehozása
            const kat = pzKatalogus(); let katValt = false, torzsValt = false;
            const ujKat = {};
            for(const [k, v] of Object.entries(katPar)){
                if(v !== '+') continue;
                const [tip, fk] = k.split('|');
                const nev = fk || 'Egyéb';
                const lista = tip === 'bev' ? kat.bevetel : kat.kiadas;
                if(!lista.some(x => x.n === nev)){ lista.push({ n:nev, i:'cimke', c: tip === 'bev' ? 'zold' : 'szurke', al:[], ...(tip === 'bev' ? { cel:'extra' } : {}) }); katValt = true; }
                ujKat[k] = nev;
            }
            const ujTarca = {};
            for(const [w, v] of Object.entries(tarcaPar)){
                if(v !== '+') continue;
                let x = pzTorzsGet().penztarca.find(y => y.n === w);
                if(!x){ x = { id:'w' + Date.now().toString(36) + Math.random().toString(36).slice(2,5), n:w, tipus:'bank', ikon:'', o:0 }; pzTorzsGet().penztarca.push(x); torzsValt = true; }
                ujTarca[w] = x.id;
            }
            // tételek hónaponként
            const hoTetel = {};
            uj.forEach((t, i) => {
                const kk = t.t + '|' + t.fk + '|' + t.fa, par = katPar[kk] || '';
                const [kn, an] = t.szab ? [t.szab.k, t.szab.a || ''] : par === '+' ? [ujKat[kk], ''] : par.split('\u241E');
                const p = tarcaPar[t.fw] === '+' ? ujTarca[t.fw] : (tarcaPar[t.fw] || '');
                const tetel = { id:'i' + Date.now().toString(36) + i.toString(36) + Math.random().toString(36).slice(2,5),
                                t:t.t, d:t.d, ...(t.ido ? { ido:t.ido } : {}), k:kn || 'Egyéb', m:pzMegjRovid(t.m), o:t.o, ...(p ? { p } : {}),
                                f:pzUjjlenyomat(t),   // az eredeti import-ujjlenyomat: szerkesztés után is felismerhető
                                // ha főkategóriára párosítottuk, de a forrás alkategóriája ott is létezik, megtartjuk
                                a: an || ((pzKatOf(t.t, kn) || {}).al || []).find(x => pzNorm(x) === pzNorm(t.fa)) || '' };
                if(tarcaHat && pzTarcaHat(tetel, 1)) torzsValt = true;
                (hoTetel[t.d.slice(0,7)] ||= []).push(tetel);
            });
            // a meglévő (kihagyott) párok megkapják a fájl pontos időpontját
            // (azonosító szerint, mert a betöltés közben a hónap tömbje lecserélődhetett)
            const potolHo = {};
            for(const t of potol) (potolHo[String(t.regi.d).slice(0, 7)] ||= new Map()).set(t.regi.id, t.ido);
            const hok = [...new Set([...Object.keys(hoTetel), ...Object.keys(potolHo)])].sort();
            for(let i = 0; i < hok.length; i++){
                const h = hok[i];
                all.textContent = `Mentés: ${pzHoNev(h)} (${i+1}/${hok.length})…`;
                await pzLoadTranz(h);
                // Biztonság: írás előtt a szerver friss állapotát olvassuk be, és ahhoz adjuk hozzá az újakat –
                // így egy elakadt / régi helyi másolat sosem írhatja felül a meglévő tételeket.
                if(pzUid() && typeof window.sfGetPzTranz === 'function'){
                    const r = await sfEredmeny(window.sfGetPzTranz(pzUid(), h));
                    if(!r || !r.ok) throw new Error(`${pzHoNev(h)} nem töltődött be a szerverről, ezért ezt a hónapot nem mentettem (a korábbiak rendben). Próbáld újra – ami már bent van, nem duplázódik`);
                    const tav = r.v && Array.isArray(r.v.tetelek) ? r.v.tetelek : [];
                    const ids = new Set(tav.map(x => x && x.id));
                    for(const x of pzTranz[h] || []) if(x && !ids.has(x.id)) tav.push(x);   // helyben még nem szinkronizált tétel se vesszen el
                    pzTranz[h] = tav;
                }
                if(potolHo[h]) for(const x of pzTranz[h]) if(!x.ido && potolHo[h].has(x.id)) x.ido = potolHo[h].get(x.id);
                { const ids = new Set(pzTranz[h].map(x => x && x.id)); pzTranz[h].push(...(hoTetel[h] || []).filter(x => !ids.has(x.id))); }
                const lista = pzTranz[h];
                store.save(pzTKey() + '_' + h, lista);
                // Itt MEGVÁRJUK a szervert: egy félbeszakadt import rosszabb, mint egy lassú.
                if(pzUid() && typeof window.sfSavePzTranz === 'function') await window.sfSavePzTranz(pzUid(), h, { tetelek: lista });
                pzSyncTervezo(h);
            }
            if(katValt) pzSaveKat();
            if(torzsValt) pzSaveTorzs();
            const db = uj.length;
            ov.querySelector('#pzImBody').innerHTML = `<div class="pz-im-kesz"><b>✓ ${db} tétel beolvasva</b>${potol.length ? `<span>${potol.length} meglévő tételhez beírtam a pontos időpontot.</span>` : ''}
                <span>${pzHoNev(hok[0])} – ${pzHoNev(hok[hok.length-1])}, ${hok.length} hónap. A Tervező tény-oszlopai ezekből a hónapokból frissültek.</span>
                ${katValt ? '<span>Új kategóriák jöttek létre – a Pénzügyek → Hónap → Kategóriák gombbal adhatsz nekik ikont.</span>' : ''}</div>`;
            ov.querySelector('.modal-foot').innerHTML = `<button class="btn primary" data-pzx style="background:var(--blue);color:#fff;border-color:var(--blue);">Kész</button>`;
            // Ismétlődő fizetések: az import után nézzük át – ilyenkor van a legtöbb adat.
            pzIsmetlodoKeres().then(j => {
                if(!j.length || !ov.isConnected) return;
                const sor = document.createElement('div'); sor.className = 'pz-im-ism';
                sor.innerHTML = `<span><b>${j.length} ismétlődő fizetést találtam</b> (pl. ${esc(j[0].n)}, ${pzFt(j[0].o)} Ft havonta) – felveszed őket előfizetésnek?</span><button type="button" class="btn">Megnézem</button>`;
                sor.querySelector('button').addEventListener('click', () => { ov.remove(); pzIsmetlodoModal(j); });
                ov.querySelector('.pz-im-kesz').appendChild(sor);
            });
            if(document.getElementById('page-penzugyek') && !document.getElementById('page-penzugyek').hidden) pzFrissit();
        } catch(err){
            try { rajz(); } catch(_){}      // a már elmentett tételek mostantól „már szerepel” jelölést kapnak – újrapróbáláskor nem duplázódnak
            gomb.disabled = false;
            all.innerHTML = `<span class="pz-hibaszo">Az import megszakadt: ${esc(err.message || String(err))}. Az addig mentett hónapok megmaradtak; újraindítva a meglévő tételeket kihagyja.</span>`;
        }
    });
}

// ===== Képernyőhöz igazítás – kikapcsolva =====
// Korábban a túl magas oldalt arányosan kicsinyítettük (CSS zoom), de ettől oldalanként más lett a betűméret, és
// megnyitáskor „ugrott” a képernyő (előbb nagy, aztán összement). Most minden oldal ugyanazzal a betűmérettel jelenik
// meg; ami nem fér ki, az görgethető. A függvény csak a korábban rátett zoomot takarítja le.
const PZ_KIFER = ['pzAttek', 'pzTerv', 'pzTorzs'];   // a Havi keretek nem: ott a lista maga görget, a jobb doboz a Tranzakciókéval azonos méretű marad
let pzKiferT = 0;
function pzKifer(){
    clearTimeout(pzKiferT);
    pzKiferT = setTimeout(() => {
        const jo = false;   // nincs kicsinyítés: egységes betűméret
        for(const id of PZ_KIFER){
            const e = document.getElementById(id); if(!e) continue;
            if(!jo || e.hidden || !e.offsetParent || e.querySelector('.pu-reszl[open], .pz-a-racs.szerk')){ if(e.style.zoom) e.style.zoom = ''; continue; }
            e.style.zoom = ''; let z = 1;
            for(let i = 0; i < 6; i++){
                const ch = e.clientHeight, sh = e.scrollHeight; if(!ch || sh <= ch + 2) break;
                z = Math.max(.8, Math.floor(z * ch / sh * 1000) / 1000); e.style.zoom = String(z); if(z <= .8) break;
            }
        }
    }, 60);
}
(() => {
    const lap = document.getElementById('page-penzugyek'); if(!lap || typeof MutationObserver === 'undefined') return;
    new MutationObserver(pzKifer).observe(lap, { childList:true, subtree:true, attributes:true, attributeFilter:['hidden', 'open'] });
    addEventListener('resize', pzKifer);
    document.addEventListener('toggle', e => { if(e.target.closest && e.target.closest('#page-penzugyek')) pzKifer(); }, true);
})();

// ===== Havi zárás =====
// Hónap végén lépésenként: 1) tárcák egyeztetése a valós egyenleggel, 2) a kategória nélküli tételek besorolása,
// 3) a vagyonelemek új értéke (értéktörténettel), 4) összefoglaló és lezárás. A lezárás: torzs.zaras[ho] = { d, be, ki }.
const pzZarasHo = () => { const ma = pzMaHo(); return new Date().getDate() <= 10 ? pzHoLep(ma, -1) : ma; };
function pzZarasBanner(){
    const ho = pzZarasHo(), z = (pzTorzsGet().zaras || {})[ho], nap = new Date().getDate(), hossz = pzHoHossz(pzMaHo());
    if(z || !(nap <= 10 || nap >= hossz - 3)) return '';
    return `<div class="pz-hz-banner"><span class="ik">${pzSvg('naptar')}</span><div><b>Zárd le a${/^[aáeéiíoóöőuúüű]/i.test(PZ_MONTHS[+ho.slice(5, 7) - 1]) ? 'z' : ''} ${esc(PZ_MONTHS[+ho.slice(5, 7) - 1].toLowerCase())}t</b><span>Tárcák egyeztetése, besorolatlan tételek, vagyonértékek – pár perc.</span></div><button type="button" data-pzzaras="${ho}">Havi zárás ›</button></div>`;
}
let pzHz = null;
async function pzZarasNyit(ho){
    ho = ho || pzZarasHo();
    await Promise.all([pzLoadKat(), pzLoadTorzs(), pzLoadTranz(ho), pzLoadTranz(pzHoLep(ho, -1))]).catch(() => null);
    const torzs = pzTorzsGet();
    pzHz = { ho, lep: 0, egy: {}, vagy: {} };
    torzs.penztarca.forEach(w => { pzHz.egy[w.id] = ''; });
    const p = stPanel('Havi zárás', '');
    const rajz = () => { p.querySelector('.st-panel-t').innerHTML = pzZarasHtml(); };
    rajz();
    p.addEventListener('input', e => {
        const w = e.target.closest('[data-hzw]'); if(w){ pzHz.egy[w.dataset.hzw] = w.value; const d = p.querySelector(`[data-hzwd="${w.dataset.hzw}"]`); if(d) d.innerHTML = pzHzKul(w.dataset.hzw); return; }
        const v = e.target.closest('[data-hzv]'); if(v){ pzHz.vagy[v.dataset.hzv] = v.value; const d = p.querySelector(`[data-hzvd="${v.dataset.hzv}"]`); if(d) d.innerHTML = pzHzVKul(+v.dataset.hzv); }
    });
    p.addEventListener('change', e => {
        const k = e.target.closest('[data-hzk]'); if(!k) return;
        const t = (pzTranz[ho] || []).find(x => x.id === k.dataset.hzk); if(!t) return;
        const [kk, a] = k.value.split('\u241E'); if(!kk) return; t.k = kk; t.a = a || ''; pzSzabalyTanul(t, true);
        pzSaveTranz(ho); pzSyncTervezo(ho); k.closest('.pz-hz-t').classList.add('kesz');
    });
    p.addEventListener('click', e => {
        const l = e.target.closest('[data-hzlep]'); if(l){ pzHz.lep = Math.max(0, Math.min(3, +l.dataset.hzlep)); rajz(); p.scrollTop = 0; return; }
        const kor = e.target.closest('[data-hzkor]'); if(kor){ pzHzKorrekcio(kor.dataset.hzkor); rajz(); return; }
        if(e.target.closest('[data-hzvment]')){ pzHzVagyonMent(); rajz(); return; }
        const hl = e.target.closest('[data-hzho]'); if(hl){ stPanelZar(); setTimeout(() => pzZarasNyit(pzHoLep(ho, +hl.dataset.hzho)), 220); return; }
        if(e.target.closest('[data-hzlezar]')){ pzHzVagyonMent();
            const z = torzs.zaras || (torzs.zaras = {}); z[ho] = { d: pzMaStr(), be: pzHoOssz(ho, true), ki: pzHoOssz(ho, false) }; pzSaveTorzs();
            stPanelZar(); pzFrissit(); if(typeof stoaToast === 'function') stoaToast(`${pzHoNev(ho)} lezárva ✓`); }
    });
}
const pzHzSzam = v => v === '' || v == null ? null : pzNum(String(v));
function pzHzKul(id){ const w = pzTarcaOf(id), v = pzHzSzam(pzHz.egy[id]); if(!w || v == null) return '';
    const d = v - (w.o || 0); return d ? `<span class="${d > 0 ? 'plusz' : 'minusz'}">${d > 0 ? '+' : '−'}${pzFt(Math.abs(d))} Ft eltérés</span><button type="button" data-hzkor="${esc(id)}">Korrekció</button>` : '<span class="ok">Egyezik ✓</span>'; }
function pzHzVKul(i){ const x = pzTorzsGet().vagyon[i], v = pzHzSzam(pzHz.vagy[i]); if(!x || v == null) return '';
    const d = v - (x.o || 0); return d ? `<span class="${d > 0 ? 'plusz' : 'minusz'}">${d > 0 ? '+' : '−'}${pzFt(Math.abs(d))} Ft${x.o ? ` (${d > 0 ? '+' : '−'}${Math.abs(Math.round(d / x.o * 1000) / 10)}%)` : ''}</span>` : '<span class="ok">változatlan</span>'; }
// Eltérés: egy kimutatásokból kihagyott korrekciós tétel kerül a tárcára, így az egyenleg egyezik, a statisztika nem torzul.
function pzHzKorrekcio(id){
    const w = pzTarcaOf(id), v = pzHzSzam(pzHz.egy[id]); if(!w || v == null) return;
    const d = v - (w.o || 0); if(!d) return;
    const ma = pzMaStr(), ho = ma.slice(0, 7);
    const t = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: d > 0 ? 'bev' : 'ki', d: ma, m: 'Egyenleg-korrekció', o: Math.abs(d), k: 'Egyéb', a: '', p: id, kh: true };
    pzLoadTranz(ho).then(() => { (pzTranz[ho] = pzTranz[ho] || []).push(t); pzSaveTranz(ho); });
    pzTarcaHat(t, 1); pzSaveTorzs(); pzHz.egy[id] = '';
    if(typeof stoaToast === 'function') stoaToast(`${w.n}: korrekció rögzítve (${d > 0 ? '+' : '−'}${pzFt(Math.abs(d))} Ft)`);
}
function pzHzVagyonMent(){
    const l = pzTorzsGet().vagyon || [], nap = pzHz.ho < pzMaHo() ? `${pzHz.ho}-${String(pzHoHossz(pzHz.ho)).padStart(2, '0')}` : pzMaStr(); let valt = 0;
    for(const [i, v0] of Object.entries(pzHz.vagy)){ const x = l[+i], v = pzHzSzam(v0); if(!x || v == null) continue;
        const h = (x.hist || (x.o ? [{ d: '', o: x.o }] : [])).filter(y => y.d !== nap); h.push({ d: nap, o: v }); h.sort((a, b) => (a.d || '').localeCompare(b.d || ''));
        x.hist = h.slice(-60); if(v !== x.o){ x.elozo = x.o || 0; x.o = v; } valt++; }
    pzHz.vagy = {}; if(valt){ pzSaveTorzs(); if(typeof stoaToast === 'function') stoaToast(`${valt} vagyonelem frissítve`); }
}
function pzZarasHtml(){
    const { ho, lep } = pzHz, torzs = pzTorzsGet(), lista = pzTranz[ho] || [], z = (torzs.zaras || {})[ho];
    const lepek = ['Tárcák', 'Besorolás', 'Vagyon', 'Összefoglaló'];
    const besorolatlan = lista.filter(t => t.t !== 'atu' && !t.kh && (!t.k || t.k === 'Egyéb'));
    const fej = `<div class="pz-hz-fej"><button type="button" data-hzho="-1" aria-label="Előző hónap">‹</button><b>${esc(pzHoNev(ho))}</b><button type="button" data-hzho="1" aria-label="Következő hónap"${ho >= pzMaHo() ? ' disabled' : ''}>›</button>${z ? `<span class="lez">lezárva ${esc(z.d)}</span>` : ''}</div>
        <div class="pz-hz-lepek">${lepek.map((n, i) => `<button type="button" data-hzlep="${i}" class="${i === lep ? 'on' : i < lep ? 'volt' : ''}"><i>${i < lep ? '✓' : i + 1}</i>${n}${i === 1 && besorolatlan.length ? ` <em>${besorolatlan.length}</em>` : ''}</button>`).join('')}</div>`;
    let tart = '';
    if(lep === 0){
        tart = `<p class="pz-hz-tipp">Írd be, mennyi van most ténylegesen az egyes tárcákban (banki app, pénztárca). Eltérésnél a <b>Korrekció</b> egy kimutatásokból kihagyott tétellel igazítja az egyenleget.</p>
        <div class="pz-hz-lista">${torzs.penztarca.length ? torzs.penztarca.map(w => `<div class="pz-hz-sor"><span class="n"><b>${esc(w.n)}</b><em>az appban: ${pzFt(w.o || 0)} Ft</em></span>
            <label class="pz-hz-in"><input type="text" inputmode="numeric" data-hzw="${esc(w.id)}" value="${esc(pzHz.egy[w.id] || '')}" placeholder="${esc(pzFt(w.o || 0))}"><span>Ft</span></label>
            <span class="kul" data-hzwd="${esc(w.id)}">${pzHzKul(w.id)}</span></div>`).join('') : '<p class="pu-ures">Nincs tárcád felvéve.</p>'}</div>`;
    } else if(lep === 1){
        const opt = t => `<option value="">Válassz kategóriát…</option>` + pzLista(t.t === 'bev' ? 'bev' : 'ki').flatMap(k => [[k.n, k.n], ...(k.al || []).map(a => [k.n + '\u241E' + a, `${k.n} › ${a}`])])
            .map(([v, n]) => `<option value="${esc(v)}"${v === t.k && !t.a ? '' : ''}>${esc(n)}</option>`).join('');
        tart = besorolatlan.length ? `<p class="pz-hz-tipp">${besorolatlan.length} tétel nincs besorolva (vagy „Egyéb”). Amit itt besorolsz, azt a szabályok megjegyzik.</p>
            <div class="pz-hz-lista">${besorolatlan.sort((a, b) => (b.o || 0) - (a.o || 0)).map(t => `<div class="pz-hz-t">${pzSzolgAv(t.m || '?', 'mini')}<span class="n"><b>${esc(pzNevRovid(t.m) || '—')}</b><em>${esc(pzNapCim(t.d))} · ${t.t === 'bev' ? '+' : '−'}${pzFt(t.o)} Ft</em></span>
                <select data-hzk="${esc(t.id)}" aria-label="Kategória">${opt(t)}</select></div>`).join('')}</div>`
            : '<div class="pz-hz-ures">✓ Minden tétel be van sorolva.</div>';
    } else if(lep === 2){
        const l = torzs.vagyon || [];
        tart = l.length ? `<p class="pz-hz-tipp">A hónap végi értékek. Amit kitöltesz, bekerül az értéktörténetbe, az eddigi érték lesz az „előző havi”.</p>
            <div class="pz-hz-lista">${l.map((x, i) => `<div class="pz-hz-sor"><span class="n"><b>${esc(x.n)}</b><em>eddig: ${pzFt(x.o || 0)} Ft${(x.hist || []).length ? ' · ' + esc((x.hist[x.hist.length - 1].d || 'korábban')) : ''}</em></span>
                <label class="pz-hz-in"><input type="text" inputmode="numeric" data-hzv="${i}" value="${esc(pzHz.vagy[i] || '')}" placeholder="${esc(pzFt(x.o || 0))}"><span>Ft</span></label>
                <span class="kul" data-hzvd="${i}">${pzHzVKul(i)}</span></div>`).join('')}</div>`
            : '<div class="pz-hz-ures">Nincs vagyonelem felvéve.</div>';
    } else {
        const el = pzHoLep(ho, -1), be = pzHoOssz(ho, true), ki = pzHoOssz(ho, false), beE = pzHoOssz(el, true), kiE = pzHoOssz(el, false), m = be - ki;
        const bont = new Map(); for(const t of lista.filter(pzKi)) if(!t.kh) bont.set(t.k || 'Egyéb', (bont.get(t.k || 'Egyéb') || 0) + (t.o || 0));
        const top = [...bont.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
        const tul = pzLista('ki').filter(k => k.k && (bont.get(k.n) || 0) > k.k);
        const vagy = (torzs.vagyon || []).reduce((s, x) => s + (x.o || 0), 0) - (torzs.hitel || []).reduce((s, x) => s + (x.o || 0), 0);
        const vagyE = (torzs.vagyon || []).reduce((s, x) => s + (x.elozo != null ? x.elozo : x.o || 0), 0) - (torzs.hitel || []).reduce((s, x) => s + (x.o || 0), 0);
        const vlt = (a, b, jo) => { if(!b) return ''; const d = a - b; return `<em class="${(d > 0) === jo ? 'jo' : d ? 'rossz' : ''}">${d >= 0 ? '+' : '−'}${pzFt(Math.abs(d))} az előzőhöz</em>`; };
        tart = `<div class="pz-hz-kpi"><div><span>Bevétel</span><b>${pzFt(be)} Ft</b>${vlt(be, beE, true)}</div><div><span>Kiadás</span><b>${pzFt(ki)} Ft</b>${vlt(ki, kiE, false)}</div>
            <div><span>Megmaradt</span><b class="${m < 0 ? 'neg' : ''}">${m < 0 ? '−' : ''}${pzFt(Math.abs(m))} Ft</b><em>${be ? Math.round(m / be * 100) + '% a bevételből' : ''}</em></div><div><span>Nettó vagyon</span><b>${pzFt(vagy)} Ft</b>${vlt(vagy, vagyE, true)}</div></div>
            <div class="pz-hz-blokk"><h4>Ahová a legtöbb ment</h4>${top.map(([n, v]) => `<div class="pz-hz-top">${pzIk(pzIkon(n).i, pzIkon(n).c)}<span>${esc(n)}</span><b>${pzFt(v)} Ft</b><i style="width:${ki ? Math.round(v / ki * 100) : 0}%"></i></div>`).join('') || '<p class="pu-ures">Nincs kiadás.</p>'}</div>
            ${tul.length ? `<div class="pz-hz-blokk"><h4>Túllépett keretek</h4>${tul.map(k => `<div class="pz-hz-tul"><span>${esc(k.n)}</span><b>${pzFt(bont.get(k.n) - k.k)} Ft-tal</b></div>`).join('')}</div>` : '<div class="pz-hz-blokk ok">✓ Minden keret belül maradt.</div>'}
            ${besorolatlan.length ? `<p class="pz-hz-tipp">Még ${besorolatlan.length} besorolatlan tétel van – <button type="button" class="link" data-hzlep="1">besorolom</button>.</p>` : ''}`;
    }
    const lab = `<div class="pz-hz-lab">${lep ? `<button type="button" data-hzlep="${lep - 1}">‹ Vissza</button>` : '<span></span>'}${lep < 3 ? `<button type="button" class="p" data-hzlep="${lep + 1}">${lep === 2 ? 'Összefoglaló ›' : 'Tovább ›'}</button>` : `<button type="button" class="p" data-hzlezar>${z ? 'Újra lezárom' : 'Hónap lezárása ✓'}</button>`}</div>`;
    return fej + `<div class="pz-hz-tart">${tart}</div>` + lab;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pzzaras]'); if(!b) return; pzFejTobbNyit = false; pzZarasNyit(b.dataset.pzzaras || ''); });

// ===== Figyelmeztetések (közös számítás: app/pz-figy.js) =====
let pzFigyMind = false;
function pzFigyLista(){
    if(typeof window.pzFigyCalc !== 'function') return [];
    try { return window.pzFigyCalc({ tranz: pzTranz, kat: pzKat || {}, torzs: pzTorzsGet(), ma: pzMaStr() }); } catch(e){ console.warn('figyelmeztetések', e); return []; }
}
function pzFigyHtml(){
    if(pzTHo !== pzMaHo()) return '';
    const l = pzFigyLista(); if(!l.length) return '';
    const ik = { keret: 'csuszka', dragult: 'grafikon', elmaradt: 'naptar', dupla: 'ismetles' }, gomb = { keret: 'Tételek', dragult: 'Előfizetések', elmaradt: 'Rögzítem', dupla: 'Megnézem' };
    const N = innerWidth > 760 ? 4 : 3, lat = pzFigyMind ? l : l.slice(0, N);
    return `<section class="pz-fg" id="pzFigy"><div class="pz-fg-fej"><b>Figyelj rá</b><span>${l.length}</span></div>
        ${lat.map((x, i) => `<div class="pz-fg-s ${x.szint}"><i class="ik">${pzSvg(ik[x.tip] || 'cimke')}</i><span class="n"><b>${esc(x.cim)}</b><em>${esc(x.al)}</em></span>
            <button type="button" class="go" data-pzfg="${i}">${gomb[x.tip] || 'Megnézem'}</button><button type="button" class="x" data-pzfgx="${esc(x.kulcs)}" title="Elrejtés" aria-label="Elrejtés">×</button></div>`).join('')}
        ${l.length > N ? `<button type="button" class="pz-fg-mind" data-pzfgmind>${pzFigyMind ? 'Kevesebb' : `Mind a ${l.length} figyelmeztetés`}</button>` : ''}</section>`;
}
document.addEventListener('click', e => {
    if(e.target.closest('[data-pzfgmind]')){ pzFigyMind = !pzFigyMind; const s = document.getElementById('pzFigy'); if(s) s.outerHTML = pzFigyHtml(); return; }
    const x = e.target.closest('[data-pzfgx]');
    if(x){ const t = pzTorzsGet(), l = t.figyNem || (t.figyNem = []); l.push(x.dataset.pzfgx); if(l.length > 300) l.splice(0, l.length - 300); pzSaveTorzs();
        const s = document.getElementById('pzFigy'); if(s){ const h = pzFigyHtml(); if(h) s.outerHTML = h; else s.remove(); } return; }
    const g = e.target.closest('[data-pzfg]'); if(!g) return;
    const f = pzFigyLista()[+g.dataset.pzfg]; if(!f) return;
    if(f.tip === 'keret'){ pzKoNyit = f.kat; pzKoAl = ''; pzView = 'honap'; renderPzView(); return; }
    if(f.tip === 'dragult' || f.tip === 'elmaradt'){ pzView = 'nyilv'; pzNyilv = 'elofiz'; renderPzView(); return; }
    if(f.tip === 'dupla'){ pzView = 'naplo'; pzReszletId = f.ids[0]; puReszletZart = false; renderPzView(); }
});

// ===== Vagyon alakulása =====
// A vagyonelemek értéktörténetéből (x.hist) havonta a hónap végi érték; a nettó vagyonhoz (tárcákkal, tartozásokkal együtt)
// havi pillanatkép kerül a törzsbe (torzs.nettoHist[ho] = { e, t, n }), mert a tárcák múltbeli egyenlegét nem tároljuk.
let pzVgSor = '', pzNettoMentId = 0;
function pzNettoPillanat(e, t, n){
    const tz = pzTorzsGet(), h = tz.nettoHist || (tz.nettoHist = {}), ho = pzMaHo(), r = h[ho];
    if(r && r.e === e && r.t === t && r.n === n) return;
    h[ho] = { e, t, n }; const k = Object.keys(h).sort(); if(k.length > 60) delete h[k[0]];
    clearTimeout(pzNettoMentId); pzNettoMentId = setTimeout(() => pzSaveTorzs(), 1500);
}
function pzVgAdat(){
    const tz = pzTorzsGet(), vagy = tz.vagyon || [], nh = tz.nettoHist || {}, ma = pzMaHo();
    let elso = ma; for(const x of vagy) for(const h of x.hist || []) if(h.d && h.d.slice(0, 7) < elso) elso = h.d.slice(0, 7);
    for(const k of Object.keys(nh)) if(k < elso) elso = k;
    const hok = []; for(let h = elso; h <= ma && hok.length < 36; h = pzHoLep(h, 1)) hok.push(h);
    if(hok.length < 2) hok.unshift(pzHoLep(ma, -1));
    const ertek = (x, ho) => { const l = (x.hist && x.hist.length ? x.hist : [{ d: '', o: x.o || 0 }]).filter(h => !h.d || h.d.slice(0, 7) <= ho);
        return l.length ? l[l.length - 1].o || 0 : null; };
    const sorok = [{ k: 'vagyon', n: 'Vagyonelemek', v: hok.map(h => { const l = vagy.map(x => ertek(x, h)); return l.every(v => v == null) ? null : l.reduce((a, v) => a + (v || 0), 0); }) },
        { k: 'netto', n: 'Nettó vagyon', v: hok.map(h => nh[h] ? nh[h].n : null) },
        ...vagy.map((x, i) => ({ k: 'v' + i, n: x.n || '—', v: hok.map(h => ertek(x, h)) }))];
    return { hok, sorok };
}
function pzVgGrafHtml(){
    const { hok, sorok } = pzVgAdat(); if(!(pzTorzsGet().vagyon || []).length && !Object.keys(pzTorzsGet().nettoHist || {}).length) return '';
    const db = s => s.v.filter(v => v != null).length;
    if(!sorok.some(s => s.k === pzVgSor)) pzVgSor = db(sorok[0]) >= 2 || db(sorok[1]) < 2 ? 'vagyon' : 'netto';
    const s = sorok.find(x => x.k === pzVgSor), pont = s.v.map((v, i) => [i, v]).filter(p => p[1] != null);
    const W = 640, H = 170, P = { l: 8, r: 8, t: 14, b: 22 };
    let grafika = '';
    if(pont.length >= 1){
        const vs = pont.map(p => p[1]), mn0 = Math.min(...vs), mx0 = Math.max(...vs), pad = (mx0 - mn0) * 0.15 || Math.abs(mx0) * 0.05 || 1;
        const mn = mn0 - pad, mx = mx0 + pad, X = i => P.l + (hok.length > 1 ? i / (hok.length - 1) : .5) * (W - P.l - P.r), Y = v => P.t + (1 - (v - mn) / (mx - mn)) * (H - P.t - P.b);
        const vonal = pont.map((p, j) => `${j ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
        const terulet = pont.length > 1 ? `${vonal} L${X(pont[pont.length - 1][0]).toFixed(1)},${H - P.b} L${X(pont[0][0]).toFixed(1)},${H - P.b} Z` : '';
        const lep = Math.max(1, Math.ceil(hok.length / 8));
        const px = i => ((X(i) / W) * 100).toFixed(2), py = v => ((Y(v) / H) * 100).toFixed(2);
        grafika = `<div class="pz-vg-g"><svg class="pz-vg-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(s.n)} havi alakulása">
            <defs><linearGradient id="pzVgG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4f78cf" stop-opacity=".22"/><stop offset="1" stop-color="#4f78cf" stop-opacity="0"/></linearGradient></defs>
            ${[0, .5, 1].map(f => `<line x1="${P.l}" x2="${W - P.r}" y1="${(P.t + f * (H - P.t - P.b)).toFixed(1)}" y2="${(P.t + f * (H - P.t - P.b)).toFixed(1)}" class="r" vector-effect="non-scaling-stroke"/>`).join('')}
            ${terulet ? `<path d="${terulet}" fill="url(#pzVgG)"/>` : ''}<path d="${vonal}" class="v" vector-effect="non-scaling-stroke"/></svg>
            ${pont.map(p => `<i class="pz-vg-p" style="left:${px(p[0])}%;top:${py(p[1])}%" title="${esc(pzHoNev(hok[p[0]]))}: ${pzFt(p[1])} Ft"></i>`).join('')}
            ${hok.map((h, i) => i % lep && i !== hok.length - 1 ? '' : `<span class="pz-vg-h ${i === 0 ? 'b' : i === hok.length - 1 ? 'j' : ''}" style="left:${px(i)}%">${h.slice(5, 7) === '01' ? h.slice(0, 4) + ' ' : ''}${(PZ_MONTHS[+h.slice(5, 7) - 1] || '').slice(0, 3).toLowerCase()}</span>`).join('')}</div>`;
    }
    const ut = pont.length ? pont[pont.length - 1][1] : null, el = pont.length > 1 ? pont[0][1] : null, d = ut != null && el != null ? ut - el : null;
    return `<section class="pu-k pz-vg"><div class="pu-fej"><h3>Vagyon alakulása</h3><div class="pz-vg-ch">${sorok.filter(x => db(x) || x.k === 'netto').map(x => `<button type="button" data-pzvg="${x.k}" class="${x.k === pzVgSor ? 'on' : ''}">${esc(x.n)}</button>`).join('')}</div></div>
        <div class="pz-vg-k"><b>${ut != null ? pzFt(ut) + ' Ft' : '—'}</b>${d != null ? `<span class="${d >= 0 ? 'jo' : 'rossz'}">${d >= 0 ? '+' : '−'}${pzFt(Math.abs(d))} Ft${el ? ` (${d >= 0 ? '+' : '−'}${String(Math.abs(Math.round(d / Math.abs(el) * 1000) / 10)).replace('.', ',')}%)` : ''} · ${esc(pzHoNevKis(hok[pont[0][0]]))} óta</span>` : ''}</div>
        ${pont.length >= 2 ? grafika : `<p class="pu-ures">${pzVgSor === 'netto' ? 'A nettó vagyon havonta rögzül, amikor megnyitod ezt az oldalt – a következő hónaptól látszik a vonal.' : 'Az értéktörténet a vagyonelemek frissítésével (vagy a havi zárásban) épül fel – két hónap után rajzolódik ki.'}</p>`}</section>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pzvg]'); if(!b) return; pzVgSor = b.dataset.pzvg; const s = document.querySelector('.pz-vg'); if(s) s.outerHTML = pzVgGrafHtml(); });
