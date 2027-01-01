// Sikerfüzet – Oldal-hozzáférés, SZEM, menük, téma, mobil menü és alsó lapok
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== Státuszsor színe: az iOS a theme-color színével rajzolja a státuszsor alatti elmosott sávot,
// ezért ennek mindig az aktuális oldal tetejének (body::before) tényleges színét kell kapnia.
(function(){
    let fut = 0;
    const igazit = () => { fut = 0;
        let c = getComputedStyle(document.body, '::before').backgroundColor;
        if(!c || c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c)) c = getComputedStyle(document.body).backgroundColor;
        if(!c || c === 'transparent') return;
        const m = c.match(/\d+(\.\d+)?/g); if(m && m.length >= 3) c = '#' + m.slice(0, 3).map(x => Math.round(+x).toString(16).padStart(2, '0')).join('');
        document.querySelectorAll('meta[name="theme-color"]').forEach(m => { if(m.getAttribute('content') !== c) m.setAttribute('content', c); });
        if(document.documentElement.dataset.teteje !== c){ document.documentElement.dataset.teteje = c; document.documentElement.style.backgroundColor = c; }
    };
    const kesz = () => { if(!fut) fut = requestAnimationFrame(() => setTimeout(igazit, 30)); };
    const indit = () => {
        const mo = new MutationObserver(kesz);
        mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-stfej'] });
        document.querySelectorAll('.page').forEach(pg => mo.observe(pg, { attributes: true, attributeFilter: ['hidden'] }));
        document.querySelectorAll('meta[name="theme-color"]').forEach(m => mo.observe(m, { attributes: true, attributeFilter: ['content'] }));
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
        window.addEventListener('sf-ter', kesz); window.addEventListener('resize', kesz); kesz();
    };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', indit); else indit();
})();
// ===== OLDAL-HOZZÁFÉRÉS (Admin → Hozzáférés) =====
// A menüpontok munkatársanként ki-be kapcsolhatók. Csak a TILTOTT oldalakat
// tároljuk (alapból minden látszik), és az adminra sosem vonatkozik –
// különben ki tudná zárni magát a beállításból.
const SF_PAGES = [
    ['feladatok','Feladatok'], ['havi','Tervek'], ['eves','Éves Terv'], ['kovetkezo','Negyedéves / Incentive'],
    ['ugyfelek','10 perces füzet'], ['ketoras','2 órás füzet'], ['pg','Bedolgozás'], ['csendes','Csendes PG'], ['sablonok','Sablonok'], ['prezik','Prezentációk'], ['idd','IDD vizsgák'], ['gst','GST vizsga'], ['tudastar','Tudásbázis'], ['statisztika','Statisztika'],
    ['csapatterv','Csapatterv'], ['iroda','Iroda beosztás'], ['struktura','Struktúra / Karrierterv'], ['onismeret','Önismeret'], ['penzugyek','Pénzügyek'], ['celok','Célok'], ['edzes','Edzés'],
];
// A hozzáférés-beállítás oldallistája MINDIG a menüből épül (Sikerfüzet, SZEM, közös), így egy új
// menüpont sem maradhat ki belőle. Az SF_PAGES csak tartalék, ha a menü még nem áll.
window.sfLapLista = function(){
    const l = [], volt = new Set();
    document.querySelectorAll('.nav a[data-page][data-ter]').forEach(a => {
        const k = a.dataset.page; if(k === 'home' || k === 'admin' || a.dataset.ter === 'priv' || volt.has(k)) return; volt.add(k);
        const n = (a.querySelector('.nav-label') || a).textContent.trim() || a.title || k;
        l.push([k, n, a.dataset.ter === 'priv' ? 'priv' : a.dataset.ter === 'ovb' ? 'ovb' : 'mind']);
    });
    return l.length ? l : SF_PAGES.map(([k, n]) => [k, n, 'ovb']);
};
window.sfBlockedPages = new Set();
window.sfPageAccessMap = null;
// ===== SZEMÉLYES RÉSZ – hozzáférés =====
// Kinek van Személyes része, és azon belül mely oldalakat látja – ezt CSAK a fő admin állítja
// (config/magan_hozz: { lapok: { uid: ["privma", "penzugyek", …] } }; a config gyűjteményt csak az admin írja,
// a csapat-adminok és a vezetők nem). Ha egy uid nincs benne, annak nincs Személyes része.
// A tartalmát senki más nem látja: ránézésben a Személyes oldalak mindig zárva vannak.
// Átállás: amíg ez a dokumentum nem létezik, a régi (csapatonkénti) Stoa-lista dönt, és aki
// azon rajta van, minden Személyes oldalt lát.
const sfLsOlv = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch(_) { return null; } };
window.sfSzemCfg = sfLsOlv('sf_szem_cfg');      // régi lista: { uids:[…] }
window.sfMaganCfg = sfLsOlv('sf_magan_cfg');    // új: { lapok:{ uid:[…] } }
// A Személyes rész oldalai (a menüből): [kulcs, név]
window.sfMaganLapLista = () => [...document.querySelectorAll('.nav a[data-ter="priv"][data-page]')]
    .map(a => [a.dataset.page, ((a.querySelector('.nav-label') || a).textContent || a.title || a.dataset.page).trim()]);
