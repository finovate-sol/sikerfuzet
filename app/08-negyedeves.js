// Sikerfüzet – Negyedéves / Incentive, Erfolgsjournal, közös hét
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== KI LESZ A KÖVETKEZŐ =====
const ELO_COLS = [100,200,300,400,500,600,700,800,900,1000,1100,1200,1300];
const ELO_SEP = 500; // green separator after this milestone
const ESELY_GROUPS = [
    {key:'sajat', label:'Saját történelmi ES', cols:[500,750,1000]},
    {key:'m1', label:'Munkatárs 1', cols:[100,200,300]},
    {key:'m2', label:'Munkatárs 2', cols:[100,200,300]},
    {key:'m3', label:'Munkatárs 3', cols:[100,200,300]},
    {key:'m4', label:'Munkatárs 4', cols:[100,200,300]},
    {key:'m5', label:'Munkatárs 5', cols:[100,200,300]},
];
const ROMAN = ['I','II','III','IV'];
let kovAnchor = { year:new Date().getFullYear(), q: Math.floor(new Date().getMonth()/3)+1 };
let kovData = null;
function kovKey(){ return `sf_kov_${kovAnchor.year}_Q${kovAnchor.q}`; }
function blankKov(){ return { idopont:'', helyszin:'', elo:[], esely:[] }; }
function kovFromRaw(raw){
    const b=blankKov();
    if(raw){ b.idopont=raw.idopont||''; b.helyszin=raw.helyszin||'';
        if(Array.isArray(raw.elo)) b.elo=raw.elo.map(r=>({resztvevo:r.resztvevo||'',mnb:r.mnb||'',vezeto:r.vezeto||'',eh:Number(r.eh)||0}));
        if(Array.isArray(raw.esely)) b.esely=raw.esely.map(r=>({resztvevo:r.resztvevo||'',vezeto:r.vezeto||'',m:Object.assign({},r.m)}));
    }
    return b;
}
// Megosztott, Firestore-alapú negyedéves adat – localStorage csak gyors induláshoz/
// tartalék offline cache-ként (ha nincs Firebase konfigurálva, csak azt használjuk).
// A szeminárium időpontja / helyszíne közös (config/app.szeminarium), a résztvevők csapatonként külön.
async function loadKov(){
    const d = await loadKovCsapat(), sz = (((window._admCfg || {}).szeminarium) || {})[kovKey()];
    if(sz){ d.idopont = sz.idopont || d.idopont; d.helyszin = sz.helyszin || d.helyszin; }
    return d;
}
async function loadKovCsapat(){
    const key=kovKey();
    if(window.sfIsConfigured && typeof window.sfGetKovQuarter==='function'){
        try {
            const remote=await window.sfGetKovQuarter(key);
            if(remote){ store.save(key, remote); return kovFromRaw(remote); }
        } catch(e){ console.warn('Ki lesz következő betöltése a felhőből sikertelen:', e); }
    }
    return kovFromRaw(store.load(key, null));
}
let kovSaveTimer=null;
// A „Ki lesz a következő” oldalt a vezetők (akiknek van beosztottjuk) és az admin vezetik, a többiek csak megnézik.
const kovIrhat=()=>!window.sfIsConfigured || !!window.sfIsAdmin || !!window.sfIsLeader;
function saveKov(){
    if(!kovIrhat()) return;
    const key=kovKey();
    store.save(key, kovData);
    if(window.sfIsConfigured && typeof window.sfSaveKovQuarter==='function'){
        clearTimeout(kovSaveTimer);
        const snapshot=JSON.parse(JSON.stringify(kovData));
        kovSaveTimer=setTimeout(()=>{
            window.sfSaveKovQuarter(key, snapshot).catch(e=>console.warn('Ki lesz következő mentése a felhőbe sikertelen:', e));
        }, 800);
    }
}
function kovShift(d){ let q=kovAnchor.q+d, y=kovAnchor.year; while(q<1){q+=4;y--;} while(q>4){q-=4;y++;} kovAnchor={year:y,q}; }
// Tiszta render a memóriában lévő kovData-ból – szerkesztés után azonnal (optimistán)
// frissíthető, hálózati várakozás nélkül.
function renderKovBody(){
    const body=document.getElementById('kovBody'); if(!body) return;
    document.getElementById('kovQLabel').textContent=`${kovAnchor.year}. ${ROMAN[kovAnchor.q-1]}. negyedév`;
    const kIc=(p)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

    // --- Statisztikák ---
    const eloCount=kovData.elo.length;
    const ELO_TARGET=20;
    const vezetok=new Set(kovData.elo.concat(kovData.esely).map(r=>(r.vezeto||'').trim().toLowerCase()).filter(Boolean));
    const eselyCount=kovData.esely.length;
    const progress=Math.min(100,Math.round(eloCount/ELO_TARGET*100));

    // --- Fejléc + statkártyák ---
    document.getElementById('page-kovetkezo')?.classList.toggle('kov-olvas', !kovIrhat());
    let html=`${kovIrhat() ? '' : '<p class="kov-olvas-jel">' + sfIkon('szem') + ' Csak megtekintés – a résztvevőket a vezetők és az admin vezetik.</p>'}<div class="kov-hero">
        <div class="kov-hero-txt"><h2>Negyedéves – ki lesz a következő?</h2><p>Kövesd nyomon az előkészítő- és esélyszeminárium résztvevőit negyedévről negyedévre.</p></div>
        <div class="kov-meta">
            <div class="kov-meta-item"><span class="kov-meta-ic sc-blue">${kIc('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>')}</span><div><div class="kov-meta-l">Időpont</div><div class="kov-meta-v">${kovData.idopont ? esc(kovData.idopont) : '—'}</div></div></div>
            <div class="kov-meta-item"><span class="kov-meta-ic sc-purple">${kIc('<path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>')}</span><div><div class="kov-meta-l">Helyszín</div><div class="kov-meta-v">${kovData.helyszin ? esc(kovData.helyszin) : '—'}</div></div></div>
        </div>
    </div>`;
    html+=`<div class="kov-stats">
        <div class="kov-stat"><span class="kov-stat-ic sc-blue">${kIc('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>')}</span><div><div class="kov-stat-n">${eloCount}<span class="kov-stat-sub">/ ${ELO_TARGET}</span></div><div class="kov-stat-l">Előkészítő résztvevő</div></div></div>
        <div class="kov-stat"><span class="kov-stat-ic sc-green">${kIc('<path d="m9 12 2 2 4-4"/><path d="M12 3a9 9 0 1 0 9 9"/><path d="M21 3v6h-6"/>')}</span><div><div class="kov-stat-n">${vezetok.size}</div><div class="kov-stat-l">Egyedi vezető / beszervező</div></div></div>
        <div class="kov-stat"><span class="kov-stat-ic sc-purple">${kIc('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>')}</span><div><div class="kov-stat-n">${progress}%</div><div class="kov-stat-l">Haladás (${ELO_TARGET} főig)</div><div class="goals-bar" style="margin:8px 0 0;"><span style="width:${progress}%"></span></div></div></div>
    </div>`;

    html+=`<div class="kov-csop-sw"><span>Csoportosítás</span><div class="kov-nezet-sw">${[['nincs', 'Nincs'], ['beszervezo', 'Beszervező szerint']].map(([k, n]) => `<button type="button" data-kovcsop="${k}" class="${kovCsop === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
    // --- Előkészítőszeminárium ---
    html+=`<section class="card kov-sec"><div class="card-head"><h2><span class="icon">${kIc('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>')}</span>Előkészítő szeminárium</h2><button class="btn-edit" id="kovAddElo">+ Résztvevő</button></div><div class="card-body" style="padding:0;">`;
    const eloThSep=ELO_COLS.map(c=>`<th class="kov-eh-th${c===ELO_SEP?' kov-sep':''}">${c}</th>`).join('');
    html+=`<div class="kov-table-wrap"><table class="kov"><thead><tr><th class="kov-num">#</th><th class="kov-resztvevo">Résztvevő</th><th class="kov-vezeto">Vezető / Beszervező</th><th class="kov-mnb">MNB</th><th class="kov-eh-num">EH</th>${eloThSep}<th></th></tr></thead><tbody>`;
    html+= kovData.elo.length ? kovSorok('elo').map(x=>{ if(x.fej) return kovFejTr(x, ELO_COLS.length+6); const r=x.r, i=x.i;
        const eh=Number(r.eh)||0;
        const lastGreen=ELO_COLS.filter(c=>c<=eh).pop()||0;
        const cells=ELO_COLS.map(c=>{
            const green=c<=eh, isLast=c===lastGreen&&eh>0;
            return `<td class="kov-eh-cell${c===ELO_SEP?' kov-sep':''}${green?' green':''}" data-ke2="elo" data-ki2="${i}" data-kc2="${c}">${isLast?`<span class="kov-eh-val">${eh}</span>`:''}</td>`;
        }).join('');
        return `<tr>
            <td class="kov-num" style="color:var(--muted);font-size:11px;">${x.n}.</td>
            <td class="kov-resztvevo"><input data-ke="elo" data-ki="${i}" data-kf="resztvevo" value="${esc(r.resztvevo)}" placeholder="Név"></td>
            <td class="kov-vezeto"><input data-ke="elo" data-ki="${i}" data-kf="vezeto" value="${esc(r.vezeto)}" placeholder="Vezető / beszervező"></td>
            <td class="kov-mnb"><input data-ke="elo" data-ki="${i}" data-kf="mnb" value="${esc(r.mnb)}" placeholder="Ok / dátum" style="width:72px;text-align:center;"></td>
            <td class="kov-eh-num"><input type="text" inputmode="numeric" data-ke="elo" data-ki="${i}" data-kf="eh" value="${eh||''}" placeholder="EH"></td>
            ${cells}
            <td><button class="row-del" data-kdel="elo:${i}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button></td></tr>`;
    }).join('')
        : `<tr><td colspan="${ELO_COLS.length+6}" class="kov-empty">Még nincs résztvevő.</td></tr>`;
    html+=`</tbody></table></div>`;
    // telefonon résztvevőnként egy kártya (ugyanazok a mezők és mérföldkövek)
    html+=`<div class="kov-mob">${kovData.elo.length ? kovSorok('elo').map(x=>{ if(x.fej) return kovFejMob(x); const r=x.r, i=x.i; const eh=Number(r.eh)||0, max=ELO_COLS[ELO_COLS.length-1];
        return `<div class="kov-mk"><div class="kov-mk-f"><span class="kov-mk-n">${x.n}.</span><input data-ke="elo" data-ki="${i}" data-kf="resztvevo" value="${esc(r.resztvevo)}" placeholder="Résztvevő neve"><button class="row-del" data-kdel="elo:${i}" title="Törlés" aria-label="Törlés">✕</button></div>
            <div class="kov-mk-2"><label><small>Vezető / Beszervező</small><input data-ke="elo" data-ki="${i}" data-kf="vezeto" value="${esc(r.vezeto)}" placeholder="Vezető / beszervező"></label><label><small>MNB</small><input data-ke="elo" data-ki="${i}" data-kf="mnb" value="${esc(r.mnb)}" placeholder="Ok / dátum"></label><label class="eh"><small>EH</small><input type="text" inputmode="numeric" data-ke="elo" data-ki="${i}" data-kf="eh" value="${eh||''}" placeholder="0"></label></div>
            <div class="kov-mk-sav"><i style="width:${Math.min(100, eh/max*100).toFixed(0)}%"></i><b style="left:${(ELO_SEP/max*100).toFixed(1)}%"></b></div>
            <div class="kov-mk-mk">${ELO_COLS.map(c=>`<button type="button" class="${c<=eh?'on':''}${c===ELO_SEP?' sep':''}" data-ke2="elo" data-ki2="${i}" data-kc2="${c}">${c}</button>`).join('')}</div></div>`; }).join('')
        : '<p class="kov-empty">Még nincs résztvevő.</p>'}</div></div></section>`;

    // --- Esélyszeminárium ---
    html+=`<section class="card kov-sec"><div class="card-head"><h2><span class="icon">${kIc('<circle cx="12" cy="8" r="5"/><path d="M8.5 12.5 7 22l5-3 5 3-1.5-9.5"/>')}</span>Esélyszeminárium</h2><button class="btn-edit" id="kovAddEsely">+ Résztvevő</button></div><div class="card-body" style="padding:0;">`;
    const h1=`<tr><th class="kov-num" rowspan="2">#</th><th class="kov-resztvevo" rowspan="2">Résztvevő</th><th class="kov-vezeto" rowspan="2">Vezető / Beszervező</th>`+ESELY_GROUPS.map(g=>`<th colspan="${g.cols.length}" class="kov-grp">${g.label}</th>`).join('')+`<th rowspan="2"></th></tr>`;
    const h2=`<tr>`+ESELY_GROUPS.map(g=>g.cols.map(c=>`<th class="kov-eh-th">${c}</th>`).join('')).join('')+`</tr>`;
    const esCols=ESELY_GROUPS.reduce((s,g)=>s+g.cols.length,0);
    html+=`<div class="kov-table-wrap"><table class="kov"><thead>${h1}${h2}</thead><tbody>`;
    html+= kovData.esely.length ? kovSorok('esely').map(x=>x.fej ? kovFejTr(x, esCols+4) : ((r,i)=>`<tr>
        <td class="kov-num" style="color:var(--muted);font-size:11px;">${x.n}.</td>
        <td class="kov-resztvevo"><input data-ke="esely" data-ki="${i}" data-kf="resztvevo" value="${esc(r.resztvevo)}" placeholder="Név"></td>
        <td class="kov-vezeto"><input data-ke="esely" data-ki="${i}" data-kf="vezeto" value="${esc(r.vezeto)}" placeholder="Vezető / beszervező"></td>`
        +ESELY_GROUPS.map(g=>g.cols.map(c=>{const k=g.key+'_'+c, on=!!(r.m&&r.m[k]); return `<td class="kov-eh-cell${on?' green':''}" data-ke3="esely" data-ki3="${i}" data-kc3="${k}"></td>`;}).join('')).join('')
        +`<td><button class="row-del" data-kdel="esely:${i}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button></td></tr>`)(x.r,x.i)).join('')
        : `<tr><td colspan="${esCols+4}" class="kov-empty">Még nincs résztvevő – add hozzá az elsőt a fenti gombbal.</td></tr>`;
    html+=`</tbody></table></div>`;
    html+=`<div class="kov-mob">${kovData.esely.length ? kovSorok('esely').map(x=>{ if(x.fej) return kovFejMob(x); const r=x.r, i=x.i; const db=ESELY_GROUPS.reduce((a,g)=>a+g.cols.filter(c=>r.m&&r.m[g.key+'_'+c]).length,0);
        return `<div class="kov-mk"><div class="kov-mk-f"><span class="kov-mk-n">${x.n}.</span><input data-ke="esely" data-ki="${i}" data-kf="resztvevo" value="${esc(r.resztvevo)}" placeholder="Résztvevő neve"><button class="row-del" data-kdel="esely:${i}" title="Törlés" aria-label="Törlés">✕</button></div>
            <div class="kov-mk-2"><label><small>Vezető / Beszervező</small><input data-ke="esely" data-ki="${i}" data-kf="vezeto" value="${esc(r.vezeto)}" placeholder="Vezető / beszervező"></label><span class="kov-mk-db">${db} / ${esCols} kész</span></div>
            ${ESELY_GROUPS.map(g=>`<div class="kov-mk-csop"><small>${esc(g.label)}</small><div class="kov-mk-mk">${g.cols.map(c=>{const k=g.key+'_'+c; return `<button type="button" class="${r.m&&r.m[k]?'on':''}" data-ke3="esely" data-ki3="${i}" data-kc3="${k}">${c}</button>`;}).join('')}</div></div>`).join('')}</div>`; }).join('')
        : '<p class="kov-empty">Még nincs résztvevő – add hozzá az elsőt a fenti gombbal.</p>'}</div></div></section>`;

    // --- Fontos tudnivalók ---
    html+=`<div class="kov-note-box"><span class="kov-note-ic">${kIc('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>')}</span><div><strong>Fontos tudnivalók</strong><ul><li>A cél negyedévente <b>${ELO_TARGET} előkészítő résztvevő</b> meghívása.</li><li>Az Előkészítő táblázatban írd be a pontos EH-t az „EH" mezőbe – a mérföldkő-cellák automatikusan zöldre váltanak; egy oszlopra kattintva is gyorsan beállíthatod a kerek értéket.</li><li>Az Esélyszemináriumnál egy-egy cellára kattintva jelölheted, hogy az adott szintet a résztvevő teljesítette.</li><li>Az adatok negyedévenként külön mentődnek – felül lapozhatsz a negyedévek között.</li></ul></div></div>`;

    body.innerHTML=html;
}
// Async belépési pont: betölti a negyedév adatait (Firestore, tartalék localStorage),
// aztán renderel. Ezt hívja a lapváltó menü és a negyedév-lapozó gombok.
// Fülsáv: alapból csak a Negyedéves; minden incentive külön fület kap (a neve a fülön állítható).
// kovNezet: 'negyed' vagy 'inc:{id}'
let kovNezet = (() => { try { const v = localStorage.getItem('sf_kov_nezet') || ''; return v.startsWith('inc:') ? v : 'negyed'; } catch(e){ return 'negyed'; } })();
// a negyedéves táblák csoportosítása: nincs / beszervező (vezető) szerint
let kovCsop = (() => { try { return localStorage.getItem('sf_kov_csop') === 'beszervezo' ? 'beszervezo' : 'nincs'; } catch(e){ return 'nincs'; } })();
const kovCsopKulcs = v => String(v || '').trim().toLowerCase();
function kovSorok(t){
    const l = kovData[t].map((r, i) => ({ r, i }));
    if(kovCsop !== 'beszervezo') return l.map((x, j) => ({ ...x, n: j + 1 }));
    const cs = new Map();
    l.forEach(x => { const k = kovCsopKulcs(x.r.vezeto) || '–'; if(!cs.has(k)) cs.set(k, { nev: String(x.r.vezeto || '').trim() || 'Nincs beszervező', l: [] }); cs.get(k).l.push(x); });
    const ki = [];
    [...cs.entries()].sort((a, b) => (a[0] === '–') - (b[0] === '–') || b[1].l.length - a[1].l.length).forEach(([k, g]) => {
        const eh = t === 'elo' ? g.l.reduce((a, x) => a + (Number(x.r.eh) || 0), 0) : null;
        ki.push({ fej: 1, nev: g.nev, db: g.l.length, eh, nincs: k === '–' });
        g.l.forEach((x, j) => ki.push({ ...x, n: j + 1 }));
    });
    return ki;
}
const kovFejTr = (x, cols) => `<tr class="kov-csop-sor${x.nincs ? ' nincs' : ''}"><td colspan="${cols}"><span class="kov-grp-av">${esc(kovMono(x.nev))}</span><b>${esc(x.nev)}</b><small>${x.db} fő${x.eh != null ? ` · ${x.eh.toLocaleString('hu-HU')} EH` : ''}</small></td></tr>`;
const kovFejMob = x => `<div class="kov-csop-mob${x.nincs ? ' nincs' : ''}"><b>${esc(x.nev)}</b><small>${x.db} fő${x.eh != null ? ` · ${x.eh.toLocaleString('hu-HU')} EH` : ''}</small></div>`;
const kovMono = n => String(n || '?').trim().split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toUpperCase() || '?';
function kovNezetSwRajz(){
    const sw = document.getElementById('kovNezetSw'); if(!sw) return;
    const l = incLathatoLista().sort(incRend);
    sw.innerHTML = `<button type="button" role="tab" data-kovnez="negyed" class="${kovNezet === 'negyed' ? 'on' : ''}">Negyedéves</button>`
        + l.map(x => `<button type="button" role="tab" data-kovnez="inc:${x.id}" class="${kovNezet === 'inc:' + x.id ? 'on' : ''}${incAllapot(x) === 'lezart' ? ' lezart' : ''}" title="${esc(x.nev || '')} · ${incDat(x.tol)} – ${incDat(x.ig)}">${esc(x.ful || x.nev || 'Incentive')}</button>`).join('')
        + (kovIrhat() ? `<button type="button" class="kov-ful-uj" data-incuj title="Új incentive">+ Incentive</button>` : '');
    sw.hidden = !l.length && !kovIrhat();
    ['kovToday', 'kovPrev', 'kovNext', 'kovQLabel'].forEach(id => { const el = document.getElementById(id); if(el) el.hidden = kovNezet !== 'negyed'; });
}
async function renderKov(){
    const body=document.getElementById('kovBody'); if(!body) return;
    body.innerHTML=sfVaz();
    await incListaBetolt();
    if(kovNezet.startsWith('inc:') && !incLathatoLista().some(x => 'inc:' + x.id === kovNezet)) kovNezet = 'negyed';
    kovNezetSwRajz();
    if(kovNezet.startsWith('inc:')){ incAktId = kovNezet.slice(4); incData = incNorm(await incOlvas('inc_' + incAktId), incLista.find(x => x.id === incAktId)); incRajz(); return; }
    kovData=await loadKov();
    renderKovBody();
}
// ===== INCENTIVE =====
// Egyedi időszakos verseny kritériumokkal. Három szint: csapat (a vezető írja ki), igazgatói (több csapat),
// országos. Tárolás a közös kov_quarters gyűjteményben: inc_lista (a lista) és inc_{id} (egy incentive).
const INC_SZINT = { csapat: ['Csapat', 'a saját csapatod – te írod ki'], igazgatoi: ['Igazgatói', 'több csapat – az igazgató írja ki'], orszagos: ['Országos', 'az országos igazgató írja ki'] };
const INC_ME = ['EH', 'fő', 'db', 'Ft', 'pont', '%'];
let incLista = null, incAktId = '', incData = null, incSzerk = false;
const incUjId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function incUj(){
    if(!kovIrhat()) return;
    const id = incUjId(), ig = new Date(); ig.setMonth(ig.getMonth() + 1);
    const fej = { id, tulaj: incEn(), tulajNev: incEnNev(), nev: 'Új incentive', ful: '', szint: 'csapat', tol: incMa(), ig: ig.toISOString().slice(0, 10) };
    incLista.push(fej); incAktId = id; kovNezet = 'inc:' + id; try { localStorage.setItem('sf_kov_nezet', kovNezet); } catch(_){}
    incData = incNorm({ kriteriumok: [{ id: incUjId(), nev: 'Termelés', cel: 500, me: 'EH' }] }, fej); incSzerk = true;
    incMent(); incIr('inc_lista', { lista: incLista }); kovNezetSwRajz(); incRajz();
    setTimeout(() => { const n = document.querySelector('[data-incf="nev"]'); if(n){ n.focus(); n.select(); } }, 0);
}
async function incOlvas(k){
    if(window.sfIsConfigured && typeof window.sfGetKovQuarter === 'function'){ try { const r = await window.sfGetKovQuarter(k); if(r){ store.save('sf_kov_' + k, r); return r; } } catch(e){} }
    return store.load('sf_kov_' + k, null);
}
const incIrT = {};
function incIr(k, d){
    if(!kovIrhat()) return; store.save('sf_kov_' + k, d);
    if(window.sfIsConfigured && typeof window.sfSaveKovQuarter === 'function'){ clearTimeout(incIrT[k]); const snap = JSON.parse(JSON.stringify(d));
        incIrT[k] = setTimeout(() => window.sfSaveKovQuarter(k, snap).catch(e => console.warn('Incentive mentése sikertelen:', e)), 700); }
}
async function incListaBetolt(){ const li = await incOlvas('inc_lista'); incLista = (li && Array.isArray(li.lista)) ? li.lista : [];
    // a régi (tulajdonos nélküli) incentive-eket a fő admin a magáénak jelöli – addig csak ő látja őket
    const en = incEn(); if(window.sfIsAdmin && en && incLista.some(x => !x.tulaj)){ incLista.forEach(x => { if(!x.tulaj){ x.tulaj = en; x.tulajNev = incEnNev(); } }); incIr('inc_lista', { lista: incLista }); } }
