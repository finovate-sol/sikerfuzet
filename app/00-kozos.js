// Sikerfüzet – közös függvények, amelyeket több fájl már betöltéskor használ
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// (eredetileg: 08-negyedeves.js)
function todayKey(){ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

// (eredetileg: 09-ugyfelek.js)
// Ajánlások száma az Ajánló mezőkből: ahányszor az ügyfél neve más ügyfeleknél ajánlóként szerepel (ékezet, kis-nagybetű
// és névsorrend nélkül). Csak növeljük: a kézzel beírt nagyobb szám megmarad (pl. ha nem minden ajánlott van felvéve).
const regAjKulcs = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
function regAjanlasSzinkron(){
    if(!Array.isArray(registry)) return;
    const db = new Map();
    registry.forEach(r => { const k = r && regAjKulcs(r.ajanlo); if(k) db.set(k, (db.get(k) || 0) + 1); });
    const mas = !!(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid);
    let valt = false;
    registry.forEach((r, i) => {
        if(!r) return; const k = regAjKulcs(r.name); if(!k || k.indexOf(' ') < 0) return;   // legalább kétszavas név
        const n = db.get(k) || 0, most = parseFloat(String(r.ajanlasok || '').replace(',', '.')) || 0;
        if(n > most){ r.ajanlasok = String(n); valt = true; if(!mas && typeof persistReg === 'function') persistReg(i); }
    });
    if(valt && !mas) store.save('sf_registry', registry);
}
function renderRegistry(){
    try { regAjanlasSzinkron(); } catch(e){ console.warn('Ajánlások:', e); }
    regAllapotMent();
    const matched = regMatched();
    const card = document.getElementById('regTableCard');
    const pipe = document.getElementById('regPipeline');
    if(card) card.hidden = regView !== 'tabla';
    if(pipe) pipe.hidden = regView !== 'pipeline';
    const fa = document.getElementById('regFa'); if(fa) fa.hidden = regView !== 'fa';
    const ugn = document.getElementById('regUgy'); if(ugn) ugn.hidden = regView !== 'ugyletek';
    const tog = document.getElementById('regViewTog');
    if(tog) tog.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.view === regView));
    if(regView === 'fa') renderRegFa();
    else if(regView === 'ugyletek') renderRegUgyletek(matched);
    else if(regView === 'pipeline') renderRegPipeline(matched);
    else renderRegTable(matched);
    if(typeof regAdlRajz === 'function') regAdlRajz();
    regUjJegyzetSav();
}

// (eredetileg: 12-kozos-vege.js)
function regFaAdat(){
    const lista = registry.map((r, i) => ({ r, i })).filter(({ r }) => r && String(r.name || '').trim());
    const kulcs = s => gkNorm(s).split(' ').filter(Boolean).sort().join(' ');
    const nevre = new Map();
    lista.forEach(o => { const k = kulcs(o.r.name); if(!nevre.has(k)) nevre.set(k, o.i); });
    const csucs = new Map();   // id → { id, nev, i, r, gyerek: [] }
    const kap = (id, nev, i) => { if(!csucs.has(id)) csucs.set(id, { id, nev, i, r: i != null ? registry[i] : null, gyerek: [], szulo: null }); return csucs.get(id); };
    lista.forEach(({ r, i }) => kap('c' + i, r.name, i));
    lista.forEach(({ r, i }) => {
        const aj = String(r.ajanlo || '').trim(); if(!aj) return;
        const k = kulcs(aj), pi = nevre.get(k);
        if(pi === i) return;
        const sz = pi != null ? kap('c' + pi, registry[pi].name, pi) : kap('x' + k, aj, null);
        const gy = csucs.get('c' + i);
        // körbe-ajánlás ellen: ha a szülő már a gyerek leszármazottja, nem kötjük be
        for(let p = sz; p; p = p.szulo) if(p === gy) return;
        gy.szulo = sz; sz.gyerek.push(gy);
    });
    const ossz = c => c._o != null ? c._o : (c._o = c.gyerek.reduce((a, g) => a + 1 + ossz(g), 0));
    csucs.forEach(ossz);
    const gyokerek = [...csucs.values()].filter(c => !c.szulo && c.gyerek.length).sort((a, b) => b._o - a._o || String(a.nev).localeCompare(String(b.nev), 'hu'));
    const ajanlott = lista.filter(({ i }) => csucs.get('c' + i).szulo).length;
    return { csucs, gyorek: gyokerek, ajanlott, ossz: lista.length, kulso: [...csucs.values()].filter(c => c.i == null).length };
}

