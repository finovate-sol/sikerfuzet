// Sikerfüzet – 10 perces és 2 órás füzet, elemzőfüzet, elemzés-találkozó, ügyletek
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===== ÜGYFÉL NYILVÁNTARTÓ =====
let regSearch = '';
let regFilters = [];
const REG_FIELDS = [
    {key:'name', label:'Név', type:'text'},
    {key:'ownerName', label:'Kezelő', type:'text'},
    {key:'munkatars', label:'Munkatárs', type:'text'},
    {key:'ajanlo', label:'Ajánló személy', type:'text'},
    {key:'phone', label:'Telefonszám', type:'text'},
    {key:'lakhely', label:'Település', type:'text'},
    {key:'status', label:'Státusz', type:'status'},
    {key:'tp', label:'TP', type:'bool'},
    {key:'mt', label:'MT', type:'bool'},
    {key:'elemzes', label:'Elemzés', type:'bool'},
    {key:'portal', label:'Portálon fent', type:'bool'},
    {key:'tanacsadas', label:'Tanácsadás', type:'bool'},
    {key:'ajanlasok', label:'Adott ajánlás', type:'text'},
    {key:'tags', label:'Címke', type:'tag'},
    {key:'tervHo', label:'Tervezett hónap', type:'ho'},
];
const REG_STATUS = [
    ['Folyamatban', ['Új','Telefonra Vár','Elemzés','Tanácsadás','Szerviz']],
    ['Lezárt', ['Lezárt – Ügyfél','Lezárt – Nem ügyfél','Inaktív']],
    // Az archivált sor nem vész el, csak kikerül a listából – a Szűrők panel
    // "Archivált" kapcsolójával bármikor visszahozható.
    ['Archív', ['Archív']],
];
const REG_STATUS_COLOR = {
    'Új':'gray', 'Telefonra Vár':'green',
    'Elemzés':'amber', 'Tanácsadás':'purple', 'Szerviz':'blue',
    'Lezárt – Ügyfél':'teal', 'Lezárt – Nem ügyfél':'red', 'Inaktív':'gray',
    'Archív':'slate'
};
// Régi (2026-09 előtti) státuszértékek. A sima "Lezárt"-ból nem derül ki, lett-e
// ügyfél, ezért kiment a listából – a meglévő adatot a beszélgetés szerint
// ügyfélnek vesszük. A normalizálás betöltéskor fut, így a következő mentéssel
// magától átíródik; ez a tábla csak az átállás idejére kell.
// Az „Időpont egyeztetve” kikerült (2026-10): az ilyen ügyfelek az Elemzésbe kerülnek.
const REG_STATUS_LEGACY = { 'Elemzés folyamatban':'Elemzés', 'Lezárt':'Lezárt – Ügyfél', 'Időpont egyeztetve':'Elemzés' };
function regStatusNorm(s){ const v = String(s||''); return REG_STATUS_LEGACY[v] || v; }
const regIsClosed = s => String(s||'').indexOf('Lezárt') === 0;
const REG_ARCHIVE = 'Archív';
const regIsArchived = s => regStatusNorm(s) === REG_ARCHIVE;
// Az archivált sorok alapból nem látszanak. Ez nem néma elrejtés: a Szűrők
// panelen ott a kapcsoló (a tölcsér melletti szám is jelzi, ha be van
// kapcsolva), és az Archív státuszszűrőre kattintva is előjönnek.
let regShowArchived = false;
// Ügyféllé zárás időpontja. Ebből számolja a Havi terv a "Lezárt ÜF" sort –
// enélkül nem tudnánk, melyik hétre esett a lezárás. Csak az "Ügyfél" ágat
// bélyegezzük: a "Nem ügyfél" nem számít teljesítménynek.
// Lezárás-napló (r.lezarasok): minden „Lezárt – Ügyfél”-be zárás egy bejegyzés { d, honnan, szTol?, es? }.
// Az utolsó, még lezárt bejegyzés egysége az Egység mező élő értéke; visszanyitáskor (pl. Szervizre)
// befagy (es), így a következő kötés nyugodtan felülírhatja az Egység mezőt. A Szervizre nyitás ideje
// (szervizTol → szTol) a „Szerviz után 0 ES, de legalább 2 ajánlás” szabályhoz kell (Havi terv).
function regLezNaplo(r){ return Array.isArray(r.lezarasok) ? r.lezarasok.slice() : (r.lezartAt && regStatusNorm(r.status) === 'Lezárt – Ügyfél' ? [{ d: r.lezartAt, honnan: '' }] : []); }
function regSetStatus(r, val){
    if(!r) return;
    const was = regStatusNorm(r.status), most = new Date().toISOString();
    r.status = val;
    if(val === 'Lezárt – Ügyfél'){
        if(was !== 'Lezárt – Ügyfél'){
            const n = regLezNaplo(r);
            // a terv pillanatképe (tervezett hónap + EH) – a tényleges egység később felülírja az Egység mezőt,
            // ezért itt mentjük el; terv nélküli lezárásnál nincs (az nem számít bele a terv–tény eltérésbe)
            const tervES = parseFloat(String(r.egyseg || '').replace(',', '.'));
            const terv = regTervHoOk(r.tervHo) && tervES > 0 ? { tervHo: r.tervHo, tervES } : {};
            n.push(Object.assign({ d: most, honnan: was || '' }, terv, was === 'Szerviz' && r.szervizTol ? { szTol: r.szervizTol } : {}));
            r.lezarasok = n; delete r.szervizTol; r.lezartAt = most;
        } else if(!r.lezartAt) r.lezartAt = most;
    } else if(was === 'Lezárt – Ügyfél'){
        const n = regLezNaplo(r), u = n[n.length - 1];
        if(u && u.es == null) u.es = parseFloat(String(r.egyseg || '').replace(',', '.')) || 0;
        r.lezarasok = n; r.lezartAt = '';
    }
    if(val === 'Szerviz' && regIsClosed(was)) r.szervizTol = most;
}
function regStatusSelect(i, val, locked){
    const cls = REG_STATUS_COLOR[val] ? ' status-'+REG_STATUS_COLOR[val] : '';
    let opts = `<option value="">—</option>`;
    REG_STATUS.forEach(([g,items])=>{ opts += `<optgroup label="${g}">`+items.map(s=>`<option value="${esc(s)}"${val===s?' selected':''}>${esc(s)}</option>`).join('')+`</optgroup>`; });
    // Ismeretlen (régi vagy kézzel írt) érték se vesszen el a legördülőből.
    if(val && !REG_STATUS.some(([,items]) => items.includes(val)))
        opts += `<option value="${esc(val)}" selected>${esc(val)}</option>`;
    return `<select class="status-sel${cls}" data-ri="${i}" data-rf="status"${locked?' disabled':''}>${opts}</select>`;
}
// ===== SZŰRŐK =====
// A leggyakoribb szűrők (státusz, jelölők) egy kattintással kapcsolhatók a
// panelen; a szabad szöveges mezők maradnak a mező+érték építőben.
const REG_QUICK_FLAGS = ['tp','elemzes','portal','tanacsadas'];
const REG_FUNNEL_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 3H2l8 9.5V19l4 2v-8.5L22 3z"/></svg>';
const regFieldOf = key => REG_FIELDS.find(x => x.key === key);
let regChipsOpen = false;
// A "Mező" sor élő szűrő: gépelés közben azonnal szűkíti a listát, nem kell
// a "+ Hozzáad". Az csak rögzíti chipként, hogy egy másik mezőre is lehessen.
let regLive = { field: 'name', value: '' };
// A 10 perces füzet szűrői, keresése és az összecsukott csoportok megmaradnak (böngészőnként).
const REG_ALLAPOT_KEY = 'sf_reg_allapot';
(() => { const a = store.load(REG_ALLAPOT_KEY, null); if(!a || typeof a !== 'object') return;
    if(Array.isArray(a.f)) regFilters = a.f.filter(x => x && x.field && !x.live);
    if(typeof a.s === 'string') regSearch = a.s;
    if(a.l && typeof a.l === 'object'){ regLive.field = a.l.field || 'name'; regLive.value = a.l.value || ''; }
    regShowArchived = !!a.a; })();
const regAllapotMent = () => { try { store.save(REG_ALLAPOT_KEY, { f: regFilters, s: regSearch, l: regLive, a: regShowArchived, g: regGroupClosed }); } catch(e){} };
// A ténylegesen érvényes feltételek: a rögzített chipek + az éppen gépelt.
function regActiveFilters(){
    const v = (regLive.value || '').trim();
    return v ? regFilters.concat([{ field: regLive.field, value: v, live: true }]) : regFilters;
}
function regFilterIdx(field, value){
    return regFilters.findIndex(f => f.field === field && String(f.value) === String(value));
}
// Ugyanarra a chipre kattintva le is vehető a szűrő – nem ragadhat be egy
// véletlenül bekapcsolt feltétel.
function regFilterToggle(field, value){
    const i = regFilterIdx(field, value);
    if(i >= 0) regFilters.splice(i, 1); else regFilters.push({ field, value });
    renderRegFilters(); renderRegistry();
}
function regFilterClearAll(){
    regFilters = []; regSearch = ''; regLive.value = ''; regShowArchived = false;
    const s = document.getElementById('regSearch'); if(s) s.value = '';
    renderRegFilters(); renderRegistry();
}
// Emberi olvasatú chipfelirat.
function regFilterLabel(f){
    const fld = regFieldOf(f.field);
    if(!fld) return `${f.field}: ${f.value}`;
    if(fld.type === 'status') return `Státusz: ${f.value}`;
    if(fld.type === 'bool') return (f.value === true || f.value === 'true') ? fld.label : `${fld.label}: nem`;
    if(fld.type === 'ho') return `${fld.label}: ${f.value === 'nincs' ? 'nincs tervezve' : regTervHoNev(f.value)}`;
    return `${fld.label}: ${f.value}`;
}
// Az aktív szűrők sávja: a panelen kívül, mindig látható, egy gombbal üríthető.
function renderRegActive(){
    const host = document.getElementById('regActive'); if(!host) return;
    const q = (regSearch || '').trim();
    const live = (regLive.value || '').trim();
    host.hidden = !regFilters.length && !q && !live;
    if(host.hidden){ host.innerHTML = ''; return; }
    const chips = regFilters.map((f,i)=>`<span class="filter-chip">${esc(regFilterLabel(f))}<button data-fdel="${i}" title="Szűrő törlése">×</button></span>`).join('');
    const liveChip = live ? `<span class="filter-chip">${esc(regFilterLabel({field:regLive.field, value:live}))}<button data-fldel="1" title="Szűrő törlése">×</button></span>` : '';
    const qChip = q ? `<span class="filter-chip">Keresés: <b>${esc(q)}</b><button data-fqdel="1" title="Keresés törlése">×</button></span>` : '';
    host.innerHTML = `<span class="lbl">${REG_FUNNEL_IC}Aktív szűrő</span>${chips}${liveChip}${qChip}<button class="clr" data-fclear="1">Mindet törlöm</button>`;
    const ld = host.querySelector('[data-fldel]');
    if(ld) ld.addEventListener('click', ()=>{ regLive.value = ''; renderRegFilters(); renderRegistry(); });
    host.querySelectorAll('[data-fdel]').forEach(b => b.addEventListener('click', ()=>{
        regFilters.splice(+b.dataset.fdel, 1); renderRegFilters(); renderRegistry();
    }));
    const qd = host.querySelector('[data-fqdel]');
    if(qd) qd.addEventListener('click', ()=>{
        regSearch = ''; const se = document.getElementById('regSearch'); if(se) se.value = '';
        renderRegFilters(); renderRegistry();
    });
    const cl = host.querySelector('[data-fclear]');
    if(cl) cl.addEventListener('click', regFilterClearAll);
}
const REG_MOB_SEL = [['regGroupSel', 'Csoportosítás'], ['regRendSel', 'Rendezés']];
let regMobSelek = null;
function regMobSelAthelyez(bar){
    const tools = document.querySelector('#page-ugyfelek .reg-tools');
    if(!bar || !tools) return;
    if(!regMobSelek) regMobSelek = REG_MOB_SEL.map(([id, n]) => { const s = document.getElementById(id); return s ? [s.closest('label'), n] : null; }).filter(Boolean);
    if(matchMedia('(max-width:760px)').matches){
        const hova = bar.querySelector('.sf-szp-b') || bar;
        regMobSelek.forEach(([l, n]) => { const sor = document.createElement('div'); sor.className = 'reg-fp-sor reg-fp-mob sf-szb'; sor.innerHTML = `<b>${n}</b>`; sor.appendChild(l); hova.appendChild(sor); });
    } else regMobSelek.forEach(([l]) => { if(!tools.contains(l)) tools.insertBefore(l, tools.querySelector('[data-oszlvalaszt]')); });
}
function renderRegFilters(){
    renderRegActive();
    // A bekapcsolt archív-nézet is eltérés az alapállapottól, ezért beleszámít
    // a tölcsér melletti számba – különben csendben más listát látnánk.
    const nActive = regActiveFilters().length + (regShowArchived ? 1 : 0);
    const cntEl = document.getElementById('regFCount');
    if(cntEl){ if(nActive){ cntEl.textContent = nActive; cntEl.hidden = false; } else cntEl.hidden = true; }
    const panel = document.getElementById('regFilterPanel');
    if(panel) panel.hidden = !regChipsOpen;
    // A tölcsér gomb akkor is kiemelt, ha a panel be van csukva, de szűr a lista.
    const tgl = document.getElementById('regFToggle');
    if(tgl) tgl.classList.toggle('on', regChipsOpen || nActive > 0);
    const bar = document.getElementById('regFilterBar'); if(!bar) return;
    // Kompakt panel lenyíló mezőkkel: mezőnként egy érték választható („Mind” = nincs szűrés).
    // Ha egy mezőre több feltétel is áll (régebbi chipekből), azt „N kiválasztva” jelzi; az aktív sávban törölhetők.
    const archTotal = registry.filter(r => !r.mt && regIsArchived(r.status)).length;
    const valaszt = (field, opts) => { const akt = regFilters.filter(f => f.field === field);
        return `<option value="">Mind</option>${akt.length > 1 ? `<option value="__tobb" selected disabled>${akt.length} kiválasztva</option>` : ''}`
            + opts.map(([v, l]) => `<option value="${esc(v)}"${akt.length === 1 && String(akt[0].value) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join(''); };
    const statusOpts = REG_STATUS.map(([g, items]) => `<optgroup label="${esc(g)}">` + items.map(st => `<option value="${esc(st)}"${regFilters.filter(f => f.field === 'status').length === 1 && regFilterIdx('status', st) >= 0 ? ' selected' : ''}>${esc(st)}</option>`).join('') + '</optgroup>').join('');
    const stDb = regFilters.filter(f => f.field === 'status').length;
    const hoDb = new Map(); let nincsDb = 0;
    registry.forEach(r => { if(r.mt || regIsArchived(r.status)) return; if(regTervHoOk(r.tervHo)) hoDb.set(r.tervHo, (hoDb.get(r.tervHo) || 0) + 1); else nincsDb++; });
    const hoOpts = [...hoDb.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([h, db]) => [h, `${regTervHoNev(h)} (${db})`]).concat(hoDb.size ? [['nincs', `Nincs tervezve (${nincsDb})`]] : []);
    const cimkek = regCimkek(false);
    const flagAkt = REG_QUICK_FLAGS.filter(k => regFilterIdx(k, 'true') >= 0);
    const textFields = REG_FIELDS.filter(f => f.type === 'text');
    if(!textFields.some(f => f.key === regLive.field)) regLive.field = textFields[0].key;
    const textOpts = textFields.map(f => `<option value="${f.key}"${f.key===regLive.field?' selected':''}>${f.label}</option>`).join('');
    // A Célok szűrőjének mintájára: szakaszonként chipek (egy mezőn belül több is választható – VAGY kapcsolat)
    const ch = (field, v, n, szin) => `<button type="button" class="sf-szch${regFilterIdx(field, v) >= 0 ? ' on' : ''}" data-fch="${esc(field)}" data-v="${esc(v)}">${szin ? `<i style="background:${szin}"></i>` : ''}${esc(n)}</button>`;
    const mind = (fields, n) => `<button type="button" class="sf-szch${regFilters.some(f => fields.includes(f.field)) ? '' : ' on'}" data-fmind="${fields.join(',')}">${n}</button>`;
    const blokk = (cim, belso) => `<div class="sf-szb"><b>${cim}</b><div class="sf-szchs">${belso}</div></div>`;
    const latott = regMatched().length;
    bar.innerHTML = `<div class="sf-szp-f"><b>Szűrő</b>${nActive ? '<button type="button" class="sf-szp-tor" data-fclear2>Szűrők törlése</button>' : ''}<button type="button" class="sf-szp-x" data-fzar aria-label="Bezárás">×</button></div>
        <div class="sf-szp-b">
        ${REG_STATUS.map(([g, items]) => blokk('Státusz · ' + esc(g),(g === REG_STATUS[0][0] ? mind(['status'], 'Mind') : '') + items.map(st => ch('status', st, st)).join(''))).join('')}
        ${hoOpts.length ? blokk('Tervezett hónap', mind(['tervHo'], 'Mind') + hoOpts.map(([v, l]) => ch('tervHo', v, l)).join('')) : ''}
        ${cimkek.length ? blokk('Címke', mind(['tags'], 'Mind') + cimkek.map(([t, db]) => ch('tags', t, `#${t} (${db})`, regTagSzin(t))).join('')) : ''}
        ${blokk('Jelölő', mind(REG_QUICK_FLAGS, 'Mind') + REG_QUICK_FLAGS.map(k => { const fld = regFieldOf(k); return ch(k, 'true', fld ? fld.label : k); }).join(''))}
        <div class="sf-szb"><b>Mező</b><div class="sf-szket reg-fp-mezo"><select id="regFField">${textOpts}</select>
            <input id="regFVal" type="text" placeholder="gépelj…" value="${esc(regLive.value)}" autocomplete="off">
            <button type="button" class="btn" id="regFAdd" title="Rögzíti, hogy egy másik mezőre is szűrhess">+</button></div></div>
        ${blokk('Egyéb', `<button type="button" class="sf-szch${regShowArchived ? ' on' : ''}" data-farch>Archiváltak is${archTotal ? ` (${archTotal})` : ''}</button>`)}
        </div>
        <div class="sf-szp-l"><button type="button" class="btn primary" data-fzar>${latott} ügyfél mutatása</button></div>`;
    bar.querySelectorAll('[data-fch]').forEach(b => b.addEventListener('click', () => regFilterToggle(b.dataset.fch, b.dataset.v)));
    bar.querySelectorAll('[data-fmind]').forEach(b => b.addEventListener('click', () => { const l = b.dataset.fmind.split(','); regFilters = regFilters.filter(f => !l.includes(f.field)); renderRegFilters(); renderRegistry(); }));
    bar.querySelectorAll('[data-fzar]').forEach(b => b.addEventListener('click', () => { regChipsOpen = false; renderRegFilters(); }));
    bar.querySelector('[data-farch]')?.addEventListener('click', () => { regShowArchived = !regShowArchived; renderRegFilters(); renderRegistry(); });
    bar.querySelector('[data-fclear2]')?.addEventListener('click', () => { regFilters = []; regLive.value = ''; regShowArchived = false; renderRegFilters(); renderRegistry(); });
    // Telefonon a csoportosítás és a rendezés a Szűrők panelbe költözik – így az eszköztár egy sor marad.
    regMobSelAthelyez(bar);
    const fieldSel = document.getElementById('regFField');
    const valEl = document.getElementById('regFVal');
    // Gépelés közben csak a listát és az aktív sávot rajzoljuk újra – a panelt
    // nem, különben minden leütésnél elveszne a fókusz a mezőből.
    valEl.addEventListener('input', ()=>{ regLive.value = valEl.value; renderRegActive(); renderRegistry(); });
    fieldSel.addEventListener('change', ()=>{ regLive.field = fieldSel.value; renderRegActive(); renderRegistry(); });
    // "+ Hozzáad": az élő feltétel chippé rögzül, a mező kiürül – így egy
    // másik mezőre is tehető szűrő anélkül, hogy ez elveszne.
    const pinIt = ()=>{
        const v = (regLive.value||'').trim(); if(!v) return;
        const field = regLive.field; regLive.value = '';
        regFilterToggle(field, v);
    };
    document.getElementById('regFAdd').addEventListener('click', pinIt);
    valEl.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); pinIt(); } });
    if(regLive.value){ valEl.focus(); valEl.setSelectionRange(valEl.value.length, valEl.value.length); }
}
// Azonos mezőre tett feltételek VAGY kapcsolatban állnak (pl. két státusz),
// a különböző mezők ÉS kapcsolatban – így a "Telefonra vár VAGY Elemzés"
// is kilistázható, miközben a TP-szűrő továbbra is szűkít.
// ===== CÍMKÉK (pl. kampány) =====
// r.tags: rövid címkék (pl. „Nyár 2026”, „Facebook-kampány”). Az adatlapon adható hozzá / vehető le,
// a listában a név alatt látszik, a Szűrők panelen címkére lehet szűrni, és a keresés is megtalálja.
const REG_TAG_SZINEK = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#0891b2', '#ca8a04', '#4f46e5'];
function regTagSzin(t){ let h = 0; for(const c of String(t).toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return REG_TAG_SZINEK[h % REG_TAG_SZINEK.length]; }
// a használt címkék [címke, db] párokban, gyakoriság szerint (mt: a 2 órás füzet is)
function regCimkek(mt){
    const m = new Map();
    registry.forEach(r => { if(!!r.mt !== !!mt && mt !== null) return; (r.tags || []).forEach(t => { const k = t.toLowerCase(), x = m.get(k); if(x) x[1]++; else m.set(k, [t, 1]); }); });
    return [...m.values()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'hu'));
}
function regTagSzerkHtml(r, i){
    const t = r.tags || [], javas = regCimkek(null).map(x => x[0]).filter(x => !t.some(y => y.toLowerCase() === x.toLowerCase()));
    return `<div class="rd-tagek" data-tagdoboz="${i}"><span class="rd-tagek-c">Címkék</span>
        ${t.map(x => `<span class="reg-tag" style="--tc:${regTagSzin(x)}">#${esc(x)}<button type="button" data-tagdel="${i}" data-tag="${esc(x)}" aria-label="Címke törlése">×</button></span>`).join('')}
        <input type="text" class="rd-tag-in" data-tagin="${i}" list="regTagLista${i}" placeholder="${t.length ? '+ címke' : '+ címke, pl. kampány neve'}" maxlength="40" autocomplete="off">
        <datalist id="regTagLista${i}">${javas.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>`;
}
function regTagMent(i, fn){
    const r = registry[i]; if(!r) return;
    r.tags = fn((r.tags || []).slice()); if(!r.tags.length) delete r.tags;
    store.save('sf_registry', registry); persistReg(i);
    document.querySelectorAll(`[data-tagdoboz="${i}"]`).forEach(d => { d.outerHTML = regTagSzerkHtml(r, i); });
    const f = document.querySelector(`[data-tagin="${i}"]`); if(f) f.focus();
    if(typeof renderRegFilters === 'function') renderRegFilters();
}
function regTagHozzaad(inp){
    const i = +inp.dataset.tagin, v = inp.value.replace(/^#/, '').replace(/\s+/g, ' ').trim().slice(0, 40); if(!v) return;
    inp.value = '';   // különben a mező cseréjekor (blur) a change esemény még egyszer felvenné
    const meglevo = regCimkek(null).map(x => x[0]).find(x => x.toLowerCase() === v.toLowerCase()) || v;   // azonos írásmód
    regTagMent(i, l => l.some(x => x.toLowerCase() === meglevo.toLowerCase()) ? l : l.concat([meglevo]));
}
document.addEventListener('keydown', e => { const inp = e.target.closest && e.target.closest('[data-tagin]'); if(!inp) return;
    if(e.key === 'Enter' || e.key === ','){ e.preventDefault(); regTagHozzaad(inp); } });
document.addEventListener('change', e => { const inp = e.target.closest && e.target.closest('[data-tagin]'); if(inp && inp.value.trim()) regTagHozzaad(inp); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tagdel]'); if(!b) return;
    e.stopPropagation(); const t = b.dataset.tag; regTagMent(+b.dataset.tagdel, l => l.filter(x => x !== t)); });
function rowMatchesFilters(r){
    const byField = new Map();
    regActiveFilters().forEach(f => { if(!byField.has(f.field)) byField.set(f.field, []); byField.get(f.field).push(f); });
    for(const [field, list] of byField){
        const fld = regFieldOf(field); if(!fld) continue;
        const ok = list.some(f => {
            if(fld.type === 'bool') return (!!r[field]) === (f.value === true || f.value === 'true');
            if(fld.type === 'status') return (r.status||'') === f.value;
            if(fld.type === 'tag') return (r.tags||[]).some(t => t.toLowerCase() === String(f.value||'').toLowerCase());
            if(fld.type === 'ho') return f.value === 'nincs' ? !regTervHoOk(r.tervHo) : r.tervHo === f.value;
            return String(r[field]||'').toLowerCase().includes(String(f.value||'').toLowerCase());
        });
        if(!ok) return false;
    }
    return true;
}
// A "Kezelő" oszlop dönti el, kinek az ügyfele – ez alapján szűrődik a lista
// (nem vezetőnek csak a saját kezelt ügyfelei jelennek meg). Nem vezető
// csak megnézheti, ki a kezelő; vezető át is helyezheti egy másik
// munkatársra (window.sfEmployeesList a modul-scriptből érkezik).
// Kezelő / Tanácsadó cella: a kezelő avatarja + neve, alatta a tanácsadó (munkatárs)
const regRovidNev = n => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return p.length > 2 ? `${p[0]} ${p.slice(1).map(x => x[0] + '.').join(' ')}` : p.join(' '); };
// kilépett (zárolt) munkatárs – a csapat beállításaiból (Beállítások → Hozzáférés → Kilépés)
const regZarolt = uid => !!uid && !!((((window._admCfg || {}).zaroltak) || {})[uid]);
function regKtHtml(i, r, open, lk){
    const kez = r.ownerName || r.ownerEmail || '', ac = kez ? avatarColor(kez) : null;
    const tan = `<input class="reg-mt-inline" data-ri="${i}" data-rf="munkatars" value="${esc(r.munkatars)}" placeholder="—"${lk}>`;
    return `<div class="kt-dob">
        <span class="kt-av"${ac ? ` style="background:${ac.bg};color:${ac.fg};"` : ''} title="Kezelő: ${esc(kez || '—')}">${kez ? esc(regInitials(kez)) : '?'}</span>
        <div class="kt-sorok">
            <div class="kt-k" title="Kezelő"><i>Kezelő</i>${open ? regKezeloControl(i, r, false) : `<b title="${esc(kez)}">${esc(regRovidNev(kez) || '—')}</b>`}${regZarolt(r.ownerUid) ? '<em class="kt-kilep" title="A kezelő kilépett – a Beállítások → Hozzáférés részben adhatod át az ügyfeleit">kilépett</em>' : ''}</div>
            <div class="kt-t" title="Tanácsadó"><i>Tanácsadó</i>${tan}</div>
        </div></div>`;
}
function regKezeloControl(i, r, locked){
    if(locked || !window.sfIsLeader){
        return `<span class="reg-kezelo-ro">${esc(r.ownerName || '—')}</span>`;
    }
    const employees = window.sfEmployeesList || [];
    const curUid = r.ownerUid || '';
    let opts = employees.filter(e => e.uid === curUid || !regZarolt(e.uid)).map(e => `<option value="${esc(e.uid)}"${e.uid===curUid?' selected':''}>${esc(e.name||e.email)}${regZarolt(e.uid) ? ' (kilépett)' : ''}</option>`).join('');
    if(curUid && !employees.some(e=>e.uid===curUid)){
        opts = `<option value="${esc(curUid)}" selected>${esc(r.ownerName || r.ownerEmail || 'Ismeretlen')}</option>` + opts;
    } else if(!curUid){
        opts = `<option value="">—</option>` + opts;
    }
    return `<select class="reg-kezelo-sel" data-ri="${i}" data-rf="kezelo">${opts}</select>`;
}
/* regInitials(): az app/00-kozos.js-ben – más fájlok már betöltéskor használják */
// Résztvevő-avatar színe a név alapján: minden névhez stabilan ugyanaz a
// pasztell szín tartozik (nem véletlenszerű, csak a betűkből számolt "hash"),
// hogy a lista könnyebben áttekinthető legyen, mint az eddigi egységes kék.
/* AVATAR_PALETTE(): az app/00-kozos.js-ben – más fájlok már betöltéskor használják */
/* avatarColor(): az app/00-kozos.js-ben – más fájlok már betöltéskor használják */
// ===== JEGYZETEK ÉS "ÚJ INFO" JELZÉS =====
// Az ügyfél-rekordon két mező tartja:
//   jegyzetek: [ { id, text, at, byUid, byName } ]   – dátumos lista
//   seen:      { <uid>: <ISO időpont> }              – ki mikor nézte meg
// "Új info" = a legfrissebb jegyzet újabb, mint amikor ÉN utoljára megnyitottam.
// A seen kulcsa mindig a bejelentkezett felhasználó (nem a megtekintett
// munkatárs), különben vezetői "ránézésben" a munkatárs jelzését törölnénk.
function cliMyUid(){ return (window.sfCurrentUser && window.sfCurrentUser.uid) || ''; }
function cliMyName(){ const u = window.sfCurrentUser || {}; return u.name || u.email || ''; }
function cliNotes(r){ return Array.isArray(r && r.jegyzetek) ? r.jegyzetek : []; }
function cliLastNoteAt(r){
    return cliNotes(r).reduce((m,n) => (n && n.at && n.at > m) ? n.at : m, '');
}
// "Új info" csak a SAJÁT ügyfeleimnél. Vezetőként a ránézésben a munkatárs
// ügyfeleit is látom, de azok jegyzetei nem az én olvasatlanjaim – különben
// egy átvett (importált) lista az első megnyitáskor teljes egészében jelezne.
function cliIsMine(r){
    const uid = cliMyUid(); if(!uid) return false;
    return !r || !r.ownerUid || r.ownerUid === uid;
}
function cliHasUnread(r){
    const uid = cliMyUid(); if(!uid) return false;
    if(!cliIsMine(r)) return false;
    const last = cliLastNoteAt(r); if(!last) return false;
    return last > (((r && r.seen) || {})[uid] || '');
}
function cliUnreadCount(list){ return (list || []).filter(cliHasUnread).length; }
// Üres lista esetén megmondjuk, MIÉRT üres: hibára futott az olvasás, vagy
// betöltött ugyan a lista, csak ebben a nézetben (kezelőnél) nincs senki.
function cliEmptyWhy(){
    if(window.sfClientsError) return `Az ügyféllista betöltése hibára futott: ${esc(window.sfClientsError)} — frissítsd az oldalt, és ha marad, a Firestore szabályok kellenek.`;
    const all = (window.sfAllClients || []).length;
    if(!all) return '';
    const viewed = window.sfViewedUid || cliMyUid();
    const own = cliMyUid();
    const who = (viewed && viewed !== own)
        ? ((window.sfViewAsMind || window.sfViewAsEmployees || []).find(e => e.uid === viewed) || {})
        : null;
    const nev = who ? (who.name || who.email || 'a munkatárs') : 'nálad';
    return `A rendszerben ${all} ügyfél van, de ${who ? nev + ' nézetében' : nev} egy sem — a „Kezelő" oszlopban máshoz tartoznak.`;
}
const cliDot = r => cliHasUnread(r) ? '<span class="cli-dot" title="Új jegyzet érkezett"></span>' : '';

// Megnyitáskor olvasottá tesszük – csak ha tényleg van olvasatlan, hogy ne
// írjunk feleslegesen a Firestore-ba minden kattintásnál.
function cliMarkSeen(i){
    const r = registry[i]; if(!r || !cliHasUnread(r)) return;
    const uid = cliMyUid(); if(!uid) return;
    // A korábbi időpontot megjegyezzük, különben a megnyitás pillanatában
    // olvasottá válna minden, és sosem látnád, melyik jegyzet volt az új.
    // Ez csak a memóriában él, a Firestore-ba nem megy ki.
    if(r._prevSeen === undefined) r._prevSeen = (r.seen || {})[uid] || '';
    r.seen = Object.assign({}, r.seen || {}, { [uid]: new Date().toISOString() });
    // A seen egy map: {merge:true} mellett a többiek kulcsa érintetlen marad.
    if(r.id && typeof window.sfSaveClient === 'function') window.sfSaveClient(r.id, { seen: r.seen });
    cliRefreshBadges();
}
function cliAddNote(i, text){
    const r = registry[i]; const t = String(text || '').trim();
    if(!r || !t) return false;
    const now = new Date().toISOString();
    const note = { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2,5),
                   text: t, at: now, byUid: cliMyUid(), byName: cliMyName() };
    r.jegyzetek = cliNotes(r).concat([note]);
    // A saját jegyzetem nekem nem "új info".
    r.seen = Object.assign({}, r.seen || {}, { [cliMyUid()]: now });
    r._prevSeen = now;
    store.save('sf_registry', registry);
    if(r.id && typeof window.sfSaveClient === 'function') window.sfSaveClient(r.id, { jegyzetek: r.jegyzetek, seen: r.seen });
    return true;
}
function cliDeleteNote(i, noteId){
    const r = registry[i]; if(!r) return;
    r.jegyzetek = cliNotes(r).filter(n => n.id !== noteId);
    store.save('sf_registry', registry);
    if(r.id && typeof window.sfSaveClient === 'function') window.sfSaveClient(r.id, { jegyzetek: r.jegyzetek });
}
function cliNoteDate(iso){
    const d = new Date(iso); if(isNaN(d)) return '';
    const p2 = n => String(n).padStart(2,'0');
    return `${d.getFullYear()}. ${p2(d.getMonth()+1)}. ${p2(d.getDate())}. ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
// Jegyzet-lista + hozzáadás. A scope különbözteti meg a 10 perces és a 2 órás
// füzet űrlapját, hogy a két nézet ne akadjon egymásba.
function cliNotesHtml(i, scope){
    const r = registry[i];
    const uid = cliMyUid();
    // A megnyitás előtti állapothoz mérünk, hogy az épp beérkezett jegyzet
    // kiemelve maradjon addig, amíg nyitva van a kártya.
    const seenAt = (r._prevSeen !== undefined ? r._prevSeen : ((r.seen || {})[uid] || ''));
    const rows = cliNotes(r).slice().sort((a,b) => String(b.at||'').localeCompare(String(a.at||''))).map(n => {
        const fresh = n.at && n.at > seenAt && n.byUid !== uid;
        return `<div class="cli-note${fresh ? ' fresh' : ''}">
            <div class="cli-note-head">
                <span class="cli-note-who">${esc(n.byName || '—')}</span>
                <span class="cli-note-at">${esc(cliNoteDate(n.at))}</span>
                ${fresh ? '<span class="cli-note-new">új</span>' : ''}
                <button class="cli-note-del" data-clidelnote="${esc(n.id)}" data-cliscope="${scope}" title="Törlés">×</button>
            </div>
            <p>${esc(n.text)}</p>
        </div>`;
    }).join('');
    return `<div class="cli-notes">
        <div class="cli-note-add">
            <textarea data-clinote="${scope}" rows="2" placeholder="Új jegyzet – amit ideírsz, a kezelő és a felettese is látja, és jelzést kap róla."></textarea>
            <button class="btn primary cli-note-btn" data-clinoteadd="${scope}" data-cliri="${i}" style="background:var(--blue);color:#fff;border-color:var(--blue);">Hozzáadás</button>
        </div>
        ${rows || '<div class="rc-pane-empty">Még nincs jegyzet.</div>'}
    </div>`;
}
// A bal menü számlálói – anélkül látszik, hogy megnyitnád az oldalt.
function cliRefreshBadges(){
    try { regAutoFdMind(); } catch(e){}   // hiányzó automatikus hívás-feladatok pótlása
    const all = window.sfAllClients || [];
    const mine = all.filter(cliIsMine);
    const set = (page, n, cim) => {
        const link = document.querySelector(`.nav a[data-page="${page}"]`); if(!link) return;
        let b = link.querySelector('.nav-badge');
        if(!n){ if(b) b.remove(); return; }
        if(!b){ b = document.createElement('span'); b.className = 'nav-badge'; link.appendChild(b); }
        b.textContent = n > 99 ? '99+' : String(n);
        b.title = cim || `${n} helyen új jegyzet`;
    };
    set('ugyfelek', cliUnreadCount(mine.filter(c => !c.mt)));
    set('ketoras',  cliUnreadCount(mine.filter(c =>  c.mt)));
    // Kiértékelő telefon: a nyitott (még fel nem hívott) kérések – csak a vezetőnek / adminnak, aki az oldalt látja
    const kt = (window.sfIsLeader || window.sfIsAdmin) ? all.filter(c => c && c.kiertekelo && c.kiertekelo.status && !['elvegezve', 'nem_kell'].includes(c.kiertekelo.status) && !regIsArchived(c.status)).length : 0;
    set('kiertekelo', kt, `${kt} kiértékelő telefon vár hívásra`);
}
window.sfRefreshCliBadges = cliRefreshBadges;

// A folyamat lépései a sorban (TP → EL → P → KT → T → TA), összekötve.
// T: a Tervezet – a Tervezet-készítőben az ügyfélnek letöltött PDF automatikusan bepipálja.
// KT: a kiértékelő telefon. Ha a vezető rögzítette (Kiértékelő telefon oldal), csak kijelzés;
// különben kézzel is bepipálható (pl. régen, az app előtt volt meg) – ez r.kiertekelo.kezi.
// A lépések a sor kinyitása nélkül is kattinthatók (a többi mező csak a nyitott sorban szerkeszthető).
function regLepesek(i, r, locked){
    const k = r.kiertekelo || null, kt = !!(k && k.status === 'elvegezve'), ktVez = kt && !k.kezi;
    const l = [['tp','TP','Telefonos partner',!!r.tp],['elemzes','EL','Elemzés',!!r.elemzes],['portal','P','Portálon fent',!!r.portal],['kt','KT','Kiértékelő telefon',kt],['tervezet','T','Tervezet',!!r.tervezet],['tanacsadas','TA','Tanácsadás',!!r.tanacsadas]];
    return l.map(([f, n, cim, on], j) => (j ? `<i class="lp-v${on ? ' on' : ''}"></i>` : '') + (f === 'kt' && ktVez
        ? `<span class="lp on" title="${cim}: elvégezve">${n}</span>`
        : `<label class="lp${f === 'kt' ? ' kt' : ''}${on ? ' on' : ''}" title="${cim}${f === 'kt' ? (on ? ': elvégezve (kézzel jelölve)' : ' – kattints, ha már megvolt') : ''}"><input type="checkbox" data-ri="${i}" data-rf="${f}"${on ? ' checked' : ''}${locked ? ' disabled' : ''}><span>${n}</span></label>`)).join('');
}
const flagChip = (i,field,label,checked,locked) => `<label class="flagchip" title="${label}"><input type="checkbox" data-ri="${i}" data-rf="${field}" ${checked?'checked':''}${locked?' disabled':''}><span>${label}</span></label>`;
let regExpandedIdx = null;   // a kinyitott / kiválasztott ügyfél indexe (mindhárom nézetben)
// Nézetmód: 'tabla' (eredeti táblázat), 'pipeline' (állapot-oszlopok), 'adatlap' (kétpaneles)
// A megszűnt 'adatlap' nézetet a böngésző még tárolhatja – ilyenkor a
// táblázatra esünk vissza, különben üres oldalt látna, aki azt használta.
let regView = store.load('sf_regview', 'tabla');
if(regView === 'fa'){ regView = 'ugyletek'; store.save('sf_regview', regView); }   // az Ajánlási fa helyén most az Ügyletek nézet van
if(regView !== 'tabla' && regView !== 'pipeline' && regView !== 'ugyletek'){ regView = 'tabla'; store.save('sf_regview', regView); }
const RD_PERSON_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
const RD_TARGET_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>';
// Az adatlap mezőcsoportjai. Ugyanezekből épül a táblázat kártyás nézetének
// füles adatlapja és a többi nézet egymás alatti szekciós adatlapja is.
// Az adatlap legördülőinek értékkészlete. Két helyen kell: itt és az új ügyfél
// felviteli űrlapján – ezért közös, hogy egy bővítés mindkét helyen megjelenjen.
const RD_LAKAS_OPTS  = ['Egyedülálló','Párkapcsolatban él','Élettársi kapcsolatban él','Házas','Elvált','Özvegy'];
const RD_GYEREK_OPTS = ['Nincs gyermeke','1 gyermek','2 gyermek','3 gyermek','4 vagy több gyermek'];
// Tervezett hónap (ÉÉÉÉ-HH): melyik hónapban akarja vele lezárni – a Csapattervben az aktuális
// hónap tervezett ügyfelei jelennek meg. A választó a 3 hónappal korábbitól 12 hónappal későbbiig kínál.
// A sorban: kis jelvény a tervezett hónappal (a mostani hónap kék, kitöltött; a többi körvonalas, a lejárt piros).
const REG_HO_ROV = ['jan.','febr.','márc.','ápr.','máj.','jún.','júl.','aug.','szept.','okt.','nov.','dec.'];
function regTervHoOk(v){ return !!v && /^\d{4}-\d{2}$/.test(v); }
function regTervHoNev(v){
    if(!regTervHoOk(v)) return v || '';
    const ev = v.slice(0, 4), nev = HU_MONTHS_FULL[+v.slice(5) - 1].toLowerCase();
    return `${ev}. ${nev}`;   // az év mindig látszik
}
function regTervBadge(r){
    const v = r && r.tervHo; if(!v || !/^\d{4}-\d{2}$/.test(v)) return '';
    const ma = new Date(), most = `${ma.getFullYear()}-${String(ma.getMonth() + 1).padStart(2, '0')}`;
    const cls = v === most ? 'most' : v < most ? 'mult' : '';
    const nev = v.slice(0, 4) + '. ' + REG_HO_ROV[+v.slice(5) - 1];
    const eh = parseFloat(String(r.egyseg || '').replace(',', '.')) || 0;
    return `<span class="reg-terv-badge ${cls}" title="Tervezett hónap: ${esc(v.slice(0, 4) + '. ' + HU_MONTHS_FULL[+v.slice(5) - 1].toLowerCase())}${eh ? ' · ' + eh + ' EH' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>${esc(nev)}${eh ? ` · ${eh} EH` : ''}</span>`;
}
// a tervezett hónap röviden, pirulába (pl. „okt. · 72 EH”)
function regTervBadgeSzo(r){
    const v = r && r.tervHo; if(!v || !/^\d{4}-\d{2}$/.test(v)) return '';
    const eh = parseFloat(String(r.egyseg || '').replace(',', '.')) || 0;
    return v.slice(0, 4) + '. ' + REG_HO_ROV[+v.slice(5) - 1] + (eh ? ' · ' + eh + ' EH' : '');
}
function regTervHoOpts(v){
    const ma = new Date(), l = [];
    for(let i = -3; i <= 12; i++){ const d = new Date(ma.getFullYear(), ma.getMonth() + i, 1); l.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); }
    if(v && !l.includes(v)) l.unshift(v);
    const nev = k => `${k.slice(0, 4)}. ${HU_MONTHS_FULL[+k.slice(5) - 1].toLowerCase()}`;
    return `<option value=""${v ? '' : ' selected'}>—</option>` + l.map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${nev(k)}</option>`).join('');
}
// ===== Rating: mennyire könnyű az ügyféltalálkozó (az Excel „Telefonparty ToDo” pontozása) =====
// Öt szempont, egyenként 1–5 pont, egyenlő súllyal. A % a KITÖLTÖTT szempontokból számol;
// ha valami hiányzik, a sorban „!” jelzi.
const RD_LAKHELYZET_OPTS = [['Albérlet', 3], ['Szülőknél lakik', 3], ['Hiteles ingatlan', 4], ['Tehermentes saját ingatlan', 5]];
const RD_LEGKISEBB_OPTS = [['0–3 év', 5], ['3–8 év', 5], ['8–12 év', 5], ['12–18 év', 4], ['Terveznek gyereket', 3], ['Nincs / felnőttek', 3]];
const RD_KAPCSOLAT_OPTS = [['Távoli ismerős', 1], ['Régen beszéltek', 2], ['Ajánlásból (nem ismeri személyesen)', 3], ['Haveri kategória', 3], ['Jó ismerős', 4], ['Legjobb barát / közeli hozzátartozó', 5]];
const RD_VAGYON_OPTS = [['Pénzügyi helyzet könnyítése', 1], ['Tud megtakarítani / meglévők átnézése', 3], ['Befektetés és megtakarítás is aktuális', 5]];
// Életkor: 5 éves sávok (a sávhatárok a két rating határaihoz igazodnak, így egy
// sávon belül mindenki ugyanannyi pontot kap). A régi, számként beírt kor is működik.
const RD_KOR_SAVOK = ['18 alatt', '18–19', '20–24', '25–29', '30–34', '35–39', '40–44', '45–49', '50–54', '55–59', '60–64', '65+'];
// {n, sav}: n = a kor (sávnál az alsó határ), sav = sávból jött-e
const rdKorErt = v => { const s = String(v || '').trim(); if(!s) return null;
    if(/alatt/i.test(s)) return { n: 17, sav: true };
    const m = s.match(/\d+/); if(!m) return null; const n = +m[0]; if(!n) return null;
    return { n, sav: /[–\-+]/.test(s) }; };
const rdKorCimke = v => { const s = String(v || '').trim(); return !s ? '' : /alatt|\+|év/.test(s) ? s : s + ' év'; };
const rdKorSelect = (attr, v) => { const regi = String(v || '').trim();
    return `<select ${attr}="eletkor"><option value=""></option>${regi && !RD_KOR_SAVOK.includes(regi) ? `<option value="${esc(regi)}" selected>${esc(rdKorCimke(regi))} (régi)</option>` : ''}${RD_KOR_SAVOK.map(s => `<option value="${s}"${s === regi ? ' selected' : ''}>${s}${/alatt|\+/.test(s) ? '' : ' év'}</option>`).join('')}</select>`; };
const rdKorPont = v => { const k = rdKorErt(v); if(!k) return null; const n = k.n;
    return n < 18 ? 1 : n < 25 ? 2 : n < 35 ? 4 : n < 55 ? 5 : 2; };
const rdOptPont = (l, v) => { const x = l.find(o => o[0] === v); return x ? x[1] : null; };
function regRating(r){
    const d = (r && r.details) || {};
    const reszek = [
        ['Életkor', rdKorPont(d.eletkor), rdKorCimke(d.eletkor)],
        ['Lakáshelyzet', rdOptPont(RD_LAKHELYZET_OPTS, d.lakhelyzet), d.lakhelyzet],
        ['Legkisebb gyerek', rdOptPont(RD_LEGKISEBB_OPTS, d.legkisebb), d.legkisebb],
        ['Kapcsolat', rdOptPont(RD_KAPCSOLAT_OPTS, d.kapcsolat), d.kapcsolat],
        ['Vagyoni helyzet', rdOptPont(RD_VAGYON_OPTS, d.vagyon), d.vagyon]];
    const meg = reszek.filter(x => x[1] != null), pont = meg.reduce((a, x) => a + x[1], 0);
    return { pct: meg.length ? Math.round(pont / (meg.length * 5) * 100) : null, n: meg.length, pont, max: meg.length * 5, reszek };
}
// 2 órás füzet ratingje: mennyire jó munkatárs-jelölt. Az életkor és a „Mennyire
// közeli” ugyanaz a mező, mint a 10 percesben (ugyanarról az emberről szól).
const KET_MUNKA_OPTS = [['Elégedetlen a munkahelyével', 5], ['Mellékállást keres', 4], ['Nem dolgozik', 3], ['Elégedett a munkahelyével', 2]];
const KET_MOTIV_OPTS = [['Konkrét célja van', 5], ['Nyitott, érdeklődő', 3], ['Nem érdekli', 1]];
const KET_FELLEP_OPTS = [['Kiemelkedő', 5], ['Jó', 4], ['Átlagos', 3], ['Gyenge', 2], ['Nagyon gyenge', 1]];
const ketKorPont = v => { const k = rdKorErt(v); if(!k) return null; const n = k.n;
    // sávnál (alsó határ): 25–39 → 5, 20–24 és 40–49 → 4; régi számnál a régi határok
    if(k.sav) return (n >= 25 && n <= 39) ? 5 : ((n >= 20 && n <= 24) || (n >= 40 && n <= 49)) ? 4 : 2;
    return (n >= 25 && n <= 40) ? 5 : ((n >= 20 && n <= 24) || (n >= 41 && n <= 50)) ? 4 : 2; };
function ketRating(r){
    const d = (r && r.details) || {}, tob = (r && r.toborzas) || {};
    const q = ['A','B','C'].includes(tob.minoseg) ? tob.minoseg : '';
    const reszek = [
        ['Kapcsolat minősége', q ? { A:5, B:4, C:2 }[q] : null, q ? q + ' – ' + ketorasQualityLabel(q) : ''],
        ['Mennyire közeli', rdOptPont(RD_KAPCSOLAT_OPTS, d.kapcsolat), d.kapcsolat],
        ['Életkor', ketKorPont(d.eletkor), rdKorCimke(d.eletkor)],
        ['Munkahelyzet', rdOptPont(KET_MUNKA_OPTS, tob.munka), tob.munka],
        ['Motiváció', rdOptPont(KET_MOTIV_OPTS, tob.motivacio), tob.motivacio],
        ['Fellépés', rdOptPont(KET_FELLEP_OPTS, tob.fellepes), tob.fellepes]];
    const meg = reszek.filter(x => x[1] != null), pont = meg.reduce((a, x) => a + x[1], 0);
    return { pct: meg.length ? Math.round(pont / (meg.length * 5) * 100) : null, n: meg.length, pont, max: meg.length * 5, reszek };
}
const regRatingSzin = p => p == null ? '#cbd5e1' : p >= 80 ? '#16a34a' : p >= 60 ? '#d97706' : '#dc2626';
// A sor bal szélén lévő csík színe – ugyanaz, mint a pipeline oszlopé.
function regStatusSzin(st){
    const c = REG_PIPE_COLS.concat(REG_PIPE_CLOSED).find(c => c.key === st);
    return c ? c.color : '#cbd5e1';
}
function regRatingHtml(r, x){
    x = x || regRating(r);
    const ossz = x.reszek.length, hiany = ossz - x.n;
    const tip = x.reszek.map(([n, p, v]) => `${n}: ${p != null ? p + ' pont (' + v + ')' : 'hiányzik'}`).join('\n');
    if(x.pct == null) return `<span class="rc-rating ures" title="Rating: még nincs adat\n${esc(tip)}">–</span>`;
    return `<span class="rc-rating" style="--p:${x.pct};--c:${regRatingSzin(x.pct)}" title="Rating: ${x.pct}% (${x.pont}/${x.max} pont, ${x.n}/${ossz} adat)\n${esc(tip)}"><b>${x.pct}%</b>${hiany ? '<i>!</i>' : ''}</span>`;
}
// Az adatlapon felül csak az alapadatok; a többi a lenyitható „Részletek” alatt. Alapból akkor nyitott,
// ha már van benne kitöltött adat; a kézi nyitás / csukás rekordonként megmarad az újrarajzolások között.
const rdReszlAllapot = new Map();
const rdReszlKulcs = r => r.id || r._localKey || r.name || '';
const rdReszlNyitva = (r, van) => { const k = rdReszlKulcs(r); return rdReszlAllapot.has(k) ? rdReszlAllapot.get(k) : van; };
document.addEventListener('toggle', e => { const d = e.target; if(d && d.matches && d.matches('details[data-rdreszl]')) rdReszlAllapot.set(d.dataset.rdreszl, d.open); }, true);
function rdRatingDoboz(r, x, cim){
    x = x || regRating(r);
    const ossz = x.reszek.length;
    return `<div class="rd-rating"><div class="rd-rating-fej"><span class="rc-rating nagy" style="--p:${x.pct || 0};--c:${regRatingSzin(x.pct)}"><b>${x.pct == null ? '–' : x.pct + '%'}</b></span>
        <div><b>${cim || 'Rating – mennyire könnyű a találkozó'}</b><span>${x.n ? `${x.pont}/${x.max} pont · ${x.n}/${ossz} szempont kitöltve` : 'Töltsd ki az alábbi mezőket'}${x.n < ossz ? ' · <em>! hiányzó adat</em>' : ''}</span></div></div>
        <div class="rd-rating-sz">${x.reszek.map(([n, p, v]) => `<span class="${p == null ? 'hiany' : ''}">${esc(n)}<b>${p == null ? '–' : p}</b></span>`).join('')}</div></div>`;
}
function rdAdatokFields(r, i, nyit){
    const f = (key,label) => `<div class="rd-field"><label>${label}</label><input data-d="${key}" value="${esc(r.details[key]||'')}"></div>`;
    // Lenyíló lista, de a korábban szabadon beírt, a felsorolásban nem szereplő
    // érték sem vész el – bekerül egy extra, kiválasztott opcióként.
    const fPont = (key, label, opts) => fSel(key, label.replace(' ★', ' <i class="rd-pt" title="Beleszámít a ratingbe">★</i>'), opts.map(o => o[0]));
    const fSel = (key,label,options) => {
        const val = r.details[key] || '';
        const extra = (val && !options.includes(val)) ? `<option value="${esc(val)}" selected>${esc(val)}</option>` : '';
        const opts = `<option value=""${val?'':' selected'}>—</option>` + extra
            + options.map(o=>`<option value="${esc(o)}"${val===o?' selected':''}>${esc(o)}</option>`).join('');
        return `<div class="rd-field"><label>${label}</label><select data-d="${key}">${opts}</select></div>`;
    };
    const d0 = r.details || {};
    const vanReszlet = !!(r.tervHo || r.lakhely || r.ajanlasok || ['eletkor', 'miert', 'lakhelyzet', 'lakas', 'kapcsolat', 'honnan', 'foglalkozas', 'vagyon', 'gyerekek', 'legkisebb', 'megjegyzes'].some(k => String(d0[k] || '').trim()));
    return `${regTagSzerkHtml(r, i)}
        <div class="rd-doboz"><div class="rd-doboz-c">Alapadatok</div>
        <div class="rd-grid">
            <div class="rd-field"><label>Név</label><input data-name="1" value="${esc(r.name||'')}"></div>
            <div class="rd-field"><label>Telefonszám</label><input data-ri="${i}" data-rf="phone" value="${esc(r.phone||'')}" inputmode="tel"></div>
            <div class="rd-field"><label>Ajánló személy</label><input data-ri="${i}" data-rf="ajanlo" value="${esc(r.ajanlo||'')}"></div>
            <div class="rd-field"><label>Elemzés időpontja</label><input type="date" data-ri="${i}" data-rf="elemzesDatum" value="${esc(r.elemzesDatum||'')}" title="Az előtte lévő napra visszahívás-feladat készül"></div>
        </div></div>
        <details class="rd-reszl" data-rdreszl="${esc(rdReszlKulcs(r))}"${nyit || rdReszlNyitva(r, vanReszlet) ? ' open' : ''}><summary>Részletek <small>rating, tervezett hónap, személyes adatok, megjegyzés</small></summary>
        <div class="rd-terv${r.tervHo ? ' van' : ''}">
            <span class="rd-terv-ik">${RD_TARGET_IC}</span>
            <label><b>Tervezett hónap és egység</b><span>${r.tervHo ? 'Ebben a hónapban, ennyi egységgel számol a Csapatterv' : 'Állítsd be, hogy a Csapattervben megjelenjen'}</span></label>
            <select data-ri="${i}" data-rf="tervHo" aria-label="Tervezett hónap">${regTervHoOpts(r.tervHo)}</select>
            <span class="rd-terv-eh"><input type="number" min="0" step="1" inputmode="decimal" data-ri="${i}" data-rf="egyseg" value="${esc(r.egyseg||'')}" placeholder="0" aria-label="Tervezett egység (EH)"><em>EH</em></span>
        </div>
        ${rdRatingDoboz(r)}
        <div class="rd-doboz"><div class="rd-doboz-c">Személyes adatok</div>
        <div class="rd-grid">
            <div class="rd-field"><label>Életkor <i class="rd-pt" title="Beleszámít a ratingbe">★</i></label>${rdKorSelect('data-d', r.details.eletkor)}</div>
            <div class="rd-field"><label>Település</label><input data-ri="${i}" data-rf="lakhely" value="${esc(r.lakhely||'')}" placeholder="település"></div>
            ${f('miert','Miért gondolt rá')}
            ${fPont('lakhelyzet','Lakáshelyzet ★', RD_LAKHELYZET_OPTS)}
            ${fSel('lakas','Családi állapot', RD_LAKAS_OPTS)}
            ${fPont('kapcsolat','Mennyire közeli ★', RD_KAPCSOLAT_OPTS)}
            ${f('honnan','Honnan ismeri')}
            ${f('foglalkozas','Foglalkozás')}
            ${fPont('vagyon','Vagyoni helyzet / cél ★', RD_VAGYON_OPTS)}
            ${fSel('gyerekek','Gyerekek száma', RD_GYEREK_OPTS)}
            ${fPont('legkisebb','Legkisebb gyerek életkora ★', RD_LEGKISEBB_OPTS)}
            <div class="rd-field"><label>Tőle kapott ajánlások száma</label><input type="number" min="0" step="1" data-ri="${i}" data-rf="ajanlasok" value="${esc(r.ajanlasok||'')}"></div>
        </div>
        <div class="rd-field rd-full"><label>Megjegyzés</label><textarea data-d="megjegyzes" rows="2">${esc(r.details.megjegyzes||'')}</textarea></div></div></details>`;
}
function rdCelokFields(r){
    return `<div class="rd-grid rd-grid-3">
                <div class="rd-field"><label>Rövid</label><textarea data-c="rovid" rows="2">${esc(r.celok.rovid||'')}</textarea></div>
                <div class="rd-field"><label>Közép</label><textarea data-c="kozep" rows="2">${esc(r.celok.kozep||'')}</textarea></div>
                <div class="rd-field"><label>Hosszú</label><textarea data-c="hosszu" rows="2">${esc(r.celok.hosszu||'')}</textarea></div>
            </div>`;
}
function regDetailHtml(i){
    const r = registry[i];
    r.details = r.details || {};
    r.celok = r.celok || {};
    const personIc = RD_PERSON_IC;
    const targetIc = RD_TARGET_IC;
    return `<div class="reg-detail" data-regdetail="${i}">
        <div class="rd-sec" style="margin-top:0;"><span class="rd-sec-ic">${personIc}</span>Adatok</div>
        ${rdAdatokFields(r, i)}
        <div class="rd-goals">
            <div class="rd-sec"><span class="rd-sec-ic">${targetIc}</span>Elemzés / Célok</div>
            ${rdCelokFields(r)}
        </div>
        ${kiertekeloSummaryHtml(r.kiertekelo, i)}
        ${kezeloHistoryHtml(r.kezeloHistory)}
        <div class="modal-foot"><button class="btn primary" id="rdClose">Mentés</button></div>
    </div>`;
}
// A szűrőknek/keresésnek megfelelő ügyfelek – mindhárom nézet ebből dolgozik.
// A 2 órás füzetbe került (mt) jelöltek innen eltűnnek – onnantól a 2 órás
// füzetből kezelendők, hogy ne legyen két helyen ugyanaz a teendő.
// Archiváltat akkor mutatunk, ha kértük a sávon, vagy ha kifejezetten az
// Archív státuszra szűrünk (akkor nyilván azt keressük).
function regArchivedVisible(){
    return regShowArchived || regActiveFilters().some(f => f.field === 'status' && f.value === REG_ARCHIVE);
}
let regRend = store.load('sf_regrend', '');   // '' = legújabb elöl, 'rating' = legkönnyebb találkozó elöl
function regMatched(){
    const q=(regSearch||'').trim().toLowerCase();
    const textMatch = r => !q || [r.name,r.munkatars,r.ajanlo,r.phone,r.lakhely,r.status,r.ownerName,(r.tags||[]).join(' ')].some(v=>String(v||'').toLowerCase().includes(q));
    const showArch = regArchivedVisible();
    const out = registry.map((r,i)=>({r,i})).filter(({r})=> !r.mt && (showArch || !regIsArchived(r.status)) && textMatch(r) && rowMatchesFilters(r));
    // A frissen felvitt emberek elöl, létrehozás szerint csökkenő sorrendben.
    // Akinek nincs created mezője (a mostani átállás előtt felvitt sorok), az a
    // lista végén marad, a maga eddigi sorrendjében: nem forgatjuk fel a régi
    // adatot csak azért, hogy az újak felülre kerüljenek. Az eredeti registry-
    // indexet (i) végig magával viszi minden sor, így a szerkesztés és a mentés
    // ugyanarra a rekordra mutat, mint rendezés nélkül.
    if(regRend === 'rating') return out.sort((a,b) => (regRating(b.r).pct ?? -1) - (regRating(a.r).pct ?? -1) || a.i - b.i);
    out.sort((a,b)=>{
        const ta = a.r.created || '', tb = b.r.created || '';
        if(ta && tb) return tb.localeCompare(ta);
        if(ta) return -1;
        if(tb) return 1;
        return a.i - b.i;
    });
    return out;
}
// Hány archivált sor marad ki most a listából (a többi szűrő szerint).
function regArchivedHidden(){
    if(regArchivedVisible()) return 0;
    const q=(regSearch||'').trim().toLowerCase();
    const textMatch = r => !q || [r.name,r.munkatars,r.ajanlo,r.phone,r.lakhely,r.status,r.ownerName,(r.tags||[]).join(' ')].some(v=>String(v||'').toLowerCase().includes(q));
    return registry.filter(r => !r.mt && regIsArchived(r.status) && textMatch(r) && rowMatchesFilters(r)).length;
}
// ===== CSOPORTOSÍTÁS A LISTA NÉZETEKBEN =====
// A csoport kulcsa maga a megjelenített érték (státusz, kezelő neve, minőség),
// így nem kell külön címke-táblát karbantartani. Az összecsukott csoportokat
// kulcsonként jegyezzük meg, hogy újrarajzoláskor is csukva maradjanak.
// alapból státusz szerint csoportosít; „nincs csoport” már nincs (a régi beállítás is státuszra vált)
let regGroupBy = ['status', 'kezelo', 'munkatars'].includes(store.load('sf_reggroup', '')) ? store.load('sf_reggroup', '') : 'status';
let ketGroupBy = ['status', 'minoseg', 'kezelo'].includes(store.load('sf_ketgroup', '')) ? store.load('sf_ketgroup', '') : 'status';
const regGroupClosed = {}, ketGroupClosed = {};
{ const a = store.load(REG_ALLAPOT_KEY, null); if(a && a.g && typeof a.g === 'object') Object.assign(regGroupClosed, a.g); }
const GROUP_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>';
function groupColorOf(mode, key){
    if(mode === 'status'){
        const c = REG_STATUS_COLOR[key];
        if(c) return STATUS_DOT[c];
        try { return (KET_PIPE_COLS.find(x => x.key === key || x.nev === key) || {}).color || '#94a3b8'; } catch(_){ return '#94a3b8'; }   // induláskor a lista még nincs kész
    }
    if(mode === 'minoseg') return { A:'#16a34a', B:'#1f5fd0', C:'#d97706' }[key] || '#94a3b8';
    return '#94a3b8';
}
// A csoportokat a megadott sorrend szerint rendezi (pl. státusz-lánc), a
// felsorolásban nem szereplők a végére kerülnek, ábécé szerint.
function groupedRows(list, keyOf, order, closedMap, mode, rowHtml){
    const buckets = new Map();
    list.forEach(o => {
        const k = keyOf(o.r) || '';
        if(!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(o);
    });
    const keys = [...buckets.keys()].sort((a,b) => {
        const ia = order.indexOf(a), ib = order.indexOf(b);
        if(ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        return a.localeCompare(b, 'hu');
    });
    return keys.map(k => {
        const closed = !!closedMap[k];
        return `<div class="rc-group${closed?' closed':''}" data-group="${esc(k)}">
            <span class="gdot" style="--gc:${groupColorOf(mode, k)}"></span>
            <span class="gnm">${esc(k || '— nincs megadva —')}</span>
            <span class="gn">${buckets.get(k).length}</span>
            <span class="gchev">${GROUP_CHEV}</span>
            <span class="gline"></span>
        </div>` + (closed ? '' : buckets.get(k).map(rowHtml).join(''));
    }).join('');
}
// Melyik nézet aktív – a táblázat/pipeline konténerek ki-be kapcsolása.
/* renderRegistry(): az app/00-kozos.js-ben – más fájlok már betöltéskor használják */
// Új jegyzet érkezett (ez adja a menü számát is): a lista fölött név szerint, egy koppintással
// megnyitható – akkor is, ha a sor egy összecsukott csoportban, szűrő mögött vagy az archívumban van.
function regUjJegyzetSav(){
    const views = document.getElementById('regViews'); if(!views) return;
    const uj = registry.map((r, i) => ({ r, i })).filter(({ r }) => !r.mt && cliHasUnread(r));
    let sav = document.getElementById('regUjJegy');
    if(!sav){ sav = document.createElement('div'); sav.id = 'regUjJegy'; sav.className = 'reg-uj-jegy'; views.prepend(sav); }
    sav.hidden = !uj.length;
    sav.innerHTML = uj.length ? `<span class="t"><i class="cli-dot"></i>Új jegyzet érkezett${uj.length > 1 ? ` · ${uj.length} ügyfél` : ''}:</span>`
        + uj.map(({ r, i }) => `<button type="button" data-ujjegy="${i}">${esc(r.name || 'Nincs név megadva')} ›</button>`).join('') : '';
}
document.addEventListener('click', e => {
    const b = e.target.closest('[data-ujjegy]'); if(!b) return;
    const idx = +b.dataset.ujjegy, r = registry[idx]; if(!r) return;
    // ha szűrő vagy az archívum rejti, előbb láthatóvá tesszük
    if(!regMatched().some(o => o.i === idx)){
        regFilters = []; regSearch = ''; regLive.value = '';
        const s = document.getElementById('regSearch'); if(s) s.value = '';
        regShowArchived = regIsArchived(r.status);
        renderRegFilters();
    }
    const kulcs = regGroupBy === 'status' ? (r.status || '') : regGroupBy === 'kezelo' ? (r.ownerName || '') : regGroupBy === 'munkatars' ? (r.munkatars || '') : null;
    if(kulcs !== null) regGroupClosed[kulcs] = false;
    regExpandedIdx = idx; regDetailTab = 'jegyzetek'; cliMarkSeen(idx);
    renderRegistry(); if(typeof refreshMoneyCareer === 'function') refreshMoneyCareer();
    requestAnimationFrame(() => { const el = document.querySelector(`#regViews [data-open="${idx}"]`); if(el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
});
// Melyik fül aktív a kártyás adatlapon.
let regDetailTab = 'adatok';
const RC_DEL_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';
const RC_CHEV_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>';
// ===== OSZLOPVÁLASZTÓ (10 perces és 2 órás füzet sorai) =====
// [kulcs, név, rács-szélesség, legkisebb szélesség px, kötelező]
const OSZL = {
    reg: { host: 'regRows', cols: [['nev', 'Résztvevő', 'minmax(180px,1fr)', 180, 1], ['kt', 'Kezelő / Tanácsadó', 'minmax(205px,1.15fr)', 205], ['ajanlo', 'Ajánló', 'minmax(105px,.8fr)', 105],
        ['tel', 'Telefon', '118px', 118], ['hely', 'Település', 'minmax(90px,.75fr)', 90], ['stat', 'Státusz', '150px', 150], ['ajanl', 'Ajánlások száma', '56px', 56],
        ['lep', 'Lépések (jelölők)', '204px', 204], ['rating', 'Rating', '54px', 54], ['akc', '', '74px', 74, 1]] },
    ket: { host: 'ketorasList', cols: [['nev', 'Jelölt', '300px', 300, 1], ['tel', 'Telefon', 'minmax(110px,1fr)', 110], ['ajanlo', 'Ajánló', '150px', 150], ['tp', 'TP', '50px', 50],
        ['hivas', 'Utolsó hívás', 'minmax(110px,1fr)', 110], ['stat', 'Státusz', '168px', 168], ['min', 'Minőség', '92px', 92], ['rating', 'Rating', '112px', 112], ['akc', '', '56px', 56, 1]] }
};
const oszlRejtett = lap => { const l = store.load('sf_oszl_' + lap, []); return Array.isArray(l) ? l : []; };
function oszlAlkalmaz(lap){
    const d = OSZL[lap], el = d && document.getElementById(d.host); if(!el) return;
    const rejt = oszlRejtett(lap), lat = d.cols.filter(c => c[4] || !rejt.includes(c[0]));
    let st = document.getElementById('oszlStilus-' + lap);
    if(!rejt.length){ el.style.removeProperty('--rc-cols'); el.style.removeProperty('--rc-minw'); el.classList.remove('oszl-szuk'); if(st) st.remove(); return; }
    el.style.setProperty('--rc-cols', lat.map(c => c[2]).join(' '));
    el.style.setProperty('--rc-minw', Math.max(560, lat.reduce((a, c) => a + c[3], 0) + 12 * (lat.length - 1) + 32) + 'px');
    el.classList.add('oszl-szuk');
    if(!st){ st = document.createElement('style'); st.id = 'oszlStilus-' + lap; document.head.appendChild(st); }
    st.textContent = `@media (min-width:821px){ ${rejt.map(k => `#${d.host} [data-oszl="${k}"]`).join(',')}{ display:none !important; } }`;
}
function oszlPanel(gomb){
    const lap = gomb.dataset.oszlvalaszt, d = OSZL[lap]; if(!d) return;
    document.querySelectorAll('.oszl-pop').forEach(p => p.remove());
    const rejt = oszlRejtett(lap), pop = document.createElement('div');
    pop.className = 'oszl-pop'; pop.dataset.lap = lap;
    pop.innerHTML = `<b>Látható oszlopok</b>${d.cols.filter(c => !c[4]).map(([k, n]) => `<label><input type="checkbox" data-oszlk="${k}"${rejt.includes(k) ? '' : ' checked'}> ${esc(n)}</label>`).join('')}
        <button type="button" class="oszl-alap" data-oszlalap>Mind látszik</button>`;
    document.body.appendChild(pop);
    const r = gomb.getBoundingClientRect();
    pop.style.top = (r.bottom + scrollY + 6) + 'px';
    pop.style.left = Math.max(8, Math.min(r.right + scrollX - pop.offsetWidth, innerWidth - pop.offsetWidth - 8)) + 'px';
}
document.addEventListener('click', e => {
    const g = e.target.closest('[data-oszlvalaszt]');
    if(g){ e.preventDefault(); const nyitott = document.querySelector(`.oszl-pop[data-lap="${g.dataset.oszlvalaszt}"]`); if(nyitott) nyitott.remove(); else oszlPanel(g); return; }
    const pop = e.target.closest('.oszl-pop');
    if(pop && e.target.closest('[data-oszlalap]')){ store.save('sf_oszl_' + pop.dataset.lap, []); oszlAlkalmaz(pop.dataset.lap); pop.querySelectorAll('input').forEach(i => { i.checked = true; }); return; }
    if(!pop) document.querySelectorAll('.oszl-pop').forEach(p => p.remove());
});
document.addEventListener('change', e => {
    const i = e.target.closest('.oszl-pop [data-oszlk]'); if(!i) return;
    const lap = i.closest('.oszl-pop').dataset.lap;
    const rejt = [...i.closest('.oszl-pop').querySelectorAll('[data-oszlk]')].filter(x => !x.checked).map(x => x.dataset.oszlk);
    store.save('sf_oszl_' + lap, rejt); oszlAlkalmaz(lap);
});
function renderRegTable(matched){
    const host = document.getElementById('regRows');
    if(!host) return;
    const q=(regSearch||'').trim().toLowerCase();
    const head = `<div class="rc-head">
        <div>Résztvevő</div><div>Ajánló személy</div><div>Telefonszám</div><div class="c">TP</div>
        <div>Település</div><div>Státusz</div><div class="c" title="Az ügyféltől kapott ajánlások száma">Ajánlás</div>
        <div class="c">Jelölők</div><div></div>
    </div>`;
    const rowHtml = ({r,i})=>{
        const hasName = !!(r.name && r.name.trim());
        const sel = i === regExpandedIdx, open = sel && !adlTablaPanel();
        const ac = hasName ? avatarColor(r.name) : null;
        // Csukott sorban a mezők csak megjelenítenek: a szerkesztés a lenyitott
        // adatlapon történik. Így egy listában görgetve nem lehet véletlenül
        // átírni valakinek a telefonszámát vagy a státuszát.
        const lk = open ? '' : ' disabled';
        return `<div class="rc${open?' open':''}${sel && !open?' sel':''}" data-open="${i}" style="--sc:${regStatusSzin(r.status)}">
        <div class="rc-line${open?'':' rc-locked'}">
            <div class="rc-mob"><div class="f"><span class="n${hasName ? '' : ' empty'}">${cliDot(r)}${hasName ? esc(r.name) : 'Nincs név megadva'}</span>
                    ${r.tervHo ? `<span class="t">${sfIkon('celkereszt')}${esc(regTervBadgeSzo(r))}</span>` : '<span class="t ures">nincs terv</span>'}</div>
                <div class="s">${String(r.phone || '').replace(/[^\d+]/g, '') ? `<a class="rc-hiv" href="tel:${esc(String(r.phone).replace(/[^\d+]/g, ''))}">${sfIkon('telefon')}${esc(r.phone)}</a>` : '<span class="rc-hiv ures">nincs telefonszám</span>'}
                    <span class="rc-lep-m">${regLepesek(i, r, true).replace(/data-rf=/g, 'data-rfm=')}</span></div></div>
            <div class="reg-person">
                <span class="reg-avatar${hasName?'':' empty'}"${ac?` style="background:${ac.bg};color:${ac.fg};"`:''}>${hasName?esc(regInitials(r.name)):'?'}${r.kiertekelo && r.kiertekelo.status==='elvegezve' ? '<i class="reg-av-pipa" title="Kiértékelő telefon elvégezve">✓</i>' : ''}</span>
                <div class="reg-person-meta">
                    <div class="reg-name-cell">${cliDot(r)}<button class="reg-name${hasName?'':' empty'}${cliHasUnread(r)?' unread':''}" data-open="${i}" title="${hasName?esc(r.name):''}">${hasName?esc(r.name):'Nincs név megadva'}</button></div>
                    ${r.tervHo ? `<div class="reg-terv-sor">${regTervBadge(r)}</div>` : ''}
                    ${(r.tags||[]).length ? `<div class="reg-tagek">${r.tags.map(t => `<span class="reg-tag" style="--tc:${regTagSzin(t)}">#${esc(t)}</span>`).join('')}</div>` : ''}
                </div>
            </div>
            <div class="rc-mezo rc-kt" data-oszl="kt"><small>Kezelő / Tanácsadó</small>${regKtHtml(i, r, open, lk)}</div>
            <div class="rc-mezo" data-oszl="ajanlo"><small>Ajánló</small><input class="rc-cell" data-ri="${i}" data-rf="ajanlo" value="${esc(r.ajanlo)}" placeholder="—"${lk}></div>
            <div class="rc-mezo" data-oszl="tel"><small>Telefon</small><input class="rc-cell" data-ri="${i}" data-rf="phone" value="${esc(r.phone)}" placeholder="—"${lk}></div>
            <div class="rc-mezo" data-oszl="hely"><small>Település</small><input class="rc-cell" data-ri="${i}" data-rf="lakhely" value="${esc(r.lakhely)}" placeholder="—"${lk}></div>
            <div class="rc-mezo" data-oszl="stat"><small>Státusz</small>${regStatusSelect(i, r.status, false).replace('class="status-sel', 'class="status-sel szabad')}</div>
            <div class="rc-ajanl" data-oszl="ajanl" title="Az ügyféltől kapott ajánlások száma"><input class="rc-cell rc-num" type="number" min="0" step="1" data-ri="${i}" data-rf="ajanlasok" value="${esc(r.ajanlasok||'')}" placeholder="0"${lk}><span>ajánlás</span></div>
            <div class="rc-lepesek" data-oszl="lep">${regLepesek(i, r, false)}</div>
            <div class="c" data-oszl="rating">${regRatingHtml(r)}</div>
            <div class="reg-actions"><button class="reg-ico reg-ico-ef${r.elemzofuzet && r.elemzofuzet.kesz ? ' kesz' : r.elemzofuzet ? ' folyamat' : ''}" data-elemzes="${i}" title="${r.elemzofuzet && r.elemzofuzet.kesz ? 'Elemzőfüzet – kész (megnyitás)' : r.elemzofuzet ? 'Elemzőfüzet – folytatás' : 'Elemzés indítása (online elemzőfüzet)'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></svg></button><button class="reg-ico reg-ico-del" data-rdel="${i}" title="Törlés">${RC_DEL_IC}</button><span class="reg-chev">${RC_CHEV_IC}</span></div>
        </div>
        ${open ? regCardDetailHtml(i) : ''}</div>`;
    };
    const keyOf = regGroupBy === 'status'  ? (r => r.status || '')
                : regGroupBy === 'kezelo'  ? (r => r.ownerName || '')
                : regGroupBy === 'munkatars' ? (r => r.munkatars || '') : null;
    const order = regGroupBy === 'status' ? REG_STATUS.flatMap(([,items]) => items) : [];
    const rows = (keyOf
        ? groupedRows(matched, keyOf, order, regGroupClosed, regGroupBy, rowHtml)
        : matched.map(rowHtml).join(''))
        || `<div class="rc-empty">${(q||regActiveFilters().length)
                ? `Nincs találat a beállított szűrőkre.<div style="margin-top:11px;"><button class="btn" id="regClearFromEmpty">Szűrők és keresés törlése</button></div>`
                : regArchivedHidden()
                    ? `Minden ide illő sor archiválva van (${regArchivedHidden()} db) – a Szűrők panel „Archivált" kapcsolójával megmutathatod őket.`
                    : `Nincs ügyfél. Kattints a „+ Új ügyfél" gombra.${cliEmptyWhy()?`<div style="margin-top:8px;font-size:11.5px;">${cliEmptyWhy()}</div>`:''}`}</div>`;
    host.innerHTML = head + `<div class="rc-body">${rows}</div>`;
    oszlAlkalmaz('reg');
    const clrEmpty = document.getElementById('regClearFromEmpty');
    if(clrEmpty) clrEmpty.addEventListener('click', regFilterClearAll);
    const foot=document.getElementById('regFoot');
    if(foot){
        const n=matched.length;
        const ref = matched.reduce((s,o)=>s+ajanlasNum(o.r), 0);
        const refFrom = matched.filter(o=>ajanlasNum(o.r)>0).length;
        foot.innerHTML = `<span class="reg-foot-count">${n?`1–${n} / ${n} találat`:'0 találat'}${ref?` · <b style="color:var(--navy);">${ref}</b> ajánlás ${refFrom} ügyféltől`:''}</span>
            <div class="reg-pager"><button class="reg-page-btn" disabled>‹</button><button class="reg-page-btn active">1</button><button class="reg-page-btn" disabled>›</button></div>`;
    }
}
// ===== ONLINE ELEMZŐFÜZET =====
// A papíros „Pénzügyi elemzés” füzet online változata. Az ügyfél sorából indul, a válaszok az
// ügyfélrekordba kerülnek (r.elemzofuzet = { a: { mezőkulcs: érték }, kesz, frissitve }), így
// bármikor folytatható, és a vezető ránézésnél is látja. Minden mező automatikusan mentődik.
// [kulcs, cél, a füzetben alatta álló fejezetek, melyik oldal(ak)hoz tartozik]
const EF_CELOK = [
    ['vedelem', 'Pénzügyi védelem Önnek és családjának', 'Vagyonfelépítés, befektetés', ['felelos', 'vagyon']],
    ['egeszseg', 'Optimális védelem betegség vagy baleset esetén', 'Felelősségteljes élet, Vagyonfelépítés, befektetés', ['felelos', 'vagyon']],
    ['vagyonved', 'Megszerzett vagyon védelme', 'Vagyonfelépítés, befektetés', ['felelos', 'vagyon']],
    ['lakas', 'Saját lakás vagy családi ház', 'Saját otthon, Vagyonfelépítés, befektetés', ['otthon', 'vagyon']],
    ['gyerek', 'Gyermekek aktív támogatása (továbbtanulás, lakás stb.)', 'Gyermekeink jövője, Vagyonfelépítés, befektetés', ['gyerek', 'vagyon']],
    ['nyugdij', 'Megszokott életminőség nyugdíjas évei alatt', 'Gondtalan nyugdíjas évek, Vagyonfelépítés, befektetés', ['nyugdij', 'vagyon']],
    ['toke', 'Rendelkezésre álló tőke optimális befektetése', 'Vagyonfelépítés, befektetés', ['vagyon']],
    ['ado', 'Adókedvezmények, állami támogatások kihasználása', 'Vagyonfelépítés, befektetés', ['vagyon']],
    ['kiadas', 'Rendszeres kiadások, aktuális vágyak megvalósítása (utazás, hobbi, vásárlás)', 'Vagyonfelépítés, befektetés', ['vagyon']]
];
const EF_K = 'elemzo/';
// fejezetnyitó sáv a füzetből: bal oldalt ciánkék ferde mező a címmel, jobbra a fotó
const efSav = (cim, kep) => `<div class="ef-sav"><img src="${EF_K}${kep}.jpg?v=2" alt=""><div class="ef-sav-c"><h2>${cim}</h2></div></div>`;
// A füzet nyugdíj-ábrája: munkabér-vonal, a nyugdíjba vonuláskor leeső állami nyugdíj, és a kívánt szint
// közötti rés (öngondoskodás). A nyugdíjkorhatár és a kívánt % a beírt adatokból jön.
function efNyugdijAbra(a){
    const kor = Math.min(75, Math.max(55, efSzam(a['ny.kor']) || 65)), pct = Math.min(150, Math.max(40, efSzam(a['ny.szazalek']) || 100));
    const X = v => 50 + (v - 20) / 65 * 560, Y = v => 220 - v * 130;          // v: a nyugdíj előtti bér arányában
    const ber = 1, allami = .5, kell = pct / 100;
    const xk = X(kor), xv = X(85);
    const fmt = n => n ? efFt(n) + ' Ft' : '';
    const mb = efSzam(a['ny.munkaber']);
    return `<svg viewBox="0 0 640 265" class="ef-nyabra-svg" role="img" aria-label="Nyugdíj előtti és utáni jövedelem">
        <path d="M50 236V20" stroke="#111" stroke-width="2"/><path d="M44 28l6-12 6 12z" fill="#111"/><path d="M50 236H620" stroke="#111" stroke-width="2"/><path d="M612 230l12 6-12 6z" fill="#111"/>
        ${[20, 30, 40, 50, 60, 70, 80].map(v => `<text x="${X(v)}" y="254" text-anchor="middle" font-size="12" fill="#333">${v}</text>`).join('')}
        <path d="M${xk} ${Y(kell)}H${xv}V${Y(allami)}H${xk}z" fill="#29b8db" opacity=".16"/>
        <path d="M${xk} ${Y(allami)}H${xv}V236H${xk}z" fill="#0b3a6e" opacity=".07"/>
        <path d="M${X(20)} ${Y(.62)}L${xk} ${Y(ber)}" stroke="#e6007e" stroke-width="3" fill="none"/>
        <path d="M${xk} ${Y(ber)}V${Y(allami)}H${xv}" stroke="#e6007e" stroke-width="3" fill="none"/>
        <path d="M${xk} ${Y(kell)}H${xv}" stroke="#111" stroke-width="3"/>
        <text x="${(xk + xv) / 2}" y="${(Y(kell) + Y(allami)) / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#0b3a6e">Öngondoskodás</text>
        <text x="${(xk + xv) / 2}" y="${(Y(allami) + 236) / 2 + 5}" text-anchor="middle" font-size="13" fill="#333">Állami nyugdíj</text>
        <path d="M${xk} 236v6" stroke="#0b3a6e" stroke-width="2"/><text x="${xk}" y="232" dx="-6" text-anchor="end" font-size="11" font-weight="700" fill="#0b3a6e">nyugdíj: ${kor} év</text>
        <text x="${X(28)}" y="${Y(.62) - 40}" font-size="13" fill="#333">Egyéb jövedelem: ${esc(fmt(efSzam(a['ny.egyeb'])) || '…')}</text>
        <text x="${X(28)}" y="${Y(.62) + 34}" font-size="13" fill="#333">Munkabér: ${esc(fmt(mb) || '…')}</text>
        <text x="${xv}" y="${Y(kell) - 8}" text-anchor="end" font-size="11" fill="#333">kívánt szint: ${pct}%${mb ? ' ≈ ' + efFt(mb * pct / 100) + ' Ft' : ''}</text>
    </svg>`;
}
// A füzet piramisa: a három tulajdonság sorrendje egy háromszög csúcsain (1 – nagyon fontos … 3 – kevésbé).
function efPiramis(j, cim, szin){
    const a = efA(), sarok = (t, cls) => `<div class="ef-pir-s ${cls}"><span>${t}</span>${efJel(`va.rang${j}.${t}`, ['1', '2', '3'], { egy: 1 })}</div>`;
    return `<div class="ef-pir"><b class="ef-pir-cim">${cim}</b><div class="ef-pir-ter">
        <svg viewBox="0 0 200 170" class="ef-pir-svg"><path d="M100 8 192 162H8z" fill="${szin}"/><text x="100" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${cim.split(' ')[0]}</text><text x="100" y="134" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${cim.split(' ').slice(1).join(' ')}</text></svg>
        ${sarok('hozzáférhetőség', 'fent')}${sarok('hozam', 'bal')}${sarok('biztonság', 'jobb')}</div></div>`;
}
const efIdezet = (t, ki) => `<p class="ef-idezet">»${t}« <span>${ki}</span></p>`;
// Az oldalak a papíros füzet oldalait követik, ugyanabban a sorrendben.
const EF_FEJ = [
    ['torodik', 'Törődik pénzügyeivel?', ['kezdes', 'celok']], ['kapcs', 'Banki, biztosítói kapcsolatok', ['kapcs']],
    ['otthon', 'Saját otthon', ['otthon']], ['gyerek', 'Gyermekeink jövője', ['gyerek']], ['nyugdij', 'Gondtalan nyugdíjas évek', ['nyugdij']],
    ['felelos', 'Felelősségteljes élet', ['felelos']], ['vagyon', 'Vagyonfelépítés, befektetés', ['vagyon']], ['koltseg', 'Költségvetés', ['koltseg']],
    ['piramis', 'Vagyoni piramis', ['piramis']], ['lepesek', 'Következő lépések', ['lepesek']], ['osszegzes', 'Összefoglaló az ügyfélnek', ['osszegzes']], ['karrier', 'Álmai munkája · Ajánlás', ['ajanlas']],
    ['szemelyes', 'Személyes adatok', ['szemelyes']], ['vallalkozo', 'Vállalkozói elemzés', ['vallalkozo']]
];
const efLap = id => (EF_FEJ.find(x => x[0] === id && id !== 'szemelyes') || EF_FEJ[0])[2].map(efFejHtml).join('');
const EF_KIADASOK = ['Lakbér / lakáshitel', 'Rezsi költség (víz, áram, fűtés stb.)', 'Telefon / mobiltelefon / TV / internet', 'Berendezés / felújítás / egyéb költségek',
    'Gépjármű (biztosítás, hitel, benzin, karbantartás)', 'Élet- / nyugdíjbiztosítás / egyéni biztosítás / baleset- és munkaképtelenségi biztosítás', 'Lakásbiztosítás',
    'Élelmiszer / háztartási költségek', 'Zsebpénz (minden családtag)', 'Testápolás / kozmetikumok / wellness', 'Ruházkodás / tisztítás', 'Sport / fitness bérletek',
    'Hobbik / mozi / kirándulás / étterem / koncert', 'Ajándékozás (karácsony, születésnapok, esküvő)', 'Hitelek / kötelezettségek / külső levonások', 'Áruhitel',
    'Banki megtakarítás / befektetés / lakáskassza / tőkebefektetés', 'Háziállatokra fordított kiadások', 'Folyóiratok / előfizetések', 'Tartásdíj',
    'Tankönyvek / osztálykirándulások / iskolai kötelezettségek', 'Közlekedési költségek (gyermek, élettárs)', 'Tartalékok (nyaralás, beszerzések, autó, tőke)', 'Egyéb költségek + 10% ingadozó tartalék'];
let efI = null, efFej = 'torodik', efMentT = null, efQ = 0;
let efUgyfel = false,   // az Ügyfél-mód megszűnt (a régi beállítás sem kapcsolja be)
    efEgyes = !!store.load('sf_ef_egyes', false), efNavKicsi = !!store.load('sf_ef_navkicsi', false);
const efA = () => registry[efI].elemzofuzet.a;
const efSzam = v => { const n = parseFloat(String(v || '').replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const efFt = n => Math.round(n).toLocaleString('hu-HU').replace(/ /g, ' ');
// ---- mező-segédek (data-ef = kulcs) ----
// Ezres tagolás (490000 → 490 000), csak ha a mező tisztán szám.
const efTagol = v => { const t = String(v ?? '').trim(); if(!/^-?[\d\s]+([.,]\d+)?$/.test(t)) return t;
    const [eg, tiz] = t.replace(/\s/g, '').split(/[.,]/); return eg.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (tiz != null ? ',' + tiz : ''); };
// Gyorsgombok a gyakori összegekhez (beírás helyett egy koppintás).
const EF_GYORS = { 'cel.havi_tol': [10000, 20000, 30000, 50000], 'cel.havi_ig': [30000, 50000, 100000, 150000], 'ny.kivant': [50000, 100000, 150000, 200000],
    'fe.osszeg': [5000, 10000, 15000, 20000], 'gy.havi': [10000, 20000, 30000, 50000] };
function efInp(k, cim, o = {}){
    const v = efA()[k] || '', lep = o.szam && o.me === 'év';
    const mezo = o.sor ? `<textarea class="ef-in" data-ef="${k}" rows="${o.sor}">${esc(v)}</textarea>`
        : `<input class="ef-in${o.szam ? ' szam' : ''}" data-ef="${k}" value="${esc(o.szam ? efTagol(v) : v)}"${o.szam ? ' inputmode="decimal"' : ''}${o.tip ? ` type="${o.tip}"` : ''} placeholder="${esc(o.ph || '')}">`;
    const gyors = EF_GYORS[k] ? `<span class="ef-gyors">${EF_GYORS[k].map(x => `<button type="button" data-efgyors="${k}" data-v="${x}">${efFt(x)}</button>`).join('')}</span>` : '';
    return `<label class="ef-mezo${o.szeles ? ' szeles' : ''}">${cim ? `<span>${cim}</span>` : ''}<span class="ef-in-k">${lep ? `<button type="button" class="ef-lep" data-eflep="${k}" data-d="-1">−</button>` : ''}${mezo}${lep ? `<button type="button" class="ef-lep" data-eflep="${k}" data-d="1">+</button>` : ''}${o.me ? `<em>${o.me}</em>` : ''}</span>${gyors}</label>`;
}
// Egy mező értékének beállítása kódból (gyorsgomb, léptető) – ugyanúgy, mintha begépelték volna.
function efErtek(k, v){ const el = document.querySelector(`.ef [data-ef="${CSS.escape(k)}"]`); if(!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
document.addEventListener('focusout', e => { const t = e.target; if(efI == null || !t.matches || !t.matches('.ef .ef-in.szam[data-ef]')) return;
    const f = efTagol(t.value); if(f !== t.value){ t.value = f; efA()[t.dataset.ef] = f; efMent(); } });
function efJel(k, opciok, o = {}){
    const v = efA()[k], tobb = !o.egy, sel = x => tobb ? (Array.isArray(v) && v.includes(x)) : v === x;
    return `<div class="ef-chipek">${opciok.map(x => `<button type="button" class="ef-chip${sel(x) ? ' on' : ''}" data-efj="${k}" data-efv="${esc(x)}" data-efegy="${tobb ? '' : '1'}">${esc(x)}</button>`).join('')}</div>`;
}
const efIN = (k, cim) => `<div class="ef-mezo ef-in-sor"><span>${cim}</span>${efJel(k, ['Igen', 'Nem'], { egy: 1 })}</div>`;
const efKot = (belso, cim) => `<div class="ef-kot"><span class="ef-kot-c">${cim || 'Kötelező'}</span>${belso}</div>`;
// táblázat: sorok × oszlopok, kulcs: prefix.sor.oszlop; az első oszlop jelölő (van-e ilyen)
function efTabla(pre, sorok, oszl){
    return `<div class="ef-tabla-k"><table class="ef-tabla"><thead><tr><th></th>${oszl.map(([, n]) => `<th>${n}</th>`).join('')}<th class="ef-nalam-th" title="Velem (az OVB-n keresztül) kötött szerződés">Nálam</th></tr></thead><tbody>
        ${sorok.map(([s, n]) => { const van = !!efA()[`${pre}.${s}.van`], nalam = !!efA()[`${pre}.${s}.nalam`];
            return `<tr class="${van ? 'van' : ''}"><td><button type="button" class="ef-van${van ? ' on' : ''}" data-efvan="${pre}.${s}.van">${van ? '✓' : ''}</button>${esc(n)}</td>
            ${oszl.map(([o]) => `<td><input class="ef-in" data-ef="${pre}.${s}.${o}" value="${esc(efA()[`${pre}.${s}.${o}`] || '')}"></td>`).join('')}
            <td class="ef-nalam-td"><button type="button" class="ef-nalam${nalam ? ' on' : ''}" data-efvan="${pre}.${s}.nalam" title="Velem kötött szerződés">${nalam ? '✓ Nálam' : 'Nálam?'}</button></td></tr>`; }).join('')}
    </tbody></table></div>`;
}
const efOsszeg = (lista) => lista.reduce((s, k) => s + efSzam(efA()[k]), 0);
function efSzamol(){
    const a = efA();
    const bev = p => ['netto', 'egyeb', 'csaladi'].reduce((s, k) => s + efSzam(a[`kv.${p}.${k}`]), 0);
    const bevO = bev('u') + bev('p'), kiad = efOsszeg(EF_KIADASOK.map((_, i) => `kv.k${i}`));
    const ki = { 'bev.u': bev('u'), 'bev.p': bev('p'), 'bev': bevO, 'kiad': kiad, 'kiad10': kiad * 1.1, 'szabad': bevO - kiad };
    document.querySelectorAll('.ef [data-efcalc]').forEach(el => { const v = ki[el.dataset.efcalc]; el.textContent = v ? efFt(v) + ' Ft' : '–'; el.classList.toggle('neg', v < 0); });
    // nyugdíj: a kívánt havi kiegészítés tőkeigénye
    const hav = efSzam(a['ny.kivant']), evek = a['ny.nem'] === 'Nő' ? 18 : 14;
    const t = document.querySelector('.ef [data-efcalc="nytoke"]');
    if(t) t.textContent = hav ? `${efFt(hav * 12 * evek)} Ft (${efFt(hav)} Ft × 12 hó × ${evek} év)` : 'Add meg a kívánt havi összeget';
    const kva = document.querySelector('.ef [data-efkvabra]'); if(kva) kva.innerHTML = efKvAbraHtml(a);
    const nym = document.querySelector('.ef [data-efnymondat]'); if(nym){ const m = efNyMondat(a); nym.innerHTML = m; nym.hidden = !m; }
}
// Költségvetés sávokban + a legnagyobb kiadások.
function efKvAbraHtml(a){
    const bev = ['u', 'p'].reduce((s, p) => s + ['netto', 'egyeb', 'csaladi'].reduce((t, k) => t + efSzam(a[`kv.${p}.${k}`]), 0), 0);
    const kiad = EF_KIADASOK.reduce((s, _, i) => s + efSzam(a['kv.k' + i]), 0), szabad = bev - kiad;
    if(!bev && !kiad) return '<p class="ef-tipp">A költségvetés kitöltése után itt látszik a havi mérleg.</p>';
    const max = Math.max(bev, kiad, Math.abs(szabad), 1), sav = (n, v, cls) => `<div class="ef-sav2"><span>${n}</span><i><b class="${cls}" style="width:${Math.max(2, Math.abs(v) / max * 100)}%"></b></i><em>${efFt(v)} Ft</em></div>`;
    const top = EF_KIADASOK.map((n, i) => [n, efSzam(a['kv.k' + i])]).filter(x => x[1]).sort((x, y) => y[1] - x[1]).slice(0, 5);
    return `<div class="ef-kv2">${sav('Bevétel', bev, 'bev')}${sav('Kiadás', kiad, 'kiad')}${sav('Szabad jövedelem', szabad, szabad < 0 ? 'neg' : 'szab')}</div>
        ${top.length ? `<div class="ef-kv2-top"><b>A legnagyobb kiadások</b>${top.map(([n, v]) => `<div><span>${esc(n.split(' (')[0])}</span><em>${efFt(v)} Ft</em><i style="width:${v / kiad * 100}%"></i></div>`).join('')}</div>` : ''}`;
}
// A nyugdíj-rés egy mondatban – ügyfélnek érthetően.
function efNyMondat(a){
    const mb = efSzam(a['ny.munkaber']) || efSzam(a['kv.u.netto']), pct = efSzam(a['ny.szazalek']) || 100; if(!mb) return '';
    const cel = mb * pct / 100, allami = mb * .5, res = cel - allami;
    return res > 0 ? `Ha az állami nyugdíj a mostani nettó bére kb. fele lesz (≈ ${efFt(allami)} Ft), a kívánt ${efFt(cel)} Ft-os szinthez havonta kb. <b>${efFt(res)} Ft</b> hiányzik.` : '';
}
// ---- VAGYONI PIRAMIS ----
// A témakörök alulról (védelem) felfelé (vagyonépítés). Az állapot a „Banki, biztosítói kapcsolatok”
// oldalból jön (van szerződés → máshol, „Nálam” → nálam, semmi → hiányzik), kattintással felülbírálható.
// Az OVB elemzőfüzet vagyoni piramisa: alul a vagyon biztosítása (csoportokban), középen a felépítése, felül a kiépítése.
// [szint, [[csoportcím vagy null, [[id, név, forrás-sorok a „Banki, biztosítói kapcsolatok” oldalról]]]]]
const EF_PIR = [
    ['Vagyon biztosítása', [
        ['Munkaerő biztosítás – védelem a kockázat ellen', [['onseg', 'Önsegélyező pénztár', ['mt.onseg']], ['baleset', 'Balesetvédelem', ['kb.baleset']],
            ['kritikus', 'Kritikus betegségek biztosítása', ['kb.kritikus']]]],
        ['Hátramaradottak biztosítása', [['hatra', 'Kockázati életbiztosítás', ['kb.elet']]]],
        ['Meglévő értékek biztosítása', [['auto', 'Kötelező / CASCO', ['kb.kgfb', 'kb.casco']], ['lakasb', 'Lakás, ház, épület', ['kb.lakas', 'kb.ingosag', 'kb.tarsashaz']],
            ['jogved', 'Jogvédelem / felelősségbiztosítás', ['kb.jogvedelem', 'kb.felelos']]]]]],
    ['Vagyon felépítése', [[null, [['otthon', 'Saját ház, lakás', ['mt.lakast']]]], [null, [['gyerek', 'Gyermek jövő', []]]],
        [null, [['nyugdij', 'Nyugdíj-előgondoskodás', ['mt.nyugdij', 'mt.onkentes', 'mt.nyesz']]]], [null, [['megtak', 'Szabad felhasználású megtakarítás', ['mt.elet', 'mt.ul']]]]]],
    ['Vagyon kiépítése', [[null, [['befektetes', 'Egyösszegű befektetés, eseti díjbefizetés', ['bf.betet', 'bf.tbsz', 'bf.ertekpapir']]]]]]
];
// a piramis összes tétele egy listában: [{ id, n, f, szint, csop }]
const efPirElemek = () => EF_PIR.flatMap(([szint, cs]) => cs.flatMap(([csop, el]) => el.map(([id, n, f]) => ({ id, n, f, szint, csop }))));
const EF_PIR_ALL = { nalam: ['Nálam', 'Velem kötött szerződés'], mashol: ['Máshol', 'Van szerződése, de nem nálam – átnézhető'], hianyzik: ['Hiányzik', 'Itt tudok segíteni'], nem: ['Nem releváns', 'Nem érinti'] };
const EF_PIR_CEL = { vedelem: 'hatra', egeszseg: 'baleset', vagyonved: 'lakasb', lakas: 'otthon', gyerek: 'gyerek', nyugdij: 'nyugdij', ado: 'nyugdij', kiadas: 'megtak', toke: 'befektetes' };
function efPirAllapot(id, forras, a = efA()){
    const kezi = a['pir.' + id]; if(kezi) return [kezi, true];
    if(forras.some(k => a[k + '.nalam'])) return ['nalam', false];
    if(forras.some(k => a[k + '.van'])) return ['mashol', false];
    return ['hianyzik', false];
}
function efPiramisHtml(ugyfelnek){
    const a = efA(), fontos = {};
    const kiv = efKivCelok(a);
    Object.entries(EF_PIR_CEL).forEach(([c, b]) => { if(kiv.includes(c)) fontos[b] = 3; });
    const db = { nalam: 0, mashol: 0, hianyzik: 0, nem: 0 };
    const gomb = ([id, n, f], kis) => { const [all, kezi] = efPirAllapot(id, f); db[all]++;
        return `<button type="button" class="ef-pir2-b ${all}${kis ? ' kis' : ''}" data-efpir="${id}" title="${esc(EF_PIR_ALL[all][1])}${kezi ? ' (kézzel állítva)' : ''} – kattintásra vált">
            ${fontos[id] >= 2 ? '<i class="ef-pir2-csillag" title="Az ügyfélnek fontos cél">★</i>' : ''}<b>${n}</b><small>${EF_PIR_ALL[all][0]}${kezi && !ugyfelnek ? ' ✎' : ''}</small></button>`; };
    const sorok = EF_PIR.slice().reverse().map(([szint, csop], i) => `<div class="ef-pir2-sor sz${i}"><span class="ef-pir2-szint">${szint}</span>
        <div class="ef-pir2-blokkok">${csop.map(([cim, el]) => cim ? `<div class="ef-pir2-csop"><h5>${cim}</h5>${el.map(x => gomb(x, true)).join('')}</div>` : gomb(el[0])).join('')}</div></div>`).join('');
    const ossz = db.nalam + db.mashol + db.hianyzik;
    return `<div class="ef-pir2${ugyfelnek ? ' nagy' : ''}">${sorok}</div>
        <div class="ef-pir2-ossz"><span class="nalam">${db.nalam} rendben nálam</span><span class="mashol">${db.mashol} máshol – átnézhető</span><span class="hianyzik">${db.hianyzik} hiányzik</span>
        <b>${ossz ? `${ossz} témakörből ${db.mashol + db.hianyzik} témakörben tudok segíteni` : ''}</b></div>`;
}
function efPiramisMutat(){
    const r = registry[efI];
    const v = document.createElement('div'); v.className = 'ef-pir2-vetit';
    v.innerHTML = `<button type="button" class="ef-x" data-x title="Bezárás (Esc)">✕</button><h2>${esc(r.name || '')} – vagyoni piramis</h2>${efPiramisHtml(true)}`;
    document.body.appendChild(v);
    const ki = () => { v.remove(); removeEventListener('keydown', bill, true); if(document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    const bill = e => { if(e.key === 'Escape'){ e.stopPropagation(); ki(); } };
    addEventListener('keydown', bill, true);
    v.addEventListener('click', e => { if(e.target.closest('[data-x]')) ki(); });
    if(v.requestFullscreen) v.requestFullscreen().catch(() => {});
}
// „+ Részletes kérdések” – a teljes (nem rövidített) elemzőfüzet kérdései fejezetenként lenyitva.
// Nyitva marad, ha van benne kitöltött mező, vagy ha kinyitottad.
const efBovNyit = new Set();
function efBov(id, html){
    const a = efA(), kulcsok = [...html.matchAll(/data-ef(?:j|van)?="([^"]+)"/g)].map(m => m[1]);
    const db = [...new Set(kulcsok)].filter(k => { const v = a[k]; return Array.isArray(v) ? v.length : String(v ?? '').trim(); }).length;
    return `<details class="ef-bov" data-efbov="${id}"${db || efBovNyit.has(id) ? ' open' : ''}><summary><span>+ Részletes kérdések</span><em>${db ? db + ' kitöltve' : 'a teljes elemzőfüzetből'}</em></summary><div class="ef-bov-b">${html}</div></details>`;
}
const efInSor = (k, cim, o = {}) => `<div class="ef-insor">${efInp(k, cim, o)}</div>`;
// Gyermekek jövője: a kiadások görbéje a beírt mérföldkövekkel (év múlva, összeg).
const EF_GY_MK = [['jogsi', 'Jogosítvány / autó'], ['tanul', 'Tanulmányok'], ['eletkezdet', 'Életkezdet'], ['eskuvo', 'Esküvő'], ['lakas', 'Saját lakás']];
function efGyerekAbra(a){
    const X = e => 50 + Math.min(25, Math.max(0, e)) / 25 * 560;
    const pont = EF_GY_MK.map(([k, n], i) => ({ n, ev: efSzam(a[`gy.mk.${k}.ev`]), ft: efSzam(a[`gy.mk.${k}.ft`]), i })).filter(p => p.ev || p.ft);
    const ossz = pont.reduce((s, p) => s + p.ft, 0);
    const gorbe = Array.from({ length: 26 }, (_, e) => `${X(e)},${(208 - Math.pow(e / 25, 2.2) * 170).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 640 260" class="ef-nyabra-svg" role="img" aria-label="A gyermekekkel kapcsolatos kiadások">
        <path d="M50 226V16" stroke="#111" stroke-width="2"/><path d="M44 24l6-12 6 12z" fill="#111"/><path d="M50 226H620" stroke="#111" stroke-width="2"/><path d="M612 220l12 6-12 6z" fill="#111"/>
        <text x="58" y="20" font-size="11" fill="#555">Kiadások</text><text x="618" y="214" text-anchor="end" font-size="11" fill="#555">Évek múlva</text>
        ${[0, 5, 10, 15, 20, 25].map(e => `<text x="${X(e)}" y="244" text-anchor="middle" font-size="12" fill="#333">${e}</text>`).join('')}
        <polyline points="${gorbe}" fill="none" stroke="#0b3a6e" stroke-width="3"/>
        ${pont.filter(p => p.ev).map(p => { const x = X(p.ev), y = 208 - Math.pow(Math.min(25, p.ev) / 25, 2.2) * 170;
            return `<circle cx="${x}" cy="${y}" r="6" fill="#e6007e"/><text x="${x}" y="${y - (p.i % 2 ? 26 : 12)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0b3a6e">${esc(p.n)}${p.ft ? ' · ' + esc(efFt(p.ft)) + ' Ft' : ''}</text>`; }).join('')}
        <rect x="330" y="196" width="270" height="24" fill="#29b8db"/><text x="465" y="212" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff">${ossz ? 'Összesen: ' + efFt(ossz) + ' Ft' : 'Jellemzően 6 000 000 – 15 000 000 Ft'}</text>
    </svg>`;
}
// A vállalkozói elemzés csak vállalkozónál (vagy kézzel bekapcsolva) jelenik meg.
const efVallalkozo = () => { const a = efA(); return a['vl.be'] === '1' || /vállalkoz/i.test(String(a['sz.u.jogviszony'] || '')); };
// a Személyes adatok fejezet nem kell: azt a hivatalos portálra vezetik fel (a korábban beírt adat megmarad)
// a lapozás sora: a Vállalkozói elemzés csak vállalkozónál (vagy ha épp azon állunk) van benne; a menüben mindig látszik
const efLapok = () => EF_FEJ.filter(x => x[0] !== 'szemelyes' && (x[0] !== 'vallalkozo' || efVallalkozo() || efFej === 'vallalkozo'));
const efMenuLapok = () => EF_FEJ.filter(x => x[0] !== 'szemelyes');
const EF_NAPOK = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'], EF_SAVOK = ['8:00–12:00', '12:00–16:00', '16:00–20:00'];
// ---- fejezetek ----
function efFejHtml(f){
    const a = efA();
    if(f === 'piramis') return `<h2 class="ef-h">Vagyoni piramis</h2>
        <p class="ef-tipp">A pénzügyi élet témakörei alulról – a biztonságtól – felfelé, a vagyonépítésig. A színek a „Banki, biztosítói kapcsolatok” oldalból jönnek (a „Nálam” jelölővel); egy mezőre kattintva kézzel is állíthatod. A ★ az ügyfélnek fontos célokat jelöli.</p>
        <div class="ef-pir2-gombok"><button type="button" class="btn primary" data-efpirmutat>⛶ Megmutatom az ügyfélnek</button>
            <span class="ef-pir2-jel">${Object.entries(EF_PIR_ALL).map(([k, [n]]) => `<i class="${k}"></i>${n}`).join('')}</span></div>
        ${efPiramisHtml(false)}`;
    if(f === 'kezdes') return `${efSav('Törődik<br>pénzügyeivel?', 'torodik')}
        <div class="ef-racs3 ef-fejadat">${efInp('ugyfel', 'Ügyfél')}${efInp('ajanlo', 'Ajánló')}${efInp('tanacsado', 'Tanácsadó')}</div>
        ${efInp('tajekoztatas', 'Kitől kapott pénzügyi tájékoztatást az utóbbi időszakban?', { sor: 2, szeles: 1 })}
        <div class="ef-mezo"><span>Ön honnan tájékozódik a pénzügyeit illetően?</span>${efJel('honnan', ['Internet', 'Könyvelő', 'Bank / biztosító', 'Család / ismerősök', 'Televízió', 'Személyes utánajárás'])}</div>
        <div class="ef-racs2">${efIN('voltelemzes', 'Került-e sor személyes pénzügyi elemzésre?')}${efInp('voltceg', 'Cég neve')}</div>
        ${efBov('kezdes', `${efIdezet('Jobb a pénzről egy órát beszélgetni, mint egy hónapot dolgozni érte.', 'André Kostolany alapján')}
            ${efInp('tf.legutobbi', 'Legutóbbi tájékozódásakor milyen témákról volt szó? Mivel kapcsolatban volt szüksége pénzügyi információra?', { sor: 3, szeles: 1 })}
            <div class="ef-mezo"><span>Ki végezte a személyes pénzügyi elemzést?</span>${efJel('tf.elemzes', ['Bank által', 'Biztosító által', 'Közvetítő által', 'Nem volt részem személyes pénzügyi elemzésben'])}</div>
            <div class="ef-racs3">${efInp('tf.bank_ceg', 'Bank neve')}${efInp('tf.bizt_ceg', 'Biztosító neve')}${efInp('tf.kozv_ceg', 'Közvetítő neve')}</div>`)}`;
    if(f === 'celok') return `<span class="ef-kot-jel">A bekeretezett mezők kitöltése kötelező!</span>
        <h4 class="ef-cel-cim">Kérjük, az alábbi célok és vágyak közül a három legfontosabbat állítsa sorrendbe!</h4>
        <p class="ef-tipp"><b>1.</b> Menjetek végig minden képen, és pontozzátok: <b>3</b> – nagyon fontos · <b>2</b> – fontos · <b>1</b> – kevésbé fontos · <b>0</b> – nem érint.
            <b>2.</b> Utána kérdezd meg, melyik a <b>két legfontosabb</b> – kattints a képére vagy a kártyájára. Ezekhez tartozó fejezetek kitöltése kötelező, a bal oldali listában ★ jelzi őket.
            <span class="ef-kiv-db">Kiválasztva: <b>${efKivCelok(a).length}/${EF_KIV_MAX}</b></span></p>
        ${efKot(`<div class="ef-celok">${EF_CELOK.map(([k, n, al], j) => { const v = String(a['cel.' + k] ?? ''), ki = efKivCelok(a).indexOf(k);
            return `<div class="ef-cel${ki >= 0 ? ' fontos kiv' : ''}" data-efkiv="${k}" title="${ki >= 0 ? 'Kiválasztva – kattintásra visszavonod' : 'Kattints, ha ez az egyik legfontosabb cél'}"><div class="ef-cel-fej">${ki >= 0 ? `<span class="ef-kiv-jel">★ ${ki + 1}.</span>` : ''}<img src="${EF_K}cel${j + 1}.jpg?v=2" alt="">
            <div class="ef-cel-szov"><b>${esc(n)}</b><em>${esc(al)}</em></div>
            <div class="ef-pont">${[3, 2, 1, 0].map(p => `<button type="button" class="${v === String(p) ? 'on' : ''}" data-efcel="${k}" data-efp="${p}"><i>${p}</i><s></s></button>`).join('')}</div></div></div>`; }).join('')}</div>
            <div class="ef-racs2">${efInp('cel.havi_tol', 'Céljai elérése érdekében havonta mennyit kész öngondoskodásra költeni? – tól', { szam: 1, me: 'Ft' })}${efInp('cel.havi_ig', '– ig', { szam: 1, me: 'Ft' })}</div>
            ${efInp('cel.mikortol', 'Mikortól szeretne elkezdeni felkészülni céljainak elérésére?')}`, 'Kötelező mezők')}`;
    if(f === 'kapcs') return `<h2 class="ef-h">Jelenlegi banki, biztosítói kapcsolatok?</h2>
        <p class="ef-tipp">Pipáld ki, ami van, és töltsd ki a sorát. Ha egy szerződést meg szeretne szüntetni, jelezze a megjegyzésben.</p>
        <h4>Kockázati biztosítások</h4>${efTabla('kb', [['elet', 'Kockázati életbiztosítás'], ['baleset', 'Balesetbiztosítás'], ['kgfb', 'Kötelező (KGFB)'], ['casco', 'CASCO'], ['lakas', 'Lakás, ház / ingóság biztosítás']],
            [['szerzodo', 'Szerződő'], ['tarsasag', 'Társaság'], ['dij', 'Díj / gyak.'], ['evf', 'Évforduló'], ['info', 'Egyéb információ'], ['megj', 'Megjegyzés / kivel kötötte, miért?']])}
        <h4>Megtakarítás</h4>${efTabla('mt', [['elet', 'Életbiztosítás'], ['ul', 'UL biztosítás'], ['lakast', 'Lakástakarékpénztár'], ['nyugdij', 'ÖNYP / NYESZ / EP / nyugdíjbiztosítás']],
            [['szerzodo', 'Szerződő'], ['tarsasag', 'Társaság'], ['dij', 'Havidíj'], ['kezdet', 'Kezdet'], ['lejarat', 'Lejárat'], ['cel', 'Célja'], ['megj', 'Megjegyzés / kivel kötötte, miért?']])}
        <h4>Befektetések</h4>${efTabla('bf', [['betet', 'Betét / TBSZ / ÉP számla']],
            [['szerzodo', 'Szerződő'], ['tarsasag', 'Társaság'], ['osszeg', 'Összeg'], ['idotav', 'Időtáv'], ['cel', 'Célja'], ['megj', 'Megjegyzés / kivel kötötte, miért?']])}
        <h4>Folyószámlák</h4>${efTabla('fsz', [['fsz', 'Folyószámla']],
            [['tulaj', 'Számlatulajdonos'], ['tarsasag', 'Társaság'], ['dij', 'Számlavezetési díj / hó'], ['info', 'Egyéb információ (csomag, kamat)'], ['megj', 'Megjegyzés']])}
        <h4>Hitel, lízing</h4>${efTabla('hit', [['h1', '1. hitel'], ['h2', '2. hitel'], ['h3', '3. hitel']],
            [['szerzodo', 'Szerződő'], ['tartozas', 'Aktuális tartozás'], ['osszeg', 'Összeg'], ['torl', 'Havi törlesztő'], ['kezdet', 'Kezdet'], ['lejarat', 'Lejárat'], ['kamat', 'Kamat'], ['megj', 'Megjegyzés']])}
        ${efInp('kp.elegedettseg', 'Melyik programjával elégedett, elégedetlen vagy semleges (+, −, 0)? Mi tetszik a leginkább és mi a legkevésbé?', { sor: 2, szeles: 1 })}
        ${efIN('kp.felulvizsgal', 'Szeretné-e, hogy szakértőink felülvizsgálják fenti programjait?')}
        ${efBov('kapcs', `<p class="ef-tipp">A teljes füzet további szerződéstípusai.</p>
            <h4>További kockázati biztosítások</h4>${efTabla('kb', [['kritikus', 'Kritikus betegségek biztosítása'], ['felelos', 'Felelősségbiztosítás'], ['jogvedelem', 'Jogvédelem'], ['tarsashaz', 'Épület / társasház biztosítás'], ['ingosag', 'Ingóság biztosítás (külön)']],
                [['szerzodo', 'Szerződő'], ['tarsasag', 'Társaság'], ['dij', 'Havidíj'], ['evf', 'Évforduló'], ['info', 'Egyéb információ (önrész, bizt. összeg)'], ['megj', 'Megjegyzés']])}
            <h4>További megtakarítások</h4>${efTabla('mt', [['onkentes', 'Önkéntes nyugdíjpénztár'], ['nyesz', 'Nyugdíj-előtakarékossági számla'], ['egeszsegp', 'Egészségpénztár'], ['onseg', 'Önsegélyező pénztár']],
                [['szerzodo', 'Szerződő'], ['tarsasag', 'Társaság'], ['dij', 'Havidíj'], ['kezdet', 'Kezdet'], ['lejarat', 'Lejárat'], ['cel', 'Célja'], ['megj', 'Megjegyzés']])}
            <h4>További befektetések</h4>${efTabla('bf', [['tbsz', 'Tartós befektetési számla'], ['ertekpapir', 'Értékpapírszámla, részvény, kötvény, befektetési alap']],
                [['szerzodo', 'Szerződő'], ['tarsasag', 'Társaság'], ['osszeg', 'Összeg'], ['idotav', 'Időtáv'], ['cel', 'Célja'], ['megj', 'Megjegyzés']])}
            <h4>További folyószámlák és hitelek</h4>${efTabla('fsz', [['fsz2', 'Folyószámla 2.'], ['fsz3', 'Folyószámla 3.']],
                [['tulaj', 'Számlatulajdonos'], ['tarsasag', 'Társaság'], ['dij', 'Számlavezetési díj / hó'], ['info', 'Egyéb információ'], ['megj', 'Megjegyzés']])}
            ${efTabla('hit', [['h4', '4. hitel / személyi kölcsön']],
                [['szerzodo', 'Szerződő'], ['tartozas', 'Aktuális tartozás'], ['osszeg', 'Összeg'], ['torl', 'Havi törlesztő'], ['kezdet', 'Kezdet'], ['lejarat', 'Lejárat'], ['kamat', 'Kamat'], ['megj', 'Megjegyzés']])}`)}`;
    if(f === 'otthon') return `<h2 class="ef-h">Saját otthon</h2>
        <div class="ef-racs2"><div class="ef-mezo"><span>Jelenlegi lakáshelyzete</span>${efJel('ot.helyzet', ['Albérlet', 'Szülőknél', 'Saját ingatlan – tehermentes', 'Saját ingatlan – terhelt'], { egy: 1 })}${efInp('ot.helyzet_megj', '', { ph: 'részletek' })}</div>
        ${efInp('ot.alom', 'Álmai otthona', { sor: 3 })}</div>
        ${efKot(`<div class="ef-mezo"><span>Milyen ingatlannal kapcsolatos tervei vannak?</span>${efJel('ot.tervek', ['Ingatlan vásárlás', 'Építkezés', 'Hitelkiváltás', 'Végtörlesztés', 'Hitelfelvétel'])}</div>
            <div class="ef-racs2">${efInp('ot.mikorra', 'Mikorra tervezi?')}${efInp('ot.bank', 'Bank')}${efInp('ot.oner', 'Önerő nagysága', { szam: 1, me: 'eFt' })}${efInp('ot.hitelosszeg', 'Tervezett hitelösszeg', { szam: 1, me: 'eFt' })}
            ${efInp('ot.szukseges', 'Szükséges összeg nagysága', { szam: 1, me: 'eFt' })}${efInp('ot.torleszto', 'Tervezett törlesztőrészlet', { szam: 1, me: 'Ft/hó' })}${efInp('ot.hitel', 'Ebből hitel', { szam: 1, me: 'eFt' })}${efInp('ot.futamido', 'Tervezett futamidő', { me: 'év' })}</div>
            <div class="ef-racs2">${efIN('ot.csok', 'Számít CSOK-ra / egyéb állami támogatásra?')}${efIN('ot.munkaltatoi', 'Munkáltatói lakástámogatás?')}</div>`)}
        ${efBov('otthon', `<div class="ef-racs3">${efInp('ot.alberlet_dij', 'Albérlet díja', { szam: 1, me: 'eFt/hó' })}${efInp('ot.szulo_dij', 'Hozzájárulás a szülőknél', { szam: 1, me: 'eFt/hó' })}${efIN('ot.csaladi', 'Családi támogatásra számít?')}</div>
            <h4>Meglévő hitel</h4>
            <div class="ef-racs2">${efInp('ot.f_bank', 'Bank / devizanem')}${efInp('ot.f_osszeg', 'Felvett hitelösszeg', { szam: 1, me: 'eFt' })}${efInp('ot.f_tartozas', 'Aktuális tartozás', { szam: 1, me: 'eFt' })}${efInp('ot.f_torl', 'Törlesztő részlet', { szam: 1, me: 'Ft/hó' })}
            ${efIN('ot.f_pontos', 'Pontosan fizeti?')}${efInp('ot.f_csuszas', 'Ha nem, csúszás', { szam: 1, me: 'nap' })}${efIN('ot.f_segitseg', 'Igénybe vett segítséget?')}${efInp('ot.f_kitol', 'Kitől?')}</div>
            <div class="ef-mezo"><span>Kombinált?</span>${efJel('ot.f_kombi', ['Nem', 'LTP-vel', 'Életbiztosítással'], { egy: 1 })}</div>
            <div class="ef-racs2"><div><h4>Hitelt felvevő adatai</h4>${efIN('ot.h_khr', 'KHR listán szerepel?')}${efIN('ot.h_nav', 'NAV tartozás?')}${efInp('ot.h_netto', 'Nettó jövedelem', { szam: 1, me: 'eFt/hó' })}</div>
                <div><h4>Partner adatai</h4>${efIN('ot.p_khr', 'KHR listán szerepel?')}${efIN('ot.p_nav', 'NAV tartozás?')}${efInp('ot.p_netto', 'Nettó jövedelem', { szam: 1, me: 'eFt/hó' })}</div></div>
            <h4>Ingatlan adatai hitelfelvételhez, kiváltáshoz</h4>
            ${efInp('ot.i_hely', 'Elhelyezkedés')}
            <div class="ef-mezo"><span>Jellemzők</span>${efJel('ot.i_jelleg', ['Új', 'Használt', 'Tégla', 'Vályog', 'Panel', 'Lakás', 'Családi ház', 'Telek'])}</div>
            <div class="ef-racs3">${efInp('ot.i_telek', 'Telek', { szam: 1, me: 'nm' })}${efInp('ot.i_alap', 'Alapterület', { szam: 1, me: 'nm' })}${efInp('ot.i_ertek', 'Forgalmi érték', { szam: 1, me: 'mFt' })}</div>
            <div class="ef-racs3">${efIN('ot.pot', 'Pót ingatlanfedezet bevonható?')}${efInp('ot.pot_ertek', 'Forgalmi érték', { szam: 1, me: 'mFt' })}${efIN('ot.pot_teher', 'Tehermentes?')}</div>
            ${efInp('ot.pot_tulaj', 'Tulajdonos(ok)')}
            <h4>Összegzés</h4>
            <div class="ef-racs2">${efInp('ot.o_hitel', 'Mekkora hitelre lesz szüksége?', { szam: 1, me: 'mFt' })}${efInp('ot.o_torl', 'Mennyit tud a törlesztőre szánni?', { szam: 1, me: 'eFt/hó' })}
            ${efInp('ot.o_elotak', 'Mennyit tud előtakarékosságra szánni?', { szam: 1, me: 'eFt/hó' })}${efInp('ot.o_tav', 'Milyen távra szeretné felvenni a hitelt?', { szam: 1, me: 'év' })}
            ${efInp('ot.o_alberlet', 'Hasonló szintű albérlet díja?', { szam: 1, me: 'eFt/hó' })}${efInp('ot.o_jegyzet', 'Feljegyzések')}</div>
            <div class="ef-mezo"><span>Milyen elvárásai vannak a fenti programmal szemben?</span>${efJel('ot.elvaras', ['Előtörlesztési lehetőség', 'Kiszámítható törlesztő részlet', 'Egyéb'])}</div>
            ${efIN('ot.elne', 'Ha létezne az Ön elvárásainak megfelelő lehetőség, élne vele?')}`)}`;
    if(f === 'gyerek') return `<h2 class="ef-h">Gyermekeink jövője</h2>
        <div class="ef-racs4">${[1, 2, 3, 4].map(n => `<div>${efInp(`gy.${n}.nev`, `${n}. gyermek neve`)}${efInp(`gy.${n}.szul`, 'Születési idő', { tip: 'date' })}</div>`).join('')}</div>
        ${efIN('gy.tervez', 'Gyermekvállalást tervez-e a következő három évben?')}
        <div class="ef-mezo"><span>Ön elsődlegesen mely célokban szeretné gyermekeit aktívan támogatni?</span>${efJel('gy.celok', ['Továbbtanulás', 'Saját lakás', 'Esküvő', 'Életkezdés támogatása', 'Autó, jogosítvány', 'Egyéb'])}</div>
        ${efKot(`<div class="ef-racs2">${efInp('gy.ev', 'Hány év áll rendelkezésre összegyűjteni a szükséges összeget?', { szam: 1, me: 'év' })}${efInp('gy.havi', 'Mekkora összeget szán rá havonta?', { szam: 1, me: 'Ft/hó' })}
            ${efInp('gy.kiegeszit', 'Ki/kik tudják a gyermekeinek megtakarítását kiegészíteni?')}${efInp('gy.mikortol', 'Mikortól?')}</div>`)}
        ${efBov('gyerek', `${efInp('gy.kihivas', 'Amikor Ön elhagyta a szülői házat, mi jelentette a legnagyobb anyagi kihívást?', { szeles: 1 })}
            <div class="ef-mezo"><span>Hogyan tudta megoldani?</span>${efJel('gy.megoldas', ['Szülői segítség', 'Lemondtam róla', 'Hitel', 'Későbbre halasztottam', 'Fizetésből félretettem', 'Egyéb'])}</div>
            <h4>Hány év múlva jelentkeznek ezek a kiadások, és mekkora összeggel?</h4>
            <div class="ef-nyabra" data-efgyabra>${efGyerekAbra(a)}</div>
            <table class="ef-tabla kicsi"><thead><tr><th>Kiadás</th><th>Hány év múlva?</th><th>Összeg (Ft)</th></tr></thead><tbody>
            ${EF_GY_MK.map(([k, n]) => `<tr><td>${n}</td><td><span class="ef-in-k"><input class="ef-in szam" data-ef="gy.mk.${k}.ev" value="${esc(a[`gy.mk.${k}.ev`] || '')}" inputmode="decimal"><em>év</em></span></td><td><input class="ef-in szam" data-ef="gy.mk.${k}.ft" value="${esc(a[`gy.mk.${k}.ft`] || '')}" inputmode="decimal"></td></tr>`).join('')}</tbody></table>
            <div class="ef-mezo"><span>Ki tudná Önt mindebben támogatni?</span>${efJel('gy.tamogato', ['Nagyszülők', 'Keresztszülők'])}</div>
            <div class="ef-racs2">${efInp('gy.potlek', 'Mekkora a családi pótlék mértéke?', { szam: 1, me: 'eFt/hó' })}${efInp('gy.adokedv', 'Mekkora a családi adókedvezmény mértéke?', { szam: 1, me: 'eFt/hó' })}</div>
            ${efIN('gy.folytat', 'Szeretné-e, hogy gyermeke munkába állása után saját öngondoskodási programként folytassa az Ön által indított megtakarítást?')}
            <div class="ef-mezo"><span>Milyen elvárásai vannak a gyermek(ei)nek szánt megtakarítással szemben?</span>${efJel('gy.elvaras', ['Megtakarítás biztonsága', 'Rugalmasabb futamidő', 'Eseti befizetési lehetőség', 'Szabadon felhasználható', 'Szüneteltetési lehetőség', 'Biztosítási védelem', 'Kamatadó és SZJA mentesség', 'Egyéb'])}</div>
            ${efIN('gy.elne', 'Ha létezne az Ön elvárásainak megfelelő lehetőség, élne vele?')}`)}`;
    if(f === 'nyugdij') return `${efSav('Gondtalan<br>nyugdíjas<br>évek', 'nyugdij')}
        <div class="ef-racs2">${efInp('ny.kor', 'Tudja-e, hány éves korában mehet nyugdíjba?', { szam: 1, me: 'év' })}${efInp('ny.celok', 'Milyen célokat szeretne megvalósítani nyugdíjas évei alatt?')}</div>
        <div class="ef-racs2">${efInp('ny.szazalek', 'Jelenlegi nettó jövedelme hány százalékára lenne szüksége nyugdíjas éveiben?', { szam: 1, me: '%' })}
            <div class="ef-mezo"><span>Nem (a nyugdíjban töltött évekhez)</span>${efJel('ny.nem', ['Férfi', 'Nő'], { egy: 1 })}</div></div>
        <div class="ef-kalk"><div class="ef-racs2">${efInp('ny.munkaber', 'Munkabér (nettó, havi)', { szam: 1, me: 'Ft' })}${efInp('ny.egyeb', 'Egyéb jövedelem (havi)', { szam: 1, me: 'Ft' })}</div>
            <div class="ef-nyabra" data-efnyabra>${efNyugdijAbra(a)}</div>
            <p class="ef-mondat" data-efnymondat hidden></p>
            <div class="ef-racs2">${efInp('ny.kivant', 'Havi szinten elérni kívánt kiegészítés', { szam: 1, me: 'Ft' })}
            <div class="ef-mezo"><span>Ekkora tőke szükséges az eléréséhez</span><b class="ef-calc" data-efcalc="nytoke"></b></div></div>
            <div class="ef-nyevek"><div><span>Férfiak várható nyugdíjban töltött éveinek száma</span><b>14 év</b></div><div><span>Nők várható nyugdíjban töltött éveinek száma</span><b>18 év</b></div></div>
            <details class="ef-segedtabla"><summary>Segédtábla a füzetből: havi összeg → szükséges tőke (16 nyugdíjas évvel számolva)</summary>
            <table class="ef-tabla kicsi"><thead><tr><th>Havi szinten elérni kívánt összeg</th><th>Ekkora tőke szükséges az eléréséhez</th></tr></thead><tbody>
            ${[30, 50, 75, 100, 125, 150, 200, 250, 300].map(x => `<tr><td>${efFt(x * 1000)} Ft</td><td>${efFt(x * 1000 * 12 * 16)} Ft</td></tr>`).join('')}</tbody></table></details></div>
        ${efKot(`<table class="ef-tabla kicsi"><thead><tr><th></th><th>Ügyfél</th><th>Partner</th></tr></thead><tbody>
            ${[['celosszeg', 'Öngondoskodás célösszege', 'mFt'], ['ido', 'Öngondoskodásra rendelkezésre álló idő', 'év'], ['havi', 'Mekkora összeget tud havonta megtakarítani?', 'eFt']].map(([k, n, me]) =>
                `<tr><td>${n}</td>${['u', 'p'].map(p => `<td><span class="ef-in-k"><input class="ef-in szam" data-ef="ny.${p}.${k}" value="${esc(a[`ny.${p}.${k}`] || '')}" inputmode="decimal"><em>${me}</em></span></td>`).join('')}</tr>`).join('')}
            </tbody></table>`)}
        ${efInp('ny.mikortol', 'Mikortól áll rendelkezésére ez az összeg?')}
        ${efBov('nyugdij', `${efIN('ny.mnyp', 'Tagja maradt-e a magánnyugdíjpénztárnak?')}
            <table class="ef-tabla kicsi"><thead><tr><th></th><th>Ügyfél</th><th>Partner</th></tr></thead><tbody>
            ${[['kieg', 'Ön szerint mekkora havi nyugdíjkiegészítésre lesz szüksége?', 'eFt'], ['evek', 'Várhatóan nyugdíjban töltött évek száma?', 'év'], ['kezd', 'Mikortól tudja a megtakarítást elkezdeni?', '-tól']].map(([k, n, me]) =>
                `<tr><td>${n}</td>${['u', 'p'].map(p => `<td><span class="ef-in-k"><input class="ef-in" data-ef="ny.${p}.${k}" value="${esc(a[`ny.${p}.${k}`] || '')}"><em>${me}</em></span></td>`).join('')}</tr>`).join('')}</tbody></table>
            <h4>Adatok egyénre szabott nyugdíjszámításhoz</h4>
            <div class="ef-racs2">${efInp('ny.brutto', 'Bruttó jövedelem (éves)', { szam: 1, me: 'mFt' })}${efInp('ny.eltartott', '18 év alatti eltartottak száma / összes eltartott', { me: 'fő' })}${efInp('ny.szulev', 'Születési év', { szam: 1 })}${efInp('ny.miota', 'Mióta dolgozik?')}</div>
            <div class="ef-mezo"><span>Milyen elvárásai vannak egy nyugdíjmegtakarítási programmal szemben?</span>${efJel('ny.elvaras', ['Örökölhető', 'Rugalmasabb futamidő', 'Eseti befizetési lehetőség', 'Megtakarítás biztonsága', 'Szüneteltetési lehetőség', 'Államtól független', 'Kamatadó és SZJA mentesség', 'Egyéb'])}</div>
            ${efIN('ny.elne', 'Ha létezne az Ön elvárásainak megfelelő lehetőség, élne vele?')}`)}
        ${efIdezet('Nem az számít, honnan indulsz, hanem az, hogy milyen döntéseket hozol arról, hogy hová akarsz végül eljutni.', 'Anthony Robbins')}`;
    if(f === 'felelos') return `<h2 class="ef-h">Felelősségteljes élet</h2>
        <div class="ef-racs2">${efInp('fe.sajat', 'Gondoskodott-e már a saját védelméről?')}${efInp('fe.csalad', 'Gondoskodott-e már családja védelméről?')}</div>
        ${efInp('fe.ismeros', 'Történt-e ismeretségi körében komolyabb baleset, betegség? Ha igen, milyen jellegű?', { szeles: 1 })}
        <div class="ef-mezo"><span>Mi okozná a legnagyobb problémát, ha Önnel hasonló történne?</span>${efJel('fe.problema', ['Többletköltségek (hálapénz)', 'Kieső jövedelem (táppénz)', 'Ellátás színvonala (várólista)', 'Egyéb'])}</div>
        <div class="ef-mezo"><span>Hol érheti baleset Önt leginkább?</span>${efJel('fe.hol', ['Munkahely', 'Közlekedés', 'Sport', 'Háztartási munka', 'Egyéb'])}</div>
        <div class="ef-racs2">${efInp('fe.csaladszukseg', 'Mekkora összegre lenne szüksége családjának egy komolyabb baleset, betegség esetén?', { szam: 1, me: 'Ft' })}${efIN('fe.dohanyzik', 'Dohányzik?')}</div>
        <div class="ef-mezo"><span>Mely esetekre kíván leginkább felkészülni?</span>${efJel('fe.esetek', ['Baleset', 'Betegség', 'Kórházi tartózkodás', 'Közlekedési baleset', 'Műtét', 'Rokkantság', 'Gyógyulási támogatás', 'Kritikus betegségek', 'Égési sérülés', 'Csonttörés', 'Egyéb'])}</div>
        <div class="ef-racs2">${efInp('fe.osszeg', 'Mekkora összeget szán ilyen jellegű védelemre?', { szam: 1, me: 'Ft/hó' })}${efInp('fe.mikortol', 'Mikortól tudja baleset esetére bebiztosítani magát?')}</div>`;
    if(f === 'vagyon') return `<h2 class="ef-h">Vagyonfelépítés, befektetés</h2>
        ${efKot(`<div class="ef-mezo"><span>Ön milyen jellegű befektetésben vagy megtakarításban gondolkodik?</span>${efJel('va.jelleg', ['Egyösszegű befektetés', 'Rendszeres megtakarítás', 'A kettő együtt'], { egy: 1 })}</div>
            ${efInp('va.elegedett', 'Jelenlegi befektetésében / megtakarításában mi az, amivel elégedett, és mi az, amivel esetleg nem?', { sor: 2, szeles: 1 })}
            <h4>Milyen távú programban gondolkodik?</h4>
            <table class="ef-tabla kicsi"><thead><tr><th></th><th>Egyösszegű befektetés</th><th>Rendszeres megtakarítás</th></tr></thead><tbody>
            ${[['rovid', 'Rövid (3 éven belül)'], ['kozep', 'Közép (3–15 év)'], ['hosszu', 'Hosszú (min. 15 év)']].map(([k, n]) => `<tr><td>${n}</td><td><input class="ef-in" data-ef="va.${k}.e" value="${esc(a[`va.${k}.e`] || '')}" placeholder="pl. 2–3 év"></td><td><input class="ef-in" data-ef="va.${k}.r" value="${esc(a[`va.${k}.r`] || '')}" placeholder="pl. 10–15 év"></td></tr>`).join('')}
            </tbody></table>
            <h4>Állítsa fontossági sorrendbe a tulajdonságokat (1 – nagyon fontos, 3 – kevésbé fontos)</h4>
            <div class="ef-racs2 ef-pirok">${efPiramis(0, 'Egyösszegű befektetés', '#0b3a6e')}${efPiramis(1, 'Rendszeres megtakarítás', '#29b8db')}</div>
            <div class="ef-racs2">${efInp('va.egyossz', 'Mekkora összeget kíván most egyösszegben befektetni?', { szam: 1, me: 'eFt' })}${efInp('va.egyossz_mikor', 'Mikortól áll rendelkezésére?')}
            ${efInp('va.havi', 'Mekkora összeget kíván hosszú távon havonta megtakarítani?', { szam: 1, me: 'eFt' })}${efInp('va.havi_mikor', 'Mikortól áll rendelkezésére?')}</div>`)}
        ${efIdezet('Ne azt tedd félre a megtakarításodba, ami megmarad a költéseid után, hanem költsd azt, ami megmarad a megtakarításaid után.', 'Warren Buffett')}`;
    if(f === 'koltseg') return `<h2 class="ef-h">Költségvetés</h2>
        <table class="ef-tabla kicsi"><thead><tr><th>Bevételek (Ft/hó)</th><th>Ügyfél</th><th>Partner</th></tr></thead><tbody>
        ${[['netto', 'Nettó jövedelem'], ['egyeb', 'Egyéb jövedelem (lakáskiadás, másodállás)'], ['csaladi', 'Családi pótlék']].map(([k, n]) =>
            `<tr><td>${n}</td>${['u', 'p'].map(p => `<td><input class="ef-in szam" data-ef="kv.${p}.${k}" value="${esc(a[`kv.${p}.${k}`] || '')}" inputmode="decimal"></td>`).join('')}</tr>`).join('')}
        <tr class="ossz"><td>Összesen</td><td data-efcalc="bev.u"></td><td data-efcalc="bev.p"></td></tr></tbody></table>
        <table class="ef-tabla kicsi ef-kiadas"><thead><tr><th>Kiadások</th><th>Összeg (Ft, havi bontásban)</th><th>Tud-e / kíván-e spórolni rajta?</th></tr></thead><tbody>
        ${EF_KIADASOK.map((n, i) => `<tr><td>${n}</td><td><input class="ef-in szam" data-ef="kv.k${i}" value="${esc(a['kv.k' + i] || '')}" inputmode="decimal"></td><td><input class="ef-in" data-ef="kv.s${i}" value="${esc(a['kv.s' + i] || '')}"></td></tr>`).join('')}
        <tr class="ossz"><td>Havi összköltség</td><td data-efcalc="kiad"></td><td></td></tr></tbody></table>
        <div class="ef-mezo"><span>Hitelek részletei (aktuális egyenleg, futamidő kezdete, vége, típusa, havi törlesztő)</span>${efInp('kv.hitelek', '', { sor: 2 })}</div>
        ${efBov('koltseg', `<div class="ef-racs2">${efInp('kv.eves', 'Évente felmerülő kiadások (nyaralás, iskolakezdés stb.)', { szam: 1, me: 'eFt/hó' })}
            <div class="ef-mezo"><span>Havi kiadások 10%-kal növelve</span><b class="ef-calc" data-efcalc="kiad10"></b></div></div>
            <div class="ef-racs3">${efIN('kv.elolepes', 'Számít-e előléptetésre, fizetésemelésre?')}${efIN('kv.masodallas', 'Szeretne-e másodállást, új munkahelyet?')}${efIN('kv.tartalek', 'Rendelkezik-e biztonsági tartalékkal?')}</div>`)}
        ${efKot(`<div class="ef-merleg"><div><span>Összes bevétel</span><b data-efcalc="bev"></b></div><i>−</i><div><span>Összes kiadás</span><b data-efcalc="kiad"></b></div><i>=</i>
            <div class="kiem"><span>Szabad jövedelem</span><b data-efcalc="szabad"></b></div>${efIN('kv.realis', 'Reális?')}</div>
            <p class="ef-tipp" style="margin:6px 0 0">Kiértékeléskor a jelenleg rendelkezésre álló szabad jövedelem az irányadó.</p>`)}
        <div class="ef-kv-abra" data-efkvabra></div>`;
    if(f === 'lepesek') return `${efSav('Melyek a<br>következő<br>lépések?', 'lepesek')}
        <h4>Mely célokat szeretnénk elérni közösen?</h4>
        <div class="ef-lepes"><b>1. lépés</b><span>Meglévő programjainak felülvizsgálata</span></div>
        ${[2, 3, 4, 5].map(n => `<div class="ef-racs3">${efInp(`lp.${n}.cel`, `${n}. lépés`)}${efInp(`lp.${n}.osszeg`, 'Összeg', { szam: 1, me: 'Ft' })}${efInp(`lp.${n}.mikor`, 'Mikortól')}</div>`).join('')}
        ${efInp('lp.fontos', 'Van-e valami fontos, amiről most nem esett szó? Van-e olyan piaci szereplő vagy pénzügyi terület, amellyel kevésbé pozitív tapasztalatai vannak?', { sor: 2, szeles: 1 })}
        <h3 class="ef-kiemelt-c">Az elemzést követően olyan tájékoztatást tudunk nyújtani, amely lehetővé teszi az Ön számára a legmegfelelőbb termék vagy szolgáltatás kiválasztását.</h3>
        <h4>A tanácsadás időpontja</h4>
        <div class="ef-ta"><div class="ef-racs3">${efInp('lp.datum', 'Dátum', { tip: 'date' })}${efInp('lp.kezd', 'Kezdés', { tip: 'time' })}
            <label class="ef-mezo"><span>Időtartam</span><span class="ef-in-k"><select class="ef-in" data-ef="lp.hossz">${[[30, '30 perc'], [45, '45 perc'], [60, '1 óra'], [90, '1,5 óra'], [120, '2 óra']].map(([v, n]) => `<option value="${v}"${String(a['lp.hossz'] || 60) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select></span></label></div>
        <div class="ef-mezo"><span>Helyszín</span>${efJel('lp.helyszin', ['OVB iroda', 'Önnél', 'Online', 'Egyéb'], { egy: 1 })}</div>
        <div class="ef-ta-all" data-eftaall>${efTaAllHtml(registry[efI])}</div></div>
        <div class="ef-hf"><div><b>Házi feladat az ügyfélnek</b><small>A meglévő szerződései felülvizsgálatához szükséges adatok, dokumentumok listája PDF-ben – határidő: a tanácsadás előtti nap. Az ügyfél kartonjára is elmentődik.</small></div>
            <button type="button" class="btn primary" data-efhf>Házi feladat PDF</button></div>
        ${efInp('lp.nemer', 'Van esetleg olyan időszak, amikor egyáltalán nem ér rá (például külföldön tartózkodik)?', { szeles: 1 })}
        <div class="ef-racs2"><div class="ef-mezo"><span>Ki vesz részt majd a tanácsadáson, hogy döntését elősegítse?</span>${efJel('lp.ki', ['Egyedül', 'Más is jelen lesz'], { egy: 1 })}</div>${efInp('lp.resztvevo', 'Aki(k) jelen lesz(nek)')}</div>
        ${efInp('lp.elvaras', 'Milyen elvárásai vannak a következő megbeszéléssel kapcsolatban?', { szeles: 1 })}
        ${efInp('lp.nemmukodne', 'Van olyan pénzpiaci szereplő, akivel nem működne együtt?', { szeles: 1 })}`;
    if(f === 'ajanlas'){ const szemely = n => `<div class="ef-szemely"><b>${n}. személy</b>
            ${efInp(`aj.${n}.nev`, 'Vezeték- és keresztnév')}${efInp(`aj.${n}.fogl`, 'Foglalkozás / honnan ismeri?')}${efInp(`aj.${n}.kor`, 'Életkor', { szam: 1, me: 'év' })}${efInp(`aj.${n}.telepules`, 'Lakhely')}
            ${efInp(`aj.${n}.tel`, 'Telefon')}${efInp(`aj.${n}.elerheto`, 'Elérhetőség (mikor?)')}${efInp(`aj.${n}.miert`, 'Miért gondolt rá?')}${efInp(`aj.${n}.megj`, 'Megjegyzés')}
            ${a[`aj.${n}.felveve`] ? '<span class="ef-felveve">✓ Felvéve a 2 órás füzetbe</span>' : `<button type="button" class="btn" data-efajfel="${n}">+ Felvétel a 2 órás füzetbe</button>`}</div>`;
        return `<h2 class="ef-h">Milyennek képzeli álmai munkáját?</h2>
        <div class="ef-mezo"><span>Az Ön számára mely szempontok a legfontosabbak egy munkahely megválasztásakor?</span>${efJel('am.szempont', ['Szakmai kihívások', 'Karrier lehetőség', 'Személyiségfejlődés', 'Stabil munkahely', 'Rugalmas időbeosztás', 'Segíteni másoknak', 'Korrekt fizetés', 'Jó munkahelyi légkör', 'Egyéb'])}</div>
        <div class="ef-racs2">${efInp('am.orszag', 'Ön szerint Magyarországon 10-ből hányan elégedettek a munkahelyükkel?', { szam: 1, me: '/ 10' })}${efInp('am.ismeros', 'Ismeretségi körében 10-ből hányan elégedettek a munkahelyükkel?', { szam: 1, me: '/ 10' })}</div>
        <div class="ef-mezo"><span>Ön szerint miért nem váltanak?</span>${efJel('am.miert', ['Nem tudnak más lehetőségről', 'Félnek a váltástól', 'Végzettségük miatt', 'Relatív elégedettség', 'Megszokás', 'Egyéb'])}</div>
        <h2 class="ef-h ef-h2">Karrier / tanácsadó ajánlás</h2>
        <p class="ef-tipp">Társaságunk a minőségi, professzionális pénzügyi tanácsadás iránt egyre növekvő piaci igény miatt új tanácsadókat keres. Kit ajánlana, aki szívesen megismerné cégünket egy kötetlen beszélgetés alkalmával?</p>
        <div class="ef-racs2">${[1, 2].map(szemely).join('')}</div>
        ${efBov('ajanlas', `<div class="ef-racs2">${[3, 4, 5, 6].map(szemely).join('')}</div>`)}
        <p class="ef-tipp">Az ajánló igazolja, hogy az általa ajánlott személyeket a kapcsolatfelvétel előtt tájékoztatja – ezt és az aláírást a papíros füzeten rögzítsd.</p>`; }
    if(f === 'osszegzes'){
        const kv = efKivCelok(a);
        const r = registry[efI], celok = EF_CELOK.map(([k, n], j) => ({ n, p: efSzam(a['cel.' + k]), j, kv: kv.indexOf(k) })).filter(c => c.p > 0 || c.kv >= 0)
            .sort((x, y) => (x.kv < 0 ? 9 : x.kv) - (y.kv < 0 ? 9 : y.kv) || y.p - x.p).slice(0, Math.max(3, kv.length));
        const ido = []; EF_SAVOK.forEach((sv, si) => EF_NAPOK.forEach((nap, ni) => { if(a[`lp.ido.${ni}.${si}`]) ido.push(`${nap} ${sv}`); }));
        const lepesek = [['Meglévő programjainak felülvizsgálata', '', ''], ...[2, 3, 4, 5].map(n => [a[`lp.${n}.cel`], a[`lp.${n}.osszeg`], a[`lp.${n}.mikor`]])].filter(l => (l[0] || '').trim());
        const nym = efNyMondat(a), celossz = a['ny.u.celosszeg'];
        return `<div class="ef-ossz">
        <div class="ef-ossz-fej"><div><h2 class="ef-h" style="margin:0 0 4px !important">Pénzügyi elemzés – összefoglaló</h2><span>${esc(r.name || '')} · ${new Date().toLocaleDateString('hu-HU')}</span></div>
            <button type="button" class="btn primary" data-efosszprint>Nyomtatás / PDF</button></div>
        <h3>Az Ön legfontosabb céljai</h3>
        ${celok.length ? `<div class="ef-ossz-celok">${celok.map(c => `<div><img src="${EF_K}cel${c.j + 1}.jpg?v=2" alt=""><b>${esc(c.n)}</b><span>${'★'.repeat(c.p)}${'☆'.repeat(3 - c.p)}</span></div>`).join('')}</div>` : '<p class="ef-tipp">A célok pontozása után itt jelennek meg.</p>'}
        <h3>Vagyoni piramis</h3>${efPiramisHtml(true)}
        <h3>Havi pénzügyi mérleg</h3>${efKvAbraHtml(a)}
        ${nym || celossz ? `<h3>Nyugdíj</h3>${nym ? `<p class="ef-mondat">${nym}</p>` : ''}${celossz ? `<p class="ef-mondat">Öngondoskodás célösszege: <b>${esc(efTagol(celossz))} millió Ft</b>${a['ny.u.ido'] ? `, erre ${esc(a['ny.u.ido'])} év áll rendelkezésre` : ''}.</p>` : ''}` : ''}
        <h3>Következő lépések</h3>
        <ol class="ef-ossz-lep">${lepesek.map(([c, o, m]) => `<li><b>${esc(c)}</b>${o ? ` · ${esc(efTagol(o))} Ft` : ''}${m ? ` · ${esc(m)}-tól` : ''}</li>`).join('')}</ol>
        ${a['lp.datum'] ? `<p class="ef-mondat">Következő találkozó: ${esc(efTaSzoveg(a))}</p>` : ido.length || a['lp.helyszin'] ? `<p class="ef-mondat">Következő találkozó: ${ido.length ? esc(ido.slice(0, 4).join(', ')) : ''}${a['lp.helyszin'] ? ` · helyszín: ${esc(a['lp.helyszin'])}` : ''}</p>` : ''}
        <p class="ef-ossz-tan">Tanácsadója: <b>${esc(a['sz.tanacsado'] || a.tanacsado || '')}</b></p></div>`; }
    if(f === 'vallalkozo') return `<h2 class="ef-h">Vállalkozói elemzés</h2>
        <div class="ef-racs2">${efInp('vl.alapitas', 'Mikor alapították a céget?')}${efInp('vl.tevekenyseg', 'Cég fő tevékenysége')}</div>
        <div class="ef-mezo"><span>Milyen formában működik?</span>${efJel('vl.forma', ['EV', 'Bt.', 'Kft.', 'Kkt.', 'Rt.'], { egy: 1 })}</div>
        <div class="ef-racs2">${efInp('vl.hanyad', 'Tulajdonos – tulajdoni hányad', { me: '%' })}<div class="ef-mezo"><span>Szerepe a társaságban</span>${efJel('vl.szerep', ['Egyedüli ügyvezető / cégvezető', 'Együttes ügyvezető / cégvezető'], { egy: 1 })}</div></div>
        <div class="ef-racs2">${efInp('vl.arbev_elozo', 'Éves árbevétel – előző év', { szam: 1, me: 'eFt' })}${efInp('vl.arbev_targy', 'Éves árbevétel – tárgyév', { szam: 1, me: 'eFt' })}</div>
        <div class="ef-racs3">${efIN('vl.juttatas', 'Létezik-e béren kívüli juttatási rendszer?')}${efInp('vl.keret', 'Ha igen, mekkora a keretösszeg?', { szam: 1, me: 'eFt' })}${efInp('vl.elemek', 'Milyen elemeket tartalmaz?')}</div>
        <h4>Alkalmazottak</h4>
        <table class="ef-tabla kicsi"><thead><tr><th></th><th>Létszám (fő)</th><th>Havi átlagfizetés (eFt)</th></tr></thead><tbody>
        ${[['vezeto', 'Vezető beosztású'], ['irodai', 'Irodai dolgozó'], ['fizikai', 'Fizikai dolgozó'], ['kiemelt', 'Kiemelt dolgozó']].map(([k, n]) => `<tr><td>${n}</td><td><input class="ef-in szam" data-ef="vl.al.${k}.fo" value="${esc(a[`vl.al.${k}.fo`] || '')}"></td><td><input class="ef-in szam" data-ef="vl.al.${k}.fiz" value="${esc(a[`vl.al.${k}.fiz`] || '')}"></td></tr>`).join('')}</tbody></table>
        <h4>Céges folyószámlák</h4>${efTabla('vl.fsz', [['f1', 'Folyószámla 1'], ['f2', 'Folyószámla 2']], [['tarsasag', 'Társaság'], ['miert', 'Miért választotta?'], ['hitelkeret', 'Hitelkeret'], ['elegedett', 'Elégedett?'], ['valtana', 'Váltana?'], ['dij', 'Havi díj'], ['tarolt', 'Tárolt összeg (átlag)'], ['megj', 'Megjegyzés']])}
        <h4>Céges biztosítások</h4>${efTabla('vl.bizt', [['telephely', 'Telephelybiztosítás'], ['felelosseg', 'Felelősségbiztosítás'], ['kgfb', 'KGFB'], ['casco', 'Casco'], ['csoportos', 'Csoportos balesetbiztosítás'], ['kockazati', 'Kockázati életbiztosítás']],
            [['tarsasag', 'Társaság'], ['osszeg', 'Biztosítási összeg'], ['dij', 'Havidíj'], ['evf', 'Évforduló'], ['modulok', 'Modulok / létszám / járművek'], ['megj', 'Megjegyzés']])}
        <h4>Hitel, lízing, hitelkeret</h4>${efTabla('vl.hit', [['h1', '1.'], ['h2', '2.'], ['h3', '3.']], [['tarsasag', 'Társaság'], ['osszeg', 'Hitelösszeg'], ['torl', 'Havi törlesztő'], ['kezdet', 'Kezdet'], ['lejarat', 'Lejárat'], ['tartozas', 'Akt. tartozás'], ['megj', 'Megjegyzés']])}
        <div class="ef-racs2"><div><h4>Milyen vagyontárgyai vannak a vállalkozásnak?</h4>${[1, 2, 3].map(n => `<div class="ef-racs2">${efInp(`vl.v${n}.tipus`, 'Típus')}${efInp(`vl.v${n}.ertek`, 'Érték')}</div>`).join('')}</div>
            <div><h4>Milyen beruházásokat terveznek?</h4>${efInp('vl.beruhazas', '', { sor: 2 })}${efInp('vl.beruhazas_mikor', 'Mikor?')}${efIN('vl.beruhazas_hitel', 'Szükséges hitel?')}</div></div>
        <h4>Ki hozza meg a pénzügyi döntéseket a társaságnál?</h4>
        <div class="ef-racs3">${efInp('vl.dontes_nev', 'Név')}${efInp('vl.dontes_beosztas', 'Beosztás')}${efInp('vl.dontes_tel', 'Telefonszám')}</div>`;
    if(f === 'szemelyes') return `<h2 class="ef-h">Személyes adatok</h2>
        <p class="ef-tipp">Az Ön által megadott adatokat kiértékeljük az Ön igényeinek és szükségleteinek meghatározása érdekében. Az adatokat bizalmasan kezeljük.</p>
        <table class="ef-tabla kicsi"><thead><tr><th></th><th>Ügyfél</th><th>Házastárs / partner</th></tr></thead><tbody>
        ${[['nev', 'Név'], ['telepules', 'Irányítószám / település'], ['utca', 'Utca / házszám'], ['szul', 'Születési hely, idő'], ['adoszam', 'Adóazonosító jel'], ['fogl', 'Foglalkozás'], ['jogviszony', 'Alkalmazott / vállalkozó'],
           ['allampolg', 'Állampolgárság'], ['csaladi', 'Családi állapot'], ['mobil', 'Mobiltelefon'], ['tel', 'Telefon (privát)'], ['email', 'E-mail cím']].map(([k, n]) =>
            `<tr><td>${n}</td>${['u', 'p'].map(p => `<td><input class="ef-in" data-ef="sz.${p}.${k}" value="${esc(a[`sz.${p}.${k}`] || '')}"${k === 'jogviszony' ? ' list="efJogviszony"' : ''}></td>`).join('')}</tr>`).join('')}
        </tbody></table><datalist id="efJogviszony"><option value="Alkalmazott"><option value="Vállalkozó"></datalist>
        <div class="ef-vall-kapcs"><button type="button" class="ef-chip${a['vl.be'] === '1' ? ' on' : ''}" data-efvan="vl.be">${a['vl.be'] === '1' ? '✓ ' : ''}Vállalkozói elemzés</button>
            <span class="ef-tipp" style="margin:0">Ha az ügyfél vállalkozó (a „Vállalkozó” jogviszonynál magától is), megjelenik a „Vállalkozói elemzés” oldal.</span></div>`;
    if(f === 'szerviz'){ const alk = n => `<div class="ef-alkalom"><b>${n}. alkalom</b>
            <div class="ef-racs3">${efInp(`sv.${n}.datum`, 'Dátum', { tip: 'date' })}${efIN(`sv.${n}.szemelyes`, 'Személyes találkozó volt?')}${efInp(`sv.${n}.tema`, 'Témakör')}</div>
            <div class="ef-racs2">${efInp(`sv.${n}.eredmeny`, 'Eredménye')}${efInp(`sv.${n}.megj`, 'Megjegyzés')}${efInp(`sv.${n}.ugyfelaj`, 'Ügyfélajánlás', { szam: 1, me: 'fő' })}${efInp(`sv.${n}.tanacsadoaj`, 'Tanácsadóajánlás', { szam: 1, me: 'fő' })}
            ${efInp(`sv.${n}.kov`, 'Következő szervizidőpont', { tip: 'date' })}${efInp(`sv.${n}.kovtema`, 'Következő témakör')}</div></div>`;
        return `<h2 class="ef-h">Szervizszolgáltatás</h2>
        <div class="ef-racs2">${efInp('sv.elso', 'Első igényfelmérés időpontja', { tip: 'date' })}${efInp('sv.tanacsado', 'Tanácsadó neve')}</div>
        ${[1, 2, 3].map(alk).join('')}
        ${efBov('szerviz', [4, 5, 6].map(alk).join(''))}
        ${efInp('sv.jegyzet', 'Feljegyzések (változott-e: családi állapot, gyermekek száma, lakáshelyzet, munkahely stb.?)', { sor: 4, szeles: 1 })}`; }
    return `${efSav('Feljegyzések', 'jegyzet')}${efInp('jegyzet', '', { sor: 16, szeles: 1 })}
        ${efIdezet('Nem az számít, honnan indulsz, hanem az, hogy milyen döntéseket hozol arról, hogy hová akarsz végül eljutni.', 'Anthony Robbins')}`;
}
// Mennyi van kitöltve egy fejezetben (a kulcs eleje alapján).
const EF_ELO = { torodik: ['ugyfel', 'ajanlo', 'tanacsado', 'tajekoztatas', 'honnan', 'volt', 'cel.', 'tf.'], kapcs: ['kb.', 'mt.', 'bf.', 'fsz.', 'hit.', 'kp.'], otthon: ['ot.'], gyerek: ['gy.'],
    nyugdij: ['ny.'], felelos: ['fe.'], vagyon: ['va.'], koltseg: ['kv.'], piramis: ['pir.'], lepesek: ['lp.'], osszegzes: [], karrier: ['aj.', 'am.'], szemelyes: ['sz.'], vallalkozo: ['vl.'], szerviz: ['sv.'], jegyzet: ['jegyzet'] };
const efKitoltott = f => Object.entries(efA()).filter(([k, v]) => EF_ELO[f].some(p => k.startsWith(p)) && (Array.isArray(v) ? v.length : String(v).trim())).length;
// A két legfontosabb cél: a pontozás után külön, kattintással választja ki az ügyfél (cel.kiv).
const EF_KIV_MAX = 2;
const efKivCelok = a => (Array.isArray(a['cel.kiv']) ? a['cel.kiv'] : []).filter(k => EF_CELOK.some(c => c[0] === k)).slice(0, EF_KIV_MAX);
function efFontos(){
    const a = efA(), s = new Set(), kiv = efKivCelok(a);
    EF_CELOK.forEach(([k, , , l]) => { if(kiv.includes(k)) l.forEach(f => s.add(f)); });
    return s;
}
function efRajz(gorget){
    const ov = document.querySelector('.ef'); if(!ov) return;
    const r = registry[efI], fontos = efFontos(), lapok = efLapok();
    if(!lapok.some(x => x[0] === efFej)) efFej = lapok[0][0];
    const j = lapok.findIndex(x => x[0] === efFej);
    ov.classList.toggle('ugyfel', efUgyfel); ov.classList.toggle('egyes', efEgyes); ov.classList.toggle('navkicsi', efNavKicsi);
    ov.querySelectorAll('[data-efmod]').forEach(b => b.classList.toggle('on', b.dataset.efmod === 'ugyfel' ? efUgyfel : efEgyes));
    const kihagyott = r.elemzofuzet.kihagyott || [];
    ov.querySelector('.ef-nav').innerHTML = `<button type="button" class="ef-navgomb" data-efnav title="Menü összecsukása / kinyitása">${efNavKicsi ? '»' : '«'}</button><div class="ef-borito"><img src="${EF_K}borito.jpg" alt=""><div><b>Pénzügyi elemzés</b><span>${esc(r.name || '')}</span></div></div>`
        + efMenuLapok().map(([k, n], i) => { const db = efKitoltott(k), kesz = (r.elemzofuzet.keszLapok || []).includes(k);
        const kh = kihagyott.includes(k) && !kesz;
        return `<button type="button" class="${k === efFej ? 'on' : ''}${kesz ? ' kesz' : ''}${kh ? ' kihagyva' : ''}" data-effej="${k}" title="${i + 1}. ${esc(n)}${kh ? ' – most kihagyva' : ''}"><i>${kesz ? '✓' : kh ? '–' : i + 1}</i><span>${n}${fontos.has(k) ? ' <b title="A választott célok miatt fontos">★</b>' : ''}${k === 'vallalkozo' && !efVallalkozo() ? ' <small class="ef-nav-opc">ha vállalkozó</small>' : ''}</span>${db ? `<em>${db}</em>` : ''}</button>`; }).join('');
    ov.querySelector('.ef-tart').innerHTML = `<div class="ef-lap">${efLap(efFej)}</div>`;
    ov.querySelector('[data-efelo]').disabled = j <= 0;
    const lk = (r.elemzofuzet.keszLapok || []).includes(efFej), lg = ov.querySelector('[data-eflapkesz]');
    lg.classList.toggle('on', lk); lg.textContent = lk ? '✓ Témakör kész' : 'Témakör kész?';
    const kov = ov.querySelector('[data-efkov]'), utolso = j >= lapok.length - 1;
    const talMod = talI === efI;
    kov.textContent = utolso ? (talMod ? 'Tovább a bemutatóhoz (ABS) →' : r.elemzofuzet.kesz ? '✓ Kész' : 'Elemzés kész ✓') : 'Következő →';
    kov.hidden = utolso && efUgyfel && !talMod;   // az ügyfél előtt nincs „Elemzés kész” (a találkozóban a továbblépés marad)
    const khg = ov.querySelector('[data-efkihagy]'), khOn = kihagyott.includes(efFej);
    khg.textContent = khOn ? 'Mégis kitöltjük' : 'Most kihagyjuk'; khg.classList.toggle('on', khOn);
    ov.querySelector('.ef-fej-nev').textContent = r.name || 'Névtelen ügyfél';
    efSzamol();
    if(efEgyes) efEgyesAlkalmaz(gorget);
    if(gorget) ov.querySelector('.ef-tart').scrollTop = 0;
    if(typeof imJel === 'function') imJel(r, 'ef:' + efFej, (EF_FEJ.find(x => x[0] === efFej) || [, efFej])[1], efFej === 'karrier' ? 'ajanlas' : 'fuzet');
}
// „Kérdésenként” nézet: az oldal kérdés-egységei közül mindig csak egy látszik, nagyban.
const EF_Q_SEL = '.ef-mezo, .ef-tabla-k, table.ef-tabla, .ef-celok, .ef-nyabra, .ef-pirok, .ef-merleg, .ef-szemely, .ef-alkalom, .ef-lepes, .ef-pir2, .ef-nyevek, .ef-racs4, .ef-kv-abra, .ef-ossz';
function efEgyesKerdesek(){
    const lap = document.querySelector('.ef .ef-lap'); if(!lap) return [];
    return [...lap.querySelectorAll(EF_Q_SEL)].filter(el => !el.parentElement.closest(EF_Q_SEL) && !(el.matches('.ef-kv-abra') && !el.textContent.trim()));
}
function efEgyesAlkalmaz(gorget){
    const lap = document.querySelector('.ef .ef-lap'); if(!lap) return 0;
    lap.querySelectorAll('details.ef-bov').forEach(d => { d.open = true; });
    lap.querySelector('.ef-q-fej')?.remove();
    const q = efEgyesKerdesek(); lap.classList.add('ef-egyes-lap');
    if(!q.length) return 0;
    efQ = Math.max(0, Math.min(efQ, q.length - 1));
    q.forEach((el, i) => { el.classList.add('ef-q'); el.classList.toggle('ef-q-akt', i === efQ); });
    // a kérdés fölötti (al)cím, hogy legyen összefüggés
    const akt = q[efQ]; let cim = '';
    lap.querySelectorAll('h4, h3, .ef-cel-cim').forEach(h => { if(h.compareDocumentPosition(akt) & Node.DOCUMENT_POSITION_FOLLOWING) cim = h.textContent; });
    akt.insertAdjacentHTML('beforebegin', `<div class="ef-q-fej"><span>${efQ + 1} / ${q.length}</span><i><b style="width:${(efQ + 1) / q.length * 100}%"></b></i>${cim ? `<em>${esc(cim)}</em>` : ''}</div>`);
    const L = efLapok(), j = L.findIndex(x => x[0] === efFej), kov = document.querySelector('.ef [data-efkov]');
    if(efQ < q.length - 1){ kov.textContent = 'Következő kérdés →'; kov.hidden = false; }
    document.querySelector('.ef [data-efelo]').disabled = j <= 0 && efQ <= 0;
    if(gorget !== false) document.querySelector('.ef .ef-tart').scrollTop = 0;
    return q.length;
}
function efMent(azonnal){
    clearTimeout(efMentT);
    const r = registry[efI]; if(!r) return;
    r.elemzofuzet.frissitve = new Date().toISOString();
    const jel = document.querySelector('.ef-mentve'); if(jel) jel.textContent = 'Mentés…';
    const kesz = () => { store.save('sf_registry', registry); persistReg(efI); if(jel) jel.textContent = '✓ Automatikusan mentve'; };
    if(azonnal) kesz(); else efMentT = setTimeout(kesz, 700);
}
function efNyit(i){
    const r = registry[i]; if(!r) return;
    efI = i; efFej = 'torodik';
    if(!r.elemzofuzet || typeof r.elemzofuzet !== 'object') r.elemzofuzet = { a: {} };
    const a = r.elemzofuzet.a = r.elemzofuzet.a || {};
    const en = (window.sfCurrentUser && (window.sfCurrentUser.name || window.sfCurrentUser.displayName)) || '';
    // első megnyitáskor az ügyféladatlapról töltjük elő
    if(!r.elemzofuzet.indult){
        r.elemzofuzet.indult = new Date().toISOString();
        const d = r.details || {}, be = (k, v) => { if(v && !a[k]) a[k] = v; };
        be('ugyfel', r.name); be('ajanlo', r.ajanlo); be('tanacsado', r.munkatars || r.ownerName || en);
        be('sz.u.nev', r.name); be('sz.u.mobil', r.phone); be('sz.u.telepules', r.lakhely); be('sz.u.fogl', d.foglalkozas); be('sz.u.csaladi', d.lakas);
        be('sz.tanacsado', en || r.munkatars);
        be('ny.munkaber', a['kv.u.netto']); be('sz.datum', new Date().toISOString().slice(0, 10));
    }
    const ov = document.createElement('div'); ov.className = 'ef';
    ov.innerHTML = `<div class="ef-fej"><div class="ef-logo">Pénzügyi elemzés</div>${talLepesHtml(talI === i ? 'el' : '')}<span class="ef-fej-nev"></span><span class="ef-mentve">✓ Automatikusan mentve</span>
            <button type="button" class="ef-mod" data-efmod="egyes" title="Egyszerre egy kérdés, nagyban">Kérdésenként</button>
            <button type="button" class="btn ef-nyomtat-g" data-efpdf title="A szabványos, kitölthető „Pénzügyi elemzés” PDF – a beírt adatokkal kitöltve, utána is szerkeszthető">Elemzőfüzet PDF</button><span class="ef-jz"><button type="button" class="ef-mod ef-jz-g" data-efjegyz title="Jegyzet – lenyílik, bármelyik oldalon írható">📝 Jegyzet</button><div class="ef-jz-pop" hidden><div class="ef-jz-f"><b>📝 Jegyzet</b><small>ugyanaz, mint a Jegyzet oldalon</small><button type="button" class="ef-jz-x" data-efjegyz title="Becsukás">▴</button></div><textarea class="ef-in" data-ef="jegyzet" rows="9" placeholder="Írd ide, ami eszedbe jut – automatikusan mentődik."></textarea></div></span><button type="button" class="ef-x" data-efbezar title="Bezárás">✕</button></div>
        <div class="ef-test"><nav class="ef-nav"></nav><div class="ef-jobb"><div class="ef-tart"></div>
            <div class="ef-lab"><button type="button" class="btn" data-efelo>← Előző</button><span class="ef-lab-k"><button type="button" class="ef-lapkesz" data-eflapkesz title="Megjelöli, hogy ez a témakör megvan"></button><button type="button" class="ef-kihagy" data-efkihagy title="Ezt a témakört most nem töltjük ki"></button></span><button type="button" class="btn primary" data-efkov></button></div></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('ef-nyitva');
    efRajz(true);
}
function efBezar(kerdez){
    if(kerdez && !confirm('Bezárod az elemzést? Minden adat el van mentve, később folytatható.')) return;
    efMent(true); if(typeof imKi === 'function') imKi('ef:');
    document.querySelector('.ef')?.remove(); document.body.classList.remove('ef-nyitva');
    efI = null; talI = null; renderRegistry();
}
// Az ajánlott személy felvétele a 2 órás füzetbe (munkatárs-jelölt), ajánlónak az ügyféllel.
function efAjanlottFelvesz(n){
    const a = efA(), r0 = registry[efI], nev = (a[`aj.${n}.nev`] || '').trim();
    if(!nev){ alert('Előbb add meg a nevét.'); return; }
    const owner = window.sfCurrentUser || {}, details = {};
    [['eletkor', 'kor'], ['miert', 'miert'], ['lakas', 'lakas'], ['foglalkozas', 'fogl'], ['gyerekek', 'gyerek'], ['megjegyzes', 'megj']].forEach(([d, k]) => { const v = (a[`aj.${n}.${k}`] || '').trim(); if(v) details[d] = v; });
    const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    const r = { name: nev, munkatars: r0.munkatars || '', ajanlo: r0.name || '', phone: (a[`aj.${n}.tel`] || '').trim(), lakhely: (a[`aj.${n}.telepules`] || '').trim(),
        status: 'Új', tp: false, mt: true, elemzes: false, portal: false, tanacsadas: false, ajanlasok: '', details, celok: {},
        toborzas: { minoseg: '', modja: 'Ajánlás: ' + (r0.name || ''), megjegyzes: '', hivasok: [], idopontok: [] },
        ownerUid: owner.uid || '', ownerEmail: owner.email || '', ownerName: owner.name || '', created: new Date().toISOString(), _localKey: localKey };
    registry.push(r); store.save('sf_registry', registry);
    if(typeof window.sfAddClient === 'function') window.sfAddClient(regClientPayload(r)).then(id => {
        if(!id) return; const rec = registry.find(x => x._localKey === localKey);
        if(rec){ rec.id = id; delete rec._localKey; store.save('sf_registry', registry); persistReg(registry.indexOf(rec)); } }).catch(e => console.warn('Ajánlott mentése sikertelen:', e));
    a[`aj.${n}.felveve`] = 1; efMent(true); efRajz(false);
}

// ===== KÖVETKEZŐ LÉPÉSEK: a tanácsadás időpontja → a munkatárs fő naptárába („Név (TA)”) =====
const efTaSzoveg = a => { const d = new Date(a['lp.datum'] + 'T' + (a['lp.kezd'] || '00:00') + ':00'), p = +a['lp.hossz'] || 60;
    if(isNaN(d)) return a['lp.datum'] || '';
    const v = new Date(d.getTime() + p * 60000), ido = a['lp.kezd'] ? ` ${a['lp.kezd']}–${v.toTimeString().slice(0, 5)}` : '';
    return `${d.toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}${ido}${a['lp.helyszin'] ? ' · ' + a['lp.helyszin'] : ''}`; };
function efTaAllHtml(r){
    const a = (r && r.elemzofuzet && r.elemzofuzet.a) || {}, ind = r && r.elemzofuzet && r.elemzofuzet.indult;
    if(!a['lp.datum'] || !a['lp.kezd']) return `<div class="ef-ta-sor"><span class="ik">TA</span><div><b>Még nincs időpont</b><small>Add meg a dátumot és a kezdést – a tanácsadás magától bekerül a fő naptáradba.</small></div></div>`;
    const nap = ind ? Math.round((new Date(a['lp.datum'] + 'T12:00:00') - new Date(new Date(ind).setHours(12, 0, 0, 0))) / 86400000) : null;
    const kesz = a['lp.esemId'] && a['lp.esemKulcs'] === efTaKulcs(r);
    return `<div class="ef-ta-sor${kesz ? ' kesz' : ''}"><span class="ik">TA</span><div><b>${esc((r.name || 'Ügyfél') + ' (TA)')}</b><small>${esc(efTaSzoveg(a))} · fő naptár</small></div>
        <span class="all">${kesz ? '✓ Naptárba írva' : a['lp.tahiba'] ? '⚠ ' + esc(a['lp.tahiba']) : 'Naptárba írás…'}</span></div>
        ${nap != null ? `<p class="ef-tipp">${nap} nappal az elemzés után.${a['lp.esemId'] ? ' Ha az időpont módosul, a naptárban is frissül.' : ''}</p>` : ''}`;
}
const efTaKulcs = r => { const a = r.elemzofuzet.a; return [a['lp.datum'], a['lp.kezd'], a['lp.hossz'] || 60, a['lp.helyszin'] || '', r.name || ''].join('|'); };
let efTaT = 0;
function efTaIdozit(){ clearTimeout(efTaT); const r = registry[efI]; efTaT = setTimeout(() => efTaSzinkron(r), 1200); }
async function efTaSzinkron(r){
    if(!r || !r.elemzofuzet) return;
    { const i = registry.indexOf(r); if(i >= 0) regAutoFeladatok(i); }   // a TA előtti időpont-biztosító hívás
    const a = r.elemzofuzet.a || {}, frissit = () => { const el = document.querySelector('.ef [data-eftaall]'); if(el && registry[efI] === r) el.innerHTML = efTaAllHtml(r); };
    if(!a['lp.datum'] || !a['lp.kezd']){ frissit(); return; }
    const cu = window.sfCurrentUser;
    if(window.sfViewedUid && cu && window.sfViewedUid !== cu.uid){ a['lp.tahiba'] = 'más nézetében nem írunk a naptárba'; frissit(); return; }
    const kulcs = efTaKulcs(r); if(a['lp.esemId'] && a['lp.esemKulcs'] === kulcs){ frissit(); return; }
    if(typeof window.sfTaNaptarba !== 'function'){ a['lp.tahiba'] = 'a naptár nem érhető el'; frissit(); return; }
    delete a['lp.tahiba']; frissit();
    try {
        const start = new Date(a['lp.datum'] + 'T' + a['lp.kezd'] + ':00');
        if(isNaN(start)) throw new Error('hibás dátum');
        const id = await window.sfTaNaptarba({ nev: r.name, start, perc: +a['lp.hossz'] || 60, hely: a['lp.helyszin'] || '', id: a['lp.esemId'] || '' });
        if(id){ a['lp.esemId'] = id; a['lp.esemKulcs'] = kulcs; }
    } catch(e){ a['lp.tahiba'] = 'nem sikerült: ' + ((e && e.message) || e); }
    const i = registry.indexOf(r); if(i >= 0){ store.save('sf_registry', registry); persistReg(i); }
    frissit();
}

// ===== ELEMZÉS-TALÁLKOZÓ: cégbemutató (1. rész) → elemzőfüzet → cégbemutató az ABS-től → ajánláskérés =====
let talI = null;   // melyik ügyfél találkozója fut
const TAL_LEPESEK = [['b1', 'Bemutató'], ['el', 'Elemzés'], ['b2', 'ABS'], ['ert', 'Értékelés'], ['aj', 'Ajánlások']];
const talLepesHtml = akt => `<span class="tal-lep" role="group" aria-label="A találkozó lépései">${TAL_LEPESEK.map(([k, n], x) =>
    `<button type="button" class="${k === akt ? 'on' : ''}" data-talugr="${k}" title="Ugrás: ${n}"><i>${x + 1}</i>${n}</button>`).join('')}</span>`;
function talUgrik(l){
    const i = talI; if(i == null || !registry[i]) return;
    if(window.__pziKi) window.__pziKi();
    if(document.querySelector('.ef')){ efMent(true); document.querySelector('.ef').remove(); document.body.classList.remove('ef-nyitva'); efI = null; }
    akBezar(false);
    const p = PZI_SABLONOK.find(x => x.id === 'tpl-cegbemutato'), r = registry[i];
    if(!r.elemzofuzet || typeof r.elemzofuzet !== 'object') r.elemzofuzet = { a: {} };
    r.elemzofuzet.talLepes = l;
    if(l === 'b1') pziVetit(Object.assign({}, p, { diak: p.diak.slice(0, CEG_ABS) }), {}, { lepes: 'b1', vegen: () => talUgrik('el'), vegeCim: 'Tovább: elemzőfüzet' });
    else if(l === 'el') efNyit(i);
    else if(l === 'b2') pziVetit(Object.assign({}, p, { diak: p.diak.slice(CEG_ABS) }), {}, { lepes: 'b2', vegen: () => talUgrik('ert'), vegeCim: 'Tovább: értékelés' });
    else if(l === 'ert' || l === 'aj') akNyit(i, l);
}
function talIndit(i){ talI = i; talUgrik('b1'); }
function talVege(){
    talI = null;
    if(document.fullscreenElement) document.exitFullscreen().catch(() => {});
    renderRegistry();
}
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-talugr]'); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    if(talI == null && efI != null) talI = efI;
    talUgrik(b.dataset.talugr);
});
// Új elemzésnél választás: teljes találkozó vagy csak az elemzőfüzet
function talValaszto(i){
    const r = registry[i]; if(!r) return;
    const ov = document.createElement('div'); ov.className = 'tt-modal tal-val';
    ov.innerHTML = `<div role="dialog" aria-modal="true"><h3>Elemzés – ${esc(r.name || 'új ügyfél')}</h3>
        <button type="button" class="tal-val-g fo" data-talval="tal"><b>▶ Teljes találkozó</b><span>Cégbemutató → elemzőfüzet → bemutató az ABS-től → ajánláskérés, végig teljes képernyőn</span></button>
        <button type="button" class="tal-val-g" data-talval="ef"><b>Csak az elemzőfüzet</b><span>A bemutató később is indítható a füzet tetején lévő lépésekből</span></button>
        <div class="sor"><button type="button" class="tt-gomb" data-talval="">Mégse</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        const b = e.target.closest('[data-talval]'); if(!b && e.target !== ov) return;
        ov.remove(); const v = b ? b.dataset.talval : '';
        if(v === 'tal') talIndit(i); else if(v === 'ef') efNyit(i);
    });
}

// ===== AJÁNLÁSKÉRŐ („Ajánlott személyek az OVB személyes vagyontanácsadására”) =====
// Felül az elégedettségi mérce (5 kérdés, 0–10): minden 8–10 közötti válasz 2 ajánlást ad a kvótához – ezt az
// ügyfél is látja. Alatta az ajánlottak: a 10 perces füzet ratingjéhez kellő adatok (választós gombokkal, gyorsan).
// A nevek a 10 perces füzetbe kerülnek, ajánlónak az ügyféllel. Az ajánlottak száma nincs korlátozva.
const AK_KERDESEK = ['Mennyire volt hasznos Önnek a mai beszélgetés?', 'Mennyire volt érthető, amit átbeszéltünk?', 'Mennyire érezte, hogy az Ön céljai álltak a középpontban?',
    'Mennyire elégedett a tanácsadó felkészültségével?', 'Mennyire szívesen ajánlaná ezt a beszélgetést a barátainak, ismerőseinek?'];
const AK_SZOVEG = [['nev', 'Név'], ['tel', 'Telefonszám'], ['telepules', 'Település'], ['kor', 'Életkor'], ['lakas', 'Családi állapot'], ['fogl', 'Foglalkozás / honnan ismeri?']];
// a kapcsolat mindig „ajánlásból” – nekünk ajánlják, így nem kérdezzük
const AK_KAPCSOLAT = 'Ajánlásból (nem ismeri személyesen)';
const AK_VALASZT = [['lakhelyzet', 'Lakáshelyzet', RD_LAKHELYZET_OPTS],
    ['legkisebb', 'Legkisebb gyermeke', RD_LEGKISEBB_OPTS], ['vagyon', 'Pénzügyi helyzete (becslés)', RD_VAGYON_OPTS]];
let akI = null, akMentT = 0, akOldal = 'aj';   // akOldal: 'ert' (értékelés) | 'aj' (ajánlások)
// Az ajánlások egyenként: középen egy kártya, rajta mindig EGY kérdés; a válasz a kártya rekeszébe repül.
// Rekesz csak a már elhangzott kérdésnek van – előre nem látszik, mennyi kérdés jön még. A végén lista (akLista).
// akCur: a kártyán lévő ajánlott sorszáma, akLep: a középen lévő kérdés, akRepul: a mentés animációja fut.
let akCur = 1, akLep = 0, akRepul = false, akUjSlot = 0, akLista = false;
const AK_CIMKE = ['Név', 'Telefon', 'Település', 'Kor', 'Családi állapot', 'Foglalkozás', 'Lakhelyzet', 'Legkisebb gyermek', 'Pénzügyi helyzet', 'Miért gondolt rá?'];
const AK_LEPESEK = [['nev', 'Kire gondolt?', 'Vezeték- és keresztnév'], ['tel', 'Mi a telefonszáma?', '+36 …'], ['telepules', 'Hol lakik?', 'Település'],
    ['kor', 'Hány éves körülbelül?', 'pl. 35'], ['lakas', 'Családi állapota?', RD_LAKAS_OPTS], ['fogl', 'Mivel foglalkozik, honnan ismeri?', 'pl. kolléga, ápoló'],
    ['lakhelyzet', 'Hogyan lakik?', RD_LAKHELYZET_OPTS.map(o => o[0])], ['legkisebb', 'Legkisebb gyermeke?', RD_LEGKISEBB_OPTS.map(o => o[0])],
    ['vagyon', 'Pénzügyi helyzete (becslés)?', RD_VAGYON_OPTS.map(o => o[0])], ['miert', 'Miért gondolt rá?', 'pl. most vettek lakást']];
const akA = () => registry[akI].elemzofuzet.a;
const akVan = n => [...AK_SZOVEG, ['miert'], ...AK_VALASZT].some(([k]) => String(akA()[`ak.${n}.${k}`] || '').trim());
// a legnagyobb sorszám, amelyhez már van adat (nincs felső korlát)
const akUtolso = () => { let m = 0; Object.keys(akA()).forEach(k => { const x = /^ak\.(\d+)\./.exec(k); if(x && +x[1] > m && akVan(+x[1])) m = +x[1]; }); return m; };
const akNevek = () => { const l = []; for(let n = 1, m = akUtolso(); n <= m; n++) if(String(akA()[`ak.${n}.nev`] || '').trim()) l.push(n); return l; };
const akKvota = () => AK_KERDESEK.reduce((s, _, x) => { const v = akA()[`ak.eg.${x + 1}`]; return s + (v !== undefined && v !== '' && +v >= 8 ? 2 : 0); }, 0);
const akMegvalaszolt = () => AK_KERDESEK.filter((_, x) => { const v = akA()[`ak.eg.${x + 1}`]; return v !== undefined && v !== ''; }).length;
function akMent(azonnal){
    clearTimeout(akMentT);
    const i = akI, kesz = () => { store.save('sf_registry', registry); persistReg(i); };
    if(azonnal) kesz(); else akMentT = setTimeout(kesz, 700);
}
function akNyit(i, oldal){
    const r = registry[i]; if(!r) return;
    akOldal = oldal === 'ert' ? 'ert' : 'aj';
    if(!r.elemzofuzet || typeof r.elemzofuzet !== 'object') r.elemzofuzet = { a: {} };
    r.elemzofuzet.a = r.elemzofuzet.a || {};
    akI = i;
    akUjKartya();
    const ov = document.createElement('div'); ov.className = 'ak';
    ov.innerHTML = `<div class="ak-fej">${talI === i ? talLepesHtml(akOldal) : ''}<span class="ak-fej-nev">${esc(r.name || '')}</span>
        <button type="button" class="btn" data-aknyomtat title="A kitöltött lap nyomtatása vagy mentése PDF-be">Nyomtatás / PDF</button><button type="button" class="ef-x" data-akzar title="Bezárás">✕</button></div>
        <div class="ak-test"></div>`;
    document.body.appendChild(ov); document.body.classList.add('ef-nyitva');
    akRajz();
}
function akBezar(vege){
    const ov = document.querySelector('.ak'); if(!ov) return;
    if(akI != null) akMent(true); if(typeof imKi === 'function') imKi('ak:');
    ov.remove(); document.body.classList.remove('ef-nyitva'); akI = null;
    if(vege) talVege();
}
function akMerceHtml(){
    const a = akA();
    return `<div class="ak-merce"><h2>Mennyire elégedett a mai találkozóval?</h2><p>0 = egyáltalán nem, 10 = teljes mértékben</p>
        ${AK_KERDESEK.map((q, x) => { const v = a[`ak.eg.${x + 1}`], van = v !== undefined && v !== '';
            return `<div class="ak-q"><span>${x + 1}. ${q}</span><div class="ak-skala" role="radiogroup" aria-label="${esc(q)}">${Array.from({ length: 11 }, (_, n) =>
                `<button type="button" class="${van && +v === n ? 'on' : ''}${n >= 8 ? ' fel' : n <= 4 ? ' le' : ''}" data-akeg="${x + 1}" data-v="${n}" role="radio" aria-checked="${van && +v === n}">${n}</button>`).join('')}</div></div>`; }).join('')}</div>`;
}
// az értékelés oldal alja: hány ajánlást kérünk az elégedettség alapján
function akErtEredmeny(){
    const m = akMegvalaszolt();
    if(m < AK_KERDESEK.length) return `<div class="ak-kvota ures">${m ? `Még ${AK_KERDESEK.length - m} kérdés van hátra.` : 'Kérjük, értékelje mind az öt kérdést.'}</div>`;
    return '<div class="ak-kvota">Köszönjük a visszajelzését!</div>';
}
const akKitoltve = (n, k) => String(akA()[`ak.${n}.${k}`] || '').trim() !== '';
// az első még üres kérdés x után (AK_LEPESEK.length: a végére értünk)
const akKovetkezo = (n, x) => { let c = x + 1; while(c < AK_LEPESEK.length && akKitoltve(n, AK_LEPESEK[c][0])) c++; return c; };
function akUjKartya(){ akCur = akUtolso() + 1; akLep = 0; akLista = false; }
const akMono = nev => String(nev || '').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
// a rekeszek: csak ami már elhangzott vagy ki van töltve
const akRekeszLat = (n, x) => x < akLep || akKitoltve(n, AK_LEPESEK[x][0]);
function akRekeszHtml(n, x, erkez){
    const v = String(akA()[`ak.${n}.${AK_LEPESEK[x][0]}`] || '').trim();
    return `<button type="button" class="akx-rek${v ? ' tele' : ''}${x === akLep ? ' most' : ''}${erkez ? ' erkez' : ''}" data-akrek="${x}" title="${esc(AK_LEPESEK[x][1])} – újra kérdezem"><span>${AK_CIMKE[x]}</span><b>${v ? esc(v) : '–'}</b></button>`;
}
const akRekeszekHtml = (n, erkez) => AK_LEPESEK.map((_, x) => akRekeszLat(n, x) ? akRekeszHtml(n, x, x === erkez) : '').join('');
function akKerdesHtml(n, x){
    if(x >= AK_LEPESEK.length) return `<div class="akx-q akx-q-vege akx-qbe"><h3>Köszönöm, minden megvan!</h3><p>Jöhet a következő ember, akire gondolt?</p>
        <button type="button" class="akx-ment nagy" data-akxment${akKitoltve(n, 'nev') ? '' : ' disabled'}>Mentés, jöhet a következő ✓</button></div>`;
    const [k, q, opt] = AK_LEPESEK[x], v = akA()[`ak.${n}.${k}`] || '', id = `ak_${n}_${k}`, vl = Array.isArray(opt);
    const mezo = vl ? `<div class="ef-chipek">${opt.map(o => `<button type="button" class="ef-chip${v === o ? ' on' : ''}" data-akopt="ak.${n}.${k}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
        : `<input id="${id}" class="ef-in akx-in" data-ak="ak.${n}.${k}" data-akx="${x}" value="${esc(v)}" placeholder="${esc(opt)}" autocomplete="off"${k === 'tel' ? ' inputmode="tel"' : k === 'kor' ? ' inputmode="numeric" maxlength="3"' : ''}>`;
    return `<div class="ef-mezo akx-q akx-qbe${vl ? ' akx-q-ch' : ''}" data-akq="${x}">${vl ? `<span class="akx-kerd">${q}</span>` : `<label class="akx-kerd" for="${id}">${q}</label>`}${mezo}
        <p class="akx-tipp">${vl ? 'Egy koppintás – utána jön a következő.' : 'Enter: tovább'} · Kihagyom: üresen marad${x >= 1 && !vl ? ' · Shift+Enter: következő név' : ''}</p>
        ${x >= 1 ? `<button type="button" class="akx-kovnev" data-akxment${akKitoltve(n, 'nev') ? '' : ' disabled'} title="Ennyi elég: mentés, és jöhet a következő ajánlott">Következő név →</button>` : ''}</div>`;
}
// a felső sor: a mentett ajánlottak monogrammal, a kártyán lévő helye kiemelve, a kvótáig üres helyek
function akSlotokHtml(){
    // sorszám szerinti, állandó sorrend: a megnyitott ajánlott a saját helyén marad kiemelve (nem ugrik a sor végére)
    const szamok = [...new Set([...akNevek(), ...(akLista ? [] : [akCur])])].sort((a, b) => a - b), hely = Math.max(akKvota(), szamok.length, 3);
    const konf = () => Array.from({ length: 10 }, (_, i) => `<i class="akx-konf" style="--dx:${Math.round(Math.cos(i / 10 * 6.283) * 44)}px;--dy:${Math.round(Math.sin(i / 10 * 6.283) * 44)}px;background:${['#29b8db', '#e6007e', '#0b3a6e', '#f5b700'][i % 4]}"></i>`).join('');
    return Array.from({ length: hely }, (_, x) => {
        const n = szamok[x];
        if(n === akCur && !akLista) return `<span class="akx-slot most" data-akcel title="Most ezt töltjük">${akKitoltve(akCur, 'nev') ? esc(akMono(akA()[`ak.${akCur}.nev`])) : x + 1}</span>`;
        if(n != null){ const nev = akA()[`ak.${n}.nev`] || '';
            return `<button type="button" class="akx-slot tele${n === akUjSlot ? ' ugrik' : ''}" data-akslot="${n}" title="${esc(nev)} – megnyitás, javítás">${esc(akMono(nev))}${n === akUjSlot ? konf() : ''}</button>`; }
        return `<span class="akx-slot">${x + 1}</span>`; }).join('');
}
function akKvotaSzoveg(){
    const k = akKvota(), db = akNevek().length;
    if(!k) return db ? `<b>${db}</b> ajánlás – köszönjük!` : 'Család, barátok, kollégák, szomszédok – akikre most gondol.';
    return db >= k ? `<b>Megvan mind a ${k}</b> – köszönjük! Ha eszébe jut még valaki, jöhet.` : `<b>${db} / ${k}</b> · az elégedettsége alapján ${k} ajánlás`;
}
function akKartyaHtml(){
    const n = akCur, nev = String(akA()[`ak.${n}.nev`] || '').trim(), vege = akLep >= AK_LEPESEK.length;
    return `<div class="akx-kartya akx-be" data-akkartya>
        <div class="akx-sav"><img src="${EF_K}cel1.jpg?v=2" alt=""><div class="akx-sav-c"><span>${[...new Set([...akNevek(), n])].sort((a, b) => a - b).indexOf(n) + 1}. ajánlott</span><h2 data-akxnev>${esc(nev || 'Új ajánlott')}</h2></div></div>
        <div class="akx-rekeszek" data-akrekeszek>${akRekeszekHtml(n)}</div>
        <div class="akx-szin" data-akszin>${akKerdesHtml(n, akLep)}</div>
        <div class="akx-lab"><span class="akx-lab-h"></span>
            <button type="button" class="akx-kihagy" data-akkihagy${vege ? ' hidden' : ''}>Kihagyom</button>
            <button type="button" class="akx-ment" data-akxment${nev ? '' : ' disabled'}${vege ? ' hidden' : ''}>Mentés ✓</button></div></div>`;
}
// egy kérdés középre: a rekeszek és a színpad frissül, a kártya többi része marad
function akKerdesre(x, erkez){
    akLep = Math.max(0, Math.min(x, AK_LEPESEK.length));
    const rk = document.querySelector('.ak [data-akrekeszek]'), sz = document.querySelector('.ak [data-akszin]');
    if(rk) rk.innerHTML = akRekeszekHtml(akCur, erkez);
    if(sz) sz.innerHTML = akKerdesHtml(akCur, akLep);
    const vege = akLep >= AK_LEPESEK.length;
    const kh = document.querySelector('.ak [data-akkihagy]'); if(kh) kh.hidden = vege;
    const m = document.querySelector('.ak .akx-lab [data-akxment]'); if(m) m.hidden = vege;
    setTimeout(akFokusz, 30);
}
function akFokusz(){ const el = document.querySelector('.ak [data-akszin] input, .ak [data-akszin] .ef-chip.on, .ak [data-akszin] [data-akxment]'); if(el) el.focus({ preventScroll: true }); }
// válasz után: a következő kérdés középre, a beírt érték pedig kis címkeként a rekeszébe repül
function akValasz(x, forras){
    if(akRepul || x !== akLep) return;
    const v = String(akA()[`ak.${akCur}.${AK_LEPESEK[x][0]}`] || '').trim();
    const a = forras && forras.isConnected ? forras.getBoundingClientRect() : null;
    const mozog = !!(v && a && !matchMedia('(prefers-reduced-motion: reduce)').matches);
    akKerdesre(akKovetkezo(akCur, x), mozog ? x : -1);
    const cel = document.querySelector(`.ak [data-akrek="${x}"]`); if(!cel) return;
    if(!mozog){ cel.classList.add('uj'); return; }
    const b = cel.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'akx-repulo'; f.textContent = v;
    f.style.left = (a.left + a.width / 2) + 'px'; f.style.top = (a.top + a.height / 2) + 'px';
    document.body.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => { f.classList.add('ott'); f.style.left = (b.left + b.width / 2) + 'px'; f.style.top = (b.top + b.height / 2) + 'px'; }));
    setTimeout(() => { f.remove(); cel.classList.remove('erkez'); cel.classList.add('uj'); }, 520);
}
// Mentés: a kártya összemegy és a felső sorban a helyére repül, utána beúszik a következő üres kártya.
function akXMent(){
    if(akRepul || !akKitoltve(akCur, 'nev')) return;
    akMent(true);
    const k = document.querySelector('.ak [data-akkartya]'), cel = document.querySelector('.ak [data-akcel]');
    const vege = () => { akRepul = false; akUjSlot = akCur; akUjKartya(); akRajz();
        setTimeout(() => { akUjSlot = 0; document.querySelectorAll('.ak .akx-konf').forEach(x => x.remove()); document.querySelector('.ak .akx-slot.ugrik')?.classList.remove('ugrik'); }, 900);
        setTimeout(akFokusz, 450); };
    if(!k || !cel || matchMedia('(prefers-reduced-motion: reduce)').matches){ vege(); return; }
    akRepul = true;
    const a = k.getBoundingClientRect(), b = cel.getBoundingClientRect();
    const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
    k.classList.remove('akx-be'); k.classList.add('akx-repul');
    k.style.transform = `translate(${dx}px,${dy}px) scale(${b.width / a.width})`;
    setTimeout(vege, 620);
}
function akSlotFrissit(){
    const sl = document.querySelector('.ak .akx-slotok'); if(sl) sl.innerHTML = akSlotokHtml();
    const kv = document.querySelector('.ak .akx-kvota'); if(kv) kv.innerHTML = akKvotaSzoveg();
}
function akRajz(){
    const host = document.querySelector('.ak-test'); if(!host || akI == null) return;
    const r = registry[akI];
    if(typeof imJel === 'function') imJel(r, 'ak:' + akOldal, akOldal === 'ert' ? 'Értékelés' : 'Ajánláskérés', 'ajanlas');
    const fent = host.scrollTop;
    const cim = `<div class="ak-cim"><div><h1>${akOldal === 'ert' ? 'Az Ön véleménye' : 'Ajánlott személyek az<br>OVB személyes vagyontanácsadására'}</h1></div><img src="prezi/ceg/ovb-logo.png" alt="OVB" class="ak-logo"></div>`;
    if(akOldal === 'ert'){
        host.innerHTML = `<div class="ak-lap">${cim}${akMerceHtml()}
            <div class="ak-lab"><div class="ak-lab-kv">${akErtEredmeny()}</div>
                <button type="button" class="ak-kesz" data-akajra>Tovább az ajánlásokhoz →</button></div></div>`;
        host.scrollTop = 0; return;
    }
    if(akLista){
        host.innerHTML = `<div class="akx-lap">
            <div class="akx-fent"><h1>Köszönjük! Ők azok, akikre gondolt</h1>
                <div class="akx-slotok">${akSlotokHtml()}</div><p class="akx-kvota">${akKvotaSzoveg()}</p></div>
            <div class="akx-kozep">${akListaHtml()}</div></div>`;
        host.scrollTop = 0; return;
    }
    host.innerHTML = `<div class="akx-lap">
        <div class="akx-fent"><h1>Kit ismer, akinek ugyanígy hasznos lenne egy ilyen beszélgetés?</h1>
            <div class="akx-slotok">${akSlotokHtml()}</div><p class="akx-kvota">${akKvotaSzoveg()}</p></div>
        <div class="akx-kozep">${akKartyaHtml()}</div>
        <div class="akx-also"><span>Elég a név és a telefonszám – a többi gyorsan bejelölhető.</span>
            <button type="button" class="ak-kesz" data-akkesz${akNevek().length ? '' : ' disabled'}>Kész ✓</button></div></div>`;
    host.scrollTop = fent;
}
// a végén: az összes ajánlott egy listában, átnézésre – a ceruzával bármelyik újra megnyitható
function akListaHtml(){
    const a = akA(), v = (n, k) => esc(String(a[`ak.${n}.${k}`] || '').trim()), nevek = akNevek();
    const sorok = nevek.map(n => `<div class="akl-sor">
        <span class="akl-mono">${esc(akMono(a[`ak.${n}.nev`]))}</span>
        <div class="akl-nev"><b>${v(n, 'nev')}</b><span>${v(n, 'tel') || '<i>nincs telefonszám</i>'}</span></div>
        <div class="akl-hely"><b>${v(n, 'telepules') || '–'}</b><span>${v(n, 'kor') ? v(n, 'kor') + ' éves' : ''}</span></div>
        <div class="akl-fogl">${v(n, 'fogl') || '–'}</div>
        <div class="akl-cimkek">${['lakas', 'lakhelyzet', 'legkisebb', 'vagyon'].map(k => v(n, k)).filter(Boolean).map(x => `<span>${x}</span>`).join('')}</div>
        <div class="akl-miert">${v(n, 'miert') ? `„${v(n, 'miert')}”` : ''}</div>
        <button type="button" class="akl-szerk" data-akszerk="${n}" title="Megnyitás, javítás" aria-label="${v(n, 'nev')} – javítás">✎</button></div>`).join('');
    return `<div class="akl"><div class="akl-fej"><h2>Ajánlások · ${nevek.length} fő</h2><p>Nézzük át együtt: minden név, szám rendben van? A ceruzával bármelyik újra megnyitható.</p></div>
        <div class="akl-lista">${sorok || '<p class="akl-ures">Még nincs ajánlás.</p>'}</div>
        <div class="akl-lab"><button type="button" class="akl-uj" data-akujember>+ Eszébe jutott még valaki?</button>
            <button type="button" class="ak-kesz" data-akveg${nevek.length ? '' : ' disabled'}>Kész ✓</button></div></div>`;
}
// a kvóta és a „Kész” gomb frissítése újrarajzolás nélkül (gépelés közben)
function akSavFrissit(){
    const g = document.querySelector('.ak [data-akkesz]'); if(g) g.disabled = !akNevek().length;
    const nev = String(akA()[`ak.${akCur}.nev`] || '').trim();
    const h = document.querySelector('.ak [data-akxnev]'); if(h) h.textContent = nev || 'Új ajánlott';
    const m = document.querySelector('.ak [data-akxment]'); if(m) m.disabled = !nev;
    const m2 = document.querySelector('.ak [data-akszin] [data-akxment]'); if(m2) m2.disabled = !nev;
    // ha egy már kitöltött kérdést kérdezünk újra, a rekesze gépelés közben is frissül
    const rk = document.querySelector(`.ak [data-akrek="${akLep}"]`);
    if(rk && akLep < AK_LEPESEK.length){ const ert = String(akA()[`ak.${akCur}.${AK_LEPESEK[akLep][0]}`] || '').trim();
        rk.classList.toggle('tele', !!ert); rk.querySelector('b').textContent = ert || '–'; }
    akSlotFrissit();
}
// Egy ajánlott felvétele a 10 perces füzetbe (új ügyfélként, a rating adataival), ajánlónak az ügyféllel.
function akFelvesz(n){
    const a = akA(), r0 = registry[akI], v = k => String(a[`ak.${n}.${k}`] || '').trim(), nev = v('nev');
    if(!nev || a[`ak.${n}.felveve`]) return false;
    const owner = window.sfCurrentUser || {}, details = { kapcsolat: AK_KAPCSOLAT };
    [['eletkor', 'kor'], ['miert', 'miert'], ['lakhelyzet', 'lakhelyzet'], ['legkisebb', 'legkisebb'], ['kapcsolat', 'kapcsolat'], ['vagyon', 'vagyon'],
        ['lakas', 'lakas'], ['foglalkozas', 'fogl'], ['gyerekek', 'gyerek'], ['megjegyzes', 'megj']].forEach(([d, k]) => { if(v(k)) details[d] = v(k); });
    const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    const r = { name: nev, munkatars: r0.munkatars || '', ajanlo: r0.name || '', phone: v('tel'), lakhely: v('telepules'),
        status: 'Új', tp: false, mt: false, elemzes: false, portal: false, tanacsadas: false, ajanlasok: '', details, celok: {},
        ownerUid: owner.uid || '', ownerEmail: owner.email || '', ownerName: owner.name || '', created: new Date().toISOString(), _localKey: localKey };
    registry.push(r);
    a[`ak.${n}.lk`] = localKey;      // melyik ügyfél lett belőle – a későbbi módosítás ezt frissíti
    if(typeof window.sfAddClient === 'function') window.sfAddClient(regClientPayload(r)).then(id => {
        if(!id) return; const rec = registry.find(x => x._localKey === localKey);
        if(rec){ rec.id = id; delete rec._localKey; a[`ak.${n}.rid`] = id; store.save('sf_registry', registry); persistReg(registry.indexOf(rec)); akMent(true); } }).catch(e => console.warn('Ajánlott mentése sikertelen:', e));
    a[`ak.${n}.felveve`] = 1;
    return true;
}
// Egy már felvett ajánlott módosítása: a 10 perces füzetben lévő ügyfelét frissítjük (nem veszünk fel újat).
// Csak az ajánlásban szereplő mezőket írjuk; amit a 10 percesben azóta máshol kitöltöttek, az megmarad.
function akFrissit(n){
    const a = akA(), r0 = registry[akI], v = k => String(a[`ak.${n}.${k}`] || '').trim();
    const nevK = x => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ');
    let ri = registry.findIndex(x => x && ((a[`ak.${n}.rid`] && x.id === a[`ak.${n}.rid`]) || (a[`ak.${n}.lk`] && x._localKey === a[`ak.${n}.lk`])));
    for(const nv of [a[`ak.${n}.nev0`], v('nev')]){ if(ri >= 0 || !nv) continue; ri = registry.findIndex(x => x && nevK(x.name) === nevK(nv) && nevK(x.ajanlo) === nevK(r0.name)); }
    if(ri < 0) return false;
    const r = registry[ri]; r.details = r.details || {};
    let valt = false; const ir = (obj, k, ert) => { if(ert && obj[k] !== ert){ obj[k] = ert; valt = true; } };
    ir(r, 'name', v('nev')); ir(r, 'phone', v('tel')); ir(r, 'lakhely', v('telepules'));
    [['eletkor', 'kor'], ['miert', 'miert'], ['lakhelyzet', 'lakhelyzet'], ['legkisebb', 'legkisebb'], ['vagyon', 'vagyon'],
        ['lakas', 'lakas'], ['foglalkozas', 'fogl'], ['gyerekek', 'gyerek'], ['megjegyzes', 'megj']].forEach(([d, k]) => ir(r.details, d, v(k)));
    if(valt){ if(r.id) a[`ak.${n}.rid`] = r.id; store.save('sf_registry', registry); persistReg(ri); }
    return valt;
}
function akKesz(){
    const r0 = registry[akI], a = akA(), nevek = akNevek();
    const uj = nevek.filter(n => !a[`ak.${n}.felveve`]);
    if(uj.length && !confirm(`${uj.length} ajánlott személy kerül a 10 perces füzetbe, ajánlónak „${r0.name || ''}” lesz megadva. Mehet?`)) return;
    uj.forEach(n => { a[`ak.${n}.nev0`] = String(a[`ak.${n}.nev`] || '').trim(); akFelvesz(n); });
    // a korábban már felvett ajánlottak: ha azóta módosult valami, a meglévő ügyfelet frissítjük
    const frissult = nevek.filter(n => a[`ak.${n}.felveve`] && !uj.includes(n) && akFrissit(n)).length;
    if(frissult && typeof sfToast === 'function') sfToast(`${frissult} korábban felvett ajánlott adatai frissültek a 10 perces füzetben.`);
    r0.ajanlasok = String(Math.max(+r0.ajanlasok || 0, nevek.length));
    // az elégedettség a vezetői áttekintéshez is megmarad
    const pont = AK_KERDESEK.map((_, x) => a[`ak.eg.${x + 1}`]).filter(v => v !== undefined && v !== '').map(Number);
    if(pont.length) r0.elemzofuzet.elegedettseg = { atlag: Math.round(pont.reduce((s, x) => s + x, 0) / pont.length * 10) / 10, kvota: akKvota(), adott: nevek.length, datum: new Date().toISOString() };
    r0.elemzofuzet.talLepes = 'kesz';
    akMent(true); store.save('sf_registry', registry);
    akBezar(true);
    if(typeof refreshMoneyCareer === 'function') refreshMoneyCareer();
}
function akNyomtat(){
    const r = registry[akI], a = akA(), m = Math.max(2, akUtolso());
    const ert = n => [['Név / Életkor', ['nev', 'kor']], ['Település / Telefonszám', ['telepules', 'tel']], ['Miért gondolt rá?', ['miert']],
        ['Lakáshelyzet / Családi állapot', ['lakhelyzet', 'lakas']], ['Foglalkozás / Honnan ismeri?', ['fogl']], ['Legkisebb gyermek', ['legkisebb']], ['Pénzügyi helyzet', ['vagyon']]];
    const szemely = n => n > m ? '<td></td>' : `<td><table class="sz"><tr><th colspan="2">${n}. személy</th></tr>${ert(n).map(([c, k]) => `<tr><td class="c">${c}</td><td>${esc(k.map(x => a[`ak.${n}.${x}`] || '').filter(Boolean).join(' / '))}</td></tr>`).join('')}</table></td>`;
    let sorok = ''; for(let n = 1; n <= m; n += 2) sorok += `<tr>${szemely(n)}${szemely(n + 1)}</tr>`;
    const eg = AK_KERDESEK.map((q, x) => `<tr><td>${esc(q)}</td><td style="text-align:right"><b>${esc(a[`ak.eg.${x + 1}`] ?? '–')}</b> / 10</td></tr>`).join('');
    const w = window.open('', '_blank'); if(!w){ alert('A böngésző letiltotta az új ablakot.'); return; }
    w.document.write(`<!doctype html><html lang="hu"><head><meta charset="utf-8"><title>Ajánlott személyek – ${esc(r.name || '')}</title><style>
        body{font-family:Helvetica,Arial,sans-serif;color:#111;margin:28px;font-size:11px} h1{font-size:20px;margin:0 0 14px;line-height:1.2} h2{font-size:13px;margin:16px 0 6px}
        table{border-collapse:collapse;width:100%} .kulso>tbody>tr>td{width:50%;vertical-align:top;padding:0 8px 14px 0} .eg td{border-bottom:1px solid #ddd;padding:3px 2px}
        .sz th{text-align:left;border-bottom:2px solid #111;padding:3px 0;font-size:11.5px} .sz td{border-bottom:1px solid #999;padding:4px 2px;height:14px} .sz td.c{width:38%;font-weight:700}
        .ny{font-size:9.5px;margin-top:10px} .al{display:flex;gap:30px;margin-top:10px;border:1px dashed #999;padding:10px;align-items:flex-end} .al img{height:50px}
        @media print{tr{break-inside:avoid}}</style></head><body><h1>Ajánlott személyek az<br>OVB személyes vagyontanácsadására</h1>
        <h2>Elégedettség</h2><table class="eg">${eg}</table><h2>Ajánlott személyek</h2>
        <table class="kulso"><tbody>${sorok}</tbody></table>
        <div class="al"><div>Dátum: <b>${new Date().toLocaleDateString('hu-HU')}</b></div><div>Ajánló neve: <b>${esc(r.name || '')}</b></div></div></body></html>`);
    w.document.close(); setTimeout(() => w.print(), 300);
}
document.addEventListener('input', e => {
    const t = e.target; if(akI == null || !t.closest || !t.closest('.ak') || !t.dataset.ak) return;
    akA()[t.dataset.ak] = t.value; akMent(); akSavFrissit();
});
// Enter: a válasz a helyére kerül, jön a következő kérdés
document.addEventListener('keydown', e => {
    const t = e.target; if(akI == null || e.key !== 'Enter' || !t.closest || !t.closest('.ak') || t.dataset.akx == null) return;
    e.preventDefault();
    // Shift/Ctrl/Cmd+Enter: név és telefonszám után nem kell végigmenni a többi kérdésen – jöhet a következő név
    if((e.shiftKey || e.ctrlKey || e.metaKey) && +t.dataset.akx >= 1 && akKitoltve(akCur, 'nev')){ akXMent(); return; }
    akValasz(+t.dataset.akx, t);
});
document.addEventListener('click', e => {
    if(akI == null || !e.target.closest || !e.target.closest('.ak')) return;
    if(e.target.closest('[data-akzar]')){ akBezar(true); return; }
    const eg = e.target.closest('[data-akeg]');
    if(eg){ akA()['ak.eg.' + eg.dataset.akeg] = eg.dataset.v; akMent();
        eg.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === eg); b.setAttribute('aria-checked', b === eg); });
        const kv = document.querySelector('.ak .ak-lab-kv'); if(kv) kv.innerHTML = akErtEredmeny();
        return; }
    if(e.target.closest('[data-akajra]')){ if(talI === akI) talUgrik('aj'); else { akOldal = 'aj'; akRajz(); } return; }
    const op = e.target.closest('[data-akopt]');
    if(op){ const k = op.dataset.akopt, a = akA(), uj = a[k] === op.dataset.v ? '' : op.dataset.v; a[k] = uj; akMent();
        op.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === uj)); akSavFrissit();
        const x = +op.closest('[data-akq]').dataset.akq; if(uj) setTimeout(() => akValasz(x, op), 200); return; }
    if(e.target.closest('[data-akkihagy]')){ if(!akRepul) akKerdesre(akKovetkezo(akCur, akLep)); return; }
    const rek = e.target.closest('[data-akrek]');
    if(rek && !akRepul){ akKerdesre(+rek.dataset.akrek); return; }
    if(e.target.closest('[data-akxment]')){ akXMent(); return; }
    // egy ajánlott újra megnyitása (felső sor vagy a lista ceruzája): az első üres kérdésnél folytatjuk
    const sl = e.target.closest('[data-akslot], [data-akszerk]');
    if(sl && !akRepul){ akMent(true); akCur = +(sl.dataset.akslot || sl.dataset.akszerk); akLep = akKovetkezo(akCur, -1); akLista = false; akRajz(); setTimeout(akFokusz, 450); return; }
    if(e.target.closest('[data-aknyomtat]')){ akNyomtat(); return; }
    if(e.target.closest('[data-akkesz]')){ akMent(true); akLista = true; akRajz(); return; }
    if(e.target.closest('[data-akujember]')){ akUjKartya(); akRajz(); setTimeout(akFokusz, 450); return; }
    if(e.target.closest('[data-akveg]')){ akKesz(); return; }
});
// Nyomtatható összesítő: csak a kitöltött mezők, fejezetenként.
function efNyomtat(){
    const r = registry[efI], a = efA();
    const blokk = efLapok().map(([f, n]) => {
        const tmp = document.createElement('div'); tmp.innerHTML = efLap(f);
        const sorok = [];
        tmp.querySelectorAll('[data-ef]').forEach(el => { const v = (a[el.dataset.ef] || '').toString().trim(); if(!v) return;
            const cim = el.closest('label')?.querySelector('span')?.textContent || el.closest('tr')?.querySelector('td')?.textContent || el.dataset.ef;
            const oszlop = el.closest('td') ? (el.closest('table').querySelectorAll('th')[[...el.closest('tr').children].indexOf(el.closest('td'))]?.textContent || '') : '';
            sorok.push([cim.trim() + (oszlop ? ' – ' + oszlop : ''), v]); });
        const jel = {}; tmp.querySelectorAll('[data-efj]').forEach(b => { const k = b.dataset.efj, v = a[k]; if(v && !jel[k]) jel[k] = [b.closest('.ef-mezo, .ef-rang, .ef-haromszog')?.querySelector('span, b')?.textContent || k, Array.isArray(v) ? v.join(', ') : v]; });
        Object.values(jel).forEach(x => sorok.push(x));
        if(f === 'torodik') EF_CELOK.forEach(([k, nn]) => { if(a['cel.' + k] != null && a['cel.' + k] !== '') sorok.push([nn, a['cel.' + k] + ' pont']); });
        if(f === 'torodik' && efKivCelok(a).length) sorok.push(['Legfontosabb célok', efKivCelok(a).map((k, i) => `${i + 1}. ${(EF_CELOK.find(c => c[0] === k) || [])[1] || k}`).join(', ')]);
        if(f === 'piramis') efPirElemek().forEach(({ id, n: nn, f: fo, szint: sz, csop }) => sorok.push([sz + ' – ' + (csop ? csop + ': ' : '') + nn, EF_PIR_ALL[efPirAllapot(id, fo)[0]][0]]));
        if(f === 'koltseg'){ const t = document.querySelector('.ef [data-efcalc="szabad"]'); if(t) sorok.push(['Szabad jövedelem', t.textContent]); }
        return sorok.length ? `<h2>${n}</h2><table>${sorok.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>` : '';
    }).join('');
    const w = window.open('', '_blank'); if(!w){ alert('A böngésző letiltotta az új ablakot.'); return; }
    w.document.write(`<!doctype html><html lang="hu"><head><meta charset="utf-8"><title>Pénzügyi elemzés – ${esc(r.name || '')}</title><style>
        body{font-family:Helvetica,Arial,sans-serif;color:#0f2a52;margin:32px;font-size:12.5px} h1{font-size:22px;margin:0 0 4px} p{color:#555;margin:0 0 18px}
        h2{font-size:15px;margin:22px 0 6px;border-bottom:2px solid #29b8db;padding-bottom:3px} table{width:100%;border-collapse:collapse} td{padding:4px 6px;border-bottom:1px solid #e5e9f0;vertical-align:top} td:first-child{width:45%;color:#555}
        @media print{h2{break-after:avoid} tr{break-inside:avoid}}</style></head><body><h1>Pénzügyi elemzés – ${esc(r.name || '')}</h1>
        <p>Készült: ${new Date().toLocaleDateString('hu-HU')} · Tanácsadó: ${esc(a['sz.tanacsado'] || a.tanacsado || '')}</p>${blokk || '<p>Még nincs kitöltött mező.</p>'}</body></html>`);
    w.document.close(); setTimeout(() => w.print(), 300);
}
document.addEventListener('input', e => {
    const t = e.target; if(efI == null || !t.closest || !t.closest('.ef') || !t.dataset.ef) return;
    efA()[t.dataset.ef] = t.value; efMent(); efSzamol();
    if(/^lp\.(datum|kezd|hossz)$/.test(t.dataset.ef)) efTaIdozit();
    if(/^gy\.mk\./.test(t.dataset.ef)){ const gy = document.querySelector('.ef [data-efgyabra]'); if(gy) gy.innerHTML = efGyerekAbra(efA()); }
    if(/^(kv\.u\.netto|ny\.)/.test(t.dataset.ef)){ const ab = document.querySelector('.ef [data-efnyabra]'); if(ab) ab.innerHTML = efNyugdijAbra(efA()); }
    const nb = document.querySelector(`.ef-nav [data-effej="${efFej}"]`); if(nb){ const db = efKitoltott(efFej); let em = nb.querySelector('em'); if(db){ if(!em){ em = document.createElement('em'); nb.appendChild(em); } em.textContent = db; } else if(em) em.remove(); }
});
// rögzítő fázisban, hogy a sor saját kattintása (kinyitás) ne fusson le
document.addEventListener('click', e => {
    const nyit = e.target.closest && e.target.closest('[data-elemzes]');
    if(nyit){ e.stopPropagation(); e.preventDefault(); const i = +nyit.dataset.elemzes, r = registry[i];
        // új elemzésnél rákérdezünk: teljes találkozó (bemutatóval) vagy csak a füzet
        if(r && !(r.elemzofuzet && r.elemzofuzet.indult)) talValaszto(i); else efNyit(i); }
}, true);
document.addEventListener('click', e => {
    if(efI == null || !e.target.closest || !e.target.closest('.ef')) return;
    const a = efA();
    const fj = e.target.closest('[data-effej]'); if(fj){ efFej = fj.dataset.effej; efQ = 0; efRajz(true); return; }
    if(e.target.closest('[data-efbezar]')){ efBezar(true); return; }
    const jz = e.target.closest('[data-efjegyz]');
    if(jz){ const pop = document.querySelector('.ef .ef-jz-pop'); if(!pop) return; pop.hidden = !pop.hidden;
        document.querySelector('.ef .ef-jz-g')?.classList.toggle('on', !pop.hidden);
        if(!pop.hidden){ const ta = pop.querySelector('textarea'); ta.value = efA()['jegyzet'] || ''; ta.focus(); }
        else { const lt = document.querySelector('.ef .ef-tart [data-ef="jegyzet"]'); if(lt) lt.value = efA()['jegyzet'] || ''; }
        return; }
    const md = e.target.closest('[data-efmod]');
    if(md){ if(md.dataset.efmod === 'ugyfel'){ efUgyfel = !efUgyfel; store.save('sf_ef_ugyfel', efUgyfel); } else { efEgyes = !efEgyes; efQ = 0; store.save('sf_ef_egyes', efEgyes); } efRajz(true); return; }
    if(e.target.closest('[data-efnav]')){ efNavKicsi = !efNavKicsi; store.save('sf_ef_navkicsi', efNavKicsi); efRajz(false); return; }
    const gy = e.target.closest('[data-efgyors]'); if(gy){ e.preventDefault(); efErtek(gy.dataset.efgyors, efTagol(gy.dataset.v)); return; }
    const lp = e.target.closest('[data-eflep]'); if(lp){ e.preventDefault(); const k = lp.dataset.eflep, ures = !String(efA()[k] || '').trim();
        efErtek(k, ures && k === 'ny.kor' ? '65' : String(Math.max(0, efSzam(efA()[k]) + (+lp.dataset.d)))); return; }
    if(e.target.closest('[data-efosszprint]')){ document.body.classList.add('ef-nyomtat-ossz'); setTimeout(() => { window.print(); document.body.classList.remove('ef-nyomtat-ossz'); }, 50); return; }
    if(e.target.closest('[data-efkihagy]')){ const r = registry[efI], l = r.elemzofuzet.kihagyott = r.elemzofuzet.kihagyott || [];
        if(l.includes(efFej)){ r.elemzofuzet.kihagyott = l.filter(x => x !== efFej); efMent(); efRajz(false); return; }
        l.push(efFej); efMent(); const L = efLapok(), j = L.findIndex(x => x[0] === efFej); if(j < L.length - 1){ efFej = L[j + 1][0]; efQ = 0; } efRajz(true); return; }
    if(e.target.closest('[data-efnyomtat]')){ efNyomtat(); return; }
    if(e.target.closest('[data-efpdf]')){ efPdfKitolt(efI); return; }
    if(e.target.closest('[data-efelo]')){ if(efEgyes && efQ > 0){ efQ--; efEgyesAlkalmaz(); return; }
        const L = efLapok(), j = L.findIndex(x => x[0] === efFej); if(j > 0){ efFej = L[j - 1][0]; efQ = efEgyes ? 9999 : 0; efRajz(true); } return; }
    const lapJel = (k, on) => { const r = registry[efI], l = r.elemzofuzet.keszLapok = r.elemzofuzet.keszLapok || [];
        if(on && !l.includes(k)) l.push(k); if(!on) r.elemzofuzet.keszLapok = l.filter(x => x !== k); };
    if(e.target.closest('[data-eflapkesz]')){ lapJel(efFej, !(registry[efI].elemzofuzet.keszLapok || []).includes(efFej)); efMent(); efRajz(false); return; }
    if(e.target.closest('[data-efkov]')){ if(efEgyes){ const n = efEgyesKerdesek().length; if(efQ < n - 1){ efQ++; efEgyesAlkalmaz(); return; } efQ = 0; }
        const L = efLapok(), j = L.findIndex(x => x[0] === efFej);
        if(efKitoltott(efFej)) lapJel(efFej, true);   // továbblépéskor a kitöltött témakör kipipálódik
        if(j < L.length - 1){ efFej = L[j + 1][0]; efRajz(true); return; }
        // az utolsó fejezeten: az elemzés kész → az EL lépés is pipát kap
        const r = registry[efI]; r.elemzofuzet.kesz = new Date().toISOString(); r.elemzes = true;
        if(talI === efI) talUgrik('b2'); else efBezar(); return; }
    const jb = e.target.closest('[data-efj]');
    if(jb){ const k = jb.dataset.efj, v = jb.dataset.efv;
        if(jb.dataset.efegy){ a[k] = a[k] === v ? '' : v;
            const rg = /^va\.rang(\d)\./.exec(k);
            if(rg && a[k]){ ['hozzáférhetőség', 'hozam', 'biztonság'].forEach(t => { const kk = `va.rang${rg[1]}.${t}`; if(kk !== k && a[kk] === a[k]) a[kk] = ''; }); efMent(); efRajz(false); return; } }
        else { const l = Array.isArray(a[k]) ? a[k] : []; a[k] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; }
        const csop = jb.parentElement; csop.querySelectorAll('[data-efj]').forEach(b => b.classList.toggle('on', jb.dataset.efegy ? a[k] === b.dataset.efv : a[k].includes(b.dataset.efv)));
        efMent(); efSzamol(); if(k === 'lp.helyszin') efTaIdozit(); return; }
    const cb = e.target.closest('[data-efcel]');
    if(cb){ const k = 'cel.' + cb.dataset.efcel; a[k] = a[k] === cb.dataset.efp ? '' : cb.dataset.efp; efMent(); efRajz(false); return; }
    const kv = e.target.closest('[data-efkiv]');
    if(kv){ const l = efKivCelok(a), k = kv.dataset.efkiv;
        if(l.includes(k)) a['cel.kiv'] = l.filter(x => x !== k);
        else if(l.length >= EF_KIV_MAX){ const db = document.querySelector('.ef .ef-kiv-db'); if(db){ db.classList.remove('rezeg'); void db.offsetWidth; db.classList.add('rezeg'); } return; }
        else a['cel.kiv'] = [...l, k];
        efMent(); efRajz(false); return; }
    const vb = e.target.closest('[data-efvan]');
    if(vb){ const k = vb.dataset.efvan; a[k] = a[k] ? '' : '1';
        if(k.endsWith('.nalam') && a[k]) a[k.replace(/\.nalam$/, '.van')] = '1';
        if(k.endsWith('.van') && !a[k]) a[k.replace(/\.van$/, '.nalam')] = '';
        efMent(); efRajz(false); return; }
    const pb = e.target.closest('[data-efpir]');
    if(pb){ const id = pb.dataset.efpir, sor = ['', 'nalam', 'mashol', 'hianyzik', 'nem'], k = 'pir.' + id;
        a[k] = sor[(sor.indexOf(a[k] || '') + 1) % sor.length]; efMent(); efRajz(false); return; }
    if(e.target.closest('[data-efpirmutat]')){ efPiramisMutat(); return; }
    const af = e.target.closest('[data-efajfel]'); if(af){ efAjanlottFelvesz(af.dataset.efajfel); return; }
});
document.addEventListener('toggle', e => { const d = e.target; if(d.matches && d.matches('.ef [data-efbov]')){ if(d.open) efBovNyit.add(d.dataset.efbov); else efBovNyit.delete(d.dataset.efbov); } }, true);
document.addEventListener('keydown', e => { if(e.key === 'Escape' && efI != null && !document.querySelector('.modal-overlay') && !document.querySelector('.ef-pir2-vetit')) efBezar(true); });
// ===== ÜGYLETEK (termékenként egy sor) – a „Pipeline” Excelből és kézzel =====
// r.ugyletek = [{ termek, dij, gyak, eh, esely (0–100), allapot: 'nyitott'|'befizetve'|'nem', ho: 'ÉÉÉÉ-HH', datum: 'ÉÉÉÉ-HH-NN', megj }]
// A „nem” = nem kötött szerződést (a táblázat „off” jelölése). r.par = { nev } – külön ügyfélként vezetett pár.
const UGY_ALLAPOT = [['nyitott', 'Nyitott'], ['befizetve', 'Befizetve'], ['nem', 'Nem kötött']];
const UGY_GYAK = ['havi', 'negyedéves', 'féléves', 'éves', 'egyszeri'];
const UGY_ESELY = [0, 20, 50, 80, 100];
const UGY_TERMEK = ['megtakarítás', 'nyugdíjbiztosítás', 'életbiztosítás', 'személyvédelem', 'balesetbiztosítás', 'egészségpénztár', 'egészségbiztosítás', 'eseti befizetés',
    'kgfb', 'casco', 'lakásbiztosítás', 'társasházbiztosítás', 'utasbiztosítás', 'folyószámla', 'hitel', 'személyi kölcsön', 'LTP', 'okosvédelem', 'vállalati felelősségbiztosítás'];
const ugySzam = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
// összesítés: befizetett EH, nyitott (várható, esélysúlyozott) EH
function ugyOsszeg(l){
    const o = { befizetve: 0, nyitott: 0, sulyozott: 0, db: (l || []).length };
    (l || []).forEach(u => { const eh = ugySzam(u.eh);
        if(u.allapot === 'befizetve') o.befizetve += eh;
        else if(u.allapot !== 'nem'){ o.nyitott += eh; o.sulyozott += eh * ugySzam(u.esely) / 100; } });
    return o;
}
// az ügyfél státusza az ügyleteiből (importkor)
function ugyStatusz(l){
    const fiz = l.some(u => u.allapot === 'befizetve'), nyit = l.some(u => u.allapot === 'nyitott');
    return fiz && nyit ? 'Szerviz' : fiz ? 'Lezárt – Ügyfél' : nyit ? 'Tanácsadás' : 'Lezárt – Nem ügyfél';
}
const ugyHoNev = v => /^\d{4}-\d{2}$/.test(v || '') ? `${v.slice(0, 4)}. ${REG_HO_ROV[+v.slice(5) - 1]}` : '';
function ugyHoOpts(v){
    const ma = new Date(), l = [];
    for(let k = -12; k <= 18; k++){ const d = new Date(ma.getFullYear(), ma.getMonth() + k, 1); l.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); }
    if(v && !l.includes(v)) l.unshift(v);
    return `<option value="">—</option>` + l.map(h => `<option value="${h}"${h === v ? ' selected' : ''}>${ugyHoNev(h)}</option>`).join('');
}
function ugyletekHtml(i, kompakt){
    const r = registry[i], l = r.ugyletek || [], o = ugyOsszeg(l), f = n => Math.round(n).toLocaleString('hu-HU');
    const sel = (j, k, opts, v) => `<select data-ugy="${i}:${j}:${k}">${opts.map(([x, n]) => `<option value="${esc(x)}"${String(v ?? '') === String(x) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const par = r.par && r.par.nev ? r.par.nev : '';
    const parIdx = par ? registry.findIndex(x => x && x !== r && regNevKulcs(x.name) === regNevKulcs(par)) : -1;
    return `<div class="ugy${kompakt ? ' kompakt' : ''}">
        ${kompakt ? '' : `<div class="ugy-par">${par ? `<span>Pár:</span><button type="button" class="ugy-par-chip" data-parnyit="${parIdx}"${parIdx < 0 ? ' disabled title="Nincs ilyen nevű ügyfél a füzetben"' : ' title="Megnyitás"'}>${esc(par)}</button><button type="button" class="ugy-par-x" data-parbont="${i}" title="Pár szétválasztása">✕</button>`
            : `<span>Pár:</span><input list="ugyParLista" data-parnev="${i}" placeholder="partner neve…" autocomplete="off"><button type="button" class="ugy-par-kot" data-parkot="${i}">Összekapcsolás</button>`}</div>`}
        ${kompakt ? '' : `<div class="ugy-ossz"><div><small>Befizetve</small><b>${f(o.befizetve)} EH</b></div><div><small>Nyitott</small><b>${f(o.nyitott)} EH</b></div><div><small>Várható (esélysúlyozott)</small><b>${f(o.sulyozott)} EH</b></div></div>`}
        ${l.length ? `<div class="ugy-tbl-w"><table class="ugy-tbl"><colgroup><col style="width:17%"><col style="width:10%"><col style="width:11%"><col style="width:7%"><col style="width:9%"><col style="width:13%"><col style="width:13%"><col><col style="width:32px"></colgroup><thead><tr><th>Termék</th><th>Díj (Ft)</th><th>Gyakoriság</th><th>EH</th><th>Esély</th><th>Állapot</th><th>Hónap</th><th>Megjegyzés</th><th></th></tr></thead><tbody>
            ${l.map((u, j) => `<tr class="ugy-${esc(u.allapot || 'nyitott')}">
                <td><input data-ugy="${i}:${j}:termek" value="${esc(u.termek || '')}" list="ugyTermekLista"></td>
                <td><input data-ugy="${i}:${j}:dij" value="${esc(u.dij === '' || u.dij == null ? '' : ugySzam(u.dij).toLocaleString('hu-HU'))}" inputmode="decimal" class="sz"></td>
                <td>${sel(j, 'gyak', [['', '—'], ...UGY_GYAK.map(x => [x, x])], u.gyak)}</td>
                <td><input data-ugy="${i}:${j}:eh" value="${esc(u.eh ?? '')}" inputmode="decimal" class="sz kicsi"></td>
                <td>${sel(j, 'esely', UGY_ESELY.map(x => [x, x + '%']), u.esely ?? '').replace('<select ', '<select class="ugy-esely" ')}</td>
                <td>${sel(j, 'allapot', UGY_ALLAPOT, u.allapot || 'nyitott').replace('<select ', `<select class="ugy-all a-${esc(u.allapot || 'nyitott')}" `)}</td>
                <td><select data-ugy="${i}:${j}:ho">${ugyHoOpts(u.ho)}</select></td>
                <td><input data-ugy="${i}:${j}:megj" value="${esc(u.megj || '')}"></td>
                <td><button type="button" class="ugy-tor" data-ugytor="${i}:${j}" title="Törlés">✕</button></td></tr>`).join('')}
        </tbody></table></div>` : '<div class="rc-pane-empty">Még nincs ügylet.</div>'}
        <button type="button" class="ugy-uj" data-ugyuj="${i}">+ Új ügylet</button>
        <datalist id="ugyTermekLista">${UGY_TERMEK.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
        <datalist id="ugyParLista">${registry.filter(x => x && x !== r && x.name && !x.mt).slice(0, 800).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist></div>`;
}
const regNevKulcs = v => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
function ugyMent(i, ujra){ store.save('sf_registry', registry); persistReg(i); if(ujra) renderRegistry(); }
document.addEventListener('input', e => { const t = e.target.closest('[data-ugy]'); if(!t || t.tagName === 'SELECT') return;
    const [i, j, k] = t.dataset.ugy.split(':'), r = registry[+i]; if(!r || !r.ugyletek || !r.ugyletek[+j]) return;
    r.ugyletek[+j][k] = (k === 'dij' || k === 'eh') ? (t.value.trim() === '' ? '' : ugySzam(t.value)) : t.value;
    clearTimeout(window.__ugyT); window.__ugyT = setTimeout(() => ugyMent(+i), 600); });
document.addEventListener('change', e => { const t = e.target.closest('select[data-ugy]'); if(!t) return;
    const [i, j, k] = t.dataset.ugy.split(':'), r = registry[+i]; if(!r || !r.ugyletek || !r.ugyletek[+j]) return;
    r.ugyletek[+j][k] = k === 'esely' ? +t.value : t.value; ugyMent(+i, true); });
document.addEventListener('focusout', e => { if(e.target.closest && e.target.closest('input[data-ugy]')) setTimeout(() => { const a = document.activeElement; if(!(a && a.closest && a.closest('.ugy'))) renderRegistry(); }, 0); });
document.addEventListener('click', e => {
    const uj = e.target.closest('[data-ugyuj]');
    if(uj){ const i = +uj.dataset.ugyuj, r = registry[i]; if(!r) return;
        (r.ugyletek = r.ugyletek || []).push({ termek: '', dij: '', gyak: 'havi', eh: '', esely: 50, allapot: 'nyitott', ho: '', datum: new Date().toISOString().slice(0, 10), megj: '' });
        ugyMent(i, true); return; }
    const tor = e.target.closest('[data-ugytor]');
    if(tor){ const [i, j] = tor.dataset.ugytor.split(':').map(Number), r = registry[i]; if(!r || !r.ugyletek) return;
        if(!confirm('Törlöd ezt az ügyletet?')) return; r.ugyletek.splice(j, 1); ugyMent(i, true); return; }
    const pn = e.target.closest('[data-parnyit]');
    if(pn){ const x = +pn.dataset.parnyit; if(x >= 0){ if(typeof ugyM !== 'undefined' && ugyM) ugyModalNyit(x); else regSorNyit(x, 'ugyletek'); } return; }
    const pb = e.target.closest('[data-parbont]');
    if(pb){ const i = +pb.dataset.parbont, r = registry[i]; if(!r || !r.par) return;
        if(!confirm(`Szétválasztod a párt (${r.par.nev})?`)) return;
        const m = registry.findIndex(x => x && x !== r && x.par && regNevKulcs(x.par.nev) === regNevKulcs(r.name));
        delete r.par; if(m >= 0){ delete registry[m].par; persistReg(m); }
        ugyMent(i, true); return; }
    const pk = e.target.closest('[data-parkot]');
    if(pk){ const i = +pk.dataset.parkot, r = registry[i], inp = document.querySelector(`[data-parnev="${i}"]`), nev = inp ? inp.value.trim() : ''; if(!r || !nev) return;
        r.par = { nev };
        const m = registry.findIndex(x => x && x !== r && regNevKulcs(x.name) === regNevKulcs(nev));
        if(m >= 0 && !registry[m].par){ registry[m].par = { nev: r.name }; persistReg(m); }
        ugyMent(i, true); return; }
});
// ===== ÜGYLETEK NÉZET (10 perces füzet, az Ajánlási fa helyén) =====
// Ügyfelenként egy sor (név, adatok, kezelő / tanácsadó, státusz, EH-összesítő); lenyitva alatta az ügyletek, szerkeszthetően.
const regUgyNyitott = new Set();
let regUgySzuro = 'mind', regUgyHo = '', regUgyTermek = '';
function renderRegUgyletek(matched){
    const host = document.getElementById('regUgy'); if(!host) return;
    const a = document.activeElement; if(a && host.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;   // gépelés közben ne rajzoljuk újra
    const f = n => Math.round(n).toLocaleString('hu-HU');
    const maHo = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    let lista = matched.filter(o => (o.r.ugyletek || []).length);
    const vanAll = (r, st) => (r.ugyletek || []).some(u => (u.allapot || 'nyitott') === st);
    const db = { mind: lista.length, nyitott: lista.filter(o => vanAll(o.r, 'nyitott')).length, befizetve: lista.filter(o => vanAll(o.r, 'befizetve')).length,
        nem: lista.filter(o => o.r.ugyletek.every(u => u.allapot === 'nem')).length };
    const hok = [...new Set(lista.flatMap(o => o.r.ugyletek.map(u => u.ho).filter(Boolean)))].sort();
    const termekek = [...new Set(lista.flatMap(o => o.r.ugyletek.map(u => String(u.termek || '').trim()).filter(Boolean)))].sort((x, y) => x.localeCompare(y, 'hu'));
    if(regUgySzuro === 'nyitott') lista = lista.filter(o => vanAll(o.r, 'nyitott'));
    else if(regUgySzuro === 'befizetve') lista = lista.filter(o => vanAll(o.r, 'befizetve'));
    else if(regUgySzuro === 'nem') lista = lista.filter(o => o.r.ugyletek.every(u => u.allapot === 'nem'));
    if(regUgyHo) lista = lista.filter(o => o.r.ugyletek.some(u => u.ho === regUgyHo));
    if(regUgyTermek) lista = lista.filter(o => o.r.ugyletek.some(u => String(u.termek || '').trim() === regUgyTermek));
    // összesítő a látható ügyfelekre
    const ossz = ugyOsszeg(lista.flatMap(o => o.r.ugyletek)), honap = ugyOsszeg(lista.flatMap(o => o.r.ugyletek.filter(u => u.ho === maHo)));
    const befDb = lista.filter(o => vanAll(o.r, 'befizetve')).length;
    lista = lista.slice().sort((x, y) => { const a2 = ugyOsszeg(x.r.ugyletek), b2 = ugyOsszeg(y.r.ugyletek); return b2.sulyozott - a2.sulyozott || b2.befizetve - a2.befizetve; });
    const kpi = (cim, ert, al, c) => `<div class="ugn-kpi" style="--c:${c}"><small>${cim}</small><b>${ert}</b><span>${al}</span></div>`;
    const sor = ({ r, i }) => {
        const o = ugyOsszeg(r.ugyletek), nyit = regUgyNyitott.has(i), st = regStatusNorm(r.status) || '—';
        const kez = r.ownerName || r.ownerEmail || '';
        return `<div class="ugn-sor${nyit ? ' open' : ''}">
            <div class="ugn-fej" data-ugnfej="${i}">
                <span class="ugn-chev">›</span>
                <div class="ugn-nev"><b>${esc(r.name || 'Nincs név megadva')}</b><small>${esc([r.phone || 'nincs telefonszám', r.lakhely, r.par && r.par.nev ? 'pár: ' + r.par.nev : ''].filter(Boolean).join(' · '))}</small></div>
                <div class="kt-sorok">${kez ? `<div class="kt-k"><i>Kezelő</i><b>${esc(regRovidNev(kez))}</b></div>` : ''}${r.munkatars ? `<div class="kt-t"><i>Tanácsadó</i><span>${esc(r.munkatars)}</span></div>` : ''}</div>
                <div><span class="ugn-st" style="--sc:${regStatusSzin(st)}">${esc(st)}</span></div>
                <div class="ugn-db"><b>${r.ugyletek.length}</b> ügylet</div>
                <div class="ugn-eh f"><small>Befizetve</small><b>${f(o.befizetve)} EH</b></div>
                <div class="ugn-eh n"><small>Nyitott</small><b>${f(o.nyitott)} EH</b></div>
                <div class="ugn-eh v"><small>Várható</small><b>${f(o.sulyozott)} EH</b></div>
            </div>
            ${nyit ? `<div class="ugn-test">${ugyletekHtml(i, true)}<button type="button" class="ugn-adatlap" data-ugnadatlap="${i}">Adatlap megnyitása →</button></div>` : ''}
        </div>`;
    };
    host.innerHTML = `<div class="ugn-kpik">
            ${kpi('Befizetve', f(ossz.befizetve) + ' EH', `${befDb} ügyfél`, '#15803d')}
            ${kpi('Nyitott', f(ossz.nyitott) + ' EH', 'még nincs befizetve', '#b45309')}
            ${kpi('Várható (esély szerint)', f(ossz.sulyozott) + ' EH', 'súlyozott', '#7c3aed')}
            ${kpi(`Ebben a hónapban (${REG_HO_ROV[new Date().getMonth()]})`, f(honap.nyitott) + ' EH', `nyitott · várható: ${f(honap.sulyozott)} EH`, '#1d4ed8')}
        </div>
        <div class="ugn-szuro">${[['mind', 'Mind'], ['nyitott', 'Van nyitott'], ['befizetve', 'Befizetve'], ['nem', 'Csak nem kötött']].map(([k, n]) =>
            `<button type="button" data-ugnszur="${k}" class="${regUgySzuro === k ? 'on' : ''}">${n} ${db[k]}</button>`).join('')}
            <select data-ugnho aria-label="Termelési hónap"><option value="">Termelési hónap: mind</option>${hok.map(h => `<option value="${h}"${h === regUgyHo ? ' selected' : ''}>${ugyHoNev(h)}</option>`).join('')}</select>
            <select data-ugntermek aria-label="Termék"><option value="">Termék: mind</option>${termekek.map(t => `<option${t === regUgyTermek ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
        ${lista.length ? lista.map(sor).join('') : `<div class="rc-empty">${db.mind ? 'Nincs a szűrésnek megfelelő ügyfél.' : 'Még egy ügyfélnél sincs ügylet. Az adatlap „Ügyletek” fülén vehetsz fel, vagy az Admin → Import fülön Excel-pipeline-ból.'}</div>`}`;
}
document.addEventListener('click', e => {
    const host = document.getElementById('regUgy'); if(!host || !host.contains(e.target)) return;
    const fej = e.target.closest('[data-ugnfej]');
    if(fej){ const i = +fej.dataset.ugnfej; if(regUgyNyitott.has(i)) regUgyNyitott.delete(i); else regUgyNyitott.add(i); renderRegistry(); return; }
    const sz = e.target.closest('[data-ugnszur]'); if(sz){ regUgySzuro = sz.dataset.ugnszur; renderRegistry(); return; }
    const ad = e.target.closest('[data-ugnadatlap]'); if(ad){ ugyModalNyit(+ad.dataset.ugnadatlap); return; }
});
document.addEventListener('change', e => {
    if(e.target.matches && e.target.matches('[data-ugnho]')){ regUgyHo = e.target.value; renderRegistry(); }
    else if(e.target.matches && e.target.matches('[data-ugntermek]')){ regUgyTermek = e.target.value; renderRegistry(); }
});
// Kinyitott kártya: bal oldalt állandó összefoglaló, jobb oldalt füles adatlap.
function regCardDetailHtml(i){
    if(matchMedia('(max-width:760px)').matches) return regCardDetailMobil(i);
    const r = registry[i];
    r.details = r.details || {}; r.celok = r.celok || {};
    const hasName = !!(r.name && r.name.trim());
    const ac = hasName ? avatarColor(r.name) : null;
    const histN = (r.kezeloHistory || []).length;
    const ktDone = r.kiertekelo && r.kiertekelo.status === 'elvegezve';
    const tel = String(r.phone || '').replace(/[^\d+]/g, '');
    const noteN = cliNotes(r).length;
    const tabs = [
        ['adatok', 'Adatok', ''],
        ['celok', 'Elemzés / Célok', ''],
        ['ugyletek', 'Ügyletek', (r.ugyletek || []).length ? String(r.ugyletek.length) : ''],
        ['jegyzetek', 'Jegyzetek', noteN ? String(noteN) : '', cliHasUnread(r)],
        ['feladatok', 'Feladatok', regUfFdDb(r)],
        ['tervezet', 'Tervezet', (r.tervezetek || []).length ? String(r.tervezetek.length) : ''],
        ['taer', 'TA eredmény', r.taEredmeny ? '1' : ''],
        ['kiertekelo', 'Kiértékelő', ktDone ? '1' : ''],
        ['hazi', 'Házi feladat', r.hazifeladat ? '1' : ''],
        ['elozmenyek', 'Előzmények', histN ? String(histN) : ''],
        ...(vdKartonLathat(r) ? [['verziok', 'Verziók', '']] : []),
    ];
    let pane;
    if(regDetailTab === 'celok') pane = rdCelokFields(r);
    else if(regDetailTab === 'ugyletek') pane = ugyletekHtml(i);
    else if(regDetailTab === 'jegyzetek') pane = cliNotesHtml(i, 'reg');
    else if(regDetailTab === 'feladatok') pane = regUfFdHtml(r, i);
    else if(regDetailTab === 'tervezet') pane = regTervezetHtml(r, i);
    else if(regDetailTab === 'taer') pane = regTaEredmenyHtml(r, i);
    else if(regDetailTab === 'kiertekelo') pane = kiertekeloSummaryHtml(r.kiertekelo, i) || '<div class="rc-pane-empty">Még nincs kiértékelő telefon rögzítve.</div>';
    else if(regDetailTab === 'elozmenyek') pane = kezeloHistoryHtml(r.kezeloHistory) || '<div class="rc-pane-empty">Még nincs kezelő-váltás.</div>';
    else if(regDetailTab === 'hazi') pane = hfKartonHtml(r, i);
    else if(regDetailTab === 'verziok' && vdKartonLathat(r)) pane = vdVerzioHtml(r, i);
    else pane = rdAdatokFields(r, i);
    if(regDetailTab !== 'adatok') pane = `<div class="rd-doboz">${pane}</div>`;
    const kv = (label, val) => `<div class="rc-kv"><span>${label}</span><b>${esc(val || '—')}</b></div>`;
    return `<div class="rc-detail" data-regdetail="${i}">
        <div class="rc-rail">
            <span class="rc-rail-av${hasName?'':' empty'}"${ac?` style="background:${ac.bg};color:${ac.fg};"`:''}>${hasName?esc(regInitials(r.name)):'?'}</span>
            <input class="rc-rail-nev" data-name="1" value="${esc(r.name||'')}" placeholder="Nincs név megadva" aria-label="Név" title="Kattints a név átírásához">
            <div class="rc-rail-sub">${esc(r.phone||'nincs telefonszám')}</div>
            <label class="rc-rail-st"><span>Státusz</span>${regStatusSelect(i, regStatusNorm(r.status), false).replace('class="status-sel', 'class="status-sel szabad')}</label>
            <div class="rc-qa">
                ${tel ? `<a class="go" href="tel:${esc(tel)}" title="Hívás"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/></svg>Hívás</a>
                <a href="sms:${esc(tel)}" title="SMS"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>SMS</a>`
                : '<span class="rc-qa-none">Adj meg telefonszámot a gyorshíváshoz</span>'}
                <button data-cltask="${i}" title="Feladat létrehozása a Google Tasks-ban"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>Feladat</button>
                <button data-elemzes="${i}" class="rc-qa-ef" title="Online elemzőfüzet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></svg>${r.elemzofuzet && r.elemzofuzet.kesz ? 'Elemzés ✓' : r.elemzofuzet ? 'Elemzés folytatása' : 'Elemzés indítása'}</button>
            </div>
            ${kv('Ajánló', r.ajanlo)}
            ${kv('Település', r.lakhely)}
            ${kv('Tanácsadó', r.munkatars)}
            ${kv('Kezelő', r.ownerName)}
        </div>
        <div class="rc-main">
            <div class="rc-tabs">
                ${tabs.map(([key,label,badge,dot]) => `<button data-rdtab="${key}"${regDetailTab===key?' class="on"':''}>${label}${dot?'<span class="cli-dot"></span>':''}${badge?`<span class="b">${badge}</span>`:''}</button>`).join('')}
            </div>
            <div class="rc-pane">${pane}</div>
            <div class="rc-foot">
                <span class="rc-saved"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 5 5L20 7"/></svg>Automatikusan mentve</span>
                <button class="btn" data-ath2="${i}" style="margin-left:auto;" title="Az ügyfél átkerül a 2 órás füzetbe (munkatárs-jelölt)">Áthelyezés a 2 órás füzetbe →</button>
                <button class="btn primary" id="rdClose" style="margin-left:9px;">Kész</button>
            </div>
        </div>
    </div>`;
}
// ===== Telefonos ügyfél-adatlap (2-es design, Ma oldal stílus): három fehér kártya =====
// 1. fejléc: név, státusz-/terv-pirulák, 4 gomb · 2. info: rating-kör + ikonos adatok ·
// 3. a részek ikonos listája, a nyitott rész a sora alatt (egyszerre egy; '' = mind csukva).
// Közös a 10 perces (data-rdtab) és a 2 órás (data-kettab) füzetben.
function rcmRatHtml(x, cim, tabAttr){
    const ossz = x.reszek.length;
    return `<button type="button" class="rcm-rat" ${tabAttr}="adatok"><span class="rc-rating nagy" style="--p:${x.pct || 0};--c:${regRatingSzin(x.pct)}"><b>${x.pct == null ? '–' : x.pct + '%'}</b></span>
        <span><b>${cim}</b><small>${x.n ? `Rating ${x.pont}/${x.max} · ${x.n}/${ossz} szempont` : 'Töltsd ki az adatokat'}${x.n && x.n < ossz ? ' · <em>hiányzik ' + (ossz - x.n) + '</em>' : ''}</small></span></button>`;
}
function rcmAdatlap(o){
    const { r, i } = o, hasName = !!(r.name && r.name.trim()), ac = hasName ? avatarColor(r.name) : null;
    const tel = String(r.phone || '').replace(/[^\d+]/g, '');
    const gomb = (ik, nev, extra) => `${sfIkon(ik)}<span>${nev}</span>`;
    const ak = (tel ? `<a class="go" href="tel:${esc(tel)}">${gomb('telefon', 'Hívás')}</a><a href="sms:${esc(tel)}">${gomb('uzenet', 'SMS')}</a>`
            : `<span class="ki">${gomb('telefon', 'Hívás')}</span><span class="ki">${gomb('uzenet', 'SMS')}</span>`)
        + `<button type="button" data-cltask="${i}">${gomb('pipadoboz', 'Feladat')}</button>` + (o.negyedik || '');
    return `<div class="rc-detail rcm" ${o.attr}="${i}">
        <div class="rcm-k rcm-fej">
            <span class="rcm-av${hasName ? '' : ' empty'}"${ac ? ` style="background:${ac.bg};color:${ac.fg};"` : ''}>${hasName ? esc(regInitials(r.name)) : '?'}</span>
            <div class="rcm-nv"><input class="rcm-nev" ${o.nevAttr} value="${esc(r.name || '')}" placeholder="Nincs név megadva" aria-label="Név"><div class="rcm-pk">${o.pirulak || ''}</div></div>
            <span class="rcm-fg">${o.panel ? adlSzelesGomb() : ''}<button type="button" class="rcm-x" id="${o.zarId}" aria-label="Bezárás" title="Bezárás (Esc)">${sfIkon('x')}</button></span>
            ${o.lepesek ? `<div class="rcm-lep rc-lepesek">${o.lepesek}</div>` : ''}
            <div class="rcm-ak">${ak}</div></div>
        <div class="rcm-k rcm-info">${rcmRatHtml(o.x, o.ratCim, o.tabAttr)}
            <div class="rcm-mezok">${o.mezok.map(m => `<label class="rcm-m${m.szeles ? ' szeles' : ''}">${sfIkonLap(m.ik, m.szin)}<span><small>${m.cim}</small>${m.html}</span></label>`).join('')}</div>${o.kiemelt || ''}</div>
        <div class="rcm-k rcm-lst">${o.reszek.map(x => { const ny = o.akt === x.k;
            return `<div class="rcm-sz${ny ? ' ny' : ''}"><button type="button" class="rcm-sz-f" ${o.tabAttr}="${x.k}">${sfIkonLap(x.ik, x.szin)}<b>${x.cim}${x.pont ? '<span class="cli-dot"></span>' : ''}</b><small>${x.al || ''}</small>${sfIkon('jobbra')}</button>
                ${ny ? `<div class="rcm-sz-b">${x.pane()}</div>` : ''}</div>`; }).join('')}</div>
        <div class="rcm-lab">${o.lab || ''}</div>
    </div>`;
}
function regCardDetailMobil(i, panel){
    const r = registry[i];
    r.details = r.details || {}; r.celok = r.celok || {};
    const noteN = cliNotes(r).length, histN = (r.kezeloHistory || []).length, ktDone = r.kiertekelo && r.kiertekelo.status === 'elvegezve';
    const SZ = ['eletkor', 'lakhelyzet', 'lakas', 'kapcsolat', 'honnan', 'foglalkozas', 'vagyon', 'gyerekek', 'legkisebb', 'miert'];
    const kitolt = SZ.filter(k => String(r.details[k] || '').trim()).length;
    const inp = (rf, ph) => `<input data-ri="${i}" data-rf="${rf}" value="${esc(r[rf] || '')}" placeholder="${ph || '—'}">`;
    const tervP = r.tervHo ? `<span class="rcm-p kek">${sfIkon('celkereszt')}${esc(regTervBadgeSzo(r))}</span>` : '';
    return rcmAdatlap({ r, i, panel, attr: 'data-regdetail', nevAttr: 'data-name="1"', zarId: 'rdClose', tabAttr: 'data-rdtab', akt: regDetailTab,
        pirulak: `<span class="rcm-p st">${regStatusSelect(i, r.status, false).replace('class="status-sel', 'class="status-sel szabad')}</span>${tervP}`,
        negyedik: `<button type="button" data-elemzes="${i}" class="${r.elemzofuzet ? 'rcm-ef' : ''}">${sfIkon('lista')}<span>${r.elemzofuzet && !r.elemzofuzet.kesz ? 'Folytatás' : 'Elemzés'}</span></button>`,
        x: regRating(r), ratCim: 'Könnyű találkozó?', lepesek: regLepesek(i, r, false),
        // a tervezett hónap és egység kiemelve, mint a lenyitott soron
        kiemelt: `<div class="rd-terv rcm-terv-k${r.tervHo ? ' van' : ''}"><span class="rd-terv-ik">${RD_TARGET_IC}</span>
            <label><b>Tervezett hónap és egység</b><span>${r.tervHo ? 'Ebben a hónapban, ennyi egységgel számol a Csapatterv' : 'Állítsd be, hogy a Csapattervben megjelenjen'}</span></label>
            <select data-ri="${i}" data-rf="tervHo" aria-label="Tervezett hónap">${regTervHoOpts(r.tervHo)}</select>
            <span class="rd-terv-eh"><input type="number" min="0" step="1" inputmode="decimal" data-ri="${i}" data-rf="egyseg" value="${esc(r.egyseg || '')}" placeholder="0" aria-label="Tervezett egység (EH)"><em>EH</em></span></div>`,
        mezok: [
            { ik: 'telefon', szin: 'zold', cim: 'Telefon', html: inp('phone') },
            { ik: 'csoport', szin: 'kek', cim: 'Ajánló', html: inp('ajanlo') },
            { ik: 'hely', szin: 'narancs', cim: 'Település', html: inp('lakhely') },
            { ik: 'ember', szin: 'teal', cim: 'Tanácsadó', html: inp('munkatars') },
            { ik: 'aktataska', szin: 'acel', cim: 'Kezelő', html: regKezeloControl(i, r, false) },
            { ik: 'naptar', szin: 'cian', cim: 'Elemzés időpontja', html: `<input type="date" data-ri="${i}" data-rf="elemzesDatum" value="${esc(r.elemzesDatum || '')}" aria-label="Elemzés időpontja" title="Az előtte lévő napra visszahívás-feladat készül">` },
        ],
        reszek: [
            { k: 'adatok', ik: 'ember', szin: 'teal', cim: 'Személyes adatok', al: `${kitolt}/${SZ.length}`, pane: () => rdAdatokFields(r, i, true) },
            { k: 'celok', ik: 'lista', szin: 'cian', cim: 'Elemzés / Célok', al: '', pane: () => rdCelokFields(r) },
            { k: 'ugyletek', ik: 'aktataska', szin: 'narancs', cim: 'Ügyletek', al: (r.ugyletek || []).length ? String(r.ugyletek.length) : '—', pane: () => ugyletekHtml(i) },
            { k: 'jegyzetek', ik: 'uzenet', szin: 'kek', cim: 'Jegyzetek', al: noteN ? String(noteN) : '—', pont: cliHasUnread(r), pane: () => cliNotesHtml(i, 'reg') },
            { k: 'feladatok', ik: 'pipadoboz', szin: 'indigo', cim: 'Feladatok', al: regUfFdDb(r) || '—', pane: () => regUfFdHtml(r, i) },
            { k: 'taer', ik: 'pipadoboz', szin: 'indigo', cim: 'TA eredmény', al: r.taEredmeny ? ((TA_ERED.find(x => x[0] === r.taEredmeny.e) || [, ''])[1].split(' ')[0]) : '—', pane: () => regTaEredmenyHtml(r, i) },
            { k: 'tervezet', ik: 'lista', szin: 'indigo', cim: 'Tervezet', al: (r.tervezetek || []).length ? String(r.tervezetek.length) : '—', pane: () => regTervezetHtml(r, i) },
            { k: 'kiertekelo', ik: 'pipadoboz', szin: 'zold', cim: 'Kiértékelő', al: ktDone ? 'kész' : '—', pane: () => kiertekeloSummaryHtml(r.kiertekelo, i) || '<div class="rc-pane-empty">Még nincs kiértékelő telefon rögzítve.</div>' },
            { k: 'hazi', ik: 'lista', szin: 'teal', cim: 'Házi feladat', al: r.hazifeladat ? 'határidő ' + hfDatSzo(r.hazifeladat.hatarido).split(',')[0] : '—', pane: () => hfKartonHtml(r, i) },
            { k: 'elozmenyek', ik: 'ora', szin: 'acel', cim: 'Előzmények', al: histN ? String(histN) : '—', pane: () => kezeloHistoryHtml(r.kezeloHistory) || '<div class="rc-pane-empty">Még nincs kezelő-váltás.</div>' },
            ...(vdKartonLathat(r) ? [{ k: 'verziok', ik: 'ora', szin: 'indigo', cim: 'Verziók', al: 'korábbi állapotok', pane: () => vdVerzioHtml(r, i) }] : []),
        ],
        lab: `<button type="button" data-ath2="${i}">Áthelyezés a 2 órás füzetbe →</button><button type="button" class="del" data-rdel="${i}">Törlés</button>` });
}
// ===== PIPELINE NÉZET – állapot-oszlopok, húzható kártyákkal =====
const REG_PIPE_COLS = [
    { key:'Új',                  label:'Új',            color:'#94a3b8' },
    { key:'Telefonra Vár',       label:'Telefonra vár', color:'#16a34a' },
    { key:'Elemzés',             label:'Elemzés',       color:'#d97706' },
    { key:'Tanácsadás',          label:'Tanácsadás',    color:'#7c3aed' },
    { key:'Szerviz',             label:'Szerviz',       color:'#2563eb' },
];
// A lezárt oldal: külön oszlop annak, akiből ügyfél lett, és annak, akiből nem.
// A KPI-sáv csak a folyamatban lévő oszlopokat számolja, ezért maradnak külön.
const REG_PIPE_CLOSED = [
    { key:'Lezárt – Ügyfél',     label:'Ügyfél',        color:'#0d9488' },
    { key:'Lezárt – Nem ügyfél', label:'Nem ügyfél',    color:'#dc2626' },
    { key:'Inaktív',             label:'Inaktív',       color:'#94a3b8' },
    { key:'Archív',              label:'Archív',        color:'#64748b' },
];
const STATUS_DOT = { gray:'#94a3b8', green:'#16a34a', blue:'#2563eb', amber:'#d97706', purple:'#7c3aed', red:'#dc2626', teal:'#0d9488', slate:'#64748b' };
const PIPE_IC = {
    phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/></svg>',
    pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
    clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};
// Az ügyféltől kapott ajánlások száma – a mező szövegként tárolódik, mint a többi.
function ajanlasNum(r){ const n = parseFloat(String(r && r.ajanlasok || '').replace(',','.')); return isNaN(n) || n <= 0 ? 0 : n; }
// A státusz nélküli (frissen felvitt) ügyfél az "Új" oszlopba kerül.
// Kanban: a lezárt státuszok (Ügyfél, Nem ügyfél, Inaktív, Archív) egy közös „Lezárva” oszlopban
const REG_KANBAN_LEZ = 'Lezárva';
function regPipeCol(status){
    const st = regStatusNorm(status);
    if(REG_PIPE_CLOSED.some(c => c.key === st)) return REG_KANBAN_LEZ;
    return REG_PIPE_COLS.some(c => c.key === st) ? st : 'Új';
}
// oszloponként alapból 5 kártya (egy képernyőn elférjen), a többi a „+N további” gombbal nyílik
const REG_KANBAN_MAX = 5;
let regPipeTobb = new Set();
function regPipeCardHtml(r, i){
    const hasName = !!(r.name && r.name.trim());
    const ac = hasName ? avatarColor(r.name) : null;
    return `<div class="pipe-card${i===regExpandedIdx?' sel':''}" draggable="true" data-pipe="${i}">
        <div class="pipe-top">
            <span class="reg-avatar${hasName?'':' empty'}"${ac?` style="background:${ac.bg};color:${ac.fg};"`:''}>${hasName?esc(regInitials(r.name)):'?'}</span>
            <div style="min-width:0;">
                <div class="pipe-nm${hasName?'':' empty'}">${hasName?esc(r.name):'Nincs név megadva'}</div>
                ${r.ajanlo?`<div class="pipe-sub">Ajánló: ${esc(r.ajanlo)}</div>`:''}
                ${r.tervHo?`<div style="margin-top:4px">${regTervBadge(r).replace('reg-terv-badge', 'reg-terv-badge reg-terv-pipe')}</div>`:''}
            </div>
        </div>
        ${(r.phone||r.lakhely)?`<div class="pipe-meta">
            ${r.phone?`<div>${PIPE_IC.phone}${esc(r.phone)}</div>`:''}
            ${r.lakhely?`<div>${PIPE_IC.pin}${esc(r.lakhely)}</div>`:''}
        </div>`:''}
        <div class="pipe-foot">
            <span class="pipe-chip${r.tp?' tp':''}">TP</span>
            <span class="pipe-chip${r.elemzes?' on':''}">EL</span>
            <span class="pipe-chip${r.portal?' on':''}">PF</span>
            <span class="pipe-chip${r.tanacsadas?' on':''}">TA</span>
            ${regPipeCol(r.status) === REG_KANBAN_LEZ ? (() => { const c = REG_PIPE_CLOSED.find(x => x.key === regStatusNorm(r.status)) || {}; return `<span class="pipe-lez" style="--c:${c.color || '#64748b'}">${esc(c.label || r.status)}</span>`; })() : ''}
            ${ajanlasNum(r) ? `<span class="pipe-ref" title="Tőle kapott ajánlások">${ajanlasNum(r)} ajánlás</span>` : ''}
        </div>
    </div>`;
}
function renderRegPipeline(matched){
    const host = document.getElementById('regPipeline');
    if(!host) return;
    const cols = REG_PIPE_COLS.concat([{ key: REG_KANBAN_LEZ, label: 'Lezárva', color: '#0d9488' }]);
    const buckets = {}; cols.forEach(c => buckets[c.key] = []);
    matched.forEach(o => buckets[regPipeCol(o.r.status)].push(o));
    const board = cols.map(c => { const l = buckets[c.key], tobb = regPipeTobb.has(c.key), lat = tobb ? l : l.slice(0, REG_KANBAN_MAX), rejt = l.length - lat.length;
        return `<div class="pipe-col${tobb ? ' tobb' : ''}" data-pipecol="${esc(c.key)}">
        <div class="pipe-head"><span class="pipe-dot" style="background:${c.color};"></span><span class="nm">${esc(c.label)}</span><span class="n">${l.length}</span></div>
        <div class="pipe-cards">${lat.map(o => regPipeCardHtml(o.r, o.i)).join('') || '<div class="pipe-empty">Húzz ide kártyát</div>'}
            ${rejt > 0 ? `<button type="button" class="pipe-tobb" data-pipetobb="${esc(c.key)}" title="${esc(l.slice(REG_KANBAN_MAX).map(o => o.r.name || 'Névtelen').join(', '))}">+ ${rejt} további</button>`
                : tobb && l.length > REG_KANBAN_MAX ? `<button type="button" class="pipe-tobb" data-pipetobb="${esc(c.key)}">Kevesebb</button>` : ''}</div>
    </div>`; }).join('');
    host.innerHTML = `<div class="pipe-board">${board}</div>`;
}
// ===== EGYSÉGES ÜGYFÉL-ADATLAP – jobb oldali panel =====
// Mindenhol ugyanaz a kártyás adatlap (ami telefonon is): a Kanbanban, a táblázatban és a kezdőlapról
// megnyitva jobbról nyíló panelben. A táblázatban a régi lenyíló sor visszakapcsolható
// (Beállítások → Megjelenés → Ügyfél-adatlap a táblázatban). Telefonon a táblázat sora nyílik le, mint eddig.
// A panel kiszélesíthető (a választás megmarad: sf_adl_szeles).
const adlMobil = () => matchMedia('(max-width:760px)').matches;
const adlLenyit = () => { try { return localStorage.getItem('sf_adl_lenyit') === '1'; } catch(_){ return false; } };
const adlTablaPanel = () => !adlMobil() && !adlLenyit();
const adlAlapTab = () => adlMobil() || adlTablaPanel() ? '' : 'adatok';
let adlSzeles = (() => { try { return localStorage.getItem('sf_adl_szeles') === '1'; } catch(_){ return false; } })();
const ADL_SZEL_IC = '<svg class="sf-ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
const ADL_SZUK_IC = '<svg class="sf-ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>';
function adlSzelesGomb(){
    const t = adlSzeles ? 'Keskeny panel' : 'Kiszélesítés';
    return adlMobil() ? '' : `<button type="button" class="rcm-x rcm-szel" data-adlszeles aria-pressed="${adlSzeles}" title="${t}" aria-label="${t}">${adlSzeles ? ADL_SZUK_IC : ADL_SZEL_IC}</button>`;
}
const adlPanelHtml = belso => `<div class="adl${adlSzeles ? ' szeles' : ''}" role="dialog" aria-label="Ügyfél adatlapja"><div class="adl-b">${belso}</div></div>`;
// a kezdőlapi modálban nyitott adatlap mellett ne legyen még egy ugyanarról a füzet oldalán
const adlModalban = ket => typeof ugyM !== 'undefined' && !!ugyM && !!ugyM.ket === ket;
function adlRajz(host, i, kell, attr, html){
    const a = document.activeElement;
    // gépelés közben nem rajzoljuk újra (a mező elvesztené a fókuszt)
    if(kell && a && host.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'date' && host.querySelector(`[${attr}="${i}"]`)) return;
    const b0 = host.querySelector('.adl-b'), gorg = b0 ? b0.scrollTop : 0, ugyanaz = host.dataset.i === String(i);
    // a már nyitott panelnek csak a tartalma cserélődik – így a beúszás nem indul újra minden kattintásra
    if(kell && b0){ b0.innerHTML = html(); host.firstElementChild.classList.toggle('szeles', adlSzeles); }
    else host.innerHTML = kell ? adlPanelHtml(html()) : '';
    host.dataset.i = kell ? String(i) : '';
    document.body.classList.toggle('adl-nyitva', !!(document.querySelector('#regAdl .adl, #ketAdl .adl')));
    if(kell && ugyanaz) host.querySelector('.adl-b').scrollTop = gorg;
}
function regAdlRajz(){
    const host = document.getElementById('regAdl'); if(!host) return;
    const i = regExpandedIdx, kell = i != null && !!registry[i] && !adlModalban(false) && (regView === 'pipeline' || (regView === 'tabla' && adlTablaPanel()));
    adlRajz(host, i, kell, 'data-regdetail', () => regCardDetailMobil(i, true));
}
function ketAdlRajz(){
    const host = document.getElementById('ketAdl'); if(!host) return;
    const i = ketorasExpandedIdx, kell = i != null && !!registry[i] && !adlModalban(true) && (ketorasView === 'pipeline' || (ketorasView === 'lista' && adlTablaPanel()));
    adlRajz(host, i, kell, 'data-tobdetail', () => ketCardDetailMobil(i, true));
}
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('[data-adlszeles]')) return;
    adlSzeles = !adlSzeles; try { localStorage.setItem('sf_adl_szeles', adlSzeles ? '1' : ''); } catch(_){}
    document.querySelectorAll('.adl, .ugy-m').forEach(x => x.classList.toggle('szeles', adlSzeles));
    document.querySelectorAll('[data-adlszeles]').forEach(b => { b.outerHTML = adlSzelesGomb(); });
});
// Esc: a nyitott panel bezárása (ha nincs fölötte felugró ablak)
document.addEventListener('keydown', e => {
    if(e.key !== 'Escape' || document.querySelector('.modal-overlay:not([hidden]), .ef-pir2-vetit')) return;
    const reg = document.getElementById('regAdl'), ket = document.getElementById('ketAdl');
    if(reg && reg.firstChild && !document.getElementById('page-ugyfelek').hidden){ regExpandedIdx = null; renderRegistry(); }
    else if(ket && ket.firstChild && !document.getElementById('page-ketoras').hidden){ ketorasExpandedIdx = null; renderKetorasList(); }
});

// ===== AUTOMATIKUS HÍVÁS-FELADATOK =====
// Az elemzés (r.elemzesDatum) és a tanácsadás (elemzőfüzet: lp.datum) előtti napra egy-egy feladat kerül
// a Google Tasks-ba, az ügyfélhez kötve (Feladatok fül). r.autoFd = { el: { d, id, lista }, ta: {…} } –
// ugyanarra a dátumra nem jön létre újra; ha a dátum változik, a régi feladat törlődik és új készül.
const regTaDatum = r => (r && r.elemzofuzet && r.elemzofuzet.a && r.elemzofuzet.a['lp.datum']) || '';
const regYmd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const regAutoFdFut = new Set();
async function regAutoFeladatok(idx){
    const r = registry[idx];
    if(!r || !r.id || regIsClosed(r.status) || regIsArchived(r.status) || typeof window.sfCreateTask !== 'function') return;
    if(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid) return;   // más nézetében nem
    const ma = regYmd(new Date());
    const fajtak = [
        ['el', r.elemzesDatum || '', d => `Visszahívás – ${r.name || 'ügyfél'}: holnap elemzés (időpont megerősítése)`],
        ['ta', regTaDatum(r), d => `Időpont-biztosító hívás – ${r.name || 'ügyfél'}: holnap tanácsadás`]
    ];
    for(const [k, datum, cim] of fajtak){
        const kulcs = r.id + '_' + k; if(regAutoFdFut.has(kulcs)) continue;
        const volt = (r.autoFd || {})[k];
        if(volt && volt.d === datum) continue;
        if(!datum && !volt) continue;
        regAutoFdFut.add(kulcs);
        try {
            if(volt && volt.id && volt.lista && typeof window.sfFeladatTorol === 'function'){ try { await window.sfFeladatTorol(volt.lista, volt.id); } catch(e){} }
            r.autoFd = r.autoFd || {}; delete r.autoFd[k];
            if(datum){
                const e = new Date(datum + 'T12:00:00'); e.setDate(e.getDate() - 1);
                const hat = regYmd(e);
                if(hat >= ma){
                    const lista = store.load('sf_clienttask_list', '') || '';
                    const note = [r.name, r.phone, r.lakhely].filter(Boolean).join(' · ');
                    const c = await window.sfCreateTask(cim(datum), note, hat, lista, { id: r.id, name: r.name || '' });
                    const m = c && c.selfLink ? /\/lists\/([^/]+)\/tasks\//.exec(c.selfLink) : null;
                    r.autoFd[k] = { d: datum, id: (c && c.id) || '', lista: m ? decodeURIComponent(m[1]) : lista };
                } else r.autoFd[k] = { d: datum, id: '', lista: '' };   // múltbeli időpont: nem kell feladat
            }
            const i = registry.indexOf(r); if(i >= 0){ store.save('sf_registry', registry); persistReg(i); }
        } catch(e){ console.warn('Automatikus feladat:', e); }
        finally { regAutoFdFut.delete(kulcs); }
    }
}
window.sfRegAutoFeladatok = regAutoFeladatok;
// a 10 perces füzet megnyitásakor (legfeljebb percenként) pótolja a hiányzó automatikus feladatokat
let regAutoFdUtolso = 0;
function regAutoFdMind(){
    if(Date.now() - regAutoFdUtolso < 60000 || typeof window.sfCreateTask !== 'function') return;
    regAutoFdUtolso = Date.now();
    const ma = regYmd(new Date());
    registry.forEach((r, i) => { if(!r || !r.id) return;
        const kell = (d, k) => d && d >= ma && !((r.autoFd || {})[k] && r.autoFd[k].d === d);
        if(kell(r.elemzesDatum, 'el') || kell(regTaDatum(r), 'ta')) regAutoFeladatok(i); });
}

// ===== TA EREDMÉNYE és LEZÁRÁS EGYSÉGGEL =====
// A TA kör bepipálásakor felugrik: sikeres (ügyfél lett – hány egység) / gondolkodik / nem lett ügyfél.
// A mentés felajánlja a megfelelő lezárási státuszt. r.taEredmeny = { e: 'siker'|'gondolkodik'|'nem', es, megj, d }
const TA_ERED = [['siker', 'Sikeres – ügyfél lett'], ['gondolkodik', 'Gondolkodik / még nyitott'], ['nem', 'Nem lett ügyfél']];
function regModal(cim, torzs, gombok){
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal ta-m" role="dialog" aria-modal="true"><div class="modal-head">${cim}</div><div class="modal-body">${torzs}</div>
        <div class="modal-foot">${gombok}</div></div>`;
    document.body.appendChild(ov); return ov;
}
const regEsSzam = v => { const n = parseFloat(String(v || '').replace(',', '.')); return isNaN(n) ? '' : String(n); };
function regTaEredmenyModal(idx, opt){
    const r = registry[idx]; if(!r) return;
    opt = opt || {};
    // státuszváltásból nyitva: az eredmény a választott lezárásból jön; szerviz után új eredmény (a régi egység nem öröklődik)
    const t = opt.e ? Object.assign({}, opt.uj ? {} : (r.taEredmeny || {}), { e: opt.e }) : (r.taEredmeny || {});
    // Szervizből lezárva: ugyanaz a folyamat, de a szerviz (új kötés) szövegével
    const SZV_ERED = { siker: 'Sikeres – új kötés lett', gondolkodik: 'Gondolkodik / még nyitott', nem: 'Nem lett új kötés' };
    const ov = regModal(`${opt.szerviz ? 'Szerviz eredménye' : 'TA eredménye'} – ${esc(r.name || 'ügyfél')}`, `${opt.alcim ? `<p class="ta-kerd">${esc(opt.alcim)}</p>` : ''}
        <div class="ta-er">${TA_ERED.map(([k, n]) => `<label class="ta-er-o"><input type="radio" name="taEr" value="${k}"${(t.e || 'siker') === k ? ' checked' : ''}><span>${opt.szerviz ? SZV_ERED[k] : n}</span></label>`).join('')}</div>
        <div class="ta-es">${opt.terv || ''}${regTervHoOk(r.tervHo) && parseFloat(String(r.egyseg || '').replace(',', '.')) > 0 && !regIsClosed(r.status) ? `<p class="ta-terv">Tervezett: <b>${esc(r.egyseg)} EH</b> (${esc(regHoSzo(r.tervHo))})</p>` : ''}<label for="taEs">Hány egység (ES)?</label><input id="taEs" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(t.es != null ? t.es : '')}" placeholder="0">
            <div class="ta-ugy"><div class="ta-ugy-fej"><b>Mit kötött?</b><small>az Ügyletekhez kerül</small></div><div class="ta-ugy-l"></div>
            <button type="button" class="ta-ugy-uj" data-taugyuj>+ termék</button>
            <datalist id="taTermekLista">${UGY_TERMEK.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div></div>
        <div><label for="taMegj">Megjegyzés</label><input id="taMegj" type="text" value="${esc(t.megj || '')}" placeholder="${opt.szerviz ? 'pl. mit kötött a szervizen, mi a következő lépés' : 'pl. mit kötött, mikor hívjuk vissza'}"></div>
        <label class="ta-st"><input type="checkbox" id="taStat" checked><span></span></label>`,
        `<button class="btn" data-tax>${opt.e ? 'Később' : 'Mégse'}</button><button class="btn primary" data-taok>Mentés</button>`);
    const er = () => (ov.querySelector('input[name="taEr"]:checked') || {}).value || 'siker';
    const frissit = () => { const e = er(), cel = e === 'siker' ? 'Lezárt – Ügyfél' : e === 'nem' ? 'Lezárt – Nem ügyfél' : '';
        ov.querySelector('.ta-es').hidden = e !== 'siker';
        const st = ov.querySelector('.ta-st'); st.hidden = !cel || regStatusNorm(r.status) === cel;
        st.querySelector('span').textContent = `Státusz átállítása: ${cel}`; };
    ov.addEventListener('change', frissit); frissit();
    // „Mit kötött?” – termék-sorok; mentéskor az ügyletek közé kerülnek (ta = az eredmény azonosítója, így módosításkor
    // a korábban innen felvett sorok cserélődnek, nem duplázódnak)
    const regiTa = !opt.uj && r.taEredmeny && r.taEredmeny.d ? r.taEredmeny.d : '';
    const regiSor = regiTa ? (r.ugyletek || []).filter(u => u && u.ta === regiTa) : [];
    const lista = ov.querySelector('.ta-ugy-l'), esI = ov.querySelector('#taEs');
    let esKezi = esI.value !== '';
    const sorHtml = u => `<div class="ta-ugy-s"><input class="ta-u-t" list="taTermekLista" placeholder="termék" value="${esc(u.termek || '')}">
        <input class="ta-u-eh" inputmode="decimal" placeholder="EH" value="${esc(u.eh ?? '')}">
        <input class="ta-u-d" inputmode="decimal" placeholder="díj (Ft)" value="${esc(u.dij === '' || u.dij == null ? '' : ugySzam(u.dij).toLocaleString('hu-HU'))}">
        <select class="ta-u-g">${UGY_GYAK.map(x => `<option${(u.gyak || 'havi') === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
        <button type="button" class="ta-u-x" data-taugyx title="Sor törlése">✕</button></div>`;
    const ujSor = u => { lista.insertAdjacentHTML('beforeend', sorHtml(u || {})); };
    if(regiSor.length) regiSor.forEach(ujSor);
    else { const m = String(t.megj || '').toLowerCase(), tal = UGY_TERMEK.find(x => m.includes(x.toLowerCase()));
        ujSor({ termek: tal || '', eh: t.es != null && t.es !== '' ? t.es : '' }); }
    const sorok = () => [...lista.querySelectorAll('.ta-ugy-s')].map(s => ({ termek: s.querySelector('.ta-u-t').value.trim(),
        eh: s.querySelector('.ta-u-eh').value.trim(), dij: s.querySelector('.ta-u-d').value.trim(), gyak: s.querySelector('.ta-u-g').value }));
    const esOssz = () => { if(esKezi) return; const l = sorok().filter(x => x.eh !== ''); if(l.length) esI.value = Math.round(l.reduce((a, x) => a + ugySzam(x.eh), 0) * 100) / 100; };
    ov.addEventListener('input', e => { if(e.target === esI) esKezi = esI.value !== ''; else if(e.target.classList.contains('ta-u-eh')) esOssz(); });
    if(opt.e === 'siker') setTimeout(() => { const i = ov.querySelector('#taEs'); if(i){ i.focus(); i.select(); } }, 50);
    const zar = () => ov.remove();
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-tax]')) return zar();
        if(e.target.closest('[data-taugyuj]')){ ujSor({}); lista.lastElementChild.querySelector('input').focus(); return; }
        const sx = e.target.closest('[data-taugyx]');
        if(sx){ sx.closest('.ta-ugy-s').remove(); esOssz(); return; }
        if(!e.target.closest('[data-taok]')) return;
        const e2 = er(), es = regEsSzam(ov.querySelector('#taEs').value);
        if(e2 === 'siker' && es === ''){ alert('Add meg, hány egységgel lett ügyfél.'); return; }
        r.taEredmeny = { e: e2, es: e2 === 'siker' ? +es : null, megj: ov.querySelector('#taMegj').value.trim(), d: new Date().toISOString() };
        r.tanacsadas = true;
        const cel = e2 === 'siker' ? 'Lezárt – Ügyfél' : e2 === 'nem' ? 'Lezárt – Nem ügyfél' : '';
        if(cel && !ov.querySelector('.ta-st').hidden && ov.querySelector('#taStat').checked) regSetStatus(r, cel);   // előbb a lezárás (ez menti a tervet)
        if(e2 === 'siker'){ r.egyseg = es; regTenyJelol(r); }
        // ügyletek: a korábban innen felvett sorok helyére az új lista (csak sikeres eredménynél)
        if(regiTa) r.ugyletek = (r.ugyletek || []).filter(u => !(u && u.ta === regiTa));
        if(e2 === 'siker'){
            const ma = new Date(), ho = `${ma.getFullYear()}-${String(ma.getMonth() + 1).padStart(2, '0')}`;
            const uj = sorok().filter(x => x.termek || x.eh !== '' || x.dij !== '');
            if(uj.length) (r.ugyletek = r.ugyletek || []).push(...uj.map(x => ({ termek: x.termek, dij: x.dij === '' ? '' : ugySzam(x.dij), gyak: x.gyak,
                eh: x.eh === '' ? '' : ugySzam(x.eh), esely: 100, allapot: 'nyitott', ho, datum: ma.toISOString().slice(0, 10),
                megj: opt.szerviz ? 'szervizen kötve' : 'tanácsadáson kötve', ta: r.taEredmeny.d })));
        }
        store.save('sf_registry', registry); refreshMoneyCareer(); persistReg(idx); renderRegistry(); zar();
    });
}
// a legutóbbi lezárás tényleges egysége rögzítve (TA eredménye / egységkérdés / az Egység mező kézi átírása lezárt ügyfélnél)
function regTenyJelol(r){
    if(regStatusNorm(r.status) !== 'Lezárt – Ügyfél') return;
    const n = regLezNaplo(r), u = n[n.length - 1]; if(!u) return;
    u.esOk = true; r.lezarasok = n;
}
const regHoSzo = v => regTervHoOk(v) ? v.slice(0, 4) + '. ' + REG_HO_ROV[+v.slice(5) - 1] : '';
// terv–tény sorok lezárásonként: csak ahol volt terv és a tényleges egységet megadták
function regTervTeny(r){
    const n = regLezNaplo(r), lezart = regStatusNorm(r.status) === 'Lezárt – Ügyfél';
    return n.map((z, j) => {
        if(!z || !(z.tervES > 0)) return null;
        const elo = j === n.length - 1 && lezart && z.es == null;
        const van = z.es != null ? +z.es : elo ? (parseFloat(String(r.egyseg || '').replace(',', '.')) || 0) : null;
        return { d: z.d, tervHo: z.tervHo, terv: +z.tervES, van, ok: !!z.esOk && van != null, honnan: z.honnan || '' };
    }).filter(Boolean);
}
window.sfRegTervTeny = regTervTeny;
// Az ügyfél összes lezárása (a lezárás-napló – ebből számol a heti „Lezárt ÜF” és „Egység” is).
// Terv nélküli lezárásnál a terv oszlop üres. Soronként törölhető (pl. véletlen státuszváltás).
function regTervTenyHtml(r, i){
    const n = regLezNaplo(r); if(!n.length) return '';
    const lezart = regStatusNorm(r.status) === 'Lezárt – Ügyfél';
    const fmt = v => String(Math.round(v * 10) / 10).replace('.', ',');
    const nap = d => { const x = new Date(d); return isNaN(x) ? '—' : `${x.getFullYear()}. ${String(x.getMonth() + 1).padStart(2, '0')}. ${String(x.getDate()).padStart(2, '0')}.`; };
    const tor = i != null && !(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid);
    return `<div class="rd-sec">Lezárások – terv és megvalósulás</div><table class="tt-tabla"><thead><tr><th>Lezárva</th><th>Tervezett hónap</th><th>Terv</th><th>Megvalósult</th><th>Eltérés</th></tr></thead><tbody>${n.map((z, j) => {
        const elo = j === n.length - 1 && lezart && z.es == null;
        const van = z.es != null ? +z.es : elo ? (parseFloat(String(r.egyseg || '').replace(',', '.')) || 0) : null;
        const terv = z.tervES > 0 ? +z.tervES : null, ok = van != null && (!!z.esOk || terv == null);
        const k = terv != null && ok ? van - terv : null, p = k != null && terv ? k / terv * 100 : null;
        return `<tr><td>${tor ? `<button type="button" class="tt-tor" data-lztor="${i}|${esc(z.d)}" title="Lezárás-bejegyzés törlése (pl. véletlen státuszváltás)">✕</button>` : ''}${nap(z.d)}${z.honnan === 'Szerviz' ? ' <small>szerviz</small>' : ''}</td><td>${terv != null ? esc(regHoSzo(z.tervHo)) : '—'}</td><td>${terv != null ? fmt(terv) + ' EH' : '—'}</td>
            <td>${ok ? fmt(van) + ' EH' : '<span class="tt-nincs">nincs megadva</span>'}</td>
            <td class="${k == null ? '' : k >= 0 ? 'tt-plusz' : 'tt-minusz'}">${k == null ? '—' : (k > 0 ? '+' : '') + fmt(k) + ' EH (' + (p > 0 ? '+' : '') + fmt(p) + '%)'}</td></tr>`; }).join('')}</tbody></table>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-lztor]'); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    const [i, d] = b.dataset.lztor.split('|'), r = registry[+i]; if(!r) return;
    const z = regLezNaplo(r).find(x => x.d === d); if(!z) return;
    const x = new Date(d);
    if(!confirm(`Törlöd ezt a lezárás-bejegyzést?\n\n${r.name || '(névtelen)'}${z.es != null ? ` (${z.es} ES)` : ''} – lezárva ${x.getMonth() + 1}.${x.getDate()}.${z.honnan ? ', előtte: ' + z.honnan : ''}\n\nA heti Lezárt ÜF és Egység számból is kikerül. Az ügyfél státusza nem változik.`)) return;
    r.lezarasok = regLezNaplo(r).filter(y => y.d !== d);
    store.save('sf_registry', registry); persistReg(+i); refreshMoneyCareer(); renderRegistry();
    const fel = document.querySelector('.hv-szf'); if(fel && typeof haviTablaFrissit === 'function') haviTablaFrissit();
}, true);
function regTaEredmenyHtml(r, i){
    const t = r.taEredmeny;
    if(!t) return `<div class="rc-pane-empty">Még nincs rögzítve a tanácsadás eredménye. <button type="button" class="btn" data-taer="${i}">Rögzítés</button></div>${regTervTenyHtml(r, i)}`;
    const n = (TA_ERED.find(x => x[0] === t.e) || [, '—'])[1];
    return `<div class="rd-sec">Tanácsadás eredménye</div><div class="kt-summary"><span class="kt-status-badge${t.e === 'siker' ? ' done' : ''}">${esc(n)}</span>
        <div class="kt-summary-grid"><div><label>Egység</label><span>${t.es != null ? esc(t.es) + ' ES' : '—'}</span></div><div><label>Rögzítve</label><span>${esc(ktDateLabel(t.d))}</span></div><div><label>Megjegyzés</label><span>${esc(t.megj || '—')}</span></div></div>
        <button type="button" class="btn" data-taer="${i}" style="margin-top:10px">Módosítás</button></div>${regTervTenyHtml(r, i)}`;
}
// Lezáró státuszra váltáskor (csak a státusz átállításával is) rákérdez a TA eredményére – Szerviz után is,
// mert a szerviz előtt már volt tanácsadás. Ügyfél lett → egység is; Nem lett ügyfél → csak a megjegyzés.
function regLezEgysegKerdes(idx, was){
    const r = registry[idx]; if(!r) return;
    const most = regStatusNorm(r.status), cel = most === 'Lezárt – Ügyfél' ? 'siker' : most === 'Lezárt – Nem ügyfél' ? 'nem' : '';
    if(!cel || was === most) return;
    const szerviz = was === 'Szerviz';
    // a lezáráskor elmentett terv (a státuszváltás már lezárta, ezért a naplóból)
    const u = regLezNaplo(r).slice(-1)[0] || {};
    const terv = cel !== 'siker' ? '' : u.tervES ? `<p class="ta-terv">Tervezett: <b>${esc(u.tervES)} EH</b> (${esc(regHoSzo(u.tervHo))})</p>` : '';
    // Tanácsadásról (vagy máshonnan) lezárva ugyanaz az ablak, mint a TA gombon; Szervizből a szerviz szövegével
    return regTaEredmenyModal(idx, { e: cel, uj: szerviz, terv, szerviz,
        alcim: szerviz ? 'Szervizből zárod – lett új kötés a szervizen? Ha igen, hány egység?' : '' });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-taer]'); if(b){ e.preventDefault(); regTaEredmenyModal(+b.dataset.taer); } });
// Naptár: egy Tanácsadás / Szerviz esemény „Megtörtént”-re jelölve → ugyanaz az eredmény-ablak, mint a TA gombon
// (mi lett, hány egység, mit kötött, státusz átállítása). Az ügyfél az esemény kapcsolatából (sfRegId) vagy a névből.
window.sfEsemenyMegtortent = function(priv, tipus, cim){
    if(tipus !== 'Tanácsadás' && tipus !== 'Szerviz') return;
    if(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid) return;
    priv = priv || {};
    let idx = priv.sfRegId ? registry.findIndex(r => r && r.id != null && String(r.id) === String(priv.sfRegId)) : -1;
    if(idx < 0){
        const k = regAjKulcs(cim);
        if(k) idx = registry.findIndex(r => r && !r.mt && regAjKulcs(r.name) === k);
    }
    if(idx < 0){   // a címben benne van az ügyfél teljes neve – a leghosszabb egyező név nyer
        const nk = v => ' ' + String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
        const c = nk(cim); let leg = 0;
        registry.forEach((r, i) => { if(!r || r.mt) return; const n = nk(r.name); if(n.trim().split(' ').length >= 2 && n.length > leg && c.includes(n)){ idx = i; leg = n.length; } });
    }
    const r = registry[idx]; if(!r || r.mt || regIsClosed(r.status)) return;
    const szerviz = tipus === 'Szerviz' || regStatusNorm(r.status) === 'Szerviz';
    regTaEredmenyModal(idx, { e: 'siker', uj: szerviz, szerviz,
        alcim: szerviz ? 'Megtörtént a szerviz – lett új kötés? Ha igen, hány egység?' : 'Megtörtént a tanácsadás – mi lett az eredménye?' });
};
// A Tervezet-készítőben az ügyfélnek letöltött tervezetek (app-2.js: tvUgyfelhezMent / tvuNezo)
function regTervezetHtml(r, i){
    const l = r.tervezetek || [];
    const fel = `<label class="btn tvu-fel" title="Máshol elkészült tervezet (PDF) hozzáadása">+ Tervezet feltöltése<input type="file" accept="application/pdf,.pdf" data-tvufel="${i}" hidden></label>`;
    if(!l.length) return `<div class="rc-pane-empty">Még nincs mentett tervezet. A Tervezet-készítőben válaszd ki az ügyfelet, és a PDF letöltésekor ide mentődik – vagy töltsd fel utólag.<div style="margin-top:10px">${fel}</div></div>`;
    return `<div class="tvu-fej"><div class="rd-sec">Tervezetek</div>${fel}</div><div class="tvu-lista">${l.map(t => `<button type="button" class="tvu-elem" data-tvunyit="${i}|${esc(t.h)}"><b>${new Date(t.ido).toLocaleString('hu-HU', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</b><span>${t.db || '?'} oldal${t.feltoltve ? ' · feltöltve' + (t.fajl ? ': ' + esc(t.fajl) : '') : ''}${t.nev ? ' · ' + esc(t.nev) : ''}</span><em>Megnyitás ›</em></button>`).join('')}</div>`;
}
// A vezető által a Kiértékelő telefon oldalon adott állapot/visszajelzés
// megjelenítése az ügyfél adatlapján (a munkatársnál).
function kiertekeloSummaryHtml(k, i){
    if(!k) return '';
    // "Nem szükséges": az ügyfél fent van a portálon, de kiértékelő telefon nem
    // kell. Egy kattintással visszavonható, ezért nem véglegesítjük semmivel.
    if(k.status === 'nem_kell') return `<div class="rd-sec">Kiértékelő telefon</div>
        <div class="kt-summary kt-skip-row">
            <span class="kt-status-badge skip">Nem szükséges</span>
            <button class="kt-skip-undo" data-ktundo="${i == null ? '' : i}">Mégis kell</button>
        </div>`;
    const isDone = k.status === 'elvegezve';
    if(isDone && k.kezi && !k.advisor && !k.topic) return `<div class="rd-sec">Kiértékelő telefon</div>
        <div class="kt-summary"><span class="kt-status-badge done">Elvégezve</span> <span class="kt-sum-at">kézzel jelölve${k.kesz ? ' · ' + esc(ktDateLabel(k.kesz)) : ''} – a 10 perces füzet KT körével vonható vissza</span></div>`;
    const er = k.eredmeny || {};
    const hasEr = !!(er.pont || er.tema || er.osszeg);
    // Két oldal, szándékosan külön: amit a munkatárs beküldött, és amit a
    // vezető a hívásban kiderített. A kettő eltérhet – pont ez a hívás értelme.
    return `<div class="rd-sec">Kiértékelő telefon</div>
        <div class="kt-summary">
            <span class="kt-status-badge${isDone?' done':''}">${isDone?'Elvégezve':'Függő'}</span>
            <div class="kt-sum-lbl">Amit beküldtél</div>
            <div class="kt-summary-grid">
                <div><label>Tanácsadó</label><span>${esc(k.advisor||'—')}</span></div>
                <div><label>Téma</label><span>${esc(k.topic||'—')}</span></div>
                <div><label>Összeg</label><span>${esc(k.amount||'—')}</span></div>
            </div>
            ${hasEr ? `<div class="kt-sum-lbl kt-res">A vezető eredménye${er.at ? ` <span class="kt-sum-at">${esc(ktDateLabel(er.at))}${er.byName ? ' · ' + esc(er.byName) : ''}</span>` : ''}</div>
            <div class="kt-summary-grid kt-res">
                <div><label>Értékelés</label><span>${esc(er.pont||'—')}</span></div>
                <div><label>Téma</label><span>${esc(er.tema||'—')}</span></div>
                <div><label>Összeg</label><span>${esc(er.osszeg||'—')}</span></div>
            </div>` : ''}
            ${k.feedback ? `<div class="kt-feedback"><label>Megjegyzés a vezetőtől</label><p>${esc(k.feedback)}</p></div>` : ''}
        </div>`;
}
// Egyszerű napló: ki mikor kitől kapta az ügyfelet (a Kezelő oszlop
// átállításakor kerül bele egy bejegyzés – lásd a regTable 'change' kezelőjét).
// A klasszikus scriptben deklarálva globális, így az ügyfél-adatlap (itt) és
// a Kiértékelő telefon oldal (modul-script) is használni tudja.
function ktDateLabel(iso){
    const d = new Date(iso); if(isNaN(d)) return '';
    const p2 = n => String(n).padStart(2,'0');
    return `${d.getFullYear()}. ${p2(d.getMonth()+1)}. ${p2(d.getDate())}.`;
}
function fmtKezeloDate(iso){
    const d = new Date(iso); if(isNaN(d)) return '';
    const p2 = n => String(n).padStart(2,'0');
    return `${d.getFullYear()}. ${p2(d.getMonth()+1)}. ${p2(d.getDate())}. ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
function kezeloHistoryHtml(hist){
    if(!hist || !hist.length) return '';
    const rows = hist.slice().reverse().map(h => `<div class="kh-row">
        <span class="kh-date">${esc(fmtKezeloDate(h.at))}</span>
        <span class="kh-change">${esc(h.from)} → ${esc(h.to)}</span>
        ${h.by ? `<span class="kh-by">átállította: ${esc(h.by)}</span>` : ''}
    </div>`).join('');
    return `<div class="rd-sec">Kezelő előzmények</div><div class="kh-list">${rows}</div>`;
}
// Kiértékelő telefon adatlap – akkor jelenik meg, ha egy ügyfélnél
// bejelölik a "Portálon fent" mezőt. A dátum és az "Egyéb" mező kivételével
// minden mező kötelező; ha a felhasználó mégsem menti el, a checkbox visszaáll.
function openKiertekeloModal(idx, checkboxEl){
    const r = registry[idx];
    if(!r) return;
    const k = r.kiertekelo || {};
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
            <div class="modal-head with-no">
                <button type="button" class="modal-no" id="ktSkip" title="Nem kell kiértékelő telefon ehhez az ügyfélhez">Nem</button>
                <span>Kiértékelő telefon szükséges?</span>
            </div>
            <div class="modal-body">
                <div><label for="ktName">Ügyfél név <span class="req">*</span></label><input id="ktName" type="text" value="${esc(k.name||r.name||'')}"></div>
                <div><label for="ktContact">Elérhetőség <span class="req">*</span></label><input id="ktContact" type="text" value="${esc(k.contact||r.phone||'')}"></div>
                <div><label for="ktAdvisor">Tanácsadó <span class="req">*</span></label><input id="ktAdvisor" type="text" value="${esc(k.advisor||r.munkatars||'')}"></div>
                <div><label for="ktDate">Tanácsadás időpontja</label><input id="ktDate" type="datetime-local" value="${esc(k.date||'')}"></div>
                <div><label for="ktTopic">Téma <span class="req">*</span></label><input id="ktTopic" type="text" value="${esc(k.topic||'')}"></div>
                <div><label for="ktAmount">Összeg <span class="req">*</span></label><input id="ktAmount" type="text" value="${esc(k.amount||'')}"></div>
                <div><label for="ktOther">Egyéb</label><textarea id="ktOther" rows="2">${esc(k.other||'')}</textarea></div>
            </div>
            <div class="modal-foot">
                <button class="btn" id="ktCancel">Mégse</button>
                <button class="btn primary" id="ktSave">Mentés</button>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    const revertCheckbox = () => {
        r.portal = false;
        if(checkboxEl) checkboxEl.checked = false;
        store.save('sf_registry', registry);
        persistReg(idx);
    };
    const close = () => overlay.remove();
    overlay.querySelector('#ktCancel').addEventListener('click', () => { revertCheckbox(); close(); });
    // "Nem": az ügyfél fent van a portálon, de kiértékelő telefon nem kell
    // (már ügyfél, más vitte, stb.). A pipa marad, a kérés nem megy ki a
    // vezetőnek, és az adatlapon egy kattintással visszavonható.
    overlay.querySelector('#ktSkip').addEventListener('click', () => {
        // Ha már volt elvégzett kiértékelő telefonja, az megmarad (a KT pipa nem tűnik el).
        if(!(r.kiertekelo && r.kiertekelo.status === 'elvegezve'))
            r.kiertekelo = { status: 'nem_kell', advisor:'', topic:'', amount:'', feedback:'' };
        store.save('sf_registry', registry);
        persistReg(idx);
        close();
        renderRegistry();
    });
    overlay.addEventListener('click', e => { if(e.target===overlay){ revertCheckbox(); close(); } });
    overlay.querySelector('#ktSave').addEventListener('click', () => {
        const name = overlay.querySelector('#ktName').value.trim();
        const contact = overlay.querySelector('#ktContact').value.trim();
        const advisor = overlay.querySelector('#ktAdvisor').value.trim();
        const date = overlay.querySelector('#ktDate').value;
        const topic = overlay.querySelector('#ktTopic').value.trim();
        const amount = overlay.querySelector('#ktAmount').value.trim();
        const other = overlay.querySelector('#ktOther').value.trim();
        if(!name || !contact || !advisor || !topic || !amount){
            alert('Kérlek töltsd ki a kötelező mezőket (Ügyfél név, Elérhetőség, Tanácsadó, Téma, Összeg).');
            return;
        }
        r.kiertekelo = { name, contact, advisor, date, topic, amount, other, status: 'fuggo', feedback: '' };
        store.save('sf_registry', registry);
        persistReg(idx);
        close();
    });
}

// Feladat az ügyfélhez. Google Task lesz belőle (nem akcióterv – az a PG
// kimenete), így ott van a jobb sáv "Feladatok" listájában és a telefonodon is.
// A cím viszi az ügyfél nevét, a jegyzet a telefonszámot – a Google-ben is
// tudni fogod, kiről van szó.
function openClientTaskModal(idx){
    const r = registry[idx];
    if(!r) return;
    if(typeof window.sfCreateTask !== 'function'){
        alert('A Google Tasks kapcsolat még nem áll készen. Nyisd meg a Bedolgozás oldalt vagy a jobb oldali Feladatok dobozt, és csatlakoztasd.');
        return;
    }
    const iso = d => { const x=new Date(); x.setDate(x.getDate()+d); return x.toISOString().substring(0,10); };
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
            <div class="modal-head">Feladat – ${esc(r.name || 'névtelen ügyfél')}</div>
            <div class="modal-body">
                <div><label for="ctText">Mi a teendő? <span class="req">*</span></label>
                    <input id="ctText" type="text" value="${esc('Hívás – ' + (r.name || ''))}"></div>
                <div><label for="ctDue">Határidő</label>
                    <input id="ctDue" type="date" value="${esc(iso(1))}">
                    <div class="ct-due">
                        <button type="button" data-ctdue="0">Ma</button>
                        <button type="button" data-ctdue="1" class="on">Holnap</button>
                        <button type="button" data-ctdue="3">3 nap</button>
                        <button type="button" data-ctdue="7">Jövő hét</button>
                        <button type="button" data-ctdue="">Nincs</button>
                    </div></div>
                <div><label for="ctList">Melyik listába kerüljön?</label>
                    <select id="ctList" disabled><option>Listák betöltése…</option></select>
                    <div class="ct-list-note" id="ctListNote" hidden></div></div>
            </div>
            <div class="modal-foot">
                <button class="btn" id="ctCancel">Mégse</button>
                <button class="btn primary" id="ctSave">Létrehozás</button>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    const listEl = overlay.querySelector('#ctList');
    const listNote = overlay.querySelector('#ctListNote');
    // Eddig minden ügyfél-feladat szó nélkül a PG Modul listájába került. Most
    // megkérdezzük – és megjegyezzük a választást, mert aki egyszer máshová
    // teszi, az legközelebb is oda fogja.
    let ctLists = [];
    (async () => {
        let info = { lists: [], pgListId: null };
        try { info = (typeof window.sfTaskLists === 'function' ? await window.sfTaskLists() : info) || info; }
        catch(e){ /* lentebb kezeljük: üres lista */ }
        if(!document.body.contains(overlay)) return;      // közben bezárták
        ctLists = info.lists || [];
        if(!ctLists.length){
            listEl.innerHTML = '<option value="">PG Modul listája</option>';
            listEl.disabled = false;
            listNote.hidden = false;
            listNote.textContent = 'A listákat nem sikerült lekérni – a feladat a PG Modul listájába kerül.';
            return;
        }
        const saved = store.load('sf_clienttask_list', '');
        const pick = ctLists.some(l => l.id === saved) ? saved
                   : (info.pgListId && ctLists.some(l => l.id === info.pgListId) ? info.pgListId : ctLists[0].id);
        listEl.innerHTML = ctLists.map(l =>
            `<option value="${esc(l.id)}"${l.id === pick ? ' selected' : ''}>${esc(l.title)}</option>`).join('');
        listEl.disabled = false;
    })();
    const dueEl = overlay.querySelector('#ctDue');
    overlay.querySelectorAll('[data-ctdue]').forEach(b => b.addEventListener('click', () => {
        overlay.querySelectorAll('[data-ctdue]').forEach(x => x.classList.remove('on'));
        b.classList.add('on');
        dueEl.value = b.dataset.ctdue === '' ? '' : iso(+b.dataset.ctdue);
    }));
    overlay.querySelector('#ctCancel').addEventListener('click', close);
    overlay.addEventListener('click', e => { if(e.target === overlay) close(); });
    overlay.querySelector('#ctSave').addEventListener('click', async e => {
        const text = overlay.querySelector('#ctText').value.trim();
        if(!text){ alert('Írd be, mi a teendő.'); return; }
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Létrehozás…';
        const note = [r.name, r.phone, r.lakhely].filter(Boolean).join(' · ');
        const listId = listEl.value || '';
        try {
            await window.sfCreateTask(text, note, dueEl.value || '', listId, r.id ? { id: r.id, name: r.name || '' } : null);
            if(listId) store.save('sf_clienttask_list', listId);
            close();
        } catch(err){
            alert('Nem sikerült létrehozni a feladatot: ' + (err.message || err));
            btn.disabled = false; btn.textContent = 'Létrehozás';
        }
    });
}

// ===== AZ ÜGYFÉLHEZ KÖTÖTT FELADATOK (adatlap „Feladatok” része) =====
// A feladatok a Google Tasksban élnek; a kötés (ügyfél-azonosító) a modul task_meta táblájában.
function regUfFdDb(r){
    const f = r && r.id && typeof window.sfUgyfelFeladatok === 'function' ? window.sfUgyfelFeladatok(r.id) : null;
    const n = f ? f.filter(x => !x.kesz).length : 0; return n ? String(n) : '';
}
function regUfFdHtml(r, i){
    if(!r.id) return '<div class="rc-pane-empty">Az ügyfél mentése után köthetsz hozzá feladatot.</div>';
    const f = typeof window.sfUgyfelFeladatok === 'function' ? window.sfUgyfelFeladatok(r.id) : [];
    const uj = `<button type="button" class="btn uf-fd-uj" data-cltask="${i}">+ Új feladat</button>`;
    if(f === null) return `<div class="uf-fd"><div class="uf-fd-fej"><b>Feladatok</b>${uj}</div><div class="rc-pane-empty">Feladatok betöltése…</div></div>`;
    const ma = new Date().toISOString().slice(0, 10);
    const dat = ymd => ymd ? new Date(ymd + 'T12:00:00').toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' }) : '';
    const sor = x => `<div class="uf-fd-s${x.kesz ? ' kesz' : ''}${!x.kesz && x.ymd && x.ymd < ma ? ' lej' : ''}">
        <input type="checkbox" data-ufkesz="${esc(x.id)}"${x.kesz ? ' checked' : ''} aria-label="Kész">
        <button type="button" class="uf-fd-c" data-ufnyit="${esc(x.id)}" title="Megnyitás a Feladatok oldalon">${esc(x.title || '(névtelen feladat)')}</button>
        ${!x.kesz && x.allapot && x.allapot !== 'Feladat' ? `<small>${esc(x.allapot)}</small>` : ''}${x.ymd ? `<em>${esc(dat(x.ymd))}</em>` : ''}</div>`;
    const ny = f.filter(x => !x.kesz), k = f.filter(x => x.kesz);
    return `<div class="uf-fd"><div class="uf-fd-fej"><b>Feladatok róla</b><span>${ny.length} nyitott</span>${uj}</div>
        ${ny.length ? ny.map(sor).join('') : '<div class="rc-pane-empty">Nincs nyitott feladat ehhez az ügyfélhez.</div>'}
        ${k.length ? `<details class="uf-fd-k"><summary>Kész (${k.length})</summary>${k.map(sor).join('')}</details>` : ''}</div>`;
}
// a modul szól, ha a feladatok változtak: a nyitott „Feladatok” részt újrarajzoljuk
window.sfUgyfelFeladatFrissit = () => { if(regDetailTab === 'feladatok' && regExpandedIdx != null && regExpandedIdx >= 0 && !document.querySelector('#regViews input:focus, #regViews textarea:focus')) renderRegistry(); };
document.addEventListener('change', e => { const cb = e.target.closest && e.target.closest('[data-ufkesz]'); if(!cb || typeof window.sfFeladatKesz !== 'function') return;
    cb.disabled = true; Promise.resolve(window.sfFeladatKesz(cb.dataset.ufkesz, cb.checked)).catch(err => alert('Nem sikerült menteni: ' + (err.message || err))); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ufnyit]'); if(!b || typeof window.sfFeladatMegnyit !== 'function') return; e.preventDefault(); window.sfFeladatMegnyit(b.dataset.ufnyit); });

// ===== ÚJ ÜGYFÉL FELVITELE =====
// Külön űrlapon, nem a lista aljára ejtett üres sorban. Így a felvitelkor egyben
// látszik minden mező, és a sor már névvel születik meg – nem marad utána
// "Nincs név megadva" sor, ha valaki közben elnavigál.
//
// A "Felvitel után jöhet a következő" jelölő nyitva tartja az űrlapot, hogy egy
// ülésben több embert lehessen bevinni. Ilyenkor a tanácsadót és a státuszt
// szándékosan NEM ürítjük: azok a következő embernél is ugyanazok szoktak lenni.
// A jelölő állását megjegyezzük, mert aki egyszer sorban visz fel embereket, az
// legközelebb is úgy fogja.
function openRegAddModal(){
    const owner = (typeof window.sfCurrentUser === 'object' && window.sfCurrentUser) || {};
    const statusOpts = REG_STATUS.map(([g,items]) =>
        `<optgroup label="${esc(g)}">` + items.map(x=>`<option value="${esc(x)}"${x==='Új'?' selected':''}>${esc(x)}</option>`).join('') + `</optgroup>`).join('');
    const selOpts = list => `<option value="" selected>—</option>` + list.map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join('');
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal na-modal" role="dialog" aria-modal="true">
            <div class="modal-head">Új ügyfél</div>
            <div class="modal-body">
                <div class="na-sec">Kapcsolat</div>
                <div class="na-two">
                    <div><label for="naName">Név <span class="req">*</span></label><input id="naName" type="text" autocomplete="off" placeholder="Kovács János"></div>
                    <div><label for="naPhone">Telefonszám</label><input id="naPhone" type="text" autocomplete="off" placeholder="06 20 123 4567"></div>
                </div>
                <div><label for="naRef">Ajánló személy</label><input id="naRef" type="text" autocomplete="off"></div>
                <!-- felvételkor elég a név, a telefon és az ajánló – a többi lenyitható -->
                <details class="na-reszl"><summary>Részletek <small>település, amit az ajánláskor megtudunk, kezelés – nem kötelező</small></summary>
                <div><label for="naCity">Település</label><input id="naCity" type="text" autocomplete="off"></div>
                <div class="na-sec sep">Amit az ajánláskor megtudunk</div>
                <div class="na-two">
                    <div><label for="naAge">Életkor</label><select id="naAge"><option value=""></option>${RD_KOR_SAVOK.map(s => `<option value="${s}">${s}${/alatt|\+/.test(s) ? '' : ' év'}</option>`).join('')}</select></div>
                    <div><label for="naWhy">Miért gondolt rá</label><input id="naWhy" type="text" autocomplete="off"></div>
                </div>
                <div class="na-two">
                    <div><label for="naLakas">Lakáshelyzet / Családi állapot</label><select id="naLakas">${selOpts(RD_LAKAS_OPTS)}</select></div>
                    <div><label for="naKids">Gyerekek száma / Életkora</label><select id="naKids">${selOpts(RD_GYEREK_OPTS)}</select></div>
                </div>
                <div><label for="naJob">Foglalkozás / Honnan ismeri</label><input id="naJob" type="text" autocomplete="off"></div>
                <div><label for="naNote">Megjegyzés</label><textarea id="naNote" rows="2"></textarea></div>

                <div class="na-sec sep">Kezelés</div>
                <div class="na-two">
                    <div><label for="naMt">Tanácsadó</label><input id="naMt" type="text" autocomplete="off" value="${esc(owner.name||'')}"></div>
                    <div><label for="naStatus">Státusz</label><select id="naStatus">${statusOpts}</select></div>
                </div>
                <label class="na-check"><input type="checkbox" id="naTp"><span>TP – felhívandó</span></label>
                </details>
                <label class="na-check na-again"><input type="checkbox" id="naAgain"><span>Felvitel után jöhet a következő – az űrlap nyitva marad</span></label>
            </div>
            <div class="modal-foot">
                <span class="na-done" id="naDone" hidden></span>
                <button class="btn" id="naCancel">Mégse</button>
                <button class="btn primary" id="naSave">Felvitel</button>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    const $ = id => overlay.querySelector('#' + id);
    const close = () => { document.removeEventListener('keydown', onKey); overlay.remove(); };
    function onKey(e){ if(e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    $('naCancel').addEventListener('click', close);
    overlay.addEventListener('click', e => { if(e.target === overlay) close(); });
    $('naAgain').checked = !!store.load('sf_regadd_again', false);
    $('naAgain').addEventListener('change', e => store.save('sf_regadd_again', e.target.checked));
    $('naName').focus();

    let added = 0;
    const save = () => {
        const name = $('naName').value.trim();
        if(!name){ alert('A név nem maradhat üresen.'); $('naName').focus(); return; }
        // Az üresen hagyott mezők ki sem kerülnek a details-be: az adatlap úgyis
        // üresen mutatja őket, viszont így nem szemetelünk tele minden rekordot
        // üres kulcsokkal.
        const details = {};
        const put = (k, v) => { const t = String(v == null ? '' : v).trim(); if(t) details[k] = t; };
        put('eletkor', $('naAge').value);
        put('miert', $('naWhy').value);
        put('lakas', $('naLakas').value);
        put('foglalkozas', $('naJob').value);
        put('gyerekek', $('naKids').value);
        put('megjegyzes', $('naNote').value);

        const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        const r = { name, munkatars:$('naMt').value.trim(), ajanlo:$('naRef').value.trim(),
                    phone:$('naPhone').value.trim(), lakhely:$('naCity').value.trim(),
                    status:$('naStatus').value, tp:$('naTp').checked,
                    mt:false, elemzes:false, portal:false, tanacsadas:false,
                    ajanlasok:'',
                    details, celok:{},
                    ownerUid:owner.uid||'', ownerEmail:owner.email||'', ownerName:owner.name||'',
                    // Ettől kerül a lista tetejére (lásd regMatched rendezését).
                    created:new Date().toISOString(), _localKey:localKey };
        registry.push(r);
        // az új ügyfél kartonja rögtön nyitva, a lista tetején (legújabb elöl, első oldal)
        regExpandedIdx = registry.indexOf(r); regDetailTab = adlAlapTab();
        store.save('sf_registry', registry); renderRegistry(); refreshMoneyCareer(); rcNyitFelre('#regViews');
        if(typeof window.sfAddClient === 'function'){
            window.sfAddClient(regClientPayload(r)).then(id => {
                if(!id) return;
                // A rekordot _localKey alapján keressük vissza – közben más sor is
                // születhetett, az indexe tehát nem megbízható.
                const rec = registry.find(x => x._localKey === localKey);
                if(rec){ rec.id = id; delete rec._localKey; store.save('sf_registry', registry); persistReg(registry.indexOf(rec)); }
            }).catch(e => console.warn('Ügyfél mentése sikertelen:', e));
        }
        added++;
        if(!$('naAgain').checked){ close(); return; }
        // Csak a személyre szóló mezők ürülnek. Az ajánló, a tanácsadó és a
        // státusz marad: egy ajánlási körben rendszerint UGYANATTÓL az embertől
        // kapunk több nevet, és azokat ugyanaz veszi fel, ugyanabban az állapotban.
        ['naName','naPhone','naCity','naAge','naWhy','naJob','naNote'].forEach(id => { $(id).value = ''; });
        $('naLakas').value = ''; $('naKids').value = ''; $('naTp').checked = false;
        const done = $('naDone');
        done.hidden = false;
        done.textContent = `${name} felvéve · ${added} ebben a körben`;
        $('naName').focus();
        $('naName').scrollIntoView({ block:'nearest' });
    };
    $('naSave').addEventListener('click', save);
    // Enter bárhonnan ment, kivéve a Megjegyzés mezőt (ott sortörést jelent) és
    // a jelölőket (ott kapcsolást).
    overlay.querySelectorAll('input:not([type="checkbox"])').forEach(inp => inp.addEventListener('keydown', e => {
        if(e.key === 'Enter'){ e.preventDefault(); save(); }
    }));
}

let regAutoFdT = 0;
(function(){
    // Az eseménykezelők a három nézetet közösen tartalmazó konténerre kerülnek,
    // hogy a táblázat, a pipeline oldalpanel és a kétpaneles adatlap mezői
    // ugyanúgy mentsenek – a delegálás mindhárom esetben azonos.
    const tbl = document.getElementById('regViews');
    if(!tbl) return;
    // ugyanezek a kezelők a modálban megnyitott adatlapra is (#ugyMReg)
    const regOn = (ev, fn) => [tbl, document.getElementById('ugyMReg')].forEach(x => x && x.addEventListener(ev, fn));
    regOn('input', e=>{
        const t=e.target;
        // a legördülők (státusz, kezelő…) a 'change'-ben mennek: a böngésző előbb 'input'-ot is küld, és ha itt
        // már átírnánk a státuszt, a 'change' nem látná a váltást (nem kérdezne rá a TA eredményére, és a lezárás-napló sem frissülne)
        if(t.dataset.ri!==undefined && t.type!=='checkbox' && t.tagName!=='SELECT'){
            const idx=+t.dataset.ri;
            registry[idx][t.dataset.rf]=t.value;
            if(t.dataset.rf === 'egyseg') regTenyJelol(registry[idx]);   // lezárt ügyfélnél ez a tényleges egység
            store.save('sf_registry', registry); refreshMoneyCareer();
            persistReg(idx);
            if(t.dataset.rf === 'elemzesDatum'){ clearTimeout(regAutoFdT); regAutoFdT = setTimeout(() => regAutoFeladatok(idx), 900); }
            return;
        }
        // A helyben kinyitott (accordion) adatlap mezői – legfeljebb egy van nyitva egyszerre.
        const i = regExpandedIdx; if(i==null) return;
        const r = registry[i]; if(!r) return;
        r.details = r.details || {}; r.celok = r.celok || {};
        if(t.dataset.name!==undefined){ r.name = t.value; cliNevSzinkron(i, t); }
        else if(t.dataset.d!==undefined) r.details[t.dataset.d] = t.value;
        else if(t.dataset.c!==undefined) r.celok[t.dataset.c] = t.value;
        else return;
        store.save('sf_registry', registry); refreshMoneyCareer();
        persistReg(i);
    });
    regOn('change', e=>{
        const t=e.target;
        // a rating szempontjai: a kiválasztás után a % (sorban és adatlapon) frissüljön
        if(t.dataset.d!==undefined && ['eletkor','lakhelyzet','legkisebb','kapcsolat','vagyon'].includes(t.dataset.d)){ renderRegistry(); return; }
        if(t.dataset.ri===undefined) return;
        const idx=+t.dataset.ri;
        if(t.type==='checkbox'){
            const field=t.dataset.rf;
            if(field==='kt'){   // kiértékelő telefon kézi jelölése (ha már korábban megvolt)
                const r = registry[idx], k = r.kiertekelo;
                if(t.checked) r.kiertekelo = { ...(k || {}), status: 'elvegezve', kezi: true, elozo: k ? (k.status || '') : '', kesz: new Date().toISOString() };
                else if(k && k.kezi){ if(k.elozo) r.kiertekelo = { ...k, status: k.elozo, kezi: false }; else delete r.kiertekelo; }
            }
            else registry[idx][field]=t.checked;
            store.save('sf_registry', registry); refreshMoneyCareer();
            persistReg(idx);
            // a sor lépéssora azonnal kövesse (kör és a hozzá vezető vonal)
            const lp = t.closest('.lp'); if(lp){ lp.classList.toggle('on', t.checked); const v = lp.previousElementSibling; if(v && v.classList.contains('lp-v')) v.classList.toggle('on', t.checked); }
            if(field==='portal' && t.checked) openKiertekeloModal(idx, t);
            if(field==='tanacsadas' && t.checked) regTaEredmenyModal(idx);
        }
        else if(t.dataset.rf === 'ajanlo'){
            // az ajánló ügyfél „ajánlások” száma azonnal kövesse (újrarajzolás nélkül, hogy a fókusz maradjon)
            regAjanlasSzinkron();
            document.querySelectorAll('input[data-rf="ajanlasok"]').forEach(x => { const r = registry[+x.dataset.ri]; if(r && x !== document.activeElement) x.value = r.ajanlasok || ''; });
        }
        else if(t.dataset.rf === 'kezelo'){
            const uid = t.value;
            const emp = (window.sfEmployeesList || []).find(e => e.uid === uid);
            const r = registry[idx];
            const fromName = r.ownerName || '(nincs kezelő)';
            const toName = emp ? (emp.name || emp.email) : '(nincs kezelő)';
            r.ownerUid = uid;
            if(emp){ r.ownerEmail = emp.email || ''; r.ownerName = emp.name || emp.email || ''; }
            else { r.ownerEmail = ''; r.ownerName = ''; }
            if(fromName !== toName){
                const by = (window.sfCurrentUser && window.sfCurrentUser.name) || '';
                r.kezeloHistory = (r.kezeloHistory || []).concat([{ from: fromName, to: toName, by, at: new Date().toISOString() }]);
            }
            store.save('sf_registry', registry); renderRegistry(); persistReg(idx);
        }
        else if(t.tagName==='SELECT'){
            const was = regStatusNorm(registry[idx].status);
            if(t.dataset.rf === 'status') regSetStatus(registry[idx], t.value);
            else registry[idx][t.dataset.rf]=t.value;
            store.save('sf_registry', registry); renderRegistry(); persistReg(idx);
            if(t.dataset.rf === 'status') regLezEgysegKerdes(idx, was);
        }
    });
    const searchEl = document.getElementById('regSearch');
    // A keresés is megjelenik az aktív szűrők sávjában, ezért az is újrarajzol.
    if(searchEl){ if(regSearch) searchEl.value = regSearch;
        searchEl.addEventListener('input', ()=>{ regSearch = searchEl.value; renderRegActive(); renderRegistry(); }); }
    const resetBtn=document.getElementById('regReset');
    if(resetBtn) resetBtn.addEventListener('click', ()=>{ regChipsOpen=false; regFilterClearAll(); });
    const fToggle=document.getElementById('regFToggle');
    if(fToggle) fToggle.addEventListener('click', ()=>{ regChipsOpen=!regChipsOpen; renderRegFilters(); });
    // a lenyíló szűrőpanel a gomb alatt balra nyílik; kattintás mellé vagy Esc bezárja
    document.addEventListener('mousedown', e => { if(regChipsOpen && !e.target.closest('.reg-fw')){ regChipsOpen = false; renderRegFilters(); } });
    document.addEventListener('keydown', e => { if(e.key === 'Escape' && regChipsOpen && document.getElementById('regFilterPanel')?.contains(document.activeElement || null)){ regChipsOpen = false; renderRegFilters(); fToggle.focus(); } });
    const gSel=document.getElementById('regGroupSel');
    if(gSel){
        gSel.value = regGroupBy;
        gSel.addEventListener('change', ()=>{ regGroupBy = gSel.value; store.save('sf_reggroup', regGroupBy); renderRegistry(); });
        const rSel = document.getElementById('regRendSel');
        if(rSel){ rSel.value = regRend; rSel.addEventListener('change', ()=>{ regRend = rSel.value; store.save('sf_regrend', regRend); renderRegistry(); }); }
    }
    renderRegFilters();
    regOn('click', e=>{
        const d=e.target.closest('[data-rdel]');
        if(d){
            const idx=+d.dataset.rdel, r=registry[idx];
            if(r && !confirm(`Törlöd${r.name ? ' „' + r.name + '”' : ' ezt a sort'}? A Kukába kerül – a vezetőd vissza tudja állítani.`)) return;
            if(r && r.id && typeof window.sfDeleteClient === 'function') window.sfDeleteClient(r.id);
            registry.splice(idx,1); store.save('sf_registry', registry); renderRegistry(); refreshMoneyCareer(); return;
        }
        const gh = e.target.closest('.rc-group');
        if(gh){ const k = gh.dataset.group; regGroupClosed[k] = !regGroupClosed[k]; renderRegistry(); return; }
        const ctBtn = e.target.closest('[data-cltask]');
        if(ctBtn){ openClientTaskModal(+ctBtn.dataset.cltask); return; }
        // "Mégis kell" a Kiértékelő fülön: visszaáll a normál adatlapra, és a
        // "Portálon fent" bepipálásakor újra feljön a kérdés.
        const ktUndo = e.target.closest('[data-ktundo]');
        if(ktUndo){
            const idx = +ktUndo.dataset.ktundo;
            const r = registry[idx];
            if(r){ delete r.kiertekelo; r.portal = false; store.save('sf_registry', registry); persistReg(idx); renderRegistry(); }
            return;
        }
        // "Kész" gomb a kinyitott adatlapon belül → csak összecsukja a sort.
        if(e.target.closest('#rdClose')){ regExpandedIdx = null; renderRegistry(); refreshMoneyCareer(); return; }
        const ath2 = e.target.closest('[data-ath2]');
        if(ath2){
            const idx = +ath2.dataset.ath2, r = registry[idx]; if(!r) return;
            if(!confirm(`${r.name || 'Az ügyfél'} átkerül a 2 órás füzetbe. Onnan bármikor visszahelyezhető. Mehet?`)) return;
            r.mt = true;
            r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
            store.save('sf_registry', registry); persistReg(idx);
            regExpandedIdx = null; renderRegistry(); if(typeof renderKetorasList === 'function') renderKetorasList();
            return;
        }
        // Oldalpanel bezárása (pipeline nézet)
        if(e.target.closest('[data-drawerclose]')){ regExpandedIdx = null; renderRegistry(); return; }
        // Fülváltás a kártyás adatlapon
        const tabBtn = e.target.closest('[data-rdtab]');
        if(tabBtn){ const k = tabBtn.dataset.rdtab; regDetailTab = tabBtn.closest('.rcm') && regDetailTab === k && tabBtn.classList.contains('rcm-sz-f') ? '' : k; renderRegistry();
            if(tabBtn.closest('.rcm')) document.querySelector(`.rcm [data-rdtab="${k}"].rcm-sz-f`)?.scrollIntoView({ block:'nearest', behavior:'smooth' }); return; }
        const nameBtn = e.target.closest('.reg-name[data-open]');
        if(nameBtn){ const idx=+nameBtn.dataset.open; regExpandedIdx = (regExpandedIdx===idx) ? null : idx; regDetailTab = adlAlapTab(); if(regExpandedIdx!=null) cliMarkSeen(regExpandedIdx); renderRegistry(); rcNyitFelre('#regViews'); return; }
        // FIGYELEM: a jegyzet-ágaknak a lenti mező-őr ELŐTT kell állniuk, mert a
        // "Hozzáadás" és a törlés × is gomb – az őr különben kilépne, mielőtt ide
        // érnénk, és a gombok némán nem csinálnának semmit.
        const noteAdd = e.target.closest('[data-clinoteadd]');
        if(noteAdd){
            // a gombbal egy dobozban lévő mező (a modálban és a listában is lehet ugyanilyen adatlap)
            const ta = (noteAdd.parentElement && noteAdd.parentElement.querySelector('[data-clinote]')) || document.querySelector(`[data-clinote="${noteAdd.dataset.clinoteadd}"]`);
            if(ta && cliAddNote(+noteAdd.dataset.cliri, ta.value)){ ta.value=''; cliRefreshBadges(); renderRegistry(); }
            return;
        }
        const noteDel = e.target.closest('[data-clidelnote]');
        if(noteDel){
            const host = noteDel.closest('[data-regdetail]');
            if(host && confirm('Törlöd ezt a jegyzetet?')){ cliDeleteNote(+host.dataset.regdetail, noteDel.dataset.clidelnote); cliRefreshBadges(); renderRegistry(); }
            return;
        }
        // Szerkeszthető mezőre (input/select/checkbox/gomb) kattintva ne nyíljon/záruljon
        // a sor – csak a sor egyéb (nem szerkeszthető) részére kattintva.
        if(e.target.closest('input, select, textarea, label, button, a')) return;
        // Pipeline kártya → oldalpanel; kétpaneles lista → jobb oldali adatlap.
        const pipeCard = e.target.closest('[data-pipe]');
        if(pipeCard){ const pi = +pipeCard.dataset.pipe; if(regExpandedIdx !== pi) regDetailTab = ''; regExpandedIdx = pi; cliMarkSeen(regExpandedIdx); renderRegistry(); return; }
        // Kártyasor nyitása/zárása – a már kinyitott adatlapon belüli kattintás nem zárja be.
        if(e.target.closest('.rc-detail')) return;
        const row = e.target.closest('.rc[data-open]');
        if(row){ const idx=+row.dataset.open; regExpandedIdx = (regExpandedIdx===idx) ? null : idx; regDetailTab = adlAlapTab(); if(regExpandedIdx!=null) cliMarkSeen(regExpandedIdx); renderRegistry(); rcNyitFelre('#regViews'); }
    });
    // --- Nézetváltó ---
    const viewTog = document.getElementById('regViewTog');
    if(viewTog) viewTog.addEventListener('click', e=>{
        const b = e.target.closest('button[data-view]');
        if(!b) return;
        regView = b.dataset.view; store.save('sf_regview', regView);
        renderRegistry();
    });
    // --- Pipeline: húzással átállított státusz ---
    let dragIdx = null;
    tbl.addEventListener('dragstart', e=>{
        const c = e.target.closest('[data-pipe]');
        if(!c) return;
        dragIdx = +c.dataset.pipe;
        c.classList.add('dragging');
        if(e.dataTransfer){ e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain', String(dragIdx)); }catch(err){} }
    });
    tbl.addEventListener('dragend', e=>{
        const c = e.target.closest('[data-pipe]');
        if(c) c.classList.remove('dragging');
        tbl.querySelectorAll('.pipe-col.over').forEach(x=>x.classList.remove('over'));
        dragIdx = null;
    });
    tbl.addEventListener('dragover', e=>{
        const col = e.target.closest('[data-pipecol]');
        if(!col || dragIdx==null) return;
        e.preventDefault();
        if(e.dataTransfer) e.dataTransfer.dropEffect='move';
        tbl.querySelectorAll('.pipe-col.over').forEach(x=>{ if(x!==col) x.classList.remove('over'); });
        col.classList.add('over');
    });
    tbl.addEventListener('drop', e=>{
        const col = e.target.closest('[data-pipecol]');
        if(!col || dragIdx==null) return;
        e.preventDefault();
        const r = registry[dragIdx], idx = dragIdx;
        const target = col.dataset.pipecol;
        dragIdx = null;
        tbl.querySelectorAll('.pipe-col.over').forEach(x=>x.classList.remove('over'));
        if(!r || regPipeCol(r.status) === target){ renderRegistry(); return; }
        // A folyamatban lévő oszlopok kulcsa maga a státusz; a Lezárva oszlopnál kiválasztod, melyik lezárás
        const was = regStatusNorm(r.status);
        if(target === REG_KANBAN_LEZ){ regLezValaszto(e.clientX, e.clientY, val => {
            regSetStatus(r, val); store.save('sf_registry', registry); refreshMoneyCareer(); persistReg(idx); renderRegistry(); regLezEgysegKerdes(idx, was); }); return; }
        regSetStatus(r, target);
        store.save('sf_registry', registry); refreshMoneyCareer(); persistReg(idx);
        renderRegistry(); regLezEgysegKerdes(idx, was);
    });
    tbl.addEventListener('click', e => { const t = e.target.closest('[data-pipetobb]'); if(!t) return; e.stopPropagation();
        const k = t.dataset.pipetobb; regPipeTobb.has(k) ? regPipeTobb.delete(k) : regPipeTobb.add(k); renderRegistry(); });
    document.getElementById('regAdd').addEventListener('click', openRegAddModal);
    renderRegistry();
})();
// Lezárva oszlopba ejtéskor: kis menü a lezárás fajtájával (Ügyfél / Nem ügyfél / Inaktív / Archív)
function regLezValaszto(x, y, kesz){
    document.querySelector('.pipe-lez-menu')?.remove();
    const m = document.createElement('div'); m.className = 'pipe-lez-menu'; m.setAttribute('role', 'menu');
    m.innerHTML = '<b>Lezárás módja</b>' + REG_PIPE_CLOSED.map(c => `<button type="button" role="menuitem" data-lezval="${esc(c.key)}"><i style="background:${c.color}"></i>${esc(c.label)}</button>`).join('')
        + '<button type="button" class="megse" data-lezval="">Mégse</button>';
    document.body.appendChild(m);
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(x - w / 2, innerWidth - w - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y + 8, innerHeight - h - 8)) + 'px';
    const zar = () => { m.remove(); document.removeEventListener('mousedown', kint, true); document.removeEventListener('keydown', bill, true); };
    const kint = e => { if(!m.contains(e.target)) zar(); };
    const bill = e => { if(e.key === 'Escape'){ e.stopPropagation(); zar(); } };
    setTimeout(() => { document.addEventListener('mousedown', kint, true); document.addEventListener('keydown', bill, true); }, 0);
    m.addEventListener('click', e => { const b = e.target.closest('[data-lezval]'); if(!b) return; zar(); if(b.dataset.lezval) kesz(b.dataset.lezval); });
    m.querySelector('button').focus();
}

// ===== Ajánlólap (PDF) importja a 10 perces füzetbe =====
// Az OVB "Ajánlott személyek" lapja: személyenként Név / Életkor, Település / Telefonszám,
// Miért gondolt rá?, Lakáshelyzet / Családi állapot, Foglalkozás / Honnan ismeri?,
// Gyerekek száma / Életkora, Megjegyzés. A PDF a böngészőben olvasódik (pdf.js), nem
// töltődik fel sehova. A kitöltött űrlapmezőket és a sima (kinyomtatott) szöveget is
// felismeri: a sor a bal oldali felirat, az oszlop a fölötte álló "N. személy" fejléc.
let regPdfJsP = null;
function regPdfJs(){
    if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if(regPdfJsP) return regPdfJsP;
    const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    regPdfJsP = new Promise((ok, hiba) => {
        const s = document.createElement('script');
        s.src = base + 'pdf.min.js';
        s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
        s.onerror = () => { regPdfJsP = null; hiba(new Error('A PDF-olvasó nem töltődött be (nincs internet?).')); };
        document.head.appendChild(s);
    });
    return regPdfJsP;
}
const REG_PDF_SOROK = [['nev', /^n[ée]v\b/], ['tel', /^telep[üu]l[ée]s/], ['miert', /^mi[ée]rt gondolt/], ['lakas', /^lak[áa]shelyzet/],
    ['fogl', /^foglalkoz[áa]s/], ['gyerek', /^gyerekek/], ['megj', /^megjegyz[ée]s/]];
async function regPdfOlvas(file){
    const pdfjs = await regPdfJs();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const nfc = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
    const emberek = new Map(); let ajanlo = '';
    for(let p = 1; p <= pdf.numPages; p++){
        const page = await pdf.getPage(p);
        const tc = await page.getTextContent();
        // a szövegdarabok soronként, a közel eső darabok egy szakasszá fűzve
        const szak = regSzakok(tc.items.filter(i => nfc(i.str)).map(i => ({ s: nfc(i.str), x: i.transform[4], y: i.transform[5], w: i.width || 0 })));
        const ann = (await page.getAnnotations()).filter(a => a.fieldType === 'Tx' && nfc(a.fieldValue))
            .map(a => ({ s: nfc(a.fieldValue), x: a.rect[0], y: (a.rect[1] + a.rect[3]) / 2 - 3, w: a.rect[2] - a.rect[0] }));
        ajanlo = regLapElemez(szak, ann, emberek, ajanlo);
    }
    return regOlvasEredmeny(emberek, ajanlo, file);
}
// Szövegdarabok (y felfelé nő) → szakaszok: az egy sorban, közel álló darabok egy szakasszá fűzve.
function regSzakok(dar){
    dar = dar.slice().sort((a, b) => b.y - a.y || a.x - b.x);
    const szak = [];
    for(const d of dar){
        const u = szak[szak.length - 1];
        if(u && Math.abs(u.y - d.y) < 2.5 && d.x - (u.x + u.w) < 9){ u.s += (d.x - (u.x + u.w) > 1.5 ? ' ' : '') + d.s; u.w = d.x + d.w - u.x; }
        else szak.push({ ...d });
    }
    return szak;
}
// Egy lap feldolgozása: a sor a bal oldali felirat, az oszlop a fölötte álló „N. személy” fejléc.
function regLapElemez(szak, ann, emberek, ajanlo){
        const kis = s => s.toLowerCase();
        const cimkek = [], fejek = [];
        let ajanloSzak = null, alairas = null;
        for(const z of szak){
            const t = kis(z.s);
            const sor = REG_PDF_SOROK.find(([, re]) => re.test(t));
            if(sor){ z.kulcs = sor[0]; cimkek.push(z); continue; }
            const f = /^(\d{1,2})\.\s*személy$/i.exec(z.s);
            if(f){ z.n = +f[1]; fejek.push(z); continue; }
            if(/^ajánló neve/i.test(z.s)){ ajanloSzak = z; const m = /^ajánló neve:?\s*(.*)$/i.exec(z.s); if(m && m[1]) ajanlo = ajanlo || m[1]; continue; }
            if(/^ajánló aláírása/i.test(z.s)) alairas = z;
        }
        if(ajanloSzak){
            const jobb = alairas ? alairas.x : Infinity;
            const v = [...ann, ...szak].filter(z => z !== ajanloSzak && Math.abs(z.y - ajanloSzak.y) < 8 && z.x > ajanloSzak.x + ajanloSzak.w - 2 && z.x < jobb - 2)
                .sort((a, b) => a.x - b.x).map(z => z.s).join(' ');
            if(v) ajanlo = v;
        }
        if(!cimkek.length || !fejek.length) return ajanlo;
        const cimkeVeg = Math.max(...cimkek.map(c => c.x + c.w));
        const ys = [...new Set(cimkek.map(c => Math.round(c.y)))].sort((a, b) => b - a);
        const kozok = ys.slice(1).map((y, i) => ys[i] - y).filter(d => d > 4).sort((a, b) => a - b);
        const tur = (kozok.length ? kozok[Math.floor(kozok.length / 2)] : 16) * 0.6;
        const ertekek = [...ann, ...szak.filter(z => !z.kulcs && !z.n && z.x >= cimkeVeg - 2)];
        for(const v of ertekek){
            let cimke = null, d = Infinity;
            for(const c of cimkek){ const e = Math.abs(c.y - v.y); if(e < d){ d = e; cimke = c; } }
            if(!cimke || d > tur) continue;
            // a blokk fejlécei: a sor fölötti legközelebbi "N. személy" sor, abból az x szerinti
            const folott = fejek.filter(h => h.y > cimke.y);
            if(!folott.length) continue;
            const hy = Math.min(...folott.map(h => h.y - cimke.y));
            const blokk = folott.filter(h => Math.abs(h.y - cimke.y - hy) < 3).sort((a, b) => a.x - b.x);
            const fej = blokk.filter(h => h.x <= v.x + 30).pop() || blokk[0];
            const em = emberek.get(fej.n) || {}; emberek.set(fej.n, em);
            (em[cimke.kulcs] = em[cimke.kulcs] || []).push(v);
        }
        return ajanlo;
}
function regOlvasEredmeny(emberek, ajanlo, file){
    const nfc = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
    const lista = [...emberek.entries()].sort((a, b) => a[0] - b[0]).map(([n, em]) => {
        const o = {}; for(const k in em) o[k] = em[k].sort((a, b) => b.y - a.y || a.x - b.x).map(v => v.s).join(' ');
        return regPdfEmber(o);
    }).filter(x => x.name);
    if(!ajanlo){
        // a fájlnévből: "Varga_Péter_Ajánló.pdf" → "Varga Péter"
        const f = nfc(String(file.name || '').replace(/\.(pdf|jpe?g|png|heic|webp)$/i, '').replace(/[_]+/g, ' '));
        if(/aj[áa]nl[óo]/i.test(f)) ajanlo = nfc(f.replace(/aj[áa]nl[óo](lap)?/ig, '').replace(/[-–]+\s*$/, ''));
    }
    return { lista, ajanlo: nfc(ajanlo) };
}
// Fotó / képernyőkép az ajánlólapról: szövegfelismerés (Tesseract.js, magyar nyelv) a
// böngészőben, a szavak helyzetéből ugyanazzal az elemzéssel, mint a PDF-nél.
let regOcrP = null;
function regOcrJs(){
    if(window.Tesseract) return Promise.resolve(window.Tesseract);
    if(regOcrP) return regOcrP;
    regOcrP = new Promise((ok, hiba) => {
        const sc = document.createElement('script');
        sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
        sc.onload = () => ok(window.Tesseract);
        sc.onerror = () => { regOcrP = null; hiba(new Error('A szövegfelismerő nem töltődött be (nincs internet?).')); };
        document.head.appendChild(sc);
    });
    return regOcrP;
}
async function regKepOlvas(file, jelez){
    const T = await regOcrJs();
    const { data } = await T.recognize(file, 'hun', { logger: m => { if(jelez && m && m.status === 'recognizing text') jelez(Math.round((m.progress || 0) * 100)); } });
    const nfc = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
    // A szavak a felismert sorukkal együtt: egy soron belül mindegyik a sor közepének magasságát kapja
    // (különben a betűk eltérő magassága miatt a sor szétesne).
    const szavak = [];
    for(const l of (data.lines || [])){
        const ky = (l.bbox.y0 + l.bbox.y1) / 2;
        for(const w of (l.words || [])) if(nfc(w.text) && (w.confidence == null || w.confidence > 25)) szavak.push({ w, ky });
    }
    if(!szavak.length) return { lista: [], ajanlo: '' };
    // a kép magasságát egy A4-es PDF lap (842 pont) méretére hozzuk, hogy a PDF-es küszöbök itt is jók legyenek
    const mag = Math.max(...szavak.map(x => x.w.bbox.y1)), k = 842 / Math.max(1, mag);
    const szak = regSzakok(szavak.map(({ w, ky }) => ({ s: nfc(w.text), x: w.bbox.x0 * k, y: (mag - ky) * k, w: (w.bbox.x1 - w.bbox.x0) * k })));
    const emberek = new Map();
    const ajanlo = regLapElemez(szak, [], emberek, '');
    return regOlvasEredmeny(emberek, ajanlo, file);
}
// Egy személy mezői → ügyfél-adatok. A választós mezők (családi állapot, gyerekek) az
// app saját értékeire képződnek; ami ennél több (pl. „Külön élnek”, a gyerekek kora),
// az a megjegyzésbe kerül, hogy ne vesszen el.
function regPdfEmber(o){
    const t = s => String(s || '').trim();
    let name = t(o.nev), eletkor = '';
    let m = /^(.*?)[\s,]*\(?\s*(\d{1,3})\s*(?:év(?:es)?)?\s*\)?\s*$/.exec(name);
    if(m && m[1] && +m[2] < 120){ name = t(m[1]); eletkor = m[2]; }
    let tel = t(o.tel), phone = '', lakhely = tel;
    m = /(\+?\d[\d\s\/().-]{6,}\d)\s*$/.exec(tel) || /(\+?\d[\d\s\/().-]{6,}\d)/.exec(tel);
    if(m){ phone = t(m[1]); lakhely = t(tel.replace(m[1], '')).replace(/^[,;:\/–-]+|[,;:\/–-]+$/g, '').trim(); }
    const megj = [];
    const lk = t(o.lakas), l = lk.toLowerCase();
    const lakas = /özvegy/.test(l) ? 'Özvegy' : /elvált/.test(l) ? 'Elvált' : /házas|feleség|férj/.test(l) ? 'Házas'
        : /élettárs/.test(l) ? 'Élettársi kapcsolatban él' : /párkapcsolat|barátn|barát/.test(l) ? 'Párkapcsolatban él'
        : /egyedül|szingli|single/.test(l) ? 'Egyedülálló' : '';
    if(lk && (!lakas || !/^(házas|élettárs(i kapcsolatban( él)?)?|elvált|özvegy|egyedülálló|párkapcsolatban( él)?)$/i.test(lk))) megj.push('Családi állapot: ' + lk);
    const gy = t(o.gyerek), gm = /(\d+)/.exec(gy), gn = /nincs|nincsen/i.test(gy) ? 0 : gm ? +gm[1] : null;
    const gyerekek = gn == null ? '' : gn === 0 ? 'Nincs gyermeke' : gn >= 4 ? '4 vagy több gyermek' : gn + ' gyermek';
    if(gy && (gn == null || !/^(\d+|nincs)\s*(gyereke?k?|gyermeke?k?)?$/i.test(gy))) megj.push('Gyerekek: ' + gy);
    if(t(o.megj)) megj.unshift(t(o.megj));
    const details = {};
    const put = (k, v) => { if(t(v)) details[k] = t(v); };
    put('eletkor', eletkor); put('miert', o.miert); put('lakas', lakas); put('foglalkozas', o.fogl); put('gyerekek', gyerekek); put('megjegyzes', megj.join('\n'));
    return { name, phone, lakhely, details };
}
const regKepE = f => /^image\//.test(f.type || '') || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name || '');
async function regPdfImport(file, mod){
    const mt = mod === 'mt', kep = regKepE(file);
    let adat, varj = null;
    if(kep && typeof sfToast === 'function') sfToast('Kép beolvasása… (szövegfelismerés, ez fél percig is eltarthat)');
    try { adat = kep ? await regKepOlvas(file) : await regPdfOlvas(file); }
    catch(e){ alert((kep ? 'A képet' : 'A PDF-et') + ' nem sikerült beolvasni: ' + (e && e.message || e)); return; }
    if(!adat.lista.length){ alert(kep
        ? 'A képen nem találtam kitöltött személyt. Éles, egyenesen fotózott, jól megvilágított (vagy képernyőképes) ajánlólappal működik a legjobban; kézírást nehezen ismer fel.'
        : 'Ebben a PDF-ben nem találtam kitöltött személyt. Az OVB ajánlólapját (Ajánlott személyek…) ismerem fel.'); return; }
    const owner = (typeof window.sfCurrentUser === 'object' && window.sfCurrentUser) || {};
    const telKulcs = v => String(v || '').replace(/\D/g, '').replace(/^36/, '').replace(/^06/, '');
    const nevKulcs = v => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const sajat = registry.filter(r => !r.ownerUid || !owner.uid || r.ownerUid === owner.uid);
    const marVan = e => sajat.some(r => nevKulcs(r.name) === nevKulcs(e.name) && (!telKulcs(e.phone) || !telKulcs(r.phone) || telKulcs(r.phone) === telKulcs(e.phone)));
    const sorok = adat.lista.map(e => ({ ...e, dup: marVan(e) }));
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal na-modal rpi-modal" role="dialog" aria-modal="true">
            <div class="modal-head">${mt ? 'Munkatárs-jelöltek' : 'Ügyfelek'} ${kep ? 'a képről' : 'a PDF-ből'} · ${esc(file.name || '')}</div>
            <div class="modal-body">
                <div class="na-two">
                    <div><label for="rpiAjanlo">Ajánló személy</label><input id="rpiAjanlo" type="text" value="${esc(adat.ajanlo)}"></div>
                    <div><label for="rpiMt">Tanácsadó</label><input id="rpiMt" type="text" value="${esc(owner.name || '')}"></div>
                </div>
                <div class="na-sec sep">${sorok.length} személyt találtam – javíthatod, és kiveheted, akit nem kérsz${kep ? ' (képről olvastam: nézd át a neveket és a számokat)' : ''}</div>
                <div class="rpi-lista">${sorok.map((e, i) => `
                    <div class="rpi-sor${e.dup ? ' dup' : ''}" data-rpi="${i}">
                        <label class="rpi-pipa"><input type="checkbox" data-rpik${e.dup ? '' : ' checked'}></label>
                        <div class="rpi-mezok">
                            <div class="rpi-harom">
                                <input type="text" data-rpif="name" value="${esc(e.name)}" placeholder="Név" aria-label="Név">
                                <input type="text" data-rpif="phone" value="${esc(e.phone)}" placeholder="Telefonszám" aria-label="Telefonszám">
                                <input type="text" data-rpif="lakhely" value="${esc(e.lakhely)}" placeholder="Település" aria-label="Település">
                            </div>
                            <div class="rpi-info">${[e.details.eletkor ? (/^\d+$/.test(String(e.details.eletkor).trim()) ? e.details.eletkor + ' éves' : rdKorCimke(e.details.eletkor)) : '', e.details.lakas, e.details.gyerekek, e.details.foglalkozas, e.details.miert ? 'Miért: ' + e.details.miert : '']
                                .filter(Boolean).map(esc).join(' · ')}${e.details.megjegyzes ? `<br><i>${esc(e.details.megjegyzes).replace(/\n/g, ' · ')}</i>` : ''}
                                ${e.dup ? '<b class="rpi-dup">Már szerepel a füzetben</b>' : ''}</div>
                        </div>
                    </div>`).join('')}</div>
            </div>
            <div class="modal-foot">
                <button class="btn" id="rpiCancel">Mégse</button>
                <button class="btn primary" id="rpiSave"></button>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    const $ = id => overlay.querySelector('#' + id);
    const close = () => { document.removeEventListener('keydown', onKey); overlay.remove(); };
    function onKey(e){ if(e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    $('rpiCancel').addEventListener('click', close);
    overlay.addEventListener('click', e => { if(e.target === overlay) close(); });
    const szamol = () => { const n = overlay.querySelectorAll('[data-rpik]:checked').length;
        $('rpiSave').textContent = n ? `${n} ${mt ? 'jelölt' : 'ügyfél'} felvétele` : 'Nincs kiválasztva'; $('rpiSave').disabled = !n; };
    overlay.addEventListener('change', e => { if(e.target.matches('[data-rpik]')) szamol(); });
    szamol();
    $('rpiSave').addEventListener('click', () => {
        const ajanlo = $('rpiAjanlo').value.trim(), munkatars = $('rpiMt').value.trim();
        let db = 0;
        overlay.querySelectorAll('[data-rpi]').forEach(sor => {
            if(!sor.querySelector('[data-rpik]').checked) return;
            const e = sorok[+sor.dataset.rpi], f = k => sor.querySelector(`[data-rpif="${k}"]`).value.trim();
            const name = f('name'); if(!name) return;
            const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
            const r = { name, munkatars, ajanlo, phone: f('phone'), lakhely: f('lakhely'), status: mt ? '' : 'Új', tp: false,
                        mt, elemzes: false, portal: false, tanacsadas: false, ajanlasok: '',
                        details: { ...e.details }, celok: {},
                        ...(mt ? { karrierTp: false, toborzas: { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] } } : {}),
                        ownerUid: owner.uid || '', ownerEmail: owner.email || '', ownerName: owner.name || '',
                        created: new Date(Date.now() - db).toISOString(), _localKey: localKey };   // a lap sorrendje marad (az első kerül felülre)
            registry.push(r); db++;
            if(typeof window.sfAddClient === 'function'){
                window.sfAddClient(regClientPayload(r)).then(id => {
                    if(!id) return;
                    const rec = registry.find(x => x._localKey === localKey);
                    if(rec){ rec.id = id; delete rec._localKey; store.save('sf_registry', registry); persistReg(registry.indexOf(rec)); }
                }).catch(err => console.warn('Ügyfél mentése sikertelen:', err));
            }
        });
        store.save('sf_registry', registry); renderRegistry(); refreshMoneyCareer();
        if(mt && typeof renderKetorasList === 'function') renderKetorasList();
        close();
        if(typeof sfToast === 'function') sfToast(`${db} ${mt ? 'jelölt' : 'ügyfél'} felvéve ${kep ? 'a képről' : 'a PDF-ből'}.`);
    });
}
// ===== ELEMZŐFÜZET PDF-BŐL (a kitölthető OVB „Pénzügyi elemzés” – rövidített füzet) =====
// A PDF űrlapmezőinek nincs beszédes neve („Text Field 23”, „Igen 1067”), ezért a füzet oldalain elfoglalt
// helyük alapján vannak megfeleltetve az online elemzőfüzet kulcsainak (r.elemzofuzet.a).
const EFP_TX = {   // szövegmező sorszáma → kulcs
    2: 'ugyfel', 3: 'ajanlo', 4: 'tanacsado', 7: 'voltceg', 8: 'cel.havi_tol', 9: 'cel.havi_ig', 10: 'cel.mikortol',
    99: 'ot.mikorra', 100: 'ot.oner', 101: 'ot.szukseges', 102: 'ot.hitel', 103: 'ot.bank', 104: 'ot.hitelosszeg', 105: 'ot.torleszto', 106: 'ot.futamido',
    1016: 'gy.ev', 1017: 'gy.havi', 1018: 'gy.kiegeszit', 1019: 'gy.mikortol',
    110: 'ny.kor', 111: 'ny.celok', 112: 'ny.egyeb', 113: 'ny.munkaber', 114: 'ny.szazalek', 285: 'ny.mikortol',
    115: 'ny.u.celosszeg', 116: 'ny.p.celosszeg', 117: 'ny.u.ido', 118: 'ny.p.ido', 119: 'ny.u.havi', 120: 'ny.p.havi',
    123: 'fe.sajat', 124: 'fe.csalad', 125: 'fe.osszeg', 126: 'va.elegedett', 137: 'va.egyossz', 138: 'va.egyossz_mikor', 139: 'va.havi', 140: 'va.havi_mikor',
    254: 'va.rang0.hozzáférhetőség', 255: 'va.rang0.hozam', 256: 'va.rang0.biztonság', 258: 'va.rang1.hozzáférhetőség', 257: 'va.rang1.hozam', 259: 'va.rang1.biztonság',
    141: 'kv.u.netto', 142: 'kv.p.netto', 143: 'kv.u.egyeb', 144: 'kv.p.egyeb', 145: 'kv.u.csaladi', 146: 'kv.p.csaladi',
    182: 'lp.2.cel', 184: 'lp.2.osszeg', 185: 'lp.2.mikor', 183: 'lp.3.cel', 186: 'lp.3.osszeg', 187: 'lp.3.mikor', 188: 'lp.resztvevo', 191: 'lp.elvaras', 192: 'lp.nemmukodne',
    237: 'sz.tanacsado', 241: 'sz.datum'
};
// a költségvetés kiadás-sorai a füzet sorrendjében (EF_KIADASOK indexe szerint)
[149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 172, 164, 165, 166, 167, 168, 169, 170, 171].forEach((n, i) => EFP_TX[n] = 'kv.k' + i);
// személyes adatok: [kulcs, ügyfél mező, partner mező]
[['nev', 209, 210], ['telepules', 211, 212], ['utca', 213, 214], ['szul', 215, 216], ['adoszam', 217, 218], ['fogl', 219, 220], ['jogviszony', 221, 222],
    ['allampolg', 223, 224], ['csaladi', 235, 236], ['mobil', 225, 226], ['tel', 227, 228], ['email', 229, 230]].forEach(([k, u, p]) => { EFP_TX[u] = `sz.u.${k}`; EFP_TX[p] = `sz.p.${k}`; });
// banki, biztosítói kapcsolatok: [előtag.sor, jelölő mező, [[oszlop, mező]...]]
const EFP_TABLA = [
    ['kb.elet', 242, [['szerzodo', 11], ['tarsasag', 12], ['dij', 13], ['evf', 14], ['info', 15, 'Biz. össz.: '], ['megj', 16]]],
    ['kb.baleset', 243, [['szerzodo', 17], ['tarsasag', 18], ['dij', 19], ['evf', 20], ['info', 21, 'Modulok: '], ['megj', 22]]],
    ['kb.kgfb', 244, [['szerzodo', 23], ['tarsasag', 24], ['dij', 25], ['evf', 26], ['info', 27, 'Bonus-malus: '], ['megj', 28]]],
    ['kb.lakas', 245, [['szerzodo', 29], ['tarsasag', 30], ['dij', 31], ['evf', 32], ['info', 33, 'Méret: ', ' nm'], ['info', 36, 'Bizt. összeg: '], ['megj', 34]]],
    ['mt.elet', 246, [['szerzodo', 37], ['tarsasag', 38], ['dij', 39], ['kezdet', 40], ['lejarat', 41], ['cel', 42], ['megj', 43]]],
    ['mt.ul', 247, [['szerzodo', 44], ['tarsasag', 45], ['dij', 46], ['kezdet', 47], ['lejarat', 48], ['cel', 49], ['megj', 50]]],
    ['mt.lakast', 248, [['szerzodo', 51], ['tarsasag', 52], ['dij', 53], ['kezdet', 54], ['lejarat', 55], ['cel', 56], ['megj', 57]]],
    ['mt.nyugdij', 249, [['szerzodo', 58], ['tarsasag', 59], ['dij', 60], ['kezdet', 61], ['lejarat', 62], ['cel', 63], ['megj', 64]]],
    ['bf.betet', 250, [['szerzodo', 65], ['tarsasag', 66], ['osszeg', 67], ['idotav', 68], ['cel', 69], ['megj', 70]]],
    ['fsz.fsz', 251, [['tulaj', 71], ['tarsasag', 72], ['dij', 73], ['info', 74], ['megj', 75]]],
    ['hit.h1', 252, [['megj', 79, 'Típus: '], ['szerzodo', 76], ['tartozas', 77], ['osszeg', 78], ['torl', 80], ['kezdet', 81], ['lejarat', 82], ['kamat', 83], ['megj', 84]]],
    ['hit.h2', 253, [['megj', 88, 'Típus: '], ['szerzodo', 85], ['tartozas', 86], ['osszeg', 87], ['torl', 89], ['kezdet', 90], ['lejarat', 91], ['kamat', 92], ['megj', 93]]]
];
// jelölőnégyzetek: [kulcs, érték, több választós-e] – az „Igen N” mező sorszáma szerint
const EFP_JEL = {
    1067: ['honnan', 'Internet', 1], 1070: ['honnan', 'Könyvelő', 1], 1071: ['honnan', 'Bank / biztosító', 1],
    1068: ['honnan', 'Család / ismerősök', 1], 1069: ['honnan', 'Televízió', 1], 1072: ['honnan', 'Személyes utánajárás', 1],
    1073: ['voltelemzes', 'Igen'], 1074: ['voltelemzes', 'Nem'],
    10123: ['ot.helyzet', 'Albérlet'], 10124: ['ot.helyzet', 'Szülőknél'],
    10128: ['ot.tervek', 'Ingatlan vásárlás', 1], 10129: ['ot.tervek', 'Építkezés', 1], 10130: ['ot.tervek', 'Hitelkiváltás', 1], 10131: ['ot.tervek', 'Végtörlesztés', 1], 10132: ['ot.tervek', 'Hitelfelvétel', 1],
    10133: ['ot.csok', 'Igen'], 10134: ['ot.csok', 'Nem'], 10135: ['ot.munkaltatoi', 'Igen'], 10136: ['ot.munkaltatoi', 'Nem'],
    10137: ['gy.tervez', 'Igen'], 10138: ['gy.tervez', 'Nem'],
    10139: ['gy.celok', 'Továbbtanulás', 1], 10140: ['gy.celok', 'Életkezdés támogatása', 1], 10141: ['gy.celok', 'Saját lakás', 1],
    10142: ['gy.celok', 'Autó, jogosítvány', 1], 10143: ['gy.celok', 'Esküvő', 1], 10144: ['gy.celok', 'Egyéb', 1],
    10145: ['va.jelleg', 'Egyösszegű befektetés'], 10146: ['va.jelleg', 'Rendszeres megtakarítás'], 10147: ['va.jelleg', 'A kettő együtt'],
    10157: ['kv.realis', 'Igen'], 10158: ['kv.realis', 'Nem'],
    10159: ['lp.helyszin', 'Önnél'], 10160: ['lp.helyszin', 'OVB iroda'], 10161: ['lp.helyszin', 'Egyéb']
};
// a célok pontozása: képenként 4 jelölő (3, 2, 1, 0), a füzet 3×3-as rácsának sorrendjében
[[1075, 'vedelem'], [1079, 'egeszseg'], [1083, 'vagyonved'], [1087, 'lakas'], [1091, 'gyerek'], [1095, 'nyugdij'], [1099, 'toke'], [10103, 'ado'], [10107, 'kiadas']]
    .forEach(([n, k]) => [3, 2, 1, 0].forEach((p, j) => EFP_JEL[n + j] = ['cel.' + k, String(p)]));
const EFP_CEL_SZAM = { 276: 'vedelem', 277: 'egeszseg', 278: 'vagyonved', 281: 'lakas', 280: 'gyerek', 279: 'nyugdij', 282: 'toke', 283: 'ado', 284: 'kiadas' };
// dátum a füzetből („2015.03.04.”, „2015-03-04”) → ÉÉÉÉ-HH-NN; ha nem értelmezhető, marad a szöveg
function efpDatum(s){
    const m = /(\d{4})\s*[.\-\/ ]\s*(\d{1,2})\s*[.\-\/ ]\s*(\d{1,2})/.exec(String(s || ''));
    return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : String(s || '').trim();
}
// A PDF mezői → { a: kulcs/érték, jegyzet: [...], ajanlottak: [...], db }
async function efPdfOlvas(file){
    const pdfjs = await regPdfJs();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const tx = {}, be = {}; let mezo = 0;
    for(let p = 1; p <= pdf.numPages; p++){
        for(const an of await (await pdf.getPage(p)).getAnnotations()){
            const nev = String(an.fieldName || ''); if(!nev) continue; mezo++;
            let m = /^Text Field (\d+)$/.exec(nev);
            if(m){ const v = String(an.fieldValue ?? '').normalize('NFC').replace(/\s+/g, ' ').trim(); if(v) tx[+m[1]] = v; continue; }
            m = /^Igen (\d+)$/.exec(nev);
            if(m && an.checkBox){ const v = String(an.fieldValue ?? ''); if(v && v !== 'Off' && (!an.exportValue || v === an.exportValue)) be[+m[1]] = true; }
        }
    }
    if(!mezo) throw new Error('Ebben a PDF-ben nincsenek kitölthető mezők. A kitölthető (számítógépen kitöltött) elemzőfüzetet tudom beolvasni.');
    const a = {}, jegyzet = [], t = n => tx[n] || '';
    for(const n in EFP_TX) if(t(n)) a[EFP_TX[n]] = t(n);
    a['tajekoztatas'] = [t(5), t(6)].filter(Boolean).join(' ');
    // jelölők
    for(const n in EFP_JEL){ if(!be[n]) continue; const [k, v, tobb] = EFP_JEL[n];
        if(tobb){ a[k] = Array.isArray(a[k]) ? a[k] : []; if(!a[k].includes(v)) a[k].push(v); } else a[k] = v; }
    for(const n in EFP_CEL_SZAM){ const k = 'cel.' + EFP_CEL_SZAM[n], v = /^[0-3]$/.exec(t(n)); if(v && a[k] == null) a[k] = v[0]; }
    if(be[10125]) a['ot.helyzet'] = be[10127] ? 'Saját ingatlan – terhelt' : 'Saját ingatlan – tehermentes';
    a['ot.helyzet_megj'] = [t(94), t(95)].filter(Boolean).join(' · ');
    a['ot.alom'] = [t(96), t(97), t(98)].filter(Boolean).join(' ');
    if(t(1015)) jegyzet.push('Gyermek egyéb célja: ' + t(1015));
    // gyermekek: a „Gyermekeink jövője” oldalról, ha ott nincs, a személyes adatokból
    [[107, 108], [109, 1010], [1011, 1012], [1013, 1014]].forEach(([nv, sz], i) => { if(t(nv)) a[`gy.${i + 1}.nev`] = t(nv); if(t(sz)) a[`gy.${i + 1}.szul`] = efpDatum(t(sz)); });
    [231, 232, 233, 234].forEach((n, i) => { if(t(n) && !a[`gy.${i + 1}.nev`]) a[`gy.${i + 1}.nev`] = t(n); });
    // befektetés időtávja: „-tól – -ig” párok, a kipipált sorhoz
    const tav = (x, y, me) => [t(x), t(y)].filter(Boolean).join('–') + (t(x) || t(y) ? ' ' + me : '');
    const tv = { 'va.rovid.e': tav(127, 128, 'hó'), 'va.kozep.e': tav(129, 130, 'év'), 'va.kozep.r': tav(133, 134, 'év'), 'va.hosszu.e': tav(131, 132, 'év'), 'va.hosszu.r': tav(135, 136, 'év') };
    for(const k in tv) if(tv[k]) a[k] = tv[k];
    [[10148, 'rovid'], [10149, 'kozep'], [10150, 'hosszu']].forEach(([n, k]) => { if(be[n] && !a[`va.${k}.e`] && !a[`va.${k}.r`]) a[`va.${k}.e`] = '✓'; });
    // táblázatok (banki, biztosítói kapcsolatok)
    for(const [sor, jel, oszl] of EFP_TABLA){
        let van = !!t(jel);
        for(const [o, n, elo, uto] of oszl){ if(!t(n)) continue; van = true; const k = `${sor}.${o}`, v = (elo || '') + t(n) + (uto || '');
            a[k] = a[k] ? a[k] + ', ' + v : v; }
        if(van) a[`${sor}.van`] = '1';
    }
    const hit = [[177, 'Aktuális egyenleg'], [176, 'Futamidő kezdete'], [175, 'Vége'], [173, 'Típusa'], [174, 'Havi törlesztő']].filter(([n]) => t(n)).map(([n, c]) => `${c}: ${t(n)}`);
    if(hit.length) a['kv.hitelek'] = hit.join(', ');
    if(a['lp.resztvevo']) a['lp.ki'] = 'Más is jelen lesz';
    if(t(189)) jegyzet.push('Helyszín: ' + t(189));
    if(t(190)) jegyzet.push('Alkalmas időpontok: ' + t(190));
    if(a['sz.datum']) a['sz.datum'] = efpDatum(a['sz.datum']);
    if(t(239)) jegyzet.push('MT-szám: ' + t(239));
    // karrier / tanácsadó ajánlás (2 személy)
    const ajanlottak = [];
    [[193, 195, 197, 199, 203, 201, 205], [194, 196, 198, 200, 204, 202, 206]].forEach((m, i) => {
        const [nev, tel, miert, lakas, fogl, gyer, megj] = m.map(t); if(!nev && !tel) return;
        const e = regPdfEmber({ nev, tel, miert, lakas, fogl, gyerek: gyer, megj }), n = i + 1;
        const be2 = (k, v) => { if(v) a[`aj.${n}.${k}`] = v; };
        be2('nev', e.name); be2('kor', e.details.eletkor); be2('telepules', e.lakhely); be2('tel', e.phone); be2('miert', miert); be2('fogl', fogl);
        be2('megj', [lakas && 'Lakáshelyzet / családi állapot: ' + lakas, gyer && 'Gyerekek: ' + gyer, megj].filter(Boolean).join(' · '));
        if(e.name) ajanlottak.push(e);
    });
    const lapJegyzet = Array.from({ length: 16 }, (_, i) => t(260 + i)).filter(Boolean).join('\n');
    const jegy = [...jegyzet, lapJegyzet].filter(Boolean).join('\n');
    if(jegy) a['jegyzet'] = jegy;
    for(const k in a) if(a[k] === '' || (Array.isArray(a[k]) && !a[k].length)) delete a[k];
    return { a, ajanlottak, db: Object.keys(a).length };
}
const EFP_FEJ_NEV = { ugyfel: 'Fejléc', ajanlo: 'Fejléc', tanacsado: 'Fejléc', tajekoztatas: 'Törődik pénzügyeivel?', honnan: 'Törődik pénzügyeivel?', voltelemzes: 'Törődik pénzügyeivel?', voltceg: 'Törődik pénzügyeivel?',
    cel: 'Célok', kb: 'Banki, biztosítói kapcsolatok', mt: 'Banki, biztosítói kapcsolatok', bf: 'Banki, biztosítói kapcsolatok', fsz: 'Banki, biztosítói kapcsolatok', hit: 'Banki, biztosítói kapcsolatok',
    ot: 'Saját otthon', gy: 'Gyermekeink jövője', ny: 'Nyugdíjas évek', fe: 'Felelősségteljes élet', va: 'Vagyonfelépítés', kv: 'Költségvetés', lp: 'Következő lépések', aj: 'Karrier-ajánlás', sz: 'Személyes adatok', jegyzet: 'Feljegyzések' };
async function efPdfImport(file){
    let adat;
    try { adat = await efPdfOlvas(file); } catch(e){ alert('Az elemzőfüzetet nem sikerült beolvasni: ' + (e && e.message || e)); return; }
    if(!adat.db){ alert('Az elemzőfüzet üres – nem találtam kitöltött mezőt.'); return; }
    const a = adat.a, nevK = v => String(v || '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
    const telK = v => String(v || '').replace(/\D/g, '').replace(/^36/, '').replace(/^06/, '');
    const owner = (typeof window.sfCurrentUser === 'object' && window.sfCurrentUser) || {};
    const nev = a['sz.u.nev'] || a.ugyfel || '', tel = a['sz.u.mobil'] || a['sz.u.tel'] || '';
    // ügyfél-javaslat: név (pontos, majd részleges) és telefonszám alapján
    const pont = r => { if(!r || r.mt && !r.tp) return 0; let p = 0; const rn = nevK(r.name), n = nevK(nev);
        if(n && rn === n) p += 10; else if(n && rn && (rn.includes(n) || n.includes(rn))) p += 5;
        else if(n && rn && n.split(' ').filter(x => x.length > 2 && rn.split(' ').includes(x)).length >= 2) p += 4;
        if(telK(tel) && telK(r.phone) === telK(tel)) p += 8; return p; };
    const sajat = registry.map((r, i) => ({ r, i })).filter(({ r }) => r && (!r.ownerUid || !owner.uid || r.ownerUid === owner.uid) && !r.mt);
    const jelolt = sajat.map(x => ({ ...x, p: pont(x.r) })).filter(x => x.p > 0).sort((x, y) => y.p - x.p);
    const fejek = {}; Object.keys(a).forEach(k => { const f = EFP_FEJ_NEV[k] || EFP_FEJ_NEV[k.split('.')[0]] || 'Egyéb'; fejek[f] = (fejek[f] || 0) + 1; });
    const opt = ({ r, i }) => `<option value="${i}">${esc(r.name || '(névtelen)')}${r.phone ? ' · ' + esc(r.phone) : ''}${r.lakhely ? ' · ' + esc(r.lakhely) : ''}</option>`;
    const tobbi = sajat.filter(x => !jelolt.some(j => j.i === x.i)).sort((x, y) => String(x.r.name || '').localeCompare(String(y.r.name || ''), 'hu'));
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal na-modal rpi-modal" role="dialog" aria-modal="true">
        <div class="modal-head">Elemzőfüzet beolvasása · ${esc(file.name || '')}</div>
        <div class="modal-body">
            <div class="na-sec">Kinek az elemzése?</div>
            <select id="efpUgyfel" class="efp-sel">
                ${jelolt.length ? `<optgroup label="Javasolt (név / telefon alapján)">${jelolt.map(opt).join('')}</optgroup>` : ''}
                <option value="uj"${jelolt.length ? '' : ' selected'}>+ Új ügyfél: ${esc(nev || '(név nélkül)')}</option>
                ${tobbi.length ? `<optgroup label="Többi ügyfél">${tobbi.map(opt).join('')}</optgroup>` : ''}
            </select>
            <p class="efp-info">A füzetben: <b>${esc(nev || '—')}</b>${tel ? ' · ' + esc(tel) : ''}${a['sz.u.telepules'] ? ' · ' + esc(a['sz.u.telepules']) : ''}</p>
            <div class="na-sec sep">${adat.db} kitöltött mezőt találtam</div>
            <div class="efp-fejek">${Object.entries(fejek).map(([f, n]) => `<span>${esc(f)} <b>${n}</b></span>`).join('')}</div>
            <label class="efp-pipa"><input type="checkbox" id="efpFelul"> Az online füzetben már kitöltött mezőket is írja felül</label>
            ${adat.ajanlottak.length ? `<div class="na-sec sep">Karrier-ajánlások – felvétel a 2 órás füzetbe munkatárs-jelöltként</div>
                ${adat.ajanlottak.map((e, x) => `<label class="efp-pipa"><input type="checkbox" data-efpaj="${x}" checked> <b>${esc(e.name)}</b>${e.phone ? ' · ' + esc(e.phone) : ''}${e.lakhely ? ' · ' + esc(e.lakhely) : ''}</label>`).join('')}` : ''}
        </div>
        <div class="modal-foot"><button class="btn" id="efpMegse">Mégse</button><button class="btn primary" id="efpMent">Beolvasás az ügyfélhez</button></div></div>`;
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id);
    const zar = () => { document.removeEventListener('keydown', esc_); ov.remove(); };
    function esc_(e){ if(e.key === 'Escape') zar(); }
    document.addEventListener('keydown', esc_);
    $('efpMegse').addEventListener('click', zar);
    ov.addEventListener('click', e => { if(e.target === ov) zar(); });
    $('efpMent').addEventListener('click', () => {
        const valasz = $('efpUgyfel').value, felul = $('efpFelul').checked;
        let i = valasz === 'uj' ? -1 : +valasz;
        if(i < 0){
            const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
            registry.push({ name: nev || 'Elemzés ' + new Date().toLocaleDateString('hu-HU'), munkatars: a['sz.tanacsado'] || a.tanacsado || owner.name || '', ajanlo: a.ajanlo || '',
                phone: tel, lakhely: a['sz.u.telepules'] || '', status: 'Új', tp: false, mt: false, elemzes: false, portal: false, tanacsadas: false, ajanlasok: '', details: {}, celok: {},
                ownerUid: owner.uid || '', ownerEmail: owner.email || '', ownerName: owner.name || '', created: new Date().toISOString(), _localKey: localKey });
            i = registry.length - 1;
        }
        const r = registry[i];
        if(!r.elemzofuzet || typeof r.elemzofuzet !== 'object') r.elemzofuzet = { a: {} };
        const ea = r.elemzofuzet.a = r.elemzofuzet.a || {};
        const ures = v => v == null || v === '' || (Array.isArray(v) && !v.length);
        let irt = 0;
        for(const k in a){ if(!felul && !ures(ea[k])) continue; if(JSON.stringify(ea[k]) !== JSON.stringify(a[k])){ ea[k] = a[k]; irt++; } }
        if(!r.elemzofuzet.indult) r.elemzofuzet.indult = new Date().toISOString();
        r.elemzofuzet.frissitve = new Date().toISOString();
        r.elemzofuzet.pdf = { fajl: file.name || '', datum: new Date().toISOString(), mezok: adat.db };
        // az ügyfél alapadatai: csak ami még üres
        r.details = r.details || {};
        const ha = (o, k, v) => { if(v && !String(o[k] || '').trim()) o[k] = v; };
        ha(r, 'phone', tel); ha(r, 'lakhely', a['sz.u.telepules']); ha(r, 'ajanlo', a.ajanlo); ha(r.details, 'foglalkozas', a['sz.u.fogl']);
        const csal = String(a['sz.u.csaladi'] || '').toLowerCase();
        ha(r.details, 'lakas', /özvegy/.test(csal) ? 'Özvegy' : /elvált/.test(csal) ? 'Elvált' : /házas/.test(csal) ? 'Házas' : /élettárs/.test(csal) ? 'Élettársi kapcsolatban él' : /egyedül|hajadon|nőtlen/.test(csal) ? 'Egyedülálló' : '');
        const szulEv = /(19|20)\d{2}/.exec(a['sz.u.szul'] || ''); if(szulEv) ha(r.details, 'eletkor', String(new Date().getFullYear() - +szulEv[0]));
        // karrier-ajánlások → 2 órás füzet (munkatárs-jelölt), ajánlónak az ügyféllel
        let mtDb = 0;
        ov.querySelectorAll('[data-efpaj]:checked').forEach(cb => {
            const e = adat.ajanlottak[+cb.dataset.efpaj];
            if(registry.some(x => x && x.mt && nevK(x.name) === nevK(e.name) && (!telK(e.phone) || !telK(x.phone) || telK(x.phone) === telK(e.phone)))) return;
            const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
            const uj = { name: e.name, munkatars: r.munkatars || owner.name || '', ajanlo: r.name || '', phone: e.phone, lakhely: e.lakhely, status: '', tp: false, mt: true,
                elemzes: false, portal: false, tanacsadas: false, ajanlasok: '', details: { ...e.details }, celok: {}, karrierTp: false,
                toborzas: { minoseg: '', modja: '', megjegyzes: '', hivasok: [], idopontok: [] },
                ownerUid: owner.uid || '', ownerEmail: owner.email || '', ownerName: owner.name || '', created: new Date().toISOString(), _localKey: localKey };
            registry.push(uj); mtDb++;
            if(typeof window.sfAddClient === 'function') window.sfAddClient(regClientPayload(uj)).then(id => { if(!id) return;
                const rec = registry.find(x => x._localKey === localKey); if(rec){ rec.id = id; delete rec._localKey; store.save('sf_registry', registry); persistReg(registry.indexOf(rec)); } }).catch(err => console.warn('Jelölt mentése sikertelen:', err));
        });
        store.save('sf_registry', registry);
        if(r._localKey && !r.id && typeof window.sfAddClient === 'function'){
            const lk = r._localKey;
            window.sfAddClient(regClientPayload(r)).then(id => { if(!id) return; const rec = registry.find(x => x._localKey === lk);
                if(rec){ rec.id = id; delete rec._localKey; store.save('sf_registry', registry); persistReg(registry.indexOf(rec)); } }).catch(err => console.warn('Ügyfél mentése sikertelen:', err));
        } else persistReg(i);
        renderRegistry(); if(typeof refreshMoneyCareer === 'function') refreshMoneyCareer();
        if(mtDb && typeof renderKetorasList === 'function') renderKetorasList();
        zar();
        if(typeof sfToast === 'function') sfToast(`Elemzőfüzet beolvasva – ${r.name}: ${irt} mező${mtDb ? `, ${mtDb} munkatárs-jelölt a 2 órás füzetbe` : ''}.`);
        if(confirm(`${irt} mező került ${r.name} elemzőfüzetébe. Megnyitod az online elemzőfüzetet?`) && typeof efNyit === 'function') efNyit(registry.indexOf(r));
    });
}
// ===== ELEMZŐFÜZET → A HIVATALOS, KITÖLTHETŐ PDF =====
// Nem új PDF-et rajzolunk: a szabványos OVB „Pénzügyi elemzés” űrlap (elemzo/penzugyi-elemzes.pdf) mezőibe
// írjuk be az online füzet adatait, ugyanazzal a megfeleltetéssel, amellyel a beolvasás (efPdfOlvas) dolgozik,
// így a letöltött PDF visszaolvasható, és utána is kitölthető / javítható marad.
const EFP_SABLON = 'elemzo/penzugyi-elemzes.pdf', EFP_BETU = 'fonts/LiberationSans-Bold.ttf';
let efpFontkitP = null;
const efpFontkit = () => window.fontkit ? Promise.resolve(window.fontkit) : (efpFontkitP || (efpFontkitP = new Promise((ok, hiba) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js';
    s.onload = () => ok(window.fontkit); s.onerror = () => { efpFontkitP = null; hiba(new Error('A betűkészlet-kezelő nem töltődött be (nincs internet?).')); }; document.head.appendChild(s); })));
// a füzet kulcsai → { 'Text Field N': szöveg } és a bepipálandó 'Igen N' mezők
function efPdfMezok(r){
    const a = (r.elemzofuzet && r.elemzofuzet.a) || {}, tx = {}, be = new Set(), jegyzet = [];
    const sz = v => Array.isArray(v) ? v.join(', ') : String(v ?? '').trim();
    const t = (n, v) => { v = sz(v); if(v) tx[n] = v; };
    const szamE = v => /^-?[\d\s]+([.,]\d+)?$/.test(sz(v)) ? efTagol(v) : sz(v);   // ezres tagolás, ha szám
    const datum = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(sz(v)); return m ? `${m[1]}.${m[2]}.${m[3]}.` : sz(v); };
    const owner = (typeof window.sfCurrentUser === 'object' && window.sfCurrentUser) || {};
    const tanacsado = a['sz.tanacsado'] || a.tanacsado || r.munkatars || owner.name || '';
    // egyszerű mezők (a beolvasó táblája visszafelé)
    const OSSZEG = /^(cel\.havi_(tol|ig)|ot\.(oner|szukseges|hitel|hitelosszeg|torleszto)|gy\.havi|ny\.(egyeb|munkaber|[up]\.havi)|fe\.osszeg|va\.(egyossz|havi)|kv\..*|lp\.\d\.osszeg)$/;
    for(const n in EFP_TX){ const k = EFP_TX[n]; if(/^va\.rang/.test(k) || k === 'sz.tanacsado' || k === 'sz.datum') continue; t(n, OSSZEG.test(k) ? szamE(a[k]) : a[k]); }
    t(2, a.ugyfel || r.name); t(3, a.ajanlo || r.ajanlo); t(4, tanacsado); t(237, tanacsado);
    t(241, datum(a['sz.datum']) || datum(new Date().toISOString().slice(0, 10)));
    if(!tx[209]) t(209, r.name);
    // több soros szövegek: a mezők szélességéhez tördelve (kb. karakterszámra)
    const tordel = (szoveg, hossz) => { const sorok = []; String(szoveg || '').split(/\n/).forEach(bek => { let s = '';
        bek.split(/\s+/).filter(Boolean).forEach(w => { if(s && (s + ' ' + w).length > hossz){ sorok.push(s); s = w; } else s = s ? s + ' ' + w : w; }); if(s) sorok.push(s); }); return sorok; };
    const tobbSor = (szoveg, mezok, hossz) => { const s = tordel(szoveg, hossz); mezok.forEach((n, i) => { const v = i === mezok.length - 1 ? s.slice(i).join(' ') : s[i]; if(v) tx[n] = v; }); };
    tobbSor(a.tajekoztatas, [5, 6], 110);
    tobbSor(a['ot.alom'], [96, 97, 98], 66);
    // jelölők (egy- és többválasztósak)
    for(const n in EFP_JEL){ const [k, v] = EFP_JEL[n], x = a[k]; if(Array.isArray(x) ? x.includes(v) : sz(x) === v) be.add(+n); }
    if(a['lp.helyszin'] === 'Online'){ be.add(10161); t(189, 'Online'); }
    const helyzet = sz(a['ot.helyzet']);
    if(/^Saját/.test(helyzet)){ be.add(10125); be.add(/terhelt/.test(helyzet) ? 10127 : 10126); }
    t(94, a['ot.alberlet_dij'] ? szamE(a['ot.alberlet_dij']) : helyzet === 'Albérlet' ? a['ot.helyzet_megj'] : '');
    t(95, a['ot.szulo_dij'] ? szamE(a['ot.szulo_dij']) : helyzet === 'Szülőknél' ? a['ot.helyzet_megj'] : '');
    // célok: a pontszám a jelölőkkel, a két kiválasztott cél sorszáma a kép melletti négyzetben
    const kiv = efKivCelok(a);
    for(const n in EFP_CEL_SZAM){ const i = kiv.indexOf(EFP_CEL_SZAM[n]); if(i >= 0) t(n, String(i + 1)); }
    // befektetés: tulajdonságok sorrendje, időtáv „-tól – -ig” párokban
    for(const n in EFP_TX) if(/^va\.rang/.test(EFP_TX[n])) t(n, a[EFP_TX[n]]);
    const tav = (k, x, y) => { const v = sz(a[k]); if(!v) return false; const m = v.match(/\d+(?:[.,]\d+)?/g) || [];
        if(m.length){ t(x, m[0]); if(m[1]) t(y, m[1]); } else t(x, v); return true; };
    [['rovid', 10148, [127, 128], null], ['kozep', 10149, [129, 130], [133, 134]], ['hosszu', 10150, [131, 132], [135, 136]]].forEach(([k, jel, e, rr]) => {
        const v1 = tav(`va.${k}.e`, ...e), v2 = rr ? tav(`va.${k}.r`, ...rr) : false;
        if(v1 || v2 || sz(a[`va.${k}.r`])) be.add(jel);
        if(!rr && sz(a[`va.${k}.r`])) jegyzet.push(`Rövid távú rendszeres megtakarítás: ${sz(a[`va.${k}.r`])}`); });
    // gyermekek: a „Gyermekeink jövője” és a személyes adatok oldalon is
    [[107, 108, 231], [109, 1010, 232], [1011, 1012, 233], [1013, 1014, 234]].forEach(([nv, szu, sze], i) => { t(nv, a[`gy.${i + 1}.nev`]); t(szu, datum(a[`gy.${i + 1}.szul`])); t(sze, a[`gy.${i + 1}.nev`]); });
    // banki, biztosítói kapcsolatok: a beolvasó előtagjait („Biz. össz.: ”) leválasztjuk, mert a füzetben előre nyomtatva vannak
    const sor = k => { const v = {}; ['szerzodo', 'tarsasag', 'dij', 'evf', 'info', 'megj', 'kezdet', 'lejarat', 'cel', 'osszeg', 'idotav', 'tulaj', 'tartozas', 'torl', 'kamat'].forEach(o => { const x = sz(a[`${k}.${o}`]); if(x) v[o] = x; }); return v; };
    const regexEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for(const [k, jel, oszl] of EFP_TABLA){
        const v = sor(k);
        if(k === 'kb.kgfb'){ const c = sor('kb.casco'); for(const o in c) v[o] = v[o] ? `${v[o]} / ${c[o]}` : c[o]; if(a['kb.casco.van']) v._van = 1; }
        if(!a[`${k}.van`] && !v._van && !Object.keys(v).filter(o => o !== '_van').length) continue;
        t(jel, 'X');
        const marad = { ...v };
        oszl.filter(([, , elo]) => elo).forEach(([o, n, elo, uto]) => { if(!marad[o]) return;
            const m = new RegExp(regexEsc(elo.trim()) + '\\s*([^,]*?)' + (uto ? regexEsc(uto.trim()) : '') + '\\s*(?:,|$)').exec(marad[o]);
            if(m){ t(n, m[1].trim()); marad[o] = (marad[o].slice(0, m.index) + marad[o].slice(m.index + m[0].length)).replace(/^[\s,]+|[\s,]+$/g, ''); } });
        oszl.forEach(([o, n, elo]) => { if(!marad[o]) return;
            const sima = oszl.filter(x => x[0] === o && !x[2]).pop(), utolso = oszl.filter(x => x[0] === o).pop();
            if(!elo || (!sima && n === utolso[1])){ t(n, tx[n] ? `${tx[n]}, ${marad[o]}` : (/^(dij|osszeg|tartozas|torl)$/.test(o) ? szamE(marad[o]) : marad[o])); marad[o] = ''; } });
    }
    // amit a rövidített füzet táblázata nem tartalmaz, a Feljegyzések oldalra kerül
    const nevek = { 'kb.kritikus': 'Kritikus betegségek biztosítása', 'kb.felelos': 'Felelősségbiztosítás', 'kb.jogvedelem': 'Jogvédelem', 'kb.tarsashaz': 'Épület / társasház biztosítás', 'kb.ingosag': 'Ingóság biztosítás',
        'mt.onkentes': 'Önkéntes nyugdíjpénztár', 'mt.nyesz': 'Nyugdíj-előtakarékossági számla', 'mt.egeszsegp': 'Egészségpénztár', 'mt.onseg': 'Önsegélyező pénztár',
        'bf.tbsz': 'Tartós befektetési számla', 'bf.ertekpapir': 'Értékpapírszámla / befektetési alap', 'fsz.fsz2': 'Folyószámla 2.', 'fsz.fsz3': 'Folyószámla 3.', 'hit.h3': '3. hitel', 'hit.h4': '4. hitel / személyi kölcsön' };
    for(const k in nevek){ const v = sor(k); const r2 = Object.entries(v).map(([o, x]) => x).join(', '); if(a[`${k}.van`] || r2) jegyzet.push(`${nevek[k]}: ${r2 || 'van'}`); }
    // költségvetés: összesítők, a hitel részletei, mérleg eFt-ban
    const bev = p => ['netto', 'egyeb', 'csaladi'].reduce((s, k) => s + efSzam(a[`kv.${p}.${k}`]), 0);
    const kiad = EF_KIADASOK.reduce((s, _, i) => s + efSzam(a['kv.k' + i]), 0), bevO = bev('u') + bev('p');
    if(bev('u')) t(147, efFt(bev('u'))); if(bev('p')) t(148, efFt(bev('p'))); if(kiad) t(178, efFt(kiad));
    const eFt = n => efFt(Math.round(n / 1000));
    if(bevO) t(179, eFt(bevO)); if(kiad) t(180, eFt(kiad)); if(bevO || kiad) t(181, eFt(bevO - kiad));
    const hitel = sz(a['kv.hitelek']), hitM = [[177, 'Aktuális egyenleg'], [176, 'Futamidő kezdete'], [175, 'Vége'], [173, 'Típusa'], [174, 'Havi törlesztő']];
    let hitTalalt = false;
    hitM.forEach(([n, c]) => { const m = new RegExp(c + ':\\s*([^,]+)').exec(hitel); if(m){ t(n, m[1].trim()); hitTalalt = true; } });
    if(hitel && !hitTalalt) jegyzet.push('Hitelek részletei: ' + hitel);
    // következő lépések
    t(188, a['lp.resztvevo'] || (a['lp.ki'] === 'Egyedül' ? 'Egyedül' : ''));
    const ido = []; EF_SAVOK.forEach((sv, si) => EF_NAPOK.forEach((nap, ni) => { if(a[`lp.ido.${ni}.${si}`]) ido.push(`${nap} ${sv}`); }));
    t(190, a['lp.datum'] ? efTaSzoveg(a) : ido.join(', '));
    // karrier / tanácsadó ajánlás: az első két személy
    let ajVan = false;
    [[193, 195, 197, 199, 203, 201, 205], [194, 196, 198, 200, 204, 202, 206]].forEach(([nev, tel, miert, , fogl, , megj], i) => { const n = i + 1, g = k => sz(a[`aj.${n}.${k}`]);
        if(!g('nev') && !g('tel')) return; ajVan = true;
        t(nev, [g('nev'), g('kor') && g('kor') + ' év'].filter(Boolean).join(' / ')); t(tel, [g('telepules'), g('tel')].filter(Boolean).join(' / '));
        t(miert, g('miert')); t(fogl, g('fogl')); t(megj, [g('elerheto') && 'Elérhető: ' + g('elerheto'), g('megj')].filter(Boolean).join(' · ')); });
    if(ajVan){ t(207, datum(new Date().toISOString().slice(0, 10))); t(208, a['sz.u.nev'] || r.name); }
    [3, 4, 5, 6].forEach(n => { const g = k => sz(a[`aj.${n}.${k}`]); if(g('nev') || g('tel')) jegyzet.push(`Ajánlott (${n}.): ` + [g('nev'), g('kor') && g('kor') + ' év', g('telepules'), g('tel'), g('fogl'), g('miert'), g('megj')].filter(Boolean).join(', ')); });
    // Feljegyzések oldal: a füzet jegyzete, utána a máshová nem férő adatok
    tobbSor([sz(a.jegyzet), ...jegyzet].filter(Boolean).join('\n'), Array.from({ length: 16 }, (_, i) => 260 + i), 120);
    return { tx, be };
}
async function efPdfKitolt(i){
    const r = registry[i]; if(!r) return;
    const gomb = document.querySelector('.ef [data-efpdf]'), felirat = gomb && gomb.textContent;
    if(gomb){ gomb.disabled = true; gomb.textContent = 'PDF készül…'; }
    try {
        const [PDFLib, fontkit, sablon, betu] = await Promise.all([tvPdfLib(), efpFontkit(),
            fetch(EFP_SABLON).then(x => { if(!x.ok) throw new Error('A PDF-sablon nem érhető el.'); return x.arrayBuffer(); }),
            fetch(EFP_BETU).then(x => { if(!x.ok) throw new Error('A betűkészlet nem érhető el.'); return x.arrayBuffer(); })]);
        const doc = await PDFLib.PDFDocument.load(sablon); doc.registerFontkit(fontkit);
        const font = await doc.embedFont(betu, { subset: true });
        const form = doc.getForm(), { tx, be } = efPdfMezok(r);
        let db = 0;
        for(const n in tx){
            let f; try { f = form.getTextField('Text Field ' + n); } catch(e){ continue; }
            const v = tx[n].replace(/\s+/g, ' '), w = f.acroField.getWidgets()[0], sz = w ? w.getRectangle().width - 4 : 100;
            // a füzet kerete: keretszín nélkül nincs keret (a pdf-lib különben feketét rajzolna), a jelölőnégyzet-mezők vékony kerete megmarad
            f.acroField.getWidgets().forEach(wd => { const bc = wd.getAppearanceCharacteristics()?.getBorderColor(), bs = wd.getOrCreateBorderStyle();
                bs.setWidth(bc && bc.length ? Math.max(0.5, bs.getWidth() || 0) : 0); });
            if(sz < 14) f.setAlignment(PDFLib.TextAlignment.Center);
            f.setText(v); f.setFontSize(Math.max(5, Math.min(8, sz / Math.max(1, font.widthOfTextAtSize(v, 1))))); db++;
        }
        for(const n of be){ try { form.getCheckBox('Igen ' + n).check(); db++; } catch(e){} }
        form.updateFieldAppearances(font);
        doc.setTitle('Pénzügyi elemzés – ' + (r.name || ''));
        const blob = new Blob([await doc.save()], { type: 'application/pdf' }), url = URL.createObjectURL(blob);
        const l = document.createElement('a'); l.href = url; l.download = `Pénzügyi elemzés – ${(r.name || 'ügyfél').replace(/[\\/:*?"<>|]/g, '')}.pdf`;
        document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        if(typeof sfToast === 'function') sfToast(`Elemzőfüzet PDF kész – ${db} mező kitöltve.`);
    } catch(e){ alert('A PDF-et nem sikerült elkészíteni: ' + (e && e.message || e)); }
    finally { if(gomb){ gomb.disabled = false; gomb.textContent = felirat; } }
}
// Feltöltéskor először megkérdezzük: ajánlólap vagy elemzőfüzet?
function regPdfTipusKerdes(kesz){
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal na-modal efp-valaszt" role="dialog" aria-modal="true"><div class="modal-head">Mit töltesz fel?</div>
        <div class="modal-body"><div class="efp-gombok">
            <button type="button" data-efpt="ajanlo"><b>Ajánlólap</b><span>Ajánlott személyek – új ügyfelek a füzetbe (PDF vagy fotó)</span></button>
            <button type="button" data-efpt="elemzo"><b>Elemzőfüzet</b><span>Kitöltött „Pénzügyi elemzés” PDF – az ügyfél online elemzőfüzetébe</span></button>
        </div></div><div class="modal-foot"><button class="btn" data-efpt="">Mégse</button></div></div>`;
    document.body.appendChild(ov);
    const vege = t => { document.removeEventListener('keydown', k); ov.remove(); if(t) kesz(t); };
    function k(e){ if(e.key === 'Escape') vege(''); }
    document.addEventListener('keydown', k);
    ov.addEventListener('click', e => { if(e.target === ov) return vege(''); const b = e.target.closest('[data-efpt]'); if(b) vege(b.dataset.efpt); });
}
function regFajlFeldolgoz(f, mod, tipus){
    if(tipus === 'elemzo'){
        if(regKepE(f)){ alert('Az elemzőfüzetet a kitöltött PDF-ből tudom beolvasni (képből nem).'); return; }
        efPdfImport(f);
    } else regPdfImport(f, mod);
}
// Ráhúzás a 10 perces füzet oldalára + a „PDF-ből” gomb
(function(){ for(const [lapId, mod] of [['page-ugyfelek', ''], ['page-ketoras', 'mt']]){
    const lap = document.getElementById(lapId); if(!lap) continue;
    const pdfOf = dt => [...((dt && dt.files) || [])].find(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name) || regKepE(f));
    const vanFajl = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    let mely = 0;
    lap.addEventListener('dragenter', e => { if(!vanFajl(e)) return; e.preventDefault(); mely++; lap.classList.add('rpi-drop'); });
    lap.addEventListener('dragover', e => { if(!vanFajl(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    lap.addEventListener('dragleave', e => { if(!vanFajl(e)) return; if(--mely <= 0){ mely = 0; lap.classList.remove('rpi-drop'); } });
    lap.addEventListener('drop', e => {
        if(!vanFajl(e)) return;
        e.preventDefault(); mely = 0; lap.classList.remove('rpi-drop');
        const f = pdfOf(e.dataTransfer);
        if(f) regPdfTipusKerdes(t => regFajlFeldolgoz(f, mod, t)); else alert('Ide PDF-et vagy képet húzz (ajánlólapot vagy elemzőfüzetet).');
    });
    }
    // Delegálva: az eszköztár újrarajzolódhat, a gomb és a fájlmező akkor is működjön.
    // a gomb előbb megkérdezi, mi lesz feltöltve, és csak utána nyitja a fájlválasztót
    let tipus = 'ajanlo';
    document.addEventListener('click', e => { const b = e.target.closest('#regPdfBtn, #ketPdfBtn'); if(!b) return;
        regPdfTipusKerdes(t => { tipus = t; const inp = document.getElementById(b.id === 'ketPdfBtn' ? 'ketPdfInp' : 'regPdfInp');
            if(inp){ if(inp.dataset.accept == null) inp.dataset.accept = inp.accept;
                inp.accept = t === 'elemzo' ? 'application/pdf,.pdf' : inp.dataset.accept; inp.click(); } }); });
    document.addEventListener('change', e => {
        const inp = e.target; if(!inp || (inp.id !== 'regPdfInp' && inp.id !== 'ketPdfInp')) return;
        const f = inp.files && inp.files[0]; inp.value = ''; if(f) regFajlFeldolgoz(f, inp.id === 'ketPdfInp' ? 'mt' : '', tipus);
    });
})();

// ===== 2 ÓRÁS FÜZET (munkatárs-toborzás) =====
// Ugyanabból a `registry` tömbből dolgozik, mint a 10 perces füzet – egy kapcsolat
// egyszerre lehet ügyfél-jelölt (tp) és munkatárs-jelölt (mt) is, egy adatbázisban.
// a frissen felvitt jelöltek elöl (mint a 10 percesben): létrehozás szerint csökkenő, a régi (dátum nélküli) sorok a végén
// ===== 2 órás füzet: tervezett INFO (melyik INFO-ra hozza) – a 10 perces „Tervezett hónap” mintájára =====
// tob.infoTerv = 'ÉÉÉÉ-HH-NN' (az admin által megadott INFO időpontok közül)
const KET_NAP = ['V', 'H', 'K', 'Sze', 'Cs', 'P', 'Szo'];
const ketInfoOk = v => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ketMaYmd = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function ketInfoNev(v, rovid){
    if(!ketInfoOk(v)) return '';
    const d = new Date(v + 'T12:00:00'), ev = d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '. ' : '';
    return `${ev}${REG_HO_ROV[d.getMonth()]} ${d.getDate()}.${rovid ? '' : ' (' + KET_NAP[d.getDay()] + ')'}`;
}
function ketInfoDatumok(){
    return [...new Set((window.sfInfoDatumok || []).map(x => String(x).slice(0, 10)).filter(ketInfoOk))].sort();
}
function ketInfoOpts(v){
    const ma = ketMaYmd(), l = ketInfoDatumok().filter(d => d >= ma);
    if(ketInfoOk(v) && !l.includes(v)) l.unshift(v);
    return `<option value=""${v ? '' : ' selected'}>—</option>` + l.map(k => `<option value="${k}"${k === v ? ' selected' : ''}>${ketInfoNev(k)}</option>`).join('');
}
function ketInfoBadge(r){
    const v = r && r.toborzas && r.toborzas.infoTerv; if(!ketInfoOk(v)) return '';
    const ma = ketMaYmd(), kov = ketInfoDatumok().find(d => d >= ma);
    const cls = v < ma ? 'mult' : v === kov ? 'most' : '';
    return `<span class="reg-terv-badge ${cls}" title="Tervezett INFO: ${esc(ketInfoNev(v))}">${sfIkon('csoport')}INFO ${esc(ketInfoNev(v, true))}</span>`;
}
function ketInfoTervHtml(r){
    const v = (r.toborzas || {}).infoTerv || '';
    return `<div class="rd-terv${v ? ' van' : ''}">
            <span class="rd-terv-ik">${RD_TARGET_IC}</span>
            <label><b>Tervezett INFO</b><span>${v ? 'Erre az INFO-ra hozza' : (ketInfoDatumok().some(d => d >= ketMaYmd()) ? 'Válaszd ki, melyik INFO-ra hozza' : 'Még nincs következő INFO időpont megadva')}</span></label>
            <select data-tobinfo aria-label="Tervezett INFO">${ketInfoOpts(v)}</select>
        </div>`;
}
// szűrő a lista fölött: INFO-nként, darabszámmal + „Nincs tervezve”
let ketInfoSzuro = '';
function ketInfoChipsRajz(){
    const host = document.getElementById('ketInfoChips'); if(!host) return;
    const db = new Map(); let nincs = 0;
    registry.forEach(r => { if(!r.mt || ['Archív', 'Belépett', 'Elutasítva'].includes(ketStatus(r))) return; const v = (r.toborzas || {}).infoTerv;
        if(ketInfoOk(v)) db.set(v, (db.get(v) || 0) + 1); else nincs++; });
    if(ketInfoSzuro && ketInfoSzuro !== 'nincs' && !db.has(ketInfoSzuro)) ketInfoSzuro = '';
    if(!db.size){ host.hidden = true; host.innerHTML = ''; ketInfoSzuro = ''; return; }
    const ma = ketMaYmd(), kov = ketInfoDatumok().find(d => d >= ma);
    host.hidden = false;
    host.innerHTML = `<span class="ket-info-c">INFO</span>` + [...db.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([v, n]) =>
        `<button type="button" class="fbtn${ketInfoSzuro === v ? ' on' : ''}${v === kov ? ' reg-fho-most' : ''}" data-ketinfoszur="${v}">${esc(ketInfoNev(v))} <span class="fdb">${n}</span></button>`).join('')
        + `<button type="button" class="fbtn${ketInfoSzuro === 'nincs' ? ' on' : ''}" data-ketinfoszur="nincs">Nincs tervezve <span class="fdb">${nincs}</span></button>`;
}
document.addEventListener('click', e => {
    const b = e.target.closest('[data-ketinfoszur]'); if(!b) return;
    ketInfoSzuro = ketInfoSzuro === b.dataset.ketinfoszur ? '' : b.dataset.ketinfoszur; renderKetorasList();
});
const ketInfoIlleszkedik = r => !ketInfoSzuro || (ketInfoSzuro === 'nincs' ? !ketInfoOk((r.toborzas || {}).infoTerv) : (r.toborzas || {}).infoTerv === ketInfoSzuro);
function ketorasCandidates(){ return registry.map((r,i)=>({r,i})).filter(({r})=>r.mt && (ketShowArchived || ketStatus(r) !== 'Archív') && ketInfoIlleszkedik(r))
    .sort((a, b) => String(b.r.created || '').localeCompare(String(a.r.created || '')) || b.i - a.i); }
function ketorasQualityLabel(q){ return q==='A'?'Vezető':(q==='B'?'Munkatárs':(q==='C'?'Ügyfél':'')); }
let ketorasExpandedIdx = null;   // a helyben kinyitott (accordion) jelölt sor indexe
const tobLogRows = (arr, kind) => (arr||[]).map((row,ri)=>`<tr>
    <td><input data-tobrow="${kind}" data-tobri="${ri}" data-tobf="datum" value="${esc(row.datum)}" placeholder="dátum"></td>
    <td><input data-tobrow="${kind}" data-tobri="${ri}" data-tobf="nap" value="${esc(row.nap)}" placeholder="nap"></td>
    <td><input data-tobrow="${kind}" data-tobri="${ri}" data-tobf="ido" value="${esc(row.ido)}" placeholder="idő"></td>
    <td><input data-tobrow="${kind}" data-tobri="${ri}" data-tobf="feljegyzes" value="${esc(row.feljegyzes)}" placeholder="feljegyzés"></td>
    <td><button class="row-del" data-tobdel="${kind}:${ri}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button></td>
</tr>`).join('');
// A toborzási adatlap mezőcsoportjai – a kártyás nézet fülei és a szekciós
// adatlap (oldalpanel, kétpaneles nézet) is ezekből épül fel.
function ketAdatokFields(r, tob, nyit){
    r.details = r.details || {};
    const sel = (attr, key, val, label, opts) => `<div class="rd-field"><label>${label} <i class="rd-pt" title="Beleszámít a ratingbe">★</i></label><select ${attr}="${key}"><option value=""${val?'':' selected'}>—</option>${(val && !opts.some(o => o[0] === val)) ? `<option selected>${esc(val)}</option>` : ''}${opts.map(o => `<option value="${esc(o[0])}"${val===o[0]?' selected':''}>${esc(o[0])}</option>`).join('')}</select></div>`;
    const vanReszlet = !!(tob.infoTerv || r.lakhely || tob.minoseg || tob.modja || tob.megjegyzes || tob.munka || tob.motivacio || tob.fellepes || r.details.eletkor || r.details.kapcsolat);
    return `<div class="rd-sec">Elérhetőség</div>
        <div class="rd-grid">
            <div class="rd-field"><label>Név</label><input data-tobname value="${esc(r.name)}"></div>
            <div class="rd-field"><label>Telefonszám</label><input data-tobphone value="${esc(r.phone)}" inputmode="tel"></div>
            <div class="rd-field"><label>Ajánló személy</label><input data-tobajanlo value="${esc(r.ajanlo)}"></div>
        </div>
        <div class="rd-sec">Hol tart a folyamat</div>
        <div class="tob-status-picker">${KET_PIPE_COLS.map(c =>
            `<button type="button" class="tob-status-btn${(tob.status||'')===c.key?' on':''}" data-tobstatus="${esc(c.key)}" style="--sc:${c.color};">${esc(c.nev)}</button>`).join('')}</div>
        <details class="rd-reszl" data-rdreszl="${esc(rdReszlKulcs(r))}"${nyit || rdReszlNyitva(r, vanReszlet) ? ' open' : ''}><summary>Részletek <small>tervezett INFO, rating, település, kapcsolat minősége, megjegyzés</small></summary>
        ${ketInfoTervHtml(r)}
        ${rdRatingDoboz(r, ketRating(r), 'Rating – mennyire jó munkatárs-jelölt')}
        <div class="rd-grid ket-rating-mezok">
            <div class="rd-field"><label>Életkor <i class="rd-pt" title="Beleszámít a ratingbe">★</i></label>${rdKorSelect('data-tobd', r.details.eletkor)}</div>
            ${sel('data-tobd', 'kapcsolat', r.details.kapcsolat || '', 'Mennyire közeli', RD_KAPCSOLAT_OPTS)}
            ${sel('data-tobm', 'munka', tob.munka || '', 'Munkahelyzet', KET_MUNKA_OPTS)}
            ${sel('data-tobm', 'motivacio', tob.motivacio || '', 'Motiváció', KET_MOTIV_OPTS)}
            ${sel('data-tobm', 'fellepes', tob.fellepes || '', 'Kommunikáció / fellépés', KET_FELLEP_OPTS)}
        </div>
        <div class="rd-grid"><div class="rd-field"><label>Település</label><input data-toblakhely value="${esc(r.lakhely)}"></div></div>
        <div class="rd-sec">Kapcsolat minősége</div>
        <div class="tob-quality-picker">
            <label><input type="radio" name="tobq" value="A" ${tob.minoseg==='A'?'checked':''}><span>A – Vezető</span></label>
            <label><input type="radio" name="tobq" value="B" ${tob.minoseg==='B'?'checked':''}><span>B – Munkatárs</span></label>
            <label><input type="radio" name="tobq" value="C" ${tob.minoseg==='C'?'checked':''}><span>C – Ügyfél</span></label>
        </div>
        <div class="rd-field" style="margin-top:10px;"><label>Kapcsolat létrehozásának módja</label><input data-tobmodja value="${esc(tob.modja)}"></div>
        <div class="rd-field"><label>Megjegyzés</label><textarea data-tobmegj rows="2">${esc(tob.megjegyzes)}</textarea></div></details>`;
}
function ketLogFields(tob, kind){
    const isCall = kind === 'hivasok';
    return `<table class="tob-log-table"><thead><tr><th>Dátum</th><th>Nap</th><th>Idő</th><th>Feljegyzés</th><th></th></tr></thead>
            <tbody id="${isCall?'tobHivasok':'tobIdopontok'}">${tobLogRows(tob[kind], kind)}</tbody></table>
        <button class="add-row tob-log-add" id="${isCall?'tobAddHivas':'tobAddIdopont'}">${isCall?'+ Hívási kísérlet':'+ Időpont'}</button>`;
}
function ketorasDetailHtml(i){
    const r = registry[i];
    const tob = r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
    return `<div class="ket-detail" data-tobdetail="${i}">
        ${ketAdatokFields(r, tob)}
        <div class="rd-sec">Telefonálási kísérletek</div>
        ${ketLogFields(tob, 'hivasok')}
        <div class="rd-sec">Időpontegyeztetés</div>
        ${ketLogFields(tob, 'idopontok')}
        <div class="modal-foot">
            <button class="btn" id="tobDelete" style="color:#b42318;margin-right:auto;">Törlés</button>
            <button class="btn" id="tobUnflag">← Vissza a 10 perces füzetbe</button>
            <button class="btn primary" id="tobClose">Kész</button>
        </div>
    </div>`;
}
// Nézetmód a 2 órás füzetben: 'lista' (eredeti), 'pipeline', 'adatlap'.
let ketorasView = store.load('sf_ketview', 'lista');
if(ketorasView !== 'lista' && ketorasView !== 'pipeline'){ ketorasView = 'lista'; store.save('sf_ketview', ketorasView); }
// A felvételi folyamat állomásai. A pipeline ezek szerint rendez – a kapcsolat
// minősége (A/B/C) ettől független jelzés, az a kártyán címkeként marad.
// A tárolt érték (key) változatlan, a megjelenő név (nev) és a csoport (csop) a 10 perces füzet mintájára:
// Folyamatban → Lezárt (Belépett / Elutasítva) → Archív (alapból rejtve, a „Archív” kapcsolóval előhozható).
const KET_PIPE_COLS = [
    { key:'',                    nev:'Új',                       label:'Új',                csop:'Folyamatban', color:'#94a3b8', sel:'gray'   },
    { key:'Kontaktus',           nev:'Kapcsolatfelvételre vár',  label:'Kapcsolatfelv.',    csop:'Folyamatban', color:'#16a34a', sel:'green'  },
    { key:'Felvételi egyeztetve',nev:'Felvételi egyeztetve',     label:'Egyeztetve',        csop:'Folyamatban', color:'#2563eb', sel:'blue'   },
    { key:'Felvételi 1',         nev:'Felvételi 1',              label:'Felvételi 1',       csop:'Folyamatban', color:'#d97706', sel:'amber'  },
    { key:'Felvételi 2',         nev:'Felvételi 2',              label:'Felvételi 2',       csop:'Folyamatban', color:'#b45309', sel:'amber'  },
    { key:'INFO',                nev:'INFO',                     label:'INFO',              csop:'Folyamatban', color:'#7c3aed', sel:'purple' },
    { key:'Belépett',            nev:'Belépett',                 label:'Belépett',          csop:'Lezárt',      color:'#0d9488', sel:'teal'   },
    { key:'Elutasítva',          nev:'Elutasítva',               label:'Elutasítva',        csop:'Lezárt',      color:'#dc2626', sel:'red'    },
    { key:'Archív',              nev:'Archív',                   label:'Archív',            csop:'Archív',      color:'#64748b', sel:'slate'  },
];
const ketNev = k => (KET_PIPE_COLS.find(c => c.key === k) || {}).nev || k || 'Új';
let ketShowArchived = false;
function ketStatus(r){
    const q = (r.toborzas && r.toborzas.status) || '';
    return KET_PIPE_COLS.some(c => c.key === q) ? q : '';
}
function ketMinoseg(r){
    const q = (r.toborzas && r.toborzas.minoseg) || '';
    return ['A','B','C'].includes(q) ? q : '';
}
function ketStatusSelect(i, val){
    const col = KET_PIPE_COLS.find(c => c.key === val);
    const cls = (col && val) ? ' status-'+col.sel : '';
    const opts = ['Folyamatban', 'Lezárt', 'Archív'].map(g => `<optgroup label="${g}">` + KET_PIPE_COLS.filter(c => c.csop === g).map(c =>
        `<option value="${esc(c.key)}"${val===c.key?' selected':''}>${esc(c.nev)}</option>`).join('') + '</optgroup>').join('');
    return `<select class="status-sel${cls}" data-ketstatus="${i}">${opts}</select>`;
}
function ketLastCallTxt(r){
    const tob = r.toborzas || {};
    const last = (tob.hivasok && tob.hivasok.length) ? tob.hivasok[tob.hivasok.length-1] : null;
    return last ? `Utolsó hívás: ${last.datum || 'dátum nélkül'}` : 'Még nincs hívási kísérlet';
}
// Melyik nézet aktív – a lista/pipeline konténerek ki-be kapcsolása.
function renderKetorasList(){
    if(window.sfKetArchFel) window.sfKetArchFel();
    ketInfoChipsRajz();
    const list = ketorasCandidates();
    const card = document.getElementById('ketorasListCard');
    const pipe = document.getElementById('ketorasPipeline');
    if(card) card.hidden = ketorasView !== 'lista';
    if(pipe) pipe.hidden = ketorasView !== 'pipeline';
    const tog = document.getElementById('ketorasViewTog');
    if(tog) tog.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.view === ketorasView));
    if(ketorasView === 'pipeline') renderKetorasPipeline(list);
    else renderKetorasRows(list);
    ketAdlRajz();
}
function renderKetorasPipeline(list){
    const host = document.getElementById('ketorasPipeline');
    if(!host) return;
    const buckets = {}; KET_PIPE_COLS.forEach(c => buckets[c.key] = []);
    list.forEach(o => buckets[ketStatus(o.r)].push(o));
    const board = KET_PIPE_COLS.filter(c => c.key !== 'Archív' || ketShowArchived).map(c => `<div class="pipe-col" data-ketcol="${esc(c.key)}">
        <div class="pipe-head"><span class="pipe-dot" style="background:${c.color};"></span><span class="nm">${esc(c.label)}</span><span class="n">${buckets[c.key].length}</span></div>
        <div class="pipe-cards">${buckets[c.key].map(({r,i}) => {
            const hasName = !!(r.name && r.name.trim());
            const ac = hasName ? avatarColor(r.name) : null;
            return `<div class="pipe-card${i===ketorasExpandedIdx?' sel':''}" draggable="true" data-ketpipe="${i}">
                <div class="pipe-top">
                    <span class="reg-avatar${hasName?'':' empty'}"${ac?` style="background:${ac.bg};color:${ac.fg};"`:''}>${hasName?esc(regInitials(r.name)):'?'}</span>
                    <div style="min-width:0;">
                        <div class="pipe-nm${hasName?'':' empty'}">${hasName?esc(r.name):'Nincs név megadva'}</div>
                        ${r.ajanlo?`<div class="pipe-sub">Ajánló: ${esc(r.ajanlo)}</div>`:''}
                    </div>
                </div>
                <div class="pipe-meta">
                    ${r.phone?`<div>${PIPE_IC.phone}${esc(r.phone)}</div>`:''}
                    <div>${PIPE_IC.clock}${esc(ketLastCallTxt(r))}</div>
                </div>
                <div class="pipe-foot">
                    <span class="pipe-chip${r.karrierTp?' tp':''}">TP</span>
                    ${ketMinoseg(r) ? `<span class="pipe-chip on" title="Kapcsolat minősége: ${esc(ketorasQualityLabel(ketMinoseg(r)))}">${esc(ketMinoseg(r))}</span>` : ''}
                    ${ketInfoBadge(r)}
                </div>
            </div>`;
        }).join('') || '<div class="pipe-empty">Húzz ide kártyát</div>'}</div>
    </div>`).join('');
    host.innerHTML = `<div class="pipe-board">${board}</div>`;
}
// Melyik fül aktív a 2 órás kártyás adatlapján.
let ketDetailTab = 'adatok';
// A minőség sorszinten is állítható – ugyanaz a "pill", mint a 10 percesnél.
function ketQualitySelect(i, val){
    const cls = val ? ' status-'+(val==='A'?'green':(val==='B'?'blue':'amber')) : '';
    const opts = [['','Nincs besorolva'],['A','A – Vezető'],['B','B – Munkatárs'],['C','C – Ügyfél']]
        .map(([v,l]) => `<option value="${v}"${val===v?' selected':''}>${l}</option>`).join('');
    return `<select class="status-sel${cls}" data-ketq="${i}">${opts}</select>`;
}
function renderKetorasRows(list){
    const el = document.getElementById('ketorasList');
    if(!el) return;
    if(!list.length){
        el.innerHTML = `<div class="ket-empty">Még nincs munkatárs-jelölt. Adj hozzá egyet a „+ Új jelölt” gombbal, vagy jelölj meg egy meglévő kapcsolatot a fenti keresővel.${cliEmptyWhy()?`<div style="margin-top:8px;font-size:11.5px;">${cliEmptyWhy()}</div>`:''}</div>`;
        return;
    }
    const head = `<div class="rc-head kc-head">
        <div>Jelölt</div><div>Telefonszám</div><div>Ajánló személy</div><div class="c">TP</div>
        <div>Utolsó hívás</div><div>Státusz</div><div>Minőség</div><div class="c">Rating</div><div></div>
    </div>`;
    const rowHtml = ({r,i})=>{
        const hasName = !!(r.name && r.name.trim());
        const tob = r.toborzas || {};
        const sel = i === ketorasExpandedIdx, open = sel && !adlTablaPanel();
        const ac = hasName ? avatarColor(r.name) : null;
        const lastCall = (tob.hivasok && tob.hivasok.length) ? tob.hivasok[tob.hivasok.length-1] : null;
        const sc = (KET_PIPE_COLS.find(c => c.key === ketStatus(r)) || {}).color || '#cbd5e1';
        return `<div class="rc${open?' open':''}${sel && !open?' sel':''}" data-ketopen="${i}" style="--sc:${sc}">
            <div class="rc-line kc-line">
                <div class="reg-person">
                    <span class="reg-avatar${hasName?'':' empty'}"${ac?` style="background:${ac.bg};color:${ac.fg};"`:''}>${hasName?esc(regInitials(r.name)):'?'}</span>
                    <div class="reg-person-meta">
                        <div class="ket-name${hasName?'':' empty'}${cliHasUnread(r)?' unread':''}">${cliDot(r)}${hasName?esc(r.name):'Nincs név megadva'}</div>
                        <div class="ket-sub">${esc(tob.modja||'nincs megadva, hogyan ismeri')}</div>
                        ${ketInfoOk(tob.infoTerv) ? `<div class="reg-terv-sor">${ketInfoBadge(r)}</div>` : ''}
                    </div>
                </div>
                <div class="rc-mezo" data-oszl="tel"><small>Telefon</small><div class="kc-txt">${esc(r.phone||'—')}</div></div>
                <div class="rc-mezo" data-oszl="ajanlo"><small>Ajánló</small><div class="kc-txt">${esc(r.ajanlo||'—')}</div></div>
                <div class="rc-mezo c" data-oszl="tp"><small>TP</small><div class="flaggroup" title="Felhívandó – bekerül a Saját Karrierem listába">${flagChip(i,'karrierTp','TP',r.karrierTp)}</div></div>
                <div class="rc-mezo" data-oszl="hivas"><small>Utolsó hívás</small><div class="kc-txt">${lastCall ? esc(lastCall.datum || 'dátum nélkül') : '<span class="kc-muted">még nem hívta</span>'}</div></div>
                <div class="rc-mezo" data-oszl="stat"><small>Státusz</small>${ketStatusSelect(i, tob.status||'')}</div>
                <div class="rc-mezo" data-oszl="min"><small>Minőség</small>${ketQualitySelect(i, tob.minoseg||'')}</div>
                <div class="c kc-rating" data-oszl="rating">${regRatingHtml(r, ketRating(r))}</div>
                <div class="reg-actions"><span class="reg-chev">${RC_CHEV_IC}</span></div>
            </div>
            ${open ? ketCardDetailHtml(i) : ''}</div>`;
    };
    const keyOf = ketGroupBy === 'status'  ? (r => ketNev(ketStatus(r)))
                : ketGroupBy === 'minoseg' ? (r => ketMinoseg(r))
                : ketGroupBy === 'kezelo'  ? (r => r.ownerName || '') : null;
    const order = ketGroupBy === 'status' ? KET_PIPE_COLS.map(c => c.nev)
                : ketGroupBy === 'minoseg' ? ['A','B','C'] : [];
    const rows = keyOf
        ? groupedRows(list, keyOf, order, ketGroupClosed, ketGroupBy, rowHtml)
        : list.map(rowHtml).join('');
    el.innerHTML = head + `<div class="rc-body">${rows}</div>`;
    oszlAlkalmaz('ket');
}
// A rating-mezők gépelése közben csak a rating-doboz és a sor köre frissül (a fókusz marad).
function ketRatingFrissit(i){
    const r = registry[i]; if(!r) return;
    const x = ketRating(r);
    document.querySelectorAll('#ketorasViews [data-tobdetail] .rd-rating').forEach(el => { el.outerHTML = rdRatingDoboz(r, x, 'Rating – mennyire jó munkatárs-jelölt'); });
    document.querySelectorAll('#ketorasViews [data-tobdetail] .rcm-rat').forEach(el => { el.outerHTML = rcmRatHtml(x, 'Jó munkatárs-jelölt?', 'data-kettab'); });
    const c = document.querySelector(`#ketorasList [data-ketopen="${i}"] .kc-rating`); if(c) c.innerHTML = regRatingHtml(r, x);
}
// Telefonon ugyanaz a kártyás adatlap, mint a 10 percesben (rcmAdatlap).
function ketCardDetailMobil(i, panel){
    const r = registry[i];
    const tob = r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
    r.details = r.details || {};
    const nHiv = (tob.hivasok || []).length, nIdo = (tob.idopontok || []).length, noteN = cliNotes(r).length;
    const utolso = (tob.hivasok || []).filter(h => h && h.datum).slice(-1)[0];
    return rcmAdatlap({ r, i, panel, attr: 'data-tobdetail', nevAttr: 'data-tobname', zarId: 'tobClose', tabAttr: 'data-kettab', akt: ketDetailTab,
        pirulak: `<span class="rcm-p st">${ketStatusSelect(i, tob.status || '')}</span><span class="rcm-p">${ketQualitySelect(i, tob.minoseg || '')}</span>`,
        negyedik: `<button type="button" data-kettab="hivasok">${sfIkon('ora')}<span>Napló</span></button>`,
        x: ketRating(r), ratCim: 'Jó munkatárs-jelölt?',
        mezok: [
            { ik: 'telefon', szin: 'zold', cim: 'Telefon', html: `<input data-tobphone value="${esc(r.phone || '')}" placeholder="—">` },
            { ik: 'csoport', szin: 'kek', cim: 'Ajánló', html: `<input data-tobajanlo value="${esc(r.ajanlo || '')}" placeholder="—">` },
            { ik: 'hely', szin: 'narancs', cim: 'Település', html: `<input data-toblakhely value="${esc(r.lakhely || '')}" placeholder="—">` },
            { ik: 'ora', szin: 'acel', cim: 'Utolsó hívás', html: `<b class="rcm-ert">${utolso ? esc(utolso.datum) : 'még nem hívta'}</b>` },
            { ik: 'csoport', szin: 'kek', cim: 'Tervezett INFO', szeles: true, html: `<span class="rcm-terv"><select data-tobinfo aria-label="Tervezett INFO">${ketInfoOpts(tob.infoTerv || '')}</select></span>` },
        ],
        reszek: [
            { k: 'adatok', ik: 'ember', szin: 'teal', cim: 'Jelölt adatai', al: tob.minoseg ? tob.minoseg + ' – ' + ketorasQualityLabel(tob.minoseg) : '', pane: () => ketAdatokFields(r, tob, true) },
            { k: 'hivasok', ik: 'telefon', szin: 'zold', cim: 'Telefonálás', al: nHiv ? nHiv + ' kísérlet' : '—', pane: () => ketLogFields(tob, 'hivasok') },
            { k: 'idopontok', ik: 'naptar', szin: 'kek', cim: 'Időpontok', al: nIdo ? String(nIdo) : '—', pane: () => ketLogFields(tob, 'idopontok') },
            { k: 'jegyzetek', ik: 'uzenet', szin: 'cian', cim: 'Jegyzetek', al: noteN ? String(noteN) : '—', pont: cliHasUnread(r), pane: () => cliNotesHtml(i, 'ket') },
            ...(vdKartonLathat(r) ? [{ k: 'verziok', ik: 'ora', szin: 'indigo', cim: 'Verziók', al: 'korábbi állapotok', pane: () => vdVerzioHtml(r, i) }] : []),
        ],
        lab: `<button type="button" id="tobUnflag">← Vissza a 10 perces füzetbe</button><button type="button" class="del" id="tobDelete">Törlés</button>` });
}
// Kinyitott kártya: bal oldalt állandó összefoglaló, jobb oldalt füles adatlap.
function ketCardDetailHtml(i){
    if(matchMedia('(max-width:760px)').matches) return ketCardDetailMobil(i);
    const r = registry[i];
    const tob = r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
    const hasName = !!(r.name && r.name.trim());
    const ac = hasName ? avatarColor(r.name) : null;
    const tel = String(r.phone || '').replace(/[^\d+]/g, '');
    const nHiv = (tob.hivasok||[]).length, nIdo = (tob.idopontok||[]).length;
    const noteN = cliNotes(r).length;
    const tabs = [
        ['adatok', 'Adatok', ''],
        ['hivasok', 'Telefonálás', nHiv ? String(nHiv) : ''],
        ['idopontok', 'Időpontok', nIdo ? String(nIdo) : ''],
        ['jegyzetek', 'Jegyzetek', noteN ? String(noteN) : '', cliHasUnread(r)],
        ...(vdKartonLathat(r) ? [['verziok', 'Verziók', '']] : []),
    ];
    let pane;
    if(ketDetailTab === 'verziok' && vdKartonLathat(r)) pane = vdVerzioHtml(r, i);
    else if(ketDetailTab === 'hivasok') pane = ketLogFields(tob, 'hivasok');
    else if(ketDetailTab === 'idopontok') pane = ketLogFields(tob, 'idopontok');
    else if(ketDetailTab === 'jegyzetek') pane = cliNotesHtml(i, 'ket');
    else pane = ketAdatokFields(r, tob);
    pane = `<div class="rd-doboz">${pane}</div>`;
    const kv = (label, val) => `<div class="rc-kv"><span>${label}</span><b>${esc(val || '—')}</b></div>`;
    return `<div class="rc-detail" data-tobdetail="${i}">
        <div class="rc-rail">
            <span class="rc-rail-av${hasName?'':' empty'}"${ac?` style="background:${ac.bg};color:${ac.fg};"`:''}>${hasName?esc(regInitials(r.name)):'?'}</span>
            <input class="rc-rail-nev" data-tobname value="${esc(r.name||'')}" placeholder="Nincs név megadva" aria-label="Név" title="Kattints a név átírásához">
            <div class="rc-rail-sub">${esc(r.phone||'nincs telefonszám')}</div>
            <div class="rc-qa">
                ${tel ? `<a class="go" href="tel:${esc(tel)}" title="Hívás"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/></svg>Hívás</a>
                <a href="sms:${esc(tel)}" title="SMS"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>SMS</a>`
                : '<span class="rc-qa-none">Adj meg telefonszámot a gyorshíváshoz</span>'}
                <button data-cltask="${i}" title="Feladat létrehozása a Google Tasks-ban"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>Feladat</button>
            </div>
            ${kv('Státusz', ketNev(tob.status || ''))}
            ${kv('Minőség', tob.minoseg ? tob.minoseg+' – '+ketorasQualityLabel(tob.minoseg) : '')}
            ${kv('Ajánló', r.ajanlo)}
            ${kv('Település', r.lakhely)}
            ${kv('Hívási kísérlet', String(nHiv))}
        </div>
        <div class="rc-main">
            <div class="rc-tabs">
                ${tabs.map(([key,label,badge,dot]) => `<button data-kettab="${key}"${ketDetailTab===key?' class="on"':''}>${label}${dot?'<span class="cli-dot"></span>':''}${badge?`<span class="b">${badge}</span>`:''}</button>`).join('')}
            </div>
            <div class="rc-pane">${pane}</div>
            <div class="rc-foot">
                <span class="rc-saved"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 5 5L20 7"/></svg>Automatikusan mentve</span>
                <button class="btn" id="tobDelete" style="margin-left:auto;color:#b42318;" title="A jelölt végleges törlése">Törlés</button>
                <button class="btn" id="tobUnflag" style="margin-left:9px;" title="A jelölt visszakerül a 10 perces füzetbe">← Vissza a 10 perces füzetbe</button>
                <button class="btn primary" id="tobClose" style="margin-left:9px;">Kész</button>
            </div>
        </div>
    </div>`;
}
(function(){
    // A három nézetet közösen tartalmazó konténer – így a lista, a pipeline
    // oldalpanel és a kétpaneles adatlap mezői ugyanúgy mentenek.
    const list = document.getElementById('ketorasViews');
    const persistExpanded = () => { store.save('sf_registry', registry); if(ketorasExpandedIdx!=null) persistReg(ketorasExpandedIdx); };
    const ketOn = (ev, fn) => [list, document.getElementById('ugyMKet')].forEach(x => x && x.addEventListener(ev, fn));
    if(list) ketOn('input', e=>{
        const t = e.target;
        const i = ketorasExpandedIdx; if(i==null) return;
        const r = registry[i]; if(!r) return;
        const tob = r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
        if(t.dataset.tobname!==undefined){ r.name = t.value; cliNevSzinkron(i, t); }
        else if(t.dataset.tobphone!==undefined) r.phone = t.value;
        else if(t.dataset.toblakhely!==undefined) r.lakhely = t.value;
        else if(t.dataset.tobajanlo!==undefined) r.ajanlo = t.value;
        else if(t.dataset.tobmodja!==undefined) tob.modja = t.value;
        else if(t.dataset.tobmegj!==undefined) tob.megjegyzes = t.value;
        else if(t.dataset.tobd!==undefined || t.dataset.tobm!==undefined){
            if(t.dataset.tobd!==undefined){ r.details = r.details || {}; r.details[t.dataset.tobd] = t.value; }
            else tob[t.dataset.tobm] = t.value;
            persistExpanded(); ketRatingFrissit(i); return;
        }
        else if(t.dataset.tobrow!==undefined){
            const arr = tob[t.dataset.tobrow];
            if(arr && arr[+t.dataset.tobri]) arr[+t.dataset.tobri][t.dataset.tobf] = t.value;
        } else return;
        persistExpanded();
    });
    if(list) ketOn('change', e=>{
        const t = e.target;
        if(t.type==='checkbox' && t.dataset.ri!==undefined && t.dataset.rf==='karrierTp'){
            const idx = +t.dataset.ri;
            registry[idx].karrierTp = t.checked;
            store.save('sf_registry', registry); persistReg(idx); refreshMoneyCareer();
            return;
        }
        // Tervezett INFO (adatlap)
        if(t.dataset.tobinfo!==undefined){
            const det = t.closest('[data-tobdetail]'), idx = det ? +det.dataset.tobdetail : ketorasExpandedIdx; if(idx == null || !registry[idx]) return;
            const r = registry[idx]; r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
            r.toborzas.infoTerv = t.value;
            store.save('sf_registry', registry); persistReg(idx); renderKetorasList();
            return;
        }
        // Státusz a soron (kártyás nézet).
        if(t.dataset.ketstatus!==undefined){
            const idx = +t.dataset.ketstatus;
            const r = registry[idx];
            r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
            r.toborzas.status = t.value;
            store.save('sf_registry', registry); persistReg(idx); renderKetorasList();
            return;
        }
        // Minőség a soron (kártyás nézet) – nem a kinyitott adatlapról jön.
        if(t.dataset.ketq!==undefined){
            const idx = +t.dataset.ketq;
            const r = registry[idx];
            r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
            r.toborzas.minoseg = t.value;
            store.save('sf_registry', registry); persistReg(idx); renderKetorasList();
            return;
        }
        if(t.name==='tobq' && ketorasExpandedIdx!=null){
            const r = registry[ketorasExpandedIdx];
            r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
            r.toborzas.minoseg = t.value;
            persistExpanded(); renderKetorasList();
        }
    });
    if(list) ketOn('click', e=>{
        const i = ketorasExpandedIdx;
        if(e.target.closest('#tobAddHivas') && i!=null){
            const tob = registry[i].toborzas; tob.hivasok = tob.hivasok||[]; tob.hivasok.push({datum:'',nap:'',ido:'',feljegyzes:''});
            persistExpanded(); renderKetorasList(); return;
        }
        if(e.target.closest('#tobAddIdopont') && i!=null){
            const tob = registry[i].toborzas; tob.idopontok = tob.idopontok||[]; tob.idopontok.push({datum:'',nap:'',ido:'',feljegyzes:''});
            persistExpanded(); renderKetorasList(); return;
        }
        const del = e.target.closest('[data-tobdel]');
        if(del && i!=null){
            const [kind,ri] = del.dataset.tobdel.split(':');
            registry[i].toborzas[kind].splice(+ri,1);
            persistExpanded(); renderKetorasList(); return;
        }
        if(e.target.closest('#tobDelete') && i!=null){
            const r = registry[i]; if(!r) return;
            if(!confirm(`Törlöd${r.name ? ' „' + r.name + '”' : ' ezt a jelöltet'}? A Kukába kerül – a vezetőd vissza tudja állítani.`)) return;
            if(r.id && typeof window.sfDeleteClient === 'function') window.sfDeleteClient(r.id);
            registry.splice(i, 1); ketorasExpandedIdx = null;
            store.save('sf_registry', registry); renderRegistry(); renderKetorasList(); refreshMoneyCareer(); return;
        }
        if(e.target.closest('#tobUnflag') && i!=null){
            registry[i].mt = false;
            persistExpanded(); ketorasExpandedIdx = null; renderRegistry(); renderKetorasList(); return;
        }
        const ketGh = e.target.closest('.rc-group');
        if(ketGh){ const k = ketGh.dataset.group; ketGroupClosed[k] = !ketGroupClosed[k]; renderKetorasList(); return; }
        const stBtn = e.target.closest('[data-tobstatus]');
        if(stBtn && i!=null){
            const r = registry[i];
            r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
            // Ugyanarra kattintva le is vehető – így nem ragad be egy rossz állomás.
            r.toborzas.status = r.toborzas.status === stBtn.dataset.tobstatus ? '' : stBtn.dataset.tobstatus;
            persistExpanded(); renderKetorasList(); return;
        }
        const ketTaskBtn = e.target.closest('[data-cltask]');
        if(ketTaskBtn){ openClientTaskModal(+ketTaskBtn.dataset.cltask); return; }
        if(e.target.closest('#tobClose')){ ketorasExpandedIdx = null; renderKetorasList(); return; }
        // Oldalpanel bezárása (pipeline nézet)
        // Fülváltás a kártyás adatlapon (a lenti mező-őr előtt, mert ezek gombok)
        const ketTab = e.target.closest('[data-kettab]');
        if(ketTab){ const k = ketTab.dataset.kettab; ketDetailTab = ketTab.closest('.rcm') && ketDetailTab === k && ketTab.classList.contains('rcm-sz-f') ? '' : k; renderKetorasList();
            if(ketTab.closest('.rcm')) document.querySelector(`.rcm [data-kettab="${k}"].rcm-sz-f`)?.scrollIntoView({ block:'nearest', behavior:'smooth' }); return; }
        // FIGYELEM: a jegyzet-ágak itt is a mező-őr ELŐTT állnak – gombok.
        const kNoteAdd = e.target.closest('[data-clinoteadd="ket"]');
        if(kNoteAdd){
            const ta = (kNoteAdd.parentElement && kNoteAdd.parentElement.querySelector('[data-clinote]')) || document.querySelector('[data-clinote="ket"]');
            if(ta && cliAddNote(+kNoteAdd.dataset.cliri, ta.value)){ ta.value=''; cliRefreshBadges(); renderKetorasList(); }
            return;
        }
        const kNoteDel = e.target.closest('[data-clidelnote][data-cliscope="ket"]');
        if(kNoteDel){
            const host = kNoteDel.closest('[data-tobdetail]');
            if(host && confirm('Törlöd ezt a jegyzetet?')){ cliDeleteNote(+host.dataset.tobdetail, kNoteDel.dataset.clidelnote); cliRefreshBadges(); renderKetorasList(); }
            return;
        }
        // Sorra kattintva nyit/zár (accordion) – szerkeszthető mezőkre kattintva nem.
        if(e.target.closest('input, label, button, textarea, select')) return;
        // A már kinyitott adatlapon belüli kattintás ne csukja össze a kártyát.
        if(e.target.closest('.rc-detail')) return;
        // Pipeline kártya → oldalpanel; kétpaneles lista → jobb oldali adatlap.
        const pipeCard = e.target.closest('[data-ketpipe]');
        if(pipeCard){ const pi = +pipeCard.dataset.ketpipe; if(ketorasExpandedIdx !== pi) ketDetailTab = ''; ketorasExpandedIdx = pi; cliMarkSeen(ketorasExpandedIdx); renderKetorasList(); return; }
        const o = e.target.closest('[data-ketopen]');
        if(o){ const idx = +o.dataset.ketopen; ketorasExpandedIdx = (ketorasExpandedIdx === idx) ? null : idx; ketDetailTab = adlAlapTab(); if(ketorasExpandedIdx!=null) cliMarkSeen(ketorasExpandedIdx); renderKetorasList(); rcNyitFelre('#ketorasViews'); }
    });
    const ketArch = document.getElementById('ketArchBtn');
    const ketArchFel = () => { const n = registry.filter(r => r.mt && ketStatus(r) === 'Archív').length;
        ketArch.textContent = ketShowArchived ? `Archív látszik${n ? ` (${n})` : ''}` : `Archív${n ? ` (${n})` : ''}`; ketArch.classList.toggle('on', ketShowArchived); };
    if(ketArch){ ketArchFel(); ketArch.addEventListener('click', () => { ketShowArchived = !ketShowArchived; ketArchFel(); renderKetorasList(); }); window.sfKetArchFel = ketArchFel; }
    const ketGSel = document.getElementById('ketGroupSel');
    if(ketGSel){
        ketGSel.value = ketGroupBy;
        ketGSel.addEventListener('change', ()=>{ ketGroupBy = ketGSel.value; store.save('sf_ketgroup', ketGroupBy); renderKetorasList(); });
    }
    // --- Nézetváltó ---
    const ketTog = document.getElementById('ketorasViewTog');
    if(ketTog) ketTog.addEventListener('click', e=>{
        const b = e.target.closest('button[data-view]');
        if(!b) return;
        ketorasView = b.dataset.view; store.save('sf_ketview', ketorasView);
        renderKetorasList();
    });
    // --- Pipeline: húzással átállított felvételi státusz ---
    let ketDragIdx = null;
    if(list){
        list.addEventListener('dragstart', e=>{
            const c = e.target.closest('[data-ketpipe]');
            if(!c) return;
            ketDragIdx = +c.dataset.ketpipe;
            c.classList.add('dragging');
            if(e.dataTransfer){ e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain', String(ketDragIdx)); }catch(err){} }
        });
        list.addEventListener('dragend', e=>{
            const c = e.target.closest('[data-ketpipe]');
            if(c) c.classList.remove('dragging');
            list.querySelectorAll('.pipe-col.over').forEach(x=>x.classList.remove('over'));
            ketDragIdx = null;
        });
        list.addEventListener('dragover', e=>{
            const col = e.target.closest('[data-ketcol]');
            if(!col || ketDragIdx==null) return;
            e.preventDefault();
            if(e.dataTransfer) e.dataTransfer.dropEffect='move';
            list.querySelectorAll('.pipe-col.over').forEach(x=>{ if(x!==col) x.classList.remove('over'); });
            col.classList.add('over');
        });
        list.addEventListener('drop', e=>{
            const col = e.target.closest('[data-ketcol]');
            if(!col || ketDragIdx==null) return;
            e.preventDefault();
            const r = registry[ketDragIdx];
            if(r){
                r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
                if(ketStatus(r) !== col.dataset.ketcol){
                    r.toborzas.status = col.dataset.ketcol;
                    store.save('sf_registry', registry); persistReg(ketDragIdx);
                }
            }
            ketDragIdx = null;
            renderKetorasList();
        });
    }
    const addBtn = document.getElementById('ketorasAdd');
    if(addBtn) addBtn.addEventListener('click', ()=>{
        const owner = (typeof window.sfCurrentUser === 'object' && window.sfCurrentUser) || {};
        const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        const r = { created: new Date().toISOString(), name:'', munkatars:owner.name||'', ajanlo:'', phone:'', lakhely:'', status:'', tp:false, mt:true, karrierTp:false, elemzes:false, portal:false, tanacsadas:false, details:{}, celok:{}, toborzas:{ minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] }, ownerUid:owner.uid||'', ownerEmail:owner.email||'', ownerName:owner.name||'', _localKey:localKey };
        registry.push(r);
        store.save('sf_registry', registry);
        ketorasExpandedIdx = registry.indexOf(r); ketDetailTab = adlAlapTab();
        if(ketorasView !== 'lista'){ ketorasView = 'lista'; store.save('sf_ketview', ketorasView); }
        renderKetorasList(); rcNyitFelre('#ketorasViews');
        if(typeof window.sfAddClient === 'function'){
            window.sfAddClient(regClientPayload(r)).then(id => {
                if (!id) return;
                const rec = registry.find(x => x._localKey === localKey);
                if (rec) {
                    const wasExpanded = ketorasExpandedIdx === registry.indexOf(rec);
                    rec.id = id; delete rec._localKey; store.save('sf_registry', registry);
                    const newIdx = registry.indexOf(rec);
                    if(wasExpanded) ketorasExpandedIdx = newIdx;
                    persistReg(newIdx);
                }
            });
        }
    });
    const searchInp = document.getElementById('ketorasSearch');
    const resultsEl = document.getElementById('ketorasSearchResults');
    if(searchInp && resultsEl){
        searchInp.addEventListener('input', ()=>{
            const q = searchInp.value.trim().toLowerCase();
            if(!q){ resultsEl.hidden = true; resultsEl.innerHTML=''; return; }
            const matches = registry.map((r,idx)=>({r,idx})).filter(({r})=> !r.mt && ((r.name||'').toLowerCase().includes(q) || (r.phone||'').toLowerCase().includes(q))).slice(0,8);
            resultsEl.hidden = false;
            resultsEl.innerHTML = matches.length
                ? matches.map(({r,idx})=>`<button class="ket-search-chip" data-ketflag="${idx}">${esc(r.name||'(névtelen)')}${r.phone?(' · '+esc(r.phone)):''}</button>`).join('')
                : `<span style="color:var(--muted);font-size:12px;">Nincs találat.</span>`;
        });
        resultsEl.addEventListener('click', e=>{
            const b = e.target.closest('[data-ketflag]');
            if(!b) return;
            const idx = +b.dataset.ketflag;
            const r = registry[idx];
            if(!r) return;
            r.mt = true;
            r.toborzas = r.toborzas || { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
            store.save('sf_registry', registry); persistReg(idx);
            searchInp.value=''; resultsEl.hidden=true; resultsEl.innerHTML='';
            ketorasExpandedIdx = idx;
            renderKetorasList();
        });
    }
    const timerSlot = document.getElementById('ketorasTimerSlot');
    const guideSlot = document.getElementById('ketorasGuideSlot');
    if(timerSlot) timerSlot.innerHTML = timerCardHtml('ketorasTimer', 'Heti aktivitás (2 órás füzet)');
    if(guideSlot) guideSlot.innerHTML = guidePanelHtml('ketorasGuide', 'Az a 2 óra, amelyet lehetséges munkatársaim nevének megtalálására fordítok.');
})();

// A modul-script hívja meg, amikor a megosztott config (név, rangok) megérkezett
window.sfOnConfig = function(){
    const hp=document.getElementById('page-havi');
    if(hp && !hp.hidden) renderHavi();
    updateHaviEgysegCard();
    renderPlan();
    // Ha a bejelentkezéskor a jobb sávban épp a Feladatok fül volt aktív
    // (megjegyzett nézet), most töltjük be – korábban a modul-script még
    // nem futott, amikor az induló sfSelectView lefutott.
    const rf = document.getElementById('sideViewFeladatok');
    if(rf && !rf.hidden && typeof window.sfShowRailFeladatok === 'function') window.sfShowRailFeladatok();
};
// ===================== EDZÉSEK (Privát) =====================
// Előre definiált edzések (sablonok) → napokra tervezve → teljesítve.
// Egyelőre kézzel jelölöd; a következő lépésben a Strava igazolja (a
// sportág ↔ Strava-típus megfeleltetés már itt van: EZ_STRAVA).
// Adat: edzes/{uid}_torzs a sablonoknak, edzes/{uid}_{év} a napoknak.
// SZIGORÚAN a gazdájáé, mint a költésnapló – a vezető "ránézés" módban sem
// lát bele, ezért itt mindig a saját uid-dal dolgozunk.
const EZ_SPORT = {
    fut: ['Futás',     'borostyan', 'M22 12h-4l-3 9L9 3l-3 9H2'],
    bri: ['Kerékpár',  'kek',       'M5.5 17.5m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M18.5 17.5m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5.5 17.5l4-8h5l4 8M9.5 9.5l-1-3h-2'],
    ero: ['Erősítés',  'lila',      'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12'],
    usz: ['Úszás',     'turkiz',    'M2 16c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M2 20c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M8 12l4-6 5 3'],
    mob: ['Mobilitás', 'zold',      'M12 3a2 2 0 1 0 .01 0M4 10h16M12 10v10M8 20l4-4 4 4'],
    hyr: ['Hyrox',     'piros',     'M9 9V6a3 3 0 0 1 6 0v3M6 14a6 6 0 1 0 12 0a6 6 0 1 0-12 0'],
    tri: ['Triatlon',  'rozsa',     'M12 8m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M7 15.5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M17 15.5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
    dua: ['Duatlon',   'sarga',     'M8 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M16 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0'],
    egy: ['Egyéb',     'sotet',     'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 8v4l3 2'],
    pih: ['Pihenő',    'szurke',    'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
};
// Mely Strava-aktivitások (sport_type) igazolnak egy sportágat.
const EZ_STRAVA = {
    fut: ['Run', 'TrailRun', 'VirtualRun'], bri: ['Ride', 'VirtualRide', 'EBikeRide', 'GravelRide', 'MountainBikeRide', 'EMountainBikeRide'],
    ero: ['WeightTraining', 'Workout', 'Crossfit', 'HighIntensityIntervalTraining'], usz: ['Swim'], mob: ['Yoga', 'Pilates'],
};
const EZ_STRAVA_CLIENT_ID = '282966';
// A Strava-típusok magyarul; amit nem ismerünk, az szóközzel tagolva, eredetiben.
const EZ_TIP_HU = { Run:'Futás', TrailRun:'Terepfutás', VirtualRun:'Virtuális futás', Walk:'Séta', Hike:'Túra',
    Ride:'Kerékpár', VirtualRide:'Virtuális kerékpár', EBikeRide:'E-bike', GravelRide:'Gravel', MountainBikeRide:'Hegyi kerékpár',
    EMountainBikeRide:'E-MTB', Swim:'Úszás', WeightTraining:'Súlyzós edzés', Workout:'Edzés', Crossfit:'Crossfit',
    HighIntensityIntervalTraining:'HIIT', Yoga:'Jóga', Pilates:'Pilates', Rowing:'Evezés', VirtualRow:'Evezőgép',
    AlpineSki:'Síelés', BackcountrySki:'Túrasí', NordicSki:'Sífutás', Snowboard:'Snowboard', IceSkate:'Korcsolya',
    InlineSkate:'Görkorcsolya', RockClimbing:'Sziklamászás', StairStepper:'Lépcsőgép', Elliptical:'Elliptikus tréner',
    Tennis:'Tenisz', Padel:'Padel', Squash:'Squash', Badminton:'Tollaslabda', Soccer:'Foci', Golf:'Golf',
    Kayaking:'Kajak', Canoeing:'Kenu', StandUpPaddling:'SUP', Surfing:'Szörf', Kitesurf:'Kitesurf', Windsurf:'Windsurf' };
const ezTipNev = t => EZ_TIP_HU[t] || String(t || '').replace(/([a-z])([A-Z])/g, '$1 $2');
const ezTipSport = t => Object.keys(EZ_STRAVA).find(k => EZ_STRAVA[k].includes(t)) || 'egy';
// Kezdő sablonkészlet – az első mentéskor a saját törzsedbe kerül, utána szabadon szerkeszted.
const EZ_ALAP_SABLON = [
    { id:'s1', n:'Könnyű futás', sport:'fut', perc:40, cel:'Z2 – beszélgetős tempó' },
    { id:'s2', n:'Intervallum', sport:'fut', perc:45, cel:'6 × 800 m', leiras:'15 perc bemelegítés\n6 × 800 m gyors, köztük 2 perc kocogás\n10 perc levezetés' },
    { id:'s3', n:'Hosszú futás', sport:'fut', km:14, cel:'nyugodt tempó' },
    { id:'s4', n:'Tempófutás', sport:'fut', perc:50, cel:'3 × 10 perc tempó' },
    { id:'s5', n:'Erősítés – teljes test', sport:'ero', perc:45 },
    { id:'s6', n:'Bringa alapozó', sport:'bri', perc:60, cel:'Z2' },
    { id:'s7', n:'Úszás technika', sport:'usz', km:1.5 },
    { id:'s8', n:'Mobilitás / jóga', sport:'mob', perc:20, leiras:'5 perc átmozgatás\n10 perc csípő- és hátnyújtás\n5 perc légzés, lazítás' },
    { id:'s9', n:'Pihenőnap', sport:'pih', cel:'aktív regeneráció' },
];
// Edzéstár: beépített, csoportosított kész edzések. Amit innen használsz (tervezel vagy
// felveszel), az a saját sablonjaid közé kerül (név szerint egyszer), és onnan szerkeszthető.
const EZ_TAR = [
    { cs:'Futás – alap és regeneráció', sport:'fut', l:[
        ['Könnyű futás', { perc:40, cel:'Z2 – beszélgetős tempó' }],
        ['Regeneráló kocogás', { perc:30, cel:'Z1 – nagyon könnyű' }],
        ['Alapozó futás', { perc:60, cel:'Z2' }],
        ['Könnyű futás + gyorsítások', { perc:45, cel:'Z2 + 6 × 20 mp', leiras:'35 perc könnyű futás\n6 × 20 mp lazán gyorsuló futás, köztük 1 perc séta\n5 perc levezetés' }],
        ['Reggeli rövid futás', { perc:25, cel:'Z2' }],
        ['Terepfutás', { perc:60, cel:'érzésre, emelkedőkkel' }] ] },
    { cs:'Futás – tempó és küszöb', sport:'fut', l:[
        ['Tempófutás', { perc:50, cel:'3 × 10 perc tempó', leiras:'15 perc bemelegítés\n3 × 10 perc küszöbtempó, köztük 2 perc kocogás\n10 perc levezetés' }],
        ['Küszöbfutás 20 perc', { perc:45, cel:'20 perc folyamatos küszöb', leiras:'15 perc bemelegítés\n20 perc egyenletes küszöbtempó\n10 perc levezetés' }],
        ['Progresszív futás', { perc:45, cel:'gyorsuló utolsó 15 perc', leiras:'30 perc könnyű\n15 perc fokozatosan gyorsítva tempóig' }],
        ['Versenytempó 5 km', { km:8, cel:'5 km versenytempóban', leiras:'2 km bemelegítés\n5 km célzott versenytempó\n1 km levezetés' }],
        ['Fartlek', { perc:40, cel:'játékos tempóváltás', leiras:'10 perc bemelegítés\n20 perc: 1 perc gyors / 2 perc könnyű váltakozva\n10 perc levezetés' }] ] },
    { cs:'Futás – intervallum', sport:'fut', l:[
        ['Intervallum 6 × 800 m', { perc:45, cel:'6 × 800 m', leiras:'15 perc bemelegítés\n6 × 800 m gyors, köztük 2 perc kocogás\n10 perc levezetés' }],
        ['Intervallum 10 × 400 m', { perc:45, cel:'10 × 400 m', leiras:'15 perc bemelegítés\n10 × 400 m gyors, köztük 90 mp kocogás\n10 perc levezetés' }],
        ['Intervallum 5 × 1000 m', { perc:50, cel:'5 × 1000 m', leiras:'15 perc bemelegítés\n5 × 1000 m 5 km-es tempóban, köztük 2:30 kocogás\n10 perc levezetés' }],
        ['1 perc / 1 perc', { perc:35, cel:'10 × (1 perc gyors / 1 perc lassú)' }],
        ['Dombfutás', { perc:40, cel:'8 × 60 mp emelkedőn', leiras:'15 perc bemelegítés\n8 × 60 mp erős futás emelkedőn, lefelé sétálva vissza\n10 perc levezetés' }],
        ['Piramis', { perc:50, cel:'200–400–800–400–200 m', leiras:'15 perc bemelegítés\n200-400-800-400-200 m gyors, köztük egyenlő hosszú kocogás\n10 perc levezetés' }] ] },
    { cs:'Futás – hosszú', sport:'fut', l:[
        ['Hosszú futás 14 km', { km:14, cel:'nyugodt tempó' }],
        ['Hosszú futás 18 km', { km:18, cel:'nyugodt tempó' }],
        ['Hosszú futás gyors befejezéssel', { km:16, cel:'utolsó 3 km versenytempó' }],
        ['Félmaraton-próba', { km:21.1, cel:'egyenletes, tervezett tempó' }] ] },
    { cs:'Kerékpár', sport:'bri', l:[
        ['Bringa alapozó', { perc:60, cel:'Z2' }],
        ['Hosszú túra', { perc:180, cel:'Z2, egyenletes' }],
        ['Sweet spot', { perc:60, cel:'3 × 12 perc 88–93% FTP', leiras:'15 perc bemelegítés\n3 × 12 perc sweet spot, köztük 4 perc könnyű\n10 perc levezetés' }],
        ['VO2max', { perc:55, cel:'5 × 4 perc', leiras:'15 perc bemelegítés\n5 × 4 perc nagyon erős, köztük 4 perc könnyű\n10 perc levezetés' }],
        ['Hegyi ismétlések', { perc:75, cel:'6 × 5 perc emelkedőn' }],
        ['Regeneráló tekerés', { perc:45, cel:'Z1, magas pedálfordulat' }],
        ['Pedálfordulat-gyakorlat', { perc:45, cel:'5 × 2 perc 100+ fordulat' }] ] },
    { cs:'Úszás', sport:'usz', l:[
        ['Úszás technika', { km:1.5, cel:'technikai gyakorlatok' }],
        ['Aerob úszás', { km:2, cel:'egyenletes, könnyű' }],
        ['10 × 100 m', { km:1.8, cel:'10 × 100 m, 20 mp pihenő', leiras:'400 m bemelegítés\n10 × 100 m erős, 20 mp pihenővel\n400 m levezetés' }],
        ['20 × 50 m sprint', { km:1.6, cel:'20 × 50 m gyors' }],
        ['Nyíltvízi úszás', { km:1.5, cel:'tájékozódás, egyenletes tempó' }],
        ['Regeneráló úszás', { km:1, cel:'laza, technikára figyelve' }] ] },
    { cs:'Erősítés – konditerem', sport:'ero', l:[
        ['Erősítés – teljes test', { perc:45 }],
        ['Felsőtest', { perc:50, cel:'mell, hát, váll, kar' }],
        ['Alsótest', { perc:50, cel:'láb, far, törzs' }],
        ['Push nap', { perc:50, cel:'mell, váll, tricepsz' }],
        ['Pull nap', { perc:50, cel:'hát, bicepsz' }],
        ['Láb nap', { perc:55, cel:'guggolás, felhúzás, lábtoló' }],
        ['Erő 5 × 5', { perc:60, cel:'nehéz súly, 5 × 5 ismétlés' }],
        ['Izomépítés 4 × 10', { perc:60, cel:'közepes súly, 4 × 10 ismétlés' }] ] },
    { cs:'Erősítés – saját testsúly és köredzés', sport:'ero', l:[
        ['Saját testsúlyos köredzés', { perc:30, cel:'4 kör', leiras:'4 kör, körök közt 1 perc pihenő:\n15 guggolás\n10 fekvőtámasz\n12 kitörés lábanként\n30 mp plank\n20 hegymászó' }],
        ['HIIT 20 perc', { perc:20, cel:'40 mp munka / 20 mp pihenő' }],
        ['Tabata', { perc:20, cel:'4 × 4 perc (20 mp / 10 mp)' }],
        ['Kettlebell edzés', { perc:30, cel:'lendítés, guggolás, nyomás' }],
        ['Core / has', { perc:15, cel:'plank, oldaltámasz, hasprés' }],
        ['Fekvőtámasz-húzódzkodás sorozat', { perc:25, cel:'5 kör, max. ismétlés' }] ] },
    { cs:'Mobilitás és regeneráció', sport:'mob', l:[
        ['Mobilitás / jóga', { perc:20, leiras:'5 perc átmozgatás\n10 perc csípő- és hátnyújtás\n5 perc légzés, lazítás' }],
        ['Jóga', { perc:45, cel:'áramló jóga' }],
        ['Reggeli átmozgatás', { perc:10 }],
        ['Henger (SMR)', { perc:15, cel:'vádli, comb, hát' }],
        ['Nyújtás edzés után', { perc:15 }],
        ['Csípőmobilitás', { perc:15, cel:'csípőnyitók, 90/90' }] ] },
    { cs:'Egyéb mozgás', sport:'egy', l:[
        ['Túrázás', { perc:120, cel:'természetben' }],
        ['Gyors séta', { perc:45, cel:'élénk tempó' }],
        ['Evezőgép', { perc:30, cel:'egyenletes, 22–24 csapás/perc' }],
        ['Elliptikus tréner', { perc:40, cel:'Z2' }],
        ['Tenisz / padel', { perc:60 }],
        ['Foci', { perc:90 }],
        ['Tánc', { perc:60 }] ] },
    { cs:'Pihenő', sport:'pih', l:[
        ['Pihenőnap', { cel:'aktív regeneráció' }],
        ['Teljes pihenő', { cel:'alvás, regenerálódás' }] ] },
];
const ezTarSlug = n => 't_' + String(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_');
const EZ_TAR_LISTA = EZ_TAR.flatMap(g => g.l.map(([n, x]) => ({ id: ezTarSlug(n), n, sport: g.sport, cs: g.cs, ...x })));
// A könyvtár eleme a sablonok közé: ha név szerint már ott van, azt adja vissza.
function ezTarSablonba(t){
    const sab = ezAdat.torzs.sablonok, kulcs = String(t.n).trim().toLowerCase();
    const van = sab.find(x => String(x.n).trim().toLowerCase() === kulcs);
    if(van) return van;
    const { cs, ...tiszta } = t;
    const uj = ezTiszta({ ...tiszta, id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tar: t.id });
    ezAdat.torzs.sablonok = [...sab, uj]; ezMent('torzs');
    return uj;
}
const ezTarBenne = t => ezAdat.torzs.sablonok.some(x => String(x.n).trim().toLowerCase() === String(t.n).trim().toLowerCase());

// Gyakorlatkönyvtár – a sablonok és a szettnapló ezekre hivatkozik (gid).
// Mérés: sulyism = súly × ismétlés, ism = csak ismétlés (saját testsúly),
// ido = kitartás (mp), tavido = táv és idő (pl. evezőgép 500 m). lep: a
// súly lépésköze kg-ban (alapból 2,5).
const EZ_GYAK_TIP = { sulyism:'Súly × ismétlés', ism:'Ismétlés', ido:'Idő', tavido:'Táv és idő' };
const EZ_ALAP_GYAK = [
    { id:'g1', n:'Mellgép', tip:'sulyism', kat:'mell' }, { id:'g2', n:'Fekvenyomás', tip:'sulyism', kat:'mell' }, { id:'g3', n:'Guggolás', tip:'sulyism', kat:'lab' },
    { id:'g4', n:'Felhúzás', tip:'sulyism', kat:'hat' }, { id:'g5', n:'Lehúzás', tip:'sulyism', kat:'hat' }, { id:'g6', n:'Lábtoló', tip:'sulyism', lep:5, kat:'lab' },
    { id:'g7', n:'Vállból nyomás', tip:'sulyism', kat:'vall' }, { id:'g8', n:'Bicepsz hajlítás', tip:'sulyism', lep:1, kat:'kar' },
    { id:'g9', n:'Húzódzkodás', tip:'ism', kat:'hat' }, { id:'g10', n:'Fekvőtámasz', tip:'ism', kat:'mell' }, { id:'g11', n:'Plank', tip:'ido', kat:'torzs' },
    { id:'g12', n:'Evezőgép 500 m', tip:'tavido', kat:'kardio' },
];
// A gyakorlatok kategóriája (izomcsoport) – ebben a sorrendben csoportosítunk mindenhol.
const EZ_GYAK_KAT = [['mell','Mell'], ['hat','Hát'], ['lab','Láb és far'], ['vall','Váll'], ['kar','Kar'],
    ['torzs','Has és törzs'], ['egesz','Teljes test'], ['kardio','Kardió'], ['egyeb','Egyéb']];
const EZ_GYAK_KAT_N = Object.fromEntries(EZ_GYAK_KAT);
// Ha egy gyakorlatnak nincs kategóriája (régebbi vagy új), a nevéből tippelünk.
const EZ_GYAK_KAT_TIPP = [
    ['kardio', /evezőgép|futópad|szobabicikli|kerékpár|bicikli|ellipszis|elliptikus|lépcsőgép|ugrókötél|kardió|air ?bike|síergométer|rower|treadmill/i],
    ['torzs', /plank|\bhas|crunch|törzs|lábemel|russian|hollow|ab ?roll|oldaltámasz|bird ?dog|dead ?bug|twist/i],
    ['egesz', /burpee|clean|snatch|thruster|swing|teljes test|farmer|turkish/i],
    ['vall', /váll|oldalemel|előreemel|arnold|military|shoulder|face ?pull|reverse ?fly|hátsó delta/i],
    ['kar', /bicepsz|tricepsz|\bkar|curl|francia|letolás|kalapács|hammer|skull/i],
    ['mell', /mell|fekvenyom|tárogat|fekvőtámasz|pec ?deck|chest|bench|tolódzkod|\bdip/i],
    ['lab', /guggol|láb|kitör|\bfar|vádli|squat|lunge|hip ?thrust|csípő|glute|román|bolgár|step ?up/i],
    ['hat', /hát|lehúz|evezés|húzódzkod|felhúz|\brow|pull|deadlift|\blat|shrug|vállvon|hiperextenzi|állhúz|chin/i],
];
const ezGyakKatTipp = n => (EZ_GYAK_KAT_TIPP.find(([, re]) => re.test(String(n || ''))) || ['egyeb'])[0];
const ezGyakKat = g => g && EZ_GYAK_KAT_N[g.kat] ? g.kat : ezGyakKatTipp(g && g.n);
// Kategóriánként csoportosítva, névsorban: [[kat, név, [gyakorlat…]], …] – csak a nem üresek.
const ezGyakCsopok = lista => EZ_GYAK_KAT.map(([k, n]) => [k, n, lista.filter(g => ezGyakKat(g) === k)
    .sort((a, b) => String(a.n).localeCompare(String(b.n), 'hu'))]).filter(([, , l]) => l.length);
// Legördülő listához: kategóriánként <optgroup>.
const ezGyakOpciok = (lista, kivalasztott, jelol) => ezGyakCsopok(lista).map(([, n, l]) => `<optgroup label="${esc(n)}">${l.map(x =>
    `<option value="${esc(x.id)}"${x.id === kivalasztott ? ' selected' : ''}>${esc(x.n)}${jelol && jelol(x) ? ' ' + jelol(x) : ''}</option>`).join('')}</optgroup>`).join('');
const EZ_ALAP_S5_GYAK = [{ gid:'g1', sz:3, ism:10 }, { gid:'g5', sz:3, ism:12 }, { gid:'g6', sz:3, ism:10 }, { gid:'g11', sz:3, mp:45 }];
// Kész edzéstervek – egy gombbal a saját sablonjaid közé kerülnek (a hiányzó
// gyakorlatokkal együtt), utána szabadon szerkeszted őket. Gyakorlat soronként:
// [név, szett, ismétlés ('8-10' tartomány is lehet, 0 = szabad), megjegyzés].
const EZ_PROG_GYAK = {
    'Fekvenyomás':['sulyism','mell'], 'Vállból nyomás váltott karral':['sulyism','vall',1], 'Tárogatás':['sulyism','mell',1],
    'Tricepsznyújtás ülve':['sulyism','kar',1], 'Oldalemelés':['sulyism','vall',1], 'Tolódzkodás':['ism','mell'],
    'Lehúzás':['sulyism','hat'], 'Evezés döntött törzzsel':['sulyism','hat'], 'Döntött pados karhajlítás':['sulyism','kar',1],
    'Húzódzkodás':['ism','hat'], 'Francia rudas bicepsz':['sulyism','kar'], 'Kitörés':['sulyism','lab',1],
    'Román felhúzás':['sulyism','lab'], 'Csípőemelés':['sulyism','lab'], 'Ülő vádli':['sulyism','lab'],
    'Lábhajlítás fekve':['sulyism','lab'], 'Szűk fogású fekvenyomás':['sulyism','mell'], 'Mellről nyomás állva':['sulyism','vall'],
    'Pec deck':['sulyism','mell'], 'Tricepsznyújtás fej mögött':['sulyism','kar',1], 'Fekvőtámasz':['ism','mell'],
    'Rack pull':['sulyism','hat'], 'Kalapács bicepsz':['sulyism','kar',1], 'Fordított fogású evezés':['sulyism','hat'],
    'Kábeles kétkezes bicepsz':['sulyism','kar'], 'Kábeles evezés':['sulyism','hat'], 'Bicepsz állva váltott karral':['sulyism','kar',1],
    'Guggolás':['sulyism','lab'], 'Lábtoló':['sulyism','lab',5], 'Vádli lábtolón':['sulyism','lab',5], 'Combközelítés ülve':['sulyism','lab'],
    'Álló vádli':['sulyism','lab'], 'Lábnyújtás':['sulyism','lab'], 'Melltámaszos evezés kézisúlyzóval':['sulyism','hat',1],
    'Evezés gépen':['sulyism','hat'], 'Vállból nyomás':['sulyism','vall'], 'Hátsó váll tárogatás':['sulyism','vall',1],
    'Ferde pados mellnyomógép':['sulyism','mell'], 'Merevlábas felhúzás':['sulyism','lab'],
};
const EZ_PROG_ALIAS = { 'lábtológép':'lábtoló', 'lehúzás gépen':'lehúzás', 'pec deck gép':'pec deck' };
const EZ_CB_KARDIO = 'Utána 25 perc kardió (futópad enyhe emelkedőn, pulzus 110–115)';
const EZ_PROGRAMOK = [
    { id:'cbum-ppl', n:'Chris Bumstead · Push/Pull/Legs', forras:'Shop.Builder, 2022',
      al:'heti 6 edzés', leiras:'Heti 6 edzés: push, pull, láb, egy nap pihenő, majd újra push, pull, láb. Sosem edz olyan izmot, amelyik még izomlázas.',
      het:['cbum-ppl-1','cbum-ppl-2','cbum-ppl-3','','cbum-ppl-4','cbum-ppl-5','cbum-ppl-6'],
      sablonok:[
        { k:'1', n:'CBum · Push 1', cel:'mell, váll, tricepsz', leiras:EZ_CB_KARDIO, gy:[
            ['Fekvenyomás', 3, '5-8', 'ferde vagy egyenes pad · 2 nehéz szett, a 3. kisebb súllyal 10–12'],
            ['Vállból nyomás váltott karral', 3, '10-12'],
            ['Tárogatás', 3, '10-12', 'szuperszett: tricepsznyújtás ülve'],
            ['Tricepsznyújtás ülve', 4, '7-10', 'szuperszett: tárogatás'],
            ['Oldalemelés', 4, '10-12', '1 percnél rövidebb pihenő'],
            ['Tolódzkodás', 3, 0, 'bukásig, egyenes testtel, tricepszre'] ] },
        { k:'2', n:'CBum · Pull 1', cel:'hát, bicepsz', leiras:EZ_CB_KARDIO, gy:[
            ['Lehúzás', 3, '8-10', 'gépen · előtte 2 bemelegítő szett'],
            ['Evezés döntött törzzsel', 3, '6-8', 'előtte 2 bemelegítő · a 3. levezető szett 10–12'],
            ['Döntött pados karhajlítás', 4, '10-12'],
            ['Húzódzkodás', 3, 0, 'amennyi megy'],
            ['Francia rudas bicepsz', 4, '8-10', 'a 3–4. szett 40 mp folyamatos bicepszezés'] ] },
        { k:'3', n:'CBum · Láb 1', cel:'far, combhajlító, vádli', leiras:'Utána 15 perc lépcsőzőgép (pulzus 110–115)', gy:[
            ['Kitörés', 3, '12-15', 'lépés lábanként · előtte 3 bemelegítő szett 10–15 lépés'],
            ['Román felhúzás', 3, '10-12', 'előtte 2 bemelegítő · helyette sima felhúzás 6–8'],
            ['Csípőemelés', 3, 10, 'vagy hátrarúgás'],
            ['Ülő vádli', 6, '10-12', 'az utolsó 4 szuperszettben a lábhajlítással'],
            ['Lábhajlítás fekve', 4, '8-10', 'a 3–4. szett 40 mp folyamatosan'] ] },
        { k:'4', n:'CBum · Push 2', cel:'mell, váll, tricepsz', leiras:EZ_CB_KARDIO, gy:[
            ['Szűk fogású fekvenyomás', 3, '8-10'],
            ['Mellről nyomás állva', 3, '10-12'],
            ['Pec deck', 3, '8-10', 'a 2–3. szett 40 mp folyamatosan'],
            ['Tricepsznyújtás fej mögött', 3, '10-12', 'kézisúlyzóval ülve vagy rúddal fekve'],
            ['Oldalemelés', 4, '10-12', 'szuperszett: fekvőtámasz'],
            ['Fekvőtámasz', 3, 0, 'bukásig, padra támaszkodva · szuperszett: oldalemelés'] ] },
        { k:'5', n:'CBum · Pull 2', cel:'hát, bicepsz', leiras:EZ_CB_KARDIO, gy:[
            ['Húzódzkodás', 3, 0, 'bemelegítésként, rack pull-lal'],
            ['Rack pull', 2, '8-12', 'előtte 3 bemelegítő · mérsékelt súly (alsó hát)'],
            ['Kalapács bicepsz', 3, '10-12'],
            ['Fordított fogású evezés', 3, '10-12', 'vagy lehúzás gépen'],
            ['Kábeles kétkezes bicepsz', 3, '10-12'],
            ['Kábeles evezés', 2, 20],
            ['Bicepsz állva váltott karral', 3, 6, 'tetszőleges súly, legalább 6 karonként'] ] },
        { k:'6', n:'CBum · Láb 2', cel:'négyfejű, vádli', leiras:'Utána 15 perc lépcsőzőgép (pulzus 110–115)', gy:[
            ['Guggolás', 4, '8-10', 'előtte 3 bemelegítő · a 4. szett nehéz, 4–6'],
            ['Lábtoló', 2, 0, '40 mp folyamatosan · szuperszett: vádli a lábtolón'],
            ['Vádli lábtolón', 2, 0, 'bukásig · szuperszett: lábtolás'],
            ['Combközelítés ülve', 4, '10-12'],
            ['Álló vádli', 4, '10-12'],
            ['Lábnyújtás', 4, '10-12', 'a 3–4. szett tripla vetkőzősorozat'] ] },
      ] },
    { id:'cbum-bro', n:'Chris Bumstead · Bro split (2020)', forras:'Shop.Builder, 2022',
      al:'8 napos ciklus', leiras:'8 napos ciklus, izomcsoportonként egy nap. Alapgyakorlatnál bemelegítés után 2 munkaszett: az első nehéz, a második intenzitásnövelővel (vetkőző, szuperszett). Izolációnál legfeljebb 3.',
      ciklus:true, het:['cbum-bro-1','cbum-bro-2','cbum-bro-3','','cbum-bro-5','cbum-bro-6','cbum-bro-7',''],
      sablonok:[
        { k:'1', n:'CBum · Mell + tricepsz', cel:'1. nap', leiras:'Két nyomó gyakorlat, egy tárogatás, a végén 1–2 tricepsz izoláció', gy:[
            ['Fekvenyomás', 2, 0, '1 nehéz + 1 intenzitásnövelős'], ['Ferde pados mellnyomógép', 2, 0, '1 nehéz + 1 intenzitásnövelős'],
            ['Tárogatás', 3, '10-12'], ['Tricepsznyújtás fej mögött', 3, '10-12'] ] },
        { k:'2', n:'CBum · Négyfejű + vádli', cel:'2. nap', leiras:'Nagy súlyos guggolás és lábtoló, lábnyújtás, ülő vagy álló vádli', gy:[
            ['Guggolás', 2, 0, '1 nehéz + 1 intenzitásnövelős'], ['Lábtoló', 2, 0, '1 nehéz + 1 intenzitásnövelős'],
            ['Lábnyújtás', 3, '10-12'], ['Ülő vádli', 3, '10-12', 'vagy álló vádli'] ] },
        { k:'3', n:'CBum · Hát + bicepsz', cel:'3. nap', leiras:'Evező jellegű gyakorlatok a hát vastagítására, majd pár bicepsz gyakorlat', gy:[
            ['Melltámaszos evezés kézisúlyzóval', 2, 0, '1 nehéz + 1 intenzitásnövelős'], ['Evezés gépen', 3, '10-12'],
            ['Döntött pados karhajlítás', 3, '10-12', 'a kedvenc bicepsz gyakorlata'] ] },
        { k:'5', n:'CBum · Váll + felső mell', cel:'5. nap', leiras:'Teljes válledzés (elülső, oldalsó, hátsó), aztán 1–2 izoláció a felső mellre', gy:[
            ['Vállból nyomás', 2, 0, '1 nehéz + 1 intenzitásnövelős'], ['Oldalemelés', 3, '10-12', 'a kedvenc vállgyakorlata'],
            ['Hátsó váll tárogatás', 3, '10-12'], ['Ferde pados mellnyomógép', 3, '10-12'], ['Pec deck', 3, '10-12'] ] },
        { k:'6', n:'CBum · Combhajlító + hátszélesség', cel:'6. nap', leiras:'Főleg combhajlító nap nehéz merevlábas felhúzással, utána lehúzás vagy húzódzkodás', gy:[
            ['Merevlábas felhúzás', 2, 0, '1 nehéz + 1 intenzitásnövelős'], ['Lábhajlítás fekve', 3, '10-12'],
            ['Húzódzkodás', 3, 0, 'vagy lehúzás gépen'] ] },
        { k:'7', n:'CBum · Kar', cel:'7. nap', leiras:'Külön kar nap. A cikk nem sorolja fel a gyakorlatokat – ezek a PPL tervéből vannak, cseréld nyugodtan.', gy:[
            ['Döntött pados karhajlítás', 3, '10-12'], ['Kalapács bicepsz', 3, '10-12'],
            ['Szűk fogású fekvenyomás', 3, '8-10'], ['Tricepsznyújtás fej mögött', 3, '10-12'] ] },
      ] },
];
const ezIsmBe = v => { const m = String(v ?? '').match(/(\d+)\s*[-–]\s*(\d+)/); if(m){ const a = +m[1], b = +m[2]; return a < b ? [a, b] : [b, 0]; } return [Math.round(ezSzam(v)) || 0, 0]; };
const ezNevKulcs = n => { const k = String(n || '').trim().toLowerCase(); return EZ_PROG_ALIAS[k] || k; };
// A program sablonjai a saját törzsbe – a gyakorlatokat név szerint párosítjuk, a hiányzókat felvesszük.
function ezProgramHozzaad(pid){
    const p = EZ_PROGRAMOK.find(x => x.id === pid); if(!p) return [0, 0];
    const t = ezAdat.torzs, lib = t.gyakorlatok || (t.gyakorlatok = []);
    let ujGy = 0;
    const gid = nev => {
        const k = ezNevKulcs(nev), van = lib.find(g => ezNevKulcs(g.n) === k);
        if(van) return van.id;
        const [tip, kat, lep] = EZ_PROG_GYAK[nev] || ['sulyism', ezGyakKatTipp(nev)];
        const g = ezTiszta({ id: 'g' + ezUjId(), n: nev, tip, kat, lep }); lib.push(g); ujGy++; return g.id;
    };
    const ujSab = p.sablonok.filter(x => !t.sablonok.some(s => s.id === p.id + '-' + x.k)).map(x => ezTiszta({
        id: p.id + '-' + x.k, prog: p.id, n: x.n, sport: 'ero', cel: x.cel, leiras: x.leiras,
        gyak: x.gy.map(([nev, sz, ism, megj]) => { const [a, b] = ezIsmBe(ism); return ezTiszta({ gid: gid(nev), sz, ism: a, ism2: b, megj }); }) }));
    t.sablonok = [...t.sablonok, ...ujSab];
    ezMent('torzs');
    return [ujSab.length, ujGy];
}
const EZ_NAP   = ['Hétfő','Kedd','Szerda','Csütörtök','Péntek','Szombat','Vasárnap'];
const EZ_NAP_R = ['H','K','Sze','Cs','P','Szo','V'];
const EZ_HO    = ['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
const EZ_HO_R  = ['jan.','febr.','márc.','ápr.','máj.','jún.','júl.','aug.','szept.','okt.','nov.','dec.'];
const EZ_ALL   = { ok:'Teljesítve', resz:'Részben', ki:'Kihagyva', jel:'Nincs jelölve', terv:'Tervezett', pih:'Pihenő', var:'Strava-igazolásra vár' };

const ezUid = () => (window.sfCurrentUser && window.sfCurrentUser.uid) || '';
const ezMasNezet = () => !!(window.sfViewedUid && window.sfViewedUid !== ezUid());
// Dátum "YYYY-MM-DD" szövegként – helyi idő szerint, időzóna-csúszás nélkül.
const ezD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ezS = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ezMa = () => ezS(new Date());
const ezPlusz = (s, n) => { const d = ezD(s); d.setDate(d.getDate() + n); return ezS(d); };
const ezNapIdx = s => (ezD(s).getDay() + 6) % 7;
const ezHetfo = s => ezPlusz(s, -ezNapIdx(s));
const ezHet7 = h => [0,1,2,3,4,5,6].map(i => ezPlusz(h, i));
const ezRovidD = s => { const d = ezD(s); return `${EZ_HO_R[d.getMonth()]} ${d.getDate()}.`; };
const ezHetCim = h => {
    const a = ezD(h), b = ezD(ezPlusz(h, 6));
    return a.getMonth() === b.getMonth() ? `${EZ_HO_R[a.getMonth()]} ${a.getDate()}–${b.getDate()}.` : `${ezRovidD(h)} – ${ezRovidD(ezPlusz(h, 6))}`;
};
const ezKm = x => String(Math.round(x * 10) / 10).replace('.', ',');
const ezIdo = p => { p = Math.round(p); return p >= 60 ? `${Math.floor(p / 60)} ó ${p % 60} p` : `${p} p`; };
const ezSzam = v => { const n = parseFloat(String(v || '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
const ezUjId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// A Firestore nem fogad undefined mezőt – az üreseket kidobjuk.
const ezTiszta = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 0));
const ezSp = k => EZ_SPORT[k] || EZ_SPORT.egy;
const ezIk = (sport, cls, n) => `<i class="ez-ik sz-${ezSp(sport)[1]}${cls ? ' ' + cls : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${typeof ezIkP === 'function' ? ezIkP(sport, n) : ezSp(sport)[2]}"/></svg></i>`;
const ezCel = e => [e.perc ? `${e.perc} perc` : '', e.km ? `${ezKm(e.km)} km` : '', e.cel || ''].filter(Boolean).join(' · ') || '—';

// ---- betöltés / mentés ----
let ezAdat = {};             // 'torzs' | '2026' → adat
let ezHiba = new Set();      // ezek nem jöttek le a szerverről → csak helyben mentünk, hogy ne írjuk felül
let ezAdatUid = null;
const ezLKey = k => `sf_edzes_${ezUid()}_${k}`;
// A Strava-profil ('strava') és a leszinkronizált aktivitások ('sv2026'). A
// Strava-függvények (functions/) adják őket, az app menti a Firestore-ba.
// Ha nem jönnek le, az nem adatvesztés – egy szinkron újra előállítja –, ezért
// ezekre nem írjuk ki a "csak helyben mentünk" figyelmeztetést.
const ezCsakSzerver = k => k === 'strava' || k.startsWith('sv');
const ezStravaKapcs = () => !!(ezAdat.strava && ezAdat.strava.athleteId);
let ezToltes = {};           // a folyamatban lévő betöltések – ugyanazt a kulcsot egyszerre csak egyszer kérjük le
function ezCacheEllenor(){ if(ezAdatUid !== ezUid()){ ezAdat = {}; ezHiba = new Set(); ezToltes = {}; ezKesik.clear(); ezAdatUid = ezUid(); } }
// Két egyidejű betöltés (pl. szinkron és újrarajzolás) ugyanarra a kulcsra
// ugyanazt az objektumot kapja – különben a később érkező, régebbi példány
// felülírná azt, amibe a másik már beleírt.
function ezBetolt(k){
    ezCacheEllenor();
    if(ezAdat[k]) return Promise.resolve(ezAdat[k]);
    return ezToltes[k] || (ezToltes[k] = ezBetoltSzerverrol(k).finally(() => { delete ezToltes[k]; }));
}
// Ha a szerver lassan válaszol, a helyi másolattal dolgozunk (lásd SF_VAR_MS); ezek a
// kulcsok ilyenkor csak helyben mentődnek, a válasz megérkezésekor töltjük fel őket.
const ezKesik = new Set();
async function ezBetoltSzerverrol(k){
    const kiee = ezAdatUid;
    const helyi = store.load(ezLKey(k), null);
    let adat = helyi;
    const uid = ezUid();
    if(uid && typeof window.sfGetEdzesStrict === 'function'){
        const szerver = sfEredmeny(window.sfGetEdzesStrict(uid, k));
        const r = helyi ? await sfVarakozik(szerver) : await szerver;
        if(!r){
            const obj = ezNormal(k, helyi);
            if(kiee !== ezAdatUid) return obj;
            ezAdat[k] = obj; ezKesik.add(k);
            const pill = JSON.stringify(obj);
            szerver.then(r2 => {
                if(kiee !== ezAdatUid || ezAdat[k] !== obj) return;
                ezKesik.delete(k);
                if(!r2.ok){ ezHiba.add(k); console.warn('Edzésnapló betöltése sikertelen:', r2.e); return; }
                ezHiba.delete(k);
                if(!r2.v && !ezCsakSzerver(k)){ if(JSON.stringify(obj) !== pill) ezMent(k); return; }
                const m = sfKesoBeolvaszt(obj, pill, ezNormal(k, r2.v));
                if(m === 'fesult') ezMent(k); else if(m) sfHelyiMasolat(ezLKey(k), obj);
            });
            return obj;
        }
        if(r.ok){ if(r.v || ezCsakSzerver(k)) adat = r.v; ezHiba.delete(k); sfHelyiMasolat(ezLKey(k), r.v || adat || {}); }
        else { ezHiba.add(k); console.warn('Edzésnapló betöltése sikertelen:', r.e); }
    }
    adat = ezNormal(k, adat);
    if(kiee !== ezAdatUid) return adat;         // közben felhasználót váltottak – ne keverjük össze
    return (ezAdat[k] = adat);
}
function ezNormal(k, adat){
    adat = adat && typeof adat === 'object' ? adat : {};
    if(k === 'torzs'){
        if(!Array.isArray(adat.sablonok)) adat.sablonok = EZ_ALAP_SABLON.map(x => ({ ...x }));
        if(!Array.isArray(adat.versenyek)) adat.versenyek = [];
        if(!Array.isArray(adat.gyakorlatok)){
            // első alkalom a gyakorlatnaplóval: alapkészlet, és a "teljes test" sablon kap gyakorlatokat
            adat.gyakorlatok = EZ_ALAP_GYAK.map(x => ({ ...x }));
            const s5 = adat.sablonok.find(x => x.id === 's5');
            if(s5 && !s5.gyak) s5.gyak = EZ_ALAP_S5_GYAK.map(x => ({ ...x }));
        }
    }
    else if(k !== 'strava' && (!adat.napok || typeof adat.napok !== 'object')) adat.napok = {};
    return adat;
}
const ezEvekBetolt = (...napok) => Promise.all([...new Set(napok.map(s => s.slice(0, 4)))]
    .flatMap(y => ezStravaKapcs() ? [ezBetolt(y), ezBetolt('sv' + y)] : [ezBetolt(y)]));
// nincsGc: a naptárból átvett változás mentése – ilyenkor nem indítunk újabb szinkront
function ezMent(k, nincsGc){
    const adat = ezAdat[k]; if(!adat) return;
    store.save(ezLKey(k), adat);
    const uid = ezUid();
    if(uid && !ezHiba.has(k) && !ezKesik.has(k) && typeof window.sfSaveEdzes === 'function')
        window.sfSaveEdzes(uid, k, adat).catch(e => alert('Az edzés mentése a szerverre nem sikerült: ' + (e.message || e)
            + '\n\nA böngésződben megmaradt, de másik eszközön nem fog látszani.'));
    if(/^\d{4}$/.test(k) && !nincsGc) ezGcIdozit();
}

// ---- Google Naptár: az edzések az "Edzés" naptárba ----
// A naptár a törzsben van (torzs.naptar = {id, nev} vagy {ki:true}). Ha még
// nincs választva, az "edz" nevű, írható naptárat magától kiválasztjuk.
// Az ablak: 7 nap vissza, 60 nap előre – a régebbi bejegyzésekhez nem nyúlunk.
const EZ_GC_VISSZA = 7, EZ_GC_ELORE = 60;
const EZ_GC_ALAPIDO = '18:00';             // ha az edzésnek nincs időpontja (a kártyán átállítható)
let ezGcAllapot = '', ezGcFut = null, ezGcUjra = false, ezGcUtolso = 0, ezGcTimer = null;
const ezGcNaptar = () => (ezAdat.torzs && ezAdat.torzs.naptar) || null;
// Melyik naptárat ajánljuk / választjuk magától: elsőként a "Sport", utána az "Edzés"-féle nevűt.
const EZ_GC_NEV_RE = [/sport/i, /edz|training|workout|fitness/i];
const ezGcJavasolt = nev => EZ_GC_NEV_RE.some(r => r.test(nev));
// A naptárban: "Sport (milyen)" – pl. Futás (Könnyű futás), Bicikli (Gravel). Ha a név csak a sportot ismétli, zárójel nélkül.
const EZ_GC_SPORT = { bri: 'Bicikli' };
function ezGcCim(e){
    const sp = EZ_GC_SPORT[e.sport] || (EZ_SPORT[e.sport] || EZ_SPORT.egy)[0];
    const n = String(e.n || '').trim();
    // „Egyéb” sportnál a saját neve megy a naptárba (pl. „Foci - Kispálya”), nem „Egyéb (Foci)”
    if((e.sport === 'egy' || !EZ_SPORT[e.sport]) && n) return n;
    return !n || n.toLowerCase() === sp.toLowerCase() || n.toLowerCase() === (EZ_SPORT[e.sport] || [''])[0].toLowerCase() ? sp : `${sp} (${n})`;
}
function ezGcIdozit(){
    const n = ezGcNaptar(); if(!n || !n.id) return;
    clearTimeout(ezGcTimer); ezGcTimer = setTimeout(() => ezGcSzinkron(), 4000);
}
async function ezGcAuto(){
    if(ezGcNaptar() || typeof window.sfCalLista !== 'function') return;
    let l = null; try { l = await window.sfCalLista(); } catch(e){}
    const jo = l ? l.filter(c => c.iras && !c.primary) : [];
    const t = jo.find(c => EZ_GC_NEV_RE[0].test(c.nev)) || jo.find(c => EZ_GC_NEV_RE[1].test(c.nev));
    // nincs külön Sport naptár: a fő naptárba, Sport típusú eseményként
    const fo = l && l.find(c => c.primary);
    if(!ezGcNaptar() && (t || fo)){ ezAdat.torzs.naptar = t ? { id: t.id, nev: t.nev } : { id: 'primary', nev: fo.nev }; ezMent('torzs'); }
}
// A beállított Sport naptár megszűnt (pl. összevonás után törölve): a fő naptárra váltunk. Munkamenetenként egyszer nézzük.
let ezGcNaptarNezve = false;
async function ezGcNaptarEllenor(){
    const n = ezGcNaptar(); if(ezGcNaptarNezve || !n || !n.id || n.id === 'primary' || typeof window.sfCalLista !== 'function') return;
    let l = null; try { l = await window.sfCalLista(); } catch(e){ return; }
    if(!l || !l.length) return;
    ezGcNaptarNezve = true;
    if(l.some(c => c.id === n.id && c.iras)) return;
    const fo = l.find(c => c.primary);
    ezAdat.torzs.naptar = { id: 'primary', nev: fo ? fo.nev : 'Saját naptár', ido: n.ido };
    ezAdat.torzs.gcSz = {};   // az új naptárban még nincs semmi tőlünk – minden edzés újra kiíródik
    ezMent('torzs');
}
// Ami egy edzésből a naptárba kerül (cím, nap, időpont, hossz, leírás).
function ezGcTetel(d, e, n){
    const a = ezAll(e, d);
    const jel = { ok: '✅ ', resz: '◐ ', ki: '❌ ' }[a] || '';
    const cel = ezCel(e), er = ezEr(e, d);
    // Időpont: a Strava-aktivitás valódi kezdete és hossza, ha igazolta; különben a tervezett idő, végül az alapidőpont.
    const akt = er.src === 'strava' && er.akt && er.akt.length ? er.akt[0] : null;
    const ido = ezIdoOk(akt && akt.ido) || ezIdoOk(e.ido) || ezIdoOk(n.ido) || EZ_GC_ALAPIDO;
    const perc = Math.max(10, Math.round((akt && (er.tp || akt.perc)) || e.perc || 60));
    return { kulcs: d + '|' + e.id, datum: d, ido, perc, cim: jel + ezGcCim(e),
        leiras: [cel !== '—' ? cel : '', e.leiras || '', 'Sikerfüzet · edzésnapló'].filter(Boolean).join('\n') };
}
// ---- Naptár → app ----
// A naptárban mozgatott, átírt (cím, időpont, hossz) edzést átvesszük, a kézzel
// felvett eseményt edzésként beemeljük, a naptárból törölt tervezett edzést töröljük.
// Hogy egy eltérés a naptárban vagy az appban keletkezett-e, azt az esemény
// módosítási ideje dönti el: ha a legutóbbi sikeres szinkron UTÁN változott, a
// naptárbeli az újabb. (Az app a saját változását pár másodpercen belül kiírja.)
const ezGcCimTiszta = c => String(c || '').replace(/^(✅|◐|❌)\s*/u, '').trim();
function ezGcSportSzobol(sz){
    const t = String(sz || '').toLowerCase();
    return /fut|run/.test(t) ? 'fut' : /bicikli|kerékpár|bringa|bike|ride|gravel|mtb/.test(t) ? 'bri' : /úsz|usz|swim/.test(t) ? 'usz'
        : /erősít|erosit|konditerem|edzőterem|gym|súlyz|push|pull|láb nap/.test(t) ? 'ero' : /mobilit|jóga|joga|yoga|nyújt|henger/.test(t) ? 'mob'
        : /hyrox/.test(t) ? 'hyr' : /triatlon/.test(t) ? 'tri' : /duatlon/.test(t) ? 'dua' : /pihen/.test(t) ? 'pih' : '';
}
// "Sport (név)" vagy csak "név" → az edzés mezői; ha a név egy sablon neve, a sablonból.
function ezGcCimbol(cim){
    const m = cim.match(/^(.+?)\s*\((.+)\)\s*$/), spSzo = (m ? m[1] : cim).trim(), nev = (m ? m[2] : cim).trim();
    const sabok = (ezAdat.torzs && ezAdat.torzs.sablonok) || [], kis = x => String(x || '').trim().toLowerCase();
    const sab = sabok.find(x => kis(x.n) === kis(nev)) || sabok.find(x => kis(x.n) === kis(cim));
    const sport = ezGcSportSzobol(spSzo) || ezGcSportSzobol(nev);
    if(sab && (!sport || sport === sab.sport))
        return { sid: sab.id, n: sab.n, sport: sab.sport, perc: sab.perc, km: sab.km, cel: sab.cel, leiras: sab.leiras, gyak: sab.gyak && sab.gyak.length ? sab.gyak.map(x => ({ ...x })) : undefined, sablonbol: true };
    const sp = sport || 'egy';
    return { sid: undefined, n: m ? nev : cim, sport: sp, km: undefined, cel: undefined, leiras: undefined, gyak: undefined };
}
async function ezGcBehuz(esemenyek, all, n, tol, ig){
    const app = new Map();
    for(let d = tol; d <= ig; d = ezPlusz(d, 1)) for(const e of ezNapLista(d)) if(e.id && e.sport !== 'pih') app.set(e.id, { d, e });
    const latott = new Set(), valt = new Set();
    const athelyez = (regiNap, ujNap, e) => {
        ezNapSet(regiNap, ezNapLista(regiNap).filter(x => x.id !== e.id));
        ezNapSet(ujNap, ezIdoRend([...ezNapLista(ujNap).filter(x => x.id !== e.id), e]));
        valt.add(regiNap.slice(0, 4)); valt.add(ujNap.slice(0, 4));
    };
    for(const ev of esemenyek){
        if(ev.datum < tol || ev.datum > ig) continue;
        const id = ev.kulcs ? ev.kulcs.split('|').pop() : '';
        if(id){
            latott.add(id);
            const x = app.get(id); if(!x) continue;                 // az appban törölték – a kiírás törli a naptárból is
            const t = ezGcTetel(x.d, x.e, n), cim = ezGcCimTiszta(ev.cim);
            const cimValt = cim !== ezGcCimTiszta(t.cim), idoValt = !ev.egesz && ev.ido !== t.ido, percValt = !ev.egesz && ev.perc !== t.perc;
            if(ev.datum === t.datum && !cimValt && !idoValt && !percValt) continue;
            if(all.ido && ev.frissitve <= all.ido + 5000) continue;   // nem a naptárban változott – az app változását írjuk ki
            let e = { ...x.e };
            if(cimValt){ const c = ezGcCimbol(cim); delete c.sablonbol; e = { ...e, ...c }; }
            if(idoValt) e.ido = ev.ido;
            if(percValt) e.perc = ev.perc;
            e = ezTiszta(e);
            athelyez(x.d, ev.datum, e);
        } else {
            // kézzel felvett esemény a Sport naptárban → új tervezett edzés
            const c = ezGcCimbol(ezGcCimTiszta(ev.cim)); if(!ev.cim || c.sport === 'pih') continue;
            delete c.sablonbol;
            const e = ezTiszta({ ...c, id: ezUjId(), st: 'terv', ido: ev.egesz ? undefined : ev.ido, perc: ev.egesz ? c.perc : ev.perc });
            try { await window.sfEdzesNaptarJelol(n.id, ev.gid, ev.datum + '|' + e.id); } catch(err){ console.warn('Naptár-esemény jelölése sikertelen:', err); continue; }
            await ezEvekBetolt(ev.datum);
            ezNapSet(ev.datum, ezIdoRend([...ezNapLista(ev.datum), e])); valt.add(ev.datum.slice(0, 4));
            latott.add(e.id);
        }
    }
    // a naptárból törölt, még csak tervezett edzés (amelyik a legutóbbi szinkronkor ott volt)
    const voltIds = new Set(all.ids || []);
    for(const [id, x] of app) if(!latott.has(id) && voltIds.has(id) && (!x.e.st || x.e.st === 'terv') && !ezAppRogzitve(x.e) && !(x.e.naplo || []).length){
        ezNapSet(x.d, ezNapLista(x.d).filter(y => y.id !== id)); valt.add(x.d.slice(0, 4));
    }
    return valt;
}
async function ezGcSzinkron(kezi){
    if(ezMasNezet() || typeof window.sfEdzesNaptarSzinkron !== 'function') return;
    if(ezGcFut){ ezGcUjra = true; return ezGcFut; }
    ezGcFut = (async () => {
        await ezBetolt('torzs');
        if(!ezGcNaptar()) await ezGcAuto(); else await ezGcNaptarEllenor();
        const n = ezGcNaptar(); if(!n || !n.id) return;
        const ma = ezMa(), tol = ezPlusz(ma, -EZ_GC_VISSZA), ig = ezPlusz(ma, EZ_GC_ELORE);
        await ezEvekBetolt(tol, ig);
        const all = ezAdat.torzs.gcSz || {};
        try {
            // 1) naptár → app
            let valt = new Set();
            if(typeof window.sfEdzesNaptarOlvas === 'function'){
                // csak a szerverről friss évekbe írunk vissza – különben egy régi helyi példányt mentenénk
                if([...new Set([tol, ig].map(x => x.slice(0, 4)))].every(y => !ezHiba.has(y) && !ezKesik.has(y)))
                    valt = await ezGcBehuz(await window.sfEdzesNaptarOlvas(n.id, tol, ezPlusz(ig, 1)), all, n, tol, ig);
                valt.forEach(y => ezMent(y, true));
            }
            // 2) app → naptár
            const tetelek = [];
            for(let d = tol; d <= ig; d = ezPlusz(d, 1)) for(const e of ezNapLista(d)){
                if(e.sport === 'pih' || !e.id) continue;
                tetelek.push(ezGcTetel(d, e, n));
            }
            const r = await window.sfEdzesNaptarSzinkron(n.id, tetelek, tol, ezPlusz(ig, 1));
            ezAdat.torzs.gcSz = { ido: Date.now(), ids: tetelek.map(t => t.kulcs.split('|').pop()) };
            ezMent('torzs');
            ezGcUtolso = Date.now();
            const v = [valt.size && 'a naptár változásai átvéve', r.uj && `${r.uj} új`, r.mod && `${r.mod} frissítve`, r.tor && `${r.tor} törölve`].filter(Boolean).join(', ');
            ezGcAllapot = `Utolsó szinkron: ${new Date().toTimeString().slice(0, 5)}${v ? ' · ' + v : ' · minden naprakész'}.`;
            if(valt.size && prvLap('edzes')) renderEdz();
        } catch(e){
            ezGcAllapot = e && e.kod === 'token' ? 'Nincs Google Naptár kapcsolat – nyisd meg egyszer a Naptárat, vagy jelentkezz be újra.'
                : 'A szinkron nem sikerült: ' + ((e && e.message) || e);
            if(kezi) alert(ezGcAllapot);
        }
    })().finally(() => {
        ezGcFut = null;
        const k = document.getElementById('ezGcAll'); if(k) k.textContent = ezGcAllapot;
        if(ezGcUjra){ ezGcUjra = false; ezGcIdozit(); }
    });
    return ezGcFut;
}
function ezGcKartya(){
    const n = ezGcNaptar();
    return `<section class="ez-gc-k">
        <b>Google Naptár${n && n.id ? ' · ' + esc(n.nev || '') : ''}</b>
        <span>${n && n.id ? `Kétirányú szinkron (7 nap vissza, 60 nap előre): az edzéseid időpontra kerülnek ebbe a naptárba, és ha a naptárban mozgatsz, átírsz vagy új eseményt veszel fel, az ide is átjön. A Strava által igazolt edzés a valódi kezdési idővel és hosszal.`
            : n && n.ki ? 'Kikapcsolva – az edzések nem kerülnek a Google Naptárba.'
            : 'Az edzéseid bekerülhetnek a Google „Sport” naptáradba. Válaszd ki a naptárat.'}</span>
        ${n && n.id ? `<label class="ez-gc-ido">Ha az edzésnek nincs időpontja: <input type="time" data-ezgcido value="${esc(n.ido || EZ_GC_ALAPIDO)}" aria-label="Alapidőpont"></label>
            <span id="ezGcAll">${esc(ezGcAllapot)}</span>` : ''}
        <div class="ez-sv-gombok">${n && n.id
            ? `<button type="button" class="ez-sv-gomb ez-gc-gomb" data-ezgcszink>Szinkron most</button><button type="button" class="ez-link" data-ezgcval>Másik naptár</button><button type="button" class="ez-link" data-ezgcki>Kikapcsolás</button>`
            : `<button type="button" class="ez-sv-gomb ez-gc-gomb" data-ezgcval>Naptár kiválasztása</button>`}</div>
    </section>`;
}
async function ezGcValaszt(){
    const ov = ezModal('Sport naptár', `<div id="ezGcLista"><div class="ez-ures kicsi">Naptárak betöltése…</div></div>`,
        `<button type="button" class="btn" data-ezx>Mégse</button>`);
    const host = ov.querySelector('#ezGcLista');
    const rajzol = l => {
        if(!l){
            host.innerHTML = `<p class="ez-gc-sz">A naptáraid listázásához egyszer engedélyezned kell a naptárlista olvasását a Google-fiókodban.</p>
                <button type="button" class="ez-sv-gomb ez-gc-gomb" data-ezgceng>Naptárlista engedélyezése</button>`;
            return;
        }
        const ir = l.filter(c => c.iras);
        const akt0 = (ezGcNaptar() || {}).id, akt = akt0 === 'primary' ? ((ir.find(c => c.primary) || {}).id) : akt0;
        host.innerHTML = `<p class="ez-gc-sz">Válaszd ki, melyik naptárba kerüljenek az edzések. Ha még nincs „Sport” naptárad, a Google Naptárban hozd létre (Egyéb naptárak → +), majd nyisd meg újra ezt az ablakot.</p>
            <div class="ez-valaszto">${ir.map(c => `<button type="button" class="ez-vs${c.id === akt ? ' on' : ''}" data-ezgcid="${esc(c.primary ? 'primary' : c.id)}" data-ezgcnev="${esc(c.nev)}">
                <i class="ez-gc-pont" style="background:${esc(c.szin)}"></i><span><b>${esc(c.nev)}</b><em>${c.primary ? 'Saját naptár' : ezGcJavasolt(c.nev) ? 'Javasolt' : 'Szerkeszthető'}</em></span></button>`).join('')}</div>`;
    };
    ov.addEventListener('click', async e => {
        if(e.target.closest('[data-ezgceng]')){
            try { rajzol(await window.sfCalListaEngedely()); } catch(err){ alert('Az engedélyezés nem sikerült: ' + (err.message || err)); }
            return;
        }
        const b = e.target.closest('[data-ezgcid]'); if(!b) return;
        ezAdat.torzs.naptar = { id: b.dataset.ezgcid, nev: b.dataset.ezgcnev };
        ezMent('torzs'); ov.remove(); renderEdz(); ezGcSzinkron(true);
    });
    let l = null;
    try { l = typeof window.sfCalLista === 'function' ? await window.sfCalLista() : null; } catch(e){}
    rajzol(l);
}
const ezNapLista = s => ((ezAdat[s.slice(0, 4)] || {}).napok || {})[s] || [];
function ezNapSet(s, lista){
    const ev = ezAdat[s.slice(0, 4)]; if(!ev) return;
    if(lista.length) ev.napok[s] = lista; else delete ev.napok[s];
}
// Edzés időpontja ("HH:MM"); a nap edzései idő szerint rendezve (idő nélküliek a végén).
const ezIdoOk = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : '';
const ezIdoRend = l => l.map((e, i) => [e, i]).sort((a, b) => (a[0].ido || '99') .localeCompare(b[0].ido || '99') || a[1] - b[1]).map(x => x[0]);
const ezTetelSablonbol = (s, fel) => ezTiszta({
    id: ezUjId(), sid: s.id, n: s.n, sport: s.sport, st: 'terv',
    perc: fel ? fel.perc : s.perc, km: fel ? fel.km : s.km, cel: fel ? fel.cel : s.cel, leiras: s.leiras,
    ido: fel && fel.ido !== undefined ? (fel.ido || undefined) : s.ido,
    gyak: s.gyak && s.gyak.length ? s.gyak.map(x => ({ ...x })) : undefined,
});

// ---- állapotok ----
// Aznapi Strava-párosítás: a nap tervezett edzéseihez sorban hozzárendeljük a
// sportágukhoz illő aktivitásokat (több is lehet, pl. két futás egy napon). A
// célhoz mért arány dönt: legalább 80% teljesítve, 50–79% részben. Ami
// aktivitás nem illett egyik tervhez sem, az "terven felüli".
// null: a nap nincs leszinkronizálva (vagy a Strava nincs összekötve).
function ezSvNap(s){
    const akt = ((ezAdat['sv' + s.slice(0, 4)] || {}).napok || {})[s];
    if(!ezStravaKapcs() || !Array.isArray(akt)) return null;
    const hasznalt = new Set(), par = new Map(), lista = ezNapLista(s);
    // kézi párosítás (e.svk: Strava-aktivitás azonosítók): elsőbbséget kap, sportágtól függetlenül
    // (pl. focit terveztél, de HIIT lett belőle – a validálásnál összevontad a kettőt)
    for(const e of lista){
        if(!Array.isArray(e.svk) || !e.svk.length) continue;
        const l = akt.filter(a => !hasznalt.has(a.id) && e.svk.includes(String(a.id)));
        if(!l.length) continue;
        l.forEach(a => hasznalt.add(a.id));
        const perc = l.reduce((x, a) => x + (a.perc || 0), 0), km = l.reduce((x, a) => x + (a.km || 0), 0);
        par.set(e.id, { akt: l, perc, km, arany: 1, kezi: true });
    }
    for(const e of lista){
        if(e.sport === 'pih' || par.has(e.id)) continue;
        // az „Egyéb” sportág (pl. foci) azokat az aktivitásokat fogadja el, amelyek egyik mért sportághoz sem tartoznak
        const l = akt.filter(a => !hasznalt.has(a.id) && (e.sport === 'egy' ? ezTipSport(a.tip) === 'egy' : (EZ_STRAVA[e.sport] || []).includes(a.tip)));
        l.forEach(a => hasznalt.add(a.id));
        const perc = l.reduce((x, a) => x + (a.perc || 0), 0), km = l.reduce((x, a) => x + (a.km || 0), 0);
        par.set(e.id, { akt: l, perc, km, arany: !l.length ? 0 : e.perc ? perc / e.perc : e.km ? km / e.km : 1 });
    }
    return { par, extra: akt.filter(a => !hasznalt.has(a.id)) };
}
// Egy tervezett edzés eredménye. A "kihagyom" jelölés mindig nyer. A kézi
// "kész/részben" csak ott áll meg magában, ahol a Strava nem tud igazolni
// (nincs összekötve, a nap nincs leszinkronizálva, a sportágat nem méri, vagy
// az edzést szettenként az appban rögzítetted); egyébként a Strava dönt, és
// egyező aktivitás nélkül a jelölés "igazolásra vár" (múlt napnál: kihagyva).
// Jelölés nélkül: Strava, ha az sincs, és a nap elmúlt: "Nincs jelölve".
const ezAppRogzitve = e => !!(e.vege && Array.isArray(e.naplo) && e.naplo.length);
function ezEr(e, s){
    if(e.sport === 'pih') return { a: 'pih' };
    if(e.st === 'ki') return { a: 'ki', src: 'kez', tp: e.tp, tk: e.tk };
    const kezi = e.st === 'ok' || e.st === 'resz';
    const mult = s < ezMa(), sv = ezSvNap(s), p = sv && sv.par.get(e.id);
    // „Egyéb” sportág (pl. foci): ha a Strava talált hozzá aktivitást, igazolja; ha nem, a kézi jelölés marad
    // kézzel összevont Strava-aktivitás: a Strava igazolja (a kézi „részben” jelölés megmarad)
    if(p && p.kezi && p.akt.length) return { a: e.st === 'resz' ? 'resz' : 'ok', src: 'strava', tp: p.perc, tk: p.km, akt: p.akt, kezi, par: 1 };
    if(kezi && e.sport === 'egy' && p && p.akt.length && !ezAppRogzitve(e))
        return { a: e.st, src: 'strava', tp: p.perc, tk: p.km, akt: p.akt, kezi };
    if(kezi && !(sv && EZ_STRAVA[e.sport] && !ezAppRogzitve(e))) return { a: e.st, src: 'kez', tp: e.tp, tk: e.tk };
    const nincs = kezi ? (mult ? 'ki' : 'var') : (mult ? 'ki' : 'terv');
    if(p && p.akt.length)
        return { a: p.arany >= 0.8 ? 'ok' : p.arany >= 0.5 ? 'resz' : nincs, src: 'strava', tp: p.perc, tk: p.km, akt: p.akt, kezi };
    if(kezi) return { a: nincs, src: 'strava', akt: [], kezi };
    if(sv && mult) return { a: 'ki', src: 'strava', akt: [] };
    return { a: mult ? 'jel' : 'terv' };
}
const ezAll = (e, s) => ezEr(e, s).a;
const ezAllCim = er => EZ_ALL[er.a] + (er.src === 'strava' && er.akt && er.akt.length && er.a !== 'terv' && er.a !== 'var' ? ' · Strava által validálva' : '');
// A nap összesített állapota a naptárhoz és a heti pöttyökhöz. Ha nem volt
// terv (vagy csak pihenő), de a Strava szerint edzettél: "terven felüli".
function ezNapAll(s){
    const l = ezNapLista(s), sv = s <= ezMa() ? ezSvNap(s) : null;
    const extra = !!(sv && sv.extra.length);
    if(!l.length) return extra ? 'extra' : 'ures';
    const a = l.map(e => ezAll(e, s)).filter(x => x !== 'pih');
    if(!a.length) return extra ? 'extra' : 'pih';
    if(a.every(x => x === 'ok')) return 'ok';
    if(a.some(x => x === 'ok' || x === 'resz')) return 'resz';
    if(a.every(x => x === 'ki' || x === 'jel')) return 'ki';
    return 'terv';
}
function ezStat(napok){
    const r = { n:0, ok:0, resz:0, ki:0, terv:0, perc:0, km:0 };
    for(const s of napok) for(const e of ezNapLista(s)){
        const er = ezEr(e, s), a = er.a; if(a === 'pih') continue;
        r.n++; r[a === 'jel' ? 'ki' : a === 'var' ? 'terv' : a]++;
        if(a === 'ok' || a === 'resz'){ r.perc += ezTenyPerc(e, er); r.km += ezTenyKm(e, er); }
    }
    return r;
}
// Tényleges idő / táv: a Strava mérése vagy a kézzel beírt érték; kézi
// "teljesítve" jelölésnél, ha nem írtál be semmit, a terv.
const ezTenyPerc = (e, er) => er.tp || (er.a === 'ok' && er.src !== 'strava' ? e.perc || 0 : 0);
const ezTenyKm   = (e, er) => er.tk || (er.a === 'ok' && er.src !== 'strava' ? e.km || 0 : 0);
const ezAktSzoveg = a => [a.perc ? `${a.perc} perc` : '', a.km ? `${ezKm(a.km)} km` : ''].filter(Boolean).join(' · ');
function ezTeny(e, er){
    const t = ezTeny0(e, er), db = ezSzettDb(e);
    return db ? `${t === '—' ? '' : t + ' · '}${db} szett` : t;
}
function ezTeny0(e, er){
    const a = er.a;
    if(er.src === 'strava') return er.akt.length ? `Strava · ${ezAktSzoveg({ perc: er.tp, km: er.tk }) || er.akt[0].n}`
        : er.kezi ? 'kézzel jelölve · nincs egyező Strava-aktivitás' : 'nincs Strava-aktivitás';
    if(a === 'ok' || a === 'resz'){
        const t = ezAktSzoveg({ perc: er.tp, km: er.tk });
        return t ? `kézzel · ${t}` : 'kézzel jelölve';
    }
    return { ki:'kihagyva', jel:'nincs jelölve', pih:'—', terv:'—' }[a] || '—';
}
function ezSzabaly(e){
    const tip = EZ_STRAVA[e.sport];
    if(!tip) return 'Ezt a sportágat a Strava nem igazolja – kézzel jelölöd.';
    const min = e.perc ? `legalább <b>${Math.round(e.perc * 0.8)} perc</b>` : e.km ? `legalább <b>${ezKm(e.km * 0.8)} km</b>` : 'bármilyen hosszú';
    return `Aznap rögzített <b>${esc(tip.slice(0, 3).map(ezTipNev).join(', '))}</b> aktivitás, ${min} (a terv 80%-a). 50–79% között „részben”.`;
}

// ---- nézet ----
let ezTab = 'ma', ezHet = null, ezHo = null;
// A heti blokk: napcsík + "Nap" (a kiválasztott nap részletei) vagy "Hét" (kompakt napsorok).
// '' = csak a napcsík látszik (alapból), 'nap' = a kiválasztott nap részletei.
let ezHetMod = store.load('sf_ez_hetmod2', '') === 'nap' ? 'nap' : '', ezHetNap = null;
let ezUz = null;             // { t, hiba } – a fejléc alatti üzenetsáv (Strava-összekötés, szinkron)
async function renderEdz(){
    const body = document.getElementById('edzBody'); if(!body) return;
    if(ezMasNezet()){ body.innerHTML = `<div class="card ez-ures">Az edzésnapló privát – ránézés módban nem látszik.</div>`; return; }
    const ma = ezMa();
    ezHet = ezHet || ezHetfo(ma); ezHo = ezHo || ma.slice(0, 7);
    if(!body.innerHTML) body.innerHTML = sfVaz();
    await Promise.all([ezBetolt('torzs'), ezBetolt('strava')]);
    // Stoa-nézetben a Ma és az Áttekintés egy fül: a Ma a havi naptárat és az összesítőket is mutatja
    const ezOssz = !!(window.stoaAktiv && window.stoaAktiv());
    if(ezOssz && ezTab === 'attek') ezTab = 'terv';
    if(ezTab === 'ma') await ezEvekBetolt(ezHet, ezPlusz(ezHet, 6), ma, ezPlusz(ma, 14), ...(ezOssz ? [ezPlusz(ma, -42), ezPlusz(ma, -366)] : []));
    else if(ezTab === 'attek' || ezTab === 'terv' || (ezOssz && ezTab === 'sablon')) await ezEvekBetolt(ezHo + '-01', ma, ezPlusz(ezHetfo(ma), -7 * 26), ...(typeof ezTvHet !== 'undefined' && ezTvHet ? [ezTvHet, ezPlusz(ezTvHet, 6)] : []));
    else if(ezTab === 'csucs' || ezTab === 'naplo' || ezTab === 'halad' || (ezOssz && ezTab === 'verseny')){
        // Mindenkori csúcsokhoz minden év kell, az első Strava-edzéstől (vagy a lehúzott időszak elejétől).
        const sv = ezAdat.strava || {}, tol = sv.elso || sv.tortenet || ezPlusz(ma, -366), evek = [];
        for(let y = Math.max(2000, +tol.slice(0, 4)); y <= +ma.slice(0, 4); y++) evek.push(y + '-06-01');
        await ezEvekBetolt(...evek, ezPlusz(ma, -366));
    }
    if(ezTab === 'sablon') await ezGyakInfoBetolt();
    const tartalom = ezTab === 'ma' ? ezMaHtml() : ezTab === 'attek' ? ezAttekHtml() : ezTab === 'csucs' ? ezCsucsHtml()
        : ezTab === 'verseny' ? ezVersenyHtml() : ezSablonHtml();
    body.innerHTML = ezFejHtml()
        + (ezUz ? `<div class="ez-uzenet${ezUz.hiba ? ' hiba' : ''}"><span>${esc(ezUz.t)}</span><button type="button" data-ezuzx aria-label="Üzenet bezárása">×</button></div>` : '')
        + ([...ezHiba].some(k => !ezCsakSzerver(k)) ? `<div class="ez-figy">Az edzésnaplót most nem sikerült a szerverről betölteni. Amit módosítasz, csak ezen az eszközön mentődik – frissítsd később az oldalt.</div>` : '')
        // a Ma fülnek saját két oszlopa van (.st-ez); a többi fül gépen jobb oldali panelt kap (lásd ezFulPanelHtml, 10-edzes.js)
        + (ezOssz && typeof ezStFulHtml === 'function' ? ezStFulHtml() : ezTab !== 'ma' && typeof ezFulPanelHtml === 'function' ? `<div class="ez-ket"><div class="ez-ket-b">${tartalom}</div>${ezFulPanelHtml()}</div>` : tartalom)
        + sfAlsoHtml({ id: 'ezTobb', cim: 'Edzés fülei', tobbOn: !ezOssz && ['verseny', 'sablon'].includes(ezTab),
            bal: ezOssz ? [['data-eztab="ma"', 'Ma', 'ma', ezTab === 'ma'], ['data-eztab="terv"', 'Terv', 'naptar', ['terv', 'attek', 'sablon'].includes(ezTab)], ['data-eztab="naplo"', 'Napló', 'tabla', ezTab === 'naplo']]
                : [['data-eztab="ma"', 'Ma', 'ma', ezTab === 'ma'], ['data-eztab="attek"', 'Áttekintés', 'naptar', ezTab === 'attek']],
            jobb: ezOssz ? ['data-eztab="halad"', 'Haladás', 'csucs', ['halad', 'csucs', 'verseny'].includes(ezTab)] : ['data-eztab="csucs"', 'Csúcsok', 'csucs', ezTab === 'csucs'], plusz: { attr: `data-ezuj="${ma}"`, cim: 'Új edzés mára' },
            // mind a négy egy sorban (egy csoport, külön alcím nélkül)
            tobb: [['Továbbiak', [['data-ezauto', 'Automatikus terv', 'naptar', 'időjárás, naptár'], ['data-ezhet', 'Heti terv', 'tabla', 'kézi'],
                   ['data-eztab="verseny"', 'Versenyek', 'verseny', '', ezTab === 'verseny'], ['data-eztab="sablon"', 'Sablonok', 'sablon', 'gyakorlatok', ezTab === 'sablon'],
                   ...(ezOssz ? [['data-eztab="csucs"', 'Csúcsok', 'csucs', 'legjobb idők', ezTab === 'csucs'], ['data-ezhcel', 'Heti cél', 'mero', 'perc vagy km']] : [])]]] });
    // A Csúcsok fül első megnyitásakor a hiányzó legjobb időket magától letölti.
    if(ezTab === 'csucs' && !ezRszAutoVolt && ezStravaKapcs()){ ezRszAutoVolt = true; ezRszFolyamat(5); }
}
function ezFejHtml(){
    const stoa = !!(window.stoaAktiv && window.stoaAktiv());
    // az Egészség (alvás, víz, testsúly) is itt van egy fülként – a saját oldalára visz
    const tabok = ezCsopFulHtml('edz', (stoa ? [['ma','Ma'],['terv','Terv'],['naplo','Napló'],['halad','Haladás']] : [['ma','Ma'],['attek','Áttekintés'],['csucs','Csúcsok'],['verseny','Versenyek'],['sablon','Sablonok']])
        .map(([k, n]) => [k, n, (stoa && typeof ezFulCsop === 'function' ? ezFulCsop() === k : ezTab === k)]));
    let lep = '';
    if(ezTab === 'ma' && !(window.stoaAktiv && window.stoaAktiv())) lep = `<button type="button" class="ez-lep" data-ezlep="-1" aria-label="Előző hét">‹</button><b>${ezHetCim(ezHet)}</b>
        <button type="button" class="ez-lep" data-ezlep="1" aria-label="Következő hét">›</button>
        ${ezHet !== ezHetfo(ezMa()) ? '<button type="button" class="ez-mahet" data-ezlep="0">Ez a hét</button>' : ''}`;
    if(ezTab === 'attek') lep = `<button type="button" class="ez-lep" data-ezlep="-1" aria-label="Előző hónap">‹</button><b>${ezHo.slice(0, 4)}. ${EZ_HO[+ezHo.slice(5, 7) - 1]}</b>
        <button type="button" class="ez-lep" data-ezlep="1" aria-label="Következő hónap">›</button>
        ${ezHo !== ezMa().slice(0, 7) ? '<button type="button" class="ez-mahet" data-ezlep="0">Ez a hónap</button>' : ''}`;
    if(ezTab === 'csucs') lep = `<div class="pz-seg2 ez-cs-ido">${[['mind','Mindenkori'],['iden','Idén'],['90','Utolsó 90 nap']].map(([k, n]) =>
        `<button type="button" data-ezcsido="${k}"${ezCsIdo === k ? ' class="on"' : ''}>${n}</button>`).join('')}</div>`;
    return `<div class="card ez-fej"><b class="ez-cim">Edzés</b>${tabok}
        <span class="ez-hely"></span>${ezTab === 'ma' ? '' : ezStravaKapcs()
            ? `<button type="button" class="ez-strava on" data-ezsvszink title="Szinkron most">Strava · ${esc(ezSzinkIdo())}</button>`
            : `<button type="button" class="ez-strava" data-ezsvcsat>Strava összekötése</button>`}
        ${lep ? `<div class="ez-lepteto">${lep}</div>` : ''}</div>`;
}

// ---- Heti blokk (napcsík; egy napra kattintva a nap részletei) ----
const ezTervSzo = e => [e.perc ? `${e.perc} perc` : '', e.km ? `${ezKm(e.km)} km` : ''].filter(Boolean).join(' · ') || e.cel || '—';
function ezHetBlokk(het, st, ma){
    // Kapszulás napcsík: nap betűje, dátum, alatta a nap edzésének ikonja körben – teli, ha
    // teljesítve, szaggatott, ha tervezett; pihenőnap „Zz”. Több edzésnél darabszám-jelvény,
    // a mai nap fölött kis háromszög.
    const strip = het.map((s, i) => {
        const all = ezNapAll(s), sv = s <= ma ? ezSvNap(s) : null;
        const l = ezIdoRend(ezNapLista(s)).filter(e => e.sport !== 'pih'), db = l.length + (sv ? sv.extra.length : 0);
        const fo = l[0] || (sv && sv.extra[0] ? { sport: ezTipSport(sv.extra[0].tip), n: sv.extra[0].n } : null);
        const vers = ezVersenyekNapon(s).length;
        const ikon = fo ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ezSp(fo.sport)[2]}"/></svg>` : '<span class="zz">z<small>z</small></span>';
        const tele = all === 'ok' || all === 'extra' || all === 'resz';
        const cls = fo ? `sz-${ezSp(fo.sport)[1]}${tele ? ' tele' : all === 'ki' ? ' ki' : ' terv'}` : `pih${s > ma ? ' jovo' : ''}`;
        const cim = l.map(e => e.n).join(', ') || (fo ? fo.n : all === 'pih' ? 'Pihenőnap' : 'Nincs edzés');
        return `<button type="button" class="ezw-nap ezk${s === ezHetNap && ezHetMod === 'nap' ? ' on' : ''}${s === ma ? ' ma' : ''}${s < ma ? ' mult' : ''}${fo && tele ? ' kesz' : ''}" data-ezhetnap="${s}" aria-pressed="${s === ezHetNap && ezHetMod === 'nap'}" aria-label="${EZ_NAP[i]}, ${ezRovidD(s)}: ${esc(cim)}" title="${esc(cim)}">
            <em>${EZ_NAP_R[i]}</em><b>${+s.slice(8)}</b><span class="ezk-ik ${cls}">${ikon}${db > 1 ? `<i class="ezk-db">${db}</i>` : ''}${vers ? '<i class="ezk-vers" title="Verseny"></i>' : ''}</span></button>`;
    }).join('');
    const tartalom = ezHetMod === 'nap' ? ezNapReszlet(ezHetNap, ma) : '';
    return `<section class="card ez-het ezw${tartalom ? '' : ' zart'}">
        <div class="ezw-fej"><b>${ezHet === ezHetfo(ma) ? 'Ez a hét' : 'A hét'}</b><span>${ezHetCim(ezHet)}</span></div>
        <div class="ezw-csik">${strip}</div>
        ${tartalom}
    </section>`;
}
// "Nap": a kiválasztott nap edzései – terv és Strava egymás mellett, nagy gombokkal.
function ezNapReszlet(s, ma){
    const l = ezIdoRend(ezNapLista(s).filter(e => e.sport !== 'pih')), pih = ezNapLista(s).some(e => e.sport === 'pih');
    const sv = s <= ma ? ezSvNap(s) : null, d = ezD(s);
    const fej = `<div class="ezw-nfej"><b>${EZ_NAP[ezNapIdx(s)]}, ${EZ_HO_R[d.getMonth()]} ${d.getDate()}.</b>${s === ma ? '<span class="ma">ma</span>' : s < ma ? '<span>elmúlt</span>' : '<span>előttünk</span>'}</div>`;
    const kartya = e => { const er = ezEr(e, s), a = er.a, teny = ezTeny(e, er), van = a === 'ok' || a === 'resz' || (er.akt && er.akt.length);
        return `<div class="ezw-ed">
            <div class="ezw-ed-f">${ezIk(e.sport, 'nagy')}<span class="t"><b>${e.ido ? `<em class="ezw-ido">${esc(e.ido)}</em>` : ''}${esc(e.n)}</b><em>${esc(e.cel || ezCel(e))}</em></span><span class="ez-pill ez-st-${a}">${esc(ezAllCim(er))}</span></div>
            <div class="ezw-vs"><div><em>Terv</em><b>${esc(ezTervSzo(e))}</b></div>
                <div class="${van ? 'van' : 'ures'}"><em>${er.src === 'strava' ? 'Strava' : 'Tény'}</em><b>${van ? esc(teny.replace(/^Strava · /, '')) : s > ma ? 'még előtted' : 'még nincs'}</b></div></div>
            <div class="ezw-gombok">${(a === 'terv' && s <= ma) || a === 'jel' ? `<button type="button" class="g1" data-ezjel="ok" data-ezd="${s}" data-ezid="${esc(e.id)}">✓ Kész</button>` : ''}
                <button type="button" class="g2" data-ezszerk data-ezd="${s}" data-ezid="${esc(e.id)}">Módosítás</button></div></div>`; };
    const extra = sv ? sv.extra.map(x => `<button type="button" class="ezw-extra" data-ezakt="${s}|${esc(x.id)}">${ezIk(ezTipSport(x.tip))}<span><b>${esc(x.n)}</b><em>${esc(ezTipNev(x.tip))}${x.ido ? ' · ' + esc(x.ido) : ''} · ${esc(ezAktSzoveg(x))}</em></span><span class="ez-pill ez-st-extra">Terven felüli</span></button>`).join('') : '';
    const vers = ezVersenyekNapon(s).map(v => `<button type="button" class="ezw-extra" data-ezvszerk="${esc(v.id)}">${ezVersIk()}<span><b>${esc(v.n)}</b><em>${esc(ezVersCel(v))}</em></span><span class="ez-pill ez-vs-${ezVersAll(v)}">${EZ_VERS_ALL[ezVersAll(v)]}</span></button>`).join('');
    const vanExtra = !!(sv && sv.extra.length);
    const ures = !l.length ? `<div class="ezw-ures"><b>${pih ? 'Pihenőnap' : vanExtra ? 'Nem volt betervezett edzés' : 'Nincs edzés erre a napra'}</b><span>${vanExtra ? 'A Strava szerint ezt csináltad:' : pih ? 'A regeneráció is az edzés része.' : 'Vegyél fel egyet a sablonjaid közül.'}</span></div>` : '';
    return `<div class="ezw-nap-r">${fej}${l.map(kartya).join('')}${ures}${vers}${extra}
        <button type="button" class="ezw-uj" data-ezuj="${s}">+ ${l.length ? 'Még egy edzés erre a napra' : 'Edzés hozzáadása'}</button></div>`;
}
const ezIdoSzo = p => p >= 60 ? `${Math.floor(p / 60)} ó ${p % 60 ? (p % 60) + ' p' : ''}`.trim() : `${p} p`;
// ---- Ma (A terv: Fókusz) ----
// Bal oszlop: a mai edzés egy kártyán (terv és Strava-tény egymás mellett), a
// következő edzés, alatta a hét napcsíkja. Jobb oszlop: verseny, heti haladás,
// kapcsolatok (a részletes Strava / Naptár beállítás lenyitható).
let ezKapcsNyit = false;
// Egy Strava-aktivitás számai a "Tény" dobozba.
function ezaMetr(x){
    const futo = EZ_TEMPO_TIP.includes(x.tip), km = Array.isArray(x.kmSec) ? x.kmSec.filter(v => v > 0) : [];
    const c = [['Idő', x.perc ? ezIdoSzo(Math.round(x.perc)) : ''], ['Táv', x.km ? ezKm(x.km) + ' km' : ''],
        [futo || x.tip === 'Swim' ? 'Tempó' : 'Sebesség', ezTempo(x)], ['Ø pulzus', x.pulz ? String(x.pulz) : ''], ['Max pulzus', x.mpulz ? String(x.mpulz) : ''],
        ...(futo && km.length >= 2 ? [['Leggyorsabb km', ezOraPerc(Math.min(...km))]] : [])].filter(v => v[1]);
    return c.length ? `<div class="eza-szamok">${c.map(([n, v]) => `<span><em>${n}</em><b>${esc(v)}</b></span>`).join('')}</div>` : '';
}

// ===== HÁZI FELADAT: termék-felülvizsgálathoz szükséges adatok, dokumentumok (PDF az ügyfélnek) =====
// Az elemzés végén készül: a „Jelenlegi banki, biztosítói kapcsolatok” oldalon jelölt szerződésekhez
// témakörönként felsorolja, mit hozzon / küldjön el az ügyfél. A tételeket a Beállítások → Vezetői →
// „Házi feladat – bekérendő adatok” adja (config/hazifeladat, csak az admin menti; amíg nincs, az alap lista).
// Határidő: a tanácsadás előtti nap. A PDF a Tervezet-készítő oldalaival azonos stílusú (.tvp + html2canvas + pdf-lib).
// Az elkészült lista az ügyfélrekordba kerül (r.hazifeladat) – a kartonon onnan újra letölthető, a beérkezett tételek kipipálhatók.
const HF_TEMAK = [
    ['kockelet', 'Kockázati életbiztosítás', ['kb.elet'], ['Kötvény (a szerződés első oldala)', 'Legutóbbi díjértesítő']],
    ['baleset', 'Balesetbiztosítás', ['kb.baleset'], ['Kötvény', 'Legutóbbi díjértesítő']],
    ['kritikus', 'Kritikus betegség biztosítás', ['kb.kritikus'], ['Kötvény', 'Legutóbbi díjértesítő']],
    ['auto', 'KGFB / Casco', ['kb.kgfb', 'kb.casco'], ['Kötvény vagy díjértesítő', 'Forgalmi engedély (mindkét oldal)']],
    ['lakas', 'Lakásbiztosítás', ['kb.lakas', 'kb.ingosag', 'kb.tarsashaz'], ['Kötvény', 'Lakás alapterülete, építés éve (ha tudja)']],
    ['felelos', 'Felelősségbiztosítás, jogvédelem', ['kb.felelos', 'kb.jogvedelem'], ['Kötvény']],
    ['eletmt', 'Életbiztosítás (megtakarítás)', ['mt.elet'], ['Kötvény', 'Legutóbbi éves egyenlegértesítő', 'Kik a kedvezményezettek?']],
    ['ul', 'Megtakarítás (UL)', ['mt.ul'], ['Kötvény', 'Legutóbbi éves egyenlegértesítő', 'Kik a kedvezményezettek?']],
    ['ltp', 'Lakástakarék', ['mt.lakast'], ['Szerződés első oldala', 'Legutóbbi egyenlegértesítő']],
    ['nyugdij', 'Nyugdíjcélú megtakarítás', ['mt.nyugdij', 'mt.onkentes', 'mt.nyesz'], ['Legutóbbi éves egyenlegértesítő', 'Kik a kedvezményezettek?']],
    ['penztar', 'Egészség- / önsegélyező pénztár', ['mt.egeszsegp', 'mt.onseg'], ['Legutóbbi egyenlegértesítő']],
    ['befektetes', 'Befektetés (betét, TBSZ, értékpapír)', ['bf.betet', 'bf.tbsz', 'bf.ertekpapir'], ['Legutóbbi számlakivonat vagy portfólió-kimutatás']],
    ['folyoszamla', 'Folyószámla', ['fsz.fsz', 'fsz.fsz2', 'fsz.fsz3'], ['Legutóbbi havi számlakivonat']],
    ['hitel', 'Hitel, lízing', ['hit.h1', 'hit.h2', 'hit.h3', 'hit.h4'], ['Hitelszerződés első oldala', 'Legutóbbi törlesztési értesítő']],
    ['hozza', 'A tanácsadásra hozza magával', null, ['Személyi igazolvány, lakcímkártya', 'Bankszámlaszám']]
];
const HF_MEZOK = ['szerzodo', 'tarsasag', 'dij', 'evf', 'info', 'megj', 'kezdet', 'lejarat', 'cel', 'osszeg', 'idotav', 'tulaj', 'tartozas', 'torl', 'kamat'];
let hfBeall = store.load('sf_hf_beall', null), hfBeallP = null;
// a beállított tételek (témakör → [tétel]); ami nincs beállítva, az alap listából jön
const hfTetelek = k => { const t = hfBeall && hfBeall.temak && hfBeall.temak[k]; return Array.isArray(t) ? t : (HF_TEMAK.find(x => x[0] === k) || [])[3] || []; };
function hfBeallBetolt(){
    if(hfBeallP) return hfBeallP;
    return hfBeallP = (typeof window.sfGetConfigDoc === 'function' ? window.sfGetConfigDoc('hazifeladat') : Promise.resolve(null))
        .then(d => { if(d && d.temak){ hfBeall = d; store.save('sf_hf_beall', d); } return hfBeall; })
        .catch(() => hfBeall).finally(() => { setTimeout(() => { hfBeallP = null; }, 60000); });
}
// a jelölt / kitöltött szerződések témakörönként, a társaságokkal
function hfCsoportok(a){
    const sz = v => String(v == null ? '' : v).trim();
    const van = k => !!a[`${k}.van`] || HF_MEZOK.some(o => sz(a[`${k}.${o}`]));
    const out = [];
    HF_TEMAK.forEach(([k, cim, kulcsok]) => {
        const tet = hfTetelek(k).map(sz).filter(Boolean);
        if(!kulcsok){ if(tet.length) out.push({ k, cim, ceg: '', tetelek: tet, kiemelt: 1 }); return; }
        const jelolt = kulcsok.filter(van); if(!jelolt.length || !tet.length) return;
        const cegek = [...new Set(jelolt.map(x => sz(a[`${x}.tarsasag`])).filter(Boolean))];
        out.push({ k, cim, ceg: cegek.join(' / '), tetelek: tet });
    });
    // a „hozza magával” a végére
    return out.sort((x, y) => (x.kiemelt || 0) - (y.kiemelt || 0));
}
const hfIsoNap = (iso, d) => { const t = new Date(iso + 'T12:00:00'); if(isNaN(t)) return ''; t.setDate(t.getDate() + d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const hfDatSzo = iso => { const t = new Date(iso + 'T12:00:00'); if(isNaN(t)) return iso || '';
    return `${t.toLocaleDateString('hu-HU', { month: 'long' })} ${t.getDate()}., ${t.toLocaleDateString('hu-HU', { weekday: 'long' })}`; };
const hfKereszt = nev => { const w = String(nev || '').trim().split(/\s+/).filter(x => x && !/^(dr|ifj|id|özv)\.?$/i.test(x)); return w.length > 1 ? w[w.length - 1] : (w[0] || ''); };
// a rekordba kerülő pillanatkép – ebből készül újra a PDF a kartonon
function hfOsszeallit(r, hatarido){
    const a = (r.elemzofuzet && r.elemzofuzet.a) || {};
    const t = (typeof tvAlap !== 'undefined' && tvAlap && tvAlap.tan) || {};
    const en = (window.sfCurrentUser && (window.sfCurrentUser.name || window.sfCurrentUser.displayName)) || '';
    return { keszult: new Date().toISOString(), hatarido, ta: { datum: a['lp.datum'] || '', kezd: a['lp.kezd'] || '', hely: a['lp.helyszin'] || '' },
        ugyfel: r.name || a['ugyfel'] || '', tan: { nev: t.nev || a['sz.tanacsado'] || en || r.munkatars || '', tel: t.tel || '', email: t.email || '' },
        csoportok: hfCsoportok(a), megvan: (r.hazifeladat && r.hazifeladat.megvan) || {} };
}
const HF_KEP = 'prezi/tervezet/cel-csalad.jpg';
function hfLapHtml(h, cs, elso, utolso, oldal, osszes){
    const db = h.csoportok.reduce((s, c) => s + c.tetelek.length, 0);
    const fej = `<div class="sav"></div><div class="skor" style="background-image:url('${HF_KEP}')"></div>
        <div class="sfej"><h2>${elso ? 'Termék-felülvizsgálathoz szükséges adatok, dokumentumok' : 'Termék-felülvizsgálat – folytatás'}</h2><div class="v"></div></div>`;
    const be = elso ? `<p class="hf-be">Kedves <b>${esc(hfKereszt(h.ugyfel))}</b>! Hogy a következő találkozón alaposan át tudjuk nézni meglévő szerződéseit, kérem, gyűjtse össze az alábbiakat. <b>Nem baj, ha nem találja meg mindet</b> – ami megvan, az is sokat segít.</p>
        <div class="hf-ido"><div><small>Határidő</small><b>${esc(hfDatSzo(h.hatarido))}</b><em>a tanácsadás előtti nap</em></div>
            <div><small>Tanácsadás</small><b>${h.ta.datum ? esc(hfDatSzo(h.ta.datum) + (h.ta.kezd ? ', ' + h.ta.kezd : '')) : 'egyeztetés szerint'}</b><em>${esc(h.ta.hely || ' ')}</em></div></div>` : '';
    const racs = `<div class="hf-racs">${cs.map(c => `<div class="hf-cs${c.kiemelt ? ' hf-kiem' : ''}"><h3>${esc(c.cim)}${c.ceg ? ` <span>· ${esc(c.ceg)}</span>` : ''}</h3>${c.tetelek.map(t => `<div class="hf-t"><i></i><span>${esc(t)}</span></div>`).join('')}</div>`).join('')}</div>`;
    const meg = utolso ? `<p class="hf-meg">${db} tétel · pipálja ki, ami megvan.</p>` : '';
    const kuld = utolso ? `<div class="hf-kuld"><div><small>ÍGY KÜLDHETI EL</small>
            <div class="hf-l"><i>1</i>Fotózza le a telefonjával – elég, ha olvasható.</div>
            <div class="hf-l"><i>2</i>Küldje el e-mailben vagy üzenetben.</div>
            <div class="hf-l"><i>3</i>Vagy hozza magával a találkozóra.</div></div>
        <div><small>TANÁCSADÓJA</small><b>${esc(h.tan.nev || '')}</b>${h.tan.tel ? `<span>${esc(h.tan.tel)}</span>` : ''}${h.tan.email ? `<span>${esc(h.tan.email)}</span>` : ''}</div></div>` : '';
    const d = new Date(h.keszult), dat = isNaN(d) ? '' : `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getFullYear()).slice(2)}`;
    const logo = typeof tvOvb === 'function' ? tvOvb('#003366') : '';
    return `<div class="tvp hf">${fej}${be}${racs}${meg}${kuld}<div class="lab"><span>${esc(h.ugyfel)} részére&nbsp;&nbsp;&nbsp;${dat}${osszes > 1 ? `&nbsp;&nbsp;&nbsp;${oldal} / ${osszes}` : ''}</span>${logo}</div></div>`;
}
// oldalakra bontás: ami nem fér az első oldalra, a másodikra (harmadikra…) kerül; az „Így küldheti el” az utolsó oldal alján
function hfLapok(h, munka){
    const fer = html => { munka.innerHTML = html; const el = munka.firstElementChild; el.style.height = 'auto'; const ok = el.scrollHeight <= 842; el.style.height = ''; return ok; };
    const lapok = []; let marad = h.csoportok.slice(), elso = true;
    for(;;){
        let n = marad.length;
        while(n > 0 && !fer(hfLapHtml(h, marad.slice(0, n), elso, n === marad.length, 1, 1))) n--;
        if(n === 0 && marad.length){ if(elso){ lapok.push({ cs: [], elso, utolso: false }); elso = false; continue; } n = 1; }   // egy túl hosszú csoport is kerüljön ki
        const ut = n === marad.length;
        lapok.push({ cs: marad.slice(0, n), elso, utolso: ut }); marad = marad.slice(n); elso = false;
        if(ut) break;
    }
    return lapok.map((l, i) => hfLapHtml(h, l.cs, l.elso, l.utolso, i + 1, lapok.length));
}
async function hfPdf(h){
    const tolt = document.createElement('div'); tolt.className = 'modal-overlay tv-tolt';
    tolt.innerHTML = '<div class="tv-tolt-d"><div class="tv-spin"></div><b>A házi feladat PDF készül…</b><span class="tv-tolt-sz">Előkészítés</span></div>';
    document.body.appendChild(tolt);
    const munka = document.createElement('div'); munka.style.cssText = 'position:fixed;left:-10000px;top:0;width:595px;z-index:-1';
    try {
        if(typeof tvPdfLib !== 'function') throw new Error('A PDF-készítő még nem töltődött be – próbáld újra pár másodperc múlva.');
        if(!document.getElementById('tvBetu')){ const l = document.createElement('link'); l.id = 'tvBetu'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;500;600;700;800;900&display=swap'; document.head.appendChild(l); }
        const [PDFLib, h2c] = await Promise.all([tvPdfLib(), window.sfH2C()]);
        try { await Promise.all(['400', '500', '700', '800'].map(w => document.fonts.load(`${w} 12px "Fira Sans"`))); await document.fonts.ready; } catch(e){}
        await new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = HF_KEP; });   // a körkép legyen kész, mire a html2canvas lefényképezi
        document.body.appendChild(munka);
        const lapok = hfLapok(h, munka), doc = await PDFLib.PDFDocument.create();
        for(const html of lapok){
            munka.innerHTML = html; const el = munka.firstElementChild;
            const pr = el.getBoundingClientRect(), ovbk = [...el.querySelectorAll('[data-ovb]')].map(e => { const r = e.getBoundingClientRect(); return { c: e.dataset.ovb, x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; });
            el.querySelectorAll('[data-ovb]').forEach(e => e.style.visibility = 'hidden');
            const cv = await h2c(el, { scale: 3, backgroundColor: '#ffffff', useCORS: true, logging: false });
            const kep = await doc.embedJpg(cv.toDataURL('image/jpeg', .95));
            const p = doc.addPage([595.28, 841.89]); p.drawImage(kep, { x: 0, y: 0, width: 595.28, height: 841.89 });
            for(const o of ovbk) await tvOvbRajz(PDFLib, doc, p, o);
        }
        doc.setTitle('Termék-felülvizsgálathoz szükséges adatok, dokumentumok');
        const nev = (h.ugyfel || 'Ugyfel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '_');
        const blob = new Blob([await doc.save()], { type: 'application/pdf' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${nev}_Hazi_feladat.pdf`; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch(e){ alert('Nem sikerült a PDF: ' + (e.message || e)); }
    finally { munka.remove(); tolt.remove(); }
}
// az elemzőfüzetből (vagy a kartonról) – összeállítja, elmenti az ügyfélhez, letölti
async function hfKeszit(i){
    const r = registry[i]; if(!r) return;
    const a = (r.elemzofuzet && r.elemzofuzet.a) || {};
    await hfBeallBetolt();
    let hat = a['lp.datum'] ? hfIsoNap(a['lp.datum'], -1) : '';
    if(!hat){
        const v = prompt('Még nincs megadva a tanácsadás időpontja.\nMi legyen a határidő? (pl. 2026-12-11)', hfIsoNap(new Date().toISOString().slice(0, 10), 7));
        if(v == null) return;
        const m = String(v).trim().replace(/[./]/g, '-').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if(!m){ alert('A dátumot így add meg: 2026-12-11'); return; }
        hat = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    }
    const h = hfOsszeallit(r, hat);
    if(h.csoportok.every(c => c.kiemelt) && !confirm('Az elemzőfüzetben nincs jelölt meglévő szerződés („Jelenlegi banki, biztosítói kapcsolatok”), így csak az „A tanácsadásra hozza magával” lista kerül a PDF-be. Így is elkészítsem?')) return;
    // a már kipipált tételek megmaradnak, ha a csoport és a tétel ugyanaz
    const regi = r.hazifeladat, megvan = {};
    if(regi && regi.megvan) h.csoportok.forEach(c => c.tetelek.forEach(t => { const kulcs = `${c.k}|${t}`; if(regi.megvan[kulcs]) megvan[kulcs] = 1; }));
    h.megvan = megvan;
    r.hazifeladat = h; store.save('sf_registry', registry); persistReg(i);
    await hfPdf(h);
    if(regExpandedIdx === i && regDetailTab === 'hazi') renderRegistry();
}
// a karton „Házi feladat” része
function hfKartonHtml(r, i){
    const h = r.hazifeladat;
    if(!h || !Array.isArray(h.csoportok)) return `<div class="rc-pane-empty">Még nem készült házi feladat. Az elemzőfüzet „Következő lépések” oldalán vagy innen készíthető – a jelölt meglévő szerződésekből.</div>
        ${r.elemzofuzet ? `<div class="hf-k-gombok"><button type="button" class="btn primary" data-hfkeszit="${i}">Házi feladat készítése</button></div>` : ''}`;
    const m = h.megvan || {}, db = h.csoportok.reduce((s, c) => s + c.tetelek.length, 0), kesz = h.csoportok.reduce((s, c) => s + c.tetelek.filter(t => m[`${c.k}|${t}`]).length, 0);
    const k = new Date(h.keszult);
    return `<div class="hf-k">
        <div class="hf-k-fej"><div><b>Termék-felülvizsgálathoz szükséges adatok, dokumentumok</b>
            <small>Határidő: <strong>${esc(hfDatSzo(h.hatarido))}</strong>${isNaN(k) ? '' : ` · készült: ${k.toLocaleDateString('hu-HU')}`}</small></div>
            <span class="hf-k-db${kesz === db ? ' kesz' : ''}">${kesz} / ${db} megvan</span></div>
        <div class="hf-k-racs">${h.csoportok.map(c => `<div class="hf-k-cs${c.kiemelt ? ' kiem' : ''}"><h4>${esc(c.cim)}${c.ceg ? ` <span>· ${esc(c.ceg)}</span>` : ''}</h4>
            ${c.tetelek.map(t => { const kulcs = `${c.k}|${t}`; return `<label class="hf-k-t"><input type="checkbox" data-hfmegvan="${i}" data-hfk="${esc(kulcs)}"${m[kulcs] ? ' checked' : ''}><span>${esc(t)}</span></label>`; }).join('')}</div>`).join('')}</div>
        <div class="hf-k-gombok"><button type="button" class="btn primary" data-hfletolt="${i}">PDF letöltése</button>
            ${r.elemzofuzet ? `<button type="button" class="btn" data-hfkeszit="${i}" title="Az elemzőfüzet mostani adataiból és a mostani beállításokból">Újragenerálás</button>` : ''}</div></div>`;
}
document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-efhf], [data-hfkeszit], [data-hfletolt]'); if(!t) return;
    if(t.hasAttribute('data-efhf')){ if(efI != null){ efMent(true); hfKeszit(efI); } return; }
    if(t.hasAttribute('data-hfkeszit')){ hfKeszit(+t.dataset.hfkeszit); return; }
    const r = registry[+t.dataset.hfletolt]; if(r && r.hazifeladat) hfPdf(r.hazifeladat);
});
document.addEventListener('change', e => {
    const c = e.target.closest && e.target.closest('[data-hfmegvan]'); if(!c) return;
    const i = +c.dataset.hfmegvan, r = registry[i]; if(!r || !r.hazifeladat) return;
    const m = r.hazifeladat.megvan = r.hazifeladat.megvan || {};
    if(c.checked) m[c.dataset.hfk] = 1; else delete m[c.dataset.hfk];
    store.save('sf_registry', registry); persistReg(i);
    const h = r.hazifeladat, db = h.csoportok.reduce((s, x) => s + x.tetelek.length, 0), kesz = h.csoportok.reduce((s, x) => s + x.tetelek.filter(t => m[`${x.k}|${t}`]).length, 0);
    const el = c.closest('.hf-k') && c.closest('.hf-k').querySelector('.hf-k-db'); if(el){ el.textContent = `${kesz} / ${db} megvan`; el.classList.toggle('kesz', kesz === db); }
});
// Beállítások → Vezetői → „Házi feladat – bekérendő adatok”: témakörönként egy-egy lista (soronként egy tétel)
window.sfHfBeallit = async host => {
    host.innerHTML = '<div class="card bl-k">' + (window.sfVaz ? window.sfVaz(2) : '') + '</div>';
    hfBeallP = null; await hfBeallBetolt();
    const adm = window.sfVanAdmin && window.sfVanAdmin();
    host.innerHTML = `<section class="card bl-k hf-bl"><h3>Házi feladat – bekérendő adatok</h3>
        <p class="bl-megj">Az elemzés végén készülő „Termék-felülvizsgálathoz szükséges adatok, dokumentumok” PDF tételei. Csak azok a témakörök kerülnek a PDF-be, amelyekhez az elemzőfüzetben van jelölt szerződés; az utolsó lista mindig rákerül. Soronként egy tétel – üresen hagyva a témakör kimarad.${adm ? '' : ' <b>Módosítani csak az admin tud.</b>'}</p>
        <div class="hf-bl-racs">${HF_TEMAK.map(([k, cim]) => `<label class="hf-bl-t${k === 'hozza' ? ' kiem' : ''}"><span>${esc(cim)}</span><textarea data-hfbl="${k}" rows="3"${adm ? '' : ' disabled'}>${esc(hfTetelek(k).join('\n'))}</textarea></label>`).join('')}</div>
        ${adm ? '<div class="bl-ej-g"><button type="button" class="btn primary" data-hfblment>Mentés</button><button type="button" class="btn" data-hfblalap>Alap lista</button><span class="bl-ej-uzi" id="hfBlUzi" role="status"></span></div>' : ''}</section>`;
};
document.addEventListener('click', async e => {
    if(e.target.closest('[data-hfblalap]')){ HF_TEMAK.forEach(([k, , , alap]) => { const t = document.querySelector(`[data-hfbl="${k}"]`); if(t) t.value = alap.join('\n'); });
        const u = document.getElementById('hfBlUzi'); if(u) u.textContent = 'Visszaállítva – a „Mentés” rögzíti.'; return; }
    const g = e.target.closest('[data-hfblment]'); if(!g) return;
    const temak = {}; document.querySelectorAll('[data-hfbl]').forEach(t => { temak[t.dataset.hfbl] = t.value.split('\n').map(x => x.trim()).filter(Boolean); });
    const d = { temak, frissitve: new Date().toISOString() }, u = document.getElementById('hfBlUzi');
    g.disabled = true;
    try { if(typeof window.sfSaveConfigDoc !== 'function') throw new Error('Nincs kapcsolat.'); await window.sfSaveConfigDoc('hazifeladat', d);
        hfBeall = d; store.save('sf_hf_beall', d); if(u) u.textContent = 'Mentve ✓'; }
    catch(err){ if(u) u.textContent = 'Nem sikerült menteni: ' + (err.message || err); }
    finally { g.disabled = false; }
});

// ===== ÜGYFÉLADAT-VÉDELEM: Kuka, verziók, napló =====
// Hogy egy (pl. kilépni készülő) munkatárs ne tudjon nyomtalanul adatot eltüntetni a 10 perces és a 2 órás füzetből:
// - „Törlés” = Kukába tétel (clients.torolve): az adat megmarad; visszaállítani csak a vezető / csapat-admin / admin tud,
//   véglegesen törölni csak az admin (firestore.rules).
// - Verziók (client_verziok): mentés előtt az előző állapot elmentődik, ha mező ürül ki, lista rövidül, státusz vagy kezelő
//   változik, Kukába kerül – egyébként szerkesztésenként legfeljebb félóránként egyszer. A karton „Verziók” fülén visszaállítható.
// - Napló (naplo): Kuka, visszaállítás, végleges törlés, átadás, státuszváltás, mezők ürítése, verzió-visszaállítás.
// - Riasztás: ha egy munkatárs egy nap alatt legalább VD_RIASZT_DB ügyfelet tesz a Kukába / ürít ki, a vezetője figyelmeztetést kap.
const VD_RIASZT_DB = 5, VD_VERZIO_PERC = 30;
const vdCache = {}, vdUtolso = {}, vdUritDb = {};
const vdKlon = o => { try { return JSON.parse(JSON.stringify(o || {})); } catch(e){ return {}; } };
const vdSima = v => v && typeof v === 'object' && !Array.isArray(v);
const vdUres = v => v == null || v === '' || (Array.isArray(v) && !v.length) || (vdSima(v) && !Object.keys(v).length);
function vdLapos(o, el, ki){ ki = ki || {}; for(const k in o){ const v = o[k], p = el ? el + '.' + k : k; if(vdSima(v) && Object.keys(v).length) vdLapos(v, p, ki); else ki[p] = v; } return ki; }
function vdOsszefesul(a, b){ const ki = vdKlon(a); (function m(c, d){ for(const k in d){ if(vdSima(d[k]) && vdSima(c[k])) m(c[k], d[k]); else c[k] = vdKlon({ x: d[k] }).x; } })(ki, b); return ki; }
const vdTiszta = o => { const c = regTisztit(vdKlon(o)); delete c.id; delete c._localKey; delete c._prevSeen; return c; };
const vdEn = () => { const u = window.sfCurrentUser || {}; return { uid: u.uid || '', nev: u.name || u.displayName || u.email || '' }; };
const vdNap = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const vdRegRec = id => (typeof registry !== 'undefined' && registry.find(r => r.id === id)) || (window.sfAllClients || []).find(r => r.id === id) || null;
// a vezetői lánc a hozzáférés-térképből (ugyanaz, mint a firestore.rules isManagerOf-ja)
function vdVezetoje(owner){
    if(window.sfIsAdmin || window.sfIsTeamAdmin) return true;
    const m = window.sfLathatoMap || window.sfAccessMap || {}, en = vdEn().uid; let x = owner;
    for(let i = 0; i < 5 && x; i++){ x = m[x] || ''; if(x && x === en) return true; }
    return false;
}
const vdVezeto = () => !!(window.sfIsAdmin || window.sfIsTeamAdmin || window.sfIsLeader);
const VD_CIMKE = { name: 'Név', phone: 'Telefon', ajanlo: 'Ajánló', lakhely: 'Település', status: 'Státusz', munkatars: 'Tanácsadó', ownerUid: 'Kezelő', ownerName: 'Kezelő',
    details: 'Adatok', celok: 'Célok', elemzofuzet: 'Elemzőfüzet', ugyletek: 'Ügyletek', kiertekelo: 'Kiértékelő', notes: 'Jegyzetek', cliNotes: 'Jegyzetek', toborzas: '2 órás füzet',
    hazifeladat: 'Házi feladat', tags: 'Címkék', tervHo: 'Tervezett hónap', egyseg: 'Egység', ajanlasok: 'Ajánlások' };
const vdCimke = p => VD_CIMKE[p.split('.')[0]] || p.split('.')[0];
const vdCimkek = l => [...new Set(l.map(vdCimke))].join(', ');
function vdNaplo(muvelet, id, r, reszlet){
    const u = vdEn(); if(!u.uid || typeof window.sfAddNaplo !== 'function') return;
    window.sfAddNaplo({ nap: vdNap(), ido: Date.now(), uid: u.uid, nev: u.nev, muvelet, clientId: id || '', ugyfel: (r && r.name) || '', mt: !!(r && r.mt),
        ownerUid: (r && r.ownerUid) || '', ownerNev: (r && r.ownerName) || '', reszlet: reszlet || '', team: (r && r.team) || window.sfTeam || 'alap' })
        .catch(e => console.warn('Naplóbejegyzés kimaradt:', e));
}
function vdVerzio(id, elo, ok, valt){
    const u = vdEn(); if(!u.uid || !elo || typeof window.sfAddClientVerzio !== 'function') return Promise.resolve();
    vdUtolso[id] = Date.now();
    return window.sfAddClientVerzio({ clientId: id, team: elo.team || window.sfTeam || 'alap', ownerUid: elo.ownerUid || '', ugyfel: elo.name || '', ido: Date.now(),
        uid: u.uid, nev: u.nev, ok, valtozott: (valt || []).slice(0, 60), adat: vdTiszta(elo) }).catch(e => console.warn('Verzió mentése kimaradt:', e));
}
// a betöltött (mentett) állapot – ehhez hasonlít a következő módosítás
window.sfVedelemAlap = lista => { (lista || []).forEach(c => { if(c && c.id) vdCache[c.id] = vdTiszta(c); }); vdRiasztas(); };
// minden ügyfélmentés előtt (modul.js: sfSaveClient)
window.sfVedelemMentes = (id, data) => {
    if(!id || !data) return;
    const elo = vdCache[id];
    if(!elo){ vdCache[id] = vdTiszta(data); return; }
    const A = vdLapos(elo), B = vdLapos(data), valt = [], urit = [];
    for(const k in B){ const a = A[k], b = B[k];
        if(JSON.stringify(a) === JSON.stringify(b === undefined ? null : b) || (a === undefined && vdUres(b))) continue;
        valt.push(k);
        if(Array.isArray(a) && a.length && (!Array.isArray(b) || b.length < a.length)) urit.push(k);
        else if(!vdUres(a) && typeof a !== 'boolean' && vdUres(b)) urit.push(k); }
    if(!valt.length) return;
    const st = 'status' in data && (elo.status || '') !== (data.status || ''), ow = 'ownerUid' in data && (elo.ownerUid || '') !== (data.ownerUid || '');
    const most = Date.now(), regi = !vdUtolso[id] || most - vdUtolso[id] > VD_VERZIO_PERC * 60000;
    const ok = ow ? 'Átadás előtt' : st ? 'Státuszváltás előtt' : urit.length ? `Kiürült: ${vdCimkek(urit)}` : 'Szerkesztés előtt';
    if(ow || st || regi || (urit.length && most - vdUtolso[id] > 2 * 60000)) vdVerzio(id, elo, ok, valt);
    const r = Object.assign({}, elo, data);
    if(st) vdNaplo('statusz', id, r, `${elo.status || '—'} → ${data.status || '—'}`);
    if(ow) vdNaplo('atadas', id, Object.assign({}, r, { ownerUid: elo.ownerUid, ownerName: elo.ownerName }), `${elo.ownerName || '—'} → ${data.ownerName || '—'}`);
    if(urit.length){
        const fontos = urit.some(p => p === 'name' || p === 'phone');
        vdUritDb[id] = (vdUritDb[id] || []).concat(urit);
        if(fontos || vdUritDb[id].length >= 3){ vdNaplo('urites', id, r, `${vdUritDb[id].length} mező: ${vdCimkek(vdUritDb[id])}`); vdUritDb[id] = []; }
    }
    vdCache[id] = vdOsszefesul(elo, data);
};
// „Törlés” → Kuka (modul.js: sfDeleteClient)
window.sfKukaba = async id => {
    const elo = vdCache[id] || vdTiszta(vdRegRec(id)), u = vdEn();
    await vdVerzio(id, elo, 'Kukába tétel előtt', []);
    try { await window.sfSaveClientNyers(id, { torolve: { ido: Date.now(), uid: u.uid, nev: u.nev } }); }
    catch(e){ alert('Nem sikerült a Kukába tenni: ' + ((e && e.message) || e)); return; }
    vdNaplo('kuka', id, elo, '');
    elo.torolve = { ido: Date.now(), uid: u.uid, nev: u.nev }; vdCache[id] = elo;
    (window.sfKukaLista = window.sfKukaLista || []).push(Object.assign({ id }, elo));
    if(window.sfAllClients) window.sfAllClients = window.sfAllClients.filter(c => c.id !== id);
};
const VD_MUV = { kuka: ['Kukába tette', '#e11d48'], vissza: ['Visszaállította a Kukából', '#16a34a'], vegleges: ['Véglegesen törölte', '#7f1d1d'], atadas: ['Átadta', '#2563eb'],
    statusz: ['Státuszt váltott', '#64748b'], urites: ['Mezőket ürített ki', '#d97706'], verzio: ['Korábbi verziót állított vissza', '#7c3aed'] };
const vdIdo = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const vdFuzet = c => c.mt ? '2 órás' : '10 perces';
// ---- Beállítások → Vezetői → Kuka ----
window.sfKukaPanel = async host => {
    host.innerHTML = '<div class="card bl-k">' + (window.sfVaz ? window.sfVaz(2) : 'Betöltés…') + '</div>';
    let lista = [];
    try { lista = (await window.sfGetKuka()).filter(c => vdVezetoje(c.ownerUid)); }
    catch(e){ host.innerHTML = `<div class="card bl-k">Nem sikerült betölteni: ${esc(e.message || e)}</div>`; return; }
    lista.sort((a, b) => ((b.torolve && b.torolve.ido) || 0) - ((a.torolve && a.torolve.ido) || 0));
    const adm = window.sfIsAdmin || window.sfIsTeamAdmin;
    host.innerHTML = `<section class="card bl-k vd-k"><h3>Kuka – törölt ügyfelek és jelöltek</h3>
        <p class="bl-megj">A 10 perces és a 2 órás füzetből „törölt” bejegyzések ide kerülnek – az adatuk megmaradt. Visszaállítás után a kezelőjénél újra ott vannak.${adm ? ' A végleges törlés nem vonható vissza.' : ' Véglegesen csak az admin törölhet.'}</p>
        ${lista.length ? `<div class="vd-lista">${lista.map(c => `<div class="vd-sor" data-vdid="${esc(c.id)}"><div class="vd-sor-t"><b>${esc(c.name || '(név nélkül)')}</b>
            <small>${vdFuzet(c)} · kezelő: ${esc(c.ownerName || '—')} · Kukába tette: ${esc((c.torolve && c.torolve.nev) || '—')}, ${vdIdo(c.torolve && c.torolve.ido)}</small></div>
            <button type="button" class="btn" data-vdvissza="${esc(c.id)}">Visszaállítás</button>${adm ? `<button type="button" class="btn vd-del" data-vdvegleg="${esc(c.id)}">Végleges törlés</button>` : ''}</div>`).join('')}</div>`
            : '<p class="vd-ures">A Kuka üres.</p>'}</section>`;
    host._vdKuka = lista;
};
document.addEventListener('click', async e => {
    const v = e.target.closest('[data-vdvissza]'), t = e.target.closest('[data-vdvegleg]'); if(!v && !t) return;
    const host = (v || t).closest('.vd-k').parentElement, id = (v || t).dataset[v ? 'vdvissza' : 'vdvegleg'], c = (host._vdKuka || []).find(x => x.id === id) || { id };
    if(v){ v.disabled = true;
        try { await window.sfSaveClientNyers(id, { torolve: null }); vdNaplo('vissza', id, c, ''); delete (vdCache[id] || {}).torolve;
            window.sfKukaLista = (window.sfKukaLista || []).filter(x => x.id !== id);
            if(typeof window.sfShowUgyfelek === 'function') window.sfShowUgyfelek(); }
        catch(err){ alert('Nem sikerült visszaállítani: ' + ((err && err.message) || err)); v.disabled = false; return; }
    } else {
        if(!confirm(`„${c.name || 'Ez a bejegyzés'}” véglegesen törlődik, minden adatával együtt. Ez NEM vonható vissza. Biztosan?`)) return;
        t.disabled = true;
        try { await window.sfVeglegesTorles(id); vdNaplo('vegleges', id, c, ''); }
        catch(err){ alert('Nem sikerült törölni: ' + ((err && err.message) || err)); t.disabled = false; return; }
    }
    window.sfKukaPanel(host);
});
// ---- Beállítások → Vezetői → Napló ----
let vdNaploNap = 7, vdNaploKi = '';
window.sfNaploPanel = async host => {
    host.innerHTML = '<div class="card bl-k">' + (window.sfVaz ? window.sfVaz(2) : 'Betöltés…') + '</div>';
    const napok = Array.from({ length: vdNaploNap }, (_, i) => vdNap(new Date(Date.now() - i * 86400000)));
    let lista = [];
    try { lista = (await window.sfGetNaplo(napok)).filter(x => x.uid === vdEn().uid || vdVezetoje(x.uid)); }
    catch(e){ host.innerHTML = `<div class="card bl-k">Nem sikerült betölteni: ${esc(e.message || e)}</div>`; return; }
    const kik = [...new Map(lista.map(x => [x.uid, x.nev])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'hu'));
    const lat = vdNaploKi ? lista.filter(x => x.uid === vdNaploKi) : lista;
    host.innerHTML = `<section class="card bl-k vd-n"><h3>Napló</h3>
        <p class="bl-megj">A 10 perces és a 2 órás füzet fontos műveletei: Kukába tétel, visszaállítás, átadás, státuszváltás, mezők ürítése. A korábbi adatok az ügyfél kartonján, a „Verziók” fülön állíthatók vissza.</p>
        <div class="vd-szuro"><select data-vdnap>${[[1, 'Ma'], [7, 'Elmúlt 7 nap'], [30, 'Elmúlt 30 nap']].map(([n, c]) => `<option value="${n}"${n === vdNaploNap ? ' selected' : ''}>${c}</option>`).join('')}</select>
            <select data-vdki><option value="">Mindenki</option>${kik.map(([u, n]) => `<option value="${esc(u)}"${u === vdNaploKi ? ' selected' : ''}>${esc(n || u)}</option>`).join('')}</select>
            <span>${lat.length} bejegyzés</span></div>
        ${lat.length ? `<div class="vd-lista">${lat.map(x => { const [m, sz] = VD_MUV[x.muvelet] || [x.muvelet, '#64748b'];
            return `<div class="vd-sor"><i class="vd-pont" style="background:${sz}"></i><div class="vd-sor-t"><b>${esc(x.nev || '—')} <span style="color:${sz}">${m}</span> ${esc(x.ugyfel || '')}</b>
                <small>${vdIdo(x.ido)} · ${vdFuzet(x)}${x.ownerNev && x.ownerUid !== x.uid ? ' · kezelő: ' + esc(x.ownerNev) : ''}${x.reszlet ? ' · ' + esc(x.reszlet) : ''}</small></div></div>`; }).join('')}</div>`
            : '<p class="vd-ures">Ebben az időszakban nincs bejegyzés.</p>'}</section>`;
};
document.addEventListener('change', e => {
    const n = e.target.closest && e.target.closest('[data-vdnap], [data-vdki]'); if(!n) return;
    if(n.hasAttribute('data-vdnap')) vdNaploNap = +n.value; else vdNaploKi = n.value;
    window.sfNaploPanel(n.closest('.vd-n').parentElement);
});
// ---- Riasztás a vezetőnek: ma valaki sok ügyfelet tett a Kukába / ürített ki ----
let vdRiasztKesz = false;
async function vdRiasztas(){
    if(vdRiasztKesz || !vdVezeto() || typeof window.sfGetNaplo !== 'function') return; vdRiasztKesz = true;
    let l = []; try { l = await window.sfGetNaplo([vdNap()]); } catch(e){ return; }
    const en = vdEn().uid, db = {};
    l.filter(x => x.uid !== en && (x.muvelet === 'kuka' || x.muvelet === 'urites') && vdVezetoje(x.uid)).forEach(x => { (db[x.uid] = db[x.uid] || { nev: x.nev, k: 0, u: 0 })[x.muvelet === 'kuka' ? 'k' : 'u']++; });
    const kik = Object.entries(db).filter(([u, x]) => x.k + x.u >= VD_RIASZT_DB && !store.load(`sf_vd_riaszt_${vdNap()}_${u}`, false));
    if(!kik.length) return;
    kik.forEach(([u]) => store.save(`sf_vd_riaszt_${vdNap()}_${u}`, true));
    const ov = document.createElement('div'); ov.className = 'modal-overlay vd-riaszt';
    ov.innerHTML = `<div class="modal vd-riaszt-d" role="alertdialog"><h3>⚠ Figyelem – sok törlés ma</h3>
        ${kik.map(([, x]) => `<p><b>${esc(x.nev || 'Egy munkatárs')}</b> ma ${x.k ? `<b>${x.k}</b> ügyfelet tett a Kukába` : ''}${x.k && x.u ? ' és ' : ''}${x.u ? `<b>${x.u}</b> ügyfélnél ürített ki mezőket` : ''}.</p>`).join('')}
        <p class="vd-riaszt-m">Az adatok nem vesztek el: a Kukából és a karton „Verziók” fülén visszaállíthatók.</p>
        <div class="vd-riaszt-g"><button type="button" class="btn" data-vdrzar>Később</button><button type="button" class="btn primary" data-vdrnyit>Napló megnyitása</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target.closest('[data-vdrnyit]')){ ov.remove(); if(window.sfBeallNyit) window.sfBeallNyit('naplo'); document.getElementById('adminInfoBtn')?.click(); return; }
        if(e.target === ov || e.target.closest('[data-vdrzar]')) ov.remove(); });
}
// ---- Karton → Verziók (vezetőnek / adminnak) ----
const vdKartonLathat = r => !!(r && r.id && vdVezeto() && vdVezetoje(r.ownerUid));
const vdVerzTar = {};
function vdVerzioHtml(r, i){
    setTimeout(() => vdVerzioTolt(r, i), 0);
    return `<div class="vd-v" data-vdverz="${i}"><p class="vd-ures">Verziók betöltése…</p></div>`;
}
async function vdVerzioTolt(r, i){
    const el = document.querySelector(`[data-vdverz="${i}"]`); if(!el) return;
    let l = [];
    try { l = await window.sfGetClientVerziok(r.id, r.team); } catch(e){ el.innerHTML = `<p class="vd-ures">Nem sikerült betölteni: ${esc(e.message || e)}</p>`; return; }
    vdVerzTar[r.id] = l;
    const mezo = (a, k) => esc(String((a || {})[k] || '—'));
    el.innerHTML = `<p class="vd-megj">Az ügyfél korábbi, elmentett állapotai. Visszaállításkor a mostani állapot is verzióként megmarad, így az is visszahozható.</p>
        ${l.length ? `<div class="vd-lista">${l.map((v, x) => { const a = v.adat || {}, ef = a.elemzofuzet && a.elemzofuzet.a ? Object.keys(a.elemzofuzet.a).filter(k => !vdUres(a.elemzofuzet.a[k])).length : 0;
            return `<details class="vd-ver"><summary><b>${vdIdo(v.ido)}</b> · ${esc(v.nev || '—')} · <span>${esc(v.ok || '')}</span></summary>
                <div class="vd-ver-b"><div class="vd-ver-m"><span>Név: <b>${mezo(a, 'name')}</b></span><span>Telefon: <b>${mezo(a, 'phone')}</b></span><span>Státusz: <b>${mezo(a, 'status')}</b></span>
                    <span>Kezelő: <b>${mezo(a, 'ownerName')}</b></span><span>Elemzőfüzet: <b>${ef} kitöltött mező</b></span><span>Ügyletek: <b>${(a.ugyletek || []).length}</b></span></div>
                ${v.valtozott && v.valtozott.length ? `<small>Utána változott: ${esc(vdCimkek(v.valtozott))}</small>` : ''}
                <button type="button" class="btn" data-vdverv="${i}" data-vdx="${x}">Visszaállítás erre</button></div></details>`; }).join('')}</div>`
            : '<p class="vd-ures">Még nincs mentett korábbi verzió – az első módosításkor készül.</p>'}`;
}
document.addEventListener('click', async e => {
    const b = e.target.closest('[data-vdverv]'); if(!b) return;
    const i = +b.dataset.vdverv, r = registry[i], v = r && (vdVerzTar[r.id] || [])[+b.dataset.vdx]; if(!v) return;
    if(!confirm(`Visszaállítod „${r.name || 'az ügyfél'}” ${vdIdo(v.ido)}-i állapotát? A mostani állapot verzióként megmarad.`)) return;
    const adat = vdTiszta(v.adat); ['ownerUid', 'ownerName', 'ownerEmail', 'team', 'torolve'].forEach(k => delete adat[k]);
    const elo = vdCache[r.id]; if(elo) await vdVerzio(r.id, elo, 'Verzió-visszaállítás előtt', Object.keys(adat));
    Object.assign(r, adat); store.save('sf_registry', registry);
    try { await window.sfSaveClientNyers(r.id, adat); vdCache[r.id] = vdOsszefesul(vdCache[r.id] || {}, adat); vdNaplo('verzio', r.id, r, vdIdo(v.ido) + '-i állapot'); }
    catch(err){ alert('Nem sikerült visszaállítani: ' + ((err && err.message) || err)); return; }
    renderRegistry(); if(typeof renderKetorasList === 'function') renderKetorasList();
});

// ===== ÜGYFELEK ÁTHOZATALA AZ OVB PORTÁLRÓL (Beállítások → Ügyfelek importja) =====
// A Portál „Exportálás” gombja Excel-XML-t (SpreadsheetML) ad. Csak azt hozzuk át, amit a Sikerfüzet
// is tárol: név, telefonszám, település, életkor, családi állapot, gyerekek, megjegyzés – a többi
// (e-mail, születésnap, ügyfélszám, termékek, akciók…) szándékosan kimarad.
function ovbXmlSorok(szoveg){
    const doc = new DOMParser().parseFromString(szoveg, 'application/xml');
    if(doc.getElementsByTagName('parsererror').length) throw new Error('A fájl nem olvasható XML.');
    const NS = 'urn:schemas-microsoft-com:office:spreadsheet';
    const sorok = [...doc.getElementsByTagNameNS(NS, 'Row')].map(row => {
        const out = [];
        for(const c of row.getElementsByTagNameNS(NS, 'Cell')){
            const idx = +(c.getAttributeNS(NS, 'Index') || 0); while(idx && out.length < idx - 1) out.push('');
            const d = c.getElementsByTagNameNS(NS, 'Data')[0]; out.push(d ? (d.textContent || '').trim() : '');
        }
        return out;
    });
    if(sorok.length < 2) throw new Error('A fájlban nincs ügyfél.');
    const fej = sorok[0].map(h => h.trim());
    if(!fej.includes('Név')) throw new Error('Ez nem az OVB Portál ügyféllistája (hiányzik a „Név” oszlop).');
    return sorok.slice(1).map(s => Object.fromEntries(fej.map((h, i) => [h, s[i] || '']))).filter(o => o['Név']);
}
function ovbTelefon(v){
    const d = String(v || '').replace(/\D/g, '');
    const n = d.startsWith('36') ? d.slice(2) : d.startsWith('06') ? d.slice(2) : d;
    if(n.length === 9){ const k = n.startsWith('1') ? 1 : 2; return `+36 ${n.slice(0, k)} ${n.slice(k, k + 3)} ${n.slice(k + 3)}`; }
    if(n.length === 8 && n.startsWith('1')) return `+36 1 ${n.slice(1, 4)} ${n.slice(4)}`;
    return String(v || '').trim();
}
function ovbTelepules(o){
    const m = /^\s*\d{4}\s+([^,]+?)\s*,/.exec(o['Partner cím'] || '');
    if(m) return m[1].trim();
    const m2 = /^\s*\d{4}\s+([A-ZÁÉÍÓÖŐÚÜŰ][^\s,]+)/.exec(o['OVB Cím'] || '');
    return m2 ? m2[1].trim() : '';
}
function ovbUgyfel(o){
    const alap = regPdfEmber({ nev: '', tel: '', lakas: o['Családi áll.'], gyerek: o['Gyerekek'], megj: o['Megjegyzés ügyfél'] });
    const details = { ...alap.details };
    const kor = String(o['Kor'] || '').trim(); if(/^\d{1,3}$/.test(kor) && +kor < 120) details.eletkor = kor;
    // Üzletkötő → Tanácsadó (több is lehet „Név (+36…); Név2 (…)” alakban: az első), Kezelő → Kezelő
    const nevTiszta = v => String(v || '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    const tanacsado = nevTiszta(String(o['Üzletkötők'] || '').split(';')[0]), kezelo = nevTiszta(o['Kezelő']);
    return { name: String(o['Név'] || '').trim().replace(/\s+/g, ' '), phone: ovbTelefon(o['Telefonszám']), lakhely: ovbTelepules(o), details, tanacsado, kezelo };
}
// A Portál kezelőjét a csapat felhasználói közül név szerint keressük (ékezet és névsorrend nem számít).
const ovbNevKulcs = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\s+/).filter(Boolean).sort().join(' ');
function ovbKezeloKeres(nev){
    const k = ovbNevKulcs(nev); if(!k) return null;
    return (window.sfEmployeesList || []).find(e => ovbNevKulcs(e.name) === k) || null;
}
window.sfOvbImportPanel = async function(host){
    const owner = (typeof window.sfCurrentUser === 'object' && window.sfCurrentUser) || {};
    host.innerHTML = `<section class="card bl-k ovbi"><h3>Ügyfelek áthozatala az OVB Portálról</h3>
        <p class="bl-megj">A Portálon az ügyféllistánál nyomd meg az <b>Exportálás</b> gombot, és az így kapott XML-fájlt válaszd ki itt. Csak azt hozom át, amit a Sikerfüzet is tárol:
        <b>név, telefonszám, település, életkor, családi állapot, gyerekek, megjegyzés</b>, az <b>üzletkötő</b> tanácsadóként, a <b>kezelő</b> kezelőként. Az e-mail, a születésnap, az ügyfélszám, a termékek és az akciók nem kerülnek át.</p>
        <div class="bl-ej-g"><label class="btn primary ovbi-fajl">XML-fájl kiválasztása<input type="file" accept=".xml,text/xml,application/xml" hidden data-ovbifajl></label><span class="bl-ej-uzi" data-ovbiuzi role="status"></span></div>
        <div data-ovbilista></div></section>`;
    const uzi = t => { const u = host.querySelector('[data-ovbiuzi]'); if(u) u.textContent = t; };
    const telKulcs = v => String(v || '').replace(/\D/g, '').replace(/^36/, '').replace(/^06/, '');
    const nevKulcs = v => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
    let sorok = [];
    const rajz = () => {
        const l = host.querySelector('[data-ovbilista]'), uj = sorok.filter(s => !s.dup).length;
        l.innerHTML = `<p class="bl-megj ovbi-info">Mivel fent vannak a Portálon, az új ügyfelek <b>„Lezárt – Ügyfél”</b> státuszt és <b>„Portálon fent”</b> jelölést kapnak (a havi teljesítménybe nem számít bele).</p>
            <p class="bl-megj">${sorok.length} ügyfél a fájlban · <b>${uj}</b> új${sorok.length - uj ? ` · ${sorok.length - uj} már szerepel a füzetedben (ezeknél bepipálva csak az üres mezőket töltöm ki)` : ''}. Pipáld ki, akit nem kérsz.</p>
            <div class="ovbi-fej"><label class="ovbi-pipa"><input type="checkbox" data-ovbimind${sorok.every(s => s.be) ? ' checked' : ''}> Mind</label><span>Név</span><span>Telefon</span><span>Település</span><span>Egyéb</span></div>
            <div class="ovbi-l">${sorok.map((s, i) => `<label class="ovbi-s${s.dup || s.tel ? ' dup' : ''}"><input type="checkbox" data-ovbis="${i}"${s.be ? ' checked' : ''}>
                <b>${esc(s.u.name)}${s.dup ? ` <em>${s.sajat ? 'már szerepel' : 'másnál szerepel'}</em>` : s.tel ? ` <em class="tel" title="Ugyanez a telefonszám: ${esc(s.tel.name || '')}">azonos szám: ${esc(s.tel.name || '')}</em>` : ''}</b><span>${esc(s.u.phone || '—')}</span><span>${esc(s.u.lakhely || '—')}</span>
                <small>${esc([s.u.details.eletkor ? s.u.details.eletkor + ' éves' : '', s.u.details.lakas, s.u.details.gyerekek, s.u.tanacsado ? 'Tanácsadó: ' + s.u.tanacsado : '', s.u.kezelo ? 'Kezelő: ' + s.u.kezelo : '', s.u.details.megjegyzes ? 'megjegyzés' : ''].filter(Boolean).join(' · '))}</small></label>`).join('')}</div>
            <div class="bl-ej-g"><button type="button" class="btn primary" data-ovbiment></button><button type="button" class="btn" data-ovbimegse>Mégse</button></div>`;
        szamol();
    };
    const szamol = () => { const b = host.querySelector('[data-ovbiment]'); if(!b) return; const n = sorok.filter(s => s.be), u = n.filter(s => !s.dup).length, k = n.length - u;
        b.disabled = !n.length; b.textContent = !n.length ? 'Nincs kiválasztva' : [u ? `${u} új ügyfél felvétele` : '', k ? `${k} kiegészítése` : ''].filter(Boolean).join(' + '); };
    host.addEventListener('change', async e => {
        if(e.target.matches('[data-ovbifajl]')){
            const f = e.target.files && e.target.files[0]; e.target.value = ''; if(!f) return;
            try {
                const lista = ovbXmlSorok(await f.text()).map(ovbUgyfel).filter(u => u.name);
                // Duplikáció: a füzetben már szereplő (név – ékezet és sorrend nélkül – vagy azonos telefonszám), és a fájlon belüli ismétlés
                const tk = v => { const t = telKulcs(v); return t.length >= 8 ? t : ''; };
                // ugyanaz az ember: azonos név, és a telefonszám nem mond ellent. Az azonos telefonszám önmagában nem elég
                // (családtagok, cégek osztoznak rajta) – azt csak jelezzük.
                const egyezik = (a, b) => !!ovbNevKulcs(a.name) && ovbNevKulcs(a.name) === ovbNevKulcs(b.name) && (!tk(a.phone) || !tk(b.phone) || tk(a.phone) === tk(b.phone));
                const telEgy = (a, b) => !!tk(a.phone) && tk(a.phone) === tk(b.phone);
                const latott = []; let ism = 0;
                sorok = [];
                for(const u of lista){
                    if(latott.some(x => egyezik(x, u))){ ism++; continue; }   // a fájlban kétszer szerepel: csak egyszer jön át
                    latott.push(u);
                    const m = registry.find(r => r && !regIsArchived(r.status) && egyezik(r, u)) || registry.find(r => r && egyezik(r, u));
                    const sajatE = m && (!m.ownerUid || !owner.uid || m.ownerUid === owner.uid);
                    const tel = !m ? registry.find(r => r && telEgy(r, u)) : null;   // más néven, azonos számmal: új ügyfél, de alapból nincs bepipálva
                    sorok.push({ u, dup: m || null, sajat: !!sajatE, tel: tel || null, be: !m && !tel });
                }
                if(ism) uzi(`${ism} ismétlődő sort a fájlon belül kihagytam.`);
                uzi(`${f.name} · ${sorok.length} ügyfél beolvasva${ism ? ` · ${ism} ismétlődő sor a fájlban kihagyva` : ''}`); rajz();
            } catch(err){ uzi(''); alert('Nem sikerült beolvasni: ' + (err && err.message || err)); }
            return;
        }
        const s = e.target.closest('[data-ovbis]'); if(s){ sorok[+s.dataset.ovbis].be = s.checked; szamol(); return; }
        if(e.target.matches('[data-ovbimind]')){ sorok.forEach(x => { x.be = e.target.checked; }); host.querySelectorAll('[data-ovbis]').forEach(x => { x.checked = e.target.checked; }); szamol(); }
    });
    host.addEventListener('click', e => {
        if(e.target.closest('[data-ovbimegse]')){ sorok = []; host.querySelector('[data-ovbilista]').innerHTML = ''; uzi(''); return; }
        const mb = e.target.closest('[data-ovbiment]'); if(!mb || mb.disabled) return; mb.disabled = true;   // dupla kattintás se vegye fel kétszer
        const status = 'Lezárt – Ügyfél', portal = true;   // a Portálon lévő ügyfél már lezárt ügyfél
        let uj = 0, kieg = 0;
        sorok.forEach((s, n) => {
            if(!s.be) return;
            if(s.dup){   // meglévő ügyfél: új nem jön létre, csak a saját ügyfeled üres mezői töltődnek ki
                if(!s.sajat) return;
                const r = s.dup; let valt = false;
                for(const k of ['phone', 'lakhely']) if(!String(r[k] || '').trim() && s.u[k]){ r[k] = s.u[k]; valt = true; }
                if(!String(r.munkatars || '').trim() && s.u.tanacsado){ r.munkatars = s.u.tanacsado; valt = true; }
                r.details = r.details || {};
                for(const [k, v] of Object.entries(s.u.details)) if(v && !String(r.details[k] || '').trim()){ r.details[k] = v; valt = true; }
                if(portal && !r.portal){ r.portal = true; valt = true; }
                if(valt){ kieg++; const i = registry.indexOf(r); if(i >= 0) persistReg(i); }
                return;
            }
            const localKey = '_lk_' + Date.now() + '_' + Math.random().toString(36).slice(2);
            // a státusz csak beállítódik: nem kerül a lezárás-naplóba, így a havi teljesítményt nem torzítja
            // Kezelő: a Portál kezelője, ha megvan a csapatban (másét csak vezető veheti fel), különben te
            const kz = ovbKezeloKeres(s.u.kezelo), ow = kz && (kz.uid === owner.uid || window.sfIsLeader) ? { uid: kz.uid, email: kz.email || '', name: kz.name || kz.email || '' } : owner;
            const r = { name: s.u.name, munkatars: s.u.tanacsado || owner.name || '', ajanlo: '', phone: s.u.phone, lakhely: s.u.lakhely, status, tp: false, mt: false,
                        elemzes: false, portal, tanacsadas: false, ajanlasok: '', details: { ...s.u.details }, celok: {},
                        ownerUid: ow.uid || '', ownerEmail: ow.email || '', ownerName: ow.name || '',
                        created: new Date(Date.now() - n).toISOString(), _localKey: localKey };
            registry.push(r); uj++;
            if(typeof window.sfAddClient === 'function'){
                window.sfAddClient(regClientPayload(r)).then(id => {
                    if(!id) return;
                    const rec = registry.find(x => x._localKey === localKey);
                    if(rec){ rec.id = id; delete rec._localKey; store.save('sf_registry', registry); persistReg(registry.indexOf(rec)); }
                }).catch(err => console.warn('Ügyfél mentése sikertelen:', err));
            }
        });
        store.save('sf_registry', registry);
        try { renderRegistry(); refreshMoneyCareer(); } catch(_){}
        sorok = []; host.querySelector('[data-ovbilista]').innerHTML = '';
        uzi(`Kész ✓ – ${uj} új ügyfél felvéve${kieg ? `, ${kieg} meglévő kiegészítve` : ''}.`);
        if(typeof sfToast === 'function') sfToast(`${uj} ügyfél áthozva az OVB Portálról.`);
    });
};