// Ki látja: a kiíró, a kiíró felettesei (ők a beosztottjaikét), és szinttől függően:
// csapat = a kiíró közvetlen (nem vezető) beosztottjai, igazgatói = a kiíró teljes alárendelt fája, országos = mindenki.
const incEn = () => (window.sfCurrentUser && window.sfCurrentUser.uid) || '';
const incEnNev = () => { const u = window.sfCurrentUser || {}; return u.displayName || u.email || ''; };
function incFelettesek(uid){ const m = window.sfLathatoMap || window.sfAccessMap || {}, l = []; let u = m[uid]; while(u && !l.includes(u) && l.length < 20){ l.push(u); u = m[u]; } return l; }
function incLathato(x){
    if(!x) return false; if(!window.sfIsConfigured) return true;
    const en = incEn(), t = x.tulaj;
    if(!t) return !!window.sfIsAdmin;
    if(t === en || (window.sfVisibleUids && window.sfVisibleUids.has(t))) return true;
    if(x.szint === 'orszagos') return true;
    const f = incFelettesek(en);
    // csapat szintnél a kiíró alatti vezetők (akiknek saját csapatuk van) nem látják – az nem az ő csapatuk
    return x.szint === 'igazgatoi' ? f.includes(t) : (f[0] === t && !window.sfIsLeader);
}
const incSajat = x => !window.sfIsConfigured || !!window.sfIsAdmin || (x && x.tulaj === incEn());
const incLathatoLista = () => (incLista || []).filter(incLathato);
const incNorm = (d, fej) => ({ nev: '', ful: '', szint: 'csapat', tol: '', ig: '', leiras: '', kriteriumok: [], resztvevok: [], ...(fej || {}), ...(d || {}) });
const incMa = () => new Date().toISOString().slice(0, 10);
const incAllapot = x => !x.tol || !x.ig ? 'tervezet' : incMa() < x.tol ? 'kesobb' : incMa() > x.ig ? 'lezart' : 'fut';
const incRend = (a, b) => ({ fut: 0, kesobb: 1, tervezet: 2, lezart: 3 }[incAllapot(a)] - { fut: 0, kesobb: 1, tervezet: 2, lezart: 3 }[incAllapot(b)]) || String(b.tol).localeCompare(String(a.tol));
const incDat = d => d ? d.slice(0, 10).replace(/-/g, '.') + '.' : '–';
const incMent = () => { if(!incData || !incSajat(incData)) return; incIr('inc_' + incAktId, incData);
    const f = incLista.find(x => x.id === incAktId); if(f){ Object.assign(f, { nev: incData.nev, ful: incData.ful || '', szint: incData.szint, tol: incData.tol, ig: incData.ig }); incIr('inc_lista', { lista: incLista }); } };
