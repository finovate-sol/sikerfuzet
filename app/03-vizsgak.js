// Sikerfüzet – IDD- és GST-vizsga
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== IDD VIZSGÁK =====
// A kérdés-válaszok a Notion „OVB - Vizsgák / IDD” adatbázisából jönnek (idd-adat.js,
// csak az oldal első megnyitásakor töltődik be); a témakör színe a Notion-borítóból jön.
// Hogy mi „megy már”, az privat/{uid}_idd dokumentumba kerül:
// { tud: { vizsgaId: { kérdésKulcs: 1 } } }.
const IDD_CIMKEK = ['Kötelező', 'Kiemelt', 'Sima'];
let iddSzuro = store.load('sf_idd_szuro', 'mind'), iddKeres = '', iddBelso = '', iddNyit = null, iddMod = 'lista', iddCsakNem = false, iddGy = null, iddToltes = null;
function iddAdatBetolt(){
    if(window.SF_IDD) return Promise.resolve(window.SF_IDD);
    return iddToltes || (iddToltes = new Promise((ok, hiba) => {
        const sc = document.createElement('script'); sc.src = 'idd-adat.js?v=4';
        sc.onload = () => ok(window.SF_IDD || []); sc.onerror = () => { iddToltes = null; sc.remove(); hiba(new Error('idd')); };
        document.head.appendChild(sc);
    }));
}
// Stabil kulcs a kérdéshez (sorrendváltozás vagy új kérdés esetén se csússzon el a jelölés).
function iddKulcs(q){ let h = 5381; const t = q.join('|'); for(let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
const iddTudLista = id => (PRV.idd && PRV.idd.tud && PRV.idd.tud[id]) || {};
const iddTudSzam = v => { const t = iddTudLista(v.id); return v.q.filter(q => t[iddKulcs(q)]).length; };
function iddHalad(v){ const n = v.q.length, t = iddTudSzam(v), sz = n ? Math.round(t / n * 100) : 0;
    return `<div class="idd-hal"><i><s style="width:${sz}%"></s></i><span>${t}/${n} megy</span></div>`; }
const iddCimkeHtml = t => `<div class="idd-cimkek">${(t.length ? t : ['Egyéb']).map(c => `<span class="idd-c c-${esc(c)}">${esc(c)}</span>`).join('')}</div>`;
const iddSzin = v => `--idd:${esc(v.c || '#3b6cf6')}`;
const iddBorito = (v, cls) => `<div class="${cls}"><em>${esc(v.n)}</em><small>BL Szécsi Márk</small></div>`;
const iddNorm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Ékezetfüggetlen keresés: a találat az eredeti szövegben kap kiemelést.
function iddJelol(s, q){
    if(!q) return esc(s);
    const n = iddNorm(s), i = n.indexOf(q); if(i < 0) return esc(s);
    return esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length));
}
const iddIllik = (x, q) => x.some(s => iddNorm(s).includes(q));
// Saját kérdések (privat/{uid}_idd → sajat: { vizsgaId: [[kérdés, válasz…], …] }) és saját
// témakörök (temak: [{ id, n }]). Az importált kérdések mögé fűzzük őket, így a tanulás,
// a gyakorlás, a keresés és a „megy már” jelölés ugyanúgy működik rájuk.
const iddSaj = () => (PRV.idd && PRV.idd.sajat) || {};
function iddOsszes(){
    const saj = iddSaj(), alap = window.SF_IDD || [];
    const temak = ((PRV.idd && PRV.idd.temak) || []).map(t => ({ id: t.id, n: t.n, t: ['Saját'], c: '#7c3aed', q: [], sajatTema: 1 }));
    return [...alap, ...temak].map(v => { const l = saj[v.id] || []; return l.length ? { ...v, q: [...v.q, ...l], sajatDb: l.length } : v; });
}
function iddKerdesModal(vid, idx){
    const l = iddSaj()[vid] || [], x = idx != null ? l[idx] : null;
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal sb-modal"><div class="modal-head">${x ? 'Saját kérdés szerkesztése' : 'Új kérdés'}</div>
        <div class="modal-body">
            <label class="sb-mezo"><span>Kérdés</span><textarea class="sb-in" data-f="k" rows="3" maxlength="1500">${esc(x ? x[0] : '')}</textarea></label>
            <label class="sb-mezo"><span>Válasz</span><textarea class="sb-in" data-f="v" rows="6" maxlength="4000">${esc(x ? x.slice(1).join('\n') : '')}</textarea></label>
            <p class="sb-tipp">Ha a válasz több pontból áll, írd őket külön sorba – a tanulásnál felsorolásként jelennek meg.</p>
            <div class="sb-hiba" data-hiba></div></div>
        <div class="modal-foot"><button type="button" class="btn" data-x>Mégse</button><button type="button" class="btn primary" data-ok>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector('[data-f="k"]').focus();
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-x]')) return ov.remove();
        if(!e.target.closest('[data-ok]')) return;
        const k = ov.querySelector('[data-f="k"]').value.trim();
        const v = ov.querySelector('[data-f="v"]').value.split('\n').map(z => z.trim()).filter(Boolean);
        if(!k || !v.length){ ov.querySelector('[data-hiba]').textContent = 'A kérdés és a válasz is kell.'; return; }
        const saj = PRV.idd.sajat = PRV.idd.sajat || {}, lista = saj[vid] = saj[vid] || [];
        if(x) lista[idx] = [k, ...v]; else lista.push([k, ...v]);
        prvMent('idd'); iddGy = null; ov.remove(); renderIdd();
    });
}
const IDD_KERESO_IKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
function iddListaHtml(adat){
    const ossz = adat.reduce((a, v) => a + v.q.length, 0), tud = adat.reduce((a, v) => a + iddTudSzam(v), 0);
    const chip = (k, n) => `<button type="button" class="sb-chip ${iddSzuro === k ? 'on' : ''}" data-iddszuro="${esc(k)}">${esc(n)}</button>`;
    const szurt = adat.filter(v => iddSzuro === 'mind' || v.t.includes(iddSzuro) || (iddSzuro === 'Egyéb' && !v.t.length) || (iddSzuro === 'Saját' && v.sajatDb));
    let tartalom;
    const q = iddNorm(iddKeres.trim());
    if(q.length >= 2){
        const tal = [];
        szurt.forEach(v => v.q.forEach(x => { if(iddIllik(x, q)) tal.push([v, x]); }));
        tartalom = tal.length ? `<p class="sb-tipp" style="margin:0 2px 10px">${tal.length} találat</p><div class="idd-lista">${tal.slice(0, 100).map(([v, x]) => `<div class="card idd-talalat" style="${iddSzin(v)}"><span class="csik"></span><div class="belso">
            <button type="button" class="hol" data-iddnyit="${esc(v.id)}">${esc(v.n)} ›</button>
            <span class="k">${iddJelol(x[0], q)}</span>${x.slice(1).map(a => `<span class="v">${iddJelol(a, q)}</span>`).join('')}</div></div>`).join('')}
            ${tal.length > 100 ? `<p class="sb-tipp">…és még ${tal.length - 100} találat. Pontosíts a keresésen.</p>` : ''}</div>`
            : '<div class="card idd-ures">Nincs találat erre: „' + esc(iddKeres.trim()) + '”.</div>';
    } else {
        tartalom = `<div class="idd-racs">${szurt.map(v => `<button type="button" class="card idd-k" style="${iddSzin(v)}" data-iddnyit="${esc(v.id)}">
            ${iddBorito(v, 'idd-bor')}<div class="idd-k-test"><b>${esc(v.n)}</b>${iddCimkeHtml(v.t)}
            <span class="sb-tipp" style="margin:0">${v.q.length} kérdés${v.sajatDb ? ` · ebből ${v.sajatDb} saját` : ''}</span>${iddHalad(v)}</div></button>`).join('')}</div>`;
    }
    return sfLapFej('IDD vizsgák', `Vizsgakérdések és válaszok · ${adat.length} témakör · ${ossz} kérdés · ${tud} már megy`,
            '<button type="button" class="btn" data-iddujtema title="Saját témakör a saját kérdéseidnek">+ Saját témakör</button>' + vizsgaValto('idd')) + `
        <div class="idd-szur"><label class="idd-kereso">${IDD_KERESO_IKON}<input type="search" class="sb-in" data-iddkeres placeholder="Keresés az összes kérdésben és válaszban…" value="${esc(iddKeres)}" autocomplete="off"></label>
        <div class="sb-chipek">${chip('mind', 'Mind')}${IDD_CIMKEK.map(c => chip(c, c)).join('')}${chip('Egyéb', 'Egyéb')}${adat.some(v => v.sajatTema || v.sajatDb) ? chip('Saját', 'Saját') : ''}</div></div>${tartalom}`;
}
function iddUjPakli(v){
    const t = iddTudLista(v.id);
    const idx = v.q.map((_, i) => i).filter(i => !iddCsakNem || !t[iddKulcs(v.q[i])]);
    for(let i = idx.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    iddGy = { id: v.id, pakli: idx, poz: 0, mutat: false, jo: 0 };
}
function iddKerdesHtml(q, i, t, kq, si){
    const k = iddKulcs(q), on = !!t[k], saj = si != null && si >= 0;
    return `<details class="card idd-q ${on ? 'tud' : ''}${saj ? ' sajat' : ''}" ${kq ? 'open' : ''}><summary><span class="sz">${i + 1}.</span><span class="k">${iddJelol(q[0], kq)}${saj ? ' <em class="idd-saj-c">saját</em>' : ''}</span></summary>
        <div class="idd-v"><ul>${q.slice(1).map(a => `<li>${iddJelol(a, kq)}</li>`).join('')}</ul>
        <div class="idd-q-gombok"><button type="button" class="idd-tud ${on ? 'on' : ''}" data-iddtud="${k}">${on ? '✓ Megy' : 'Megy már?'}</button>
        ${saj ? `<button type="button" class="idd-szerk" data-iddszerk="${si}">Szerkesztés</button><button type="button" class="idd-szerk piros" data-iddtorol="${si}">Törlés</button>` : ''}</div></div></details>`;
}
function iddReszletHtml(v){
    const t = iddTudLista(v.id);
    const fej = `<button type="button" class="idd-vissza" data-iddvissza>← Összes témakör</button>${iddBorito(v, 'idd-hos')}
        <div class="idd-reszlet-fej">${iddCimkeHtml(v.t)}</div>
        <div class="idd-eszk"><label class="idd-kereso">${IDD_KERESO_IKON}<input type="search" class="sb-in" data-iddbelso placeholder="Keresés ebben a témakörben…" value="${esc(iddBelso)}" autocomplete="off"></label>
        <div class="sb-seg sf-seg" role="tablist"><button type="button" class="${iddMod === 'lista' ? 'on' : ''}" data-iddmod="lista">Tanulás</button><button type="button" class="${iddMod === 'gyak' ? 'on' : ''}" data-iddmod="gyak">Gyakorlás</button></div>
        <label class="sf-kapcs"><input type="checkbox" data-iddcsaknem ${iddCsakNem ? 'checked' : ''}><i></i><span>Csak ami még nem megy</span></label>${iddHalad(v)}
        <button type="button" class="btn primary idd-ujk" data-iddujk>+ Új kérdés</button></div>`;
    const sajKezd = v.q.length - (v.sajatDb || 0), si = i => i >= sajKezd ? i - sajKezd : null;
    if(!v.q.length) return fej + `<div class="card idd-ures">Ebben a témakörben még nincs kérdés. Az <b>+ Új kérdés</b> gombbal vehetsz fel egyet.${v.sajatTema ? ' <button type="button" class="idd-szerk piros" data-iddtematorol>Témakör törlése</button>' : ''}</div>`;
    const kq = iddNorm(iddBelso.trim());
    if(iddMod === 'gyak' && kq.length < 2){
        if(!iddGy || iddGy.id !== v.id) iddUjPakli(v);
        const g = iddGy;
        if(!g.pakli.length) return fej + `<div class="card idd-gy"><div class="idd-gy-k">Minden kérdés megy ebből a témakörből.</div><p class="idd-gy-tipp">Kapcsold ki a „Csak ami még nem megy” szűrőt, ha mindet át akarod ismételni.</p></div>`;
        if(g.poz >= g.pakli.length) return fej + `<div class="card idd-gy"><div class="idd-gy-sz"><span>Kész</span><span>${g.jo}/${g.pakli.length} tudtad</span></div>
            <div class="idd-gy-k">${g.jo === g.pakli.length ? 'Hibátlan kör!' : 'Kör vége. Még egyszer?'}</div>
            <div class="idd-gy-gomb"><button type="button" class="sb-masol" data-iddujra>Új kör</button></div></div>`;
        const q = v.q[g.pakli[g.poz]];
        return fej + `<div class="card idd-gy"><div class="idd-gy-sz"><span>${g.poz + 1} / ${g.pakli.length}</span><span>${g.jo} tudtad</span></div>
            <div class="idd-gy-k">${esc(q[0])}</div>
            ${g.mutat ? `<div class="idd-v" style="padding:0"><ul>${q.slice(1).map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>
                <div class="idd-gy-gomb"><button type="button" class="sb-masol nem" data-iddgy="nem">Még nem ment</button><button type="button" class="sb-masol igen" data-iddgy="igen">✓ Tudtam</button></div>`
              : `<div class="idd-gy-gomb"><button type="button" class="sb-masol" data-iddmutat>Mutasd a választ</button></div>`}
            <p class="idd-gy-tipp">Billentyűk: szóköz = válasz, → = tudtam, ← = még nem.</p></div>`;
    }
    // Kereséskor a találatok válasza rögtön nyitva van.
    const sorok = v.q.map((q, i) => [q, i]).filter(([q]) => kq.length >= 2 ? iddIllik(q, kq) : (!iddCsakNem || !t[iddKulcs(q)]));
    if(kq.length >= 2) return fej + (sorok.length ? `<p class="sb-tipp" style="margin:0 2px 10px">${sorok.length} találat</p><div class="idd-lista">${sorok.map(([q, i]) => iddKerdesHtml(q, i, t, kq, si(i))).join('')}</div>`
        : '<div class="card idd-ures">Nincs találat ebben a témakörben.</div>');
    return fej + (sorok.length ? `<div class="idd-lista">${sorok.map(([q, i]) => iddKerdesHtml(q, i, t, '', si(i))).join('')}</div>`
        : '<div class="card idd-ures">Minden kérdés megy ebből a témakörből.</div>');
}
// IDD ↔ GST váltó a fejléc jobb szélén (csak ha mindkettő elérhető)
function vizsgaValto(akt){
    const lat = k => typeof sfLapLathato !== 'function' || sfLapLathato(k);
    if(!lat('idd') || !lat('gst')) return '';
    return `<div class="sf-seg vizsga-ful" role="tablist">${[['idd', 'IDD vizsgák'], ['gst', 'GST vizsga']].map(([k, n]) => `<button type="button" role="tab" data-vizsgaful="${k}" class="${k === akt ? 'on' : ''}" aria-selected="${k === akt}">${n}</button>`).join('')}</div>`;
}
async function renderIdd(){
    const host = document.getElementById('iddBody'); if(!host) return;
    if(!window.SF_IDD || !PRV.idd) host.innerHTML = sfVaz();
    let adat;
    try { await Promise.all([iddAdatBetolt(), prvBetolt('idd')]); adat = iddOsszes(); }
    catch(e){ host.innerHTML = '<div class="card pv-ures">Nem sikerült betölteni a vizsgakérdéseket. Ellenőrizd a netkapcsolatot, és nyisd meg újra.</div>'; return; }
    if(!prvLap('idd')) return;
    if(!PRV.idd.tud || typeof PRV.idd.tud !== 'object') PRV.idd.tud = {};
    const v = iddNyit && adat.find(x => x.id === iddNyit);
    if(iddNyit && !v) iddNyit = null;
    const ae = document.activeElement, fok = ae && ae.matches && ae.matches('[data-iddkeres],[data-iddbelso]') ? (ae.matches('[data-iddkeres]') ? '[data-iddkeres]' : '[data-iddbelso]') : null, poz = fok ? ae.selectionStart : 0;
    host.innerHTML = v ? iddReszletHtml(v) : iddListaHtml(adat);
    if(v) host.style.setProperty('--idd', v.c || '#3b6cf6'); else host.style.removeProperty('--idd');
    if(fok){ const el = host.querySelector(fok); if(el){ el.focus(); try { el.setSelectionRange(poz, poz); } catch(e){} } }
}
window.sfShowIdd = function(){ renderIdd(); };
function iddTudAllit(id, k, on){
    const tud = PRV.idd.tud, m = tud[id] || (tud[id] = {});
    if(on) m[k] = 1; else delete m[k];
    prvMent('idd');
}
document.addEventListener('input', e => {
    if(!e.target.matches) return;
    if(e.target.matches('#page-idd [data-iddkeres]')){ iddKeres = e.target.value; clearTimeout(window.__iddT); window.__iddT = setTimeout(renderIdd, 160); }
    else if(e.target.matches('#page-idd [data-iddbelso]')){ iddBelso = e.target.value; clearTimeout(window.__iddT); window.__iddT = setTimeout(renderIdd, 160); }
});
document.addEventListener('change', e => {
    if(!e.target.matches || !e.target.matches('#page-idd [data-iddcsaknem]')) return;
    iddCsakNem = e.target.checked; iddGy = null; renderIdd();
});
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('#page-idd')) return;
    const sz = e.target.closest('[data-iddszuro]'); if(sz){ iddSzuro = sz.dataset.iddszuro; store.save('sf_idd_szuro', iddSzuro); renderIdd(); return; }
    const ny = e.target.closest('[data-iddnyit]'); if(ny){ iddNyit = ny.dataset.iddnyit; iddGy = null; iddBelso = ''; renderIdd(); scrollTo(0, 0); return; }
    if(e.target.closest('[data-iddvissza]')){ iddNyit = null; iddGy = null; iddBelso = ''; renderIdd(); return; }
    const md = e.target.closest('[data-iddmod]'); if(md){ iddMod = md.dataset.iddmod; iddGy = null; if(iddMod === 'gyak') iddBelso = ''; renderIdd(); return; }
    const td = e.target.closest('[data-iddtud]');
    if(td && iddNyit){ const on = !td.classList.contains('on'); iddTudAllit(iddNyit, td.dataset.iddtud, on);
        td.classList.toggle('on', on); td.textContent = on ? '✓ Megy' : 'Megy már?'; td.closest('.idd-q').classList.toggle('tud', on);
        const v = iddOsszes().find(x => x.id === iddNyit), h = document.querySelector('#page-idd .idd-eszk .idd-hal');
        if(v && h) h.outerHTML = iddHalad(v); return; }
    if(e.target.closest('[data-iddujk]') && iddNyit){ iddKerdesModal(iddNyit, null); return; }
    const isz = e.target.closest('[data-iddszerk]'); if(isz && iddNyit){ e.preventDefault(); iddKerdesModal(iddNyit, +isz.dataset.iddszerk); return; }
    const ito = e.target.closest('[data-iddtorol]');
    if(ito && iddNyit){ e.preventDefault(); const l = iddSaj()[iddNyit] || [], x = l[+ito.dataset.iddtorol];
        if(x && confirm('Törlöd ezt a saját kérdést?\n\n' + x[0])){ l.splice(+ito.dataset.iddtorol, 1); prvMent('idd'); iddGy = null; renderIdd(); } return; }
    if(e.target.closest('[data-iddujtema]')){
        const n = (prompt('A saját témakör neve:') || '').trim(); if(!n) return;
        const id = 'saj-' + Date.now().toString(36);
        (PRV.idd.temak = PRV.idd.temak || []).push({ id, n }); prvMent('idd');
        iddNyit = id; iddGy = null; iddBelso = ''; iddMod = 'lista'; renderIdd(); scrollTo(0, 0); return; }
    if(e.target.closest('[data-iddtematorol]') && iddNyit){
        if(!confirm('Törlöd ezt az üres témakört?')) return;
        PRV.idd.temak = (PRV.idd.temak || []).filter(t => t.id !== iddNyit); prvMent('idd'); iddNyit = null; renderIdd(); return; }
    if(e.target.closest('[data-iddmutat]')){ iddGyLep('mutat'); return; }
    const gy = e.target.closest('[data-iddgy]'); if(gy){ iddGyLep(gy.dataset.iddgy); return; }
    if(e.target.closest('[data-iddujra]')){ iddGy = null; renderIdd(); return; }
});
function iddGyLep(mit){
    const g = iddGy, v = g && iddOsszes().find(x => x.id === g.id); if(!v || g.poz >= g.pakli.length) return;
    if(mit === 'mutat'){ g.mutat = true; renderIdd(); return; }
    if(!g.mutat) return;
    const k = iddKulcs(v.q[g.pakli[g.poz]]);
    if(mit === 'igen'){ g.jo++; iddTudAllit(v.id, k, true); } else iddTudAllit(v.id, k, false);
    g.poz++; g.mutat = false; renderIdd();
}
document.addEventListener('keydown', e => {
    if(!prvLap('idd') || iddMod !== 'gyak' || !iddGy || e.target.closest('input, textarea, select')) return;
    if(e.key === ' ' && !iddGy.mutat){ e.preventDefault(); iddGyLep('mutat'); }
    else if(e.key === 'ArrowRight' && iddGy.mutat){ e.preventDefault(); iddGyLep('igen'); }
    else if(e.key === 'ArrowLeft' && iddGy.mutat){ e.preventDefault(); iddGyLep('nem'); }
});