// (eredetileg: 12-kozos-vege.js)
function renderRegFa(){
    const host = document.getElementById('regFa'); if(!host) return;
    const { csucs, gyorek, ajanlott, ossz, kulso } = regFaAdat();
    const q = gkNorm(regSearch);
    const top = [...csucs.values()].filter(c => c._o).sort((a, b) => b._o - a._o || b.gyerek.length - a.gyerek.length).slice(0, 8);
    const max = top.length ? top[0]._o : 1;
    const node = (c, mely) => {
        const zart = regFaNyitva[c.id], st = c.r ? regStatusNorm(c.r.status) || 'Új' : '';
        const talal = q && gkNorm(c.nev).includes(q);
        return `<li class="rf-li"><div class="rf-n${c.i == null ? ' kulso' : ''}${c.r && c.r.mt ? ' mt' : ''}${talal ? ' talal' : ''}">
            ${c.gyerek.length ? `<button type="button" class="rf-tog" data-rfzar="${esc(c.id)}" aria-label="${zart ? 'Kinyitás' : 'Összecsukás'}">${zart ? '+' : '−'}</button>` : '<i class="rf-pont"></i>'}
            ${c.i != null ? `<button type="button" class="rf-nev" data-rfnyit="${c.i}" title="Megnyitás">${esc(c.nev)}</button>` : `<span class="rf-nev" title="Nincs az ügyfelek között">${esc(c.nev)}</span>`}
            ${c.i == null ? '<span class="rf-cimke">külső ajánló</span>' : c.r.mt ? '<span class="rf-cimke mt">2 órás</span>' : `<span class="rf-cimke">${esc(st)}</span>`}
            ${c.gyerek.length ? `<span class="rf-db" title="${c.gyerek.length} közvetlen, ${c._o} összesen">${c.gyerek.length}${c._o > c.gyerek.length ? `<small> / ${c._o}</small>` : ''}</span>` : ''}
        </div>${c.gyerek.length && !zart ? `<ul class="rf-ul">${c.gyerek.slice().sort((a, b) => b._o - a._o || String(a.nev).localeCompare(String(b.nev), 'hu')).map(g => node(g, mely + 1)).join('')}</ul>` : ''}</li>`;
    };
    host.innerHTML = `<div class="rf-fej card">
            <div class="rf-stat"><b>${ajanlott}</b><span>ajánlásból jött<br>${ossz ? Math.round(ajanlott / ossz * 100) : 0}% az összesből</span></div>
            <div class="rf-stat"><b>${gyorek.length}</b><span>ajánlási lánc<br>kiindulópontja</span></div>
            <div class="rf-stat"><b>${kulso}</b><span>külső ajánló<br>(nem ügyfél)</span></div>
            <div class="rf-top"><h4>Kitől jön a legtöbb ügyfél?</h4>${top.length ? top.map(c => `<button type="button" class="rf-top-s" ${c.i != null ? `data-rfnyit="${c.i}"` : 'disabled'}><span>${esc(c.nev)}</span><i><s style="width:${Math.max(6, c._o / max * 100)}%"></s></i><b>${c._o}</b></button>`).join('') : '<p class="rf-ures-p">Még nincs kitöltve az „Ajánló személy” mező.</p>'}</div>
        </div>
        <div class="card rf-fa">${gyorek.length ? `<p class="rf-megj">A szám: közvetlenül ajánlott / az egész ága. Névre kattintva megnyílik az ügyfél.</p><ul class="rf-ul rf-gyoker">${gyorek.map(c => node(c, 0)).join('')}</ul>`
            : '<p class="rf-ures-p">Az ajánlási fa az ügyfelek „Ajánló személy” mezőjéből épül. Ha az ajánló maga is ügyfél, a nevével egyezően írd be – így láncba kapcsolódnak.</p>'}</div>`;
}