// az időszak hónapjai ('ÉÉÉÉ-HH'), legfeljebb 24
const HU_HO_ROV = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
function incHonapok(d){
    if(!d || !/^\d{4}-\d{2}/.test(d.tol || '') || !/^\d{4}-\d{2}/.test(d.ig || '') || d.ig < d.tol) return [];
    const l = []; let y = +d.tol.slice(0, 4), m = +d.tol.slice(5, 7); const vy = +d.ig.slice(0, 4), vm = +d.ig.slice(5, 7);
    while((y < vy || (y === vy && m <= vm)) && l.length < 24){ l.push(`${y}-${String(m).padStart(2, '0')}`); m++; if(m > 12){ m = 1; y++; } }
    return l;
}
const incHoNev = h => `${HU_HO_ROV[+h.slice(5, 7) - 1]}${h.slice(0, 4) !== String(new Date().getFullYear()) ? ' ' + h.slice(0, 4) : ''}`;
// a táblázat oszlopai: időszakos kritérium = 1 oszlop; havi kritérium („Havonta”) = hónaponként 1 oszlop (kulcs: id@ÉÉÉÉ-HH)
function incEgysegek(d){
    const ho = incHonapok(d);
    return (d.kriteriumok || []).flatMap(c => c.per === 'ho' && ho.length ? ho.map(h => ({ c, k: c.id + '@' + h, h })) : [{ c, k: c.id }]);
}
const incKrit = k => incData.kriteriumok.find(x => x.id === String(k).split('@')[0]);
// egy résztvevő teljesítése: oszloponként érték / cél (havi kritériumnál minden hónapban el kell érni)
const incTelj = r => { const k = incEgysegek(incData).filter(e => Number(e.c.cel) > 0); if(!k.length) return { db: 0, n: 0, pct: 0 };
    const ert = e => Number((r.ert || {})[e.k]) || 0;
    const db = k.filter(e => ert(e) >= Number(e.c.cel)).length;
    const pct = Math.round(k.reduce((a, e) => a + Math.min(1, ert(e) / Number(e.c.cel)), 0) / k.length * 100);
    return { db, n: k.length, pct }; };
