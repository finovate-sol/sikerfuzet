// Sikerfüzet – Tervezet-készítő: KGFB / Casco kalkuláció a tanácsadó saját kalkulátorában (biztositasbazis.net).
// A forgalmit és a jogosítványt a böngészőben olvassuk be (szövegfelismerés, Tesseract – nem megy fel sehova),
// a tanácsadó átnézi / kiegészíti, a Sikerfüzet Chrome-bővítménye kitölti vele a kalkulátort, és az ajánlatokat
// visszaküldi ide – ebből lesz a tervezet KGFB-oldala. A képernyőképes feltöltés továbbra is megmarad.

// ---- a tanácsadó kalkulátor-linkje (Beállítások → Kapcsolatok): felhasználónként, a fiókjában is ----
window.sfKgfbLink = {
    kulcs(){ const u = window.sfCurrentUser && window.sfCurrentUser.uid; return 'sf_kgfb_link' + (u ? '_' + u : ''); },
    ervenyes: v => /^https:\/\/(www\.)?biztositasbazis\.net\/\S+$/i.test(String(v || '').trim()),
    olvas(){ try { return localStorage.getItem(this.kulcs()) || ''; } catch(_){ return ''; } },
    ment(v){
        v = String(v || '').trim();
        try { if(v) localStorage.setItem(this.kulcs(), v); else localStorage.removeItem(this.kulcs()); } catch(_){}
        if(typeof prvBetolt === 'function' && window.sfCurrentUser) prvBetolt('beall').then(b => { if(v) b.kgfbLink = v; else delete b.kgfbLink; prvMent('beall'); }).catch(() => {});
    }
};
setTimeout(function kgfbLinkFelho(){ if(typeof prvBetolt !== 'function' || !window.sfCurrentUser) return setTimeout(kgfbLinkFelho, 3000);
    prvBetolt('beall').then(b => { if(b && b.kgfbLink && !window.sfKgfbLink.olvas()) try { localStorage.setItem(window.sfKgfbLink.kulcs(), b.kgfbLink); } catch(_){} }).catch(() => {}); }, 4500);