// (eredetileg: 09-ugyfelek.js)
function regInitials(name){
    const n = String(name||'').trim();
    if(!n) return '?';
    const parts = n.split(/\s+/);
    if(parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return n.slice(0,2).toUpperCase();
}

// (eredetileg: 09-ugyfelek.js)
const AVATAR_PALETTE = [
    { bg:'#dcf5e6', fg:'#1c7a43' },  // zöld
    { bg:'#ece3fb', fg:'#6b3fa0' },  // lila
    { bg:'#d9f4f2', fg:'#147a72' },  // türkiz
    { bg:'#fde8d6', fg:'#b35c15' },  // narancs
    { bg:'#e3e8fb', fg:'#3949ab' },  // indigó
    { bg:'#dbeafe', fg:'#1d4ed8' },  // kék
    { bg:'#fbe2ea', fg:'#ad1457' },  // rózsaszín
    { bg:'#fbf3d2', fg:'#92720a' },  // sárga
];

// (eredetileg: 09-ugyfelek.js)
function avatarColor(name){
    const s = String(name || '');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return AVATAR_PALETTE[h % AVATAR_PALETTE.length];
}

// ===== Egységes oldalfejléc (stilus-3-05-komponensek.css) =====
// Bal oldalon a cím (h2) és az alcím, jobb oldalon a gombok és a kapcsoló (fülválasztó) – a kapcsoló mindig a jobb szélen.
// A cim és az al HTML (a hívó escape-eli), a jobb a jobb oldal HTML-je; az extra osztály(ok) a régi, oldalspecifikus stílusokhoz.
function sfLapFej(cim, al, jobb, extra){
    return `<div class="sf-lapfej${extra ? ' ' + extra : ''}"><div class="sf-lapfej-cim"><h2>${cim}</h2>${al ? `<p>${al}</p>` : ''}</div>`
        + (jobb ? `<div class="sf-lapfej-jobb">${jobb}</div>` : '') + '</div>';
}

// ===== Dátummezők: kézi évszám-beírás =====
// A böngésző dátummezője alapból 6 számjegyű évet is enged, ezért begépeléskor beakadhat (0027, 002027).
// Minden dátummező legfeljebb 4 jegyű évet fogad (max), és ha a mezőből kilépve 100 alatti év maradt benne (pl. „27” → 0027),
// 2000-et hozzáadunk (0027 → 2027); 100–999 között az utolsó két jegyet vesszük (0202 → 2002), 9999 fölött az utolsó négyet.
(function(){
    const jelol = el => { if(el && el.type === 'date' && !el.max) el.max = '9999-12-31'; };
    const mind = gy => { if(gy && gy.querySelectorAll) gy.querySelectorAll('input[type="date"]').forEach(jelol); };
    document.addEventListener('focusin', e => jelol(e.target), true);
    const indit = () => { mind(document); new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if(n.nodeType === 1){ jelol(n); mind(n); } }))).observe(document.body, { childList: true, subtree: true }); };
    if(document.body) indit(); else document.addEventListener('DOMContentLoaded', indit);
    document.addEventListener('focusout', e => {
        const el = e.target; if(!el || el.type !== 'date' || !el.value) return;
        const m = /^(\d{4,6})-(\d{2})-(\d{2})$/.exec(el.value); if(!m) return;
        let ev = +m[1]; if(ev >= 1900 && ev <= 2200) return;
        ev = ev < 100 ? 2000 + ev : ev < 1000 ? 2000 + (ev % 100) : ev > 9999 ? +String(ev).slice(-4) : ev;
        if(ev < 1900 || ev > 2200) return;
        el.value = `${ev}-${m[2]}-${m[3]}`;
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    }, true);
})();