function incRajz(){
    const body = document.getElementById('kovBody'); if(!body) return;
    const ir = kovIrhat() && incSajat(incData);
    const allNev = { fut: ['Fut', 'g'], kesobb: ['Hamarosan', 'k'], tervezet: ['Tervezet', 's'], lezart: ['Lezárult', 'z'] };
    let html = '';
    if(incData){
        const d = incData, sz = ir && incSzerk, tobbCsapat = d.szint !== 'csapat';
        const nap = d.ig ? Math.ceil((new Date(d.ig + 'T23:59:59') - new Date()) / 86400000) : null;
        const egys = incEgysegek(d), telj = d.resztvevok.map(incTelj), kesz = telj.filter(t => t.n && t.db === t.n).length;
        html += `<section class="card kov-sec inc-reszl"><div class="card-head"><h2><span class="inc-szint ${esc(d.szint)}">${esc(INC_SZINT[d.szint][0])}</span>${esc(d.nev || 'Névtelen incentive')}<em class="inc-all ${allNev[incAllapot(d)][1]}">${allNev[incAllapot(d)][0]}</em></h2>
            ${ir ? `<button class="btn-edit" data-incszerk>${sz ? '✓ Kész' : '✎ Beállítások'}</button>` : ''}</div><div class="card-body">
            ${sz ? `<div class="inc-beall">
                <label>Név<input data-incf="nev" value="${esc(d.nev)}" placeholder="pl. Téli hajrá 2026"></label>
                <label>Név a fülön <small>(rövid, nem kötelező)</small><input data-incf="ful" value="${esc(d.ful || '')}" maxlength="24" placeholder="${esc(d.nev || 'pl. Téli hajrá')}"></label>
                <label>Szint<select data-incf="szint">${Object.entries(INC_SZINT).map(([k, [n, al]]) => `<option value="${k}"${d.szint === k ? ' selected' : ''}>${n} – ${al}</option>`).join('')}</select></label>
                <label>Kezdete<input type="date" data-incf="tol" value="${esc(d.tol)}"></label><label>Vége<input type="date" data-incf="ig" value="${esc(d.ig)}"></label>
                <label class="sz2">Leírás, jutalom<textarea data-incf="leiras" rows="2" placeholder="pl. Aki teljesíti: wellness hétvége">${esc(d.leiras)}</textarea></label>
                <div class="sz2 inc-krit-sz"><b>Kritériumok</b><small>Mit kell elérni – pl. 500 EH az időszak alatt, vagy havonta 150 EH (ilyenkor a táblázatban hónaponként külön oszlop van, és minden hónapban el kell érni).</small>
                    ${d.kriteriumok.map((c, i) => `<div class="inc-krit-s"><input data-inck="${i}|nev" value="${esc(c.nev)}" placeholder="Kritérium (pl. Termelés)"><input data-inck="${i}|cel" value="${esc(c.cel)}" inputmode="decimal" placeholder="Cél"><select data-inck="${i}|me">${INC_ME.map(m => `<option${c.me === m ? ' selected' : ''}>${m}</option>`).join('')}</select><select data-inck="${i}|per" title="Egész időszakra vagy havonta kell elérni"><option value=""${c.per === 'ho' ? '' : ' selected'}>az időszak alatt</option><option value="ho"${c.per === 'ho' ? ' selected' : ''}>havonta</option></select><button type="button" class="tv-x" data-inckx="${i}" title="Törlés">×</button></div>`).join('')}
                    <button type="button" class="btn" data-inckuj>+ Kritérium</button></div>
                <div class="sz2 inc-torl"><button type="button" class="btn" data-inctorol>Incentive törlése</button></div></div>` : ''}
            <div class="inc-meta"><div><small>Időszak</small><b>${incDat(d.tol)} – ${incDat(d.ig)}</b></div><div><small>${nap == null ? 'Állapot' : nap < 0 ? 'Állapot' : 'Hátralévő idő'}</small><b>${nap == null ? 'Nincs dátum' : nap < 0 ? 'Lezárult' : nap + ' nap'}</b></div>
                <div><small>Résztvevő</small><b>${d.resztvevok.length} fő</b></div><div><small>Teljesítette</small><b>${kesz} fő</b></div></div>
            ${d.leiras ? `<p class="inc-leiras">${esc(d.leiras)}</p>` : ''}
            ${d.kriteriumok.length ? `<div class="inc-kritek">${d.kriteriumok.map(c => `<span><b>${esc(c.nev || 'Kritérium')}</b> ${c.cel ? `${Number(c.cel).toLocaleString('hu-HU')} ${esc(c.me || '')}${c.per === 'ho' ? ' / hó' : ''}` : ''}</span>`).join('')}</div>` : `<p class="kov-empty">${ir ? 'Adj meg kritériumokat a „✎ Beállítások” gombbal.' : 'Még nincsenek kritériumok.'}</p>`}
            <div class="card-head" style="padding:14px 0 8px;border:0"><h2 style="font-size:15px">Résztvevők</h2>${ir ? '<button class="btn-edit" data-incrujj>+ Résztvevő</button>' : ''}</div>
            <div class="kov-table-wrap inc-tw"><table class="kov inc-t"><thead><tr><th class="kov-num">#</th><th class="kov-resztvevo">Résztvevő</th><th class="kov-vezeto">Vezető / Beszervező</th>${tobbCsapat ? '<th class="kov-vezeto">Csapat</th>' : ''}
                ${egys.map(e => `<th class="inc-k-th${e.h ? ' inc-ho' : ''}${e.h && e.h === incMa().slice(0, 7) ? ' most' : ''}">${esc(e.c.nev || 'Kritérium')}${e.h ? ` <span class="inc-ho-n">${esc(incHoNev(e.h))}</span>` : ''}<small>${e.c.cel ? Number(e.c.cel).toLocaleString('hu-HU') + ' ' + esc(e.c.me || '') + (e.h ? ' / hó' : '') : ''}</small></th>`).join('')}<th class="inc-k-th">Teljesítés</th><th></th></tr></thead><tbody>
            ${d.resztvevok.length ? d.resztvevok.map((r, i) => { const t = telj[i];
                return `<tr><td class="kov-num" style="color:var(--muted);font-size:11px;">${i + 1}.</td>
                <td class="kov-resztvevo"><input data-incr="${i}|resztvevo" value="${esc(r.resztvevo || '')}" placeholder="Név"${ir ? '' : ' readonly'}></td>
                <td class="kov-vezeto"><input data-incr="${i}|vezeto" value="${esc(r.vezeto || '')}" placeholder="Vezető / beszervező"${ir ? '' : ' readonly'}></td>
                ${tobbCsapat ? `<td class="kov-vezeto"><input data-incr="${i}|csapat" value="${esc(r.csapat || '')}" placeholder="Csapat"${ir ? '' : ' readonly'}></td>` : ''}
                ${egys.map(({ c, k }) => { const v = Number((r.ert || {})[k]) || 0, ok = Number(c.cel) > 0 && v >= Number(c.cel), pc = Number(c.cel) > 0 ? Math.min(100, v / Number(c.cel) * 100) : 0;
                    return `<td class="inc-k-td${ok ? ' ok' : ''}"><input data-incrv="${i}|${k}" value="${(r.ert || {})[k] ?? ''}" inputmode="decimal" placeholder="0"${ir ? '' : ' readonly'}><i><em style="width:${pc.toFixed(0)}%"></em></i></td>`; }).join('')}
                <td class="inc-k-td${t.n && t.db === t.n ? ' ok' : ''}"><b class="inc-pct">${t.n ? (t.db === t.n ? '✓ Teljesítve' : t.pct + '%') : '–'}</b></td>
                <td>${ir ? `<button class="row-del" data-incrx="${i}" title="Törlés">✕</button>` : ''}</td></tr>`; }).join('')
            : `<tr><td colspan="${egys.length + 5 + (tobbCsapat ? 1 : 0)}" class="kov-empty">Még nincs résztvevő.</td></tr>`}
            </tbody></table></div>
            ${tobbCsapat ? `<p class="inc-megj">Igazgatói / országos incentive: a több csapat résztvevőit itt egy közös listában vezetheted – a „Csapat” oszlopba írd, kinek a csapatából jön.</p>` : ''}
        </div></section>`;
    }
    body.innerHTML = html;
}
(function(){
    const sw = document.getElementById('kovNezetSw'); if(sw) sw.addEventListener('click', e => {
        if(e.target.closest('[data-incuj]')){ incUj(); return; }
        const b = e.target.closest('[data-kovnez]'); if(!b || b.dataset.kovnez === kovNezet) return;
        kovNezet = b.dataset.kovnez; incSzerk = false; try { localStorage.setItem('sf_kov_nezet', kovNezet); } catch(_){} renderKov(); });
    const body = document.getElementById('kovBody'); if(!body) return;
    body.addEventListener('click', async e => {
        const cs = e.target.closest('[data-kovcsop]'); if(cs){ kovCsop = cs.dataset.kovcsop; try { localStorage.setItem('sf_kov_csop', kovCsop); } catch(_){} renderKovBody(); return; }
        if(!kovNezet.startsWith('inc:') || !kovIrhat() || !incData || !incSajat(incData)) return;
        if(e.target.closest('[data-incszerk]')){ incSzerk = !incSzerk; incRajz(); return; }
        if(e.target.closest('[data-inckuj]')){ incData.kriteriumok.push({ id: incUjId(), nev: '', cel: '', me: 'db' }); incMent(); incRajz(); return; }
        const kx = e.target.closest('[data-inckx]'); if(kx){ incData.kriteriumok.splice(+kx.dataset.inckx, 1); incMent(); incRajz(); return; }
        if(e.target.closest('[data-incrujj]')){ incData.resztvevok.push({ resztvevo: '', vezeto: '', csapat: '', ert: {} }); incMent(); incRajz(); setTimeout(() => { const l = body.querySelectorAll('[data-incr$="|resztvevo"]'); l[l.length - 1]?.focus(); }, 0); return; }
        const rx = e.target.closest('[data-incrx]'); if(rx){ incData.resztvevok.splice(+rx.dataset.incrx, 1); incMent(); incRajz(); return; }
        if(e.target.closest('[data-inctorol]')){ if(!confirm(`Biztosan törlöd: „${incData.nev}”? Az adatai is elvesznek.`)) return;
            incLista = incLista.filter(x => x.id !== incAktId); incIr('inc_lista', { lista: incLista }); incIr('inc_' + incAktId, { torolve: true });
            incAktId = ''; incData = null; incSzerk = false; kovNezet = 'negyed'; try { localStorage.setItem('sf_kov_nezet', kovNezet); } catch(_){} renderKov(); return; }
    });
    body.addEventListener('input', e => {
        if(!kovNezet.startsWith('inc:') || !incData || !kovIrhat() || !incSajat(incData)) return; const t = e.target;
        if(t.dataset.incf){ incData[t.dataset.incf] = t.value; incMent(); if(t.dataset.incf === 'nev' || t.dataset.incf === 'ful') kovNezetSwRajz(); return; }
        if(t.dataset.inck){ const [i, k] = t.dataset.inck.split('|'); incData.kriteriumok[+i][k] = t.value; incMent(); return; }
        if(t.dataset.incr){ const [i, k] = t.dataset.incr.split('|'); incData.resztvevok[+i][k] = t.value; incMent(); return; }
        if(t.dataset.incrv){ const [i, k] = t.dataset.incrv.split('|'), r = incData.resztvevok[+i]; r.ert = r.ert || {}; r.ert[k] = t.value.replace(',', '.').replace(/[^\d.]/g, ''); incMent();
            const td = t.closest('td'), c = incKrit(k), v = Number(r.ert[k]) || 0;
            if(td && c){ td.classList.toggle('ok', Number(c.cel) > 0 && v >= Number(c.cel)); const em = td.querySelector('em'); if(em) em.style.width = (Number(c.cel) > 0 ? Math.min(100, v / Number(c.cel) * 100) : 0).toFixed(0) + '%'; }
            const tr = t.closest('tr'), tt = incTelj(r), pt = tr && tr.querySelector('.inc-pct'); if(pt){ pt.textContent = tt.n ? (tt.db === tt.n ? '✓ Teljesítve' : tt.pct + '%') : '–'; pt.closest('td').classList.toggle('ok', !!tt.n && tt.db === tt.n); }
            return; }
    });
    // szint / dátum / kritérium változásakor a táblázat fejléce is frissül
    // (szövegmezőnél nem: a mező elhagyásakor az újrarajzolás elnyelné a következő kattintást – a „Kész” úgyis frissít)
    // a dátummezőt nem rajzoljuk újra változáskor: gépelés közben (év, hónap, nap) minden lépés „change”, és az újrarajzolás
    // kivenné a fókuszt – így csak a naptárválasztóval lehetett dátumot adni. A mező elhagyásakor frissítünk.
    body.addEventListener('change', e => { if(!kovNezet.startsWith('inc:') || !incData) return; const t = e.target; if((t.dataset.incf || t.dataset.inck) && t.tagName === 'SELECT') incRajz(); });
    body.addEventListener('focusout', e => { const t = e.target; if(!kovNezet.startsWith('inc:') || !incData || t.type !== 'date' || !t.dataset.incf) return;
        setTimeout(() => { const f = document.activeElement; if(f && f.type === 'date' && f.dataset.incf && body.contains(f)) return; incRajz(); if(f && f.dataset && f.dataset.incf){ const u = body.querySelector(`[data-incf="${f.dataset.incf}"]`); if(u) u.focus(); } }, 120); });
})();
(function(){
    const body=document.getElementById('kovBody'); if(!body) return;
    body.addEventListener('input', e=>{
        const t=e.target;
        if(t.dataset.ke && t.dataset.kf){
            const row=kovData[t.dataset.ke][+t.dataset.ki];
            row[t.dataset.kf]=t.value;
            saveKov(); return;
        }
    });
    body.addEventListener('change', e=>{
        const t=e.target;
        // Pontos EH beírása – csak elengedéskor/Enterre frissítjük a mérföldkő-cellákat,
        // hogy gépelés közben ne veszítse el a fókuszt a mező. Az adat már mentve van
        // (az 'input' minden billentyűleütésre ment), csak a nézetet frissítjük.
        if(t.dataset.ke==='elo' && t.dataset.kf==='eh'){ renderKovBody(); return; }
    });
    body.addEventListener('click', e=>{
        const d=e.target.closest('[data-kdel]');
        if(d){ const p=d.dataset.kdel.split(':'); kovData[p[0]].splice(+p[1],1); renderKovBody(); saveKov(); return; }
        if(e.target.closest('#kovAddElo')){ kovData.elo.push({resztvevo:'',mnb:'',vezeto:'',eh:0}); renderKovBody(); saveKov(); return; }
        if(e.target.closest('#kovAddEsely')){ kovData.esely.push({resztvevo:'',vezeto:'',m:{}}); renderKovBody(); saveKov(); return; }
        // EH mérföldkő-cella kattintás (Előkészítő) – gyors, kerek érték beállítása
        const cell=e.target.closest('[data-ke2]');
        if(cell && cell.dataset.ke2==='elo'){
            const idx=+cell.dataset.ki2, colVal=+cell.dataset.kc2;
            const row=kovData.elo[idx];
            row.eh = (row.eh===colVal) ? 0 : colVal;
            renderKovBody(); saveKov(); return;
        }
        // Esély-cella kattintás – független zöld/fehér váltás
        const cell3=e.target.closest('[data-ke3]');
        if(cell3 && cell3.dataset.ke3==='esely'){
            const idx=+cell3.dataset.ki3, key=cell3.dataset.kc3;
            const row=kovData.esely[idx];
            row.m=row.m||{}; row.m[key]=!row.m[key];
            renderKovBody(); saveKov(); return;
        }
    });
    document.getElementById('kovPrev').addEventListener('click', ()=>{ kovShift(-1); renderKov(); });
    document.getElementById('kovNext').addEventListener('click', ()=>{ kovShift(1); renderKov(); });
    document.getElementById('kovToday').addEventListener('click', ()=>{ kovAnchor={year:new Date().getFullYear(), q:Math.floor(new Date().getMonth()/3)+1}; renderKov(); });
})();