// ---- állapot (csak ebben a böngészőlapban: sessionStorage – a személyes adatok nem kerülnek a szerverre) ----
const TV_KG_BIZT = ['Alfa', 'Allianz', 'Generali', 'Genertel', 'Groupama', 'K&H', 'Signal Iduna', 'Union', 'UNIQA', 'Wáberer', 'Egyéb'];
const TV_KG_BONUSZ = ['A0', ...Array.from({ length: 10 }, (_, i) => 'B' + (i + 1)), 'M1', 'M2', 'M3', 'M4'];
// [kulcs, felirat, fajta (t: szöveg, d: dátum, n: szám, s: választó, in: igen/nem), opciók | alapérték, szakasz, honnan]
const TV_KG_MEZOK = [
    ['rendszam', 'Rendszám', 't', '', 'j', 'F'], ['gyartmany', 'Gyártmány (D.1)', 't', '', 'j', 'F'], ['tipus', 'Típus (D.3)', 't', '', 'j', 'F'],
    ['alvaz', 'Alvázszám (E)', 't', '', 'j', 'F'], ['forgalomba', 'Első forgalomba helyezés (B)', 'd', '', 'j', 'F'], ['gyartasiEv', 'Gyártási év', 'n', '', 'j', 'F'],
    ['henger', 'Hengerűrtartalom, cm³ (P.1)', 'n', '', 'j', 'F'], ['kw', 'Teljesítmény, kW (P.2)', 'n', '', 'j', 'F'],
    ['uzemanyag', 'Üzemanyag (P.3)', 's', ['', 'Benzin', 'Dízel', 'Elektromos', 'Hibrid', 'LPG / CNG'], 'j', 'F'],
    ['sajattomeg', 'Saját tömeg, kg (G)', 'n', '', 'j', 'F'], ['ossztomeg', 'Össztömeg, kg (F.1)', 'n', '', 'j', 'F'], ['ulesek', 'Ülések száma (S.1)', 'n', '', 'j', 'F'],
    ['fajta', 'Jármű fajta', 's', ['Személygépkocsi', 'Motorkerékpár', 'Tehergépkocsi', 'Egyéb'], 'j'],
    ['nev', 'Üzembentartó neve', 't', '', 'u', 'FJ'], ['szulDatum', 'Születési dátum', 'd', '', 'u', 'J'], ['jogsiDatum', 'Jogosítvány (B kat.) kelte', 'd', '', 'u', 'J'],
    ['irsz', 'Irányítószám', 't', '', 'u', 'F'], ['telepules', 'Település', 't', '', 'u', 'F'], ['utca', 'Utca, házszám', 't', '', 'u', 'F'],
    ['tel', 'Telefonszám', 't', '', 'u'], ['email', 'E-mail', 't', '', 'u'],
    ['termek', 'Mit kalkuláljunk?', 's', ['KGFB', 'KGFB + CASCO', 'CASCO'], 'sz'],
    ['ok', 'A szerződés oka', 's', ['Évfordulós átkötés', 'Tulajdonosváltás', 'Új forgalomba helyezés'], 'sz'],
    ['evfordDatum', 'Évforduló (a mostani KGFB-é)', 'd', '', 'sz'], ['kezdet', 'Kockázatviselés kezdete', 'd', '', 'sz'], ['tulajdonszerzes', 'Tulajdonszerzés dátuma', 'd', '', 'sz'],
    ['aktBizt', 'Jelenlegi KGFB biztosító', 's', ['', ...TV_KG_BIZT], 'sz'], ['kotveny', 'Jelenlegi kötvényszám', 't', '', 'sz'], ['aktKezdet', 'Jelenlegi KGFB kezdete', 'd', '', 'sz'],
    ['bonusz', 'Bónusz besorolás (most)', 's', ['', ...TV_KG_BONUSZ], 'sz'], ['belepes', 'Belépési nyilatkozat', 's', ['Nem új belépő', 'Új belépő', 'Párhuzamos szerződés'], 'sz'],
    ['futas', 'Éves futás belföldön, km', 'n', '10000', 'h'], ['futasKul', 'Éves futás külföldön, km', 'n', '0', 'h'],
    ['hasznalat', 'Használat módja', 's', ['Saját használat', 'Általános'], 'h'], ['vezetok', 'Vezetők száma', 'n', '1', 'h'], ['legfiatalabbEv', 'Legfiatalabb vezető születési éve', 'n', '', 'h'],
    ['munkahely', 'Munkahelyre közlekedik vele?', 'in', 'Igen', 'h'], ['futar', 'Futártevékenység?', 'in', 'Nem', 'h'], ['muszaki', 'Műszaki vizsga 180 napon belül?', 'in', 'Nem', 'h'],
    ['finanszirozott', 'Finanszírozott (hitel / lízing)?', 'in', 'Nem', 'h'], ['uzTulaj', 'Az üzembentartó a tulajdonos?', 'in', 'Igen', 'h'],
    ['uzembentarto', 'Üzembentartó', 's', ['Magánszemély', 'Cég'], 'h'], ['lakasbizt', 'Van lakásbiztosítása?', 'in', 'Nem', 'h'], ['cascoBizt', 'Casco-ja (melyik biztosítónál)', 's', ['Nincs', ...TV_KG_BIZT], 'h'],
    ['fuvar', 'Nemzetközi fuvarozási engedély?', 'in', 'Nem', 'h'], ['tovabbi', 'További gépjárművek száma', 'n', '0', 'h'], ['kilenc', 'Az elmúlt 1 évben 9 hónap KGFB?', 'in', 'Igen', 'h'],
    ['dijnemfiz', 'Díjnemfizetéses megszűnés?', 'in', 'Nem', 'h'], ['kar', 'Okozott kárt (az elmúlt években)?', 'in', 'Nem', 'h']
];
const TV_KG_SZAK = [['j', '🚗 Jármű – a forgalmiból'], ['u', '👤 Üzembentartó – a forgalmiból és a jogosítványból'], ['sz', '📄 Szerződés'], ['h', '⚙ Használat, előzmények (alapértékek – csak ha eltér)']];
const tvKgUres = () => { const a = {}; TV_KG_MEZOK.forEach(([k, , f, o]) => { a[k] = f === 's' ? (Array.isArray(o) ? o[0] : '') : (typeof o === 'string' ? o : ''); }); return a; };
let tvKgfb = (() => { try { const v = JSON.parse(sessionStorage.getItem('sf_tv_kgfb') || 'null'); if(v && v.adat) return Object.assign({ eredmeny: null, ajanlott: '', ocr: {} }, v, { adat: Object.assign(tvKgUres(), v.adat) }); } catch(_){} return { adat: tvKgUres(), eredmeny: null, ajanlott: '', azon: '', ocr: {} }; })();
const tvKgMent = () => { try { sessionStorage.setItem('sf_tv_kgfb', JSON.stringify(tvKgfb)); } catch(_){} };
const tvKgfbVan = () => !!(tvKgfb.eredmeny && tvKgfb.eredmeny.ajanlatok && tvKgfb.eredmeny.ajanlatok.length);