// Egy munkatárs engedélyezett Személyes oldalai: null = mind, Set = csak ezek (üres = nincs Személyes része).
window.sfMaganLapok = uid => {
    if(window.sfIsAdmin && (!uid || uid === (window.sfCurrentUser || {}).uid)) return null;
    const m = window.sfMaganCfg;
    if(m && m.lapok) return new Set(Array.isArray(m.lapok[uid]) ? m.lapok[uid] : []);
    const r = window.sfSzemCfg;
    return r && Array.isArray(r.uids) && r.uids.includes(uid) ? null : new Set();
};
// van-e egyáltalán Személyes része (amíg semmi sem jött meg, nincs – alapból zárva)
window.sfSzemOk = () => {
    const u = window.sfCurrentUser; if(!u) return false;
    if(window.sfIsAdmin) return true;
    const l = window.sfMaganLapok(u.uid);
    return l === null || l.size > 0;
};
window.sfSzemCfgBetolt = async function(){
    if(typeof window.sfGetConfigDoc !== 'function') return;
    const [m, r] = await Promise.all([
        window.sfGetConfigDoc('magan_hozz').catch(e => { console.warn('Személyes hozzáférés betöltése sikertelen:', e); return undefined; }),
        window.sfGetConfigDoc('szem').catch(() => undefined)]);
    if(m !== undefined){ window.sfMaganCfg = m && m.lapok ? { lapok: m.lapok } : null; try { localStorage.setItem('sf_magan_cfg', JSON.stringify(window.sfMaganCfg)); } catch(_) {} }
    if(r !== undefined){ window.sfSzemCfg = r || { uids: [] }; try { localStorage.setItem('sf_szem_cfg', JSON.stringify(window.sfSzemCfg)); } catch(_) {} }
    if(typeof window.sfApplyPageAccess === 'function') window.sfApplyPageAccess();
};
async function szemHozzKezelo(host){
    if(!window.sfIsAdmin) return;
    const beagy = !!host;   // a Beállítások oldalba ágyazva (nem felugró ablakban)
    const en = (window.sfCurrentUser || {}).uid;
    const emps = (window.sfAdminMindenki || window.sfEmployeesList || []).filter(e => e.uid && e.uid !== en && !e.torolve)
        .sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email), 'hu'));
    const lapok = window.sfMaganLapLista();
    const csapatNev = t => { const c = (window.sfAdminCsapatok || []).find(x => x.id === t); return c ? (c.nev || c.name || c.id) : (t && t !== 'alap' ? t : ''); };
    document.getElementById('szemHozzOv')?.remove();
    const ov = document.createElement(beagy ? 'section' : 'div'); ov.id = 'szemHozzOv'; ov.className = beagy ? 'card bl-k mh-beagy' : 'lk-ov';
    const fejX = beagy ? '' : '<button type="button" class="lk-mini" data-szhzar aria-label="Bezárás">✕</button>';
    ov.innerHTML = `<div class="lk-m${beagy ? '' : ' card'} mh-m"><div class="lk-fej"><h3>Életfüzet – hozzáférés</h3>${fejX}</div><p class="lk-ures">Betöltés…</p></div>`;
    if(beagy){ host.innerHTML = ''; host.appendChild(ov); } else document.body.appendChild(ov);
    // kiinduló állapot: az új beállítás, vagy (átálláskor) a régi Stoa-listák – azok minden oldalt kapnak
    let all = {};
    try {
        const m = await window.sfGetConfigDoc('magan_hozz');
        if(m && m.lapok) all = m.lapok;
        else { const regi = typeof window.sfRegiSzemUidok === 'function' ? await window.sfRegiSzemUidok() : ((window.sfSzemCfg || {}).uids || []);
            regi.forEach(u => { all[u] = lapok.map(l => l[0]); }); }
    } catch(e){ ov.querySelector('.lk-ures').textContent = 'Nem sikerült betölteni: ' + (e.message || e); return; }
    const sor = e => {
        const be = new Set(all[e.uid] || []), van = be.size > 0, cs = csapatNev(e.team);
        return `<div class="mh-sor${van ? ' be' : ''}" data-mhuid="${esc(e.uid)}">
            <label class="mh-fej"><span><b>${esc(e.name || e.email)}</b>${cs || (e.name && e.email) ? `<em>${esc([cs, e.name ? e.email : ''].filter(Boolean).join(' · '))}</em>` : ''}</span>
                <span class="mh-all">${van ? `${be.size}/${lapok.length} oldal` : 'Nincs'}</span><input type="checkbox" class="mh-kapcs" data-mhbe${van ? ' checked' : ''} aria-label="Magán rész"></label>
            <div class="mh-lapok">${lapok.map(([k, n]) => `<label class="mh-lap"><input type="checkbox" data-mhlap="${esc(k)}"${be.has(k) ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}
                <span class="mh-gyors"><button type="button" class="mh-gy" data-mhmind>Mind</button><button type="button" class="mh-gy" data-mhsemmi>Egyik sem</button></span></div>
        </div>`;
    };
    ov.querySelector('.lk-m').innerHTML = `<div class="lk-fej"><h3>Életfüzet – hozzáférés</h3>${fejX}</div>
        <p class="lk-megj">Itt dől el, kinek van Magán része, és azon belül mely oldalakat látja. Ezt csak te állíthatod – a csapat-adminok és a vezetők nem. A tartalmát akkor is csak a munkatárs látja, senki más.</p>
        <input type="search" class="mh-ker" placeholder="Keresés név szerint…" autocomplete="off">
        <div class="szh-lista mh-lista">${emps.length ? emps.map(sor).join('') : '<p class="lk-ures">Még nincs munkatárs.</p>'}</div>
        <div class="lk-lab"><span class="lk-hiba" role="status"></span>${beagy ? '' : '<button type="button" class="btn" data-szhzar>Mégse</button>'}<button type="button" class="btn primary" data-szhment>Mentés</button></div>`;
    const frissit = s => {
        const db = s.querySelectorAll('[data-mhlap]:checked').length;
        s.classList.toggle('be', db > 0); s.querySelector('[data-mhbe]').checked = db > 0;
        s.querySelector('.mh-all').textContent = db ? `${db}/${lapok.length} oldal` : 'Nincs';
    };
    ov.addEventListener('input', e => {
        if(e.target.classList.contains('mh-ker')){ const q = e.target.value.trim().toLowerCase();
            ov.querySelectorAll('.mh-sor').forEach(s => { s.hidden = !!q && !s.textContent.toLowerCase().includes(q); }); }
    });
    ov.addEventListener('change', e => {
        const s = e.target.closest('.mh-sor'); if(!s) return;
        // a fő kapcsoló bekapcsolva minden oldalt megad (utána szűkíthető), kikapcsolva mindet elveszi
        if(e.target.matches('[data-mhbe]')) s.querySelectorAll('[data-mhlap]').forEach(x => { x.checked = e.target.checked; });
        frissit(s);
    });
    ov.addEventListener('click', async e => {
        if(!beagy && (e.target === ov || e.target.closest('[data-szhzar]'))){ ov.remove(); return; }
        const s = e.target.closest('.mh-sor');
        if(s && e.target.closest('[data-mhmind], [data-mhsemmi]')){ const be = !!e.target.closest('[data-mhmind]');
            s.querySelectorAll('[data-mhlap]').forEach(x => { x.checked = be; }); frissit(s); return; }
        if(!e.target.closest('[data-szhment]')) return;
        // a listában nem szereplő (pl. törölt) munkatársak beállítása megmarad
        const uj = {}; const listan = new Set(emps.map(x => x.uid));
        Object.entries(all).forEach(([u, l]) => { if(!listan.has(u) && Array.isArray(l) && l.length) uj[u] = l; });
        ov.querySelectorAll('.mh-sor').forEach(x => { const l = [...x.querySelectorAll('[data-mhlap]:checked')].map(i => i.dataset.mhlap); if(l.length) uj[x.dataset.mhuid] = l; });
        const g = e.target.closest('[data-szhment]'); g.disabled = true;
        try { await window.sfSaveConfigDoc('magan_hozz', { lapok: uj, mentve: Date.now() });
            window.sfMaganCfg = { lapok: uj }; try { localStorage.setItem('sf_magan_cfg', JSON.stringify(window.sfMaganCfg)); } catch(_) {}
            all = uj;
            if(beagy){ g.disabled = false; ov.querySelector('.lk-hiba').textContent = 'Mentve ✓'; } else ov.remove();
            if(typeof window.sfApplyPageAccess === 'function') window.sfApplyPageAccess(); }
        catch(err){ g.disabled = false; ov.querySelector('.lk-hiba').textContent = 'Nem sikerült menteni: ' + (err.message || err); }
    });
}
window.sfMaganHozzNyit = szemHozzKezelo;
document.addEventListener('click', e => { if(e.target.closest('[data-maganhozz]')){ e.preventDefault(); szemHozzKezelo(); } });
// a Havi Terv menüpontra (kézzel) kattintva mindig a havi nézet nyílik
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('.nav a[data-page="havi"]'); if(a && e.isTrusted && typeof haviNezet !== 'undefined') haviNezet = 'ho'; }, true);
// ===== Összevont menüpontok: Vizsgák (IDD + GST), Éves terv a Havi tervben =====
// A lapok és a hozzáférés-kapcsolóik külön maradnak (Admin → Hozzáférés), csak a menüben jelennek meg egy helyen.
const sfNavA = p => document.querySelector(`.nav a[data-page="${p}"]`);
const sfLapLathato = p => { const a = sfNavA(p); return !!(a && !a.hidden && !(window.sfBlockedPages && window.sfBlockedPages.has(p))); };
function sfBelsoLap(p, aktivMenu){
    const a = sfNavA(p); if(!a) return; a.click();
    setTimeout(() => { document.querySelectorAll('.nav a.active').forEach(x => { if(x !== a) x.classList.remove('active'); });
        const m = aktivMenu === 'vizsgak' ? document.getElementById('navVizsgak') : sfNavA(aktivMenu); if(m) m.classList.add('active'); }, 0);
}
function sfBelsoLapokFrissit(){
    const vz = document.getElementById('navVizsgak');
    const idd = sfLapLathato('idd'), gst = sfLapLathato('gst');
    if(vz) vz.hidden = !(idd || gst);
    document.querySelectorAll('[data-vizsgafulsav]').forEach(s => { s.querySelector('[data-vizsgaful="idd"]').hidden = !idd; s.querySelector('[data-vizsgaful="gst"]').hidden = !gst; s.hidden = !(idd && gst); });
    const ev = sfLapLathato('eves'); document.querySelectorAll('[data-evesgomb]').forEach(b => b.hidden = !ev);
}
document.addEventListener('click', e => {
    const vz = e.target.closest('#navVizsgak');
    if(vz){ e.preventDefault(); let p = store.load('sf_vizsga_ful', 'idd'); if(!sfLapLathato(p)) p = sfLapLathato('idd') ? 'idd' : 'gst'; sfBelsoLap(p, 'vizsgak'); return; }
    const vf = e.target.closest('[data-vizsgaful]'); if(vf){ store.save('sf_vizsga_ful', vf.dataset.vizsgaful); sfBelsoLap(vf.dataset.vizsgaful, 'vizsgak'); return; }
    const ef = e.target.closest('[data-evesful]');
    if(ef){ haviNezet = ef.dataset.evesful === 'het' ? 'het' : 'ho'; if(haviNezet === 'het'){ const m = currentHaviWeek(), hv = sfNavA('havi'); if(hv) hv.classList.remove('active'); window.sfHetMutat(m.monthDate, m.weekIdx); } else { const a = sfNavA('havi'); if(a){ a.classList.remove('active'); a.click(); } } return; }
    // más menüpontra lépve a Vizsgák jelölése lekerül
    const na = e.target.closest('.nav a[data-page]'); if(na && !['idd', 'gst'].includes(na.dataset.page)){ const v = document.getElementById('navVizsgak'); if(v) v.classList.remove('active'); }
});

// ===== Egyedi link-gombok (Admin állítja be; Hozzáférés fülön munkatársanként ki-be kapcsolhatók) =====
// Tárolás: config/linkek { lista:[{ id, n, url }] } – mindenki olvassa, csak az admin írja.
// A menüben <a data-page="lk_<id>"> elemek: így a hozzáférés-lista és a tiltás automatikusan rájuk is vonatkozik.
let sfLinkek = (() => { try { return JSON.parse(localStorage.getItem('sf_linkek') || '[]'); } catch(_) { return []; } })();
const LINK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
function linkUrl(u){ u = String(u || '').trim(); if(!u) return ''; if(!/^https?:\/\//i.test(u)) u = 'https://' + u; try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch(_) { return ''; } }
function linkekRajz(){
    const box = document.getElementById('navLinkek'); if(!box) return;
    // a Portál és a Camelot mellett, ugyanolyan gombként (a kezelés a Beállítások → Linkek részben)
    box.innerHTML = sfLinkek.filter(l => linkUrl(l.url)).map(l => `<a href="${esc(linkUrl(l.url))}" target="_blank" rel="noopener" data-ter="ovb" data-page="lk_${esc(l.id)}" data-kulso title="${esc(l.n)}">${LINK_SVG}<span class="nav-label">${esc(l.n)}</span></a>`).join('');
    if(typeof window.sfApplyPageAccess === 'function') window.sfApplyPageAccess();
}
async function linkekBetolt(){
    linkekRajz();
    if(typeof window.sfGetConfigDoc !== 'function') return;
    try { const d = await window.sfGetConfigDoc('linkek'); sfLinkek = (d && Array.isArray(d.lista)) ? d.lista : []; try { localStorage.setItem('sf_linkek', JSON.stringify(sfLinkek)); } catch(_) {} linkekRajz(); }
    catch(e){ console.warn('Linkek betöltése sikertelen:', e); }
}
async function linkekMent(){
    try { localStorage.setItem('sf_linkek', JSON.stringify(sfLinkek)); } catch(_) {}
    linkekRajz();
    if(typeof window.sfSaveConfigDoc === 'function') await window.sfSaveConfigDoc('linkek', { lista: sfLinkek, mentve: Date.now() });
}
// a külső link nem lapot vált: a menü saját kattintás-kezelője nem fut rá (az csak a betöltéskor meglévő elemekre figyel)
document.addEventListener('click', e => {
    const k = e.target.closest('.nav a[data-kulso]');
    if(k && window.sfBlockedPages && window.sfBlockedPages.has(k.dataset.page)){ e.preventDefault(); return; }
    if(e.target.closest('[data-linkkez]')){ e.preventDefault(); e.stopPropagation(); linkKezelo(); }
});
function linkKezelo(){
    if(!window.sfIsAdmin) return;
    document.getElementById('linkKezOv')?.remove();
    const ov = document.createElement('div'); ov.id = 'linkKezOv'; ov.className = 'lk-ov';
    const sor = (l, i) => `<div class="lk-sor" data-i="${i}"><input type="text" class="lk-n" placeholder="Gomb neve" value="${esc(l.n || '')}"><input type="text" class="lk-u" placeholder="https://…" value="${esc(l.url || '')}">
        <button type="button" class="lk-mini" data-lkfel="${i}" title="Feljebb"${i ? '' : ' disabled'}>↑</button><button type="button" class="lk-mini lk-tor" data-lktor="${i}" title="Törlés">✕</button></div>`;
    const rajz = () => { ov.querySelector('.lk-lista').innerHTML = sfLinkek.length ? sfLinkek.map(sor).join('') : '<p class="lk-ures">Még nincs link. Adj hozzá egyet lent.</p>'; };
    ov.innerHTML = `<div class="lk-m card"><div class="lk-fej"><h3>Linkek kezelése</h3><button type="button" class="lk-mini" data-lkzar aria-label="Bezárás">✕</button></div>
        <p class="lk-megj">A gombok a menü <b>Linkek</b> csoportjában jelennek meg, és új lapon nyitják meg a címet (pl. Google Sheet, Drive-mappa, űrlap). Hogy ki látja, az <b>Admin → Hozzáférés</b> fülön állítható munkatársanként, ugyanúgy, mint az oldalaknál.</p>
        <div class="lk-lista"></div>
        <button type="button" class="btn" data-lkuj>+ Új link</button>
        <div class="lk-lab"><span class="lk-hiba"></span><button type="button" class="btn" data-lkzar>Mégse</button><button type="button" class="btn primary" data-lkment>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    const olvas = () => { ov.querySelectorAll('.lk-sor').forEach(r => { const l = sfLinkek[+r.dataset.i]; l.n = r.querySelector('.lk-n').value.trim(); l.url = r.querySelector('.lk-u').value.trim(); }); };
    sfLinkek = sfLinkek.map(l => ({ ...l }));
    rajz();
    ov.addEventListener('click', async e => {
        if(e.target === ov || e.target.closest('[data-lkzar]')){ ov.remove(); linkekBetolt(); return; }
        if(e.target.closest('[data-lkuj]')){ olvas(); sfLinkek.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: '', url: '' }); rajz(); const u = ov.querySelectorAll('.lk-n'); u[u.length - 1]?.focus(); return; }
        const f = e.target.closest('[data-lkfel]'); if(f){ olvas(); const i = +f.dataset.lkfel; [sfLinkek[i - 1], sfLinkek[i]] = [sfLinkek[i], sfLinkek[i - 1]]; rajz(); return; }
        const t = e.target.closest('[data-lktor]'); if(t){ olvas(); const i = +t.dataset.lktor; if(sfLinkek[i].n && !confirm(`Törlöd a(z) „${sfLinkek[i].n}” linket?`)) return; sfLinkek.splice(i, 1); rajz(); return; }
        if(e.target.closest('[data-lkment]')){
            olvas(); const hiba = ov.querySelector('.lk-hiba');
            sfLinkek = sfLinkek.filter(l => l.n || l.url);
            const rossz = sfLinkek.find(l => !l.n || !linkUrl(l.url));
            if(rossz){ hiba.textContent = 'Minden linknek kell név és érvényes cím.'; rajz(); return; }
            sfLinkek.forEach(l => l.url = linkUrl(l.url));
            try { await linkekMent(); ov.remove(); } catch(err){ hiba.textContent = 'Nem sikerült menteni: ' + (err.message || err); }
        }
    });
}
window.sfLinkekBetolt = linkekBetolt;
linkekRajz();
function sfUdvRajz(be, tiltott){
    document.body.classList.toggle('sf-udv', be);
    let el = document.getElementById('sfUdv');
    if(!be){ if(el) el.hidden = true; return; }
    const h = document.getElementById('page-home'); if(!h) return;
    if(!el){ el = document.createElement('section'); el.id = 'sfUdv'; el.className = 'sf-udv-k'; h.prepend(el); }
    el.hidden = false;
    const u = window.sfCurrentUser || {}, nev = String(u.displayName || '').trim();
    const b = typeof window.sfBedUdv === 'function' ? window.sfBedUdv() : null;
    // a következő alkalom napja: nagy szám + hónap, alatta a hét napja
    let nap = '', ho = '', hetnap = '';
    if(b && b.ymd){ const x = new Date(b.ymd + 'T12:00:00'); if(!isNaN(x)){ nap = x.getDate(); ho = x.toLocaleDateString('hu-HU', { month: 'short' }); hetnap = x.toLocaleDateString('hu-HU', { weekday: 'long' }); } }
    const kesz = b ? b.hazi.filter(x => x.done).length : 0;
    el.innerHTML = `<div class="sf-udv-ik" aria-hidden="true">👋</div>
        <h1>Üdv a Sikerfüzetben${nev ? `, ${esc(nev)}` : ''}!</h1>
        <p class="sf-udv-lead">Örülünk, hogy csatlakoztál. A vezetőddel közös első beszélgetéseken lépésről lépésre nyílnak meg az eszközeid – mindig akkor, amikor már tudod, mire valók.</p>
        ${b ? `<div class="sf-udv-bed">${b.lepcso}
            <div class="sf-udv-oszl">
                ${b.tema ? `<div class="sf-udv-tema"><span>Fő téma</span><b>${esc(b.tema)}</b></div>` : ''}
                <div class="sf-udv-kov">${nap ? `<div class="dt">${nap}<small>${esc(ho)}</small></div>` : ''}<div class="tx"><span class="cim">Következő alkalom</span><b>${esc(b.lepes)}${b.datum ? ` · ${esc(b.datum)}` : ''}</b><span>${[hetnap, b.vezeto ? `a vezetőddel, ${esc(b.vezeto)}` : ''].filter(Boolean).join(' · ')}</span></div></div>
                <div>
                    <h4>Házi feladatom${b.hazi.length ? ` · ${kesz}/${b.hazi.length}` : ''}</h4>
                    ${b.hazi.length ? b.hazi.map(x => `<label class="sf-udv-hz${x.done ? ' kesz' : ''}"><input type="checkbox" data-udvhazi="${esc(x.id)}"${x.done ? ' checked' : ''}${x.done === null ? ' disabled' : ''}><span class="t">${esc(x.t)}</span><small>${esc(x.lepes)}</small></label>`).join('')
                        : '<p class="sf-udv-ures">Még nincs házi feladatod – ha a vezetőd kiad egyet, itt látod, és itt pipálhatod ki.</p>'}
                </div>
            </div></div>`
            : '<div class="sf-udv-bed ures"><b>A vezetőd hamarosan elindítja a bedolgozásodat.</b><span>Addig itt nincs teendőd – az első beszélgetésen mindent megmutat.</span></div>'}`;
    el.querySelectorAll('[data-udvhazi]').forEach(cb => cb.addEventListener('change', async () => {
        cb.disabled = true;
        try { if(typeof window.sfBedHaziPipa === 'function') await window.sfBedHaziPipa(cb.dataset.udvhazi, cb.checked); } catch(e){ alert('Nem sikerült menteni: ' + (e.message || e)); }
        sfUdvRajz(true, window.sfBlockedPages);
    }));
    // a menü „Bedolgozás” pontja ilyenkor ide mutat – jelöljük aktívnak, ha épp ezt látja
    const h2 = document.getElementById('page-home'), pgA = document.querySelector('.nav a[data-page="pg"]');
    if(h2 && !h2.hidden && pgA && !pgA.hidden){ document.querySelectorAll('.nav a[data-page]').forEach(a => a.classList.toggle('active', a === pgA)); }
}
// Amíg az üdvözlő képernyő látszik (zárt Sikerfüzet), a menü „Bedolgozás” pontja is ide visz – a kettő egy és ugyanaz.
document.addEventListener('click', e => {
    const a = e.target.closest('.nav a[data-page="pg"]'); if(!a || !document.body.classList.contains('sf-udv')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const h = document.getElementById('page-home');
    if(h && h.hidden){ const home = document.querySelector('.nav a[data-page="home"]'); if(home){ home.classList.remove('active'); home.click(); } }
    document.querySelectorAll('.nav a[data-page]').forEach(x => x.classList.toggle('active', x === a));
    const sb = document.getElementById('sidebar'); if(sb && window.innerWidth <= 1000) sb.classList.remove('open');
}, true);
window.sfApplyPageAccess = function(map){
    // A térkép és az admin-jelző két külön betöltésből érkezik, versenyben –
    // ezért megjegyezzük az utoljára kapott térképet, és mindkét ág újra hívja.
    if(map !== undefined) window.sfPageAccessMap = map;
    const own = (window.sfCurrentUser && window.sfCurrentUser.uid) || '';
    const viewed = window.sfViewedUid || own;
    const isOther = !!own && viewed !== own;
    // ránézésben a munkatárs csapatának térképe (ha más csapatban van, a modul tölti be)
    const nz = window.sfNezettAccess;
    const m = isOther && nz && nz.uid === viewed ? nz.map : window.sfPageAccessMap;
    // Saját nézetben az adminra nem vonatkozik a tiltás (különben kizárná
    // magát a beállításból). RÁNÉZÉSBEN viszont azt mutatjuk, amit a
    // munkatárs lát – így ellenőrizhető is, hogy mit kapcsoltál ki nála.
    const applyTo = isOther ? viewed : (window.sfIsAdmin ? '' : own);
    // bejegyzés nélküli (új) munkatárs: az átállás után alapból minden ki van kapcsolva
    const mindenLap = [...document.querySelectorAll('.nav a[data-page]')].map(a => a.dataset.page).filter(p => p !== 'home' && p !== 'admin');
    const privLapok = new Set([...document.querySelectorAll('.nav a[data-ter="priv"][data-page]')].map(a => a.dataset.page));
    const blocked = new Set((applyTo && m && !m[applyTo] && m._ujAlapTiltva ? [...mindenLap, '_privkapcs'] : ((applyTo && m && m[applyTo]) || [])).filter(p => !privLapok.has(p)));
    // a SZEM-oldalak: csak a saját nézetben, és csak akinek van SZEM-hozzáférése
    // Bedolgozás: ami a programban mindig látható, vagy amit egy kipipált napirendi pont megnyitott – azt a tiltás ellenére is látja.
    if(applyTo && typeof window.sfBedNyitott === 'function'){ const ny = window.sfBedNyitott(applyTo); if(ny) ny.forEach(p => { if(!privLapok.has(p)) blocked.delete(p); }); }
    if(isOther || !window.sfSzemOk()) privLapok.forEach(p => blocked.add(p));
    // a Személyes részen belül csak az admin által engedélyezett oldalak (lásd sfMaganLapok)
    else if(!window.sfIsAdmin){ const eng = window.sfMaganLapok(own); if(eng) privLapok.forEach(p => { if(!eng.has(p)) blocked.add(p); }); }
    // RÁNÉZÉSBEN a menü nem esik szét: az oldalak megmaradnak (amit te magad is láthatsz), és 🔒 jelöli,
    // amit a munkatárs NEM lát – így az adatai (pl. a vezetője által beállított terv) is megnézhetők.
    const munkTilt = isOther ? new Set(blocked) : new Set();
    let hatas = blocked;
    if(isOther){
        const om = window.sfPageAccessMap, sajatTilt = window.sfIsAdmin ? [] : (om && om[own]) || (om && om._ujAlapTiltva ? mindenLap : []);
        hatas = new Set([...privLapok, ...sajatTilt.filter(p => !privLapok.has(p))]);
    }
    window.sfMunkTiltott = munkTilt;
    window.sfBlockedPages = hatas;
    // ha egyetlen oldal sincs bekapcsolva: a kezdőlapon üzenet a bedolgozásról
    const ovbLapok = mindenLap.filter(p => !privLapok.has(p));
    const semmi = !!applyTo && ovbLapok.length > 0 && ovbLapok.every(p => blocked.has(p));
    document.body.classList.toggle('sf-nincs-hozz', semmi);
    let uzi = document.getElementById('sfNincsHozz');
    if(semmi && !uzi){ const h = document.getElementById('page-home');
        if(h){ uzi = document.createElement('div'); uzi.id = 'sfNincsHozz'; uzi.className = 'card sf-nincs-hozz'; h.prepend(uzi); } }
    if(uzi){ uzi.hidden = !semmi;
        const nev = isOther ? (((window.sfViewAsMind || window.sfViewAsEmployees || []).find(e => e.uid === viewed) || {}).name || 'A munkatárs') : '';
        uzi.innerHTML = isOther
            ? `<i>🔒</i><div><b>${esc(nev)} még egyetlen oldalhoz sem kapott hozzáférést</b><span>Ő most csak ezt az üzenetet látja. Az adatait innen megnézheted – a menüben 🔒 jelöli, amit ő nem lát. Hozzáférést az Admin → Hozzáférés fülön lehet adni.</span></div>`
            : '<i>🔒</i><div><b>Még nincs hozzáférésed a rendszerhez</b><span>A bedolgozás alatt a vezetőd megadja a megfelelő hozzáféréseket a rendszerhez.</span></div>'; }
    // Üdvözlő képernyő a Sikerfüzet helyett: teljesen új munkatársnál (még semmihez nincs hozzáférése),
    // vagy amíg a bedolgozásban a Sikerfüzet nem nyílt meg (a program egy napirendi ponthoz rendeli).
    const homeZar = !isOther && !!applyTo && (semmi || !!(window.sfBedHomeZart && window.sfBedHomeZart()));
    sfUdvRajz(homeZar, hatas);
    document.querySelectorAll('.nav a[data-page]').forEach(a => {
        const pg = a.dataset.page;
        if(pg === 'home'){ a.hidden = homeZar; return; }
        if(pg === 'admin') return;
        // A Kiértékelő telefon saját jogosultságot is néz (navKiertekelo),
        // azt nem írjuk felül – csak tiltani tudjuk.
        if(hatas.has(pg)) a.hidden = true;
        else if(a.id === 'navQuick'){ if(typeof window.sfQuickLathato === 'function') window.sfQuickLathato(); else a.hidden = true; }
        else if(a.id === 'navStat') a.hidden = !(window.sfIsLeader || window.sfIsTeamAdmin || (window.sfVanAdmin && window.sfVanAdmin()));
        else if(a.id !== 'navKiertekelo') a.hidden = false;
        else a.hidden = !window.sfIsLeader;
        const tilt = isOther && munkTilt.has(pg) && !a.hidden;
        a.classList.toggle('nav-mt-tilt', tilt);
        if(tilt) a.title = 'Ezt az oldalt a munkatárs nem látja'; else if(a.title === 'Ezt az oldalt a munkatárs nem látja') a.removeAttribute('title');
    });
    try { sfBelsoLapokFrissit(); } catch(e){}
    document.querySelectorAll('.nav-grp[data-navcsop]').forEach(g => {
        g.hidden = ![...document.querySelectorAll(`.nav a[data-navcs="${g.dataset.navcsop}"]`)].some(a => !a.hidden && !a.classList.contains('nav-belso'));
    });
    // Akinek egyetlen SZEM-lapja sincs engedélyezve, annak a Privát mód kapcsoló
    // sem kell. Ha mégis privát állásban van (saját nézetben), visszaváltunk.
    const vanPriv = [...document.querySelectorAll('.nav a[data-ter="priv"][data-page]')].some(a => !a.hidden);
    // A Hozzáférés fülön a kapcsoló külön is elrejthető (_privkapcs) – ez az adminra is vonatkozik.
    const kapcsRejt = !window.sfSzemOk() || isOther;
    const terBox = document.getElementById('sfTerBox');
    // Üzleti · Személyes kapcsoló: csak annak, akinek van legalább egy Személyes oldala (és nem ránézésben)
    if(terBox) terBox.hidden = kapcsRejt || !vanPriv;
    if(!vanPriv && !isOther && window.sfTer === 'priv' && typeof window.sfTerValt === 'function') window.sfTerValt('ovb');
    // A Prezentációk oldal kövesse a sablon-tiltásokat (ha épp nyitva van, és nem szerkesztünk).
    try { const pg = document.getElementById('page-prezik');
        if(pg && !pg.hidden && !pziSzerk && typeof renderPrezik === 'function') renderPrezik(); } catch(_){}
    // Ha épp egy most letiltott oldalon állunk, visszaviszünk a kezdőoldalra.
    const cur = document.querySelector('.nav a[data-page].active');
    if(cur && hatas.has(cur.dataset.page)){
        const home = document.querySelector('.nav a[data-page="home"]');
        if(home) home.click();
    }
};

// A mobil felső sáv magassága (a PWA-ban a biztonsági sávval együtt) – ez alá
// tapadnak a görgetéskor fent maradó sávok (pl. a Tranzakciók keresője).
(function(){
    const m = () => { const b = document.querySelector('.mobile-bar'); if(b && b.offsetHeight) document.documentElement.style.setProperty('--mb-h', b.offsetHeight + 'px'); };
    addEventListener('resize', m); addEventListener('load', m); m();
    // Görgetéskor a világos felső sáv matt üveget kap, hogy a tartalom ne keveredjen a címmel.
    const g = () => { const on = scrollY > 6; document.querySelector('.mobile-bar')?.classList.toggle('gorgetve', on); document.documentElement.classList.toggle('sf-gorg', on); };
    addEventListener('scroll', g, { passive:true }); g();
})();
// ===== SZEM SZÍNVILÁG (választható téma) =====
// A lila az alap. A többi téma nem kézzel átírt CSS: az app összes stílusszabályából
// futás közben készül egy „átszínezett” másolat, ami csak privát módban (body.sf-privat)
// érvényes. Így minden oldal és minden jövőbeli elem is egyszerre vált.
// Egy közös paletta: mindkét rész (Sikerfüzet és SZEM) bármelyik színt választhatja.
window.SF_TEMA_LISTA = { oceanui:['Óceán','#2f55a4','#eef1f5'], grafitm:['Grafit és menta','#111111','#e9e9e6'], erdo:['Erdő és vaj','#1f5c4a','#faf7ef'], kek:['Kék','#1f5fd0','#e8eef8'], lila:['Lila','#7c3aed','#e4dcfb'], ocean:['Óceán','#0891b2','#e3f4f8'], smaragd:['Smaragd','#0f8a6a','#e6f3ed'], zsalya:['Zsálya','#4f7a63','#f5f2ea'],
    bordo:['Bordó','#9f1239','#f6eef0'], naplemente:['Naplemente','#ea580c','#fde6d8'], grafit:['Grafit','#334155','#eceef1'], ejszaka:['Éjszaka','#60a5fa','#0d1424'] };
window.SF_TEMAK = window.SF_TEMA_LISTA;
// A Sikerfüzet (OVB) rész témái – ugyanaz a motor, csak a body:not(.sf-privat) alatt érvényes.
// Az ügyfélnek szóló felületek (elemzőfüzet, bemutató, ajánláskérő) mindig az eredeti OVB-színekben maradnak.
window.SF_OVB_TEMAK = window.SF_TEMA_LISTA;
// Megjelenés: 'ki' (Világos) · 'be' (Sötét). A régi „este” a Világosra áll.
// Az „Automatikus” (rendszer szerinti) lehetőség megszűnt: aki azt választotta, annál egyszer a készülék
// mostani beállítása szerinti Világos / Sötét marad meg.
window.sfSotetMod = () => { try { let m = localStorage.getItem('sf_sotet');
    if(m === 'rendszer'){ m = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'be' : 'ki'; localStorage.setItem('sf_sotet', m); }
    return m === 'be' ? 'be' : 'ki'; } catch(e){ return 'ki'; } };
window.sfSotetMost = () => { const m = window.sfSotetMod(); if(m === 'be') return true; if(m === 'rendszer') return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); return false; };
// A színek fixek (az app-ikonokhoz igazítva): Sikerfüzet – kék, SZEM – grafit; sötét módban mindkettő Éjszaka.
window.sfOvbTema = () => window.sfSotetMost() ? 'ejszaka' : 'kek';
window.sfOvbTemaTeteje = () => (window.SF_OVB_TEMAK[window.sfOvbTema()] || window.SF_OVB_TEMAK.kek)[2];
window.sfTema = () => window.sfSotetMost() ? 'ejszaka' : 'kek';   // egy app: a Személyes rész is a Sikerfüzet kék témájával
window.sfTemaTeteje = () => (window.SF_TEMAK[window.sfTema()] || window.SF_TEMAK.lila)[2];
(function(){
    const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s2 = 0; const l = (mx + mn) / 2;
        if(mx !== mn){ const d = mx - mn; s2 = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
            h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
        return [h, s2, l]; };
    const rgb = (h, s2, l) => { const k = n => (n + h / 30) % 12, a = s2 * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
        return [f(0), f(8), f(4)].map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)); };
    const lila = h => h >= 240 && h <= 345;
    // téma → színátalakítás (szöveg- vagy felület-szín)
    const ATAL = {
        ejszaka(h, s2, l, tx){
            // SZEM sötétben: a lila kiemelés acélkék lesz (az ikon színe), nem zöld
            if(s2 > .22 && lila(h)){ h = 214; s2 = s2 * .4; }
            if(tx){ if(l < .62) l = .93 - l * .45; return [h, s2, l]; }
            if(l > .55){ l = .075 + (1 - l) * .32; if(s2 < .15){ h = 228; s2 = .38; } else s2 = Math.min(s2, .42); }
            else if(l < .32 && s2 > .15){ h = 228; s2 = .45; }
            return [h, s2, l]; },
        zsalya(h, s2, l, tx){
            if(s2 > .12 && h >= 235 && h <= 345){ h = 148; s2 = s2 * .45; }
            else if(s2 > .25 && h >= 200 && h < 235 && !tx){ h = 150; s2 = s2 * .45; }
            if(!tx && l > .93 && s2 < .12){ h = 42; s2 = .7; l = Math.max(l, .985); }
            return [h, s2, l]; },
        ocean(h, s2, l, tx){
            if(s2 > .18 && h >= 245 && h <= 345) h = 192;
            return [h, s2, l]; },
        kek(h, s2, l){ if(s2 > .15 && lila(h)) h = 220; return [h, s2, l]; },
        smaragd(h, s2, l){ if(s2 > .15 && lila(h)) h = 163; return [h, s2, l]; },
        bordo(h, s2, l){ if(s2 > .15 && lila(h)){ h = 345; s2 = s2 * .85; } return [h, s2, l]; },
        grafit(h, s2, l){ if(s2 > .12 && lila(h)){ s2 = s2 * .12; if(l > .3 && l < .7) l = l * .72; } return [h, s2, l]; },
        // Stoa – „Erdő és vaj”: a lila/ibolya kiemelés erdőzöld, a halvány lila felületek vajkrémek / zsályák,
        // a sötétkék szöveg zöldes grafit, a kékes szürkék meleg szürkék. A rózsaszín, piros, sárga jelzőszínek maradnak.
        erdo(h, s2, l, tx){
            const ibolya = h >= 238 && h <= 300;
            if(ibolya && s2 > .12){
                if(l >= .9){ h = tx ? 150 : 44; s2 = tx ? .25 : .55; l = Math.max(l, .955); }        // halvány lila felület → vaj
                else if(l >= .75){ h = 145; s2 = Math.min(s2, .3); }                                // világos lila → zsálya
                else { h = 162; s2 = Math.min(s2 * .55, .5); l = Math.min(l * .5, .27); }          // kiemelés → erdőzöld (#1f5c4a körül)
                return [h, s2, l]; }
            if(h >= 200 && h < 238){
                if(l < .3 && s2 > .15){ h = 150; s2 = .18; l = Math.max(l, .12); return [h, s2, l]; }      // sötétkék szöveg → erdő-grafit
                if(s2 < .3 && l >= .3 && l < .8){ h = 110; s2 = .05; return [h, s2, l]; }                // kékes szürke → meleg szürke
                if(s2 < .4 && l >= .8 && l < .97){ h = 45; s2 = .25; return [h, s2, l]; }               // kékes világos vonal → homok
            }
            if(!tx && s2 < .1 && l >= .9 && l < .995){ h = 44; s2 = .45; l = Math.max(l, .955); }       // semleges halvány felület → vaj
            return [h, s2, l]; },
        // Stoa – „Óceán” (szem-design/handoff/README.md): bg #eef1f5, surface #e3e8ef, text #1b2a4a,
        // accent (kék, bevétel/pozitív) #2f55a4, accent-2 (korall, kiadás/figyelmeztetés) #c4123a.
        oceanui(h, s2, l, tx){
            const A = [200, .505, .373], A2 = [12, .667, .625];      // accent, accent-2 (HSL)
            const lila = h >= 238 && h <= 300, kek = h >= 200 && h < 238, zold = h >= 90 && h < 175, piros = h < 20 || h >= 340, narancs = h >= 20 && h < 45;
            if(s2 > .12 && (lila || kek)){
                if(l < .3) return tx ? [200, .35, .12] : [200, .45, .2];                 // sötét → mély óceán / szöveg
                if(l < .72) return tx ? [200, .55, .3] : A;                              // kiemelés → accent
                if(l < .9) return [200, .33, .82];                                       // világos → accent-200
                return [190, .22, .93];                                                  // halvány → bg
            }
            if(s2 > .3 && zold){                                                         // pozitív → kék
                if(l < .6) return tx ? [200, .6, .28] : A;
                return [200, .4, .88];
            }
            if(s2 > .35 && (piros || narancs)){                                          // kiadás / figyelmeztetés → korall
                if(l < .35) return [12, .55, .3];
                if(l < .7) return tx ? [12, .6, .45] : A2;
                if(l < .9) return [13, .7, .82];
                return [13, .75, .955];
            }
            if(s2 < .15){                                                                // semlegesek: kékeszöld-szürke skála
                if(l < .3) return [200, .35, Math.max(.1, l * .9)];
                if(l < .8) return [198, .12, l];
                if(!tx && l >= .9) return [190, .2, l >= .995 ? .935 : Math.min(.93, l)];
                return [192, .15, l];
            }
            return [h, s2, l]; },
        // Stoa – „Grafit és menta”: a lila/ibolya kiemelés szinte fekete, a lila felületek semleges szürkék,
        // a sötétkék szöveg fekete, a kékes szürkék semlegesek. A jelzőszínek (zöld, piros, narancs, rózsa) maradnak.
        grafitm(h, s2, l, tx){
            const ibolya = h >= 238 && h <= 300;
            if(ibolya && s2 > .12){
                if(l >= .9){ h = 60; s2 = .05; l = Math.max(l, .945); }            // halvány lila felület → világosszürke
                else if(l >= .72){ h = 60; s2 = .03; l = Math.min(l, .86); }       // világos lila → középszürke
                else { h = 0; s2 = 0; l = Math.min(l * .25, .1); }                  // kiemelés → szinte fekete
                return [h, s2, l]; }
            if(h >= 200 && h < 238){
                if(l < .3 && s2 > .15){ h = 0; s2 = 0; l = Math.min(l, .09); return [h, s2, l]; }   // sötétkék szöveg → fekete
                if(s2 >= .45 && l >= .3 && l < .7){ h = 0; s2 = 0; l = tx ? .1 : .09; return [h, s2, l]; }   // kék kiemelés (gomb, link) → grafit
                if(s2 >= .45 && l >= .7 && l < .97){ h = 60; s2 = .04; l = Math.max(l, .9); return [h, s2, l]; }   // halványkék kiemelés-háttér → szürke
                if(s2 < .35 && l >= .3 && l < .8){ h = 0; s2 = 0; return [h, s2, l]; }            // kékes szürke → semleges
                if(s2 < .45 && l >= .8 && l < .99){ h = 60; s2 = .04; return [h, s2, l]; }        // kékes világos → semleges
            }
            if(!tx && s2 < .12 && l >= .9 && l < .995){ h = 60; s2 = .05; }                    // halvány felület → hűvös világosszürke
            return [h, s2, l]; },
        naplemente(h, s2, l, tx){
            if(s2 > .15 && lila(h)) h = 18;
            if(!tx && l > .93 && s2 < .15){ h = 28; s2 = .75; l = Math.max(l, .982); }
            return [h, s2, l]; },
    };
    // a Sikerfüzet témái: csak a kék árnyalatokat (az app alapszíne) cseréljük, a jelző színek (zöld, piros, sárga) maradnak
    const kek = (h, s2) => s2 > .15 && h >= 195 && h <= 245;
    const ATAL_OVB = {
        ejszaka(h, s2, l, tx){
            if(tx){ if(l < .62) l = .93 - l * .45; return [h, s2, l]; }
            if(l > .55){ l = .085 + (1 - l) * .3; if(s2 < .2){ h = 222; s2 = .32; } else s2 = Math.min(s2, .45); }
            else if(l < .32 && s2 > .15){ h = 222; s2 = .42; }
            return [h, s2, l]; },
        smaragd(h, s2, l){ if(kek(h, s2)) h = 163; else if(s2 > .05 && h >= 195 && h <= 245 && l > .9) h = 150; return [h, s2, l]; },
        lila(h, s2, l){ if(kek(h, s2)) h = 263; else if(s2 > .05 && h >= 195 && h <= 245 && l > .9) h = 262; return [h, s2, l]; },
        ocean(h, s2, l){ if(kek(h, s2)) h = 192; else if(s2 > .05 && h >= 195 && h <= 245 && l > .9) h = 192; return [h, s2, l]; },
        zsalya(h, s2, l){ if(kek(h, s2)){ h = 148; s2 = s2 * .45; } else if(h >= 195 && h <= 245 && l > .9){ h = 42; s2 = .45; l = Math.max(l, .965); } return [h, s2, l]; },
        naplemente(h, s2, l){ if(kek(h, s2)) h = 18; else if(h >= 195 && h <= 245 && l > .9){ h = 28; s2 = .7; l = Math.max(l, .975); } return [h, s2, l]; },
        bordo(h, s2, l){ if(kek(h, s2)){ h = 345; s2 = Math.min(s2, .78); } else if(s2 > .05 && h >= 195 && h <= 245 && l > .9){ h = 350; s2 = s2 * .6; } return [h, s2, l]; },
        grafit(h, s2, l){ if(kek(h, s2)){ s2 = s2 * .14; if(s2 > .04 && l > .3 && l < .7) l = l * .72; } else if(h >= 195 && h <= 245 && l > .9) s2 = s2 * .3; return [h, s2, l]; },
    };
    const SZOVEG = /^(color|fill|stroke|caret-color|-webkit-text-fill-color|text-decoration-color|column-rule-color)$/;
    const SZINPROP = /^(color|background(-[a-z-]+)?|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|box-shadow|text-shadow|fill|stroke|accent-color)$/;
    const SZIN = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3,4}\b|rgba?\([^)]*\)|\b(white|black)\b/gi;
    function szinAt(tok, f, tx){
        let r, g, b, a = 1; const t = tok.toLowerCase();
        if(t === 'white'){ r = g = b = 255; } else if(t === 'black'){ r = g = b = 0; }
        else if(t[0] === '#'){ let x = t.slice(1); if(x.length <= 4) x = x.split('').map(c => c + c).join('');
            r = parseInt(x.slice(0, 2), 16); g = parseInt(x.slice(2, 4), 16); b = parseInt(x.slice(4, 6), 16); if(x.length === 8) a = parseInt(x.slice(6, 8), 16) / 255; }
        else { const n = t.match(/[\d.]+%?/g) || []; if(n.length < 3) return tok; r = +n[0]; g = +n[1]; b = +n[2]; if(n[3] != null) a = n[3].endsWith('%') ? parseFloat(n[3]) / 100 : +n[3]; }
        const [h, s2, l] = f(...hsl(r, g, b), tx), [R2, G2, B2] = rgb(h, s2, l);
        return a < 1 ? `rgba(${R2},${G2},${B2},${+a.toFixed(3)})` : `rgb(${R2},${G2},${B2})`;
    }
    // OVB-ban az ügyfélnek szóló felületek kimaradnak: ezek szabályait nem színezzük, és a többi szabály sem hat bennük
    // (a Tervezet-készítő lapjai – .tvp – is: a PDF-be kerülő oldal sötét módban is a világos színeivel látszik)
    const OVB_KIVETEL = /\.(ef|ak|ce|nyd|tvp)(?![\w-])|\.(ef|ak|ce|nyd|pzi|tal)-/;
    const OVB_OR = ':not(:is(.ef, .ak, .pzi-vetito, .ef-pir2-vetit, .tvp) *)';
    const orrel = x => { const m = x.match(/(::?(before|after|placeholder|marker|selection|-webkit-[\w-]+))+$/); return m ? x.slice(0, m.index) + OVB_OR + m[0] : x + OVB_OR; };
    const elotag = (sel, sc, ovb) => sel.split(/,(?![^(]*\))/).map(x => { x = x.trim();
        if(/^:root\b/.test(x)) return x.replace(':root', sc);
        if(/^html\b/.test(x)) return /\sbody\b/.test(x) ? x.replace(/\sbody\b/, ' ' + sc) : x.replace(/^(html\S*)/, '$1 ' + sc);
        if(/^body\b/.test(x)) return x.replace(/^body/, sc);
        return sc + ' ' + (ovb ? orrel(x) : x); }).join(', ');
    // cssText → [[név, érték, !important]] (a shorthandek var()-os értéke is megmarad)
    function dekl(css){
        const ki = []; let mely = 0, q = '', kezd = 0;
        for(let i = 0; i <= css.length; i++){ const c = css[i];
            if(q){ if(c === q && css[i - 1] !== '\\') q = ''; continue; }
            if(c === '"' || c === "'") q = c; else if(c === '(') mely++; else if(c === ')') mely--;
            else if((c === ';' && !mely) || i === css.length){ const x = css.slice(kezd, i).trim(); kezd = i + 1; const k = x.indexOf(':'); if(k < 1) continue;
                let v = x.slice(k + 1).trim(); const fontos = /!\s*important$/i.test(v); if(fontos) v = v.replace(/!\s*important$/i, '').trim();
                ki.push([x.slice(0, k).trim(), v, fontos]); } }
        return ki;
    }
    function szabalyok(lista, f, ki, sc = 'body.sf-privat', ovb = false){
        for(const r of lista){
            if(r.type === 1){   // stílusszabály
                if(ovb && r.selectorText && OVB_KIVETEL.test(r.selectorText)) continue;
                // a Stoa új elemei (st-…) eleve az Óceán színeit használják: nem színezzük át őket
                if(!ovb && r.selectorText && /\.st-|#pzStLap|#stPanel/.test(r.selectorText)) continue;
                const d = []; let van = false;
                for(const [nev, v0, fontos] of dekl(r.style.cssText)){
                    if(nev.startsWith('--oc-') || nev.startsWith('--r-')) continue;
                    const tx = SZOVEG.test(nev) || (nev.startsWith('--') && /(^--(tx|text|muted|mu|ap-tx|ap-mu|rm-tx|rm-mu|pzk-tx|pzk-mu)$|-tx$|-mu$)/.test(nev));
                    // Sötét témában: a --navy főleg szövegszín, ezért világos lesz – a felületként használt helyei a --navy-fel-t kapják;
                    // a sablonokba írt pasztell --b háttér pedig a sötét alapba keveredik.
                    let v = v0; const ej = (f === ATAL.ejszaka || f === ATAL_OVB.ejszaka) && !tx && !nev.startsWith('--');
                    if(ej && /var\(--(navy|b)\)/.test(v)) v = v.replace(/var\(--navy\)/g, 'var(--navy-fel)').replace(/var\(--b\)/g, 'color-mix(in srgb, var(--b) 16%, #121a2e)');
                    // a színhez tartozó tulajdonságok szín nélkül is átkerülnek (pl. background:var(--c)): így a másolatban
                    // a szabályok egymás közti elsőbbsége (.gomb.on a .gomb fölött) ugyanaz marad, mint az eredetiben
                    else if(!SZIN.test(v)){ SZIN.lastIndex = 0; if(SZINPROP.test(nev)){ van = true; d.push(`${nev}:${v}${fontos ? ' !important' : ''}`); } continue; }
                    SZIN.lastIndex = 0; van = true;
                    d.push(`${nev}:${(/-image$|^background$|^mask$/.test(nev) ? v.replace(/\binitial\b/g, 'none') : v).replace(SZIN, m => szinAt(m, f, tx))}${fontos ? ' !important' : ''}`); }
                if(van && r.selectorText) ki.push(`${elotag(r.selectorText, sc, ovb)}{${d.join(';')}}`);
            } else if(r.cssRules && (r.type === 4 || r.type === 12 || (r.conditionText != null && r.constructor && /Container|Supports|Media/.test(r.constructor.name)))){
                const bel = []; szabalyok(r.cssRules, f, bel, sc, ovb);
                if(bel.length) ki.push(`${r.type === 4 ? '@media ' + r.media.mediaText : r.type === 12 ? '@supports ' + r.conditionText : '@container ' + r.conditionText}{${bel.join('')}}`);
            }
        }
    }
    const EXTRA = {
        ejszaka: `body.sf-privat{color-scheme:dark;color:#e8ecf7;--navy:#e8ecf7;--navy-fel:#1f2a4a}
            body.sf-privat :is(input,select,textarea):not([type=checkbox]):not([type=radio]):not([type=range]){background-color:#1a2136;color:#e8ecf7;border-color:#2a3350}
            body.sf-privat ::placeholder{color:#7d86a0}`,
        zsalya: '', ocean: '', naplemente: '',
        erdo: `body.sf-privat, body.sf-privat :is(button,input,select,textarea){font-family:'Outfit',system-ui,-apple-system,'Segoe UI',sans-serif}
            body.sf-privat{background-color:#faf7ef;--stoa-erdo:#1f5c4a}`,
        oceanui: `body.sf-privat, body.sf-privat :is(button,input,select,textarea){font-family:'DM Sans',system-ui,-apple-system,'Segoe UI',sans-serif}
            body.sf-privat{background-color:#eef1f5;color:#1b2a4a}
            body.sf-privat :is(h1,h2,h3,.pv-cim,.sf-hos b,.ma-hos > b,.brand-text > span){font-family:'DM Sans',sans-serif;letter-spacing:-.01em}
            body.sf-privat svg.sf-ik, body.sf-privat .nav a svg{stroke-width:2.25}`,
        grafitm: `body.sf-privat, body.sf-privat :is(button,input,select,textarea){font-family:'Outfit',system-ui,-apple-system,'Segoe UI',sans-serif}
            body.sf-privat{background-color:#e9e9e6;color:#151515}` };
    const EXTRA_OVB = {
        ejszaka: `body:not(.sf-privat){color-scheme:dark;color:#e5e9f2;--navy:#e5e9f2;--navy-fel:#1c2742}
            body:not(.sf-privat) :is(input,select,textarea):not([type=checkbox]):not([type=radio]):not([type=range])${OVB_OR}{background-color:#18213a;color:#e5e9f2;border-color:#2a3553}
            body:not(.sf-privat) ::placeholder{color:#7d88a6}
            body:not(.sf-privat) .tvp{color-scheme:light}` };
    let tag = null, tagOvb = null;
    const gyujt = (f, ki, sc, ovb) => { for(const sh of [...document.styleSheets]){ if(sh.ownerNode === tag || sh.ownerNode === tagOvb) continue; let rs; try { rs = sh.cssRules; } catch(e){ continue; } if(rs) szabalyok(rs, f, ki, sc, ovb); } };
    // Meleg természet stílus: a háttér, a kártyák és a fülsávok a meleg alapból indulnak, de a téma színe felé hajlanak
    // (sötét témánál sötét alap) – így a kiválasztott szín ebben a stílusban is látszik
    const keverHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b);
        return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
    window.sfStSzinek = function(){
        const r = document.documentElement.style;
        // A homok alap megszűnt: a háttér mindig semleges, a téma színével enyhén árnyalva.
        const homok = false;
        const beall = (resz, kulcs, lista) => { const szin = (lista[kulcs] || [])[1] || '#7c3aed';
            if(homok && kulcs !== 'ejszaka'){ ['bg', 'k', 'f'].forEach(x => r.removeProperty(`--st-${x}-${resz}`)); return; }
            const [bg, k, f] = kulcs === 'ejszaka' ? ['#0e1424', '#161e33', '#1f2942'] : kulcs === 'erdo' ? ['#faf7ef', '#ffffff', '#f0ece0'] : kulcs === 'grafitm' ? ['#e9e9e6', '#fbfbfa', '#f1f1ee'] : kulcs === 'oceanui' ? ['#eef1f5', '#e3e8ef', '#e3e8ef']
                : [keverHex('#eef0f3', szin, .08), keverHex('#fcfcfd', szin, .03), keverHex('#e3e6eb', szin, .12)];
            r.setProperty('--st-bg-' + resz, bg); r.setProperty('--st-k-' + resz, k); r.setProperty('--st-f-' + resz, f); };
        beall('priv', window.sfTema(), window.SF_TEMAK); beall('ovb', window.sfOvbTema(), window.SF_OVB_TEMAK);
        document.documentElement.classList.toggle('sf-sotet', window.sfOvbTema() === 'ejszaka');   // az OVB Portál-stílus csak világos módban
    };
    // Teljesítmény: az átszínezett másolat elkészítése az összes CSS-szabályon megy végig (telefonon több száz ms).
    // Ezért induláskor csak az épp látható rész (SZEM vagy Sikerfüzet) témája készül el, a másik ráérő időben –
    // vagy azonnal, ha közben átváltasz.
    let kesz = { priv: false, ovb: false }, varo = 0;
    const epit = resz => {
        if(kesz[resz]) return; kesz[resz] = true;
        if(resz === 'priv'){ const t = window.sfTema();
            if(t === 'lila') tag.textContent = '';
            else { const ki = []; gyujt(ATAL[t], ki, 'body.sf-privat', false); tag.textContent = ki.join('\n') + (EXTRA[t] || ''); } }
        else { const to = window.sfOvbTema();
            if(to === 'kek') tagOvb.textContent = '';
            else { const ki = []; gyujt(ATAL_OVB[to], ki, 'body:not(.sf-privat)', true); tagOvb.textContent = ki.join('\n') + (EXTRA_OVB[to] || ''); } }
    };
    const aktResz = () => { if(document.body) return document.body.classList.contains('sf-privat') ? 'priv' : 'ovb';
        try { return JSON.parse(localStorage.getItem('sf_ter') || 'null') === 'priv' ? 'priv' : 'ovb'; } catch(e){ return 'ovb'; } };
    let figyel = null;
    const figyelo = () => { if(figyel || !document.body) return;
        figyel = new MutationObserver(() => { const r = aktResz(); if(!kesz[r]) epit(r); });
        figyel.observe(document.body, { attributes: true, attributeFilter: ['class'] }); };
    window.sfTemaKeszit = function(){
        window.sfStSzinek();
        if(!tag){ tag = document.createElement('style'); tag.id = 'sfTemaCss'; document.head.appendChild(tag); }
        if(!tagOvb){ tagOvb = document.createElement('style'); tagOvb.id = 'sfOvbTemaCss'; document.head.appendChild(tagOvb); }
        kesz = { priv: false, ovb: false };
        const r = aktResz(); epit(r);
        if(document.body) figyelo(); else document.addEventListener('DOMContentLoaded', figyelo, { once: true });
        const masik = r === 'priv' ? 'ovb' : 'priv', sajat = ++varo;
        // a másik rész témája apró szeletekben, üresjáratban készül (nem akasztja meg a görgetést és a koppintást)
        const t = masik === 'priv' ? window.sfTema() : window.sfOvbTema();
        if(masik === 'priv' ? t === 'lila' : t === 'kek'){ epit(masik); return; }
        const f = masik === 'priv' ? ATAL[t] : ATAL_OVB[t], sc = masik === 'priv' ? 'body.sf-privat' : 'body:not(.sf-privat)', ovb = masik === 'ovb';
        const lapok = [...document.styleSheets].filter(sh => sh.ownerNode !== tag && sh.ownerNode !== tagOvb).map(sh => { try { return sh.cssRules; } catch(e){ return null; } }).filter(Boolean);
        const ki = []; let li = 0, ri = 0;
        const ido = window.requestIdleCallback ? (fn => requestIdleCallback(fn, { timeout: 2000 })) : (fn => setTimeout(() => fn({ timeRemaining: () => 8 }), 30));
        const lepes = hat => {
            if(sajat !== varo || kesz[masik]) return;
            const vege = performance.now() + Math.min(12, Math.max(4, hat.timeRemaining()));
            while(li < lapok.length && performance.now() < vege){
                const rs = lapok[li], j = Math.min(rs.length, ri + 40);
                szabalyok(Array.prototype.slice.call(rs, ri, j), f, ki, sc, ovb); ri = j;
                if(ri >= rs.length){ li++; ri = 0; }
            }
            if(li < lapok.length){ ido(lepes); return; }
            kesz[masik] = true; (masik === 'priv' ? tag : tagOvb).textContent = ki.join('\n') + ((masik === 'priv' ? EXTRA : EXTRA_OVB)[t] || '');
        };
        setTimeout(() => ido(lepes), 1200);
    };
    window.sfOvbTemaBeallit = function(t){
        try { localStorage.setItem('sf_ovb_tema', JSON.stringify(t)); } catch(e){}
        window.sfTemaKeszit();
        if(!document.body.classList.contains('sf-privat')){ const c = window.sfOvbTemaTeteje();
            document.documentElement.style.backgroundColor = c; document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', c)); }
    };
    // közös témaválasztó: mindkét rész színvilága egy helyen (az épp aktív rész van felül)
    // ===== BEÁLLÍTÁSOK OLDAL: témák (mindkét rész), privát beállítások, adminnak az admin felület =====
    window.sfVanAdmin = () => { const a = document.getElementById('adminInfoBtn'); return !!a && !a.hidden; };
    // Egy oldal: bal oldalt a témakörök, jobb oldalt a kiválasztott beállítás – felugró ablak nélkül.
    // Telefonon lista; egy pontra koppintva nyílik a beállítás, felül „‹” vissza.
    const BL_IK = {
    kilep: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
        ma: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
        maganhozz: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        megj: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
        kapcs: '<path d="M8 7h11l-3-3M16 17H5l3 3"/>',
        helyek: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
        zar: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        ikonok: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3"/>',
        logok: '<circle cx="12" cy="12" r="9"/><path d="M9 9h4.5a2 2 0 0 1 0 4H9V8v8"/>',
        fh: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5"/><path d="M16 4.5a3 3 0 0 1 0 6M21 20c0-2.6-1.6-4.3-4-4.8"/>',
        kuka: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
        naplo: '<path d="M12 8v4l3 2"/><circle cx="12" cy="12" r="9"/>',
        sikerek: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
        ceg: '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M8 11h.01M12 11h.01M16 11h.01"/>',
        hf: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 11l2 2 4-4M9 17h6"/>',
        bed: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
        rang: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
        info: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
        fontos: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
        naptar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 13h3M8 17h6"/>',
        ikon: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/>',
        import: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
        ovbimp: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
        stat: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
        stattart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
        linkek: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
    };
    // [cím, pontok, melyik részhez tartozik ('ovb' / 'priv' / üres = közös), csak adminnak]
    const BL_SZEK = [
        ['Közös', [['megj', 'Megjelenés és ikonok', '#6366f1'], ['kapcs', 'Kapcsolatok', '#0ea5e9'], ['helyek', 'Helyszínek', '#10b981']]],
        ['Sikerfüzet', [['fh', 'Felhasználók és hozzáférés', '#2563eb'], ['maganhozz', 'Életfüzet – hozzáférés', '#2f55a4'], ['rang', 'Rangok', '#ef4444'],
            ['info', 'INFO és szeminárium', '#14b8a6'], ['fontos', 'Fontos infók', '#64748b'], ['naptar', 'Naptár', '#0f2a52'], ['linkek', 'Linkek', '#0ea5e9'], ['import', 'Import', '#0f2a52']], 'ovb', 1],
        // a vezetők (és a fejlesztő) statisztikája: ki mennyit használja az appot, hol tartanak az elemzések;
        // a Bedolgozási programot (config/bedolgozas) csak az admin mentheti – másnak nem látszik
        ['Vezetői', [['bed', 'Bedolgozási program', '#f59e0b'], ['stattart', 'Statisztikai tartomány', '#7c3aed'], ['hf', 'Házi feladat – bekérendő adatok', '#009999'], ['ceg', 'Cégbemutató – számok', '#0e3a6b'], ['kuka', 'Kuka – törölt ügyfelek', '#e11d48'], ['naplo', 'Napló', '#475569'], ['sikerek', 'Sikerek – ünneplés', '#f5b700']], 'ovb', 0, 'vez']
    ];
    let blSzek = null;
    const blMobil = () => window.matchMedia('(max-width:760px)').matches;
    window.sfVanAdmin = () => { const a = document.getElementById('adminInfoBtn'); return !!a && !a.hidden; };
    window.sfBeallNyit = k => { blSzek = k === 'ikonok' ? 'megj' : (k || null); };   // a régi „App-ikonok” pont a Megjelenés alatt van
    const blTemaSor = (lista, akt, attr, ovb) => `<div class="zb-temak bl-temak${ovb ? ' ovb' : ''}">${Object.entries(lista).map(([k, [n, a, h]]) =>
        `<button type="button" ${attr}="${k}" class="${akt === k ? 'on' : ''}" aria-pressed="${akt === k}"><i style="background:${h}"><b style="background:${a}"></b></i><span>${n}</span></button>`).join('')}</div>`;
    const blJel = k => {
        if(k === 'kapcs' && window.sfEjBelep && window.sfEjBelep.olvas() && !document.body.classList.contains('sf-privat')) return (window.sfNaptarKapcs && window.sfNaptarKapcs.van() ? 'Naptár ✓ · ' : '') + 'EJ ✓';
        if(k === 'megj') return ({ ki: 'Világos', be: 'Sötét' })[window.sfSotetMod()];
        if(k === 'kapcs') return window.sfNaptarKapcs && window.sfNaptarKapcs.van() ? 'Naptár ✓' : '';
        return '';
    };
    async function blPanel(k, host){
        if(k === 'megj'){
            // egyetlen beállítás: világos / sötét (a színek fixek, a stílus egy)
            host.innerHTML = `<section class="card bl-k"><h3>Megjelenés</h3>
                <div class="zb-temak bl-temak bl-mod">${[['ki', 'Világos', '#eef1f5', '#ffffff'], ['be', 'Sötét', '#0f1724', '#22324a']].map(([k, n, bg, kt]) => {
                    const on = window.sfSotetMod() === k;
                    return `<button type="button" data-blsotet="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}"><i style="background:${bg}"><b style="background:${kt}"></b><b style="background:${kt}"></b></i><span>${n}</span></button>`; }).join('')}</div></section>`;
            // oldalsáv kinézete: csoportkártyák (alap) vagy letisztult
            { const ti = document.documentElement.classList.contains('sf-sb-tiszta');
              host.insertAdjacentHTML('beforeend', `<section class="card bl-k"><h3>Oldalsáv</h3><p class="bl-megj">A bal oldali menü kinézete. Csoportkártyák: minden csoport külön dobozban, az aktív pont teli kék. Letisztult: fehér, az aktív pontot vékony kék csík jelöli.</p>
                <div class="zb-temak bl-temak bl-mod">${[['kartya', 'Csoportkártyák', '#f4f6f9', '#ffffff'], ['tiszta', 'Letisztult', '#ffffff', '#eef2f8']].map(([k, n, bg, kt]) => { const on = (k === 'tiszta') === ti;
                    return `<button type="button" data-bloldalsav="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}"><i style="background:${bg}"><b style="background:${kt}"></b><b style="background:${kt}"></b></i><span>${n}</span></button>`; }).join('')}</div></section>`); }
            // teszt: lebegő elrendezés (A – „Dia”) a Sikerfüzet felületén, gépen
            if(!document.body.classList.contains('sf-privat')){ const lb = document.documentElement.classList.contains('sf-lebego');
                host.insertAdjacentHTML('beforeend', `<section class="card bl-k"><h3>Lebegő elrendezés <small style="font-weight:600;color:var(--muted)">· teszt</small></h3><p class="bl-megj">A menü, a naptár és a jobb panel külön lebegő kártyák; a Teendők a jobb panel tetejére kerül. Csak gépen, a Sikerfüzet felületén.</p>
                    <div class="zb-temak bl-temak bl-mod">${[['ki', 'Kikapcsolva', '#eef1f5', '#ffffff'], ['be', 'Bekapcsolva', '#dde4f0', '#ffffff']].map(([k, n, bg, kt]) => { const on = (k === 'be') === lb;
                        return `<button type="button" data-bllebego="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}"><i style="background:${bg}"><b style="background:${kt}"></b><b style="background:${kt}"></b></i><span>${n}</span></button>`; }).join('')}</div></section>`); }
            // Ügyfél-adatlap a táblázatban: jobb oldali panel (mint a Kanbanban) vagy a régi lenyíló sor
            if(!document.body.classList.contains('sf-privat')){ let le = false; try { le = localStorage.getItem('sf_adl_lenyit') === '1'; } catch(_){}
                host.insertAdjacentHTML('beforeend', `<section class="card bl-k"><h3>Ügyfél-adatlap a táblázatban</h3><p class="bl-megj">A 10 perces és a 2 órás füzet táblázat nézetében hogyan nyíljon meg az ügyfél adatlapja. A Kanbanban és a kezdőlapon mindig az oldalpanel jelenik meg, telefonon a sor nyílik le.</p>
                    <div class="zb-temak bl-temak bl-mod">${[['panel', 'Oldalpanel', '#dde4f0', 'linear-gradient(90deg,#eef1f5 62%,#ffffff 62%)'], ['lenyit', 'Lenyíló sor (régi)', '#dde4f0', '#ffffff']].map(([k, n, bg, kt]) => { const on = (k === 'lenyit') === le;
                        return `<button type="button" data-bladl="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}"><i style="background:${bg}"><b style="background:${kt}"></b><b style="background:${kt}"></b></i><span>${n}</span></button>`; }).join('')}</div></section>`); }
            // az app-ikonok is itt (korábban külön menüpont volt)
            // a Stoa app-ikonja csak a Stoa (privát) beállításaiban állítható, a Sikerfüzet felületén nem
            const stoaBen = false;   // egy app: nincs külön Személyes-ikon
            host.insertAdjacentHTML('beforeend', `${stoaBen ? '<section class="card bl-k"><h3>App-ikon – Stoa</h3><p class="bl-megj">A privát rész ikonja – a saját eszközeiden.</p><div class="bl-beagy bl-szemikon"></div></section>' : ''}${window.sfVanAdmin() ? '<div class="bl-sfikon"></div>' : ''}`);
            if(stoaBen && window.sfSzemBeallit) await window.sfSzemBeallit(host.querySelector('.bl-szemikon'), 'ikon');
            if(window.sfVanAdmin() && typeof window.sfAdmSzekcio === 'function') await window.sfAdmSzekcio('ikon', host.querySelector('.bl-sfikon'));
        } else if(k === 'helyek'){
            await blHelyRajz(host);
        } else if(k === 'kapcs'){
            const nk = window.sfNaptarKapcs, van = nk && nk.van();
            host.innerHTML = `<section class="card bl-k"><h3>Google Naptár és Feladatok</h3><p class="bl-megj">A naptár, a Google Tasks és a naptárlista egy összekötéssel. Egyszer kell összekötni – utána minden eszközön magától csatlakozik.</p>
                <div class="zb-sor"><span class="t"><b>${van ? 'Összekötve' : 'Nincs összekötve'}</b><span>${van ? 'A naptár és a feladatok elérhetők.' : 'Kösd össze, hogy a naptár és a feladatok megjelenjenek.'}</span></span>
                    ${van ? '<button type="button" class="btn" data-blnle>Leválasztás</button>' : '<button type="button" class="btn primary" data-blnko>Összekötés</button>'}</div>
                <p class="zb-uzi" role="status"></p></section>`;
            // Életfüzetben csak a Google-kapcsolat: a típusszínek, az Erfolgsjournal és a KGFB az OVB-s munkához tartozik (a Sikerfüzet beállításaiban)
            if(document.body.classList.contains('sf-privat')) return;
            // Google Naptár: típusonként a szín – a Sikerfüzet ezzel menti az eseményt, és így is mutatja
            if(window.GCAL_SZINEK && window.sfGcalTipusok){
                const GS = window.GCAL_SZINEK, hexOf = id => (GS.find(x => x.id === id) || {}).hex || '#94a3b8';
                const gsor = t => `<div class="bl-ejt-s bl-gcs"><span class="bl-ejt-n"><b>${esc(t.label)}</b>${t.colorId !== t.alap ? '<small>módosítva</small>' : ''}</span><span class="bl-ejt-sz"><i data-blgcsi style="background:${hexOf(t.colorId)}"></i><select data-blgcs="${esc(t.label)}" aria-label="${esc(t.label)} – Google-szín">${GS.map(c => `<option value="${c.id}"${c.id === t.colorId ? ' selected' : ''}>${esc(c.n)}</option>`).join('')}</select></span></div>`;
                const tl = window.sfGcalTipusok();
                host.insertAdjacentHTML('beforeend', `<section class="card bl-k bl-ejt bl-gcal"><h3>Google Naptár – típusok színe</h3>
                    <p class="bl-megj">Melyik Sikerfüzet-típus milyen színnel legyen a Google Naptárban. A Sikerfüzet minden eseményt a típusa színével mutat és ment el, így a Google Naptárban is ugyanaz látszik. Ugyanazt a színt több típus is kaphatja.</p>
                    <div class="bl-ejt-l">${tl.filter(t => t.ovb).map(gsor).join('')}</div>
                    <h4 class="bl-ejt-h">Nem OVB-s típusok</h4>
                    <div class="bl-ejt-l">${tl.filter(t => !t.ovb).map(gsor).join('')}</div>
                    <p class="bl-megj">A már meglévő események a Google-ben a régi színükön maradnak, amíg nem szerkeszted őket. Az <b>Átszínezés</b> a saját naptáraidban 3 hónappal visszamenőleg és 12 hónapra előre minden eseményt a típusa színére állít (a típus nélküliek az Egyéb színét kapják).</p>
                    <div class="bl-ej-g"><button type="button" class="btn" data-blgcsalap>Alapértelmezés</button><button type="button" class="btn primary" data-blgcsatsz>Meglévő események átszínezése…</button><span class="bl-ej-uzi" id="blGcsUzi" role="status"></span></div></section>`);
            }
            const ej = window.sfEjBelep ? window.sfEjBelep.olvas() : null;
            host.insertAdjacentHTML('beforeend', `<section class="card bl-k bl-ej"><h3>Erfolgsjournal belépés</h3>
                <p class="bl-megj">Ha megadod, a Chrome-bővítmény a kitöltéskor magától belép az Erfolgsjournalba. Csak ezen az eszközön tárolódik (a Sikerfüzet szerverére nem kerül fel).</p>
                <div class="bl-ej-m"><label>E-mail<input type="email" id="blEjEmail" autocomplete="off" value="${esc(ej ? ej.email : '')}" placeholder="pl. nev@ovb.hu"></label>
                <label>Jelszó<input type="password" id="blEjJelszo" autocomplete="new-password" value="${esc(ej ? ej.jelszo : '')}" placeholder="••••••••"></label></div>
                <div class="bl-ej-g"><button type="button" class="btn primary" data-blejment>Mentés</button>${ej ? '<button type="button" class="btn" data-blejtorol>Törlés</button>' : ''}<span class="bl-ej-uzi" role="status">${ej ? 'Megadva ✓' : ''}</span></div></section>`);
            // KGFB / Casco kalkulátor – a tanácsadó saját linkje (a Tervezet-készítő ezt nyitja meg, a bővítmény ott tölt ki)
            const kl = window.sfKgfbLink ? window.sfKgfbLink.olvas() : '';
            host.insertAdjacentHTML('beforeend', `<section class="card bl-k bl-kgfb"><h3>KGFB / Casco kalkulátor</h3>
                <p class="bl-megj">A saját kalkulátor-linked (biztositasbazis.net). A Tervezet-készítő KGFB kalkulációja ezt nyitja meg, és a Chrome-bővítmény ott tölti ki az ügyfél adatait, majd visszahozza az ajánlatokat.</p>
                <div class="bl-ej-m egy"><label>Kalkulátor link<input type="url" id="blKgfbLink" autocomplete="off" value="${esc(kl)}" placeholder="https://biztositasbazis.net/ovb-kgfb-casco/start?name=…"></label></div>
                <div class="bl-ej-g"><button type="button" class="btn primary" data-blkgfbment>Mentés</button>${kl ? '<button type="button" class="btn" data-blkgfbtorol>Törlés</button>' : ''}<span class="bl-ej-uzi" id="blKgfbUzi" role="status">${kl ? 'Megadva ✓' : ''}</span></div></section>`);
            // Erfolgsjournal típus- és szín-párosítás: Sikerfüzet-típus (a saját színével) → Journal-típus + Journal-szín (korong + név)
            const EJT = ['Elemzés', 'Tanácsadás', 'Szerviz', 'FI', 'TOB', 'PG', 'Info', 'Interjú', 'Kávés találkozó', 'Telefonparti', 'MAG-nap', 'Tréning', 'Egyéb'];
            const tab = window.sfEjTipusTabla ? window.sfEjTipusTabla() : {}, sft = window.sfEjOvbTipusok ? window.sfEjOvbTipusok() : Object.keys(tab);
            const SZN = window.EJ_SZINEK || {}, szt = window.sfEjSzinTabla ? window.sfEjSzinTabla() : {}, sfSz = l => window.sfEjSfSzin ? window.sfEjSfSzin(l) : '#94a3b8';
            const szinSel = n => `<span class="bl-ejt-sz"><i data-blejtszi style="background:${SZN[szt[n]] || 'transparent'}"></i><select data-blejtsz="${esc(n)}" aria-label="${esc(n)} – Journal-szín">${Object.keys(SZN).map(j => `<option value="${esc(j)}"${szt[n] === j ? ' selected' : ''}>${esc(j)}</option>`).join('')}</select></span>`;
            const sor = (n, tipHtml, al) => `<div class="bl-ejt-s"><span class="bl-ejt-n"><i style="background:${sfSz(n)}"></i><b>${esc(n)}</b>${al ? `<small>${esc(al)}</small>` : ''}</span><span class="bl-ejt-ny" aria-hidden="true">→</span>${tipHtml}${szinSel(n)}</div>`;
            host.insertAdjacentHTML('beforeend', `<section class="card bl-k bl-ejt"><h3>Erfolgsjournal – időpont-típusok párosítása</h3>
                <p class="bl-megj">Melyik Sikerfüzet-típus melyik Erfolgsjournal-típusként és milyen színnel kerüljön át az „Új időpont” ablakba. Bal oldalt a Sikerfüzet színe, jobb oldalt a Journal-szín, amit a bővítmény kiválaszt. Ami „— ne kerüljön át —”, azt a bővítmény kihagyja.</p>
                <div class="bl-ejt-l">${sft.map(n => sor(n, `<select data-blejt="${esc(n)}" aria-label="${esc(n)} – Journal-típus"><option value="">— ne kerüljön át —</option>${EJT.map(j => `<option${tab[n] === j ? ' selected' : ''}>${esc(j)}</option>`).join('')}</select>`)).join('')}</div>
                <h4 class="bl-ejt-h">Nem OVB-s időpontok <small>(„Egyéb” típusként mennek át)</small></h4>
                <div class="bl-ejt-l">${['Munka', 'Sport', 'Egyéb'].map(n => sor(n, '<span class="bl-ejt-fix">Egyéb</span>', n === 'Egyéb' ? 'minden más' : '')).join('')}</div>
                <div class="bl-ej-g"><button type="button" class="btn" data-blejtalap>Alapértelmezés</button><span class="bl-ej-uzi" id="blEjtUzi" role="status"></span></div></section>`);
        } else if(k === 'import'){
            // Import: felül az OVB Portál ügyfélimportja, alatta a Notion-import
            host.innerHTML = '<div data-blovbi></div><div data-blnotion><div class="card bl-k">' + window.sfVaz(2) + '</div></div>';
            if(typeof window.sfOvbImportPanel === 'function') await window.sfOvbImportPanel(host.querySelector('[data-blovbi]'));
            if(typeof window.sfAdmSzekcio === 'function') await window.sfAdmSzekcio('import', host.querySelector('[data-blnotion]'));
        } else if(k === 'maganhozz'){
            if(window.sfIsAdmin) await szemHozzKezelo(host);
        } else if(k === 'kuka'){
            if(typeof window.sfKukaPanel === 'function') await window.sfKukaPanel(host);
        } else if(k === 'sikerek'){
            if(typeof window.sfSikerekPanel === 'function') await window.sfSikerekPanel(host);
        } else if(k === 'naplo'){
            if(typeof window.sfNaploPanel === 'function') await window.sfNaploPanel(host);
        } else if(k === 'ceg'){
            if(typeof window.sfCegBeallit === 'function') await window.sfCegBeallit(host);
        } else if(k === 'hf'){
            if(typeof window.sfHfBeallit === 'function') await window.sfHfBeallit(host);
        } else if(k === 'stattart'){
            if(typeof window.sfStatTartomany === 'function') await window.sfStatTartomany(host);
        } else if(k === 'logok'){
            host.innerHTML = '<section class="card bl-k"><div class="bl-beagy">' + window.sfVaz(2) + '</div></section>';
            if(typeof pzIkonModal === 'function') await pzIkonModal(host.querySelector('.bl-beagy'));
        } else {
            host.innerHTML = '<div class="card bl-k">' + window.sfVaz(2) + '</div>';
            if(typeof window.sfAdmSzekcio === 'function') await window.sfAdmSzekcio(k, host);
        }
    }
    // Google-szín párosítás: mentés (helyben és a fiókban), a korong frissítése
    const blGcsMent = () => { const f = {}; document.querySelectorAll('[data-blgcs]').forEach(x => { f[x.dataset.blgcs] = x.value; });
        const o = window.sfGcalSzinMent(f);
        if(typeof prvBetolt === 'function') prvBetolt('beall').then(b => { if(Object.keys(o).length) b.gcalSzin = o; else delete b.gcalSzin; prvMent('beall'); }).catch(() => {});
        if(typeof ejBovnekAd === 'function'){ try { ejEsem = null; ejBovnekAd(); } catch(_){} } };
    document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-blgcs]'); if(!s) return;
        const i = s.parentElement.querySelector('[data-blgcsi]'); if(i) i.style.background = ((window.GCAL_SZINEK || []).find(x => x.id === s.value) || {}).hex || '';
        blGcsMent(); const u = document.getElementById('blGcsUzi'); if(u) u.textContent = 'Mentve ✓ – az új és a szerkesztett események már így mennek.'; });
    document.addEventListener('click', async e => {
        if(e.target.closest('[data-blgcsalap]')){ (window.sfGcalTipusok ? window.sfGcalTipusok() : []).forEach(t => { const x = document.querySelector(`[data-blgcs="${CSS.escape(t.label)}"]`); if(x){ x.value = t.alap; const i = x.parentElement.querySelector('[data-blgcsi]'); if(i) i.style.background = ((window.GCAL_SZINEK || []).find(c => c.id === t.alap) || {}).hex || ''; } });
            blGcsMent(); const u = document.getElementById('blGcsUzi'); if(u) u.textContent = 'Visszaállítva.'; return; }
        const g = e.target.closest('[data-blgcsatsz]'); if(!g || g.disabled) return;
        const u = document.getElementById('blGcsUzi'), most = new Date(), tol = new Date(most.getFullYear(), most.getMonth() - 3, 1), ig = new Date(most.getFullYear() + 1, most.getMonth() + 1, 1);
        g.disabled = true; if(u) u.textContent = 'Számolás…';
        try {
            const r = await window.sfGcalSzinIgazit(tol, ig, true);
            if(!r.db){ if(u) u.textContent = 'Minden esemény már a típusa színén van ✓'; return; }
            if(!confirm(`${r.db} esemény (vagy ismétlődő sorozat) színe változik a Google Naptárban, a típusuk szerint. Mehet?`)){ if(u) u.textContent = ''; return; }
            const v = await window.sfGcalSzinIgazit(tol, ig, false, (k, n) => { if(u) u.textContent = `Átszínezés… ${k} / ${n}`; });
            if(u) u.textContent = `Kész ✓ – ${v.kesz} esemény átszínezve${v.hiba ? `, ${v.hiba} nem sikerült (pl. nincs jogod módosítani)` : ''}.`;
        } catch(x){ if(u) u.textContent = 'Nem sikerült: ' + (x && x.message || x); }
        finally { g.disabled = false; }
    });
    document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-blejtsz]'); if(!s) return;
        const i = s.parentElement.querySelector('[data-blejtszi]'); if(i) i.style.background = (window.EJ_SZINEK || {})[s.value] || 'transparent';
        const f = {}; document.querySelectorAll('[data-blejtsz]').forEach(x => { if(x.value !== (window.sfEjSzinAlap ? window.sfEjSzinAlap(x.dataset.blejtsz) : '')) f[x.dataset.blejtsz] = x.value; });
        try { localStorage.setItem('sf_ej_szin', JSON.stringify(f)); } catch(_){}
        if(typeof prvBetolt === 'function') prvBetolt('beall').then(b => { b.ejSzin = f; prvMent('beall'); }).catch(() => {});
        const u = document.getElementById('blEjtUzi'); if(u) u.textContent = 'Mentve ✓ – a következő átvitelnél már így megy.';
        if(typeof ejBovnekAd === 'function'){ try { ejEsem = null; ejBovnekAd(); } catch(_){} } });
    document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-blejt]'); if(!s) return;
        const alap = window.EJ_TIPUS_ALAP || {}, f = {}; document.querySelectorAll('[data-blejt]').forEach(x => { if(x.value !== (alap[x.dataset.blejt] || '')) f[x.dataset.blejt] = x.value; });
        try { localStorage.setItem('sf_ej_tipus', JSON.stringify(f)); } catch(_){}
        if(typeof prvBetolt === 'function') prvBetolt('beall').then(b => { b.ejTipus = f; prvMent('beall'); }).catch(() => {});
        const u = document.getElementById('blEjtUzi'); if(u) u.textContent = 'Mentve ✓ – a következő átvitelnél már így megy.';
        if(typeof ejBovnekAd === 'function'){ try { ejEsem = null; ejBovnekAd(); } catch(_){} } });
    document.addEventListener('click', e => { if(!e.target.closest('[data-blejtalap]')) return;
        try { localStorage.removeItem('sf_ej_tipus'); localStorage.removeItem('sf_ej_szin'); } catch(_){} if(typeof prvBetolt === 'function') prvBetolt('beall').then(b => { delete b.ejTipus; delete b.ejSzin; prvMent('beall'); }).catch(() => {});
        const alap = window.EJ_TIPUS_ALAP || {}; document.querySelectorAll('[data-blejt]').forEach(x => { x.value = alap[x.dataset.blejt] || ''; });
        document.querySelectorAll('[data-blejtsz]').forEach(x => { x.value = window.sfEjSzinAlap ? window.sfEjSzinAlap(x.dataset.blejtsz) : x.value; const i = x.parentElement.querySelector('[data-blejtszi]'); if(i) i.style.background = (window.EJ_SZINEK || {})[x.value] || 'transparent'; });
        if(typeof ejBovnekAd === 'function'){ try { ejEsem = null; ejBovnekAd(); } catch(_){} }
        const u = document.getElementById('blEjtUzi'); if(u) u.textContent = 'Visszaállítva.'; });
    // ---- Helyszínek: ezeket ajánlja fel az új esemény (app és Quick) – privat/{uid}_beall.helyek ----
    async function blHelyRajz(host){
        const l = window.sfHelyek();
        host.innerHTML = `<section class="card bl-k"><h3>Helyszínek</h3><p class="bl-megj">Új esemény létrehozásakor ezek közül választhatsz egy koppintással – az appban és a Quickben is. A név jelenik meg a gombon, a cím kerül a naptárba.</p>
            <div class="bl-hely-l">${l.map((x, i) => `<div class="bl-hely-s" data-blhely="${i}"><input type="text" data-blhn value="${esc(x.n)}" placeholder="Név (pl. Iroda)" aria-label="Név">
                <input type="text" data-blhc value="${esc(x.cim)}" placeholder="Cím (ez kerül a naptárba)" aria-label="Cím">
                <button type="button" class="btn" data-blhfel="${i}"${i ? '' : ' disabled'} aria-label="Feljebb" title="Feljebb">↑</button><button type="button" class="btn" data-blhtor="${i}" aria-label="Törlés" title="Törlés">×</button></div>`).join('') || '<p class="bl-megj">Még nincs helyszín.</p>'}</div>
            <button type="button" class="btn primary" data-blhuj>+ Új helyszín</button><p class="zb-uzi" id="blHelyUzi" role="status"></p></section>`;
    }
    window.sfHelyek = () => {
        let l = null; try { l = JSON.parse(localStorage.getItem('sf_helyek') || 'null'); } catch(_){}
        return Array.isArray(l) ? l : [{ n: 'Laki Kereskedelmi Központ', cim: 'Laki Kereskedelmi Központ, Budapest, Róbert Károly krt. 59, 1134' }, { n: 'Gold Irodaház', cim: 'Gold Irodaház, Budapest, Forgách utca 19, 1139' }];
    };
    const blHelyMent = (l, uzi) => {
        try { localStorage.setItem('sf_helyek', JSON.stringify(l)); } catch(_){}
        if(typeof prvBetolt === 'function') prvBetolt('beall').then(b => { b.helyek = l.filter(x => x.n || x.cim).map(x => ({ n: x.n || x.cim, cim: x.cim || x.n })); prvMent('beall'); }).catch(() => {});
        const u = document.getElementById('blHelyUzi'); if(u) u.textContent = uzi || 'Mentve ✓';
    };
    // indításkor a fiókból (más eszközön szerkesztett lista)
    setTimeout(() => { if(typeof prvBetolt === 'function') prvBetolt('beall').then(b => { if(b && Array.isArray(b.helyek)) try { localStorage.setItem('sf_helyek', JSON.stringify(b.helyek)); } catch(_){} }).catch(() => {}); }, 4000);
    const blHelyOlvas = () => [...document.querySelectorAll('[data-blhely]')].map(r => ({ n: r.querySelector('[data-blhn]').value.trim(), cim: r.querySelector('[data-blhc]').value.trim() }));
    document.addEventListener('change', e => { if(e.target.closest && e.target.closest('[data-blhely]')) blHelyMent(blHelyOlvas()); });
    document.addEventListener('click', e => {
        if(!e.target.closest) return;
        const host = e.target.closest('.bl-k') && e.target.closest('.bl-k').parentElement;
        if(e.target.closest('[data-blhuj]')){ const l = blHelyOlvas(); l.push({ n: '', cim: '' }); try { localStorage.setItem('sf_helyek', JSON.stringify(l)); } catch(_){}
            blHelyRajz(host).then(() => { const r = host.querySelectorAll('[data-blhn]'); if(r.length) r[r.length - 1].focus(); }); return; }
        const t = e.target.closest('[data-blhtor]'); if(t){ const l = blHelyOlvas(); l.splice(+t.dataset.blhtor, 1); blHelyMent(l, 'Törölve ✓'); blHelyRajz(host); return; }
        const f = e.target.closest('[data-blhfel]'); if(f){ const i = +f.dataset.blhfel, l = blHelyOlvas(); if(i > 0){ [l[i - 1], l[i]] = [l[i], l[i - 1]]; blHelyMent(l); blHelyRajz(host); } }
    });
    window.sfShowBeallitasok = function(){
        const host = document.getElementById('beallBody'); if(!host) return;
        const mbt = document.getElementById('mbTitle'); if(mbt) mbt.textContent = 'Beállítások';
        const ab = document.getElementById('adminBody'); if(ab){ ab.hidden = true; ab.innerHTML = ''; }
        const adm = window.sfVanAdmin();
        // a két rész külön: az Életfüzetben (privát) csak a közös és a privát pontok, a Sikerfüzet (OVB) pontjai nem
        const priv = document.body.classList.contains('sf-privat'), sajat = priv ? 'priv' : 'ovb';
        // a csapat-admin (nem fő admin) a Sikerfüzet-csoportból a Felhasználók, Linkek és Fontos infók pontot látja
        const csapAdm = !adm && !!window.sfIsTeamAdmin;
        const csop = BL_SZEK.map(c => c[3] && !adm && csapAdm ? [c[0], c[1].filter(x => ['fh', 'linkek', 'fontos'].includes(x[0])), c[2], c[3]] : c)
            .map(c => c[4] === 'vez' && !adm ? [c[0], c[1].filter(x => x[0] !== 'bed'), c[2], c[3], c[4]] : c).filter(c => !(priv && c[2] === 'ovb')).filter(c => c[4] === 'vez' ? (adm || csapAdm || !!window.sfIsLeader) : (!c[3] || adm || csapAdm)).slice().sort((a, b) => (b[2] === sajat) - (a[2] === sajat)), mind = csop.flatMap(c => c[1].map(x => x[0]));
        if(blSzek === 'ikonok') blSzek = 'megj';
        if(blSzek && !mind.includes(blSzek)) blSzek = null;
        const mob = blMobil(), akt = blSzek || (mob ? null : 'megj');
        const ik = (k, c) => `<i style="background:${c}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${BL_IK[k] || ''}</svg></i>`;
        const nav = csop.map(([cim, l]) => `<h5>${esc(cim)}</h5><div class="bl-lst">${l.map(([k, n, c]) => { const j = blJel(k);
            return `<button type="button" data-blszek="${k}" class="${akt === k ? 'on' : ''}">${ik(k, c)}<span>${esc(n)}</span>${j ? `<small>${j}</small>` : ''}<em>›</em></button>`; }).join('')}</div>`).join('');
        const cim = akt ? (csop.flatMap(c => c[1]).find(x => x[0] === akt) || [])[1] : '';
        host.innerHTML = `<div class="bl${akt ? ' reszlet' : ''}" data-mob="${mob}">
            <div class="bl-fej">${mob && akt ? '<button type="button" class="bl-vissza" data-blvissza aria-label="Vissza">‹</button>' : ''}<h2>${mob && akt ? esc(cim) : 'Beállítások'}</h2></div>
            <nav class="bl-nav card">${nav}<div class="bl-lst bl-ki"><button type="button" data-blkilep>${ik('kilep', '#dc2626')}<span>Kilépés</span></button></div></nav>
            <div class="bl-pan">${akt && !mob ? `<h3 class="bl-pan-cim">${esc(cim)}</h3>` : ''}<div id="blPanTest"></div></div></div>`;
        blMagassag(); requestAnimationFrame(blMagassag);   // a lap épp most vált láthatóvá: a következő képkockában is mérünk
        if(akt) blPanel(akt, document.getElementById('blPanTest'));
    };
    // Gépen a Beállítások pontosan kitölti a képernyőt: csak a menü és a panel görget, maga az oldal nem.
    function blMagassag(){
        const bl = document.querySelector('#beallBody .bl'); if(!bl) return;
        if(blMobil()){ bl.style.removeProperty('--bl-h'); return; }
        const wrap = bl.closest('.page-wrap'), alul = wrap ? parseFloat(getComputedStyle(wrap).paddingBottom) || 0 : 0;
        const tetej = bl.getBoundingClientRect().top + window.scrollY;
        let h = Math.max(360, Math.floor(window.innerHeight - tetej - alul));
        bl.style.setProperty('--bl-h', h + 'px');
        // ami ezen felül még kilóg (keret-margó, alsó sáv), azt is levonjuk – a dokumentumnál és a görgethető .main-nél is
        const m = bl.closest('.main'), tobb = Math.max(document.scrollingElement.scrollHeight - window.innerHeight, m ? m.scrollHeight - m.clientHeight : 0);
        if(tobb > 0 && tobb < 400){ h = Math.max(360, h - tobb); bl.style.setProperty('--bl-h', h + 'px'); }
    }
    window.addEventListener('resize', () => { const pg = document.getElementById('page-admin'); if(pg && !pg.hidden) blMagassag(); });
    document.addEventListener('click', async e => {
        if(!e.target.closest || !e.target.closest('#beallBody')) return;
        // „A Ma oldal elrendezése”: a Ma oldalra visz, szerkesztő módban (ott húzhatók, rejthetők a kártyák)
        const sz = e.target.closest('[data-blszek]'); if(sz){ blSzek = sz.dataset.blszek; window.sfShowBeallitasok(); window.scrollTo(0, 0); return; }
        if(e.target.closest('[data-blvissza]')){ blSzek = null; window.sfShowBeallitasok(); return; }
        if(e.target.closest('[data-blkilep]')){ document.getElementById('logoutBtn')?.click(); return; }   // a kilépés az oldalsáv helyett itt, a menü alján
        const dz = e.target.closest('[data-bldoboz]');
        if(dz){
            const szog = dz.dataset.bldoboz === 'szog';
            document.documentElement.classList.toggle('sf-szog', szog);
            try { localStorage.setItem('sf_szogletes', szog ? 'true' : 'false'); } catch(_){}
            window.dispatchEvent(new Event('resize'));
            window.sfShowBeallitasok(); return;
        }
        const osv = e.target.closest('[data-bloldalsav]');
        if(osv){ const ti = osv.dataset.bloldalsav === 'tiszta'; document.documentElement.classList.toggle('sf-sb-tiszta', ti);
            try { localStorage.setItem('sf_oldalsav', ti ? 'tiszta' : ''); } catch(_){} window.sfShowBeallitasok(); return; }
        const lbg = e.target.closest('[data-bllebego]');
        if(lbg){ const be = lbg.dataset.bllebego === 'be'; document.documentElement.classList.toggle('sf-lebego', be);
            try { localStorage.setItem('sf_lebego', be ? '1' : ''); } catch(_){}
            if(typeof window.sfTeendokRendez === 'function') window.sfTeendokRendez(); window.dispatchEvent(new Event('resize')); window.sfShowBeallitasok(); return; }
        const adl = e.target.closest('[data-bladl]');
        if(adl){ try { localStorage.setItem('sf_adl_lenyit', adl.dataset.bladl === 'lenyit' ? '1' : ''); } catch(_){}
            if(typeof regExpandedIdx !== 'undefined'){ regExpandedIdx = null; ketorasExpandedIdx = null; }
            if(typeof renderRegistry === 'function') renderRegistry(); if(typeof renderKetorasList === 'function') renderKetorasList();
            window.sfShowBeallitasok(); return; }
        const so = e.target.closest('[data-blsotet]');
        if(so){ try { localStorage.setItem('sf_sotet', so.dataset.blsotet); } catch(_){} window.sfSotetEllenoriz(true); window.sfShowBeallitasok(); return; }
        const hm = e.target.closest('[data-blhomok]');
        if(hm){ try { localStorage.setItem('sf_st_homok', hm.dataset.blhomok); } catch(_){} window.sfTemaKeszit(); window.sfShowBeallitasok(); return; }
        const stv = e.target.closest('[data-blstilus]');
        if(stv){
            const st = stv.dataset.blstilus, h = document.documentElement;
            try { localStorage.setItem('sf_stilus', st); } catch(_){}
            h.classList.remove('sf-st-termeszet', 'sf-st-tiszta'); if(st !== 'uveg') h.classList.add('sf-st-' + st);
            window.sfTemaKeszit();
            window.sfShowBeallitasok(); return;
        }
        const o = e.target.closest('[data-tmovb]'); if(o){ window.sfOvbTemaBeallit(o.dataset.tmovb); window.sfShowBeallitasok(); return; }
        const t = e.target.closest('[data-tmszem]'); if(t){ window.sfTemaBeallit(t.dataset.tmszem); window.sfShowBeallitasok(); return; }
        const uzi = m => { const u = document.querySelector('#beallBody .zb-uzi'); if(u) u.textContent = m; };
        if(e.target.closest('[data-blejment]')){
            const em = (document.getElementById('blEjEmail').value || '').trim(), js = document.getElementById('blEjJelszo').value || '', u = document.querySelector('#beallBody .bl-ej-uzi');
            if(!em || !js){ if(u) u.textContent = 'Add meg az e-mailt és a jelszót.'; return; }
            window.sfEjBelep.ment(em, js); window.sfShowBeallitasok(); return; }
        if(e.target.closest('[data-blkgfbment]')){
            const v = (document.getElementById('blKgfbLink').value || '').trim(), u = document.getElementById('blKgfbUzi');
            if(!window.sfKgfbLink.ervenyes(v)){ if(u) u.textContent = 'Ez nem egy biztositasbazis.net-es link (https://biztositasbazis.net/…).'; return; }
            window.sfKgfbLink.ment(v); window.sfShowBeallitasok(); return; }
        if(e.target.closest('[data-blkgfbtorol]')){ window.sfKgfbLink.ment(''); window.sfShowBeallitasok(); return; }
        if(e.target.closest('[data-blejtorol]')){ window.sfEjBelep.ment('', ''); window.sfShowBeallitasok(); return; }
        if(e.target.closest('[data-blnko]')){ try { await window.sfNaptarKapcs.osszekot(); window.sfShowBeallitasok(); } catch(err){ uzi('Az összekötés nem sikerült: ' + (err.message || err)); } return; }
        if(e.target.closest('[data-blnle]')){
            if(!confirm('Leválasztod a Google Naptárat? A tárolt kapcsolat a szerverről és a Google-fiókodból is törlődik; újra az Összekötés gombbal kötheted össze.')) return;
            try { await window.sfNaptarKapcs.levalaszt(); window.sfShowBeallitasok(); } catch(err){ uzi('A leválasztás nem sikerült: ' + (err.message || err)); }
        }
    });
    window.addEventListener('resize', () => { const pg = document.getElementById('page-admin'); if(pg && !pg.hidden && document.querySelector('#beallBody .bl')){ const m = blMobil(), most = document.querySelector('#beallBody .bl').dataset.mob; if(String(m) !== most) window.sfShowBeallitasok(); } });

    window.sfTemaBeallit = function(t){
        try { localStorage.setItem('sf_szem_tema', JSON.stringify(t)); } catch(e){}
        window.sfTemaKeszit();
        if(document.body.classList.contains('sf-privat')){ const c = window.sfOvbTemaTeteje();
            document.documentElement.style.backgroundColor = c; document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', c)); }
    };
    window.sfTemaKeszit();
    // automatikus sötét mód: rendszerváltáskor, az appba visszatérve és percenként ellenőrizzük, kell-e váltani
    let sotetVolt = window.sfSotetMost();
    window.sfSotetEllenoriz = function(kenyszer){
        const most = window.sfSotetMost(); if(!kenyszer && most === sotetVolt) return; const valtott = most !== sotetVolt; sotetVolt = most;
        window.sfTemaKeszit();
        if(valtott && typeof window.sfCalUjraRajz === 'function') window.sfCalUjraRajz();
        const c = window.sfOvbTemaTeteje();   // egy app: mindkét részben a Sikerfüzet színe
        document.documentElement.style.backgroundColor = c; document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', c));
    };
    // a lap végén lévő stílusblokkok (pl. Tervezet-készítő) az első témaépítés után olvasódnak be –
    // a teljes betöltés után még egyszer felépítjük, hogy a sötét mód / téma rájuk is érvényes legyen
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { try { window.sfTemaKeszit(); } catch(e){} }, { once: true });
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.sfSotetEllenoriz()); } catch(e){}
    document.addEventListener('visibilitychange', () => { if(!document.hidden) window.sfSotetEllenoriz(); });
    setInterval(() => window.sfSotetEllenoriz(), 60000);
})();