// ===== ERFOLGSJOURNAL =====
// Átvitel a Sikerfüzetből: a „Sikerfüzet → Erfolgsjournal” könyvjelző az Erfolgsjournal oldalán fut, és a mezőket
// a feliratuk alapján tölti ki (Havi célok, Havi képlet; az Aktuális héten a CÉL / VAN párok és a Szerviz).
// Az adatot a Sikerfüzet-ablaktól kéri (ha a Sikerfüzet nyitotta meg az Erfolgsjournalt), különben a vágólapról
// („Számok másolása”), végső esetben beillesztéssel.
const EJ_ORIGIN = 'https://erfolgsjournal.app';
const ejSzam = v => String(v ?? '').replace(/\s+/g, '').replace(',', '.');
function ejAdat(){
    const honapok = {}, akt = currentHaviWeek(), alap = [haviAnchor, akt.monthDate];
    const lista = [];
    alap.forEach(a => [-1, 0, 1].forEach(k => { const ho = new Date(a.getFullYear(), a.getMonth() + k, 1); if(!lista.some(x => +x === +ho)) lista.push(ho); }));
    for(const k of ejSor){ const [y, m] = k.split('-').map(Number), ho = new Date(y, m - 1, 1); if(!lista.some(x => +x === +ho)) lista.push(ho); }
    const zarH = ejHetLezarando();
    lista.forEach(ho => {
        const d = loadHavi(ho), n = haviWeekRanges(ho).length, k0 = haviKezdet(ho.getFullYear(), ho.getMonth());
        const lez = w => { const t = new Date(k0); t.setDate(t.getDate() + w * 7); return t <= zarH ? 1 : 0; };   // lezárt hét → validálható
        honapok[`${ho.getFullYear()}-${ho.getMonth() + 1}`] = { celPenz: ejSzam(d.celPenz), celES: ejSzam(d.celES), formula: d.formula.map(ejSzam),
            hetek: Array.from({ length: n }, (_, w) => ({ kw: haviWeekKW(ho, w), lez: lez(w), cel: d.weeks[w].cel.map(ejSzam), van: ejVan(ho, w, d.weeks[w].van), szv: ejSzam(d.weeks[w].szv), ...ej321(ho, w) })) };
    });
    return { v: 1, akt: haviWeekKW(akt.monthDate, akt.weekIdx), honapok, het: ejHetTerv(), ...(ejSor.length ? { sor: ejSor.slice() } : {}) };
}
// a hét Van-számai; az üresen hagyott Ajánlások helyére a Sikerfüzet által számolt érték (a héten felvett, ajánlóval
// rögzített új ügyfelek) – ezt a Havi terv csak javaslatként mutatja, így beírás nélkül nem ment volna át a Journalba
function ejVan(ho, w, van){
    const v = van.map(ejSzam);
    if(String(v[7] ?? '').trim() === '' && typeof haviAutoErtek === 'function'){
        try { const a = haviAutoErtek(ho, w); if(a && a[7] > 0) v[7] = String(a[7]); } catch(_){}
    }
    return v;
}
// a hét 3-2-1 listája (Saját pénzem / Saját karrierem): a folyó TP-ciklusban az élő lista, korábban az elmentett
// { h321: { penz: [{ n, j, t, e }], karr: [...] } } – j: jegyzet (mire · telefon · jegyzet), t: típus, e: ok | no | pending
function ej321(ho, w){
    try {
        const ck = tpHetCiklus(ho, w), most = tpCiklusKulcs(), d = (typeof PRV !== 'undefined' && PRV.tp_hetek) || null;
        const CEL = { E: 'Elemzés', TA: 'Tanácsadás', SZ: 'Szerviz', F1: 'FI', F2: 'TOB', FI: 'FI', TOB: 'TOB', PG: 'PG', Info: 'Info', Kávés: 'Kávés találkozó' };
        // Journal 3-2-1: Jegyzetek = telefonszám / jegyzet, Típus = mire (E / TA / SZ, karriernél F1 / F2), Eredmény = a ✓ / ✕ / – jelölés
        // Jegyzetek = „telefonszám / jegyzet”, Típus = mire, Eredmény = ✅ Sikerült (dátum) / ❌ Nem sikerült / Nem lett hívva (e)
        const ki = x => { const tel = String(x.phone || '').trim(), jg = String(x.j || '').trim();
            return { n: String(x.name || '').trim(), j: [tel, jg].filter(Boolean).join(' / '), tel, t: CEL[x.c] || x.c || '', e: x.e || 'pending' }; };
        let pill = null;
        if(ck === most || (ck < most && d && d.ciklus === ck)){ const sor = l => hetSorok(l).map(({ r }) => { const m = HET_MEZO[l]; return { name: r.name, phone: r.phone, c: r[m.c], t: r[m.t], j: r[m.j], e: r[m.e] }; }); pill = { penz: sor('penz'), karr: sor('karr') }; }
        else if(ck < most && d && d.hetek && d.hetek[ck]) pill = d.hetek[ck];
        if(!pill) return {};
        const o = { penz: (pill.penz || []).map(ki).filter(x => x.n).slice(0, HET_SOR.penz), karr: (pill.karr || []).map(ki).filter(x => x.n).slice(0, HET_SOR.karr) };
        return o.penz.length || o.karr.length ? { h321: o } : {};
    } catch(_){ return {}; }
}
// ===== Heti átvitel =====
// A lezárandó hét: szombattól (0:00) a folyó hét, előtte az előző (validálás szempontjából mindig a már véget ért / épp véget érő hét);
// mellé a következő hét előkészítése (Cél, 3-2-1, időpontok). A hetek hétfőtől vasárnapig tartanak (haviKezdet hétfő).
function ejHetfo(d){ const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function ejHetLezarando(most){
    most = most || new Date(); const h = ejHetfo(most);
    if(!(most.getDay() === 0 || most.getDay() === 6)) h.setDate(h.getDate() - 7);
    return h;
}
function ejHetInfo(hetfo){ const w = haviWeekForDate(hetfo); return { ev: w.monthDate.getFullYear(), ho: w.monthDate.getMonth() + 1, kw: haviWeekKW(w.monthDate, w.weekIdx), hoD: w.monthDate }; }
function ejHetTerv(){
    const z = ejHetLezarando(), e = new Date(z); e.setDate(e.getDate() + 7);
    const a = ejHetInfo(z), b = ejHetInfo(e);
    return { lepesek: [{ ev: a.ev, ho: a.ho, kw: a.kw, val: true }, { ev: b.ev, ho: b.ho, kw: b.kw, val: false }] };
}
// visszamenőleges átvitel: a még át nem vitt hónapok sora (a legrégebbitől), a bővítmény egymás után végigmegy rajtuk
var ejSor = [];
// azok a lezárt hónapok (legfeljebb 6 hónapra vissza), amelyekhez van havi terv, de még nem jelölted „Kész”-nek
function ejHatralek(){
    const cu = window.sfCurrentUser; if(!cu || !cu.uid) return [];
    const akt = currentHaviWeek().monthDate, l = [];
    for(let i = 6; i >= 1; i--){ const ho = new Date(akt.getFullYear(), akt.getMonth() - i, 1);
        if(!store.load(`sf_ej_kesz_${cu.uid}_${ho.getFullYear()}_${ho.getMonth()}`, 0) && hzVanTerv(loadHavi(ho))) l.push(ho); }
    return l;
}
// Az Erfolgsjournal más oldalba nem ágyazható → rendes böngészőlapon nyitjuk (telepített appból is a böngészőben nyílik).
// A számok a cím # utáni részében mennek (base64); a Chrome-bővítmény betöltéskor elmenti, kiveszi a címből,
// és az „auto” jelzés miatt magától végigmegy a hónapon (képlet + minden hét Cél / Van).
function ejHash(){ try { return '#sfej=' + btoa(unescape(encodeURIComponent(JSON.stringify(Object.assign(ejAdat(), ejEsem ? { esem: ejEsem } : {}, ejModAkt ? { auto: ejModAkt } : {}))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch(_){ return ''; } }
// Erfolgsjournal belépés (Beállítások → Kapcsolatok): felhasználónként, CSAK ezen az eszközön (localStorage)
window.sfEjBelep = {
    kulcs(){ const u = window.sfCurrentUser && window.sfCurrentUser.uid; return u ? 'sf_ej_belep_' + u : null; },
    olvas(){ const k = this.kulcs(); if(!k) return null; const v = store.load(k, null); return v && v.email && v.jelszo ? v : null; },
    ment(email, jelszo){ const k = this.kulcs(); if(!k) return; if(email && jelszo) store.save(k, { email, jelszo }); else { try { localStorage.removeItem(k); } catch(_){} }
        // a bővítménynek külön üzenetben: törölni csak kifejezett kérésre töröl (nem akkor, ha épp nem olvasható – pl. még nincs bejelentkezve a Sikerfüzetbe)
        try { window.postMessage(email && jelszo ? { sfejBelep: { email, jelszo } } : { sfejBelepTorol: 1 }, location.origin); } catch(_){}
        ejBovnekAd(); },
    // induláskor (és a Kapcsolatok mentésekor) átadjuk a bővítménynek, hogy a Havi terv megnyitása nélkül is be tudjon lépni
    atad(){ const v = this.olvas(); if(v && ejBovVerzio()) try { window.postMessage({ sfejBelep: v }, location.origin); } catch(_){} }
};
setTimeout(function ejBelepAtad(n){ if(!window.sfCurrentUser) return (n || 0) < 40 && setTimeout(() => ejBelepAtad((n || 0) + 1), 3000); window.sfEjBelep.atad();
    if(typeof PRV !== 'undefined' && !PRV.tp_hetek && typeof prvBetolt === 'function') prvBetolt('tp_hetek').catch(() => {}); }, 2500);
// a bővítménynek (a Sikerfüzet lapján futó része) közvetlenül is átadjuk a számokat
// az ügyfél-időpontokat (Google Naptár) a háttérben kérjük le, és amint megvannak, újra átadjuk
let ejEsem = null, ejEsemFut = false;
// a belépési adat csak akkor megy az átadással, ha van – hiányában NEM küldünk semmit (a régi bővítmény a hiányt törlésnek vette)
const ejBelepUzi = () => { const v = window.sfEjBelep.olvas(); return v ? { belep: v } : {}; };
function ejBovnekAd(ut){
    if(typeof PRV !== 'undefined' && !PRV.tp_hetek && typeof prvBetolt === 'function' && window.sfCurrentUser) prvBetolt('tp_hetek').then(() => { try { if(ejBovVerzio()) window.postMessage({ sfejMent: Object.assign(ejAdat(), ejEsem ? { esem: ejEsem } : {}), ut: '', ...ejBelepUzi() }, location.origin); } catch(_){} }).catch(() => {});
    // az átadás csak akkor megy, ha a bővítmény látja ezt a lapot; az időpontokat viszont mindig előre lekérjük,
    // hogy a megnyitó link (#sfej=…) is vigye őket – akkor is, ha a lap a bővítmény telepítése előtt nyílt meg
    const kuld = u => { if(!ejBovVerzio()) return; try { const a = ejAdat(); if(ejEsem) a.esem = ejEsem; window.postMessage({ sfejMent: a, ut: u || '', ...(u && ejModAkt ? { mod: ejModAkt } : {}), ...ejBelepUzi() }, location.origin); } catch(_){} };
    kuld(ut);
    if(ejEsemFut || typeof window.sfOvbIdopontok !== 'function' || (window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid)) return;
    ejEsemFut = true;
    const kk = Object.keys(ejAdat().honapok).map(k => k.split('-').map(Number)).map(([y, m]) => new Date(y, m - 1, 1)).sort((a, b) => a - b);
    const tol = new Date(kk[0].getFullYear(), kk[0].getMonth(), -7), ig = new Date(kk[kk.length - 1].getFullYear(), kk[kk.length - 1].getMonth() + 1, 8);
    let jo = false;
    window.sfOvbIdopontok(tol, ig).then(l => { if(l){ jo = true; ejEsem = l; kuld(''); } }).catch(() => {}).finally(() => { setTimeout(() => { ejEsemFut = false; }, jo ? 60000 : 5000); });
}
// a Sikerfüzetben választott feladat (val | het | ho | havi) – az Erfolgsjournal oldalán a bővítmény magától elindítja
var ejModAkt = '';
const ejHoNev = d => d.toLocaleDateString('hu-HU', { year: 'numeric', month: 'long' });
const ejTartam = hetfo => { const v = new Date(hetfo); v.setDate(v.getDate() + 6); const f = d => `${d.getMonth() + 1}. ${d.getDate()}.`; return `${f(hetfo)} – ${f(v)}`; };
// Választó: mit vigyen át? (a hónap / hét a választásból jön, nem kell az Erfolgsjournalban újra kérdezni)
function ejAblak(ho){
    // a hetek elmentett 3-2-1 listája (privat/tp_hetek) legyen betöltve, mire a választásra kattint – különben a lezárt hetek listája nem menne át
    if(typeof PRV !== 'undefined' && !PRV.tp_hetek && typeof prvBetolt === 'function' && window.sfCurrentUser) prvBetolt('tp_hetek').catch(() => {});
    const [elo, kov] = ejHetTerv().lepesek, z = ejHetLezarando(), k = new Date(z); k.setDate(k.getDate() + 7);
    const hoTerv = new Date(ho.getFullYear(), ho.getMonth(), 1), most = currentHaviWeek().monthDate;
    const hoKulcs = d => `${d.getFullYear()}-${d.getMonth() + 1}`;
    // hónapválasztó: 6 hónap vissza → a következő hónap; elmaradt hónapok esetén „mind” is
    const hok = Array.from({ length: 8 }, (_, i) => new Date(most.getFullYear(), most.getMonth() - 6 + i, 1));
    const sorTobb = ejSor.length > 1 ? ejSor.slice() : null;
    const hoOpc = (sorTobb ? `<option value="*">Minden elmaradt – ${sorTobb.length} hónap</option>` : '') + hok.map(d => `<option value="${hoKulcs(d)}"${!sorTobb && +d === +hoTerv ? ' selected' : ''}>${ejHoNev(d)}</option>`).join('');
    // hétválasztó: 8 hét vissza → a jövő hét (hétfőtől vasárnapig)
    const hetek = Array.from({ length: 10 }, (_, i) => { const h = new Date(z); h.setDate(h.getDate() + (i - 8) * 7); return h; });
    const hetOpc = hetek.map(h => { const inf = ejHetInfo(h); return `<option value="${inf.kw}|${inf.ev}-${inf.ho}"${+h === +z ? ' selected' : ''}>${inf.kw}. hét (${ejTartam(h)})</option>`; }).join('');
    const IK = { pipa: '<path d="M20 6 9 17l-5-5"/>', tobb: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>', lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>' };
    const ik = n => `<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IK[n]}</svg></i>`;
    const ov = ejModal(`<h3>Mit vigyünk át az Erfolgsjournalba?</h3>
        <div class="ej-val-l">
            <button type="button" class="ej-val f" data-ejmod="heti">${ik('pipa')}<span><b>Előző hét validálása és zárása / Aktuális hét kitöltése</b>
                <small><b>${elo.kw}. hét (${ejTartam(z)}):</b> Van számok a Havi tervből, időpontok ellenőrzése és megvalósulás, 3-2-1 eredmények, majd a Hét lezárása</small>
                <small><b>${kov.kw}. hét (${ejTartam(k)}):</b> Cél számok, 3-2-1 lista, időpontok ellenőrzése</small></span><em>›</em></button>
            <div class="ej-val ej-val-v">${ik('tobb')}<span><b>Egész hónap ellenőrzése és pótlása</b><small>Havi célok és képlet, minden hét számai, időpontjai, 3-2-1 listája; a lezárt heteket le is zárja</small>
                <span class="ej-val-sor"><select data-ejho aria-label="Hónap">${hoOpc}</select><button type="button" class="btn primary" data-ejmod="ho">Indítás</button></span></span></div>
            <div class="ej-val ej-val-v">${ik('lista')}<span><b>Egyedi hét</b><small>Egy választott hét kitöltése; ha már véget ért, le is zárja</small>
                <span class="ej-val-sor"><select data-ejkw aria-label="Hét">${hetOpc}</select><button type="button" class="btn" data-ejmod="kw">Indítás</button></span></span></div>
        </div>
        <p class="ej-val-megj">Az Erfolgsjournal új lapon nyílik meg, és a kitöltés ott magától elindul. Futás közben a jobb felső sarokban követheted, és bármikor leállíthatod. A végén összesíti, mi történt – a Journalban talált, de a Sikerfüzetben nem szereplő időpontokat is.</p>`);
    ov.querySelectorAll('[data-ejmod]').forEach(b => b.onclick = () => {
        const m = b.dataset.ejmod;
        if(m === 'heti'){ ov.remove(); ejSor = []; ejNyit(new Date(elo.ev, elo.ho - 1, 1), 'heti'); return; }
        if(m === 'ho'){ const v = ov.querySelector('[data-ejho]').value; ov.remove();
            if(v === '*'){ ejSor = sorTobb; const [y, mm] = sorTobb[0].split('-').map(Number); ejNyit(new Date(y, mm - 1, 1), 'ho'); return; }
            const [y, mm] = v.split('-').map(Number); ejSor = [v]; ejNyit(new Date(y, mm - 1, 1), 'ho'); return; }
        if(m === 'kw'){ const [kw, hk] = ov.querySelector('[data-ejkw]').value.split('|'), [y, mm] = hk.split('-').map(Number); ov.remove(); ejSor = [hk]; ejNyit(new Date(y, mm - 1, 1), 'kw:' + kw); }
    });
}
function ejNyit(ho, mod){
    ejModAkt = mod || '';
    // a háttérben mindig újra lekérjük az időpontokat (szín, állapot); amíg megjönnek, a korábbi lista marad
    ejEsemFut = false;
    ejBovnekAd(`/month/${ho.getFullYear()}/${ho.getMonth() + 1}`);
    const url = `https://erfolgsjournal.app/month/${ho.getFullYear()}/${ho.getMonth() + 1}` + ejHash();
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
}
// Chrome (vagy Edge) kell a bővítményhez – más böngészőből a leírást mutatjuk
const ejChrome = () => !!(navigator.userAgentData ? navigator.userAgentData.brands.some(b => /Chrom|Edge/i.test(b.brand)) : /Chrome|CriOS|Edg\//.test(navigator.userAgent) && !/Mobile|Android/.test(navigator.userAgent));
// a telepített bővítmény a Sikerfüzet lapjára is jelzést tesz (<html data-sfej-bov="verzió">)
var EJ_BOV_KELL = '1.26.0';
setTimeout(function ejTipusFelho(){ if(typeof prvBetolt !== 'function' || !window.sfCurrentUser) return setTimeout(ejTipusFelho, 3000);
    prvBetolt('beall').then(b => { if(b && b.ejTipus && !localStorage.getItem('sf_ej_tipus')) try { localStorage.setItem('sf_ej_tipus', JSON.stringify(b.ejTipus)); } catch(_){}
        if(b && b.gcalSzin && window.sfGcalSzinFelhobol) try { window.sfGcalSzinFelhobol(b.gcalSzin); } catch(_){}
        if(b && b.ejSzin && !localStorage.getItem('sf_ej_szin')) try { localStorage.setItem('sf_ej_szin', JSON.stringify(b.ejSzin)); } catch(_){} }).catch(() => {}); }, 4000);  // a ejVerzioRegi-ben is (függvényként a korai kirajzoláshoz)
const ejZipNev = () => `sikerfuzet-ej-${EJ_BOV_KELL}.zip`;
function ejBovVerzio(){ return document.documentElement.dataset.sfejBov || ''; }
function ejVerzioRegi(v){ const a = v.split('.').map(Number), b = '1.26.0'.split('.').map(Number); for(let i = 0; i < 3; i++){ if((a[i] || 0) !== b[i]) return (a[i] || 0) < b[i]; } return false; }
function ejModal(belso){
    document.querySelectorAll('.ej-info-ov').forEach(x => x.remove());
    const ov = document.createElement('div'); ov.className = 'modal-overlay ej-info-ov';
    ov.innerHTML = `<div class="ej-info-m" role="dialog" aria-label="Erfolgsjournal kitöltés"><button type="button" class="ej-info-x" data-ejinfox aria-label="Bezárás">×</button>${belso}</div>`;
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-ejinfox]')) ov.remove(); });
    document.body.appendChild(ov); return ov;
}
// Kitöltés gomb: Chrome + bővítmény → megnyitja az Erfolgsjournalt és indul a kitöltés;
// Chrome, de nincs (vagy régi) bővítmény → letölti a bővítményt, és megmutatja a telepítés 3 lépését;
// más böngésző → a Chrome-ot innen nem lehet elindítani: a link másolható, hogy Chrome-ban nyissa meg.
function ejIndit(ho){
    if(!ejChrome()){
        const ov = ejModal(`<h3>Nyisd meg Chrome-ban</h3>
            <p>A kitöltés gépen, <b>Chrome</b>-ban működik (a bővítmény miatt). Ebből a böngészőből a Chrome nem indítható el – másold ki a Sikerfüzet linkjét, illeszd be a Chrome címsorába, és ott nyomd meg újra a <b>Kitöltés az Erfolgsjournalban</b> gombot.</p>
            <p style="font-size:12.5px;color:var(--muted)">Tipp: ha a Chrome az alapértelmezett böngésződ, vagy a Sikerfüzetet Chrome-ból telepíted appként, mindig ott nyílik.</p>
            <div class="ej-info-gomb"><button type="button" class="btn primary" data-ejlink>Link másolása</button></div>`);
        ov.querySelector('[data-ejlink]').onclick = async e => { const u = location.origin + location.pathname;
            try { await navigator.clipboard.writeText(u); e.target.textContent = 'Kimásolva ✓'; } catch(_){ prompt('Másold ki:', u); } };
        return;
    }
    const v = ejBovVerzio();
    if(v && !ejVerzioRegi(v)){ ejAblak(ho); return; }
    const letolt = () => { const a = document.createElement('a'); a.href = 'bovitmeny/sikerfuzet-ej.zip?v=' + EJ_BOV_KELL; a.download = ejZipNev(); document.body.appendChild(a); a.click(); a.remove(); };
    const zip = esc(ejZipNev());
    const lepesek = frissit => frissit
        ? `<h3>Frissítsd a bővítményt</h3><p>Letöltöttem az új verziót (<b>${zip}</b>, a Letöltések mappában).</p>
            <ol><li>Csomagold ki <b>ugyanabba a mappába</b>, ahol a régi van (felülírva).</li>
                <li>Nyisd meg: <b>chrome://extensions</b> → a Sikerfüzet bővítménynél <b>↻</b>.</li></ol>
            <div class="ej-info-gomb"><button type="button" class="btn primary" data-ejmehet>Frissítettem – indulhat ›</button></div>`
        : `<h3>Egyszeri telepítés</h3><p>Letöltöttem a Sikerfüzet bővítményt – ${EJ_BOV_KELL} verzió (<b>${zip}</b>, a Letöltések mappában). Telepítsd egyszer:</p>
            <ol><li>Csomagold ki egy mappába, ahol meg is marad.</li>
                <li>Nyisd meg: <b>chrome://extensions</b>, és jobb fent kapcsold be a <b>Fejlesztői módot</b>.</li>
                <li><b>Kicsomagolt bővítmény betöltése</b> → válaszd ki a kicsomagolt mappát.</li></ol>
            <div class="ej-info-gomb"><button type="button" class="btn primary" data-ejmehet>Telepítettem – indulhat ›</button></div>`;
    // előbb rákérdezünk – letölteni csak akkor, ha kéri
    const ov = ejModal(v
        ? `<h3>Új bővítmény érhető el</h3><p>A Sikerfüzet bővítményből új verzió van (<b>${EJ_BOV_KELL}</b>, nálad: <b>${esc(v)}</b>). Telepítsd fel, hogy minden funkció működjön.</p>
            <div class="ej-info-gomb"><button type="button" class="btn" data-ejmost>Most nem, indulhat</button><button type="button" class="btn primary" data-ejle>Letöltés és frissítés</button></div>`
        : `<h3>Telepítve van a bővítmény?</h3><p>A kitöltéshez a Sikerfüzet Chrome-bővítménye kell. Ha már telepítetted, indulhat; ha még nincs meg, letöltöm.</p>
            <p class="ej-verzio">Legfrissebb verzió: <b>${EJ_BOV_KELL}</b> · nálad: <b>nem látom</b></p>
            <p style="font-size:12.5px;color:var(--muted)">Ha telepítve van, de mégis ezt kérdezem: frissítsd ezt a lapot (a bővítmény csak frissítés után látja a Sikerfüzetet).</p>
            <div class="ej-info-gomb"><button type="button" class="btn" data-ejmost>Telepítve van – indulhat</button><button type="button" class="btn primary" data-ejle>Letöltés</button></div>`);
    ov.querySelector('[data-ejmost]').onclick = () => { ov.remove(); ejAblak(ho); };
    ov.querySelector('[data-ejle]').onclick = () => { letolt(); ov.querySelector('.ej-info-m').innerHTML = '<button type="button" class="ej-info-x" data-ejinfox aria-label="Bezárás">×</button>' + lepesek(!!v);
        ov.querySelector('[data-ejmehet]').onclick = () => { ov.remove(); ejAblak(ho); }; };
}
function ejInfo(){
    ejModal(`<h3>Hogyan működik?</h3>
        <ol class="ej-folyamat"><li>A <b>Kitöltés az Erfolgsjournalban</b> gombra a Sikerfüzetben kiválasztod, mit vigyen át: <b>Előző hét validálása</b>, <b>Havi terv átvitele</b>, <b>Minden a hétre</b> vagy <b>Minden a hónapra</b>.</li>
            <li>Megnyílik az Erfolgsjournal (Chrome-ban), és a kitöltés magától elindul – a jobb felső sarokban követheted, és bármikor leállíthatod.</li>
            <li>A választott heteken sorban végigmegy, és mindegyikbe beírja a <b>Cél / Van</b> számokat, a <b>Heti tervezés</b> naptárba pedig minden OVB-s időpontot (ügyfél-időpontok, PG, Training, Telefonparty, felvételik, MAG-nap… – a Google Naptárból). Amit egyszer már átvitt, azt nem írja be újra.</li>
            <li>A lezárt heteknél a végén <b>rákérdez a validálásra</b> (Hét lezárása) – csak a te jóváhagyásodra validál.</li></ol>
        <p style="font-size:12.5px;color:var(--muted)">Minden szombaton 22:00-tól a kezdőlapon feladat jelzi, hogy vidd át a hetet; havonta egyszer pedig az előző hónapot.</p>`);
}

// Dashboard "Havi egység" kártya – az aktuális havi terv Egység sorából
function updateHaviEgysegCard(){
    const t=document.getElementById('haviEgysegText'), p=document.getElementById('haviEgysegPct'), b=document.getElementById('haviEgysegBar');
    if(!t) return;
    const d=loadHavi(new Date());
    const wc=haviWeekRanges(new Date()).length;
    const cel=haviNum(d.celES);          // cél: Célom ES-ben (EH) a havi tervből
    let van=0;
    for(let w=0;w<wc;w++){ van+=haviNum(d.weeks[w].van[6]); }   // van: Egység VAN összege
    const pct=cel?Math.min(100,Math.round(van/cel*100)):0;
    t.textContent=`${van} / ${cel} EH`;
    p.textContent=pct+'%';
    b.style.width=pct+'%';
}
updateHaviEgysegCard();
renderPlan();
// ===== KÖZÖS HÉT: Heti tervezés ↔ naptár ↔ Statisztikák =====
// Bármelyik hét-váltó gomb (vagy a naptár nyilai) mozdul, a másik kettő követi,
// hogy a Sikerfüzet oldalon mindenhol ugyanaz a hét látszódjon.
// off = az aktuális héthez képesti eltolás hetekben (0 = aktuális, 1 = következő).
window.sfWeekOffset = 0;
window.sfSetWeekOffset = function(off, from){
    off = Math.round(off) || 0;
    window.sfWeekOffset = off;
    planWeekOffset = off;
    renderPlan();
    if (typeof window.sfSyncWeekViews === 'function') window.sfSyncWeekViews(off, from);
};
document.getElementById('planWeekSwitch')?.addEventListener('click', e => {
    const b = e.target.closest('button[data-off]'); if(!b) return;
    window.sfSetWeekOffset(+b.dataset.off, 'plan');
});
/* todayKey(): az app/00-kozos.js-ben – más fájlok már betöltéskor használják */
// "10 perces füzet" – statikus segédlet + számláló-kártya feltöltése
(function(){
    const timerSlot = document.getElementById('regTimerSlot');
    const guideSlot = document.getElementById('regGuideSlot');
    if(timerSlot) timerSlot.innerHTML = timerCardHtml('regTimer', 'Mai aktivitás (10 perces füzet)');
    if(guideSlot) guideSlot.innerHTML = guidePanelHtml('regGuide', 'Az a 10 perc, amelyet lehetséges ügyfeleim nevének megtalálására fordítok.');
})();
// Kártyák össze-/kinyitása – az egész fejléc-sor kattintható
(function(){
    document.querySelectorAll('[data-collapse]').forEach(el=>{
        const card=el.closest('.card'); if(!card) return;
        const header=el.closest('.card-head, .cal-toolbar') || el.parentElement;
        const key='sf_collapse_'+el.dataset.collapse;
        if(store.load(key,false)) card.classList.add('collapsed');
        header.style.cursor='pointer';
        header.addEventListener('click', e=>{
            if(e.target.closest('button, a, select, input, .seg')) return;   // interaktív elemek kihagyása
            card.classList.toggle('collapsed');
            store.save(key, card.classList.contains('collapsed'));
        });
    });
})();
(function(){
    const goPage = id => { const b=document.getElementById(id); if(b) b.addEventListener('click', e=>{ e.preventDefault(); const l=document.querySelector('.nav a[data-page="havi"]'); if(l) l.click(); }); };
    goPage('goHavi');
})();