// ===== GST VIZSGA (tananyag) =====
// A Notion „GST Vizsga felkészülés” oldalai (gst-adat.js, első megnyitáskor töltődik be).
// Hogy melyik anyag „megy már”, az privat/{uid}_gst dokumentumba kerül: { kesz: { id: 1 } }.
let gstNyit = null, gstKeres = '', gstBelso = '', gstToltes = null;
function gstAdatBetolt(){
    if(window.SF_GST) return Promise.resolve(window.SF_GST);
    return gstToltes || (gstToltes = new Promise((ok, hiba) => {
        const sc = document.createElement('script'); sc.src = 'gst-adat.js?v=3';
        sc.onload = () => ok(window.SF_GST || []); sc.onerror = () => { gstToltes = null; sc.remove(); hiba(new Error('gst')); };
        document.head.appendChild(sc);
    }));
}
// Szövegrész: **félkövér** + keresési kiemelés (ékezetfüggetlen).
function gstInline(raw, q){
    return raw.split(/\*\*(.+?)\*\*/).map((d, i) => { const h = iddJelol(d, q); return i % 2 ? `<b>${h}</b>` : h; }).join('');
}
// A gst-adat.js jelöléseiből HTML (lásd a fájl fejlécét). Kereséskor a találatot tartalmazó szakaszok nyitva.
function gstRender(szoveg, q, mindNyit){
    const sorok = szoveg.replace(/^\n+|\n+$/g, '').split('\n');
    const szakaszSzam = sorok.filter(l => l.startsWith('# ')).length;
    let html = '', szakasz = null, lista = [];
    const ki = x => { if(szakasz) szakasz.b += x; else html += x; };
    const zarSzakasz = () => {
        zarListakSz();
        if(!szakasz) return;
        const nyit = mindNyit || szakaszSzam <= 5 || (q && iddNorm(szakasz.nyers).includes(q));
        html += `<details class="gst-sz" ${nyit ? 'open' : ''}><summary>${gstInline(szakasz.c, q)}</summary><div>${szakasz.b}</div></details>`;
        szakasz = null;
    };
    function zarListakSz(){ while(lista.length) ki(`</li></${lista.pop()}>`); }
    for(const sor of sorok){
        if(sor.startsWith('# ')){ zarSzakasz(); szakasz = { c: sor.slice(2), b: '', nyers: sor }; continue; }
        if(sor.trim() === '---'){ zarSzakasz(); continue; }
        if(szakasz) szakasz.nyers += '\n' + sor;
        const m = sor.match(/^( *)(-|\d+\.) (.*)$/);
        if(m){
            const szint = m[1].length >= 2 ? 2 : 1, tip = m[2] === '-' ? 'ul' : 'ol';
            if(lista.length < szint){ ki(`<${tip}><li>`); lista.push(tip); }
            else { while(lista.length > szint) ki(`</li></${lista.pop()}>`); ki('</li><li>'); }
            ki(gstInline(m[3], q)); continue;
        }
        zarListakSz();
        if(!sor.trim()) continue;
        if(sor.startsWith('## ')) ki(`<h3>${gstInline(sor.slice(3), q)}</h3>`);
        else if(sor.startsWith('> ')) ki(`<div class="gst-kiem">${gstInline(sor.slice(2), q)}</div>`);
        else if(sor.startsWith('? ')){
            const v = sor.slice(2).match(/^(.*?)\s*\(([^()]*)\)$/);
            ki(`<div class="gst-kerdes"><i>?</i><span>${gstInline(v ? v[1] : sor.slice(2), q)}${v ? `<em>${iddJelol(v[2], q)}</em>` : ''}</span></div>`);
        }
        else if(sor.startsWith('!')) ki(`<img src="${esc(sor.slice(1))}" alt="" loading="lazy">`);
        else ki(`<p>${gstInline(sor, q)}</p>`);
    }
    zarSzakasz(); zarListakSz();
    return html;
}
const gstSorok = v => v.t.split('\n').filter(l => l.trim() && l.trim() !== '---' && !l.startsWith('!'));
const gstTiszta = l => l.replace(/^( *)(#+ |> |\? |- |\d+\. )/, '').replace(/\*\*/g, '');
function gstListaHtml(adat){
    const kesz = (PRV.gst && PRV.gst.kesz) || {}, q = iddNorm(gstKeres.trim());
    let tartalom;
    if(q.length >= 2){
        const tal = [];
        adat.forEach(v => gstSorok(v).forEach(l => { const t = gstTiszta(l); if(iddNorm(t).includes(q)) tal.push([v, t]); }));
        tartalom = tal.length ? `<p class="sb-tipp" style="margin:0 2px 10px">${tal.length} találat</p><div class="idd-lista">${tal.slice(0, 100).map(([v, t]) => `<div class="card idd-talalat" style="${iddSzin(v)}"><span class="csik"></span><div class="belso">
            <button type="button" class="hol" data-gstnyit="${esc(v.id)}">${esc(v.n)} ›</button><span class="k" style="font-weight:600">${iddJelol(t, q)}</span></div></div>`).join('')}</div>`
            : `<div class="card idd-ures">Nincs találat erre: „${esc(gstKeres.trim())}”.</div>`;
    } else {
        tartalom = `<div class="idd-racs">${adat.map(v => `<button type="button" class="card idd-k" style="${iddSzin(v)}" data-gstnyit="${esc(v.id)}">
            ${iddBorito(v, 'idd-bor')}${kesz[v.id] ? '<span class="gst-jel">✓ Megy</span>' : ''}<div class="idd-k-test"><b>${esc(v.n)}</b></div></button>`).join('')}</div>`;
    }
    const db = adat.filter(v => kesz[v.id]).length;
    return sfLapFej('GST vizsga', `Tananyag és beszélgetés-forgatókönyvek · ${adat.length} anyag · ${db} már megy`, vizsgaValto('gst')) + gstPdfKartyak() + `
        <div class="idd-szur"><label class="idd-kereso">${IDD_KERESO_IKON}<input type="search" class="sb-in" data-gstkeres placeholder="Keresés a teljes GST tananyagban…" value="${esc(gstKeres)}" autocomplete="off"></label></div>${tartalom}`;
}
function gstReszletHtml(v){
    const on = !!((PRV.gst && PRV.gst.kesz) || {})[v.id], q = iddNorm(gstBelso.trim());
    const qq = q.length >= 2 ? q : '';
    const db = qq ? gstSorok(v).filter(l => iddNorm(gstTiszta(l)).includes(qq)).length : 0;
    return `<button type="button" class="idd-vissza" data-gstvissza>← GST tananyag</button>${iddBorito(v, 'idd-hos')}
        <div class="idd-reszlet-fej"><button type="button" class="gst-kesz ${on ? 'on' : ''}" data-gstkesz>${on ? '✓ Megy' : 'Megy már?'}</button></div>
        <div class="idd-eszk"><label class="idd-kereso">${IDD_KERESO_IKON}<input type="search" class="sb-in" data-gstbelso placeholder="Keresés ebben az anyagban…" value="${esc(gstBelso)}" autocomplete="off"></label>
        ${qq ? `<span class="sb-tipp" style="margin:0">${db} találat</span>` : ''}</div>
        <div class="card gst-tart">${gstRender(v.t, qq, false)}</div>`;
}
async function renderGst(){
    const host = document.getElementById('gstBody'); if(!host) return;
    if(!window.SF_GST || !PRV.gst) host.innerHTML = sfVaz();
    let adat;
    try { [adat] = await Promise.all([gstAdatBetolt(), prvBetolt('gst'), gstPdfMetaBetolt()]); }
    catch(e){ host.innerHTML = '<div class="card pv-ures">Nem sikerült betölteni a GST tananyagot. Ellenőrizd a netkapcsolatot, és nyisd meg újra.</div>'; return; }
    if(!prvLap('gst')) return;
    if(!PRV.gst.kesz || typeof PRV.gst.kesz !== 'object') PRV.gst.kesz = {};
    const v = gstNyit && adat.find(x => x.id === gstNyit); if(gstNyit && !v) gstNyit = null;
    const ae = document.activeElement, fok = ae && ae.matches && ae.matches('[data-gstkeres],[data-gstbelso]') ? (ae.matches('[data-gstkeres]') ? '[data-gstkeres]' : '[data-gstbelso]') : null, poz = fok ? ae.selectionStart : 0;
    host.innerHTML = v ? gstReszletHtml(v) : gstListaHtml(adat);
    if(v) host.style.setProperty('--idd', v.c || '#3b6cf6'); else host.style.removeProperty('--idd');
    if(fok){ const el = host.querySelector(fok); if(el){ el.focus(); try { el.setSelectionRange(poz, poz); } catch(e){} } }
}
window.sfShowGst = function(){ renderGst(); };
// Másik oldalról (pl. a Tudástár oszlopfejlécéből) egy adott anyag megnyitása.
window.sfGstMegnyit = function(id){ gstNyit = id; gstBelso = ''; const a = document.querySelector('.nav a[data-page="gst"]'); if(a) a.click(); else renderGst(); };
document.addEventListener('input', e => {
    if(!e.target.matches) return;
    if(e.target.matches('#page-gst [data-gstkeres]')){ gstKeres = e.target.value; clearTimeout(window.__gstT); window.__gstT = setTimeout(renderGst, 160); }
    else if(e.target.matches('#page-gst [data-gstbelso]')){ gstBelso = e.target.value; clearTimeout(window.__gstT); window.__gstT = setTimeout(renderGst, 160); }
});
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('#page-gst')) return;
    const ny = e.target.closest('[data-gstnyit]');
    if(ny){ gstNyit = ny.dataset.gstnyit; gstBelso = gstKeres.trim().length >= 2 ? gstKeres.trim() : ''; renderGst(); scrollTo(0, 0); return; }
    if(e.target.closest('[data-gstvissza]')){ gstNyit = null; gstBelso = ''; renderGst(); return; }
    const k = e.target.closest('[data-gstkesz]');
    if(k && gstNyit){ const m = PRV.gst.kesz, on = !m[gstNyit]; if(on) m[gstNyit] = 1; else delete m[gstNyit]; prvMent('gst');
        k.classList.toggle('on', on); k.textContent = on ? '✓ Megy' : 'Megy már?'; }
});