// ===== MOBIL MENÜ (hamburger + kicsúszó sidebar) =====
(function(){
    const btn = document.getElementById('mobileMenuBtn');
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebarBackdrop');
    if(!btn || !sb || !bd) return;
    const setOpen = open => {
        sb.classList.toggle('open', open);
        bd.classList.toggle('show', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => setOpen(!sb.classList.contains('open')));
    bd.addEventListener('click', () => setOpen(false));
    document.querySelectorAll('[data-page]').forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', e => { if(e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', () => { if(window.innerWidth > 1000) setOpen(false); });
})();

// ===== Megnyílási animációk (modal, alsó lap, napló-rögzítő) =====
// Csak a tényleges megjelenéskor kap „sf-be” osztályt az elem (rövid ideig), így a modalok
// belső újrarajzolása (innerHTML) nem játssza le újra az animációt.
(function(){
    const OV = '.modal-overlay, .org-modal-ov, .tt-modal, .ct-modal, .gk-ov, .nlw-ov';
    const LAP = ['.fx-ujlap'];
    // a háttér rövid ideig „sf-be”; a doboz (gyerek) tartósan „sf-be-gy” – így a jelölés levétele nem indítja újra az animációt,
    // az újrarajzolt (kicserélt) doboz pedig már nem kapja meg, tehát nem „nyílik ki még egyszer”
    const be = el => { el.classList.add('sf-be'); [...el.children].forEach(c => { if(!/^(SCRIPT|STYLE)$/.test(c.tagName)) c.classList.add('sf-be-gy'); });
        clearTimeout(el._sfBe); el._sfBe = setTimeout(() => el.classList.remove('sf-be'), 520); };
    const volt = new Map(LAP.map(x => [x, false]));
    new MutationObserver(ms => {
        for(const m of ms){
            if(m.type === 'childList') m.addedNodes.forEach(n => { if(n.nodeType === 1 && n.matches(OV) && !n.hidden) be(n); });
            else if(m.target.matches && m.target.matches(OV) && !m.target.hidden && m.oldValue !== null) be(m.target);
        }
        LAP.forEach(sel => { const el = document.querySelector(sel); if(el && !volt.get(sel)) be(el); volt.set(sel, !!el); });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });
})();

