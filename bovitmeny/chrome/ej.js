// Sikerfüzet → Erfolgsjournal (Chrome-bővítmény, tartalom-szkript)
// Az Erfolgsjournal oldalán fut. A számokat a megnyitó Sikerfüzet-laptól kéri el (a Sikerfüzet Havi tervéből
// „Erfolgsjournal megnyitása” gombbal nyitott lap), különben a vágólapról (a megnyitás oda is kiteszi).
// - Havi terv oldal (…/month/ÉÉÉÉ/H): magától beírja a Célom pénzben / ES-ben értékeket és a Havi képletet.
// - Aktuális hét oldal (CÉL / VAN · Heti célok): a panelen választott hét Cél és Van számait egy kattintással.
// - Heti tervezés naptár: a Sikerfüzet összes időpontját (ügyfél, PG, Tréning, Telefonparti, Interjú, MAG-nap…, a többi „Egyéb”-ként)
//   az „Új időpont” ablakon át beírja (egyszer), a hellyel és a jegyzettel; a megvalósulást (Állapot) beírja / frissíti.
// - Visszamenőleg: ha a Sikerfüzet több hónapot ad át (sor), a legrégebbitől hónapról hónapra végigmegy rajtuk.
// A mezőket a feliratuk alapján keresi (nem az oldal belső kódja alapján).
(() => {
  if (window.__sfejBetoltve) return; window.__sfejBetoltve = true;
  const M = ['Kontaktus', 'EL időpont', 'Elemzés', 'TA időpont', 'Tanácsadás', 'Lezárt ÜF', 'ES', 'Ajánlások'];
  const lat = e => !!(e && (e.offsetParent || e.getClientRects().length));
  const kis = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const felirat = (gyoker, szoveg) => [...gyoker.querySelectorAll('*')].filter(e => lat(e) && !e.closest('input,select,textarea,button,#sfejPanel') && [...e.childNodes].some(n => n.nodeType === 3 && kis(n.textContent) === kis(szoveg)));
  const mezok = (el, n) => { for (let p = el; p && p !== document.body; p = p.parentElement) { const l = [...p.querySelectorAll('input')].filter(i => lat(i) && !['hidden', 'checkbox', 'radio'].includes(i.type) && !i.closest('#sfejPanel')); if (l.length >= n) return l.slice(0, n); } return []; };
  const kartya = cim => { const h = [...document.querySelectorAll('body *')].find(e => lat(e) && !e.closest('nav,aside,#sfejPanel') && [...e.childNodes].some(n => n.nodeType === 3 && kis(n.textContent).startsWith(kis(cim))));
    if (!h) return null; let p = h; for (let i = 0; i < 10 && p.parentElement; i++) { p = p.parentElement; if (p.querySelectorAll('input').length >= 8) return p; } return null; };
  const ir = (el, v) => { if (!el || v === '' || v == null) return 0;
    const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); el.focus(); d.set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur(); return 1; };

  // ---- adat: a megnyitó Sikerfüzettől, különben a vágólapról ----
  let adat = null;
  // Leállítás: a futó lépés a következő ellenőrzőpontnál megszakad (ell() dob), és a feladat nem íródik vissza
  let allj = false;
  const STOP = 'SFEJ_STOP';
  const ell = () => { if (allj) throw new Error(STOP); };
  const mentF = async f => { if (!allj) await chrome.storage.local.set({ sfejFeladat: f }); };
  async function adatKer() {
    // 1) a Sikerfüzet által a címben átadott, a bővítmény tárhelyére mentett számok (24 órán belüli)
    try { const t = await chrome.storage.local.get(['sfejAdat', 'sfejIdo']);
      if (t && t.sfejAdat && Date.now() - (t.sfejIdo || 0) < 45 * 24 * 3600 * 1000) return t.sfejAdat; } catch (_) {}
    return null;
  }

  // ---- panel ----
  // középen, modalként (elsötétített háttérrel); a háttérre kattintva összecsukódik a jobb felső sarokba (pl. a hét átnézéséhez),
  // a fejlécére kattintva újra kinyílik. Futás közben (kozep = false) eleve kicsiben, a sarokban látszik.
  const panel = document.createElement('div'); panel.id = 'sfejPanel';
  const doboz = document.createElement('div'); panel.appendChild(doboz);
  let kicsi = false;
  const panelStilus = () => {
    panel.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;padding:16px;box-sizing:border-box;font:500 13px/1.45 system-ui,-apple-system,sans-serif;'
      + (kicsi ? 'align-items:flex-start;justify-content:flex-end;background:transparent;pointer-events:none' : 'align-items:center;justify-content:center;background:rgba(15,23,42,.45)');
    doboz.style.cssText = 'pointer-events:auto;box-sizing:border-box;background:#0f2a52;color:#fff;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.35);overflow:auto;'
      + (kicsi ? 'width:280px;max-height:60vh;padding:12px 14px' : 'width:380px;max-width:100%;max-height:85vh;padding:18px 20px;font-size:14px');
  };
  panel.addEventListener('click', e => { if (e.target === panel && !kicsi) { kicsi = true; panelStilus(); } });
  const gomb = 'border:0;border-radius:9px;padding:7px 12px;font:700 13px system-ui,sans-serif;cursor:pointer';
  function rajz(allapot, extra, kozep = true) {
    kicsi = !kozep; panelStilus();
    doboz.innerHTML = `<div data-fej style="display:flex;align-items:center;gap:8px;margin-bottom:8px;cursor:pointer" title="Kinyitás / összecsukás"><b style="font-size:15px">Sikerfüzet</b><span style="margin-left:auto;cursor:pointer;opacity:.7;padding:0 4px" data-x title="Elrejtés">✕</span></div>
      <div data-all style="white-space:pre-line;opacity:.92">${allapot}</div>${extra || ''}`;
    doboz.querySelector('[data-x]').onclick = e => { e.stopPropagation(); bezart = location.pathname; panel.remove(); };
    doboz.querySelector('[data-fej]').onclick = () => { kicsi = !kicsi; panelStilus(); };
    if (!panel.isConnected) document.body.appendChild(panel);
  }
  const hetOpciok = () => { const kwk = Object.values(adat.honapok || {}).flatMap(h => h.hetek || []).sort((a, b) => a.kw - b.kw);
    return kwk.map(h => `<option value="${h.kw}"${h.kw === adat.akt ? ' selected' : ''}>${h.kw}. hét${h.kw === adat.akt ? ' (most)' : ''}</option>`).join(''); };

  function honapKitolt(ev, ho) {
    const kulcs = `${ev}-${+ho}`, h = adat.honapok && adat.honapok[kulcs];
    if (!h) return { db: 0, uzi: `A ${ev}. ${ho}. hónaphoz nincs havi terv a Sikerfüzetben.` };
    let db = 0; const hiany = [];
    for (const [cim, v] of [['Célom pénzben', h.celPenz], ['Célom ES-ben', h.celES]]) { const f = felirat(document, cim)[0]; if (f) db += ir(mezok(f, 1)[0], v); else hiany.push(cim); }
    const kk = kartya('Havi képlet');
    if (kk) M.forEach((m, i) => { const f = felirat(kk, m)[0]; if (f) db += ir(mezok(f, 1)[0], h.formula[i]); else hiany.push(m); }); else hiany.push('Havi képlet');
    return { db, uzi: `${kulcs}: ${db} mező kitöltve ✓${hiany.length ? '\nNem találtam: ' + hiany.join(', ') : ''}\nNézd át, és véglegesítsd, ahogy eddig.` };
  }
  function hetKitolt(kw, csakEll) {
    const het = Object.values(adat.honapok || {}).flatMap(h => h.hetek || []).find(x => x.kw === kw);
    if (!het) return `A ${kw}. héthez nincs adat a Sikerfüzetben.`;
    const card = kartya('CÉL / VAN'); if (!card) return 'Nem találom a „CÉL / VAN · Heti célok” részt.';
    let db = 0; const hiany = [];
    // A Journalban a CÉL nem írható (a Journal számolja a havi tervéből, az előző hétről áthozottal együtt) – csak a VAN mező.
    // A VAN mező: a címke utáni első szám-mező a címke oszlopában (a legközelebbi ősben, amiben van beviteli mező)
    const vanMezo = f => { for (let p = f.parentElement; p && p !== card.parentElement; p = p.parentElement) {
        const l = [...p.querySelectorAll('input')].filter(i => lat(i) && !['hidden', 'checkbox', 'radio'].includes(i.type) && (f.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING));
        if (l.length) return l[0]; } return null; };
    const nemMaradt = [];
    // 'korr' mód: ha a Journal a beírt számhoz magától hozzáad (pl. a Kontaktushoz a 3-2-1 sorokat), a különbséget levonjuk,
    // hogy a végeredmény a Sikerfüzet száma legyen
    const vanIr = (m, v) => { const f = felirat(card, m)[0]; if (!f) { hiany.push(m); return; } const el = vanMezo(f); if (!el) { hiany.push(m + ' (VAN mező)'); return; }
      if (csakEll === 'korr') { const d = +String(el.value).replace(/\s/g, ''), c = +v; if (v !== '' && v != null && isFinite(d) && isFinite(c) && d > c) { ir(el, Math.max(0, c - (d - c))); nemMaradt.push(`${m}: ${d} → ${c} (a Journal +${d - c}-et hozzászámolt)`); } return; }
      if (!csakEll) db += ir(el, v); if (v !== '' && v != null && String(el.value).replace(/\s/g, '') !== String(v)) nemMaradt.push(m); };
    M.forEach((m, i) => vanIr(m, het.van[i]));
    vanIr('Szerviz', het.szv);
    if (csakEll) return [...new Set(nemMaradt)];
    if (nemMaradt.length) hiany.push('nem maradt meg: ' + [...new Set(nemMaradt)].join(', '));
    return `${kw}. hét: ${db} mező kitöltve ✓${hiany.length ? '\nNem találtam: ' + hiany.join(', ') : ''}`;
  }

  // ---- Hibakeresés: az oldal szerkezete (a mezők fajtája, helye, a nevek kitakarva) a vágólapra – a hibák pontos javításához ----
  const takar = v => { const t = String(v == null ? '' : v).trim(); if (!t) return ''; if (/^[\d\s.,:%+\-–→/]+$/.test(t)) return t; return t.length <= 2 ? t : t[0] + '…(' + t.length + ')'; };
  const vaz = (gy, max = 260, nev = false) => { const tk = v => nev ? takar(v) : String(v == null ? '' : v).trim(); const sorok = [];
    const jar = (e, m) => { if (sorok.length >= max || !e || e.nodeType !== 1 || !lat(e) || e.id === 'sfejPanel' || m > 16) return;
      const tag = e.tagName.toLowerCase(), cls = String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className || '').split(/\s+/).filter(Boolean).slice(0, 2).join('.');
      const sajat = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean).join(' ');
      const mezo = /^(input|select|textarea|button)$/.test(tag) || e.getAttribute('role') || e.isContentEditable && e.getAttribute('contenteditable');
      if (mezo || sajat) sorok.push(' '.repeat(m) + tag + (cls ? '.' + cls : '') + (e.getAttribute('role') ? `[role=${e.getAttribute('role')}]` : '')
        + (tag === 'input' ? `[type=${e.type}${e.placeholder ? ',ph=' + e.placeholder : ''},val=${tk(e.value)}${e.readOnly ? ',ro' : ''}${e.disabled ? ',dis' : ''}]` : '')
        + (tag === 'select' ? `[val=${takar(e.value)},opt=${[...e.options].slice(0, 8).map(o => o.text).join('/')}]` : '')
        + (e.isContentEditable && e.getAttribute('contenteditable') ? '[ce]' : '') + (sajat ? ' "' + tk(sajat).slice(0, 40) + '"' : ''));
      [...e.children].forEach(c => jar(c, m + 1)); };
    jar(gy, 0); return sorok.join('\n'); };
  async function diagMasol() {
    const { sfejUtolso = '' } = await chrome.storage.local.get('sfejUtolso');
    const het = Object.values((adat && adat.honapok) || {}).flatMap(h => h.hetek || []).map(h => `${h.kw}: cél ${(h.cel || []).join(',')} | van ${(h.van || []).join(',')} | szv ${h.szv || ''} | lez ${h.lez || 0} | 3-2-1 ${h.h321 ? (h.h321.penz || []).length + '+' + (h.h321.karr || []).length : '-'}`).join('\n');
    const cv = kartya('CÉL / VAN'), p3 = kartya321('3-2-1 · Saját pénzem'), k3 = kartya321('3-2-1 · Saját karrierem'), vg = valGomb();
    const cimek = [...document.querySelectorAll('h1,h2,h3,h4')].filter(lat).slice(0, 15).map(e => String(e.innerText).trim().slice(0, 50)).join(' | ');
    const gombok = [...new Set([...document.querySelectorAll('a,button,[role="tab"],[role="link"],[role="menuitem"]')].filter(e => lat(e) && !e.closest('#sfejPanel'))
      .map(e => (e.innerText || e.getAttribute('aria-label') || e.title || '').replace(/\s+/g, ' ').trim() + (e.getAttribute('href') ? ' →' + e.getAttribute('href') : '')).filter(x => x && x.length <= 60 && !/\d{1,2}:\d{2}/.test(x)))].slice(0, 90).join(' | ');
    const t = `SFEJ ${chrome.runtime.getManifest().version} · ${location.pathname}\nCímsorok: ${cimek}\nGombok / fülek: ${gombok}\nLezárás gomb: ${vg ? vg.innerText.trim() : 'nincs'}\n\nUtolsó futás:\n${sfejUtolso}\n\nSikerfüzet adat (akt ${adat && adat.akt}, lépések ${adat && adat.het ? JSON.stringify(adat.het.lepesek) : '-'}):\n${het}`
      + `\n\n== 3-2-1 felismerés ==\n${[['pénzem', p3], ['karrierem', k3]].map(([n, c]) => { if (!c) return n + ': tábla nincs'; const o = oszlopok(c); if (!o) return n + ': fejléc (Név/Típus/Eredmény) nincs';
        const s = sorok321(c, o); return `${n}: oszlopok ${['nev', 'jg', 'tip', 'er', 'at'].filter(k => o[k]).map(k => k + ' ' + Math.round(o[k].l) + '-' + Math.round(o[k].r)).join(', ')} · ${s.length} sor: ` + s.map(x => (x.nev ? takar(x.nevSz) : '(üres)') + (x.el ? '' : '*') + ' [' + ['tip', 'er'].map(k => cellaTxt(cellaEl(c, x, o, k)).slice(0, 20)).join(' | ') + ']').join('; '); }).join('\n')}`
      + `\n\n== CÉL / VAN ==\n${cv ? vaz(cv) : 'nem található'}\n\n== 3-2-1 pénzem ==\n${p3 ? vaz(p3, 160, true) : 'nem található'}\n\n== 3-2-1 karrierem ==\n${k3 ? vaz(k3, 120, true) : 'nem található'}`
      + (!cv && !p3 ? `\n\n== Oldal ==\n${vaz(document.querySelector('main') || document.body, 300)}` : '');
    try { await navigator.clipboard.writeText(t); return true; } catch (_) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } }
  const diagGomb = () => `<button data-diag style="${gomb};margin-top:8px;width:100%;background:transparent;color:#fff;border:1px dashed rgba(255,255,255,.4);font-weight:600">Hibakeresési adatok másolása</button>`;
  const diagKot = () => { const b = panel.querySelector('[data-diag]'); if (b) b.onclick = async () => { b.textContent = (await diagMasol()) ? 'Kimásolva ✓ – illeszd be a Sikerfüzet fejlesztőjének' : 'Nem sikerült másolni'; }; };

  // ---- 3-2-1 Kontaktusok: a hét Saját pénzem / Saját karrierem listája ----
  // A Journal táblájában előre kirakott sorok vannak („Név megadása…”), a sorban Jegyzetek, Típus (lenyíló) és Eredmény.
  // Akit már beírtak (azonos név), azt nem írjuk be újra – csak a hiányzó jegyzetet / típust / eredményt pótoljuk.
  const nevNorm = s => kis(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const nevMezok = card => [...card.querySelectorAll('input,textarea')].filter(i => lat(i) && /név megad/i.test(i.placeholder || ''));
  const sorElem = inp => { for (let p = inp.parentElement; p && p.parentElement; p = p.parentElement) { if (p.tagName === 'TR') return p;
      if ([...p.querySelectorAll('input,textarea')].filter(i => /név megad/i.test(i.placeholder || '')).length > 1) return null;
      if (p.querySelector('select')) return p; } return null; };
  const TIP_ROKON = { 'elemzés': ['elemzés', 'el '], 'tanácsadás': ['tanácsadás', 'ta '], 'szerviz': ['szerviz', 'sz '], 'felvételi 1': ['fi', 'felvételi 1', 'interjú 1', 'f1', 'interjú', 'felvételi'], 'felvételi 2': ['tob', 'felvételi 2', 'interjú 2', 'f2'], 'fi': ['fi', 'felvételi'], 'tob': ['tob'], 'pg': ['pg'], 'info': ['info'], 'kávés találkozó': ['kávés', 'kávé'] };
  const selIr = (sel, szoveg) => { if (!sel || !szoveg) return 0; const rok = TIP_ROKON[kis(szoveg)] || [kis(szoveg)];
    const op = [...sel.options].find(o => kis(o.text) === kis(szoveg)) || [...sel.options].find(o => rok.some(r => kis(o.text).startsWith(r))) || [...sel.options].find(o => kis(o.text).startsWith(kis(szoveg).slice(0, 4)));
    if (!op || sel.value === op.value) return op ? 1 : 0;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, op.value);
    sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); return 1; };
  const eredmAll = t => { const x = kis(t); if (/✕|✗|×|nem |nem$|nem sikerült|sikertelen|elutas|nem érte|nem vette/.test(x)) return 'no'; if (/✓|✔|lebesz|sikerült|igen|időpont|egyeztet|\bok\b/.test(x)) return 'ok'; return 'pending'; };
  const EREDM_RE = { ok: /✓|✔|lebesz|sikerült|igen|időpont|egyeztetve|\bok\b/i, no: /✕|✗|×|nem sikerült|sikertelen|nem érte|nem vette|elutas|^nem$/i };
  async function eredmIr(sor, e) {
    if (!e || e === 'pending') return 1;
    const sel = [...sor.querySelectorAll('select')].filter(lat)[1];
    if (sel) { const op = [...sel.options].find(o => EREDM_RE[e].test(o.text) && !(e === 'ok' && EREDM_RE.no.test(o.text)));
      if (op) { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, op.value); sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); return 1; } }
    const cellak = [...sor.children].filter(lat); const c = cellak.length >= 4 ? cellak[3] : cellak[cellak.length - 1]; if (!c) return 0;
    if (eredmAll(c.innerText) === e) return 1;
    for (let k = 0; k < 4; k++) {
      const elotte = new Set([...document.querySelectorAll('button,[role="option"],[role="menuitem"],[role="radio"],li,label')].filter(lat));
      const g = c.querySelector('button,[role="button"],select,input,span,div') || c; const r = g.getBoundingClientRect(); egerrel(r.left + r.width / 2, r.top + r.height / 2); await var_(350);
      // a cellában megjelent lenyíló
      const s2 = c.querySelector('select'); if (s2 && lat(s2)) { const op = [...s2.options].find(o => EREDM_RE[e].test(o.text) && !(e === 'ok' && EREDM_RE.no.test(o.text)));
        if (op) { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s2, op.value); s2.dispatchEvent(new Event('change', { bubbles: true })); return 1; } }
      // felugró menü / gombsor: az újonnan megjelent elemek közül a megfelelő felirat
      const uj = [...document.querySelectorAll('button,[role="option"],[role="menuitem"],[role="radio"],li,label')].filter(x => lat(x) && !elotte.has(x) && !x.closest('#sfejPanel'));
      const cel = uj.find(x => EREDM_RE[e].test(x.innerText || x.title || x.getAttribute('aria-label') || '') && !(e === 'ok' && EREDM_RE.no.test(x.innerText || '')));
      if (cel) { cel.click(); await var_(300); return 1; }
      if (uj.length) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      // kattintásra váltó jelvény
      if (eredmAll(c.innerText) === e) return 1;
    }
    return 0; }
  // választás egy sor lenyílójából: natív <select>, vagy egyedi lenyíló (gomb → felugró lista)
  async function listaValaszt(cella, szoveg, re) {
    if (!cella) return 0;
    const sel = [...cella.querySelectorAll('select')].find(lat); if (sel) return re ? 0 : selIr(sel, szoveg);
    const rok = re ? null : (TIP_ROKON[kis(szoveg)] || [kis(szoveg)]);
    const jo = t => { const x = kis(t); return re ? (re.test(t) && !(re === EREDM_RE.ok && EREDM_RE.no.test(t))) : (x === kis(szoveg) || rok.some(r => x.startsWith(r.trim()))); };
    if (jo(cella.innerText)) return 1;
    const elotte = new Set([...document.querySelectorAll('*')].filter(lat));
    const g = cella.querySelector('button,[role="combobox"],[role="button"],[aria-haspopup]') || cella.firstElementChild || cella; const r = g.getBoundingClientRect(); egerrel(r.left + r.width / 2, r.top + r.height / 2); await var_(350);
    const uj = [...document.querySelectorAll('[role="option"],[role="menuitem"],li,button,div,span')].filter(x => lat(x) && !elotte.has(x) && !x.closest('#sfejPanel') && x.children.length <= 1 && (x.innerText || '').trim());
    const cel = uj.find(x => jo(x.innerText)); if (cel) { await elemKatt(cel); await var_(300); if (cel.isConnected && lat(cel)) { cel.click(); await var_(250); } return 1; }
    if (uj.length) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await var_(200); }
    return 0; }
  // szöveg egy cellába: ha van benne mező, oda; ha nincs, rákattintunk (szerkeszthetővé válik), és a megjelenő mezőbe
  async function cellaSzoveg(cella, v, felulir) {
    if (!cella || !v) return 0;
    const mezo = () => [...cella.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable="true"]')].find(lat);
    let m = mezo();
    if (!m) { const elotte = new Set([...document.querySelectorAll('input,textarea,[contenteditable="true"]')]);
      const r = cella.getBoundingClientRect(); egerrel(r.left + Math.min(30, r.width / 2), r.top + r.height / 2); await var_(300);
      m = mezo() || [...document.querySelectorAll('input:not([type=checkbox]),textarea,[contenteditable="true"]')].find(x => lat(x) && !elotte.has(x) && !x.closest('#sfejPanel')); }
    if (!m) return 0;
    if (kis(m.value || m.innerText) === kis(v)) return 1;
    if (m.isContentEditable) { m.focus(); document.execCommand('selectAll', false); document.execCommand('insertText', false, v); }
    else if (String(m.value || '').trim() && !(felulir && felulir(String(m.value).trim()))) return 1;   // amit már beírtak, nem írjuk felül (csak a régi, gépi bejegyzést)
    else { if (String(m.value || '').trim()) { m.focus(); m.select && m.select(); } szovegIr(m, v); }
    m.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); m.blur(); await var_(250);
    return 1; }
  // a 3-2-1 tábla: a címétől felfelé az első ős, amiben sorok / név-mezők vannak – de a MÁSIK 3-2-1 tábla címe már nincs benne
  // (a régi, „legalább 8 mező” keresés a két táblát közös dobozként találta meg, és a nevek összekeveredtek)
  const kartya321 = cim => {
    const masik = /pénzem/i.test(cim) ? 'saját karrierem' : 'saját pénzem';
    const kulcs = /pénzem/i.test(cim) ? 'saját pénzem' : 'saját karrierem';
    const h = [...document.querySelectorAll('body *')].find(e => lat(e) && !e.closest('nav,aside,#sfejPanel') && [...e.childNodes].some(n => n.nodeType === 3 && kis(n.textContent).startsWith(kis(cim))))
      || [...document.querySelectorAll('body *')].find(e => lat(e) && !e.closest('nav,aside,#sfejPanel,input,select,textarea') && [...e.childNodes].some(n => { const t = kis(n.textContent); return n.nodeType === 3 && t.includes(kulcs) && t.length < 60; }));
    if (!h) return null;
    let p = h;
    for (let i = 0; i < 12 && p.parentElement && p.parentElement !== document.body; i++) {
      const fel = p.parentElement; if (kis(fel.innerText).includes(masik)) break;
      p = fel; if ([...p.querySelectorAll('input,textarea,select,tr')].some(lat) && [...p.querySelectorAll('tr,input,textarea')].filter(lat).length >= 2) return p; }
    return null; };
  // ---- 3-2-1 tábla: oszlopok a fejléc (Név / Jegyzetek / Típus / Eredmény) alapján, sorok és cellák a képernyő-pozíció szerint ----
  // A Journalban a sor első cellája nem feltétlenül a név (fogantyú / sorszám), és a sor nem mindig <tr> – ezért a fejléc helyéhez igazodunk.
  const sajatSz = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  const betuk = t => kis(t).replace(/[^a-záéíóöőúüű0-9 ]/g, '').trim();
  const FEJ = { nev: /^név$/, jg: /^jegyzet(ek)?$/, tip: /^típus$/, er: /^eredmény$/, at: /átvitel/ };
  function oszlopok(card) {
    const f = {};
    for (const e of card.querySelectorAll('*')) { if (!lat(e) || e.closest('input,textarea,select,#sfejPanel')) continue; const t = betuk(sajatSz(e)); if (!t || t.length > 30) continue;
      for (const k in FEJ) if (!f[k] && FEJ[k].test(t)) f[k] = e; }
    if (!f.nev || !f.tip || !f.er) return null;
    // a felirattól a fejléc-celláig lépünk fel (ameddig a szülőben nincs másik fejléc-felirat) – a cella szélessége az oszlop szélessége
    const fe = Object.values(f), rc = {};
    for (const k in f) { let p = f[k]; while (p.parentElement && p.parentElement !== card && !fe.some(x => x !== f[k] && p.parentElement.contains(x))) p = p.parentElement; rc[k] = p.getBoundingClientRect(); }
    const ks = Object.keys(rc).sort((a, b) => rc[a].left - rc[b].left), o = { alja: Math.max(...ks.map(k => rc[k].bottom)) };
    ks.forEach((k, i) => { const kov = ks[i + 1]; o[k] = { l: rc[k].left - 2, r: kov ? rc[kov].left - 1 : rc[k].right + 2 }; });
    return o; }
  const TEL = /^[+\d][\d\s\/().-]{5,}$/;
  const kozep = r => r.left + Math.min(r.width / 2, 24);
  // a tábla sorai: a Név oszlopban lévő elemek, soronként csoportosítva (a sor = a legkisebb ős, ami a Név…Eredmény oszlopokat átfogja)
  function sorok321(card, o) {
    const ve = [...card.querySelectorAll('*')].filter(e => { if (!lat(e) || e.closest('#sfejPanel')) return false; const r = e.getBoundingClientRect();
      if (!r.height || r.top < o.alja - 1) return false; const cx = kozep(r); if (cx < o.nev.l || cx >= o.nev.r || r.width > (o.nev.r - o.nev.l) + 40) return false;
      if (e.matches('input,textarea')) return !['checkbox', 'radio', 'hidden'].includes(e.type);
      return !!sajatSz(e) && !e.closest('input,textarea,select'); });
    const cs = [];
    for (const e of ve) { const r = e.getBoundingClientRect(); let sor = null;
      for (let p = e.parentElement; p && p !== card && card.contains(p); p = p.parentElement) { const q = p.getBoundingClientRect();
        if (q.left <= o.nev.l + 16 && q.right >= o.er.l + 10) { if (q.height < 140) sor = p; break; } }
      const q = sor ? sor.getBoundingClientRect() : null, top = q ? q.top : r.top - 2, bottom = q ? q.bottom : r.bottom + 2;
      let g = cs.find(c => sor ? c.el === sor : (!c.el && top < c.bottom + 4 && bottom > c.top - 4));
      if (!g) { g = { el: sor, top, bottom, ve: [] }; cs.push(g); } else if (!sor) { g.top = Math.min(g.top, top); g.bottom = Math.max(g.bottom, bottom); }
      g.ve.push(e); }
    return cs.sort((a, b) => a.top - b.top).map(g => {
      g.ve.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      g.inp = g.ve.find(e => e.matches('input,textarea'));
      const sz = g.ve.filter(e => !e.matches('input,textarea')).map(sajatSz).filter(t => t && !TEL.test(t) && !/név megad/i.test(t) && !/^[—–\-#\d.]*$/.test(t));
      g.nevSz = (g.inp && String(g.inp.value || '').trim()) || sz[0] || ''; g.nev = nevNorm(g.nevSz); g.mid = (g.top + g.bottom) / 2;
      return g; }); }
  // egy sor elemei egy oszlopban
  const cellaEl = (card, s, o, k) => !o[k] ? [] : [...card.querySelectorAll('*')].filter(e => { if (!lat(e) || e.closest('#sfejPanel')) return false; const r = e.getBoundingClientRect(), cx = kozep(r), cy = r.top + r.height / 2;
    return r.height && cx >= o[k].l && cx < o[k].r && cy > s.top && cy < s.bottom && r.width <= (o[k].r - o[k].l) + 30; });
  // egy elem „felirata”: szöveg, vagy ha csak ikon, akkor az aria-label / title / az ikon osztályneve (pl. lucide-circle-check)
  const cimke = e => { const t = (e.innerText || '').replace(/\s+/g, ' ').trim(); const svg = e.matches('svg') ? e : e.querySelector('svg');
    return [t, e.getAttribute('aria-label'), e.title, e.getAttribute('data-state'), e.getAttribute('data-value'), svg ? String(svg.getAttribute('class') || '') : ''].filter(Boolean).join(' '); };
  const cellaTxt = els => (els.filter(e => !e.matches('input,textarea')).map(e => [sajatSz(e), e.getAttribute('aria-label'), e.title, e.matches('svg') ? String(e.getAttribute('class') || '') : ''].filter(Boolean).join(' ')).join(' ') + ' ' + els.filter(e => e.matches('input,textarea')).map(e => e.value || '').join(' ')).replace(/\s+/g, ' ').trim();
  const TIP_JO = szoveg => { const rok = TIP_ROKON[kis(szoveg)] || [kis(szoveg)]; return t => { const x = kis(t).replace(/^[–—-]\s*/, ''); return !!x && (x === kis(szoveg) || rok.some(r => x.startsWith(r.trim()))); }; };
  const ERED_NO = /nem\s*sikerült|❌|✕|✗|sikertelen|circle-x|x-circle|square-x|\bfail|\bno\b/i;
  const ERED_JO = { ok: t => /sikerült|✅|✓|✔|check|success|\byes\b|\bok\b/i.test(t) && !/\bnem\b|nem\s|❌|✕|✗|circle-x|x-circle|fail|not.?called|nincs/i.test(t),
    no: t => ERED_NO.test(t) && !/nem\s*lett\s*hív|not.?called/i.test(t), pending: t => /nem\s*lett\s*hív|nem\s*hív|not.?called|phone-off|phone-missed/i.test(t) };
  async function h321Lista(cim, lista, hetfo) {
    let card = kartya321(cim); if (!card) return { db: 0, hiba: [`nem találom: ${cim}`] };
    const masik = /pénzem/i.test(cim) ? 'saját karrierem' : 'saját pénzem';
    // ha a talált dobozban nincs fejléc, feljebb lépünk (de a másik 3-2-1 tábla már ne legyen benne)
    const fejjel = c => { for (let p = c, i = 0; p && i < 6; p = p.parentElement, i++) { if (i && kis(p.innerText).includes(masik)) break; if (oszlopok(p)) return p; } return c; };
    const kartyaFriss = () => { if (!card.isConnected) card = kartya321(cim) || card; card = fejjel(card); return card; };
    kartyaFriss();
    if (!oszlopok(card)) return { db: 0, hiba: [`${cim}: nem találom a Név / Típus / Eredmény fejlécet`] };
    let db = 0; const hiba = [];
    lista = lista.map(x => { if (x.d || x.e !== 'ok') return x; const nn = nevNorm(x.n);
      const t = ((adat && adat.esem) || []).filter(e => e.d >= (hetfo || '') && nevNorm(e.cim).includes(nn)).sort((a, b) => a.d < b.d ? -1 : 1)[0];
      return t ? { ...x, d: t.d } : x; });
    // a sor aktuális helye (a Journal minden változásnál újrarajzolhat) – a név alapján, láthatóra görgetve
    const allapot = () => { kartyaFriss(); const o = oszlopok(card); return o ? { o, s: sorok321(card, o) } : null; };
    async function sorKer(n) { let a = allapot(); let s = a && a.s.find(x => x.nev === n); if (!s) return null;
      const r = s.ve[0].getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 60) { try { s.ve[0].scrollIntoView({ block: 'center' }); } catch (_) {} await var_(200); a = allapot(); s = a && a.s.find(x => x.nev === n); }
      return s ? { o: a.o, s } : null; }
    // választás egy cella lenyílójából (natív vagy egyedi lista)
    async function valaszt(n, k, jo) {
      const t = await sorKer(n); if (!t) return 0; const els = cellaEl(card, t.s, t.o, k);
      if (jo(cellaTxt(els))) return 1;
      const sel = els.find(e => e.tagName === 'SELECT');
      if (sel) { const op = [...sel.options].find(x => jo(x.text)); if (!op) return 0; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, op.value);
        sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); return 1; }
      // a cellában közvetlenül választható gombok (pl. ✅ / ❌ ikonok egymás mellett)
      const kozvetlen = els.filter(e => e.matches('button,[role="button"],[role="radio"]') && jo(cimke(e)));
      if (kozvetlen.length === 1 && els.filter(e => e.matches('button,[role="button"],[role="radio"]')).length > 1) { await elemKatt(kozvetlen[0]); await var_(400); return 1; }
      // „új” elem = ami tartalomra és helyre nézve kattintás előtt nem volt (ha a Journal az egész táblát újrarajzolja, a régi sorok nem számítanak újnak)
      const jegy = x => { const r = x.getBoundingClientRect(); return x.tagName + '|' + cimke(x).slice(0, 40) + '|' + Math.round(r.left / 4) + ',' + Math.round((r.top + scrollY) / 4); };
      const elotte = new Set([...document.querySelectorAll('*')].filter(lat).map(jegy));
      const g = els.find(e => e.matches('button,[role="combobox"],[role="button"],[aria-haspopup]')) || els.filter(e => sajatSz(e)).pop();
      const nyit = async () => { if (g && g.isConnected) await elemKatt(g); else egerrel(t.o[k].l + 16, t.s.mid); await var_(400); };
      await nyit();
      const uj = [...document.querySelectorAll('[role="option"],[role="menuitem"],[role="menuitemradio"],[role="radio"],li,button,label,div,span')]
        .filter(x => { if (!lat(x) || x.closest('#sfejPanel') || x.children.length > 3 || !cimke(x) || cimke(x).length >= 80 || elotte.has(jegy(x))) return false;
          // a saját cella (kattintásra váltó jel) nem lista-elem
          const r = x.getBoundingClientRect(), cx = kozep(r), cy = r.top + r.height / 2; return !(card.contains(x) && cx >= t.o[k].l && cx < t.o[k].r && cy > t.s.top - 2 && cy < t.s.bottom + 2); });
      // a legbelső egyező elem (a teljes lista doboza is „tartalmazza” a szöveget – annak közepére kattintva rossz elem jönne)
      const egyez = uj.filter(x => jo(cimke(x))), belso = egyez.filter(x => !egyez.some(y => y !== x && x.contains(y)));
      const cel = belso.find(x => x.matches('[role="option"],[role="menuitem"],[role="menuitemradio"],[role="radio"],button,li')) || belso[0];
      if (cel) { await elemKatt(cel); await var_(350); if (cel.isConnected && lat(cel) && !jo(cellaTxt(cellaEl(card, t.s, t.o, k)))) { cel.click(); await var_(250); } return 1; }
      if (uj.length) { lastOpts = uj.slice(0, 12).map(cimke).join(' | '); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await var_(200); return 0; }
      // nem nyílt lista: kattintásra váltó jel – addig kattintunk, amíg a kívánt állapot jön (legfeljebb 4×)
      for (let i = 0; i < 4; i++) { const t2 = await sorKer(n); if (t2 && jo(cellaTxt(cellaEl(card, t2.s, t2.o, k)))) return 1; if (i < 3) { const els2 = t2 ? cellaEl(card, t2.s, t2.o, k) : []; const g2 = els2.find(e => e.matches('button,[role="button"]')) || els2.filter(e => sajatSz(e)).pop(); if (g2) await elemKatt(g2); else break; await var_(400); } }
      return 0; }
    // szöveg egy cellába (Jegyzetek): mezőbe, vagy rákattintva a megjelenő mezőbe; kézzel írt szöveget nem írunk felül
    async function cellaIr(n, k, v, regi) {
      const t = await sorKer(n); if (!t) return 0; const els = cellaEl(card, t.s, t.o, k);
      let m = els.find(e => e.matches('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable="true"]'));
      const most = m ? String(m.value || m.innerText || '').trim() : cellaTxt(els);
      if (kis(most) === kis(v)) return 1;
      if (most && !/^[—–-]$/.test(most) && !regi(most)) return 1;
      if (!m) { const elotte = new Set([...document.querySelectorAll('input,textarea,[contenteditable="true"]')].filter(lat));
        const lev = els.filter(e => sajatSz(e)).pop(); if (lev) await elemKatt(lev); else egerrel(t.o[k].l + 16, t.s.mid); await var_(350);
        m = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable="true"]')].find(x => lat(x) && !elotte.has(x) && !x.closest('#sfejPanel')); }
      if (!m) return 0;
      if (m.isContentEditable) { m.focus(); document.execCommand('selectAll', false); document.execCommand('insertText', false, v); }
      else { m.focus(); m.select && m.select(); szovegIr(m, v); }
      m.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); m.blur(); await var_(300);
      return 1; }
    // duplikált nevek: az első sor marad, a későbbieket a sor törlés gombjával eltávolítjuk
    let torolt = 0, lastOpts = '';
    for (let k = 0; k < 40; k++) {
      ell(); const a = allapot(); if (!a) break;
      const volt = new Set(); const d = a.s.find(s => { if (!s.nev) return false; if (volt.has(s.nev)) return true; volt.add(s.nev); return false; });
      if (!d) break;
      try { d.ve[0].scrollIntoView({ block: 'center' }); } catch (_) {} await var_(200);
      const s = allapot().s.filter(x => x.nev === d.nev)[1]; if (!s) break;
      const tor = () => [...card.querySelectorAll('button,[role="button"],a')].filter(b => { if (!lat(b) || b.getAttribute('role') === 'checkbox') return false; const r = b.getBoundingClientRect(), cy = r.top + r.height / 2; return cy > s.top && cy < s.bottom; })
        .find(b => /^[×✕✖x🗑]$/i.test((b.innerText || '').trim()) || /töröl|delete|remove|eltávolít|trash|kuka/i.test([b.getAttribute('aria-label'), b.title, b.className && b.className.baseVal == null ? b.className : '', b.innerHTML.slice(0, 300)].join(' ')));
      let x = tor();
      if (!x) { const h = s.el || s.ve[0]; ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove'].forEach(t => h.dispatchEvent(new MouseEvent(t, { bubbles: true }))); await var_(250); x = tor(); }
      if (!x) { hiba.push(`${s.nevSz} (duplikált sor – a törlés gombot nem találom, töröld kézzel)`); break; }
      await elemKatt(x); await var_(400);
      const igen = ['Törlés', 'Igen', 'Törlöm', 'OK'].map(t => gombSzoveg(document, t)[0]).find(Boolean); if (igen) { igen.click(); await var_(400); }
      torolt++; await var_(300);
    }
    for (const x of lista) {
      ell(); const n = nevNorm(x.n);
      let t = await sorKer(n), uj = false;
      if (!t) {
        // új név az első üres sorba („Név megadása…”)
        const a = allapot(); const ures = a && a.s.find(s => !s.nev);
        if (!ures) { hiba.push(`${x.n} (nincs több üres sor)`); continue; }
        let inp = ures.inp;
        if (!inp) { const elotte = new Set([...document.querySelectorAll('input,textarea')].filter(lat)); await elemKatt(ures.ve[0]); await var_(300);
          inp = [...document.querySelectorAll('input,textarea')].find(i => lat(i) && !elotte.has(i) && !i.closest('#sfejPanel') && i.type !== 'checkbox'); }
        if (!inp) { hiba.push(`${x.n} (a név mezőt nem találom)`); continue; }
        inp.focus(); szovegIr(inp, x.n); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await var_(600);
        t = await sorKer(n);
        if (!t) { hiba.push(`${x.n} (a név nem maradt meg)`); continue; }
        uj = true; }
      // Jegyzetek = „telefonszám / jegyzet”; a korábban gépileg beírt bejegyzést frissítjük, a kézzel írtat nem
      if (x.j) { const regi = s => kis(s) === kis(x.tel || '') || / · /.test(s) || (x.tel && kis(s).startsWith(kis(x.tel)));
        if (!(await cellaIr(n, 'jg', x.j, regi))) hiba.push(`${x.n} (jegyzet)`); await var_(200); }
      // Típus = mire hívta
      if (x.t && !(await valaszt(n, 'tip', TIP_JO(x.t)))) hiba.push(`${x.n} (típus: ${x.t})`);
      await var_(250);
      // Eredmény: ✅ Sikerült (dátum) / ❌ Nem sikerült / Nem lett hívva
      const e = x.e || 'pending', jo = ERED_JO[e] || ERED_JO.pending;
      const t2 = await sorKer(n), ee = t2 ? cellaEl(card, t2.s, t2.o, 'er') : [];
      // a Journalban az Eredmény sima szövegmező: a szöveget írjuk be (a korábban gépileg beírt / üres / csak jeles mezőt felülírjuk, a kézzel írtat nem)
      const erMezo = ee.find(z => z.matches('textarea,input:not([type=checkbox]):not([type=radio]),[contenteditable="true"]'));
      const erSz = e === 'ok' ? `✅ Sikerült${x.d ? ` (${x.d.slice(0, 4)}.${x.d.slice(5, 7)}.${x.d.slice(8, 10)}.)` : ''}` : e === 'no' ? '❌ Nem sikerült' : 'Nem lett hívva';
      const erRegi = z => /^(✅|❌|✓|✔|✕|—|–|-)/.test(z) || /^(sikerült|nem sikerült|nem lett hívva|sikertelen)/i.test(z);
      if (erMezo) { if (!(await cellaIr(n, 'er', erSz, erRegi))) hiba.push(`${x.n} (eredmény)`); }
      const mar = erMezo || (t2 && jo(cellaTxt(ee)));
      if (!mar) {
        const ok = await valaszt(n, 'er', jo);
        if (ok && e === 'ok' && x.d) {   // a sikeres hívás dátuma, ha a Journal kéri
          const dm = await varjRa(() => [...document.querySelectorAll('input[type="date"],input[placeholder*="dátum" i],input[placeholder*="éééé" i]')].find(i => lat(i) && !i.closest('#sfejPanel') && !String(i.value || '').trim()), 1500);
          if (dm) { if (dm.type === 'date') ir(dm, x.d); else szovegIr(dm, x.d.slice(0, 4) + '. ' + x.d.slice(5, 7) + '. ' + x.d.slice(8, 10) + '.'); dm.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await var_(300);
            const okG = [...document.querySelectorAll('button')].find(b => lat(b) && !b.closest('#sfejPanel') && /^(ok|mentés|kész|rendben|alkalmaz|beállít)$/i.test(kis(b.innerText))); if (okG) { await elemKatt(okG); await var_(300); } } }
        if (!ok) hiba.push(`${x.n} (eredmény${lastOpts ? ': a listában ez volt: ' + lastOpts : ''})`);
      }
      if (uj) db++;
      await var_(200);
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return { db, hiba, torolt };
  }
  async function h321Kitolt(kw) {
    const vissza = location.pathname;
    const het = Object.values(adat.honapok || {}).flatMap(h => h.hetek || []).find(x => x.kw === kw);
    const h = het && het.h321; if (!h || (!(h.penz || []).length && !(h.karr || []).length)) {
      const van = [...new Set(Object.values(adat.honapok || {}).flatMap(x => x.hetek || []).filter(x => x.h321 && ((x.h321.penz || []).length || (x.h321.karr || []).length)).map(x => x.kw))];
      return { db: 0, hiba: [], nincs: true, van }; }
    // a 3-2-1 táblák a Kontaktus(ok) oldalon / fülön vannak: ha itt nem látszanak, oda lépünk (a hét ugyanaz marad)
    const van321 = () => kartya321('3-2-1 · Saját pénzem') || kartya321('3-2-1 · Saját karrierem');
    if (!van321()) {
      const KRE = /^(3-2-1\s*)?kontaktus(ok)?(\s*\(\d+\))?$|^3-2-1/i;
      const jelolt = [...document.querySelectorAll('a,button,[role="tab"],[role="link"],[role="menuitem"]')].filter(e => lat(e) && !e.closest('#sfejPanel') && KRE.test(kis(e.innerText)));
      for (const j of jelolt) { j.click(); if (await varjRa(van321, 4000)) break; }
    }
    if (!(await varjRa(van321, 6000))) return { db: 0, hiba: ['a 3-2-1 táblák nem találhatók (a Kontaktus oldalon sem)'] };
    // a hét hétfője (ISO-hét) – a sikeres hívás dátumához
    const ev = +((Object.entries(adat.honapok || {}).find(([, x]) => (x.hetek || []).some(y => y.kw === kw)) || ['0'])[0].split('-')[0]) || new Date().getFullYear();
    const j4 = new Date(Date.UTC(ev, 0, 4)), hf = new Date(j4); hf.setUTCDate(j4.getUTCDate() - ((j4.getUTCDay() + 6) % 7) + (kw - 1) * 7);
    const hetfo = hf.toISOString().slice(0, 10);
    const a = (h.penz || []).length ? await h321Lista('3-2-1 · Saját pénzem', h.penz, hetfo) : { db: 0, hiba: [] };
    ell();
    const b = (h.karr || []).length ? await h321Lista('3-2-1 · Saját karrierem', h.karr, hetfo) : { db: 0, hiba: [] };
    await var_(1500);   // a Journal automatikus mentése
    if (vissza && location.pathname !== vissza) { history.back(); await varjRa(() => location.pathname === vissza, 4000); await var_(800); }
    return { db: a.db + b.db, hiba: [...a.hiba, ...b.hiba], torolt: (a.torolt || 0) + (b.torolt || 0) };
  }

  // ---- „Egész hónap kitöltése”: képlet + a hónap minden hetének Cél / Van száma ----
  // A feladat a bővítmény tárhelyén áll (sfejFeladat), így ha a hétre kattintás újratölti az oldalt, onnan folytatja.
  const var_ = ms => new Promise(r => setTimeout(r, ms));
  const varjRa = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (allj) return null; const v = f(); if (v) return v; await var_(250); } return null; };
  // a bal oldali hétlista eleme („45. hét 31.10 – 06.11”)
  const hetLink = kw => { const re = new RegExp('^' + kw + '\\.\\s*hét');
    const l = [...document.querySelectorAll('a,button,[role="button"],li,div')].filter(e => lat(e) && !e.closest('#sfejPanel') && re.test(kis(e.innerText)));
    // a legbelső találat (amiben nincs másik), abból a kattintható link / gomb
    const belso = l.find(e => !l.some(x => x !== e && e.contains(x))); if (!belso) return null;
    return belso.closest('a,button,[role="button"]') || belso.querySelector('a,button,[role="button"]') || belso; };
  // ---- OVB-időpontok a „Heti tervezés” naptárba (Új időpont ablak) ----
  const HO_ROV = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
  const gombSzoveg = (gy, t) => [...gy.querySelectorAll('button,[role="button"],a')].filter(e => lat(e) && !e.closest('#sfejPanel') && kis(e.innerText) === kis(t));
  // a heti naptár oszlopai: a fejléc „11. 14., Szo” cellái → { md: '11-14', el }
  const napOszlopok = () => { const l = [];
    for (const e of document.querySelectorAll('th,[role="columnheader"],div,span')) {
      if (!lat(e) || e.closest('#sfejPanel') || e.children.length > 2) continue;
      const m = kis(e.innerText).match(/^(\d{1,2})\.\s*(\d{1,2})\.,?\s*(h|k|sze|cs|p|szo|v)$/);
      if (m) { const md = `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`; if (!l.some(x => x.md === md)) l.push({ md, el: e }); } }
    return l; };
  // a bal oldali óra-felirat („8”) a naptár rácsában
  const oraCimke = (h, balSzel) => [...document.querySelectorAll('td,th,div,span')].filter(e => lat(e) && e.children.length === 0 && kis(e.innerText) === String(h) && e.getBoundingClientRect().right <= balSzel + 4)
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).pop();
  const egerrel = (x, y) => { const t = document.elementFromPoint(x, y); if (!t) return false;
    const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, buttons: 1, view: window };
    t.dispatchEvent(new PointerEvent('pointerdown', { ...o, pointerId: 1, isPrimary: true })); t.dispatchEvent(new MouseEvent('mousedown', o));
    t.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0, pointerId: 1, isPrimary: true })); t.dispatchEvent(new MouseEvent('mouseup', { ...o, buttons: 0 }));
    t.dispatchEvent(new MouseEvent('click', { ...o, buttons: 0 })); return true; };
  // elemre kattintás: előbb láthatóvá görgetjük (az ablak alján lévő részek – pl. Szín – különben a képernyőn kívül esnek),
  // egérművelettel kattintunk, és ha a pont nem az elemre esik, közvetlenül az elemre
  async function elemKatt(el) {
    if (!el) return false;
    try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (_) {} await var_(150);
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y);
    if (t && (t === el || el.contains(t) || t.contains(el))) egerrel(x, y); else el.click();
    await var_(150); return true; }
  // az időpont-ablak (új vagy szerkesztés): a Mentés gomb legközelebbi őse, amiben a „Cím…” mező is benne van
  const ablak = () => { const m = gombSzoveg(document, 'Mentés')[0]; if (!m) return null;
    for (let p = m.parentElement; p && p !== document.body; p = p.parentElement)
      if ([...p.querySelectorAll('input')].some(i => lat(i) && /^cím/i.test(i.placeholder || ''))) return p;
    return null; };
  // Megvalósulás (Állapot): a Sikerfüzet ✅ / ❌ / még nincs jelölése → az Erfolgsjournal Állapot / Megvalósulás mezője.
  // A mező lehet natív lenyíló, egyedi lenyíló (gomb → felugró lista) vagy gombsor – mindhármat kezeljük, a feliratokat mintával.
  const ALL_RE = { yes: /megtört|megvalósult|teljesült|lezajlott|^kész|sikeres|^done/i, no: /lemond|elmaradt|nem valósult|meghiúsult|nem történt|^törölve|cancel/i, '': /nyitott|tervezett|függő|folyamatban|^nincs|^open/i };
  const ALL_NEV = { yes: 'Megtörtént', no: 'Lemondva / elmaradt', '': 'Nyitott' };
  const allKod = a => 'a:' + (a || 'n');
  async function allapotIr(ab, all) {
    const re = ALL_RE[all || ''] || ALL_RE[''];
    const jo = t => re.test(String(t || '').trim()) && !(all === 'yes' && ALL_RE.no.test(String(t || '')));
    // a mező doboza: a felirattól felfelé az első ős, amiben lenyíló / gomb van (az ablakon belül)
    let doboz = null;
    for (const c of ['Állapot', 'Megvalósulás', 'Státusz']) { const f = felirat(ab, c)[0]; if (!f) continue;
      for (let p = f.parentElement; p && p !== ab.parentElement; p = p.parentElement) if ([...p.querySelectorAll('select,button,[role="combobox"],[role="radio"],[aria-haspopup],input[type="radio"]')].some(lat)) { doboz = p; break; }
      if (doboz) break; }
    // natív lenyíló
    const sel = (doboz && [...doboz.querySelectorAll('select')].find(lat)) || [...ab.querySelectorAll('select')].find(x => lat(x) && [...x.options].some(o => ALL_RE.yes.test(o.text)));
    if (sel) { const op = [...sel.options].find(o => jo(o.text)); if (!op) return false; if (sel.value === op.value) return true;
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, op.value);
      sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); return true; }
    if (!doboz) return false;
    // gombsor / rádiógombok: a megfelelő feliratú elemre kattintunk
    const gombok = [...doboz.querySelectorAll('button,[role="radio"],[role="button"],label')].filter(x => lat(x) && !x.closest('#sfejPanel'));
    const gb = gombok.find(x => jo(x.innerText || x.getAttribute('aria-label') || x.title));
    if (gb && gombok.length > 1) { await elemKatt(gb); await var_(200); return true; }
    // egyedi lenyíló: ha már a jó érték látszik, kész; különben kinyitjuk, és az új elemek közül választunk
    const trig = doboz.querySelector('[role="combobox"],[aria-haspopup],button') || doboz;
    if (jo(trig.innerText)) return true;
    const elotte = new Set([...document.querySelectorAll('*')].filter(lat));
    await elemKatt(trig); await var_(350);
    const uj = [...document.querySelectorAll('[role="option"],[role="menuitem"],[role="menuitemradio"],li,button,div,span')].filter(x => lat(x) && !elotte.has(x) && !x.closest('#sfejPanel') && x.children.length <= 1 && (x.innerText || '').trim());
    const cel = uj.find(x => jo(x.innerText)); if (cel) { await elemKatt(cel); await var_(250); return true; }
    if (uj.length) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await var_(200); }
    return false; }
  // az „Időpont típusa” csempéi közül a megadott kiválasztása (gomb, címke, div – amelyik épp)
  async function tipusValaszt(ab, tip) {
    if (!tip) return true;
    const jel = [...ab.querySelectorAll('button,[role="button"],[role="radio"],label,a,div,span,li')].filter(x => lat(x) && !x.closest('#sfejPanel,input,select,textarea') && kis(x.innerText) === kis(tip));
    if (!jel.length) return false;
    // a legkülső ilyen elem a csempe (a belső span csak a felirat)
    const cs = jel.find(x => !jel.some(y => y !== x && y.contains(x))) || jel[0];
    const kat = cs.closest('button,[role="button"],[role="radio"],label,a') || cs;
    await elemKatt(kat); await var_(50);
    const radio = kat.querySelector('input[type="radio"]') || (kat.htmlFor && document.getElementById(kat.htmlFor));
    if (radio && !radio.checked) { radio.click(); await var_(150); }
    return true; }
  // mező a felirata alapján: a felirat után következő (látható) input / textarea az ablakon belül
  const mezoFelirat = (ab, cimek, tipus) => { for (const c of cimek) for (const f of felirat(ab, c)) {
      for (let p = f.parentElement; p && p !== ab.parentElement; p = p.parentElement) { const l = [...p.querySelectorAll(tipus)].filter(x => lat(x) && !x.closest('#sfejPanel')); if (l.length === 1) return l[0]; if (l.length > 1) break; } }
    return null; };
  const szovegIr = (el, v) => { if (!el || !v) return 0; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const d = Object.getOwnPropertyDescriptor(proto, 'value'); el.focus(); d.set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur(); return 1; };
  // szín: az ablak színválasztójából a Sikerfüzet-színhez legközelebbi korong / négyzet
  const rgb = s => { const m = String(s).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/); if (m) return m[4] === '0' ? null : [+m[1], +m[2], +m[3]];
    const h = String(s).replace('#', ''); return h.length === 6 ? [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) : null; };
  // a Journal színei (név → közelítő szín a képernyőről); a Sikerfüzet / Google-színek fix párja, a többinél a legközelebbi
  const EJ_SZINEK = { 'Kék': '#3f6db0', 'Égszínkék': '#2f78b5', 'Ciánkék': '#2f7a96', 'Türkiz': '#3c7d7b', 'Smaragd': '#2f8060', 'Zöld': '#3e7d55', 'Lime': '#5c8a2a',
    'Sárga': '#8a6a1f', 'Borostyán': '#b0562a', 'Narancssárga': '#a8693a', 'Piros': '#c4473f', 'Rózsaszín': '#d6334f', 'Magenta': '#b03cd0', 'Lila': '#7e5fd0',
    'Ibolyaszín': '#7a3fe0', 'Indigó': '#4f46d8', 'Barna': '#6b3519', 'Palaszürke': '#4b5563', 'Szürke': '#6b7280', 'Citromsárga': '#fbe98a', 'Élénk ciánkék': '#74d6ea',
    'Élénk zöld': '#52b07a', 'Élénk narancssárga': '#f0a040', 'Élénk vörös': '#d63426', 'Élénk magenta': '#b8306e', 'Fekete': '#1f1f1f' };
  // Google Naptár színek (a Sikerfüzet típusai ezeket használják) → Journal-szín
  const GCAL_EJ = { '#7986cb': 'Lila', '#33b679': 'Élénk zöld', '#8e24aa': 'Ibolyaszín', '#e67c73': 'Piros', '#f6bf26': 'Citromsárga', '#f4511e': 'Élénk narancssárga',
    '#039be5': 'Égszínkék', '#616161': 'Szürke', '#3f51b5': 'Indigó', '#0b8043': 'Zöld', '#d50000': 'Élénk vörös' };
  const szinNev = hex => { const h = String(hex || '').toLowerCase(); if (GCAL_EJ[h]) return GCAL_EJ[h]; const c = rgb(h); if (!c) return '';
    let best = '', bt = Infinity; for (const [n, x] of Object.entries(EJ_SZINEK)) { const d = rgb(x), t = (d[0] - c[0]) ** 2 + (d[1] - c[1]) ** 2 + (d[2] - c[2]) ** 2; if (t < bt) { bt = t; best = n; } } return best; };
  // a szín neve: a Sikerfüzet a párosításban választott Journal-színt küldi (e.szinNev); régi adatnál a hex-ből közelítünk
  const esemSzin = e => (e.szinNev && EJ_SZINEK[e.szinNev]) ? e.szinNev : szinNev(e.szin);
  // a színkorong: a szín neve szövegként, vagy a title / aria-label attribútumában
  const szinElemek = (gy, nev) => [...gy.querySelectorAll('*')].filter(x => lat(x) && !x.closest('#sfejPanel')
    && ([...x.childNodes].some(n => n.nodeType === 3 && kis(n.textContent) === kis(nev)) || kis(x.getAttribute('title')) === kis(nev) || kis(x.getAttribute('aria-label')) === kis(nev)));
  const szinGyoker = ab => { const f = felirat(ab, 'Szín')[0]; if (f) for (let p = f.parentElement; p && p !== ab.parentElement; p = p.parentElement) { if (szinElemek(p, 'Fekete').length || szinElemek(p, 'Kék').length) return p; } return ab; };
  async function szinValaszt(ab, nev) {
    if (!nev) return 0;
    for (let k = 0; k < 2; k++) { const ok = await szinKatt(ab, nev); if (!ok) return 0; await var_(200); if (szinKijelolt(ab, nev) !== false) return 1; }
    return 0; }
  // ki van-e jelölve a szín (pipa / aria-checked / aria-pressed / kiemelt keret) – ha nem eldönthető: null
  function szinKijelolt(ab, nev) {
    const jel = szinElemek(szinGyoker(ab), nev);
    const cs = jel[0] && (jel[0].closest('button,[role="radio"],[role="option"],label,li') || jel[0].parentElement); if (!cs) return null;
    const a = cs.getAttribute('aria-checked') || cs.getAttribute('aria-pressed') || cs.getAttribute('aria-selected'); if (a) return a === 'true';
    const inp = cs.querySelector('input[type=radio],input[type=checkbox]') || (cs.htmlFor && document.getElementById(cs.htmlFor)); if (inp) return inp.checked;
    return null; }
  async function szinKatt(ab, nev) {
    const jel = szinElemek(szinGyoker(ab), nev);
    if (!jel.length) return 0;
    const cel = jel[0].closest('button,[role="radio"],[role="option"],label,li') || jel[0];
    await elemKatt(cel);
    const r = cel.querySelector('input[type="radio"]') || (cel.htmlFor && document.getElementById(cel.htmlFor)); if (r && !r.checked) { r.click(); await var_(100); }
    return 1; }
  // az idő beírása: a Journal időmezői maszkolt / saját komponensek, a sima értékadás nem mindig jut át –
  // ezért kijelölés + „gépelés” (insertText), és ellenőrizzük, hogy tényleg az lett-e az érték
  const idoNorm = s => { const m = String(s || '').match(/(\d{1,2})\s*[:.]\s*(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
  async function idoIr(el, v) {
    if (!el || !v) return 0;
    if (idoNorm(el.value) === v) return 1;   // már jó
    if (el.type === 'time') { ir(el, v); await var_(80); if (idoNorm(el.value) === v) return 1; }
    for (let k = 0; k < 3; k++) {
      el.focus(); el.click(); await var_(60);
      try { el.select(); } catch (_) {} try { el.setSelectionRange(0, el.value.length); } catch (_) {}
      document.execCommand('selectAll', false); const ok = document.execCommand('insertText', false, v);
      if (!ok) ir(el, v);
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      el.blur(); el.dispatchEvent(new Event('change', { bubbles: true })); await var_(150);
      if (idoNorm(el.value) === v) return 1;
    }
    return 0; }
  // a megnyitott hét naptárába beírja az ide eső, még át nem vitt OVB-időpontokat
  async function idopontokKitolt() {
    const lista = (adat && adat.esem) || []; if (!lista.length) return { db: 0, hiba: [] };
    // a „Heti tervezés” fül, „Hét” nézet
    const ful = gombSzoveg(document, 'Heti tervezés')[0] || felirat(document, 'Heti tervezés')[0]; if (ful) { ful.click(); await var_(700); }
    const het = gombSzoveg(document, 'Hét')[0]; if (het) { het.click(); await var_(500); }
    const osz = await varjRa(() => { const l = napOszlopok(); return l.length >= 5 ? l : null; }, 6000); if (!osz) return { db: 0, hiba: ['a heti naptár nem található'] };
    const { sfejKesz = {} } = await chrome.storage.local.get('sfejKesz');
    const hetben = lista.filter(e => osz.some(o => o.md === e.d.slice(5)));
    let db = 0, fr = 0; const hiba = [], naplo = [];
    // meglévő időpont megnyitása szerkesztésre: kattintás a blokkra; ha előbb egy összefoglaló nyílik, annak „Szerkesztés” gombja
    async function meglevotNyit(lev) {
      const blokk = lev.closest('a,[role="button"],.fc-event,[draggable="true"]') || lev.parentElement || lev;
      const r = blokk.getBoundingClientRect(); egerrel(r.left + Math.min(20, r.width / 2), r.top + Math.min(12, r.height / 2));
      let ab = await varjRa(ablak, 2000); if (ab) return ab;
      blokk.click(); ab = await varjRa(ablak, 1500); if (ab) return ab;
      const sz = ['Szerkesztés', 'Módosítás', 'Szerkeszt', 'Megnyitás'].map(t => gombSzoveg(document, t)[0]).find(Boolean)
        || [...document.querySelectorAll('button,[role="button"],a')].find(x => lat(x) && !x.closest('#sfejPanel') && /szerkeszt|edit|módosít/i.test((x.getAttribute('aria-label') || '') + ' ' + (x.title || '')));
      if (sz) { sz.click(); ab = await varjRa(ablak, 3000); if (ab) return ab; }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await var_(300);
      return null; }
    // a nap oszlopának vízszintes sávja (a fejléc cellájából)
    const savja = o => { const r = o.el.getBoundingClientRect(); return [r.left - 2, r.right + 2]; };
    // egy időpont a naptárban – csak az adott nap oszlopában (az ismétlődő, azonos című események miatt)
    // a Journal a hosszú címeket levágva rajzolja ki („OTP -…”) – a levágott elejét is elfogadjuk
    const cimEgyezik = (t, k) => { if (t === k || (t.length > k.length && t.endsWith(' ' + k))) return true;
      const m = t.match(/^(.*?)\s*(…|\.\.\.)$/); if (!m) return false; const p = m[1].trim(); return p.length >= 2 && (k.startsWith(p) || k.includes(' ' + p)); };
    const levelCimNap = (cim, o) => { const [l, r] = savja(o), k = kis(cim);
      return [...document.querySelectorAll('*')].find(x => { if (!lat(x) || x.children.length !== 0 || x.closest('#sfejPanel')) return false;
        if (!cimEgyezik(kis(x.innerText), k)) return false; const b = x.getBoundingClientRect(), cx = b.left + b.width / 2; return cx >= l && cx <= r; }); };
    // foglalt-e a pont: a fölötte lévő elemek között van-e egy esemény-blokk („9:00 - 9:30” szöveggel)
    const foglalt = (x, y) => { let el = document.elementFromPoint(x, y); for (let i = 0; el && i < 7; i++, el = el.parentElement) { if (/\b\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2}\b/.test(el.innerText || '') && el.getBoundingClientRect().height < 900) return true; } return false; };
    const ujE = ab => /új időpont/.test(kis(ab.innerText));
    const megse = async () => { const m = gombSzoveg(document, 'Mégse')[0]; if (m) m.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await var_(400); };
    // ami egyszer HIBÁTLANUL átment, és azóta nem változott (cím, idő, típus, szín, megvalósulás), azt nem nyitjuk meg újra
    const kulcs = e => `v2|${allKod(e.all)}|${e.k}-${e.v}|${e.tip}|${esemSzin(e)}|${kis(e.cim)}`;
    // az ablak kitöltése (új és meglévő időpontnál is)
    // eredmény: 0 = a mentés nem sikerült, 1 = elmentve, de valami nem állt be (jövő körben újra megpróbáljuk), 2 = minden rendben
    async function kitolt(ab, e, uj) {
      const hibaE = [];
      const inp = [...ab.querySelectorAll('input,textarea')].filter(lat);
      // a típus meglévő időpontnál is (a Journal a típushoz alapszínt rendelhet – a színt ezért mindig a típus UTÁN állítjuk)
      if (!(await tipusValaszt(ab, e.tip))) { hibaE.push('típus'); hiba.push(e.cim + ' (típus: ' + e.tip + ')'); }
      if (uj) { const cimIn = inp.find(i => /^cím/i.test(i.placeholder || '')) || inp.find(i => i.type === 'text'); ir(cimIn, e.cim); }
      const idoMezok = () => [...ab.querySelectorAll('input')].filter(i => lat(i) && (i.type === 'time' || /^\d{1,2}\s*[:.]\s*\d{2}$/.test(String(i.value).trim())));
      let im = idoMezok(); const okK = im[0] ? await idoIr(im[0], e.k) : 0; await var_(200);
      // ha a vége a kezdés előtt van (éjfélen átnyúló esemény), a Journal nem fogadná el – a vége 23:30 lesz
      const pp = t => String(t || '').trim().replace(/^(\d):/, '0$1:'), vege = pp(e.v) && pp(e.k) && pp(e.v) < pp(e.k) ? (pp(e.k) < '23:30' ? '23:30' : '23:59') : e.v;
      if (vege !== e.v) naplo.push(`! ${e.d.slice(5)} ${e.cim}: a vége (${e.v}) a kezdés előtt van – ${vege}-ra állítottam`);
      im = idoMezok(); const okV = im[1] ? await idoIr(im[1], vege) : 0; await var_(150);
      if (!okK || !okV) { hibaE.push('idő'); hiba.push(e.cim + ' (időpont: ' + e.k + '–' + vege + ')'); }
      const holIn = mezoFelirat(ab, ['Hol', 'Helyszín'], 'input,textarea') || inp.find(i => /zoom|helysz|hol/i.test(i.placeholder || ''));
      if (holIn && e.hol && !String(holIn.value || '').trim()) szovegIr(holIn, e.hol);
      const jgIn = mezoFelirat(ab, ['Jegyzet', 'Megjegyzés', 'Leírás', 'Megjegyzések'], 'textarea,input') || [...ab.querySelectorAll('textarea')].find(lat);
      if (jgIn && e.jegyzet && jgIn !== holIn && !String(jgIn.value || '').trim()) szovegIr(jgIn, e.jegyzet);
      if (!(await allapotIr(ab, e.all))) { hibaE.push('megvalósulás'); naplo.push(`! ${e.d.slice(5)} ${e.cim}: a megvalósulást (${ALL_NEV[e.all || '']}) nem tudtam beállítani`); }
      const szn = esemSzin(e);
      if (szn && !(await szinValaszt(ab, szn))) { hibaE.push('szín'); naplo.push(`! ${e.d.slice(5)} ${e.cim}: a színt (${szn}) nem tudtam kiválasztani`); }
      if (!szn) naplo.push(`! ${e.d.slice(5)} ${e.cim}: a Sikerfüzet nem küldött színt (frissítsd a Sikerfüzet oldalát)`);
      await var_(250);
      const ment = gombSzoveg(ab, 'Mentés')[0]; if (!ment) return 0;
      ment.click(); if (!(await varjRa(() => !ablak(), 4000))) return 0;
      return hibaE.length ? 1 : 2;
    }
    for (const e of hetben) {
      ell();
      const o = napOszlopok().find(x => x.md === e.d.slice(5)); if (!o) { hiba.push(e.cim); continue; }
      const reg = sfejKesz[e.id];
      const [hh, mm] = e.k.split(':').map(Number);
      let c = oraCimke(hh, o.el.getBoundingClientRect().left); if (c) { c.scrollIntoView({ block: 'center' }); await var_(250); }
      const lev = levelCimNap(e.cim, o);
      if (lev && reg === kulcs(e)) { naplo.push(`= ${e.d.slice(5)} ${e.cim}: változatlan`); continue; }
      if (lev) {
        // megvan ezen a napon: mindig átnézzük (idő, szín, megvalósulás), mert közben bármelyik oldalon változhatott
        const ab = await meglevotNyit(lev); if (!ab) { hiba.push(e.cim + ' (frissítés: nem nyílt meg a szerkesztő)'); naplo.push(`✕ ${e.d.slice(5)} ${e.cim}: nem nyílt meg`); continue; }
        if (ujE(ab)) { await megse(); hiba.push(e.cim + ' (frissítés)'); continue; }
        { const ci = [...ab.querySelectorAll('input')].find(i => lat(i) && /^cím/i.test(i.placeholder || '')) || [...ab.querySelectorAll('input')].find(i => lat(i) && i.type === 'text');
          if (ci && kis(ci.value) !== kis(e.cim)) { naplo.push(`– ${e.d.slice(5)} ${e.cim}: másik időpont nyílt meg (${ci.value})`); await megse(); continue; } }
        const szinOk = esemSzin(e), ki = await kitolt(ab, e, false);
        if (ki) { fr++; if (ki === 2) sfejKesz[e.id] = kulcs(e); else delete sfejKesz[e.id]; await chrome.storage.local.set({ sfejKesz }); naplo.push(`✓ ${e.d.slice(5)} ${e.cim}: frissítve${szinOk ? ' (' + szinOk + ')' : ''} · ${ALL_NEV[e.all || '']}`); }
        else { hiba.push(e.cim + ' (frissítés: mentés nem sikerült)'); naplo.push(`✕ ${e.d.slice(5)} ${e.cim}: mentés nem sikerült`); await megse(); }
        await var_(400); continue;
      }
      // nincs ott ezen a napon: felvesszük (a Journal kövesse a Sikerfüzetet – a korábbi hibás körökben elveszettek is pótlódnak)
      // új időpont: egy szabad pontra kattintunk az adott nap oszlopában (foglalt helyre kattintva a meglévő nyílna meg)
      c = oraCimke(hh, o.el.getBoundingClientRect().left);
      const r = o.el.getBoundingClientRect(), xs = [r.left + r.width / 2, r.right - 8, r.left + 10];
      const ys = []; if (c) { const c2 = oraCimke(hh + 1, r.left), cr = c.getBoundingClientRect(), mag = c2 ? c2.getBoundingClientRect().top - cr.top : 60; ys.push(cr.top + Math.min(mag - 4, Math.max(4, mag * mm / 60 + 4))); }
      for (let h = 6; h <= 22; h++) { const ch = oraCimke(h, r.left); if (ch) { const t = ch.getBoundingClientRect().top + 10; if (t > 0 && t < innerHeight - 10) ys.push(t); } }
      let ab = null;
      for (const y of ys) { for (const x of xs) { if (foglalt(x, y)) continue; egerrel(x, y); ab = await varjRa(ablak, 3000); if (ab && !ujE(ab)) { await megse(); ab = null; } if (ab) break; } if (ab) break; }
      if (!ab) { hiba.push(e.cim + ' (nem találtam szabad helyet a napon)'); naplo.push(`✕ ${e.d.slice(5)} ${e.cim}: nincs szabad hely`); continue; }
      // a dátum: az ablak a kattintott napot mutatja – ellenőrizzük
      const [, mo, nap] = e.d.split('-').map(Number), datSz = `${HO_ROV[mo - 1]} ${nap}.`;
      const datIn = [...ab.querySelectorAll('input[type="date"]')][0];
      if (datIn) ir(datIn, e.d);
      else if (!kis(ab.innerText).includes(kis(datSz))) { await megse(); hiba.push(e.cim + ' (dátum)'); continue; }
      const ki = await kitolt(ab, e, true);
      if (ki) { db++; if (ki === 2) sfejKesz[e.id] = kulcs(e); else delete sfejKesz[e.id]; await chrome.storage.local.set({ sfejKesz }); naplo.push(`+ ${e.d.slice(5)} ${e.cim}: felvéve${esemSzin(e) ? ' (' + esemSzin(e) + ')' : ''} · ${ALL_NEV[e.all || '']}`); }
      else { hiba.push(e.cim); naplo.push(`✕ ${e.d.slice(5)} ${e.cim}: felvétel nem sikerült`); await megse(); }
      await var_(500);
    }
    await chrome.storage.local.set({ sfejKesz });
    try { const { sfejNaplo = [] } = await chrome.storage.local.get('sfejNaplo'); await chrome.storage.local.set({ sfejNaplo: [...sfejNaplo, ...naplo].slice(-300) }); } catch (_) {}
    // a Journalban lévő, de a Sikerfüzetben nem szereplő időpontok (csak jelezzük, nem töröljük)
    const extra = [];
    try {
      const IDO = /(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/;
      const latott = new Set();
      for (const x of document.querySelectorAll('body *')) {
        if (!lat(x) || x.children.length || x.closest('#sfejPanel') || !IDO.test(x.innerText || '')) continue;
        let b = x; for (let i = 0; i < 4 && b.parentElement && (b.innerText || '').split('\n').filter(t => t.trim()).length < 2; i++) b = b.parentElement;
        if (latott.has(b) || b.getBoundingClientRect().height > 900) continue; latott.add(b);
        const sorok = (b.innerText || '').split('\n').map(t => t.trim()).filter(Boolean), ido = (b.innerText.match(IDO) || []);
        const cim = sorok.find(t => !IDO.test(t)) || ''; if (!cim) continue;
        const bx = b.getBoundingClientRect(), cx = bx.left + bx.width / 2, o = osz.find(q => { const [l, r] = savja(q); return cx >= l && cx <= r; }); if (!o) continue;
        const k = `${ido[1].padStart(2, '0')}:${ido[2]}`;
        const van = lista.some(e => e.d.slice(5) === o.md && (cimEgyezik(kis(cim), kis(e.cim)) || cimEgyezik(kis(e.cim), kis(cim)) || e.k.padStart(5, '0') === k));
        const sz = `${o.md.replace('-', '. ')}. ${+ido[1]}:${ido[2]} ${cim}`;
        if (!van && !extra.includes(sz)) extra.push(sz);
      }
    } catch (_) {}
    return { db, fr, hiba, naplo, extra };
  }
  // ---- automatikus belépés (e-mail + jelszó a Sikerfüzet beállításaiból) ----
  // Kezeli: egylépéses űrlap (e-mail + jelszó), kétlépéses (előbb e-mail → Tovább, utána jelszó), és a kijelentkezett
  // nyitóoldalt, ahol előbb a „Bejelentkezés” gombra kell kattintani.
  const BELEP_RE = /^(belépés|belépek|bejelentkezés|bejelentkezem|login|log in|sign in|anmelden|einloggen|tovább|következő|next|weiter|continue)$/i;
  const emailMezo = gy => { const l = [...gy.querySelectorAll('input')].filter(i => lat(i) && !i.closest('#sfejPanel') && i.type !== 'password' && i.type !== 'hidden');
    return l.find(i => i.type === 'email' || /mail|user|felhaszn|login/i.test(i.name + ' ' + i.id + ' ' + i.placeholder + ' ' + i.autocomplete)) || (l.length === 1 && l[0].type === 'text' ? l[0] : null); };
  const kuldGomb = gy => { const g = [...gy.querySelectorAll('button,[type="submit"],[role="button"]')].filter(b => lat(b) && !b.closest('#sfejPanel') && !b.disabled);
    return g.find(b => b.type === 'submit') || g.find(b => BELEP_RE.test(kis(b.innerText || b.value))) || g.find(b => /belép|bejelentkez|login|sign in|anmeld|einlogg/i.test(b.innerText || b.value || '')); };
  const belepoMezok = () => {
    const js = [...document.querySelectorAll('input[type="password"]')].find(x => lat(x) && !x.closest('#sfejPanel'));
    if (js) { const gy = js.closest('form') || js.parentElement.closest('div,section,main') || document.body;
      let em = emailMezo(gy); for (let p = js.parentElement; p && p !== document.body && !em; p = p.parentElement) em = emailMezo(p);
      return { em, js, gomb: kuldGomb(js.closest('form') || document), lepes: 'jelszo' }; }
    // kétlépéses: csak az e-mail mező látszik
    // (csak ha az oldalon alig van mező, és a gomb tényleg belépés / tovább – nehogy egy profil-oldal e-mail mezőjét töltsük ki)
    const em = emailMezo(document); if (!em || kartya('CÉL / VAN') || kartya('Havi képlet')) return null;
    const mind = [...document.querySelectorAll('input,textarea,select')].filter(x => lat(x) && !x.closest('#sfejPanel') && x.type !== 'hidden' && x.type !== 'checkbox');
    const g = kuldGomb(em.closest('form') || document);
    if (mind.length <= 2 && (em.type === 'email' || /mail/i.test(em.name + em.id + em.placeholder + em.autocomplete)) && g && /belép|bejelentkez|login|sign in|tovább|következő|next|weiter|continue|anmeld/i.test(g.innerText || g.value || ''))
      return { em, js: null, gomb: g, lepes: 'email' };
    return null; };
  // kijelentkezett nyitóoldal: nincs űrlap, de van „Bejelentkezés” gomb / link, és az app tartalma nem látszik
  const belepLink = () => { if (kartya('CÉL / VAN') || kartya('Havi képlet') || document.querySelector('input[type="password"]')) return null;
    return [...document.querySelectorAll('a,button,[role="button"]')].find(e => lat(e) && !e.closest('#sfejPanel') && /^(belépés|bejelentkezés|login|log in|sign in|anmelden|einloggen)$/i.test(kis(e.innerText))) || null; };
  // „gépelés” egy mezőbe: értékadás + input esemény; ha a keretrendszer nem vette át, insertText
  const begepel = async (el, v) => { if (!el) return; el.focus(); ir(el, v); await var_(80);
    if (el.value !== v) { el.focus(); try { el.select(); } catch (_) {} document.execCommand('selectAll', false); document.execCommand('insertText', false, v); el.dispatchEvent(new Event('change', { bubbles: true })); } };
  const HIBA_RE = /hibás|helytelen|érvénytelen|nem megfelelő|sikertelen|invalid|incorrect|wrong|falsch|ungültig|not found|nem található/i;
  const belepHiba = () => [...document.querySelectorAll('[role="alert"],.error,.alert,.toast,[class*="error"],[class*="Error"],[aria-live]')].some(e => lat(e) && !e.closest('#sfejPanel') && HIBA_RE.test(e.innerText || ''));
  let belepFolyik = false;
  async function belepes(m) {
    if (belepFolyik) return true; belepFolyik = true;
    try {
      const { sfejBelep: b, sfejBelepProba: pr = [], sfejBelepHibas: rossz } = await chrome.storage.local.get(['sfejBelep', 'sfejBelepProba', 'sfejBelepHibas']);
      const nincsAdat = 'Az Erfolgsjournalba be kell lépni.\nHa a Sikerfüzet Beállítások → Kapcsolatok részében megadod az e-mailt és a jelszót, legközelebb magától belépek.\n(Ha már megadtad: nyisd meg egyszer a Sikerfüzetet ebben a Chrome-ban, onnan átjön.)';
      if (!b) { rajz(nincsAdat); return true; }
      // a Journal kifejezetten hibásnak jelezte ezeket az adatokat – nem próbálkozunk újra (nehogy zárolják a fiókot), amíg a Sikerfüzetben meg nem változnak
      if (rossz && rossz === b.email + '\n' + b.jelszo) { rajz('A belépés nem sikerült: az Erfolgsjournal hibásnak jelezte az e-mailt vagy a jelszót.\nJavítsd a Sikerfüzetben (Beállítások → Kapcsolatok), vagy lépj be kézzel.'); return true; }
      // 10 percen belül legfeljebb 3 próbálkozás
      const most = Date.now(), friss = (Array.isArray(pr) ? pr : [pr]).filter(t => most - t < 10 * 60 * 1000);
      if (friss.length >= 3) { rajz('Háromszor próbáltam belépni, de nem sikerült.\nLépj be kézzel, vagy próbáld újra pár perc múlva.'); return true; }
      if (friss.length && most - friss[friss.length - 1] < 8000) return true;   // épp most próbáltuk – várunk az oldalra
      await chrome.storage.local.set({ sfejBelepProba: [...friss, most] });
      rajz('Belépés az Erfolgsjournalba…', '', false);
      if (m.em) { await begepel(m.em, b.email); await var_(200); }
      if (m.lepes === 'email') {
        // kétlépéses: Tovább, majd várunk a jelszómezőre
        if (m.gomb) await elemKatt(m.gomb); else m.em.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        const js = await varjRa(() => [...document.querySelectorAll('input[type="password"]')].find(lat), 8000);
        if (!js) { rajz('A belépés nem haladt tovább az e-mail után.\nLépj be kézzel.'); return true; }
        m = { em: null, js, gomb: kuldGomb(js.closest('form') || document) };
      }
      await begepel(m.js, b.jelszo); await var_(300);
      const g = m.gomb && m.gomb.isConnected ? m.gomb : kuldGomb(m.js.closest('form') || document);
      if (g && !g.disabled) await elemKatt(g); else { const f = m.js.closest('form'); if (f && f.requestSubmit) f.requestSubmit(); else m.js.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }
      // siker: eltűnik a jelszómező (vagy új oldal tölt be); kifejezett hibaüzenetnél jelöljük hibásnak
      const ered = await varjRa(() => belepHiba() ? 'hiba' : (!document.querySelector('input[type="password"]') || ![...document.querySelectorAll('input[type="password"]')].some(lat)) ? 'ok' : null, 15000);
      if (ered === 'ok') { await chrome.storage.local.remove(['sfejBelepProba', 'sfejBelepHibas']); panel.remove(); utolso = ''; }
      else if (ered === 'hiba') { await chrome.storage.local.set({ sfejBelepHibas: b.email + '\n' + b.jelszo }); rajz('Az Erfolgsjournal hibásnak jelezte az e-mailt vagy a jelszót.\nJavítsd a Sikerfüzetben (Beállítások → Kapcsolatok).'); }
      else rajz('A belépés nem fejeződött be (lassú az oldal?).\nPár másodperc múlva újra megpróbálom.', '', false);
      return true;
    } finally { belepFolyik = false; }
  }
  let belepLinkIdo = 0;
  // a régi (1.12-es) „hibás” jelölés időtúllépésnél is rákerült – eldobjuk, az új csak kifejezett hibaüzenetnél jelöl
  try { chrome.storage.local.remove('sfejBelepRossz'); } catch (_) {}
  // diagnosztika: hány OVB-időpont jött át a Sikerfüzetből a megadott hónapra
  const idopontSzoveg = (ev, ho) => {
    if (!adat || !Array.isArray(adat.esem)) return '\nOVB-időpontok: NEM jöttek át a Sikerfüzetből (nincs Google Naptár kapcsolat, vagy nyisd meg előbb a Sikerfüzet Havi tervét Chrome-ban).';
    const elo = `${ev}-${String(+ho).padStart(2, '0')}`, n = adat.esem.filter(e => String(e.d).startsWith(elo)).length;
    return `\nOVB-időpontok a Sikerfüzetből erre a hónapra: ${n}${n ? '' : ' (a naptárban nincs felismert OVB-esemény)'}`;
  };
  let futFolyik = false;
  // ---- Hét validálása (Hét lezárása): a gombot a felirata alapján keressük; ha megerősítő ablak jön, azt is jóváhagyjuk ----
  const VAL_RE = /^(a\s+)?(hét\s+)?(validál|lezár)|hét lezárása|^validálás/i;
  const valGomb = () => [...document.querySelectorAll('button,[role="button"]')].find(e => lat(e) && !e.closest('#sfejPanel') && !e.disabled && VAL_RE.test(kis(e.innerText)));
  async function hetValidal() {
    const b = await varjRa(valGomb, 4000);
    if (!b) return { ok: false, uzi: 'nem találom a Validálás / Hét lezárása gombot (lehet, hogy már validálva van)' };
    b.click(); await var_(900);
    const meg = await varjRa(() => [...document.querySelectorAll('[role="dialog"] button, [role="alertdialog"] button, dialog button, .modal button')]
      .find(e => lat(e) && !e.closest('#sfejPanel') && /^(igen|ok|rendben|megerősít|validál|lezár|véglegesít|mentés)/i.test(kis(e.innerText))), 2500);
    if (meg) { meg.click(); await var_(1200); }
    return { ok: true };
  }
  // a validálás előtt mindig rákérdezünk (a panelen): 'igen' | 'mind' (a többit kérdés nélkül) | 'nem'
  const valKerdes = (szoveg, tobb) => new Promise(res => {
    rajz(szoveg, `<div style="display:flex;gap:6px;margin-top:8px"><button data-vi style="${gomb};flex:1;background:#22c55e;color:#06260f">Validálás</button><button data-vn style="${gomb};background:#fff;color:#0f2a52">Kihagyás</button></div>`
      + (tobb ? `<button data-vm style="${gomb};margin-top:6px;width:100%;background:#fff;color:#0f2a52">Validálás – a többi hetet is kérdés nélkül</button>` : '')
      + `<button data-stop style="${gomb};margin-top:6px;width:100%;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35)">Leállítás</button>`);
    panel.querySelector('[data-vi]').onclick = () => res('igen'); panel.querySelector('[data-vn]').onclick = () => res('nem');
    const m = panel.querySelector('[data-vm]'); if (m) m.onclick = () => res('mind');
    panel.querySelector('[data-stop]').onclick = () => res('stop');
  });
  // Futtatás lépésenként: lepesek = [{ ev, ho, kw, val }] – a hétre lép (szükség esetén a hónap oldalán át), kitölti
  // (Cél / Van, időpontok, 3-2-1), és ha val, rákérdez a validálásra. keplet: a hónapok havi képlete is.
  async function inditas(cim, lepesek, keplet) {
    if (!lepesek.length) { rajz('Nincs kitöltendő hét.'); return; }
    allj = false;
    await chrome.storage.local.set({ sfejFeladat: { cim, lepesek, keplet: !!keplet, kepl: [], i: 0, vissza: location.pathname, db: 0, idp: 0, idfr: 0, h321: 0, dupla: 0, val: [], valKi: [], hiba: [] } });
    folytat();
  }
  async function folytat() {
    if (futFolyik) return; futFolyik = true;
    try {
      while (true) {
        const { sfejFeladat: f } = await chrome.storage.local.get('sfejFeladat'); if (!f) return;
        const n = f.lepesek.length;
        if (f.i >= n) {
          const vege = `Kész ✓ – ${f.cim}: ${n} hét, ${f.db} mező kitöltve${f.idp ? `, ${f.idp} időpont beírva` : ''}${f.idfr ? `, ${f.idfr} állapot frissítve` : ''}${f.h321 ? `, ${f.h321} név a 3-2-1-be` : ''}${f.dupla ? `, ${f.dupla} duplikált 3-2-1 sor törölve` : ''}.`
            + (f.n321 && f.n321.length ? `\n3-2-1: a Sikerfüzetben nincs lista a(z) ${f.n321.join(', ')}. hétre (csak az elmentett és a folyó hét listája megy át).` : '')
            + (f.val.length ? `\nLezárva: ${f.val.join(', ')}. hét` : '') + (f.marLez && f.marLez.length ? `\nMár lezárva volt (vagy nem találtam a Hét lezárása gombot): ${f.marLez.join(', ')}. hét` : '') + (f.valKi.length ? `\nNem lezárva: ${f.valKi.join(', ')}. hét` : '')
            + (f.korr && f.korr.length ? `\n\nVan szám igazítva (a Journal magától hozzáadott, ezt levontam):\n${f.korr.join('\n')}` : '')
            + (f.extra && f.extra.length ? `\n\nA Journalban van, a Sikerfüzetben nincs (nézd át, szükség esetén töröld):\n${f.extra.join('\n')}` : '')
            + (adat && Array.isArray(adat.esem) ? '' : '\nIdőpontok: nem jöttek át a Sikerfüzetből (Google Naptár kapcsolat?).') + (f.hiba.length ? '\nNem sikerült: ' + f.hiba.join(', ') : '');
          await chrome.storage.local.remove('sfejFeladat');
          let nap = '';
          try { const { sfejNaplo = [] } = await chrome.storage.local.get('sfejNaplo'); if (sfejNaplo.length) nap = `\n\nIdőpontok:\n${sfejNaplo.slice(-60).join('\n')}`; await chrome.storage.local.remove('sfejNaplo'); } catch (_) {}
          try { await chrome.storage.local.set({ sfejUtolso: (vege + nap).slice(0, 6000) }); } catch (_) {}
          rajz(vege + nap, diagGomb()); diagKot(); panel.querySelector('[data-all]').style.cssText += ';max-height:60vh;overflow:auto;font-size:12px';
          return;
        }
        ell();
        const s = f.lepesek[f.i], hoUt = `/month/${s.ev}/${+s.ho}`, kw = s.kw;
        const fej = `${f.cim}\n${kw}. hét (${f.i + 1} / ${n})`;
        const stop = `<button data-stop style="${gomb};margin-top:8px;background:#fff;color:#0f2a52">Leállítás</button>`;
        const stopKot = () => { const b = panel.querySelector('[data-stop]'); if (b) b.onclick = async () => { allj = true; b.disabled = true; b.textContent = 'Leállítás…'; await chrome.storage.local.remove('sfejFeladat'); }; };
        rajz(fej, stop, false); stopKot();
        let ott = f.nav === kw;
        if (!ott) {
          // a hónap havi képlete (az „Egész hónap” futtatásnál), amikor a hónap oldalán állunk
          if (f.keplet && location.pathname === hoUt && !f.kepl.includes(hoUt) && await varjRa(() => kartya('Havi képlet'), 4000)) { honapKitolt(s.ev, s.ho); f.kepl.push(hoUt); await mentF(f); await var_(1500); }
          let link = await varjRa(() => hetLink(kw), 3000);
          if (!link && location.pathname !== hoUt && f.hoNav !== f.i) { f.hoNav = f.i; await mentF(f); location.href = hoUt; return; }
          if (!link) link = await varjRa(() => hetLink(kw), 6000);
          if (link) { f.nav = kw; f.fazis = ''; await mentF(f);
            const elotte = location.href; link.click(); await varjRa(() => location.href !== elotte, 4000); await var_(600); ott = true; }
        }
        let ok = false;
        if (ott && f.fazis !== 'val') {
          // a CÉL / VAN rész nem mindig az elsőként nyitott fülön van: ha nem látszik, a fülek közt megkeressük
          let cv = await varjRa(() => kartya('CÉL / VAN'), 4000);
          for (const fn of ['Heti tervezés', 'Áttekintés', 'Heti célok']) { if (cv) break; const fb = gombSzoveg(document, fn)[0] || felirat(document, fn)[0]; if (fb) { fb.click(); cv = await varjRa(() => kartya('CÉL / VAN'), 3000); } }
          if (cv) {
            await var_(500);
            const elotte = { db: f.db, idp: f.idp, h321: f.h321 };
            if (!(adat.esem && adat.esem.length) && !f.vartEsem) { f.vartEsem = 1; rajz(`${fej} – várakozás az időpontokra a Sikerfüzetből…`, stop, false); stopKot();
              await varjRa(() => adat && Array.isArray(adat.esem), 20000); }
            ell(); if (adat.esem && adat.esem.length) { rajz(`${fej} – időpontok`, stop, false); stopKot();
              try { const r = await idopontokKitolt(); f.idp += r.db; f.idfr += (r.fr || 0); if (r.extra && r.extra.length) (f.extra = f.extra || []).push(...r.extra.map(x => `${kw}. hét · ${x}`)); if (r.hiba.length) f.hiba.push(...r.hiba.map(x => `${kw}. hét: ${x}`)); } catch (x) { if (allj) throw x; f.hiba.push(`${kw}. hét időpontok: ${x.message}`); } }
            ell(); rajz(`${fej} – 3-2-1`, stop, false); stopKot();
            try { const r = await h321Kitolt(kw); if (r.nincs) (f.n321 = f.n321 || []).push(kw); f.h321 += r.db; f.dupla += (r.torolt || 0); if (r.hiba.length) f.hiba.push(...r.hiba.map(x => `${kw}. hét 3-2-1: ${x}`)); } catch (x) { if (allj) throw x; f.hiba.push(`${kw}. hét 3-2-1: ${x.message}`); }
            // a VAN számok a végén: a Journal az időpontokból újraszámolja őket, ezért az időpontok és a 3-2-1 UTÁN írjuk be
            ell(); rajz(`${fej} – Van számok`, stop, false); stopKot();
            if (!(await varjRa(() => kartya('CÉL / VAN'), 4000))) { for (const fn of ['Heti tervezés', 'Áttekintés', 'Heti célok']) { const fb = gombSzoveg(document, fn)[0] || felirat(document, fn)[0]; if (fb) { fb.click(); if (await varjRa(() => kartya('CÉL / VAN'), 3000)) break; } } }
            { const uzi = hetKitolt(kw), m = uzi.match(/(\d+) mező/); f.db += m ? +m[1] : 0; ok = !!m;
              const nm = uzi.match(/Nem találtam: (.*)/); if (nm) f.hiba.push(`${kw}. hét Van: ${nm[1]}`);
              await var_(3000);   // az Erfolgsjournal automatikus mentése / újraszámolása
              const korr = hetKitolt(kw, 'korr'); if (Array.isArray(korr) && korr.length) { await var_(3000); (f.korr = f.korr || []).push(...korr.map(x => `${kw}. hét ${x}`)); }
              const vissza = hetKitolt(kw, true); if (Array.isArray(vissza) && vissza.length) f.hiba.push(`${kw}. hét: a Journal felülírta a Van számot (${vissza.join(', ')}) – valószínűleg az időpontokból számolja`); }
            f.hetOssz = `${f.db - elotte.db} mező, ${f.idp - elotte.idp} időpont, ${f.h321 - elotte.h321} név a 3-2-1-be`;
            if (s.val) f.fazis = 'val';
            await mentF(f);
          }
        } else if (ott) ok = true;   // validálásra vár (az oldal közben újratöltődött)
        if (ott && s.val && f.fazis === 'val') {
          ok = true;
          // a lezárás kérdés nélkül történik (a Sikerfüzetben választott feladat része); ha nincs gomb, a hét már le van zárva
          ell(); rajz(`${fej} – Hét lezárása…`, stop, false); stopKot();
          const r = await hetValidal(); if (r.ok) f.val.push(kw); else (f.marLez = f.marLez || []).push(kw);
          f.fazis = '';
        }
        if (!ok) f.hiba.push(kw + '. hét');
        f.i++; f.nav = null; f.hoNav = null; f.fazis = ''; await mentF(f);
      }
    } catch (x) {
      if (x && x.message === STOP) { try { await chrome.storage.local.remove('sfejFeladat'); } catch (_) {} rajz('Leállítva. Ami eddig beíródott, az a Journalban marad.'); }
      else rajz('Hiba történt: ' + (x && x.message || x));
    } finally { futFolyik = false; }
  }
  // a választható futtatások lépései
  const hoLepesek = (ev, ho) => { const sor = (adat.sor && adat.sor.length ? adat.sor : [`${ev}-${+ho}`]);
    return sor.flatMap(k => { const h = adat.honapok && adat.honapok[k]; const [y, m] = k.split('-').map(Number); return h ? h.hetek.map(x => ({ ev: y, ho: m, kw: x.kw, val: !!x.lez })) : []; }); };
  const hetLepesek = () => (adat.het && Array.isArray(adat.het.lepesek)) ? adat.het.lepesek : [];

  // ---- az oldal felismerése (az Erfolgsjournal egyoldalas app: a cím váltásakor újra) ----
  let utolso = '', kesz = new Set(), bezart = '';
  async function vizsgal() {
    if (futFolyik) return;
    // belépőoldal → belépünk; utána (ha a kitöltés még vár) a kért hónapra lépünk
    const bm = belepoMezok(); if (bm) { await belepes(bm); return; }
    { const bl = belepLink(); if (bl && Date.now() - belepLinkIdo > 15000) { const { sfejBelep } = await chrome.storage.local.get('sfejBelep'); if (sfejBelep) { belepLinkIdo = Date.now(); await elemKatt(bl); return; } } }
    try { const { sfejAuto } = await chrome.storage.local.get('sfejAuto');
      if (sfejAuto && Date.now() - sfejAuto.ido < 30 * 60 * 1000 && location.pathname !== sfejAuto.ut && !/^\/(month|week)\//.test(location.pathname)) {
        const { sfejFeladat } = await chrome.storage.local.get('sfejFeladat');
        if (!sfejFeladat && !sfejAuto.at) { await chrome.storage.local.set({ sfejAuto: { ...sfejAuto, at: 1 } }); location.href = sfejAuto.ut; return; } } } catch (_) {}
    try { const { sfejFeladat: f } = await chrome.storage.local.get('sfejFeladat'); if (f) { if (!adat) adat = await adatKer(); if (adat && (kartya('CÉL / VAN') || kartya321('3-2-1 · Saját pénzem') || kartya('Havi képlet'))) { folytat(); return; } } } catch (_) {}
    const hoM = location.pathname.match(/month\/(\d{4})\/(\d{1,2})/);
    const kulcs = location.pathname;
    const havi = hoM && kartya('Havi képlet'), heti = !havi && (kartya('CÉL / VAN') || kartya321('3-2-1 · Saját pénzem'));
    if (!havi && !heti) { if (utolso !== kulcs) { utolso = kulcs; panel.remove(); } return; }
    if (bezart === kulcs || (utolso === kulcs && panel.isConnected)) return;
    utolso = kulcs;
    if (!adat) { rajz('Számok betöltése…'); adat = await adatKer(); }
    if (!adat) { rajz('Még nincs átvehető adat.\nNyisd meg Chrome-ban a Sikerfüzet Havi tervét (vagy nyomd meg ott a „Kitöltés az Erfolgsjournalban” gombot) – a számok onnan magától átjönnek.',
        `<button data-ujra style="${gomb};margin-top:8px;background:#fff;color:#0f2a52">Újrapróbálom</button>`);
      panel.querySelector('[data-ujra]').onclick = async () => { adat = await adatKer(); utolso = ''; vizsgal(); }; return; }
    if (havi) {
      // nem indul magától: a panelen választod ki, mit csináljon (a Sikerfüzet gombja csak ide nyitja)
      // a Sikerfüzetben már kiválasztott feladat (val | het | ho | havi): magától indul, nem kérdezünk újra
      let mod = '';
      try { const { sfejAuto } = await chrome.storage.local.get('sfejAuto'); if (sfejAuto && sfejAuto.ut === kulcs) { if (Date.now() - sfejAuto.ido < 30 * 60 * 1000) mod = sfejAuto.mod || ''; await chrome.storage.local.remove('sfejAuto'); } } catch (_) {}
      kesz.add('ho:' + kulcs);
      const hl = hetLepesek(), hol = hoLepesek(hoM[1], hoM[2]), hoDb = new Set(hol.map(x => `${x.ev}-${x.ho}`)).size;
      const hetSzo = hl.length ? hl.map(x => x.val ? `${x.kw}. hét lezárása (Van, időpontok, validálás)` : `${x.kw}. hét előkészítése (Cél, 3-2-1, időpontok)`).join('\n') : '';
      rajz('Mit vigyek át?' + idopontSzoveg(hoM[1], hoM[2]),
        (hl.length ? `<button data-heti style="${gomb};margin-top:8px;width:100%;background:#22c55e;color:#06260f;text-align:left">Heti átvitel<br><span style="font-weight:500;font-size:12px;white-space:pre-line">${hetSzo}</span></button>` : '')
        + (hol.length ? `<button data-honap style="${gomb};margin-top:6px;width:100%;background:${hl.length ? '#fff' : '#22c55e'};color:${hl.length ? '#0f2a52' : '#06260f'};text-align:left">${hoDb > 1 ? `${hoDb} hónap` : 'Egész hónap'} – minden kitöltése + validálás<br><span style="font-weight:500;font-size:12px">${hol.length} hét; a lezárt heteknél rákérdez a validálásra – lemaradás pótlására</span></button>` : '')
        + `<button data-ujra style="${gomb};margin-top:6px;width:100%;background:#fff;color:#0f2a52">Csak a havi célok és a képlet</button>`);
      panel.querySelector('[data-ujra]').onclick = () => { const r = honapKitolt(hoM[1], hoM[2]); panel.querySelector('[data-all]').textContent = r.uzi; };
      const hb = panel.querySelector('[data-honap]'); if (hb) hb.onclick = () => inditas(hoDb > 1 ? `${hoDb} hónap` : `${hoM[1]}. ${hoM[2]}. hónap`, hol, true);
      const wb = panel.querySelector('[data-heti]'); if (wb) wb.onclick = () => inditas('Heti átvitel', hl, false);
      if (mod === 'heti') { if (hl.length) inditas('Előző hét zárása / aktuális hét', hl, false); else rajz('Nincs kitöltendő hét.'); }
      else if (/^kw:\d+$/.test(mod)) { const kw = +mod.slice(3), l = hol.filter(x => x.kw === kw).slice(0, 1); if (l.length) inditas(`${kw}. hét`, l, false); else rajz(`A ${kw}. hét nincs a Sikerfüzettől kapott adatok között.`); }
      else if (mod === 'val') { const l = hl.filter(x => x.val); if (l.length) inditas('Előző hét validálása', l, false); else rajz('Nincs validálandó hét.'); }
      else if (mod === 'het') { const l = hl.filter(x => !x.val); if (l.length) inditas('Minden a hétre', l, false); else rajz('Nincs kitöltendő hét.'); }
      else if (mod === 'ho') inditas(hoDb > 1 ? `${hoDb} hónap` : `${hoM[1]}. ${hoM[2]}. hónap`, hol, true);
      else if (mod === 'havi') { const r = honapKitolt(hoM[1], hoM[2]); rajz('Havi terv átvitele\n' + r.uzi); }
    } else {
      // heti oldal: a hetet a felhasználó erősíti meg (nehogy rossz hétre kerüljön)
      rajz('Melyik hét számait írjam be (Cél és Van)?',
        `<div style="display:flex;gap:6px;margin-top:8px"><select data-het style="flex:1;border-radius:9px;border:0;padding:6px 8px;font:600 13px system-ui,sans-serif">${hetOpciok()}</select>
         <button data-kit style="${gomb};background:#22c55e;color:#06260f">Kitöltés</button></div>`, false);
      panel.querySelector('[data-kit]').onclick = () => { const kw = +panel.querySelector('[data-het]').value; panel.querySelector('[data-all]').textContent = hetKitolt(kw); };
      setTimeout(() => { if (panel.querySelector('[data-diag]')) return; doboz.insertAdjacentHTML('beforeend', diagGomb()); diagKot(); }, 0);
      { const b3 = document.createElement('button'); b3.style.cssText = gomb + ';margin-top:6px;width:100%;background:#fff;color:#0f2a52'; b3.textContent = '3-2-1 kitöltése a választott hétre';
        doboz.appendChild(b3); b3.onclick = async () => { allj = false; b3.disabled = true; b3.textContent = 'Beírás…'; const kw = +panel.querySelector('[data-het]').value; const r = await h321Kitolt(kw);
          b3.textContent = r.nincs ? `Erre a hétre nincs 3-2-1 lista a Sikerfüzetben${r.van && r.van.length ? ` – van: ${r.van.join(', ')}. hét` : ' (egyik hétre sem jött át lista – nyisd meg újra a Sikerfüzetből)'}` : `${r.db} név beírva ✓${r.torolt ? ` · ${r.torolt} duplikált sor törölve` : ''}${r.hiba.length ? ' · nem sikerült: ' + r.hiba.length : ''}`; if (r.hiba.length) b3.title = r.hiba.join('\n'); b3.disabled = false; }; }
      { const bv = document.createElement('button'); bv.style.cssText = gomb + ';margin-top:6px;width:100%;background:#fff;color:#0f2a52'; bv.textContent = 'Hét validálása (Hét lezárása)…';
        doboz.appendChild(bv); bv.onclick = async () => { const kw = +panel.querySelector('[data-het]').value; if (!confirm(`Validálod (lezárod) a ${kw}. hetet az Erfolgsjournalban? Előtte nézd át a számokat.`)) return;
          bv.disabled = true; bv.textContent = 'Validálás…'; const r = await hetValidal(); bv.textContent = r.ok ? 'Validálva ✓' : 'Nem sikerült: ' + r.uzi; bv.disabled = false; }; }
      if (adat.esem && adat.esem.length) { const b = document.createElement('button'); b.style.cssText = gomb + ';margin-top:6px;width:100%;background:#fff;color:#0f2a52'; b.textContent = 'Időpontok beírása erre a hétre';
        doboz.appendChild(b); b.onclick = async () => { allj = false; b.disabled = true; b.textContent = 'Beírás…'; const r = await idopontokKitolt();
          b.textContent = `${r.db} időpont beírva${r.fr ? `, ${r.fr} frissítve` : ''} ✓${r.hiba.length ? ' · nem sikerült: ' + r.hiba.length : ''}`; if (r.hiba.length) b.title = r.hiba.join('\n');
          const all = panel.querySelector('[data-all]'); all.textContent = (r.naplo || []).join('\n') || 'Nincs teendő ezen a héten.'; all.style.cssText += ';max-height:50vh;overflow:auto;font-size:12px'; }; }
    }
  }
  // ha a Sikerfüzet közben átadja (vagy frissíti) a számokat, magától újrarajzolunk – nem kell gombot nyomni
  try { chrome.storage.onChanged.addListener((v, hol) => { if (hol !== 'local') return; if (v.sfejAdat && v.sfejAdat.newValue) adat = v.sfejAdat.newValue; if (futFolyik) return;
    if (v.sfejAdat && v.sfejAdat.newValue) { adat = v.sfejAdat.newValue; utolso = ''; kesz.clear(); bezart = ''; vizsgal(); }
    else if (v.sfejAuto && v.sfejAuto.newValue) { utolso = ''; vizsgal(); } }); } catch (_) {}
  // az app tartalma késve rajzolódik ki, és lapváltáskor cserélődik – figyeljük
  setInterval(vizsgal, 1000); vizsgal();
})();
