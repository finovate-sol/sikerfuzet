// ===== IRODA BEOSZTÁS – a közös Google-táblázat (IRODABEOSZTÁS) megjelenítése és írása =====
// A táblázat a forrás: fülenként (A/B/C) egy hét, fülön belül irodánként egy blokk
// („JUDIK IRODA … 2026.12.14-20.”, alatta a napok, majd óránként egy sor 8:00–22:00).
// Egy óra foglalt, ha a cellában szöveg van VAGY ki van színezve (a többórás bejegyzés
// gyakran csak az első cellában ír, a többit színezi).
//  · Naptár-esemény Forgách utcai helyszínnel → a mentés után felajánlja a szabad irodákat,
//    és a választottba beírja „Keresztnév (E)” formában (sfIrodaEsemeny, a modul.js hívja).
//  · Az oldal heti naptárként mutatja a táblázatot; a vezető innen kézzel is foglalhat/törölhet.
// A táblázat azonosítója a csapat közös beállítása (kov_quarters → iroda_cfg.sheetId).
(function(){
    const IR_ALAP_SHEET = '1MJYkivLt2gPlwx2cD7N3LbEKSlk9WOEkolxUjJ-tcN8';
    const IR_HELY_RE = /forg[aá]c[hs]|gold\s*irodah/i;
    const IR_NAPOK = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
    const IR_HONAP = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
    const IR_FOGL = 'sf_iroda_fogl', IR_NEV = 'sf_iroda_nev';
    let irSheetId = null, irHetek = null, irHetKulcs = null, irHiba = '', irTolt = false, irSzuro = 'mind';

    const irVezeto = () => !window.sfIsConfigured || !!window.sfIsAdmin || !!window.sfIsLeader || !!window.sfIsTeamAdmin;
    const irPad = n => String(n).padStart(2, '0');
    const irDs = d => d.getFullYear() + '-' + irPad(d.getMonth() + 1) + '-' + irPad(d.getDate());
    const irDp = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
    const irHetfoja = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
    const irPlusz = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
    const irRovid = s => { const d = irDp(s); return irPad(d.getMonth() + 1) + '.' + irPad(d.getDate()) + '.'; };
    const irSzep = s => s.charAt(0) + s.slice(1).toLowerCase();
    const irTermNev = n => n.replace(/\s+/g, ' ').trim().split(' ').map(irSzep).join(' ');

    // ---- beállítás (táblázat azonosító) ----
    async function irCfg(){
        if(irSheetId) return irSheetId;
        let c = null;
        try { if(window.sfIsConfigured && typeof window.sfGetKovQuarter === 'function') c = await window.sfGetKovQuarter('iroda_cfg'); } catch(e){}
        irSheetId = (c && c.sheetId) || store.load('sf_iroda_sheet', null) || IR_ALAP_SHEET;
        return irSheetId;
    }

    // ---- Google Sheets API ----
    async function irApi(ut, opt){
        const tok = await window.sfSheetsToken?.();
        if(!tok) throw Object.assign(new Error('A Google-fiók nincs összekötve.'), { kod: 'nincs' });
        const hiv = t => fetch('https://sheets.googleapis.com/v4/spreadsheets/' + ut, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, (opt && opt.headers) || {}) }));
        let r = await hiv(tok);
        if(r.status === 401){ const t2 = await window.sfSheetsToken?.(true); if(t2) r = await hiv(t2); }
        if(!r.ok){
            let m = ''; try { m = ((await r.json()).error || {}).message || ''; } catch(e){}
            const e = new Error(r.status === 403 ? 'Nincs hozzáférésed a táblázathoz (vagy hiányzik a táblázat-jog). ' + m : r.status === 404 ? 'A táblázat nem található.' : 'Táblázat-hiba (' + r.status + '): ' + m);
            e.kod = r.status === 403 ? 'jog' : 'hiba'; throw e;
        }
        return r.json();
    }
    const irFeher = bg => !bg || (bg.red == null && bg.green == null && bg.blue == null) || ((bg.red ?? 0) > .96 && (bg.green ?? 0) > .96 && (bg.blue ?? 0) > .96);
    const irSzin = bg => irFeher(bg) ? '' : `rgb(${Math.round((bg.red || 0) * 255)},${Math.round((bg.green || 0) * 255)},${Math.round((bg.blue || 0) * 255)})`;
    // „2026.12.28-01.03.” → a hét hétfője
    function irHetDatum(t){ const m = String(t || '').match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/); return m ? irHetfoja(new Date(+m[1], +m[2] - 1, +m[3])) : null; }

    // Egy fül rácsából a heti irodablokkok
    function irFulBont(tab, sheetId, sorok){
        const cel = (r, c) => { const x = ((sorok[r] || {}).values || [])[c] || {}; return { t: String(x.formattedValue || '').trim(), bg: (x.effectiveFormat || {}).backgroundColor }; };
        const ki = [];
        sorok.forEach((sor, r) => ((sor && sor.values) || []).forEach((x, c) => {
            const t = String((x && x.formattedValue) || '').trim();
            if(!/IRODA|ROOM|TÁRGYAL/i.test(t) || /\d{4}\./.test(t)) return;
            let het = null; for(let k = c + 1; k <= c + 9 && !het; k++) het = irHetDatum(cel(r, k).t);
            if(!het) return;
            const orak = [];
            for(let rr = r + 3; rr < sorok.length; rr++){ const m = cel(rr, c).t.match(/^(\d{1,2})[:.](\d{2})$/); if(!m) break; orak.push({ h: +m[1], r: rr }); }
            if(!orak.length) return;
            const napok = [0, 1, 2, 3, 4, 5, 6].map(i => ({ nap: irDs(irPlusz(het, i)), c: c + 1 + i }));
            const cellak = orak.map(o => napok.map(n => { const x = cel(o.r, n.c); return { t: x.t, szin: irSzin(x.bg), r: o.r, c: n.c }; }));
            // színezett, üres cella: a fölötte lévő, ugyanolyan színű bejegyzés folytatása
            for(let j = 0; j < napok.length; j++) for(let i = 0; i < cellak.length; i++){
                const x = cellak[i][j]; x.fogl = !!(x.t || x.szin);
                x.cimke = x.t || (x.szin && i > 0 && cellak[i - 1][j].szin === x.szin ? cellak[i - 1][j].cimke : (x.szin ? 'Foglalt' : ''));
            }
            ki.push({ tab, sheetId, het: irDs(het), nev: irTermNev(t), orak, napok, cellak });
        }));
        return ki;
    }
    async function irBeolvas(){
        const id = await irCfg();
        const meta = await irApi(id + '?fields=sheets.properties(title,sheetId)');
        const fulek = (meta.sheets || []).map(s => s.properties);
        const q = fulek.map(f => 'ranges=' + encodeURIComponent(`'${f.title.replace(/'/g, "''")}'!A1:Z80`)).join('&');
        const adat = await irApi(id + '?includeGridData=true&' + q + '&fields=' + encodeURIComponent('sheets(properties(title,sheetId),data(rowData(values(formattedValue,effectiveFormat/backgroundColor))))'));
        const hetek = {};
        (adat.sheets || []).forEach(s => { const sorok = ((s.data || [])[0] || {}).rowData || [];
            irFulBont(s.properties.title, s.properties.sheetId, sorok).forEach(b => { (hetek[b.het] = hetek[b.het] || { het: b.het, tab: b.tab, termek: [] }).termek.push(b); }); });
        return hetek;
    }
    // írás: cellák értéke (törlésnél a háttérszín is)
    async function irCellakIr(termek, cellak, szoveg, torol){
        const id = await irCfg();
        const kerek = cellak.map(x => ({ updateCells: { range: { sheetId: termek.sheetId, startRowIndex: x.r, endRowIndex: x.r + 1, startColumnIndex: x.c, endColumnIndex: x.c + 1 },
            rows: [{ values: [torol ? {} : { userEnteredValue: { stringValue: szoveg } }] }], fields: torol ? 'userEnteredValue,userEnteredFormat.backgroundColor' : 'userEnteredValue' } }));
        if(kerek.length) await irApi(id + ':batchUpdate', { method: 'POST', body: JSON.stringify({ requests: kerek }) });
    }

    // ---- időpont → órasorok ----
    function irSorok(termek, nap, tol, ig){
        const j = termek.napok.findIndex(n => n.nap === nap); if(j < 0) return null;
        const t0 = tol.getHours() * 60 + tol.getMinutes(), t1 = ig.getHours() * 60 + ig.getMinutes() + (irDs(ig) > irDs(tol) ? 1440 : 0);
        return termek.orak.map((o, i) => ({ o, i })).filter(({ o }) => o.h * 60 < t1 && (o.h + 1) * 60 > t0).map(({ i }) => termek.cellak[i][j]);
    }
    async function irFrissHetek(){ irHetek = await irBeolvas(); return irHetek; }

    // ---- foglalások nyilvántartása (eseményazonosító → beírt cellák), hogy módosításkor ki tudjuk venni ----
    const irFoglLista = () => store.load(IR_FOGL, {}) || {};
    const irFoglMent = (id, f) => { const l = irFoglLista(); if(f) l[id] = f; else delete l[id]; store.save(IR_FOGL, l); };
    async function irFoglTorol(id){
        const f = id && irFoglLista()[id]; if(!f) return false;
        const hetek = await irFrissHetek(), h = hetek[f.het], t = h && h.termek.find(x => x.nev === f.terem);
        if(t){ const cel = []; t.cellak.forEach(sor => sor.forEach(x => { if(f.cellak.some(k => k[0] === x.r && k[1] === x.c) && x.t === f.szoveg) cel.push(x); }));
            await irCellakIr(t, cel, '', true); }
        irFoglMent(id, null); return true;
    }

    // ---- közös ablak ----
    function irModal(html){
        const ov = document.createElement('div'); ov.className = 'modal-overlay ir-ov';
        ov.innerHTML = `<div class="modal ir-modal">${html}</div>`;
        document.body.appendChild(ov);
        const zar = () => { ov.remove(); document.removeEventListener('keydown', ek); };
        const ek = e => { if(e.key === 'Escape') zar(); };
        document.addEventListener('keydown', ek);
        ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-irx]')) zar(); });
        return { ov, zar };
    }
    const irFej = (cim, al) => `<div class="modal-head"><div><h3>${cim}</h3>${al ? `<p class="ir-m-al">${al}</p>` : ''}</div><button type="button" class="modal-x" data-irx aria-label="Bezárás">&times;</button></div>`;
    const irIdoSzo = (a, b) => `${a.getFullYear()}. ${IR_HONAP[a.getMonth()]} ${a.getDate()}. (${IR_NAPOK[(a.getDay() + 6) % 7].toLowerCase()}) ${irPad(a.getHours())}:${irPad(a.getMinutes())}–${irPad(b.getHours())}:${irPad(b.getMinutes())}`;
    const irCsatolGomb = '<div class="ir-csatol"><p>Az Iroda beosztás a közös Google-táblázatot olvassa és írja. Ehhez egyszer engedélyezned kell a Sikerfüzetnek a Google-táblázatok elérését.</p><button type="button" class="btn primary" data-ircsatol>Google-táblázat összekötése</button></div>';
    function irSajatNev(){
        const m = store.load(IR_NEV, ''); if(m) return m;
        const u = window.sfCurrentUser || {}, n = String(u.name || u.displayName || '').trim().split(/\s+/);
        return n.length > 1 ? n[n.length - 1] : (n[0] || '');
    }
    function irToast(t){
        const d = document.createElement('div'); d.className = 'ir-toast'; d.textContent = t; document.body.appendChild(d);
        setTimeout(() => d.classList.add('ki'), 3200); setTimeout(() => d.remove(), 3700);
    }

    // ===== Naptár-esemény → iroda foglalása (a modul.js hívja mentés után) =====
    window.sfIrodaEsemeny = async function(e){
        try {
            if(!e || !window.sfIsConfigured) return;
            const most = IR_HELY_RE.test(e.hely || ''), volt = !!(e.regi && IR_HELY_RE.test(e.regi.hely || ''));
            const ugyanaz = !!e.regi && volt && most && new Date(e.regi.start).getTime() === e.start.getTime() && new Date(e.regi.end).getTime() === e.end.getTime();
            const vanFogl = !!(e.id && irFoglLista()[e.id]);
            if(ugyanaz) return;   // sem a hely, sem az idő nem változott
            // máshová vagy más időpontra került: a régi foglalást kivesszük
            if(vanFogl){ try { await irFoglTorol(e.id); if(!most) irToast('Az iroda-foglalást kivettem a táblázatból.'); } catch(err){ console.warn('Iroda-foglalás törlése:', err); } }
            if(!most || e.egesz) return;
            irValaszto(e);
        } catch(err){ console.warn('Iroda beosztás:', err); }
    };
    function irValaszto(e){
        const tipusJel = e.suffix || e.tipus || '';
        const { ov, zar } = irModal(irFej('Iroda foglalása', 'Forgách utca · ' + irIdoSzo(e.start, e.end)) + '<div class="modal-body ir-urlap" id="irVb"></div>');
        const vb = ov.querySelector('#irVb'), zaro = t => `<div class="ir-gombok"><span></span><button type="button" class="btn" data-irx>${t}</button></div>`;
        let allapot = [];
        const rajz = async () => {
            if(!window.sfSheetsJog?.()){ vb.innerHTML = irCsatolGomb + zaro('Most nem'); return; }
            vb.innerHTML = '<p class="ir-tolt">Szabad irodák keresése…</p>';
            let hetek; try { hetek = await irFrissHetek(); } catch(err){ vb.innerHTML = `<p class="ir-hiba">${esc(err.message)}</p>` + (err.kod === 'jog' || err.kod === 'nincs' ? irCsatolGomb : '') + zaro('Bezárás'); return; }
            const nap = irDs(e.start), hk = irDs(irHetfoja(e.start)), h = hetek[hk];
            if(!h){ vb.innerHTML = `<p class="ir-hiba">Ez a hét (${irRovid(hk)} kezdettel) még nincs benne az irodabeosztás táblázatában, ezért most nem tudok irodát foglalni. Az esemény elmentődött.</p>` + zaro('Rendben'); return; }
            allapot = h.termek.map(t => { const s = irSorok(t, nap, e.start, e.end) || [], fogl = s.filter(x => x.fogl);
                return { t, s, szabad: s.length > 0 && !fogl.length, kik: [...new Set(fogl.map(x => x.cimke))].join(', ') }; });
            if(!allapot.some(a => a.s.length)){ vb.innerHTML = '<p class="ir-hiba">Erre az időpontra nincs sor a táblázatban (8:00 és 22:00 között lehet foglalni). Az esemény elmentődött.</p>' + zaro('Rendben'); return; }
            const szabad = allapot.filter(a => a.szabad);
            vb.innerHTML = `<label>Név a táblázatban<input id="irNev" type="text" value="${esc(irSajatNev())}" placeholder="Keresztnév" autocomplete="off"></label>
                <p class="ir-elonez">Ezt írom be: <b id="irEl"></b></p>
                ${szabad.length ? '<p class="ir-m-szov">Válaszd ki, melyik irodába kerüljön:</p>' : '<p class="ir-hiba">Ebben az időpontban egyik iroda sem szabad. Az esemény elmentődött, de irodát nem foglaltam.</p>'}
                <div class="ir-termek">${allapot.map(a => `<button type="button" class="ir-terem-g${a.szabad ? ' szabad' : ''}" ${a.szabad ? `data-irvalaszt="${esc(a.t.nev)}"` : 'disabled'}>
                    <b>${esc(a.t.nev)}</b><span>${a.szabad ? 'Szabad' : a.s.length ? 'Foglalt' + (a.kik ? ': ' + esc(a.kik) : '') : 'Nincs ilyen sor'}</span></button>`).join('')}</div>
                <p class="ir-hiba" id="irHiba" hidden></p>` + zaro(szabad.length ? 'Most nem' : 'Rendben');
            const el = () => { ov.querySelector('#irEl').textContent = `${ov.querySelector('#irNev').value.trim() || '…'}${tipusJel ? ' (' + tipusJel + ')' : ''}`; };
            el(); ov.querySelector('#irNev').addEventListener('input', el);
        };
        ov.addEventListener('click', async ev => {
            if(ev.target.closest('[data-ircsatol]')){ try { await window.sfSheetsCsatol(); } catch(err){ alert(err.message || err); } rajz(); return; }
            const b = ev.target.closest('[data-irvalaszt]'); if(!b) return;
            const nevEl = ov.querySelector('#irNev'), nev = nevEl.value.trim(); if(!nev){ nevEl.focus(); return; }
            store.save(IR_NEV, nev);
            const a = allapot.find(x => x.t.nev === b.dataset.irvalaszt), szoveg = nev + (tipusJel ? ' (' + tipusJel + ')' : '');
            const hiba = t => { const p = ov.querySelector('#irHiba'); if(p){ p.textContent = t; p.hidden = false; } };
            b.disabled = true; b.querySelector('span').textContent = 'Beírás…';
            try {
                // közben más is foglalhatott: frissen újra megnézzük
                const h = (await irFrissHetek())[a.t.het], t = h && h.termek.find(x => x.nev === a.t.nev), s = t && irSorok(t, irDs(e.start), e.start, e.end);
                if(!s || !s.length || s.some(x => x.fogl)){ await rajz(); hiba('Közben valaki lefoglalta ezt az irodát – válassz másikat.'); return; }
                await irCellakIr(t, s, szoveg);
                if(e.id) irFoglMent(e.id, { het: t.het, terem: t.nev, szoveg, cellak: s.map(x => [x.r, x.c]) });
                zar(); irToast(`${t.nev} lefoglalva: ${szoveg}`);
                const pg = document.getElementById('page-iroda'); if(pg && !pg.hidden) irBetolt();
            } catch(err){ hiba('Nem sikerült beírni: ' + (err.message || err)); b.disabled = false; b.querySelector('span').textContent = 'Szabad'; }
        });
        rajz();
    }

    // ===== Az oldal: heti naptár a táblázatból =====
    function irBlokkok(t, j){
        // az egymást követő, azonos bejegyzésű órák egy blokkba
        const ki = []; let akt = null;
        t.cellak.forEach((sor, i) => { const x = sor[j];
            if(x.fogl && akt && akt.cimke === x.cimke && akt.ig === i){ akt.ig = i + 1; akt.cel.push(x); return; }
            akt = x.fogl ? { cimke: x.cimke, szin: x.szin, tol: i, ig: i + 1, cel: [x] } : null; if(akt) ki.push(akt); });
        return ki;
    }
    function irRajz(){
        const body = document.getElementById('irodaBody'); if(!body) return;
        const kulcsok = Object.keys(irHetek || {}).sort();
        if(irHetek && (!irHetKulcs || !irHetek[irHetKulcs])){
            const ma = new Date(), alap = irDs(irHetfoja(ma.getDay() === 0 || ma.getDay() === 6 ? irPlusz(ma, 2) : ma));
            irHetKulcs = irHetek[alap] ? alap : (kulcsok.find(k => k >= alap) || kulcsok[kulcsok.length - 1] || null);
        }
        const h = irHetek && irHetKulcs ? irHetek[irHetKulcs] : null, ix = kulcsok.indexOf(irHetKulcs);
        let cim = '';
        if(h){ const a = irDp(h.het), v = irPlusz(a, 6);
            cim = a.getMonth() === v.getMonth() ? `${a.getFullYear()}. ${IR_HONAP[a.getMonth()]} ${a.getDate()}–${v.getDate()}.` : `${a.getFullYear()}. ${IR_HONAP[a.getMonth()]} ${a.getDate()}. – ${IR_HONAP[v.getMonth()]} ${v.getDate()}.`; }
        const per = h ? `<div class="st2-per ir-per"><button type="button" data-irlep="-1" aria-label="Előző hét"${ix <= 0 ? ' disabled' : ''}>‹</button><b>${esc(cim)}</b><button type="button" data-irlep="1" aria-label="Következő hét"${ix >= kulcsok.length - 1 ? ' disabled' : ''}>›</button></div>` : '';
        const gombok = `<a class="btn" href="https://docs.google.com/spreadsheets/d/${esc(irSheetId || IR_ALAP_SHEET)}/edit" target="_blank" rel="noopener">Táblázat ↗</a>`
            + (h && irVezeto() ? '<button type="button" class="btn primary" data-iruj>+ Foglalás</button>' : '');
        let tart = '';
        if(window.sfIsConfigured && !window.sfSheetsJog?.()) tart = irCsatolGomb;
        else if(irHiba) tart = `<p class="ir-hiba">${esc(irHiba)}</p>` + (/hozzáférés|összekötve/.test(irHiba) ? irCsatolGomb : '');
        else if(!irHetek) tart = '<p class="ir-tolt">A táblázat betöltése…</p>';
        else if(!h) tart = '<p class="ir-tolt">A táblázatban nem találtam heti beosztást.</p>';
        else {
            const termek = h.termek.filter(t => irSzuro === 'mind' || t.nev === irSzuro), ma = irDs(new Date()), ref = h.termek[0];
            const napIx = [0, 1, 2, 3, 4, 5, 6].filter(j => j < 5 || h.termek.some(t => irBlokkok(t, j).length));
            const szuro = `<div class="sf-seg ir-szuro">${[['mind', 'Mind']].concat(h.termek.map(t => [t.nev, t.nev.replace(/\s*iroda$/i, '')])).map(([k, n]) => `<button type="button" data-irszuro="${esc(k)}" class="${irSzuro === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>`;
            const ossz = termek.reduce((s, t) => s + napIx.reduce((s2, j) => s2 + irBlokkok(t, j).length, 0), 0);
            // óránként, mint a táblázatban: minden óra külön sor, a foglalt órában ott a bejegyzés
            const en = irSajatNev().toLowerCase(), vez = irVezeto();
            const cella = (t, j, h) => { const i = t.orak.findIndex(o => o.h === h); if(i < 0) return '<td class="ir-o"></td>';
                const x = t.cellak[i][j], n = t.napok[j].nap, mult = n < ma ? ' mult' : '', mai = n === ma ? ' ma' : '';
                if(!x.fogl) return `<td class="ir-o${mai}${mult}">${vez ? `<button type="button" class="ir-oc ures" data-iruj data-irt="${esc(t.nev)}" data-irn="${n}" data-iro="${h}" aria-label="Foglalás: ${esc(t.nev)}, ${irRovid(n)} ${h}:00">+</button>` : ''}</td>`;
                const bl = irBlokkok(t, j).find(b => i >= b.tol && i < b.ig) || { tol: i }, sajat = !!en && x.cimke.toLowerCase().startsWith(en);
                const fol = i > bl.tol ? ' kov' : '', vegig = bl.ig && i < bl.ig - 1 ? ' tovabb' : '';
                return `<td class="ir-o fogl${sajat ? ' sajat' : ''}${x.szin ? ' szines' : ''}${fol}${vegig}${mai}${mult}"${x.szin ? ` style="--ir-szin:${x.szin}"` : ''}><button type="button" class="ir-oc" data-irblokk="${esc(t.nev)}|${j}|${bl.tol}" title="${esc(x.cimke)} · ${h}:00–${h + 1}:00"${vez ? '' : ' tabindex="-1"'}><span>${esc(x.cimke)}</span></button></td>`; };
            const orak = [...new Set(termek.flatMap(t => t.orak.map(o => o.h)))].sort((x, y) => x - y);
            const tabla = `<div class="ir-termek-k">${termek.map(t => `<section class="ir-terem-k"><h3>${esc(t.nev)}</h3><div class="ir-ora-w"><table class="ir-ora" style="--ir-oszl:${napIx.length}">
                <thead><tr><th class="ir-ora-h"></th>${napIx.map(j => { const n = ref.napok[j].nap; return `<th class="${n === ma ? 'ma' : ''}"><span>${IR_NAPOK[j]}</span><small>${irRovid(n)}</small></th>`; }).join('')}</tr></thead>
                <tbody>${t.orak.map(o => `<tr><th class="ir-ora-h">${o.h}:00</th>${napIx.map(j => cella(t, j, o.h)).join('')}</tr>`).join('')}</tbody></table></div></section>`).join('')}</div>`;
            const rov = n => n.replace(/\s*iroda$/i, '').replace(/^meeting room$/i, 'Meeting');
            const lista = `<div class="ir-napok">${napIx.map(j => { const n = ref.napok[j].nap;
                return `<section class="ir-nap${n === ma ? ' ma' : ''}${n < ma ? ' mult' : ''}"><h3>${IR_NAPOK[j]} <small>${irRovid(n)}${n === ma ? ' · ma' : ''}</small></h3>
                    <table class="ir-ora" style="--ir-oszl:${termek.length}"><thead><tr><th class="ir-ora-h"></th>${termek.map(t => `<th>${esc(rov(t.nev))}</th>`).join('')}</tr></thead>
                    <tbody>${orak.map(h => `<tr><th class="ir-ora-h">${h}:00</th>${termek.map(t => cella(t, j, h)).join('')}</tr>`).join('')}</tbody></table></section>`; }).join('')}</div>`;
            tart = `<div class="ir-sav">${szuro}<span class="ir-osszeg">${ossz ? `Ezen a héten <b>${ossz}</b> foglalás` : 'Ezen a héten még nincs foglalás.'}</span></div>` + tabla + lista;
        }
        body.innerHTML = sfLapFej('Iroda beosztás', 'A Forgách utcai irodák heti beosztása a közös Google-táblázatból. Forgách utcai eseménynél mentéskor felajánlja a szabad irodákat.', per + gombok) + tart;
    }
    async function irBetolt(){
        if(irTolt) return; irTolt = true; irHiba = '';
        try { await irCfg(); if(!window.sfIsConfigured || window.sfSheetsJog?.()) await irFrissHetek(); }
        catch(err){ irHiba = err.message || String(err); }
        irTolt = false; irRajz();
    }

    // vezetői kézi foglalás / törlés
    function irKeziModal(alap){
        const h = irHetek && irHetek[irHetKulcs]; if(!h || !irVezeto()) return;
        const orak = h.termek[0].orak.map(o => o.h);
        const { ov, zar } = irModal(irFej('Új foglalás', 'A közös táblázatba írja') + `<div class="modal-body ir-urlap">
            <label>Iroda<select id="irTerem">${h.termek.map(t => `<option${t.nev === (alap && alap.terem) ? ' selected' : ''}>${esc(t.nev)}</option>`).join('')}</select></label>
            <label>Nap<select id="irNap">${h.termek[0].napok.map((n, j) => `<option value="${n.nap}"${n.nap === (alap && alap.nap) ? ' selected' : ''}>${IR_NAPOK[j]} ${irRovid(n.nap)}</option>`).join('')}</select></label>
            <div class="ir-ido"><label>Kezdés<select id="irTol">${orak.map(o => `<option value="${o}"${o === (alap && alap.ora != null ? alap.ora : 9) ? ' selected' : ''}>${o}:00</option>`).join('')}</select></label>
                <label>Vége<select id="irIg">${orak.map(o => `<option value="${o + 1}"${o + 1 === (alap && alap.ora != null ? alap.ora + 1 : 10) ? ' selected' : ''}>${o + 1}:00</option>`).join('')}</select></label></div>
            <label>Bejegyzés<input id="irSzov" type="text" placeholder="pl. Zoli (E), OKTATÁS" autocomplete="off"></label>
            <p class="ir-hiba" id="irHiba" hidden></p>
            <div class="ir-gombok"><span></span><button type="button" class="btn" data-irx>Mégse</button><button type="button" class="btn primary" data-irment>Beírás</button></div></div>`);
        const $ = id => ov.querySelector('#' + id), hiba = t => { $('irHiba').textContent = t; $('irHiba').hidden = !t; };
        setTimeout(() => $('irSzov').focus(), 30);
        ov.addEventListener('click', async ev => {
            if(!ev.target.closest('[data-irment]')) return;
            const szov = $('irSzov').value.trim(), tol = +$('irTol').value, ig = +$('irIg').value;
            if(!szov) return hiba('Írd be, mi kerüljön a táblázatba.');
            if(ig <= tol) return hiba('A vége legyen később, mint a kezdés.');
            try {
                const hh = (await irFrissHetek())[h.het], t = hh && hh.termek.find(x => x.nev === $('irTerem').value);
                const nap = $('irNap').value, a = irDp(nap), b = irDp(nap); a.setHours(tol); b.setHours(ig);
                const s = t && irSorok(t, nap, a, b);
                if(!s || !s.length) return hiba('Erre az időre nincs sor a táblázatban.');
                const fog = s.filter(x => x.fogl); if(fog.length) return hiba('Ekkor már foglalt: ' + [...new Set(fog.map(x => x.cimke))].join(', '));
                await irCellakIr(t, s, szov); zar(); irBetolt();
            } catch(err){ hiba('Nem sikerült beírni: ' + (err.message || err)); }
        });
    }
    function irBlokkModal(kulcs){
        const [nev, j, tol] = kulcs.split('|'), h = irHetek && irHetek[irHetKulcs], t = h && h.termek.find(x => x.nev === nev); if(!t) return;
        const b = irBlokkok(t, +j).find(x => x.tol === +tol); if(!b) return;
        const ido = `${t.orak[b.tol].h}:00–${t.orak[b.ig - 1].h + 1}:00`;
        const { ov, zar } = irModal(irFej(esc(b.cimke), `${esc(t.nev)} · ${IR_NAPOK[+j]} ${irRovid(t.napok[+j].nap)} · ${ido}`) + `<div class="modal-body ir-urlap">
            <p class="ir-m-szov">Ez a foglalás a közös táblázatban van. Törléskor a cellák (szöveg és színezés) kiürülnek.</p>
            <p class="ir-hiba" id="irHiba" hidden></p>
            <div class="ir-gombok"><button type="button" class="btn ir-torol" data-irtorol>Törlés</button><span></span><button type="button" class="btn" data-irx>Bezárás</button></div></div>`);
        ov.addEventListener('click', async ev => {
            if(!ev.target.closest('[data-irtorol]') || !confirm('Biztosan törlöd ezt a foglalást a táblázatból?')) return;
            try { await irCellakIr(t, b.cel, '', true); zar(); irBetolt(); }
            catch(err){ const p = ov.querySelector('#irHiba'); p.textContent = 'Nem sikerült törölni: ' + (err.message || err); p.hidden = false; }
        });
    }

    document.addEventListener('click', async e => {
        const body = document.getElementById('irodaBody'); if(!body || !body.contains(e.target)) return;
        if(e.target.closest('[data-ircsatol]')){ try { await window.sfSheetsCsatol(); } catch(err){ alert(err.message || err); } irBetolt(); return; }
        const lep = e.target.closest('[data-irlep]');
        if(lep){ const k = Object.keys(irHetek || {}).sort(), i = k.indexOf(irHetKulcs) + +lep.dataset.irlep; if(k[i]){ irHetKulcs = k[i]; irRajz(); } return; }
        const sz = e.target.closest('[data-irszuro]'); if(sz){ irSzuro = sz.dataset.irszuro; irRajz(); return; }
        const uj = e.target.closest('[data-iruj]'); if(uj){ irKeziModal({ terem: uj.dataset.irt, nap: uj.dataset.irn, ora: uj.dataset.iro ? +uj.dataset.iro : null }); return; }
        const ch = e.target.closest('[data-irblokk]'); if(ch && irVezeto()) irBlokkModal(ch.dataset.irblokk);
    });

    window.sfShowIroda = function(){ irRajz(); irBetolt(); };
    // esemény törlésekor a hozzá tartozó foglalás is kikerül a táblázatból (ha a Sikerfüzetből került be)
    window.sfIrodaTorol = async function(id){
        if(!id || !irFoglLista()[id] || (window.sfIsConfigured && !window.sfSheetsJog?.())) return;
        try { await irCfg(); if(await irFoglTorol(id)){ irToast('Az iroda-foglalás is törölve a táblázatból.'); if(document.querySelector('#page-iroda:not([hidden])')) irBetolt(); } }
        catch(err){ irToast('Az iroda-foglalást nem sikerült törölni a táblázatból: ' + (err.message || err)); }
    };
})();
