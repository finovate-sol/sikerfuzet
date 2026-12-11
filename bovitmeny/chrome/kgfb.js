// A tanácsadó KGFB / Casco kalkulátorán fut (biztositasbazis.net).
// A Sikerfüzet Tervezet-készítőjében megadott adatokat (forgalmi, jogosítvány, kérdések) a mezők FELIRATA alapján
// tölti ki – nem az oldal belső kódja alapján –, lépésenként a TOVÁBB gombbal halad, a nyilatkozatoknál megáll
// (azokat a tanácsadó fogadja el), a végén a „Tarifálás eredménye” ajánlatait visszaküldi a Sikerfüzetbe.
(() => {
  if (window.__sfKgfb) return; window.__sfKgfb = 1;
  const FRISS = 3 * 60 * 60 * 1000;   // ennyi ideig érvényes egy átadott adatcsomag
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[*:]/g, ' ').replace(/\s+/g, ' ').trim();
  const varj = ms => new Promise(r => setTimeout(r, ms));
  const lathato = el => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  let adat = null, fut = false, auto = true, naplo = [], kesz = new WeakSet(), lepesSzaml = {}, kuldve = 0, panel = null, allapot = '';
  window.__sfKgfbNaplo = () => naplo.slice();
  const log = s => { naplo.push(new Date().toLocaleTimeString('hu-HU') + ' ' + s); if (naplo.length > 400) naplo.shift(); };

  // ---- mezők: [felirat (ékezet nélkül, kisbetűvel), adat-kulcs, fajta] – a sorrend számít (a pontosabb előbb) ----
  const MEZOK = [
    [/evfordulos atkotes celjabol/, 'evford'], [/mikor esedekes az evfordulo/, 'evfordDatum', 'd'],
    [/e-?mail (cim )?megerosites/, 'email'], [/^e-?mail( cim)?$/, 'email'], [/^(mobil)?telefon(szam)?$/, 'tel'],
    [/valasztott biztositas/, 'termek', 'v'], [/szerzodes megkotesenek oka/, 'ok', 'v'], [/belepesi nyilatkozat/, 'belepes', 'v'],
    [/kockazatviseles kezdete/, 'kezdet', 'd'], [/tulajdonszerzes datuma/, 'tulajdonszerzes', 'd'], [/elozmeny ?szerzodes evfordulo/, 'elozmenyEvford', 'd'],
    [/^jarmu ?fajta|^gepjarmu ?fajta/, 'fajta'], [/rendszam/, 'rendszam'], [/alvaz ?szam|^alvaz/, 'alvaz'],
    [/^gyartmany|^marka/, 'gyartmany'], [/^tipus|^modell/, 'tipus'], [/hengerurtartalom/, 'henger'], [/^teljesitmeny|\bkw\b/, 'kw'],
    [/uzemanyag|hajtoanyag|meghajtas/, 'uzemanyag'], [/gyartasi ev/, 'gyartasiEv'], [/elso forgalomba|forgalomba helyezes/, 'forgalomba', 'd'],
    [/(megengedett )?ossztomeg|legnagyobb (megengedett )?tomeg/, 'ossztomeg'], [/sajat ?tomeg/, 'sajattomeg'], [/ulesek szama|ulohelyek/, 'ulesek'],
    [/forgalmi engedely ?szam/, 'forgalmiSzam'], [/torzskonyv ?szam/, 'torzskonyv'],
    [/kulfoldi.*futas/, 'futasKul', 'n'], [/futasteljesitmeny/, 'futas', 'n'],
    [/hasznalat modja/, 'hasznalat'], [/futar/, 'futar'], [/hasznalat helye/, 'hely'], [/munkahelyre/, 'munkahely'],
    [/vezetok szama|hany vezeto/, 'vezetok'], [/legfiatalabb vezeto/, 'legfiatalabbEv'], [/megszunesenek oka/, 'megszunesOka'],
    [/muszaki vizsga/, 'muszaki'], [/finanszirozott/, 'finanszirozott'],
    [/uzembentarto.{0,25}tulajdonos|tulajdonos.{0,25}uzembentarto/, 'uzTulaj'], [/biztositas uzembentartoja|uzembentarto tipusa/, 'uzembentarto'],
    [/lakasbiztositas/, 'lakasbizt'], [/casco.{0,40}biztosito/, 'cascoBizt'], [/aktualis kgfb biztosito|jelenlegi kgfb biztosito/, 'aktBizt'],
    [/kotvenyszam/, 'kotveny'], [/kgfb.{0,30}kezdete/, 'aktKezdet', 'd'], [/nemzetkozi fuvar/, 'fuvar'], [/tovabbi gepjarmu/, 'tovabbi', 'n'],
    [/9 honap|kilenc honap/, 'kilenc'], [/dijnemfizetes/, 'dijnemfiz'], [/okozott.{0,20}kart/, 'kar'],
    [/^vezeteknev|^csaladi nev/, 'vezeteknev'], [/^keresztnev|^utonev/, 'keresztnev'], [/^(teljes )?nev$|^nev \(/, 'nev'],
    [/szuletesi (datum|ido)/, 'szulDatum', 'd'], [/szuletesi hely/, 'szulHely'], [/anyja neve/, 'anyjaNeve'],
    [/iranyitoszam/, 'irsz'], [/^telepules|^varos|^helyseg/, 'telepules'], [/kozterulet neve|^utca/, 'utca'], [/kozterulet jellege/, 'kozt'], [/^hazszam/, 'hazszam'],
    [/(jogositvany|vezetoi engedely).{0,30}(kelte|datuma|megszerz|kiallit)/, 'jogsiDatum', 'd'], [/bonusz.{0,20}(fokozat|besorolas)/, 'bonusz']
  ];
  const CTRL = 'input:not([type=hidden]), textarea, mat-select, [role=combobox]:not(input), mat-radio-group, [role=radiogroup], mat-button-toggle-group, mat-checkbox, [role=checkbox]:not(input), mat-slide-toggle';
  const KATT = 'mat-radio-button, mat-button-toggle, button, label, [role=radio], [role=button], [role=option], mat-chip, mat-chip-option, mat-card, mat-checkbox, a, [tabindex]';

  // ---- alapműveletek ----
  function ertekBe(inp, v) {
    const set = Object.getOwnPropertyDescriptor(inp instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set;
    inp.focus(); set.call(inp, v);
    inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const elhagy = inp => { inp.dispatchEvent(new Event('blur')); inp.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); try { inp.blur(); } catch (_) {} };
  const katt = el => { try { el.scrollIntoView({ block: 'center' }); } catch (_) {} ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach(t => el.dispatchEvent(new MouseEvent(t, { bubbles: true }))); el.click(); };
  const hibas = el => !!(el.closest('.mat-form-field-invalid, .mat-mdc-form-field-invalid') || el.classList.contains('ng-invalid') && el.classList.contains('ng-touched'));
  // egy választható szöveg illik-e az értékhez (pontos, eleje, tartalmazza; számoknál tartomány)
  function illik(szoveg, v) {
    const t = norm(szoveg), w = norm(v); if (!t || !w) return 0;
    if (t === w) return 4; if (t.startsWith(w) || w.startsWith(t) && t.length > 2) return 3; if (t.includes(w)) return 2;
    if (/^\d+$/.test(w.replace(/\s/g, ''))) {
      const n = +w.replace(/\s/g, ''), sz = (t.replace(/(\d)[ .](?=\d{3}\b)/g, '$1').match(/\d+/g) || []).map(Number);
      if (sz.length >= 2 && n >= sz[0] && n <= sz[1]) return 2;
      if (sz.length === 1 && (/alatt|-ig|ig$|kevesebb|legfeljebb/.test(t) && n <= sz[0] || /felett|folott|-tol|tol$|tobb|legalabb/.test(t) && n >= sz[0])) return 1;
    }
    return 0;
  }
  const legjobb = (lista, v, szov = x => x.textContent) => { let b = null, p = 0; for (const x of lista) { const q = illik(szov(x), v); if (q > p) { p = q; b = x; } } return b; };
  function datumok(v) {   // 2026.12.11. → a lehetséges írásmódok
    const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(v); if (!m) return [v];
    const [, y, mo, d] = m, M = mo.padStart(2, '0'), D = d.padStart(2, '0');
    return [`${y}.${M}.${D}.`, `${y}. ${M}. ${D}.`, `${y}-${M}-${D}`, `${M}/${D}/${y}`, `${D}.${M}.${y}`];
  }
  async function opcioValaszt(v) {   // a megnyílt lenyíló (cdk-overlay) opciói közül
    for (let i = 0; i < 15; i++) {
      const o = [...document.querySelectorAll('mat-option, [role=option]')].filter(lathato);
      if (o.length) { const b = legjobb(o, v); if (b) { katt(b); return true; } if (i > 4) break; }
      await varj(150);
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const bd = document.querySelector('.cdk-overlay-backdrop'); if (bd) bd.click();
    return false;
  }
  const valasztoVanErtek = s => { const t = s.querySelector('.mat-select-value-text, .mat-mdc-select-value-text'); return !!(t && t.textContent.trim()); };

  async function kitolt(c, v, fajta, kulcs) {
    const tag = c.tagName.toLowerCase(), igaz = /^(igen|true|1|x)$/i.test(String(v));
    if (tag === 'mat-checkbox' || tag === 'mat-slide-toggle' || c.type === 'checkbox' || c.getAttribute('role') === 'checkbox') {
      const inp = c.matches('input') ? c : c.querySelector('input[type=checkbox]') || c, be = inp.checked != null ? inp.checked : c.getAttribute('aria-checked') === 'true';
      if (be !== igaz) katt(inp); return 'pipa ' + (igaz ? 'be' : 'ki');
    }
    if (/radio|toggle-group/.test(tag) || c.getAttribute('role') === 'radiogroup') {
      const b = legjobb([...c.querySelectorAll('mat-radio-button, mat-button-toggle, [role=radio], label, button')], v);
      if (!b) return null; const i = b.querySelector('input, button') || b; katt(i); return 'választva: ' + b.textContent.trim();
    }
    if (tag === 'mat-select' || c.getAttribute('role') === 'combobox' && tag !== 'input') {
      if (valasztoVanErtek(c)) return 'már ki volt töltve';
      katt(c.querySelector('.mat-select-trigger, .mat-mdc-select-trigger') || c); await varj(250);
      return await opcioValaszt(v) ? 'választva: ' + v : null;
    }
    if (tag === 'input' || tag === 'textarea') {
      if (c.value && String(c.value).trim()) return 'már ki volt töltve';
      if (c.type === 'radio') { katt(c); return 'választva'; }
      if (fajta === 'd' || c.type === 'date' || c.hasAttribute('matdatepicker') || /datepicker/.test(c.className)) {
        for (const d of c.type === 'date' ? [datumok(v)[2]] : datumok(v)) { ertekBe(c, d); elhagy(c); await varj(200); if (!hibas(c)) return 'dátum: ' + d; ertekBe(c, ''); }
        ertekBe(c, datumok(v)[0]); elhagy(c); return 'dátum (ellenőrizd): ' + datumok(v)[0];
      }
      ertekBe(c, String(v));
      if (c.getAttribute('aria-autocomplete') === 'list' || c.getAttribute('role') === 'combobox' || c.hasAttribute('matautocomplete')) {
        await varj(400); const ok = await opcioValaszt(v); elhagy(c); return ok ? 'választva a listából: ' + v : 'beírva (nem volt hozzá lista-elem)';
      }
      elhagy(c); return 'beírva';
    }
    return null;
  }

  // ---- feliratok keresése az oldalon ----
  function feliratok() {
    const ki = [];
    for (const el of document.body.querySelectorAll('mat-label, label, legend, h1, h2, h3, h4, h5, h6, p, span, div, mat-card-title, mat-card-subtitle, th, td, strong, b')) {
      if (panel && panel.contains(el) || el.closest('.cdk-overlay-container')) continue;
      const tc = el.textContent; if (!tc || tc.length > 200) continue;
      const t = norm(tc); if (t.length < 3) continue;
      // csak a legbelső elem, aminek a szövege ugyanaz
      if ([...el.children].some(ch => norm(ch.textContent) === t)) continue;
      ki.push({ el, t });
    }
    return ki;
  }
  const kovetkezik = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  function vezerlo(cimke) {
    const ff = cimke.closest('mat-form-field, .mat-mdc-form-field, .mat-form-field');
    if (ff) { const c = ff.querySelector('mat-select, [role=combobox]:not(input), textarea, input:not([type=hidden])'); if (c) return c; }
    // a felirat utáni első vezérlő, de csak a közvetlen környezetben, és nem egy másik, saját felirattal bíró mezőé
    const sajatFelirat = c => { const f = c.closest('mat-form-field, .mat-mdc-form-field'); if (!f || f.contains(cimke)) return false; const l = f.querySelector('mat-label, label'); return !!(l && norm(l.textContent).length > 1); };
    let a = cimke;
    for (let d = 0; d < 4 && a && a !== document.body; d++) {
      a = a.parentElement; if (!a || a === document.body) break;
      const l = [...a.querySelectorAll(CTRL)].filter(c => !cimke.contains(c) && kovetkezik(cimke, c) && lathato(c) && !(panel && panel.contains(c)));
      if (l.length) { const c = l[0]; return sajatFelirat(c) ? null : c; }
    }
    return null;
  }
  function valasztas(cimke, v) {   // csempék, gombok, Igen / Nem – a felirat utáni, szövegre illő kattintható elem
    let a = cimke;
    for (let d = 0; d < 5 && a; d++) {
      a = a.parentElement; if (!a || a === document.body) break;
      const l = [...a.querySelectorAll('*')].filter(x => kovetkezik(cimke, x) && !cimke.contains(x) && lathato(x) && x.textContent.length < 80 && illik(x.textContent, v) >= 3 && ![...x.children].some(ch => illik(ch.textContent, v) >= 3));
      if (l.length) { const x = l[0]; return x.closest(KATT) || x; }
    }
    return null;
  }

  // ---- egy kitöltő kör az aktuális oldalon ----
  async function kor() {
    if (!adat) return;
    const F = feliratok(), hasznalt = new Set();
    let db = 0;
    for (const [re, k, fajta] of MEZOK) {
      const vs = adat[k]; if (vs == null || vs === '' || (Array.isArray(vs) && !vs.length)) continue;
      // ha egy külső doboz szövege is illik (a kérdés + a válaszok), csak a legbelső felirat számít
      const jo = F.filter(f => re.test(f.t)), bel = jo.filter(f => !jo.some(g => g !== f && f.el.contains(g.el)));
      for (const f of bel) {
        if (hasznalt.has(f.el) || !lathato(f.el) || kesz.has(f.el) || [...hasznalt].some(h => f.el.contains(h) || h.contains(f.el))) continue;
        hasznalt.add(f.el);
        for (const v of [].concat(vs)) {
          const c = vezerlo(f.el), tag = c && c.tagName.toLowerCase();
          let ered = null;
          // választós kérdésnél (csempe, gomb, Igen/Nem) előbb a szövegre illő elemet keressük
          const valaszt = fajta === 'v' || !c || !/^(input|textarea|mat-select)$/.test(tag) || c.type === 'checkbox' || c.type === 'radio';
          if (valaszt) {
            if (c && /radio|toggle-group/.test(tag)) ered = await kitolt(c, v, fajta, k);
            if (!ered) { const x = valasztas(f.el, v); if (x) {
              const cb = x.closest('mat-checkbox') || x.querySelector && x.querySelector('input[type=checkbox]');
              const be = cb && (cb.querySelector ? (cb.querySelector('input[type=checkbox]') || cb).checked : cb.checked) || x.getAttribute('aria-pressed') === 'true' || x.getAttribute('aria-checked') === 'true' || /(^| )(selected|active|checked)( |$)|-checked|-selected/.test(x.className || '');
              if (!be) katt(x.querySelector && x.querySelector('input[type=checkbox], input[type=radio], button') || x); ered = (be ? 'már ki volt jelölve: ' : 'kattintva: ') + v; } }
          }
          if (!ered && c && !kesz.has(c)) ered = await kitolt(c, v, fajta, k);
          if (ered) { db++; kesz.add(f.el); if (c) kesz.add(c); log(`✓ ${f.t.slice(0, 50)} → ${k} = ${v} (${ered})`); await varj(180); }
          else log(`✗ ${f.t.slice(0, 50)} → ${k} = ${v}: nem találtam a mezőt / az értéket`);
        }
      }
    }
    return db;
  }
  const tovabbGomb = () => [...document.querySelectorAll('button, a[role=button]')].filter(b => lathato(b) && /^tovabb\b/.test(norm(b.textContent)) && !(panel && panel.contains(b))).pop();
  const nyilatkozatOldal = () => [...document.querySelectorAll('mat-checkbox, input[type=checkbox]')].some(c => lathato(c) && /nyilatkozat|elfogad|hozzajarul|tudomasul/.test(norm((c.closest('mat-checkbox, label, div') || c).textContent)) && !(c.checked || (c.querySelector && c.querySelector('input:checked'))));
  const hianyzo = () => [...document.querySelectorAll('input.ng-invalid, textarea.ng-invalid, mat-select.ng-invalid, mat-radio-group.ng-invalid, mat-button-toggle-group.ng-invalid')].filter(lathato);
  const oldalKulcs = () => location.hash.split('?')[0] + '|' + feliratok().slice(0, 40).map(f => f.t.slice(0, 20)).join('/').slice(0, 300);

  let fut2 = false, ujra = false;
  async function lepes() {
    if (!fut || fut2) { ujra = fut; return; }
    fut2 = true;
    try {
      if (eredmenyOldal()) { await eredmenyKuld(false); return; }
      const db = await kor();
      if (!auto) { allit(db ? `${db} mezőt kitöltöttem ezen az oldalon. Nézd át, és nyomd meg a TOVÁBB-ot.` : 'Ezen az oldalon nem találtam kitölthető mezőt.'); return; }
      if (nyilatkozatOldal()) { allit('A nyilatkozatokat kérlek, te fogadd el (az ügyféllel együtt), aztán TOVÁBB – utána folytatom.'); return; }
      await varj(500);
      const h = hianyzo();
      if (h.length) { h.forEach(x => { const f = x.closest('mat-form-field, .mat-mdc-form-field') || x; f.style.outline = '2px solid #e5484d'; f.style.outlineOffset = '2px'; });
        allit(`${db ? db + ' mezőt kitöltöttem. ' : ''}${h.length} mezőt nem tudtam kitölteni (pirossal keretezve) – töltsd ki, majd TOVÁBB.`); return; }
      const g = tovabbGomb(), ok = oldalKulcs();
      if (g && !g.disabled && g.getAttribute('aria-disabled') !== 'true') {
        lepesSzaml[ok] = (lepesSzaml[ok] || 0) + 1;
        if (lepesSzaml[ok] > 2) { allit('Ezen az oldalon elakadtam – nézd át a mezőket, és nyomd meg a TOVÁBB-ot.'); return; }
        allit(`${db} mező kitöltve – tovább a következő lépésre…`); log('→ TOVÁBB'); katt(g);
      } else allit(db ? `${db} mezőt kitöltöttem. Ha minden rendben, nyomd meg a TOVÁBB-ot.` : 'Várok – ha kész ez az oldal, nyomd meg a TOVÁBB-ot.');
    } catch (e) { log('hiba: ' + (e && e.message || e)); allit('Hiba történt: ' + (e && e.message || e)); }
    finally { fut2 = false; if (ujra) { ujra = false; setTimeout(lepes, 600); } }
  }

  // ---- eredmény ----
  const BIZT = [[/allianz/i, 'Allianz'], [/genertel/i, 'Genertel'], [/generali/i, 'Generali'], [/groupama/i, 'Groupama'], [/k\s*&\s*h|k-h\b|\bkh[-_. ]|kh\.(png|svg|jpe?g)|kandh/i, 'K&H'],
    [/signal|iduna/i, 'Signal Iduna'], [/uniqa/i, 'UNIQA'], [/union/i, 'Union'], [/alfa/i, 'Alfa'], [/waberer|wabard/i, 'Wáberer'], [/posta/i, 'Posta'], [/aegon/i, 'Aegon'], [/grawe/i, 'Grawe'], [/cig|pannonia/i, 'CIG Pannónia'], [/aviva/i, 'Aviva']];
  const biztNev = s => { const t = BIZT.find(([re]) => re.test(s || '')); return t ? t[1] : ''; };
  const ft = s => { const m = /(\d[\d\s .]*)\s*Ft/.exec(s || ''); return m ? +m[1].replace(/[\s .]/g, '') : null; };
  const eredmenyOldal = () => /tarifalas eredmenye|megjelenitett kgfb dijak/.test(norm((document.body.innerText || '').slice(0, 200000))) || [...document.querySelectorAll('button')].some(b => lathato(b) && /^kivalasztom$/.test(norm(b.textContent)));
  async function logoUrl(img) {
    try { if (!img || !img.src) return ''; if (/^data:/.test(img.src)) return img.src.length < 120000 ? img.src : '';
      const r = await fetch(img.src, { credentials: 'include' }); if (!r.ok) return ''; const b = await r.blob(); if (b.size > 90000) return '';
      return await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => ok(''); f.readAsDataURL(b); });
    } catch (_) { return ''; }
  }
  async function eredmenyOlvas() {
    const tx = document.body.innerText || '';
    const e = { ido: Date.now(), oldal: location.href.split('#')[0], ajanlatok: [] };
    let m = /indexd[ií]j[^\d]{0,40}(\d[\d\s .]*)\s*Ft/i.exec(tx); if (m) e.indexDij = +m[1].replace(/[\s .]/g, '');
    m = /b[oó]nusz besorol[aá]s[^:\n]*:\s*([AMB]\s?\d{1,2})/i.exec(tx); if (m) e.bonusz = m[1].replace(/\s/g, '');
    m = /megjelen[ií]tett kgfb d[ií]jak sz[aá]ma:\s*(\d+)/i.exec(tx); if (m) e.megjelenitett = +m[1];
    m = /biztos[ií]t[oó]k sz[aá]ma:\s*(\d+)/i.exec(tx); if (m) e.biztositokSzama = +m[1];
    // a jelenlegi biztosító (az indexdíj dobozában a logó)
    const idx = [...document.querySelectorAll('*')].find(x => x.children.length < 30 && /indexdij/.test(norm(x.textContent)) && /\d\s*ft/.test(norm(x.textContent)) && x.textContent.length < 400 && x.querySelector('img'));
    if (idx) { const img = idx.querySelector('img'); e.jelenlegi = biztNev([img.alt, img.title, img.src, idx.textContent].join(' ')); e.jelenlegiLogo = await logoUrl(img); }
    // ajánlat-kártyák: „… Ft / év” ár + „Kiválasztom” gomb
    const arak = [...document.querySelectorAll('*')].filter(x => lathato(x) && x.textContent.length < 40 && /^\d[\d\s .]*\s*ft\s*\/\s*ev$/.test(norm(x.textContent)) && ![...x.children].some(ch => /ft\s*\/\s*ev/.test(norm(ch.textContent))));
    const latott = new Set();
    for (const ar of arak) {
      let k = ar; for (let d = 0; d < 10 && k && k !== document.body; d++) { k = k.parentElement; if ([...k.querySelectorAll('button, a')].some(b => /kivalasztom/.test(norm(b.textContent)))) break; }
      if (!k || k === document.body || latott.has(k)) continue; latott.add(k);
      const img = k.querySelector('img'), szov = (k.innerText || '').split('\n').map(s => s.trim()).filter(Boolean);
      const nev = biztNev([img && img.alt, img && img.title, img && img.src, szov.join(' ')].join(' '));
      const dij = ft(ar.textContent);
      const kieg = []; szov.forEach((s, i) => { const mm = /^(kgfb|casco).{0,20}kieg[ée]sz[ií]t/i.exec(s); if (mm) { const v = ft(s) ?? ft(szov[i + 1]); kieg.push({ n: s.replace(/[:\d\s .]*Ft.*$/, '').trim(), v }); } });
      e.ajanlatok.push({ biztosito: nev || (img && img.alt) || '', dij, kieg, logo: await logoUrl(img), sorok: szov.slice(0, 14) });
    }
    e.ajanlatok = e.ajanlatok.filter(a => a.dij).sort((a, b) => a.dij - b.dij);
    return e;
  }
  async function eredmenyKuld(kezi) {
    let e = await eredmenyOlvas();
    if (!e.ajanlatok.length) { await varj(1500); e = await eredmenyOlvas(); }
    if (!e.ajanlatok.length) { allit('Az eredményoldalon még nem találtam ajánlatot. Ha betöltött, nyomd meg az „Eredmény átküldése” gombot.'); return; }
    if (!kezi && kuldve && e.ajanlatok.length <= kuldve) return;
    kuldve = e.ajanlatok.length;
    e.azon = adat && adat.azon || '';
    await chrome.storage.local.set({ sfkgfbEredmeny: e });
    if (adat) { adat.kesz = Date.now(); await chrome.storage.local.set({ sfkgfbAdat: adat }); }
    fut = false;
    allit(`✓ ${e.ajanlatok.length} ajánlatot átküldtem a Sikerfüzetbe${e.indexDij ? ` (indexdíj: ${e.indexDij.toLocaleString('hu-HU')} Ft)` : ''}. Visszaléphetsz a Sikerfüzet lapjára.`);
    log('eredmény átküldve: ' + e.ajanlatok.map(a => a.biztosito + ' ' + a.dij).join(', '));
  }

  // ---- panel ----
  function allit(s) { allapot = s; rajzol(); }
  function rajzol() {
    if (!panel) {
      panel = document.createElement('div'); panel.id = 'sf-kgfb-panel';
      const sh = panel.attachShadow({ mode: 'open' });
      sh.innerHTML = `<style>
        :host{all:initial}
        .p{position:fixed;right:16px;bottom:16px;z-index:2147483647;width:320px;background:#fff;color:#1f2430;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.25);font:13px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid #e3e6ee;overflow:hidden}
        .f{display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(90deg,#4f46e5,#7c3aed);color:#fff;font-weight:700}
        .f span{flex:1}.f button{background:rgba(255,255,255,.2);border:0;color:#fff;border-radius:6px;cursor:pointer;padding:2px 8px;font:inherit}
        .b{padding:10px 12px}.a{min-height:36px;margin-bottom:8px}.g{display:flex;flex-wrap:wrap;gap:6px}
        .g button{flex:1 1 auto;border:1px solid #d5d9e3;background:#f6f7fb;border-radius:8px;padding:6px 8px;cursor:pointer;font:inherit;font-size:12px}
        .g button.e{background:#4f46e5;color:#fff;border-color:#4f46e5}
        label{display:flex;align-items:center;gap:6px;font-size:12px;color:#555;margin:6px 0}
        .min .b{display:none}.n{font-size:11px;color:#777;margin-top:6px}
      </style><div class="p"><div class="f"><span>Sikerfüzet · KGFB</span><button data-m title="Kicsinyítés">–</button></div><div class="b">
        <div class="a"></div>
        <label><input type="checkbox" data-auto> Automatikusan tovább (TOVÁBB gomb)</label>
        <div class="g"><button class="e" data-start></button><button data-kuld>Eredmény átküldése</button><button data-naplo>Napló másolása</button></div>
        <div class="n"></div></div></div>`;
      sh.addEventListener('click', ev => {
        const t = ev.target;
        if (t.closest('[data-m]')) sh.querySelector('.p').classList.toggle('min');
        if (t.closest('[data-start]')) { if (fut) { fut = false; allit('Megállítva.'); } else { fut = true; lepesSzaml = {}; allit('Indul…'); lepes(); } }
        if (t.closest('[data-kuld]')) eredmenyKuld(true);
        if (t.closest('[data-naplo]')) { const s = naplo.join('\n') + '\n\n--- feliratok az oldalon ---\n' + feliratok().filter(f => lathato(f.el)).map(f => f.t).filter((x, i, a) => a.indexOf(x) === i).slice(0, 200).join('\n');
          navigator.clipboard.writeText(s).then(() => allit('A napló a vágólapon – küldd el a fejlesztőnek, ha valamit nem töltött ki jól.'), () => { console.log(s); allit('A napló a konzolban (F12).'); }); }
      });
      sh.addEventListener('change', ev => { if (ev.target.matches('[data-auto]')) { auto = ev.target.checked; chrome.storage.local.set({ sfkgfbAuto: auto }); } });
      document.documentElement.appendChild(panel);
    }
    const sh = panel.shadowRoot;
    sh.querySelector('.a').textContent = allapot || (adat ? `Megvannak ${adat.nev ? adat.nev + ' ' : ''}adatai${adat.rendszam ? ' (' + adat.rendszam + ')' : ''}.` : 'Nincs átadott adat a Sikerfüzetből. Az eredményt így is át tudom küldeni.');
    sh.querySelector('[data-start]').textContent = fut ? 'Megállítás' : 'Kitöltés indítása';
    sh.querySelector('[data-start]').disabled = !adat;
    sh.querySelector('[data-auto]').checked = auto;
    sh.querySelector('.n').textContent = 'A mezőket a feliratuk alapján tölti ki – mindig nézd át, mielőtt továbblépsz.';
  }

  // ---- indulás ----
  async function betolt() {
    const r = await chrome.storage.local.get(['sfkgfbAdat', 'sfkgfbAuto']);
    if (r.sfkgfbAuto === false) auto = false;
    const a = r.sfkgfbAdat;
    if (a && a.ido && Date.now() - a.ido < FRISS) { const uj = !adat || adat.azon !== a.azon; adat = a; if (uj && !a.kesz && a.indul && Date.now() - a.ido < 10 * 60 * 1000) { fut = true; allit('A Sikerfüzetből kapott adatokkal kitöltöm a kalkulátort…'); setTimeout(lepes, 1200); return true; } }
    return !!adat;
  }
  (async () => {
    for (let i = 0; i < 6 && !(await betolt()); i++) await varj(1000);
    rajzol();
    if (!fut && eredmenyOldal()) allit('Ez az eredményoldal – az „Eredmény átküldése” gombbal a Sikerfüzetbe kerül.');
  })();
  chrome.storage.onChanged.addListener((ch, ter) => { if (ter === 'local' && ch.sfkgfbAdat && ch.sfkgfbAdat.newValue && !ch.sfkgfbAdat.newValue.kesz) betolt().then(rajzol); });
  let idz = null, utHash = location.hash;
  new MutationObserver(() => { if (!fut) return; clearTimeout(idz); idz = setTimeout(lepes, location.hash !== utHash ? 900 : 700); utHash = location.hash; })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
