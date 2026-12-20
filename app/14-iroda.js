// ===== IRODA BEOSZTÁS – tárgyalófoglalás =====
// A csapat közös heti táblája: melyik tárgyaló mikor, kinek van lefoglalva.
// Csak a vezető (és az admin) szerkeszti, a többiek látják. Tárolás a csapat
// közös kov_quarters dokumentumaiban (a szabály: a csapat olvassa, a vezető írja):
//   iroda_cfg            → { termek:[{id, nev}] }
//   iroda_h_YYYY-MM-DD   → { lista:[{id, terem, nap, tol, ig, kinek, uid, megj}] }  (a hét hétfője)
(function(){
    const IR_ALAP_TERMEK = [{ id: 't1', nev: 'Nagy tárgyaló' }, { id: 't2', nev: 'Kis tárgyaló' }];
    const IR_NAPOK = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
    const IR_NAP_R = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
    let irHetfo = null, irTermek = null, irLista = [], irToltve = false, irGen = 0;

    const irIrhat = () => !window.sfIsConfigured || !!window.sfIsAdmin || !!window.sfIsLeader || !!window.sfIsTeamAdmin;
    const irPad = n => String(n).padStart(2, '0');
    const irDs = d => d.getFullYear() + '-' + irPad(d.getMonth() + 1) + '-' + irPad(d.getDate());
    const irDp = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const irHetfoja = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
    const irNapPlusz = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
    const irKulcs = h => 'iroda_h_' + irDs(h);
    const irUjId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const irPerc = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
    const irEn = () => (window.sfCurrentUser && window.sfCurrentUser.uid) || '';
    const irEnNev = () => { const u = window.sfCurrentUser || {}; return u.displayName || u.email || ''; };
    const irRovidDat = s => { const d = irDp(s); return irPad(d.getMonth() + 1) + '.' + irPad(d.getDate()) + '.'; };
    const irHonapok = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];

    async function irOlvas(k){
        if(window.sfIsConfigured && typeof window.sfGetKovQuarter === 'function'){
            try { const r = await window.sfGetKovQuarter(k); store.save('sf_kov_' + k, r || null); return r; } catch(e){ console.warn('Iroda beosztás olvasása:', e); }
        }
        return store.load('sf_kov_' + k, null);
    }
    async function irIr(k, d){
        store.save('sf_kov_' + k, d);
        if(window.sfIsConfigured && typeof window.sfSaveKovQuarter === 'function') await window.sfSaveKovQuarter(k, d);
    }
    const irTermekLista = () => (irTermek && irTermek.length) ? irTermek : IR_ALAP_TERMEK;
    const irTeremNev = id => (irTermekLista().find(t => t.id === id) || {}).nev || 'Törölt tárgyaló';

    async function irBetolt(){
        const gen = ++irGen, h = irHetfo;
        const [cfg, het] = await Promise.all([irOlvas('iroda_cfg'), irOlvas(irKulcs(h))]);
        if(gen !== irGen) return;
        irTermek = (cfg && Array.isArray(cfg.termek)) ? cfg.termek : null;
        irLista = (het && Array.isArray(het.lista)) ? het.lista : [];
        irToltve = true; irRajz();
    }
    // írás előtt mindig a friss állapotot olvassuk, hogy két vezető ne írja felül egymást
    async function irHetModosit(hetfo, fn){
        const k = irKulcs(hetfo), d = await irOlvas(k), l = (d && Array.isArray(d.lista)) ? d.lista.slice() : [];
        const uj = fn(l); if(!uj) return false;
        await irIr(k, { lista: uj });
        if(irDs(hetfo) === irDs(irHetfo)) irLista = uj;
        return true;
    }

    function irFej(){
        const v = irNapPlusz(irHetfo, 6), most = irDs(irAlapHet()) === irDs(irHetfo);
        const cim = irHetfo.getMonth() === v.getMonth()
            ? `${irHetfo.getFullYear()}. ${irHonapok[irHetfo.getMonth()]} ${irHetfo.getDate()}–${v.getDate()}.`
            : `${irHetfo.getFullYear()}. ${irHonapok[irHetfo.getMonth()]} ${irHetfo.getDate()}. – ${irHonapok[v.getMonth()]} ${v.getDate()}.`;
        const per = `<div class="st2-per ir-per"><button type="button" data-irlep="-1" aria-label="Előző hét">‹</button><b>${esc(cim)}</b><button type="button" data-irlep="1" aria-label="Következő hét">›</button></div>`;
        const gombok = (most ? '' : '<button type="button" class="btn" data-irma>Mai hét</button>')
            + (irIrhat() ? '<button type="button" class="btn" data-irtermek>Tárgyalók</button><button type="button" class="btn primary ir-uj" data-iruj>+ Foglalás</button>' : '');
        return sfLapFej('Iroda beosztás', irIrhat() ? 'A tárgyalók heti foglalása – a csapat látja, te szerkesztheted.' : 'A tárgyalók heti foglalása. A beosztást a vezető készíti.',
            `${per}${gombok}`);
    }
    function irSajat(f){ const en = irEn(); return (en && f.uid === en) || (!!f.kinek && f.kinek === irEnNev()); }
    function irChip(f){
        return `<button type="button" class="ir-chip${irSajat(f) ? ' sajat' : ''}" data-irf="${esc(f.id)}"${irIrhat() ? '' : ' tabindex="-1"'}>
            <b>${esc(f.tol)}–${esc(f.ig)}</b><span>${esc(f.kinek || 'Foglalt')}</span>${f.megj ? `<small>${esc(f.megj)}</small>` : ''}</button>`;
    }
    function irRajz(){
        const body = document.getElementById('irodaBody'); if(!body) return;
        const termek = irTermekLista(), ma = irDs(new Date());
        const napok = [0, 1, 2, 3, 4, 5, 6].map(i => irDs(irNapPlusz(irHetfo, i)));
        // a hétvége csak akkor látszik, ha van rá foglalás
        const lathato = napok.filter((n, i) => i < 5 || irLista.some(f => f.nap === n));
        const ezen = (t, n) => irLista.filter(f => f.terem === t && f.nap === n).sort((a, b) => irPerc(a.tol) - irPerc(b.tol));
        const ures = irIrhat() ? '' : '<span class="ir-szabad">Szabad</span>';
        const plusz = (t, n) => irIrhat() ? `<button type="button" class="ir-plusz" data-iruj data-irt="${esc(t)}" data-irn="${n}" aria-label="Foglalás: ${esc(irTeremNev(t))}, ${irRovidDat(n)}">+</button>` : '';
        const tabla = `<div class="ir-tabla-w"><table class="ir-tabla" style="--ir-nap:${lathato.length}"><thead><tr><th class="ir-th-terem">Tárgyaló</th>${lathato.map(n => { const i = napok.indexOf(n);
                return `<th class="${n === ma ? 'ma' : ''}"><span>${IR_NAPOK[i]}</span><small>${irRovidDat(n)}</small></th>`; }).join('')}</tr></thead>
            <tbody>${termek.map(t => `<tr><th class="ir-terem">${esc(t.nev)}</th>${lathato.map(n => { const l = ezen(t.id, n);
                return `<td class="${n === ma ? 'ma' : ''}${n < ma ? ' mult' : ''}">${l.map(irChip).join('') || ures}${plusz(t.id, n)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
        // mobilon napokra bontva
        const lista = `<div class="ir-napok">${lathato.map(n => { const i = napok.indexOf(n);
            return `<section class="ir-nap${n === ma ? ' ma' : ''}${n < ma ? ' mult' : ''}"><h3>${IR_NAPOK[i]} <small>${irRovidDat(n)}${n === ma ? ' · ma' : ''}</small></h3>
                ${termek.map(t => { const l = ezen(t.id, n);
                    return `<div class="ir-nap-sor"><div class="ir-nap-terem">${esc(t.nev)}</div><div class="ir-nap-fog">${l.map(irChip).join('') || ures}${plusz(t.id, n)}</div></div>`; }).join('')}</section>`; }).join('')}</div>`;
        const darab = irLista.length;
        body.innerHTML = irFej() + (irToltve ? '' : '<p class="ir-tolt">Betöltés…</p>')
            + `<div class="ir-osszeg">${darab ? `Ezen a héten <b>${darab}</b> foglalás` : 'Ezen a héten még nincs foglalás.'}${irLista.some(irSajat) ? ' · <span class="ir-jel sajat"></span> a tiéd' : ''}</div>`
            + tabla + lista;
    }

    // ---- foglalás szerkesztése ----
    function irModal(html){
        const ov = document.createElement('div'); ov.className = 'modal-overlay ir-ov';
        ov.innerHTML = `<div class="modal ir-modal">${html}</div>`;
        document.body.appendChild(ov);
        const zar = () => { ov.remove(); document.removeEventListener('keydown', esc_); };
        const esc_ = e => { if(e.key === 'Escape') zar(); };
        document.addEventListener('keydown', esc_);
        ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-irx]')) zar(); });
        return { ov, zar };
    }
    function irFoglalasModal(f, alap){
        if(!irIrhat()) return;
        const uj = !f; f = f || { terem: (alap && alap.terem) || irTermekLista()[0].id, nap: (alap && alap.nap) || irDs(new Date() < irHetfo ? irHetfo : new Date()), tol: '09:00', ig: '10:00', kinek: '', megj: '' };
        const emb = [...new Set([irEnNev(), ...(window.sfEmployeesList || []).filter(e => !e.torolve).map(e => e.name || e.email)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hu'));
        const { ov, zar } = irModal(`<div class="modal-head"><h3>${uj ? 'Új foglalás' : 'Foglalás szerkesztése'}</h3><button type="button" class="modal-x" data-irx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body ir-urlap">
                <label>Tárgyaló<select id="irTerem">${irTermekLista().map(t => `<option value="${esc(t.id)}"${t.id === f.terem ? ' selected' : ''}>${esc(t.nev)}</option>`).join('')}</select></label>
                <label>Nap<input id="irNap" type="date" value="${esc(f.nap)}"></label>
                <div class="ir-ido"><label>Kezdés<input id="irTol" type="time" step="900" value="${esc(f.tol)}"></label><label>Vége<input id="irIg" type="time" step="900" value="${esc(f.ig)}"></label></div>
                <label>Ki használja<input id="irKinek" type="text" list="irEmb" autocomplete="off" placeholder="Munkatárs neve" value="${esc(f.kinek || '')}"><datalist id="irEmb">${emb.map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
                <label>Megjegyzés<input id="irMegj" type="text" placeholder="pl. ügyféltalálkozó, betanítás" value="${esc(f.megj || '')}"></label>
                <p class="ir-hiba" id="irHiba" hidden></p>
                <div class="ir-gombok">${uj ? '' : '<button type="button" class="btn ir-torol" data-irtorol>Törlés</button>'}<span></span><button type="button" class="btn" data-irx>Mégse</button><button type="button" class="btn primary" data-irment>Mentés</button></div>
            </div>`);
        const $ = id => ov.querySelector('#' + id), hiba = t => { const p = $('irHiba'); p.textContent = t; p.hidden = !t; };
        ov.addEventListener('click', async e => {
            if(e.target.closest('[data-irtorol]')){
                if(!confirm('Biztosan törlöd ezt a foglalást?')) return;
                try { await irHetModosit(irHetfoja(irDp(f.nap)), l => l.filter(x => x.id !== f.id)); zar(); irRajz(); }
                catch(err){ hiba('A törlés nem sikerült: ' + (err && err.message || err)); }
                return;
            }
            if(!e.target.closest('[data-irment]')) return;
            const d = { id: f.id || irUjId(), terem: $('irTerem').value, nap: $('irNap').value, tol: $('irTol').value, ig: $('irIg').value, kinek: $('irKinek').value.trim(), megj: $('irMegj').value.trim() };
            if(!d.nap) return hiba('Add meg a napot.');
            if(!d.tol || !d.ig) return hiba('Add meg a kezdést és a végét.');
            if(irPerc(d.ig) <= irPerc(d.tol)) return hiba('A vége legyen később, mint a kezdés.');
            const emp = (window.sfEmployeesList || []).find(x => (x.name || x.email) === d.kinek);
            d.uid = emp ? emp.uid : (d.kinek && d.kinek === irEnNev() ? irEn() : '');
            const ujHet = irHetfoja(irDp(d.nap)), regiHet = f.nap ? irHetfoja(irDp(f.nap)) : null;
            let utkozes = null;
            try {
                const ok = await irHetModosit(ujHet, l => {
                    l = l.filter(x => x.id !== d.id);
                    utkozes = l.find(x => x.terem === d.terem && x.nap === d.nap && irPerc(x.tol) < irPerc(d.ig) && irPerc(d.tol) < irPerc(x.ig));
                    return utkozes ? null : [...l, d];
                });
                if(!ok) return hiba(`Ütközik: ${irTeremNev(d.terem)} ekkor már foglalt (${utkozes.tol}–${utkozes.ig}${utkozes.kinek ? ', ' + utkozes.kinek : ''}).`);
                // ha másik hétre került, a régi hétről kivesszük
                if(!uj && regiHet && irDs(regiHet) !== irDs(ujHet)) await irHetModosit(regiHet, l => l.filter(x => x.id !== d.id));
                zar();
                if(irDs(ujHet) !== irDs(irHetfo)){ irHetfo = ujHet; irToltve = false; irRajz(); irBetolt(); } else irRajz();
            } catch(err){ hiba('A mentés nem sikerült: ' + (err && err.message || err)); }
        });
        setTimeout(() => $(uj ? 'irKinek' : 'irTol')?.focus(), 30);
    }
    function irTermekModal(){
        if(!irIrhat()) return;
        let l = irTermekLista().map(t => ({ ...t }));
        const sor = (t, i) => `<div class="ir-t-sor"><input type="text" data-irtn="${i}" value="${esc(t.nev)}" placeholder="Tárgyaló neve" aria-label="Tárgyaló neve"><button type="button" class="btn ir-t-x" data-irtx="${i}" aria-label="Tárgyaló törlése">&times;</button></div>`;
        const { ov, zar } = irModal(`<div class="modal-head"><h3>Tárgyalók</h3><button type="button" class="modal-x" data-irx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body ir-urlap"><div id="irTl"></div><button type="button" class="btn ir-t-uj" data-irtuj>+ Új tárgyaló</button>
            <p class="ir-hiba" id="irHiba" hidden></p>
            <div class="ir-gombok"><span></span><button type="button" class="btn" data-irx>Mégse</button><button type="button" class="btn primary" data-irtment>Mentés</button></div></div>`);
        const rajz = () => { ov.querySelector('#irTl').innerHTML = l.map(sor).join(''); };
        rajz();
        ov.addEventListener('input', e => { const i = e.target.dataset.irtn; if(i != null) l[+i].nev = e.target.value; });
        ov.addEventListener('click', async e => {
            if(e.target.closest('[data-irtuj]')){ l.push({ id: 't' + irUjId(), nev: '' }); rajz(); ov.querySelector(`[data-irtn="${l.length - 1}"]`)?.focus(); return; }
            const x = e.target.closest('[data-irtx]'); if(x){ l.splice(+x.dataset.irtx, 1); rajz(); return; }
            if(!e.target.closest('[data-irtment]')) return;
            const tiszta = l.map(t => ({ id: t.id, nev: t.nev.trim() })).filter(t => t.nev);
            const p = ov.querySelector('#irHiba');
            if(!tiszta.length){ p.textContent = 'Legalább egy tárgyaló kell.'; p.hidden = false; return; }
            try { await irIr('iroda_cfg', { termek: tiszta }); irTermek = tiszta; zar(); irRajz(); }
            catch(err){ p.textContent = 'A mentés nem sikerült: ' + (err && err.message || err); p.hidden = false; }
        });
    }

    document.addEventListener('click', e => {
        const body = document.getElementById('irodaBody'); if(!body || !body.contains(e.target)) return;
        const lep = e.target.closest('[data-irlep]');
        if(lep){ irHetfo = irNapPlusz(irHetfo, 7 * +lep.dataset.irlep); irToltve = false; irLista = []; irRajz(); irBetolt(); return; }
        if(e.target.closest('[data-irma]')){ irHetfo = irAlapHet(); irToltve = false; irLista = []; irRajz(); irBetolt(); return; }
        if(e.target.closest('[data-irtermek]')){ irTermekModal(); return; }
        const uj = e.target.closest('[data-iruj]');
        if(uj){ irFoglalasModal(null, { terem: uj.dataset.irt, nap: uj.dataset.irn }); return; }
        const ch = e.target.closest('[data-irf]');
        if(ch && irIrhat()){ const f = irLista.find(x => x.id === ch.dataset.irf); if(f) irFoglalasModal({ ...f }); }
    });

    // hétvégén már a következő hét az érdekes
    const irAlapHet = () => { const d = new Date(); return irHetfoja(d.getDay() === 6 || d.getDay() === 0 ? irNapPlusz(d, 2) : d); };
    window.sfShowIroda = function(){
        if(!irHetfo) irHetfo = irAlapHet();
        irRajz(); irBetolt();
    };
})();