// ---- szövegfelismerés: forgalmi és jogosítvány ----
async function tvKgKep(file){   // kép → nagyított, szürkeárnyalatos, kontrasztos vászon (a sötét fotón is jobban olvas)
    const url = URL.createObjectURL(file);
    try {
        const im = await new Promise((ok, hiba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => hiba(new Error('A kép nem nyitható meg (HEIC? – mentsd JPG-be).')); i.src = url; });
        const k = Math.min(2.2, 2400 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        const c = cv.getContext('2d'); c.drawImage(im, 0, 0, cv.width, cv.height);
        const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data; let min = 255, max = 0;
        for(let i = 0; i < p.length; i += 4){ const g = p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114; p[i] = g; if(g < min) min = g; if(g > max) max = g; }
        const sk = 255 / Math.max(40, max - min);
        for(let i = 0; i < p.length; i += 4){ const g = Math.max(0, Math.min(255, (p[i] - min) * sk)); p[i] = p[i + 1] = p[i + 2] = g; }
        c.putImageData(d, 0, 0); return cv;
    } finally { URL.revokeObjectURL(url); }
}
const tvKgDatum = s => { let m = /(19\d\d|20\d\d)\s*[.\-\/ ]\s*(\d{1,2})\s*[.\-\/ ]\s*(\d{1,2})/.exec(s); if(m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = /\b(\d{1,2})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(19\d\d|20\d\d)/.exec(s); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const tvKgDatumok = s => { const l = [], re = /(19\d\d|20\d\d)\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})|\b(\d{1,2})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(19\d\d|20\d\d)/g; let m;
    while((m = re.exec(s))){ const d = m[1] ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : `${m[6]}-${m[5].padStart(2, '0')}-${m[4].padStart(2, '0')}`; if(+d.slice(5, 7) <= 12 && +d.slice(8) <= 31) l.push(d); } return l; };
const tvKgNagy = s => String(s || '').trim().toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (x, a, b) => a + b.toUpperCase());
function tvKgForgalmi(t){
    const o = {}, L = t.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const kod = re => { for(const l of L){ const m = re.exec(l); if(m && m[1] && m[1].trim()) return m[1].trim(); } return ''; };
    const sz = s => { const m = /(\d[\d .]*)/.exec(s || ''); return m ? m[1].replace(/[ .]/g, '') : ''; };
    let m = /\b([A-Z]{2})\s?([A-Z]{2})\s?[-–]?\s?(\d{3})\b/.exec(t); const r3 = /\b([A-Z]{3})\s?[-–]\s?(\d{3})\b/.exec(t) || /\b([A-Z]{3})\s?(\d{3})\b/.exec(t);
    if(r3) o.rendszam = `${r3[1]}-${r3[2]}`; else if(m) o.rendszam = `${m[1]} ${m[2]}-${m[3]}`;
    const vin = (t.toUpperCase().replace(/[^A-Z0-9\n ]/g, ' ').match(/\b[A-Z0-9]{17}\b/g) || []).map(v => v.replace(/[OQ]/g, '0').replace(/I/g, '1')).find(v => /\d/.test(v) && /[A-Z]/.test(v));
    if(vin) o.alvaz = vin;
    o.gyartmany = kod(/^\W*D\s?\.?\s?1\b[\s.:]*([A-ZÁÉÍÓÖŐÚÜŰ][\wÁÉÍÓÖŐÚÜŰáéíóöőúüű\- ]{1,30})/i);
    o.tipus = kod(/^\W*D\s?\.?\s?3\b[\s.:]*(\S[^\n]{0,30})/i) || kod(/^\W*D\s?\.?\s?2\b[\s.:]*(\S[^\n]{0,30})/i);
    o.henger = sz(kod(/^\W*P\s?\.?\s?1\b[\s.:]*(\d[\d .]{1,6})/i));
    o.kw = sz(kod(/^\W*P\s?\.?\s?2\b[\s.:]*(\d{1,3})/i));
    const ua = (kod(/^\W*P\s?\.?\s?3\b[\s.:]*(\S+)/i) + ' ' + t).toLowerCase();
    o.uzemanyag = /benzin/.test(ua) ? 'Benzin' : /d[ií]zel|g[aá]zolaj/.test(ua) ? 'Dízel' : /elektrom/.test(ua) ? 'Elektromos' : /hibrid/.test(ua) ? 'Hibrid' : /lpg|cng|f[oö]ldg[aá]z/.test(ua) ? 'LPG / CNG' : '';
    o.sajattomeg = sz(kod(/^\W*G\b[\s.:]*(\d[\d .]{2,6})/)); o.ossztomeg = sz(kod(/^\W*F\s?\.?\s?1\b[\s.:]*(\d[\d .]{2,6})/i)); o.ulesek = sz(kod(/^\W*S\s?\.?\s?1\b[\s.:]*(\d{1,2})\b/i));
    m = /gy[aá]rt[aá]si\s*[eé]v\D{0,12}((?:19|20)\d\d)/i.exec(t); if(m) o.gyartasiEv = m[1];
    const b = kod(/^\W*B\b[\s.:]*(.{6,30})/); o.forgalomba = tvKgDatum(b);
    if(!o.forgalomba){ const d = tvKgDatumok(t).sort(); if(d.length) o.forgalomba = d[0]; }
    const nev = kod(/^\W*C\s?\.?\s?1\s?\.?\s?[12]?\b[\s.:]*([A-ZÁÉÍÓÖŐÚÜŰ][A-ZÁÉÍÓÖŐÚÜŰa-záéíóöőúüű.\- ]{4,40})/) || kod(/^\W*C\s?\.?\s?4\b[\s.:]*([A-ZÁÉÍÓÖŐÚÜŰ][A-ZÁÉÍÓÖŐÚÜŰa-záéíóöőúüű.\- ]{4,40})/);
    if(nev && !/tulajdonos|üzemben/i.test(nev)) o.nev = tvKgNagy(nev);
    m = /\b([1-9]\d{3})\s*,?\s+([A-ZÁÉÍÓÖŐÚÜŰ][A-Za-zÁÉÍÓÖŐÚÜŰáéíóöőúüű\-]{2,}(?:\s[A-ZÁÉÍÓÖŐÚÜŰ][a-záéíóöőúüű\-]+)?)[,\s]+([^\n]{3,40})/.exec(t);
    if(m && !/^(19|20)\d\d$/.test(m[1])){ o.irsz = m[1]; o.telepules = tvKgNagy(m[2]); if(/\d/.test(m[3])) o.utca = m[3].replace(/\s+/g, ' ').trim(); }
    return o;
}
function tvKgJogsi(t){
    const o = {}, L = t.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const kod = re => { for(const l of L){ const m = re.exec(l); if(m && m[1] && m[1].trim()) return m[1].trim(); } return ''; };
    const v = kod(/^\W*1\s?\.\s*([A-ZÁÉÍÓÖŐÚÜŰ][A-ZÁÉÍÓÖŐÚÜŰ\- ]{1,30})$/), k = kod(/^\W*2\s?\.\s*([A-ZÁÉÍÓÖŐÚÜŰ][A-ZÁÉÍÓÖŐÚÜŰa-záéíóöőúüű\- ]{1,40})$/);
    if(v && k) o.nev = tvKgNagy(v + ' ' + k);
    o.szulDatum = tvKgDatum(kod(/^\W*3\s?\.\s*(.{8,40})/));
    // hátoldal: a B kategória sora (az első dátum a kategória megszerzése)
    const bs = L.find(l => /^\W*B\b(?!\s*E\b)/.test(l) && tvKgDatumok(l).length) || L.find(l => /\bB\b/.test(l) && tvKgDatumok(l).length);
    if(bs) o.jogsiDatum = tvKgDatumok(bs).sort()[0];
    const ma = new Date().getFullYear(), d = tvKgDatumok(t).sort();
    if(!o.szulDatum){ const sz = d.find(x => +x.slice(0, 4) < ma - 16); if(sz && sz !== o.jogsiDatum) o.szulDatum = sz; }
    return o;
}
let tvKgOcrFut = '';
async function tvKgOlvas(fajta, files){
    files = [...(files || [])].filter(f => /^image\//.test(f.type || '') || /\.(jpe?g|png|webp)$/i.test(f.name || ''));
    if(!files.length){ tvKgOcrFut = 'Képet válassz (JPG / PNG – fotó vagy szkennelt kép).'; tvKgRajzol(); return; }
    const nev = fajta === 'f' ? 'forgalmi' : 'jogosítvány';
    try {
        tvKgOcrFut = `A ${nev} beolvasása… (a szövegfelismerő betöltése)`; tvKgRajzol();
        const T = await regOcrJs(); let szov = '';
        for(const [i, f] of files.entries()){
            const cv = await tvKgKep(f);
            const { data } = await T.recognize(cv, 'hun', { logger: m => { if(m && m.status === 'recognizing text'){ tvKgOcrFut = `A ${nev} beolvasása${files.length > 1 ? ` (${i + 1}/${files.length})` : ''}… ${Math.round((m.progress || 0) * 100)}%`; tvKgAllapot(); } } });
            szov += '\n' + (data.text || '');
        }
        const o = fajta === 'f' ? tvKgForgalmi(szov) : tvKgJogsi(szov);
        let db = 0; const a = tvKgfb.adat;
        for(const k in o){ if(o[k] && !String(a[k] || '').trim()){ a[k] = o[k]; tvKgfb.ocr[k] = 1; db++; } }
        if(!a.legfiatalabbEv && a.szulDatum) a.legfiatalabbEv = a.szulDatum.slice(0, 4);
        tvKgOcrFut = db ? `A ${nev}ről ${db} mezőt töltöttem ki (sárgával jelölve) – ellenőrizd őket!` : `A ${nev}ről nem tudtam adatot kiolvasni – élesebb, egyenesebb, világosabb fotóval próbáld, vagy írd be kézzel.`;
        tvKgMent();
    } catch(e){ tvKgOcrFut = `A ${nev} beolvasása nem sikerült: ${e && e.message || e}`; }
    tvKgRajzol();
}

// ---- az adatlap (felugró ablak) ----
const tvKgDatumKi = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${m[1]}.${m[2]}.${m[3]}.` : v; };
function tvKgMezo([k, cim, f, o]){
    const v = tvKgfb.adat[k] == null ? '' : tvKgfb.adat[k], jel = tvKgfb.ocr[k] ? ' ocr' : '', e = typeof esc === 'function' ? esc : (x => x);
    if(f === 's') return `<label class="kg-m${jel}">${cim}<select data-kgm="${k}">${o.map(x => `<option value="${e(x)}"${x === v ? ' selected' : ''}>${x ? e(x) : '–'}</option>`).join('')}</select></label>`;
    if(f === 'in') return `<label class="kg-m kg-in${jel}">${cim}<span class="kg-in-g">${['Igen', 'Nem'].map(x => `<button type="button" data-kgin="${k}|${x}" class="${v === x ? 'on' : ''}">${x}</button>`).join('')}</span></label>`;
    return `<label class="kg-m${jel}">${cim}<input data-kgm="${k}" type="${f === 'd' ? 'date' : 'text'}"${f === 'n' ? ' inputmode="numeric"' : ''} value="${e(String(v))}"></label>`;
}
function tvKgEredmenyHtml(){
    const r = tvKgfb.eredmeny; if(!tvKgfbVan()) return '';
    const aj = tvKgAjanlott(), e = esc;
    return `<div class="kg-er"><div class="kg-er-f"><b>✓ ${r.ajanlatok.length} ajánlat a kalkulátorból</b><small>${new Date(r.ido).toLocaleString('hu-HU')}${r.indexDij ? ` · indexdíj: ${tvFt(r.indexDij)} Ft${r.jelenlegi ? ' (' + e(r.jelenlegi) + ')' : ''}` : ''}${r.bonusz ? ` · bónusz évforduló után: ${e(r.bonusz)}` : ''}</small></div>
        <div class="kg-er-l">${r.ajanlatok.map((a, i) => `<label class="kg-er-s${a === aj ? ' on' : ''}"><input type="radio" name="kgaj" data-kgaj="${i}"${a === aj ? ' checked' : ''}><span>${e(a.biztosito || '?')}</span><b>${tvFt(a.dij)} Ft/év</b></label>`).join('')}</div>
        <small class="kg-er-m">Az ajánlottat jelöld ki – a tervezetben kiemelve jelenik meg (alapból a legolcsóbb).</small></div>`;
}
function tvKgAllapot(){ const s = document.querySelector('.kg-modal .kg-all'); if(s) s.textContent = tvKgOcrFut; }
function tvKgRajzol(){
    const m = document.querySelector('.kg-modal'); if(!m) return;
    const link = window.sfKgfbLink.olvas(), bov = typeof ejBovVerzio === 'function' ? ejBovVerzio() : '', regi = bov && typeof ejVerzioRegi === 'function' && ejVerzioRegi(bov);
    m.querySelector('.modal-body').innerHTML = `
        <div class="kg-fel">
            <label class="kg-up"><span>🪪</span><i><b>Forgalmi engedély</b><small>fotó, mindkét oldal mehet</small></i><input type="file" accept="image/*" multiple hidden data-kgfel="f"></label>
            <label class="kg-up"><span>🚘</span><i><b>Jogosítvány</b><small>elő- és hátoldal</small></i><input type="file" accept="image/*" multiple hidden data-kgfel="j"></label>
            <p class="kg-all" role="status">${esc(tvKgOcrFut || 'A képeket ebben a böngészőben olvasom be – nem kerülnek fel sehova. A felismert adatokat mindig nézd át.')}</p>
        </div>
        ${TV_KG_SZAK.map(([sz, cim]) => `<div class="kg-sz"><h4>${cim}</h4><div class="kg-r">${TV_KG_MEZOK.filter(x => x[4] === sz).map(tvKgMezo).join('')}</div></div>`).join('')}
        ${tvKgEredmenyHtml()}
        ${!link ? `<div class="kg-fig"><b>Add meg a kalkulátor-linkedet</b> (biztositasbazis.net) – a Beállítások → Kapcsolatok részben is megváltoztathatod.<div class="kg-link"><input type="url" id="kgLink" placeholder="https://biztositasbazis.net/ovb-kgfb-casco/start?name=…"><button type="button" class="btn" data-kglinkment>Mentés</button></div></div>` : ''}
        ${!bov || regi ? `<div class="kg-fig">${!bov ? 'Nem látom a <b>Sikerfüzet Chrome-bővítményt</b> ezen a lapon.' : `A bővítményed régi (<b>${esc(bov)}</b>) – a KGFB-kitöltéshez a <b>${esc(EJ_BOV_KELL)}</b> kell.`} <button type="button" class="btn" data-kgbov>Letöltés és telepítés</button><small>Telepítés / frissítés után töltsd újra ezt a lapot (F5) – a beírt adatok megmaradnak.</small></div>` : ''}`;
    m.querySelector('[data-kgindit]').disabled = !link;
}
function tvKgfbModal(){
    document.querySelectorAll('.kg-ov').forEach(x => x.remove());
    const ov = document.createElement('div'); ov.className = 'modal-overlay kg-ov';
    ov.innerHTML = `<div class="modal na-modal kg-modal" role="dialog" aria-modal="true" aria-label="KGFB kalkuláció">
        <div class="modal-head">🚗 KGFB / Casco kalkuláció <small>a saját kalkulátorodban, a bővítménnyel</small></div>
        <div class="modal-body"></div>
        <div class="modal-foot"><button type="button" class="btn" data-kgtorol title="Minden mező és az eredmény törlése">Új ügyfél / törlés</button><span style="flex:1"></span>
            <button type="button" class="btn" data-kgzar>Bezárás</button><button type="button" class="btn primary" data-kgindit>Kalkuláció indítása ›</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-kgzar]')){ ov.remove(); if(typeof renderTervezet === 'function') renderTervezet(); } });
    tvKgRajzol();
    // a bővítménynek szólunk: ha van függő eredmény, most adja át
    try { window.postMessage({ sfkgfbKer: 1 }, location.origin); } catch(_){}
}
function tvKgAjanlott(){ const r = tvKgfb.eredmeny; if(!tvKgfbVan()) return null; return r.ajanlatok[+tvKgfb.ajanlott] || r.ajanlatok[0]; }
// az adatcsomag a bővítménynek (a kalkulátor mezőinek nyelvén)
function tvKgCsomag(){
    const a = { ...tvKgfb.adat }, o = { azon: tvKgfb.azon };
    TV_KG_MEZOK.forEach(([k, , f]) => { const v = String(a[k] == null ? '' : a[k]).trim(); if(v) o[k] = f === 'd' ? tvKgDatumKi(v) : v; });
    o.termek = a.termek === 'KGFB + CASCO' ? ['KGFB', 'CASCO'] : [a.termek || 'KGFB'];
    o.evford = /^évfordulós/i.test(a.ok || '') ? 'Igen' : 'Nem';
    if(!o.legfiatalabbEv && a.szulDatum) o.legfiatalabbEv = a.szulDatum.slice(0, 4);
    if(a.nev){ const n = a.nev.trim().split(/\s+/); o.vezeteknev = n[0]; o.keresztnev = n.slice(1).join(' '); }
    if(a.utca){ const m = /^(.*?)\s+(\d+\S*.*)$/.exec(a.utca); if(m){ o.utca = m[1]; o.hazszam = m[2]; } }
    if(o.ok === 'Évfordulós átkötés' && !o.elozmenyEvford && o.evfordDatum) o.elozmenyEvford = o.evfordDatum;
    if(o.aktBizt === 'Egyéb') delete o.aktBizt;
    if(o.cascoBizt === 'Egyéb') delete o.cascoBizt;
    return o;
}
function tvKgIndit(){
    const link = window.sfKgfbLink.olvas(); if(!link){ tvKgOcrFut = 'Előbb add meg a kalkulátor-linkedet.'; tvKgRajzol(); return; }
    const a = tvKgfb.adat, hiany = [['rendszam', 'rendszám'], ['nev', 'név'], ['szulDatum', 'születési dátum']].filter(([k]) => !String(a[k] || '').trim()).map(x => x[1]);
    if(hiany.length && !confirm(`Hiányzik: ${hiany.join(', ')}. Így is indítod? (A kalkulátorban kézzel is beírhatod.)`)) return;
    tvKgfb.azon = 'k' + Date.now().toString(36); tvKgMent();
    const bov = typeof ejBovVerzio === 'function' ? ejBovVerzio() : '';
    if(bov) try { window.postMessage({ sfkgfbInd: tvKgCsomag() }, location.origin); } catch(_){}
    const w = window.open(link, '_blank', 'noopener');
    tvKgOcrFut = bov ? 'Megnyitottam a kalkulátort – a bővítmény kitölti (a nyilatkozatokat neked kell elfogadnod). Az eredmény magától visszajön ide.' : 'Megnyitottam a kalkulátort, de bővítmény nélkül kézzel kell kitöltened.';
    if(!w) tvKgOcrFut = 'A böngésző letiltotta az új lapot – engedélyezd a felugró ablakokat a Sikerfüzetnek.';
    tvKgRajzol();
}
function tvKgBovLetolt(){
    const a = document.createElement('a'); a.href = 'bovitmeny/sikerfuzet-ej.zip?v=' + EJ_BOV_KELL; a.download = typeof ejZipNev === 'function' ? ejZipNev() : 'sikerfuzet-bovitmeny.zip';
    document.body.appendChild(a); a.click(); a.remove();
    tvKgOcrFut = 'Letöltöttem. Csomagold ki (frissítésnél ugyanabba a mappába), chrome://extensions → Fejlesztői mód → Kicsomagolt bővítmény betöltése (frissítésnél ↻), majd töltsd újra ezt a lapot.';
    tvKgRajzol();
}
document.addEventListener('click', e => {
    if(e.target.closest('[data-tvkgfbx]')){ e.preventDefault(); e.stopPropagation(); tvKgfb.eredmeny = null; tvKgMent(); if(!tvKepek.kgfb.length) tvAlap.opc.kgfb = false; renderTervezet(); return; }
    if(e.target.closest('[data-tvkgfb]')){ e.preventDefault(); tvKgfbModal(); return; }
    if(!e.target.closest('.kg-modal')) return;
    const b = e.target.closest('[data-kgin]'); if(b){ const [k, v] = b.dataset.kgin.split('|'); tvKgfb.adat[k] = v; delete tvKgfb.ocr[k]; tvKgMent(); b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
    if(e.target.closest('[data-kgindit]')){ tvKgIndit(); return; }
    if(e.target.closest('[data-kgbov]')){ tvKgBovLetolt(); return; }
    if(e.target.closest('[data-kglinkment]')){ const v = (document.getElementById('kgLink').value || '').trim();
        if(!window.sfKgfbLink.ervenyes(v)){ tvKgOcrFut = 'Ez nem egy biztositasbazis.net-es link.'; tvKgRajzol(); return; } window.sfKgfbLink.ment(v); tvKgOcrFut = 'A link mentve ✓'; tvKgRajzol(); return; }
    if(e.target.closest('[data-kgtorol]')){ if(!confirm('Törlöd az összes beírt adatot és a kalkuláció eredményét?')) return; tvKgfb = { adat: tvKgUres(), eredmeny: null, ajanlott: '', azon: '', ocr: {} }; tvKgOcrFut = ''; tvKgMent(); tvKgRajzol(); }
});
document.addEventListener('change', e => {
    if(!e.target.closest || !e.target.closest('.kg-modal')) return;
    const f = e.target.dataset.kgfel; if(f){ tvKgOlvas(f, e.target.files); e.target.value = ''; return; }
    const k = e.target.dataset.kgm; if(k){ tvKgfb.adat[k] = e.target.value; delete tvKgfb.ocr[k]; const l = e.target.closest('.kg-m'); if(l) l.classList.remove('ocr');
        if(k === 'szulDatum' && !tvKgfb.adat.legfiatalabbEv && e.target.value){ tvKgfb.adat.legfiatalabbEv = e.target.value.slice(0, 4); const x = document.querySelector('[data-kgm="legfiatalabbEv"]'); if(x) x.value = tvKgfb.adat.legfiatalabbEv; }
        tvKgMent(); return; }
    if(e.target.dataset.kgaj != null){ tvKgfb.ajanlott = e.target.dataset.kgaj; tvKgMent(); tvKgRajzol(); }
});
// az eredmény a bővítménytől (a jelzo.js adja át a kalkulátor lapjáról)
window.addEventListener('message', e => {
    if(e.source !== window || !e.data || !e.data.sfkgfbEredmeny) return;
    const r = e.data.sfkgfbEredmeny; if(!r || !Array.isArray(r.ajanlatok) || !r.ajanlatok.length) return;
    if(r.azon && tvKgfb.azon && r.azon !== tvKgfb.azon) return;            // egy másik ügyfél kalkulációja (másik lapon indítva)
    if(!(r.azon && r.azon === tvKgfb.azon) && Date.now() - (r.ido || 0) > 3 * 60 * 60 * 1000) return;
    const ujra = tvKgfb.eredmeny && tvKgfb.eredmeny.ido === r.ido;
    try { window.postMessage({ sfkgfbAtvett: r.ido }, location.origin); } catch(_){}
    if(ujra) return;
    tvKgfb.eredmeny = r; tvKgfb.ajanlott = ''; tvKgMent();
    if(typeof tvAlap === 'object' && tvAlap.opc){ tvAlap.opc.kgfb = true; if(typeof tvMent === 'function') tvMent(); }
    if(typeof sfToast === 'function') sfToast(`KGFB: ${r.ajanlatok.length} ajánlat megérkezett a kalkulátorból ✓`);
    if(document.querySelector('.kg-modal')) tvKgRajzol();
    else if(typeof renderTervezet === 'function' && document.getElementById('tvDrop')) renderTervezet();
});

// ---- csempe az 1. lépésben ----
function tvKgfbCsempe(){
    const r = tvKgfb.eredmeny, aj = tvKgAjanlott();
    return (tvKgfbVan() ? `<div class="tvc-cs tvc-szb" data-tvkgfb role="button" tabindex="0"><button type="button" class="tvc-x" data-tvkgfbx title="Eltávolítás">×</button><span class="tv-szb-ik">KGFB</span><small>KGFB kalkuláció · ${r.ajanlatok.length} ajánlat</small><b>${esc(tvKgfb.adat.rendszam || tvKgfb.adat.gyartmany || 'Jármű')}</b><span>${aj ? `${esc(aj.biztosito)} · ${tvFt(aj.dij)} Ft/év` : ''}</span></div>` : '')
        + `<button type="button" class="tvc-cs tvc-uj szb" data-tvkgfb><span class="tvc-ik o">🧮</span><b>KGFB kalkuláció</b><small>forgalmi + jogosítvány → a kalkulátorod (bővítmény)</small></button>`;
}

// ---- a tervezet KGFB-oldala ----
function tvKgfbLap(lab){
    const r = tvKgfb.eredmeny; if(!tvKgfbVan()) return '';
    const l = r.ajanlatok.slice(0, 10), aj = tvKgAjanlott(), min = Math.min(...l.map(a => a.dij)), a = tvKgfb.adat;
    const logo = x => x.logo ? `<span class="kg-logo" style="background-image:url('${x.logo}')"></span>` : '';
    const nb = n => tvFt(n).replace(/ /g, '&nbsp;');
    const jarmu = [a.rendszam, [a.gyartmany, a.tipus].filter(Boolean).join(' '), a.gyartasiEv || (a.forgalomba || '').slice(0, 4)].filter(Boolean).map(esc).join(' · ');
    const megt = r.indexDij && aj ? r.indexDij - aj.dij : null;
    return `<div class="tvp kg">${tvFej('EGYÉB TERMÉKEK – KGFB', 'Kötelező gépjármű-felelősségbiztosítás')}
        <div class="szov"><p>${TV_KEP_SZOV.kgfb}</p></div>
        ${jarmu || r.bonusz ? `<div class="kg-j">${jarmu ? `<span>🚗 ${jarmu}</span>` : ''}${r.bonusz ? `<span>Bónusz az évforduló után: <b>${esc(r.bonusz)}</b></span>` : ''}</div>` : ''}
        <div class="kg-kk">
            ${r.indexDij ? `<div class="kg-k"><small>JELENLEGI DÍJ (INDEXDÍJ)</small>${r.jelenlegiLogo ? `<span class="kg-logo" style="background-image:url('${r.jelenlegiLogo}')"></span>` : `<b class="kg-bn">${esc(r.jelenlegi || '')}</b>`}<div class="big">${nb(r.indexDij)}&nbsp;Ft</div><em>évente</em></div>` : ''}
            ${aj ? `<div class="kg-k aj"><span class="bb">AJÁNLOTT</span><small>${aj.dij === min ? 'A LEGKEDVEZŐBB AJÁNLAT' : 'AJÁNLATUNK'}</small>${aj.logo ? logo(aj) : `<b class="kg-bn">${esc(aj.biztosito)}</b>`}<div class="big">${nb(aj.dij)}&nbsp;Ft</div><em>évente · havonta kb. ${nb(aj.dij / 12)} Ft</em></div>` : ''}
            ${megt > 0 ? `<div class="kg-k mg"><small>MEGTAKARÍTÁS</small><div class="big">${nb(megt)}&nbsp;Ft</div><em>évente (${Math.round(megt / r.indexDij * 100)}%)</em></div>` : ''}
        </div>
        <table class="kg-t"><thead><tr><th></th><th>Biztosító</th><th>Éves díj</th><th>Havonta kb.</th><th>${r.indexDij ? 'A mostanihoz képest' : 'A legolcsóbbhoz képest'}</th></tr></thead><tbody>
        ${l.map((x, i) => { const d = r.indexDij ? x.dij - r.indexDij : x.dij - min;
            return `<tr${x === aj ? ' class="aj"' : ''}><td>${i + 1}.</td><td>${x.logo ? `<span class="kg-tl" style="background-image:url('${x.logo}')"></span>` : ''}<b>${esc(x.biztosito || '')}</b></td><td>${nb(x.dij)} Ft</td><td>${nb(x.dij / 12)} Ft</td><td class="${d < 0 ? 'ok' : ''}">${d === 0 ? '–' : (d > 0 ? '+' : '−') + nb(Math.abs(d)) + ' Ft'}</td></tr>`; }).join('')}
        </tbody></table>
        <p class="kg-apro">A díjak a kalkuláció napján (${new Date(r.ido).toLocaleDateString('hu-HU')}) érvényesek${r.biztositokSzama ? `, ${r.biztositokSzama} biztosító tarifája alapján` : ''}${l.length < r.ajanlatok.length ? `; a táblázat a ${l.length} legkedvezőbb ajánlatot mutatja` : ''}. Tájékoztató jellegűek – a végleges díjat a biztosító a szerződéskötéskor állapítja meg.</p>
        ${lab}</div>`;
}