// ===== GST – PDF-anyagok (pl. LD mappa) védett tárolással és lapozható nézővel =====
// A PDF nem a (nyilvános) weboldal része: darabolva a Firestore config gyűjteményébe kerül
// (config/gst_pdfek = lista, config/gstpdf_{id}_{n} = ~900 kB-os base64 darabok). A config-ot minden
// bejelentkezett munkatárs olvassa, írni csak az admin tudja (firestore.rules). A letöltött PDF a
// böngésző gyorsítótárában (Cache Storage) marad, így másodszorra már azonnal nyílik.
let gstPdfek = null, gstPdfToltve = 0;
const GST_PDF_DARAB = 675000;   // bájt / darab → 900 000 base64 karakter
async function gstPdfMetaBetolt(eroltet){
    if(!eroltet && gstPdfek && Date.now() - gstPdfToltve < 300000) return gstPdfek;
    try { const d = typeof window.sfGetConfigDoc === 'function' ? await window.sfGetConfigDoc('gst_pdfek') : null; gstPdfek = (d && Array.isArray(d.l)) ? d.l : []; }
    catch(e){ console.warn('GST PDF-lista:', e); gstPdfek = gstPdfek || []; }
    gstPdfToltve = Date.now(); return gstPdfek;
}
const gstPdfMeret = b => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.round(b / 1024) + ' kB';
function gstPdfKartyak(){
    const l = gstPdfek || [], admin = !!window.sfIsAdmin;
    if(!l.length && !admin) return '';
    const hol = id => { const n = +localStorage.getItem('sf_gstpdf_lap_' + id) || 0; return n > 1 ? ` · itt tartasz: ${n}. oldal` : ''; };
    return `<div class="gst-pdfek">${l.map(x => `<div class="card gst-pdf">
            <span class="gst-pdf-ik">PDF</span><div class="gst-pdf-t"><b>${esc(x.nev)}</b><small>${x.oldal || '?'} oldal · ${gstPdfMeret(x.meret || 0)}${hol(x.id)}</small></div>
            <button type="button" class="btn primary" data-gstpdf="${esc(x.id)}">Megnyitás</button>
            ${admin ? `<button type="button" class="btn" data-gstpdftorol="${esc(x.id)}" title="Törlés (csak admin)">Törlés</button>` : ''}</div>`).join('')}
        ${admin ? `<label class="card gst-pdf gst-pdf-uj"><span class="gst-pdf-ik">+</span><div class="gst-pdf-t"><b>PDF feltöltése a GST anyagokhoz</b><small>csak admin · a munkatársak bejelentkezve, a beépített nézőben lapozhatják – nyilvánosan nem érhető el</small></div><input type="file" accept="application/pdf,.pdf" data-gstpdffel hidden></label>` : ''}</div>`;
}
function gstToltoAblak(cim){
    const o = document.createElement('div'); o.className = 'modal-overlay tv-tolt';
    o.innerHTML = `<div class="tv-tolt-d"><div class="tv-spin"></div><b>${cim}</b><span class="tv-tolt-sz">Előkészítés</span><div class="tv-tolt-sav"><i></i></div></div>`;
    document.body.appendChild(o);
    return { ir: (t, p) => { const sz = o.querySelector('.tv-tolt-sz'); if(sz) sz.textContent = t; const b = o.querySelector('.tv-tolt-sav i'); if(b && p != null) b.style.width = Math.round(p) + '%'; }, zar: () => o.remove() };
}
const gstB64 = blob => new Promise((ok, hiba) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => hiba(r.error); r.readAsDataURL(blob); });
async function gstPdfFeltolt(fajl){
    if(!window.sfIsAdmin || typeof window.sfSaveConfigDoc !== 'function') return alert('A feltöltéshez admin jogosultság és bejelentkezés kell.');
    if(!/pdf$/i.test(fajl.type) && !/\.pdf$/i.test(fajl.name)) return alert('Csak PDF tölthető fel.');
    const nev = prompt('Milyen néven jelenjen meg a munkatársaknak?', fajl.name.replace(/\.pdf$/i, '').replace(/^[0-9a-f]{8}-/, '').replace(/_/g, ' '));
    if(nev === null) return;
    const t = gstToltoAblak('PDF feltöltése…');
    try {
        const id = Date.now().toString(36), db = Math.ceil(fajl.size / GST_PDF_DARAB);
        let oldal = 0;
        try { const pdfjs = await regPdfJs(); oldal = (await pdfjs.getDocument({ data: new Uint8Array(await fajl.arrayBuffer()) }).promise).numPages; } catch(e){}
        for(let n = 0; n < db; n++){
            t.ir(`${n + 1} / ${db} rész feltöltése`, n / db * 100);
            await window.sfSaveConfigDoc(`gstpdf_${id}_${n}`, { d: await gstB64(fajl.slice(n * GST_PDF_DARAB, (n + 1) * GST_PDF_DARAB)) });
        }
        const l = (await gstPdfMetaBetolt(true)).concat([{ id, nev: (nev || fajl.name).trim(), db, meret: fajl.size, oldal, ido: Date.now() }]);
        await window.sfSaveConfigDoc('gst_pdfek', { l });
        gstPdfek = l; renderGst();
    } catch(e){ alert('Nem sikerült feltölteni: ' + (e.message || e)); }
    finally { t.zar(); }
}
async function gstPdfTorol(id){
    const x = (gstPdfek || []).find(y => y.id === id); if(!x || !confirm(`Törlöd a(z) „${x.nev}” anyagot a GST anyagok közül?`)) return;
    try { const l = (await gstPdfMetaBetolt(true)).filter(y => y.id !== id); await window.sfSaveConfigDoc('gst_pdfek', { l });
        for(let n = 0; n < (x.db || 0); n++) await window.sfSaveConfigDoc(`gstpdf_${id}_${n}`, { d: '' });   // a darabok kiürítése
        try { const c = await caches.open('sf-gstpdf'); await c.delete('/gstpdf/' + id); } catch(e){}
        gstPdfek = l; renderGst(); } catch(e){ alert('Nem sikerült törölni: ' + (e.message || e)); }
}
// a PDF bájtjai: először a böngésző gyorsítótárából, különben a darabokból összerakva
async function gstPdfBajtok(x, ir){
    const kulcs = '/gstpdf/' + x.id;
    try { const c = await caches.open('sf-gstpdf'), m = await c.match(kulcs); if(m) return new Uint8Array(await m.arrayBuffer()); } catch(e){}
    const reszek = [];
    for(let n = 0; n < x.db; n++){
        ir(`Letöltés… ${n + 1} / ${x.db}`, n / x.db * 100);
        const d = await window.sfGetConfigDoc(`gstpdf_${x.id}_${n}`); if(!d || !d.d) throw new Error('hiányzó rész (' + (n + 1) + ')');
        const bin = atob(d.d), u = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); reszek.push(u);
    }
    const ossz = new Uint8Array(reszek.reduce((a, u) => a + u.length, 0)); let p = 0; reszek.forEach(u => { ossz.set(u, p); p += u.length; });
    try { const c = await caches.open('sf-gstpdf'); await c.put(kulcs, new Response(ossz.slice(), { headers: { 'Content-Type': 'application/pdf' } })); } catch(e){}
    return ossz;
}
async function gstPdfNezo(id){
    const x = (gstPdfek || []).find(y => y.id === id); if(!x) return;
    const t = gstToltoAblak(x.nev);
    let pdf;
    try { const pdfjs = await regPdfJs(), b = await gstPdfBajtok(x, t.ir); t.ir('Megnyitás…', 100); pdf = await pdfjs.getDocument({ data: b }).promise; }
    catch(e){ t.zar(); alert('Nem sikerült megnyitni: ' + (e.message || e)); return; }
    t.zar();
    const ov = document.createElement('div'); ov.className = 'modal-overlay tv-pdf-ov gst-nezo';
    ov.innerHTML = `<div class="tv-pdf-d" role="dialog" aria-modal="true"><div class="tv-pdf-f"><b>${esc(x.nev)}</b>
        <span class="gst-nz-lap"><button type="button" class="btn" data-nz="-1" title="Előző oldal">‹</button><input type="number" min="1" max="${pdf.numPages}" value="1" data-nzlap aria-label="Oldal"><em>/ ${pdf.numPages}</em><button type="button" class="btn" data-nz="1" title="Következő oldal">›</button></span>
        <span class="gst-nz-zoom"><button type="button" class="btn" data-nzz="-1" title="Kicsinyítés">−</button><button type="button" class="btn" data-nzz="1" title="Nagyítás">+</button></span>
        <button type="button" class="tv-pdf-x" data-nzzar title="Bezárás">✕</button></div><div class="tv-pdf-lapok gst-nz-lapok"></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('ugy-m-nyitva');
    const host = ov.querySelector('.gst-nz-lapok'), lapIn = ov.querySelector('[data-nzlap]');
    let zoom = +localStorage.getItem('sf_gstpdf_zoom') || 1;
    const v0 = (await pdf.getPage(1)).getViewport({ scale: 1 });
    const szel = () => Math.min(host.clientWidth - 24, 900) * zoom;
    const keszek = new Map();
    const rajzol = async (n, div) => {
        if(keszek.get(n) === zoom) return; keszek.set(n, zoom);
        const page = await pdf.getPage(n), w = szel(), vp = page.getViewport({ scale: w / page.getViewport({ scale: 1 }).width * Math.min(devicePixelRatio || 1, 2) });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; cv.style.width = w + 'px';
        await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        if(keszek.get(n) !== zoom) return;
        div.querySelector('.gst-nz-v').replaceChildren(cv);
    };
    const epit = () => {
        keszek.clear(); const w = szel(), h = w * v0.height / v0.width;
        host.innerHTML = Array.from({ length: pdf.numPages }, (_, i) => `<div class="tv-pdf-lap" data-n="${i + 1}"><div class="gst-nz-v" style="width:${w}px;height:${h}px"></div><span>${i + 1} / ${pdf.numPages}</span></div>`).join('');
        host.querySelectorAll('.tv-pdf-lap').forEach(d => io.observe(d));
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting) rajzol(+e.target.dataset.n, e.target); }), { root: host, rootMargin: '600px 0px' });
    let aktLap = 1;
    const ugrik = (n, sima) => { n = Math.max(1, Math.min(pdf.numPages, n)); const d = host.querySelector(`[data-n="${n}"]`); if(d) host.scrollTo({ top: d.offsetTop - 8, behavior: sima ? 'smooth' : 'auto' }); };
    host.addEventListener('scroll', () => { const k = host.scrollTop + host.clientHeight / 3; let n = 1;
        for(const d of host.children){ if(d.offsetTop <= k) n = +d.dataset.n; else break; }
        if(n !== aktLap){ aktLap = n; lapIn.value = n; localStorage.setItem('sf_gstpdf_lap_' + x.id, n); } }, { passive: true });
    epit();
    const mentett = +localStorage.getItem('sf_gstpdf_lap_' + x.id) || 1; if(mentett > 1) requestAnimationFrame(() => ugrik(mentett));
    const zar = () => { io.disconnect(); ov.remove(); document.body.classList.remove('ugy-m-nyitva'); document.removeEventListener('keydown', bill); pdf.destroy(); if(document.querySelector('#page-gst:not([hidden])')) renderGst(); };
    const bill = e => { if(e.target.matches && e.target.matches('input')) return; if(e.key === 'Escape') zar(); else if(e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); ugrik(aktLap + 1, true); } else if(e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); ugrik(aktLap - 1, true); } };
    document.addEventListener('keydown', bill);
    ov.addEventListener('click', e => {
        if(e.target.closest('[data-nzzar]')) return zar();
        const b = e.target.closest('[data-nz]'); if(b) return ugrik(aktLap + +b.dataset.nz, true);
        const z = e.target.closest('[data-nzz]'); if(z){ const most = aktLap; zoom = Math.max(.5, Math.min(2.5, Math.round((zoom + +z.dataset.nzz * .25) * 100) / 100)); localStorage.setItem('sf_gstpdf_zoom', zoom); epit(); requestAnimationFrame(() => ugrik(most)); }
    });
    lapIn.addEventListener('change', () => ugrik(+lapIn.value || 1));
}
document.addEventListener('click', e => {
    if(!e.target.closest) return;
    const b = e.target.closest('[data-gstpdf]'); if(b){ gstPdfNezo(b.dataset.gstpdf); return; }
    const t = e.target.closest('[data-gstpdftorol]'); if(t){ gstPdfTorol(t.dataset.gstpdftorol); }
});
document.addEventListener('change', e => { const t = e.target; if(t.matches && t.matches('input[data-gstpdffel]')){ const f = t.files && t.files[0]; t.value = ''; if(f) gstPdfFeltolt(f); } });