// ===== Telefonon az ablakok alsó lapként =====
// Lehúzással nem zárul be (SF_LAP_GESZTUS = false), csak az X-szel vagy egy valódi koppintással a lap fölötti sötét részre –
// húzás (ujj elmozdulása) nem számít koppintásnak.
const SF_LAP_GESZTUS = false;
(function(){
    const OVS = '.modal-overlay, .org-modal-ov, .tt-modal, .ct-modal';
    const mobil = () => matchMedia('(max-width:760px)').matches;
    const nyitva = ov => ov && ov.isConnected && !ov.hidden;
    // A saját bezáró gombját nyomjuk meg (így az ablak a saját rendrakását is elvégzi); ha nincs ilyen, Esc, végül eltávolítás.
    const zar = ov => {
        const x = ov.querySelector('.modal-x, [data-x], .modal-head [aria-label="Bezárás"], [data-nlkx], [data-tmmegse], [data-cmm], [data-nlx], [data-gkzar]');
        if(x) x.click();
        if(nyitva(ov)) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        if(nyitva(ov)) ov.remove();
    };
    window.sfModalZar = zar;
    // koppintás a sötét háttérre (a lap fölötti részre)
    let lent = null;
    let lentXY = null;
    document.addEventListener('pointerdown', e => { lent = mobil() && e.target.matches && e.target.matches(OVS) ? e.target : null; lentXY = [e.clientX, e.clientY, Date.now()]; }, true);
    document.addEventListener('click', e => {
        const ov = lent; lent = null;
        if(!ov || e.target !== ov || !nyitva(ov)) return;
        if(!lentXY || Math.hypot(e.clientX - lentXY[0], e.clientY - lentXY[1]) > 10 || Date.now() - lentXY[2] > 600) return;   // húzás vagy hosszú nyomás: nem koppintás
        setTimeout(() => { if(nyitva(ov)) zar(ov); }, 0);   // ha az ablak magától bezárult a kattintásra, nem csinálunk semmit
    });
    // lehúzás: a fogantyúnál / fejlécnél bárhol, a tartalomnál csak ha az már a tetején van
    let h = null;
    const gorgetheto = (el, lap) => { for(let x = el; x && x !== lap.parentNode; x = x.parentElement){ if(x.scrollTop > 0) return true; if(x === lap) break; } return false; };
    document.addEventListener('touchstart', e => {
        h = null; if(!SF_LAP_GESZTUS || !mobil() || e.touches.length !== 1) return;
        const ov = e.target.closest && e.target.closest(OVS + ', .nlw-ov, .gk-ov'); if(!ov) return;
        // a teljes képernyős napló-rögzítő és kereső csak a felső sávjánál fogva húzható le
        if(ov.matches('.nlw-ov, .gk-ov') && !e.target.closest('.nlw-fej, .nlw-test.l1 > h3, .gk-in, .gk-legut')) return;
        const lap = ov.firstElementChild; if(!lap || !lap.contains(e.target)) return;
        if(e.target.closest('input[type=range], textarea:focus, select, [contenteditable=true], .pzi-ed-vaszon, canvas')) return;
        if(gorgetheto(e.target, lap)) return;
        h = { ov, lap, y0: e.touches[0].clientY, x0: e.touches[0].clientX, t0: Date.now(), dy: 0, aktiv: false };
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        if(!h) return;
        const dy = e.touches[0].clientY - h.y0, dx = e.touches[0].clientX - h.x0;
        if(!h.aktiv){
            if(Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
            if(dy <= 0 || Math.abs(dx) > Math.abs(dy)){ h = null; return; }   // felfelé vagy oldalra: rendes görgetés
            h.aktiv = true; h.lap.classList.add('sf-lap-huz'); h.lap.classList.remove('sf-lap-vissza');
        }
        e.preventDefault();
        h.dy = Math.max(0, dy);
        h.lap.style.transform = `translateY(${h.dy}px)`;
        h.ov.style.backgroundColor = `rgba(10,37,71,${Math.max(0, .45 * (1 - h.dy / (h.lap.offsetHeight || 1)))})`;
    }, { passive: false });
    const vege = () => {
        if(!h) return; const x = h; h = null; if(!x.aktiv) return;
        const seb = x.dy / Math.max(1, Date.now() - x.t0);
        x.lap.classList.remove('sf-lap-huz'); x.lap.classList.add('sf-lap-vissza');
        if(x.dy > Math.min(140, x.lap.offsetHeight * .3) || (seb > .55 && x.dy > 40)){
            x.lap.style.transform = 'translateY(100%)'; x.ov.style.transition = 'background-color .22s'; x.ov.style.backgroundColor = 'rgba(10,37,71,0)';
            setTimeout(() => { if(nyitva(x.ov)){ zar(x.ov); if(nyitva(x.ov)){ x.lap.style.transform = ''; x.ov.style.backgroundColor = ''; } } }, 200);
        } else {
            x.lap.style.transform = ''; x.ov.style.backgroundColor = '';
            setTimeout(() => x.lap.classList.remove('sf-lap-vissza'), 240);
        }
    };
    document.addEventListener('touchend', vege); document.addEventListener('touchcancel', vege);
})();

// ===== Csúsztatós sorműveletek (telefon): a sort balra húzva gombok jelennek meg =====
// Feladatok: Kész / Törlés; 10 perces és 2 órás füzet: Hívás / Törlés. Félúton túl húzva nyitva marad, máshova koppintva bezárul.
(function(){
    const W = 76;
    const ugyfelTorol = i => { const r = registry[i]; if(!r) return;
        if(!confirm(`Törlöd${r.name ? ' „' + r.name + '”' : ' ezt a sort'}? A Kukába kerül – a vezetőd vissza tudja állítani.`)) return;
        if(r.id && typeof window.sfDeleteClient === 'function') window.sfDeleteClient(r.id);
        registry.splice(i, 1); regExpandedIdx = null; ketorasExpandedIdx = null; store.save('sf_registry', registry);
        renderRegistry(); if(typeof renderKetorasList === 'function') renderKetorasList(); refreshMoneyCareer(); };
    const ugyfelGombok = i => { const r = registry[i] || {}, tel = String(r.phone || '').replace(/[^\d+]/g, '');
        return [...(tel ? [{ t: 'Hívás', c: '#16a34a', fn: () => { location.href = 'tel:' + tel; } }] : []), { t: 'Törlés', c: '#e11d48', fn: () => ugyfelTorol(i) }]; };
    const TIPUS = [
        { sel: '#page-feladatok .fd-row[data-fdrow]', gombok: row => { const id = row.dataset.fdrow, m = window.sfFdMuvelet; if(!m) return [];
            return [{ t: m.kesz_e(id) ? 'Vissza' : 'Kész', c: '#16a34a', fn: () => m.kesz(id) }, { t: 'Törlés', c: '#e11d48', fn: () => m.torol(id) }]; } },
        { sel: '#regViews .rc[data-open]:not(.open)', gombok: row => ugyfelGombok(+row.dataset.open) },
        { sel: '#ketorasViews .rc[data-ketopen]:not(.open)', gombok: row => ugyfelGombok(+row.dataset.ketopen) },
    ];
    let h = null, nyitott = null;
    const allit = (row, dx, anim) => {
        row.classList.toggle('sf-cs-huz', !anim);
        row.style.setProperty('--sx', dx + 'px');
        const a = row.querySelector(':scope > .sf-cs-akt'); if(a) a.style.width = Math.max(0, -dx) + 'px';
    };
    const zar = row => { if(!row) return; allit(row, 0, true); if(nyitott === row) nyitott = null;
        setTimeout(() => { if(row !== nyitott && !(h && h.row === row)){ row.querySelector(':scope > .sf-cs-akt')?.remove(); row.classList.remove('sf-cs-sor', 'sf-cs-huz'); row.style.removeProperty('--sx'); } }, 280); };
    document.addEventListener('touchstart', e => {
        h = null; if(e.touches.length !== 1 || !matchMedia('(max-width:760px)').matches) return;
        if(e.target.closest('.sf-cs-akt')) return;
        if(nyitott && !nyitott.contains(e.target)) zar(nyitott);
        if(e.target.closest('input, select, textarea')) return;
        for(const t of TIPUS){ const row = e.target.closest(t.sel); if(row){ h = { row, t, x0: e.touches[0].clientX, y0: e.touches[0].clientY, alap: row === nyitott ? -W * (row._sfDb || 0) : 0, dx: 0, aktiv: false }; return; } }
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        if(!h) return;
        const dx = e.touches[0].clientX - h.x0, dy = e.touches[0].clientY - h.y0;
        if(!h.aktiv){
            if(Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
            if(Math.abs(dy) > Math.abs(dx) || (dx > 0 && !h.alap)){ h = null; return; }
            const row = h.row;
            if(!row.querySelector(':scope > .sf-cs-akt')){
                const g = h.t.gombok(row); if(!g.length){ h = null; return; }
                row._sfDb = g.length; row._sfGomb = g;
                const a = document.createElement('div'); a.className = 'sf-cs-akt';
                a.innerHTML = g.map((x, k) => `<button type="button" data-sfcs="${k}" style="background:${x.c}">${esc(x.t)}</button>`).join('');
                row.appendChild(a); row.classList.add('sf-cs-sor');
            }
            h.aktiv = true;
        }
        e.preventDefault();
        const max = W * h.row._sfDb; let x = h.alap + dx;
        if(x < -max) x = -max - (-max - x) * .25; if(x > 0) x = 0;
        h.dx = x; allit(h.row, x, false);
    }, { passive: false });
    const vege = () => {
        if(!h) return; const x = h; h = null; if(!x.aktiv) return;
        const max = W * x.row._sfDb;
        if(x.dx < -max / 2){ allit(x.row, -max, true); nyitott = x.row; } else zar(x.row);
        // a húzás végén ne nyíljon meg a sor (a böngésző kattintásnak venné)
        const elnyel = ev => { ev.stopPropagation(); ev.preventDefault(); };
        x.row.addEventListener('click', elnyel, { capture: true, once: true }); setTimeout(() => x.row.removeEventListener('click', elnyel, { capture: true }), 350);
    };
    document.addEventListener('touchend', vege); document.addEventListener('touchcancel', vege);
    document.addEventListener('click', e => {
        const b = e.target.closest('.sf-cs-akt [data-sfcs]');
        if(b){ e.stopPropagation(); e.preventDefault(); const row = b.closest('.sf-cs-sor'), g = row && row._sfGomb && row._sfGomb[+b.dataset.sfcs]; nyitott = null; zar(row); if(g) setTimeout(g.fn, 120); return; }
        if(nyitott && !nyitott.contains(e.target)) zar(nyitott);
    }, true);
})();

// ===== Beragadt görgetés-zár elleni védelem =====
// A teljes képernyős nézetek (elemzőfüzet, ajánláskérő, prezentáció) és a mobil menü
// lezárják az oldal görgetését. Ha valamelyik úgy tűnik el, hogy a zár rajta marad,
// telefonon egyik oldal sem görgethető – ezért a zárat mindig a ténylegesen nyitott
// elemekhez igazítjuk (elem eltűnésekor, lapváltáskor és az appba visszatérve).
(function(){
    const igazit = () => {
        const b = document.body; if(!b) return;
        const ef = !!document.querySelector('body > .ef, body > .ak');
        if(b.classList.contains('ef-nyitva') !== ef) b.classList.toggle('ef-nyitva', ef);
        const pz = !!document.querySelector('body > .pzi-vetito');
        if(b.classList.contains('pzi-vetit') !== pz) b.classList.toggle('pzi-vetit', pz);
        const sb = document.getElementById('sidebar');
        if(b.style.overflow === 'hidden' && !(sb && sb.classList.contains('open'))) b.style.overflow = '';
        if(b.classList.contains('sf-mob-oldal') && !document.querySelector('#page-home:not([hidden])')) b.classList.remove('sf-mob-oldal');
    };
    new MutationObserver(igazit).observe(document.body, { childList: true });
    document.addEventListener('click', e => { if(e.target.closest('.nav a[data-page]')) setTimeout(igazit, 0); });
    document.addEventListener('visibilitychange', () => { if(!document.hidden) igazit(); });
    window.sfGorgetesIgazit = igazit;
})();

// ===== BAL OLDALI MENÜ ÖSSZECSUKÁSA (csak ikonok) =====
(function(){
    const sb = document.getElementById('sidebar');
    const btn = document.getElementById('sidebarCollapseBtn');
    if(!sb || !btn) return;
    // egyszeri visszaállítás: eddig a magán részben magától csukódott – mostantól alapból nyitva
    if(!store.load('sf_side_nyitva1', false)){ store.save('sf_side_nyitva1', true); store.save('sf_sidebar_collapsed_ovb', false); }
    if(store.load('sf_sidebar_collapsed_ovb', false)) sb.classList.add('collapsed');
    btn.addEventListener('click', () => {
        const collapsed = sb.classList.toggle('collapsed');
        store.save('sf_sidebar_collapsed_ovb', collapsed);
    });
    // A menü sosem csukódik magától (magán rész, almenüs oldalak, pl. Pénzügyek): mindig a felhasználó saját beállítása érvényes.
    window.sfAlmenuFomenu = () => {};
    const terIgazit = () => sb.classList.toggle('collapsed', !!store.load('sf_sidebar_collapsed_ovb', false));
    window.addEventListener('sf-ter', terIgazit); window.addEventListener('resize', terIgazit); terIgazit();
    // buborék a csukott menü elemeihez
    let tipp = null, tippEl = null;
    const tippSzoveg = el => ((el.querySelector('.nav-label') || {}).textContent || el.dataset.sbTitle || el.getAttribute('aria-label') || '').trim();
    const tippRejt = () => { if(tippEl && tippEl.dataset.sbTitle){ tippEl.title = tippEl.dataset.sbTitle; delete tippEl.dataset.sbTitle; } tippEl = null; if(tipp) tipp.classList.remove('lat'); };
    sb.addEventListener('mouseover', e => {
        const el = sb.classList.contains('collapsed') && innerWidth > 1000 && e.target.closest('a, button, label'); if(el === tippEl) return; tippRejt(); if(!el || !sb.contains(el)) return;
        if(el.title){ el.dataset.sbTitle = el.title; el.removeAttribute('title'); }
        const t = tippSzoveg(el); if(!t) return;
        if(!tipp){ tipp = document.createElement('div'); tipp.className = 'sb-tipp'; tipp.setAttribute('role', 'tooltip'); document.body.appendChild(tipp); }
        const r = el.getBoundingClientRect(), sr = sb.getBoundingClientRect(); tipp.textContent = t; tipp.style.left = (Math.max(r.right, sr.right) + 10) + 'px'; tipp.style.top = (r.top + r.height / 2) + 'px';
        tippEl = el; requestAnimationFrame(() => tipp.classList.add('lat'));
    });
    sb.addEventListener('mouseleave', tippRejt); sb.addEventListener('click', tippRejt); sb.addEventListener('scroll', tippRejt, true);
})();

// Quick (gyors.html) külön ablakban (széles ablakban a nagy nézet nyílik) – ha telepítve van appként, a böngésző az app ablakát hozza előre.
document.addEventListener('click', e => {
    const a = e.target.closest('a[data-sfquick]'); if(!a || e.metaKey || e.ctrlKey || e.shiftKey || innerWidth < 700) return;
    e.preventDefault();
    const w = window.open(a.href, 'sfQuick', 'popup=yes,width=' + Math.min(1360, screen.availWidth - 40) + ',height=' + Math.min(880, screen.availHeight - 40) + ',left=20,top=20');
    if(w) w.focus(); else location.href = a.href;
});
