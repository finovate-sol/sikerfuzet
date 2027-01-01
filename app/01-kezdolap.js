// Sikerfüzet – Tárolás, kezdőlap: heti terv, 3-2-1, Hívólista, INFO, oldalváltás, heti beszámoló
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)
// A Sikerfüzet index.html-jéből kiszervezve – a betöltési sorrend az index.html-ben számít.
// ===== STORAGE HELPERS =====
const store = {
    load(key, def){ try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch(e){ return def; } },
    save(key, val){ try { localStorage.setItem(key, JSON.stringify(val)); } catch(e){} }
};
function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// ===== ÚJRAFELHASZNÁLHATÓ: "Kit ismerhetek?" segédlet-tartalom =====
// A 10 perces és a 2 órás füzet papíralapú verziójából, változatlan kategóriákkal.
const GUIDE_GROUPS = [
    { title:'A keresett címeket beszerezhetem', items:['saját címjegyzékemből/noteszemből','ismerőseimtől','személyzeti osztályoktól','egyesületi tagjegyzékből','telefonkönyvből','névsorokból','online közösségi oldalakról','szakmai jegyzékekből','címjegyzékek kiadóitól','bejelentő hivataltól','vallási szervezetektől','anyakönyvi hivataltól, stb.'] },
    { title:'Az iskolából vagy szakképzésem idejéből ismerem', items:['osztálytársak, évfolyamtársak','iskolatársak szülei','tanfolyam résztvevői','iskola tanárai, alkalmazottai, szakoktatói','barátok, ismerősök rokonai'] },
    { title:'Korábbi munkahelyemről ismerem', items:['volt kollégák, kolléganők','volt főnökök és beosztottak','volt ügyfelek és konkurensek','szakmai szövetségek tagjai','volt szomszédok','korábbi szemináriumi- és tanfolyamtársak'] },
    { title:'Házastársam és gyermekeim révén ismerem', items:['házastársam iskolai, szakképzési, vagy munkahelyi ismerősei','olyan szervezetek, amelyeknek házastársam is a tagja','házastársam ismeretségi köre','gyermekeink játszó- vagy iskolatársainak szülei','a gyerekek tanárai, nevelői és szakoktatói','a gyerekek ismerősei és barátai'] },
    { title:'A rokonságból ismerem', items:['rokonok anyai ágon','rokonok apai ágon','házastársam rokonai','barátok és ismerősök rokonai'] },
    { title:'A korábbi és a mostani szomszédságból ismerem', items:['korábbi szomszédok és azok barátai','mai szomszédok és azok barátai','telekszomszédok és tulajdonosok','bérbeadók és lakásügynökök'] },
    { title:'Sport, hobbi, autóvezetés', items:['sporttársak, egyesületi tagok, pártoló tagok','ugyanaz a hobbijuk, mint nekem (pl. számítógép, zene, színház, kempingezés, túrázás, fotózás, stb.)','autószervizben dolgozók, benzinkutasok, autószerelők','autófelszerelés értékesítők','autóklubtagok'] },
    { title:'Üdülésem révén ismerem', items:['utazási irodák munkatársai, kísérők','vendéglősök, szállodások','kiszolgáló és egyéb személyzet','üdülési ismeretségek'] },
    { title:'Házam, öröklakásom, telkem vagy bérlakásom révén ismerem', items:['építészek, építési vállalkozók, szállítók','előző tulajdonos, előző bérlő, lakásügynökök, gondnok/házmester, közjegyzők','postás, adótanácsadó, ügyvéd','vízvezeték-szerelő, vakoló, szobafestő, ács, villanyszerelő','egyéb iparosok'] },
    { title:'Szervezeti, egyesületi, klubtagságom, jótékonysági vagy önkormányzati feladataim, illetve vallási tevékenységem révén ismerem', items:['hozzám hasonlóan gondolkodók, ill. ugyanolyan tevékenységet végzők','pártoló tagok, szponzorok, elnökök, tagok, stb.','pártfogoltak'] },
    { title:'Társadalmi eseményekről ismerem', items:['születésnapokról','névnapokról','évfordulókról','partikról és más hasonló összejövetelekről','lakodalmakból','iskolai és gyermekrendezvényekről'] },
    { title:'Azok, akik belőlem élnek', items:['élelmiszer- és háztartási boltok','műszaki üzletek','tisztító, mosoda','ruházati és cipőboltok','fodrász, pék, hentes, trafikos, újságos, cipész, kertész, stb.','vendéglátó- és szórakoztató egységek','orvos, fogorvos, gyógyászati szaküzletek','gyógyszertárak és drogériák','bank, illetve olyan üzleti partnerek, akiktől mostanában számla érkezett','autókereskedők, szervizek, autógumi-kereskedők'] },
];
function guidePanelHtml(id, introText){
    const groups = GUIDE_GROUPS.map(g=>`<div class="guide-group"><h4>${esc(g.title)}</h4><ul>${g.items.map(it=>`<li>${esc(it)}</li>`).join('')}</ul></div>`).join('');
    return `<div class="guide-panel" id="${id}">
        <button class="guide-toggle" data-guide-toggle="${id}">
            <span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5"/><path d="M12 17h.01"/></svg></span>
            <span>Kit ismerhetek?</span>
            <span class="chev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></span>
        </button>
        <div class="guide-body">
            <p class="guide-intro">${esc(introText)}</p>
            <div class="guide-groups">${groups}</div>
        </div>
    </div>`;
}
// Ha már van egy rendes lista (legalább 5 név), a segédlet csak egy kis „?” pirula a jobb szélen – nem foglal egész sort.
function guideMeret(){
    [['regGuide', '#regViews .rc, #regViews tr[data-open]'], ['ketorasGuide', '#ketorasViews .rc, #ketorasViews [data-ketpipe]']].forEach(([id, sel]) => {
        const g = document.getElementById(id); if(g) g.classList.toggle('kicsi', document.querySelectorAll(sel).length >= 5); });
}
new MutationObserver(() => { clearTimeout(guideMeret._t); guideMeret._t = setTimeout(guideMeret, 60); })
    .observe(document.body, { childList: true, subtree: true });
document.addEventListener('click', e=>{
    const t = e.target.closest('[data-guide-toggle]');
    if(!t) return;
    // a számláló melletti kis gomb is ugyanazt a panelt nyitja (a panel a helyén nyílik)
    const panel = t.closest('.guide-panel') || document.getElementById(t.dataset.guideToggle); if(!panel) return;
    panel.classList.toggle('open');
    document.querySelectorAll(`.guide-mini[data-guide-toggle="${panel.id}"]`).forEach(b => b.classList.toggle('on', panel.classList.contains('open')));
});

// ===== MARKDOWN → HTML =====
// Szándékosan saját, szűk megvalósítás, ESCAPE-FIRST elven: előbb a TELJES
// forrást ártalmatlanítjuk (esc), és csak utána alakítjuk formázássá. Így a
// jegyzetbe írt vagy a Notionből importált szöveg semmilyen körülmények között
// nem tud kódként lefutni – az importált tartalom is adat, nem program.
//
// Ezért nincs külső markdown-könyvtár sem: azokat sanitizálni kellene, ami még
// egy függőség, és pont a kockázatos részt bízná idegen kódra.
const MD_SCHEME_OK = /^(https?:\/\/|mailto:|#|\/|\.\/)/i;
function mdUrl(u){
    const t = String(u || '').trim();
    // Csak a felsorolt sémák mehetnek át – a javascript: és a data: nem.
    return MD_SCHEME_OK.test(t) ? t : '';
}
// Csupasz URL-ből kattintható link. A BEMENET MÁR ESCAPE-ELT szöveg, ezért az
// "&" itt "&amp;" alakban áll – és így is kell hagyni a href-ben, mert az
// attribútumban ez a helyes kódolás; a böngésző a valódi &-re fejti vissza.
// (Ha kézzel visszaalakítanánk, a Google Docs linkek paraméterei törnének el.)
const SF_URL_RE = /https?:\/\/[^\s<>"']+/g;
function sfLinkify(escaped){
    return String(escaped).replace(SF_URL_RE, m => {
        // A mondatvégi írásjel nem tartozik a címhez.
        const farok = (m.match(/[.,;:!?)\]]+$/) || [""])[0];
        const url = farok ? m.slice(0, -farok.length) : m;
        if(!/^https?:\/\/[^\s\/]+\.[^\s\/]/.test(url)) return m;
        return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>${farok}`;
    });
}
window.sfLinkify = sfLinkify;
function sfHasLink(txt){ SF_URL_RE.lastIndex = 0; return SF_URL_RE.test(String(txt || "")); }
window.sfHasLink = sfHasLink;
function sfLinksOf(txt){ return String(txt || "").match(SF_URL_RE) || []; }
window.sfLinksOf = sfLinksOf;

function mdInline(txt){
    // A kódrészeket kivesszük, hogy a bennük lévő csillag/aláhúzás ne formázzon.
    const codes = [];
    let t = txt.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
    t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, u) => {
        // A saját tárolt képeink: a tartalmuk a Firestore-ban van, külön
        // dokumentumban. Itt csak helyet hagyunk nekik; a jgLoadImages tölti fel
        // őket, amikor a jegyzet tényleg látszik.
        // Méret és igazítás a cím végén: „#kep-50-kozep” (szélesség %-ban, 0 = eredeti; bal / kozep / jobb)
        const km = String(u || "").match(/#kep-(\d{1,3})-(bal|kozep|jobb)$/);
        if(km) u = u.slice(0, km.index);
        const kw = km ? Math.min(100, +km[1]) : 0, ka = km ? km[2] : "";
        const kattr = km ? ` data-w="${kw}" data-a="${ka}"${kw ? ` style="width:${kw}%"` : ""}` : "";
        const own = String(u || "").match(/^noteimg:([A-Za-z0-9_-]+)$/);
        if(own) return `<img class="jg-img${ka ? " jg-a-" + ka : ""}" data-noteimg="${own[1]}" alt="${alt}" title="${alt}"${kattr}>`;
        const url = mdUrl(u); return url ? `<img src="${url}" alt="${alt}" loading="lazy"${ka ? ` class="jg-a-${ka}"` : ""}${kattr}>` : alt;
    });
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, lbl, u) => {
        const url = mdUrl(u);
        return url ? `<a href="${url}" target="_blank" rel="noopener noreferrer">${lbl}</a>` : lbl;
    });
    // A csupasz URL is legyen kattintható – a Notionből behozott jegyzetekben
    // (Zoom-linkek, Google Docs) a legtöbb hivatkozás így, jelölés nélkül áll.
    // A már elkészült <a>/<img> tagokat előbb félretesszük, különben a minta
    // belenyúlna a href/src attribútumba, és linket raknánk a linkbe.
    const tagok = [];
    t = t.replace(/<a\b[^>]*>[^<]*<\/a>|<img\b[^>]*>/g, m => { tagok.push(m); return `\u0001${tagok.length - 1}\u0001`; });
    t = sfLinkify(t);
    t = t.replace(/\u0001(\d+)\u0001/g, (m, i) => tagok[+i]);
    t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
         .replace(/(^|[^*])\*([^*]+)\*/g, '$1<i>$2</i>')
         .replace(/(^|[^_])_([^_]+)_/g, '$1<i>$2</i>')
         .replace(/~~([^~]+)~~/g, '<s>$1</s>');
    return t.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[+i]}</code>`);
}
function mdToHtml(src){
    const lines = esc(String(src == null ? '' : src)).split(/\r?\n/);
    const out = [];
    let i = 0, list = null, para = [];
    const closePara = () => { if(para.length){ out.push(`<p>${mdInline(para.join(' '))}</p>`); para = []; } };
    const closeList = () => { if(list){ out.push(`</${list}>`); list = null; } };
    const flush = () => { closePara(); closeList(); };
    while(i < lines.length){
        const raw = lines[i], line = raw.trim();
        // kódblokk – a tartalma szó szerint marad
        if(/^```/.test(line)){
            flush(); i++;
            const buf = [];
            while(i < lines.length && !/^```/.test(lines[i].trim())) buf.push(lines[i++]);
            i++;
            out.push(`<pre><code>${buf.join('\n')}</code></pre>`);
            continue;
        }
        if(!line){ flush(); i++; continue; }
        let m;
        if((m = line.match(/^(#{1,6})\s+(.*)$/))){
            flush(); const lv = m[1].length;
            out.push(`<h${lv}>${mdInline(m[2])}</h${lv}>`); i++; continue;
        }
        if(/^(-{3,}|\*{3,}|_{3,})$/.test(line)){ flush(); out.push('<hr>'); i++; continue; }
        // FIGYELEM: az escape MÁR lefutott, ezért az idézőjel itt "&gt;" alakban
        // érkezik, nem ">" – a nyers jelre illesztve sosem találna.
        if((m = line.match(/^&gt;\s?(.*)$/))){
            flush();
            const buf = [];
            while(i < lines.length && /^&gt;\s?/.test(lines[i].trim())){ buf.push(lines[i].trim().replace(/^&gt;\s?/, '')); i++; }
            out.push(`<blockquote>${mdInline(buf.join(' '))}</blockquote>`); continue;
        }
        // jelölőnégyzet – a Notion a teendőket így exportálja
        if((m = line.match(/^[-*+]\s+\[([ xX])\]\s+(.*)$/))){
            closePara();
            if(list !== 'ul'){ closeList(); out.push('<ul class="md-todo">'); list = 'ul'; }
            const done = m[1].toLowerCase() === 'x';
            out.push(`<li class="${done ? 'done' : ''}"><span class="md-box">${done ? '✓' : ''}</span>${mdInline(m[2])}</li>`);
            i++; continue;
        }
        if((m = line.match(/^[-*+]\s+(.*)$/))){
            closePara();
            if(list !== 'ul'){ closeList(); out.push('<ul>'); list = 'ul'; }
            out.push(`<li>${mdInline(m[1])}</li>`); i++; continue;
        }
        if((m = line.match(/^\d+[.)]\s+(.*)$/))){
            closePara();
            if(list !== 'ol'){ closeList(); out.push('<ol>'); list = 'ol'; }
            out.push(`<li>${mdInline(m[1])}</li>`); i++; continue;
        }
        // táblázat: fejléc + elválasztó + sorok
        if(line.indexOf('|') >= 0 && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i+1])){
            flush();
            const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
            const head = cells(line); i += 2;
            const body = [];
            while(i < lines.length && lines[i].indexOf('|') >= 0 && lines[i].trim()) body.push(cells(lines[i++]));
            out.push(`<table class="md-table"><thead><tr>${head.map(c => `<th>${mdInline(c)}</th>`).join('')}</tr></thead>`
                + `<tbody>${body.map(r => `<tr>${r.map(c => `<td>${mdInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
            continue;
        }
        closeList(); para.push(line); i++;
    }
    flush();
    return out.join('\n');
}

// ===== ÚJRAFELHASZNÁLHATÓ: napi/heti tevékenység-számláló =====
// A lap aktív nézetében töltött időt méri (csak ha a böngészőfül látható és
// az adott oldal van megnyitva), helyben (localStorage) és – ha van bejelentkezett
// felhasználó – a Firestore-ban is szinkronizálja, hogy a vezető is láthassa.
function isoWeekKey(d){
    const dt = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = (dt.getUTCDay() + 6) % 7;
    dt.setUTCDate(dt.getUTCDate() - day + 3);
    const firstThu = new Date(Date.UTC(dt.getUTCFullYear(), 0, 4));
    const week = 1 + Math.round(((dt - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
    return `${dt.getUTCFullYear()}-W${String(week).padStart(2,'0')}`;
}
function timerCardHtml(id, label){
    return `<div class="timer-card" id="${id}">
        <span class="timer-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
        <div class="timer-main">
            <div class="timer-lbl"><span>${esc(label)}</span><span class="timer-val" id="${id}-val">0:00 / 0:00</span></div>
            <div class="timer-bar" id="${id}-bar"><span style="width:0%"></span></div>
        </div>
        <span class="timer-badge" id="${id}-badge">folyamatban</span>
    </div>`;
}
document.addEventListener('click', e => { const t = e.target.closest('.reg-bar .timer-card'); if(t && matchMedia('(max-width:760px)').matches) t.classList.toggle('nyitva'); });
function fmtMinSec(totalSec){
    const m = Math.floor(totalSec/60), s = totalSec%60;
    return `${m}:${String(s).padStart(2,'0')}`;
}
function fmtHourMin(totalSec){
    const totalMin = Math.floor(totalSec/60);
    const h = Math.floor(totalMin/60), m = totalMin%60;
    return `${h}:${String(m).padStart(2,'0')}`;
}
// ===== Napi aktivitás-mérés (Beállítások → Statisztika → Control) =====
// Másodpercenként számol, ha a fül látható, a Sikerfüzet (OVB) oldal van elöl – a privát SZEM
// rész nem számít bele –, és az elmúlt 5 percben volt koppintás / gépelés / görgetés.
// p10 = a 10 perces füzeten, p2 = a 2 órás füzeten, ossz = az oldalon összesen. Percenként
// (és a fül elhagyásakor) növeléssel kerül a szerverre, így a vezető is láthatja.
// Más nézetében (vezető a munkatárs füzetét nézi) nem mérünk a 10 perces / 2 órás füzetre – az nem a saját munkája.
const sfMasNezetben = () => !!(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid);
// ===== Telefonparty-idő (tp) =====
// Csak a party alatt számol: ha a naptárban most Telefonparty típusú esemény van, vagy a Telefonparty oldalon elindítottad
// (▶ Party indul – legfeljebb 4 óráig, utána magától leáll). Ezen belül a 10 perces füzet, a Heti/Havi terv,
// a Sikerfüzet és a Telefonparty oldal aktív ideje számít, 3 perc tétlenség után már nem.
const TP_LAPOK = new Set(['ugyfelek', 'havi', 'home', 'telefonparty']), TP_MAX_ULES = 4 * 3600000, TP_TETLEN = 3 * 60000;
let tpNaptarAbl = [], tpNaptarVolt = 0;
function tpUlesKezi(){ const u = store.load('sf_tp_ules', null); return u && u.t0 && Date.now() - u.t0 < TP_MAX_ULES ? u : null; }
function tpNaptarFrissit(eros){
    if((!eros && Date.now() - tpNaptarVolt < 15 * 60000) || Date.now() - tpNaptarVolt < 60000 || typeof window.sfEsemenyekKozott !== 'function' || !window.sfCurrentUser) return;
    tpNaptarVolt = Date.now();
    const ma = new Date(); ma.setHours(0, 0, 0, 0); const holnap = new Date(ma); holnap.setDate(ma.getDate() + 1);
    Promise.resolve(window.sfEsemenyekKozott(ma, holnap, true)).then(l => { if(Array.isArray(l)) tpNaptarAbl = l.filter(x => !x.egesz && x.tol && x.ig && x.tip === 'Telefonparty').map(x => ({ tol: +x.tol, ig: +x.ig })); }).catch(() => {});
}
// 'naptar' | 'kezi' | '' – épp party van-e
// a naptár szerinti automatikus indulás kikapcsolható (alapból be) – mindenki a SAJÁT naptárát nézi, így az MT által beírt esemény is számít
window.sfTpAuto = () => store.load('sf_tp_auto', true) !== false;
window.sfTpAutoAllit = be => { store.save('sf_tp_auto', !!be); };
window.sfTpNaptarMa = () => tpNaptarAbl.slice();
window.sfTpNaptarFrissit = () => tpNaptarFrissit(true);
window.sfTpAktiv = () => { const t = Date.now(); if(tpUlesKezi()) return 'kezi'; return window.sfTpAuto() && tpNaptarAbl.some(a => t >= a.tol && t < a.ig) ? 'naptar' : ''; };
window.sfTpUlesIndit = () => { store.save('sf_tp_ules', { t0: Date.now() }); };
window.sfTpUlesVege = () => { store.save('sf_tp_ules', null); };
window.sfTpUlesKezi = tpUlesKezi;
(function(){
    let buf = { p10: 0, p2: 0, ossz: 0, tp: 0 }, nap = todayKey(), utolso = Date.now(), kuldes = false;
    const jel = () => { utolso = Date.now(); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'mousemove'].forEach(e => addEventListener(e, jel, { passive: true, capture: true }));
    const lap = () => { const pg = document.querySelector('.main .page:not([hidden])'); return pg ? pg.id.replace('page-', '') : ''; };
    function kuld(){
        if(kuldes || !buf.ossz || typeof window.sfAktivitasKuld !== 'function' || !window.sfCurrentUser) return;
        const d = buf, n = nap; buf = { p10: 0, p2: 0, ossz: 0, tp: 0 }; kuldes = true;
        window.sfAktivitasKuld(n.slice(0, 7), n, d)
            .catch(() => { if(n === nap) for(const k in d) buf[k] += d[k]; })
            .finally(() => { kuldes = false; });
    }
    setInterval(() => {
        const n = todayKey(); if(n !== nap){ kuld(); nap = n; }
        tpNaptarFrissit();
        if(document.hidden || document.body.classList.contains('sf-privat') || Date.now() - utolso > 5 * 60000) return;
        buf.ossz++; const p = lap();
        if(!sfMasNezetben()){ if(p === 'ugyfelek') buf.p10++; else if(p === 'ketoras') buf.p2++; }
        if(TP_LAPOK.has(p) && Date.now() - utolso <= TP_TETLEN && window.sfTpAktiv()) buf.tp++;
        if(buf.ossz >= 60) kuld();
    }, 1000);
    document.addEventListener('visibilitychange', () => { if(document.hidden) kuld(); });
    addEventListener('pagehide', kuld);
    window.sfAktivitasMost = () => ({ nap, ...buf });
})();
// aktivePageTimers: futó időzítők nyilvántartása, hogy lapváltáskor le lehessen állítani őket
const activePageTimers = {};
function startPageTimer(opts){
    // opts: { domId, storeKey, targetSeconds, fmt, firestoreCol, firestoreDoc, pageCheck }
    stopPageTimer(opts.domId);
    let seconds = store.load(opts.storeKey, 0);
    let lastSaveAt = Date.now();
    const valEl = document.getElementById(opts.domId+'-val');
    const barEl = document.getElementById(opts.domId+'-bar');
    const barSpan = barEl ? barEl.querySelector('span') : null;
    const badgeEl = document.getElementById(opts.domId+'-badge');
    const render = () => {
        if(!valEl) return;
        const pct = Math.min(100, Math.round(seconds/opts.targetSeconds*100));
        valEl.textContent = `${opts.fmt(seconds)} / ${opts.fmt(opts.targetSeconds)}`;
        if(barSpan) barSpan.style.width = pct+'%';
        const done = seconds >= opts.targetSeconds;
        if(barEl) barEl.classList.toggle('done', done);
        if(badgeEl){ badgeEl.textContent = done ? 'teljesítve' : 'folyamatban'; badgeEl.classList.toggle('done', done); }
    };
    render();
    const persistRemote = () => {
        if(!opts.firestoreCol || typeof window.sfSaveTimer !== 'function') return;
        window.sfSaveTimer(opts.firestoreCol, opts.firestoreDoc, seconds);
    };
    const tick = () => {
        if(document.hidden) return;
        if(opts.pageCheck && !opts.pageCheck()) return;
        if(sfMasNezetben()){ if(badgeEl && !badgeEl.dataset.mas){ badgeEl.dataset.mas = '1'; badgeEl.textContent = 'szünetel – más nézete'; badgeEl.classList.remove('done'); badgeEl.title = 'Amíg egy munkatárs nézetében vagy, a füzeten töltött idő nem számít bele a saját mérésedbe.'; } return; }
        if(badgeEl && badgeEl.dataset.mas){ delete badgeEl.dataset.mas; badgeEl.title = ''; }
        seconds += 1;
        store.save(opts.storeKey, seconds);
        render();
        if(Date.now() - lastSaveAt > 8000){ lastSaveAt = Date.now(); persistRemote(); }
    };
    const id = setInterval(tick, 1000);
    activePageTimers[opts.domId] = { id, flush: persistRemote };
}
function stopPageTimer(domId){
    const t = activePageTimers[domId];
    if(t){ clearInterval(t.id); if(t.flush) t.flush(); delete activePageTimers[domId]; }
}
window.addEventListener('beforeunload', () => { Object.keys(activePageTimers).forEach(id => { const t=activePageTimers[id]; if(t && t.flush) t.flush(); }); });
document.addEventListener('visibilitychange', () => { if(document.hidden) Object.keys(activePageTimers).forEach(id => { const t=activePageTimers[id]; if(t && t.flush) t.flush(); }); });

// ===== STATIC SAMPLE DATA (heti terv, gyorsműveletek) =====
// A naptár már valós Google Calendar adatból dolgozik (lásd lentebb a modul-scriptet).
const defaultWeekPlan = [
    { label:"Kontaktus",  cel:15, van:5 }, { label:"EL időpont", cel:10, van:3 },
    { label:"Elemzés",    cel:9,  van:1 }, { label:"TA időpont", cel:6,  van:1 },
    { label:"Tanácsadás", cel:5,  van:1 }, { label:"Lezárt ÜF",  cel:5,  van:0 },
    { label:"Egység",     cel:35, van:0 }, { label:"Ajánlások",  cel:45, van:5 },
];
// ===== EDITABLE DATA (localStorage) =====
const defaultMoney = [
    { name:"Kucsera János",   phone:"06 20 517 1108", res:"ok" },
    { name:"Pakocs Erzsébet", phone:"06 30 586 3969", res:"ok" },
    { name:"Nagy Gábor",      phone:"06 70 214 8890", res:"pending" },
    { name:"Tóth Eszter",     phone:"06 20 445 1276", res:"pending" },
];
const defaultCareer = [
    { name:"Budavári Martin", mt:"K.M", phone:"06 20 326 0865", res:"ok" },
    { name:"Veres Márk",      mt:"—",   phone:"06 30 667 3460", res:"no" },
    { name:"Siliga Dávid",    mt:"S.A", phone:"06 30 116 1082", res:"ok" },
    { name:"Varga Péter",     mt:"—",   phone:"06 20 902 3311", res:"pending" },
];
let money  = store.load('sf_money',  defaultMoney);
let career = store.load('sf_career', defaultCareer);
// Az "INFO résztvevők" megosztott, csapatszintű lista (config/app.infoParticipants,
// lásd window.sfSetInfo/sfSaveInfoParticipants) – a helyi cache csak gyors
// induláshoz kell, alapértéke ÜRES, hogy egy új munkatárs/böngésző soha ne
// lásson korábbi teszt-adatot, amíg a felhőből meg nem érkezik a valódi lista.
let info   = store.load('sf_info',   []);
let weekPlan = store.load('sf_weekplan', defaultWeekPlan);
let planEdit = false;
let registry = store.load('sf_registry', []);
const editMode = { info:false };
function refreshMoneyCareer(){ renderMoney(); renderCareer(); }

// A modul-script hívja meg, amikor a megosztott (Firestore) ügyféllista
// megérkezett/frissült – a felhasználó szerepkörének megfelelően már
// leszűrve (munkatárs: csak a saját ügyfelei; vezető/admin: mind).
function sfMentHiba(msg){
    if(document.querySelector('.sf-ment-hiba')) return;
    const d = document.createElement('div'); d.className = 'sf-ment-hiba'; d.textContent = msg;
    document.body.appendChild(d); setTimeout(() => d.remove(), 7000);
}
window.sfMentHiba = sfMentHiba;
window.sfSetRegistry = function(list){
    // Megőrizzük a helyben létrehozott, Firestore-ba még nem mentett rekordokat
    // (amelyeknek van _localKey-jük, de még nincs id-jük).
    const pending = registry.filter(r => r._localKey && !r.id);
    registry = (list || []).concat(pending);
    // Régi státuszértékek átírása memóriában (Elemzés folyamatban → Elemzés,
    // Lezárt → Lezárt – Ügyfél). Nem írunk vissza a Firestore-ba: a rekord a
    // következő szerkesztésénél magától az új értékkel mentődik.
    registry.forEach(r => { if(r) r.status = regStatusNorm(r.status); });
    // A "Település" (adatlap) és a "Lakhely" (lista) ugyanaz az adat, egy
    // mezőben: ami eddig csak a details.telepules-ben volt, átkerül a
    // lakhely-be. A régi kulcsot meghagyjuk, amíg a rekord újra nem mentődik.
    registry.forEach(r => { if(r && r.details && r.details.telepules && !String(r.lakhely||'').trim()) r.lakhely = r.details.telepules; });
    store.save('sf_registry', registry);
    renderRegistry();
    refreshMoneyCareer();
    if(typeof renderMaiNap === 'function') renderMaiNap();
};
// Egy ügyfél-rekord Firestore-ba mentendő mezői (a lokális 'id' és '_localKey' nélkül).
function regClientPayload(r){
    // Az aláhúzással kezdődő mezők csak a felületnek kellenek (pl. _prevSeen a
    // "melyik jegyzet volt új" kiemeléshez) – nem mennek ki a Firestore-ba.
    const { id, _localKey, _prevSeen, ...rest } = r;
    return regTisztit(rest);
}
// Név gépelése közben a lista sora, a fejléc és a másik névmező is kövesse
// (újrarajzolás nélkül, hogy a fókusz és a kurzor a helyén maradjon).
function cliNevSzinkron(i, src){
    const r = registry[i]; if(!r) return;
    const nev = String(r.name || ''), van = !!nev.trim();
    document.querySelectorAll(`[data-regdetail="${i}"] input[data-name], [data-tobdetail="${i}"] input[data-tobname]`).forEach(x => { if(x !== src) x.value = nev; });
    document.querySelectorAll(`.reg-name[data-open="${i}"], [data-ketopen="${i}"] .ket-name, [data-ketpipe="${i}"] .pipe-nm`).forEach(x => {
        x.innerHTML = (x.classList.contains('pipe-nm') ? '' : cliDot(r)) + (van ? esc(nev) : 'Nincs név megadva');
        x.classList.toggle('empty', !van);
    });
    document.querySelectorAll('.drawer .sv-dnm').forEach(x => { if(x.closest('.drawer').querySelector(`[data-tobdetail="${i}"], [data-regdetail="${i}"]`)) x.textContent = van ? nev : 'Nincs név megadva'; });
}
// A Firestore az undefined mezőt nem fogadja el – egy ilyen az egész mentést elbuktatná.
// Tömbben lévő tömböt sem fogad el („Nested arrays are not supported”) – azt számkulcsos objektummá alakítjuk,
// különben az ügyfél MINDEN változása elveszne; a mező útvonala a konzolba kerül, hogy a forrása megtalálható legyen.
function regTisztit(v, ut){
    ut = ut || '';
    if(Array.isArray(v)) return v.map((x, i) => {
        if(x === undefined) return null;
        if(Array.isArray(x)){ console.warn('Tömbben lévő tömb a mentésben, objektummá alakítva:', `${ut}[${i}]`, x);
            (window.sfBeagyazottTomb = window.sfBeagyazottTomb || []).push(`${ut}[${i}]`);
            const o = {}; x.forEach((y, j) => { o[String(j)] = regTisztit(y === undefined ? null : y, `${ut}[${i}][${j}]`); }); return o; }
        return regTisztit(x, `${ut}[${i}]`); });
    if(v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype){
        const o = {}; for(const [k, x] of Object.entries(v)) if(x !== undefined) o[k] = regTisztit(x, ut ? ut + '.' + k : k); return o;
    }
    return v;
}
// A kinyitott adatlap (karton) a lista tetejére gördül – telefonon és gépen is, felugró ablak nélkül.
// A rögzített (sticky) felső sáv alá igazítunk, hogy a karton feje ne bújjon alá.
function rcNyitFelre(hol){
    requestAnimationFrame(() => {
        const el = document.querySelector(hol + ' .rc.open'); if(!el) return;
        const bar = el.closest('.page-wrap') && el.closest('.page-wrap').querySelector('.reg-bar');
        let felul = 8;
        if(bar && getComputedStyle(bar).position === 'sticky') felul += (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight;
        window.scrollTo({ top: Math.max(0, scrollY + el.getBoundingClientRect().top - felul), behavior:'smooth' });
    });
}
function persistReg(i){
    const r = registry[i];
    // a TP-jelölés ideje (a heti ciklushoz: a szerdán/csütörtökön jelöltek átkerülnek a következő hétre)
    if(r){ if(r.tp){ if(!r.tpIdo) r.tpIdo = Date.now(); } else if(r.tpIdo) delete r.tpIdo;
        if(r.karrierTp){ if(!r.karrierTpIdo) r.karrierTpIdo = Date.now(); } else if(r.karrierTpIdo) delete r.karrierTpIdo; }
    if(!r || !r.id || typeof window.sfSaveClient !== 'function') return;
    window.sfSaveClient(r.id, regClientPayload(r));
}

// ===== RENDER: HETI TERVEZÉS (a Havi tervből, az aktuális hétre) =====
// Melyik OVB-hónaphoz és heti indexhez tartozik a mai nap
function haviWeekForDate(refDate){
    const today = new Date(refDate); today.setHours(0,0,0,0);
    let d = new Date(today.getFullYear(), today.getMonth(), 1);
    let ft = haviKezdet(d.getFullYear(), d.getMonth());
    if(today < ft){ d = new Date(d.getFullYear(), d.getMonth()-1, 1); ft = haviKezdet(d.getFullYear(), d.getMonth()); }
    else { const kov = haviKezdet(d.getFullYear(), d.getMonth()+1); if(today >= kov){ d = new Date(d.getFullYear(), d.getMonth()+1, 1); ft = kov; } }
    let weekIdx = Math.floor((today - ft) / (7*86400000));
    if(weekIdx < 0) weekIdx = 0; if(weekIdx > 5) weekIdx = 5;
    return { monthDate:d, weekIdx, ft };
}
function currentHaviWeek(){ return haviWeekForDate(new Date()); }
const PLAN_IC_COLOR = '#1f5fd0';
const PLAN_IC_BG    = '#dbeafe';
const svgIc = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${p}</svg>`;
let planWeekOffset = 0; // 0 = aktuális hét, 1 = következő hét
function renderPlan(){
    const grid = document.getElementById('planGrid');
    if(!grid) return;
    const refDate = new Date(); refDate.setDate(refDate.getDate() + planWeekOffset*7);
    const { monthDate, weekIdx, ft } = haviWeekForDate(refDate);
    const hd = loadHavi(monthDate);
    const wk = hd.weeks[weekIdx] || { cel:Array(8).fill(''), van:Array(8).fill('') };
    grid.innerHTML = HAVI_METRICS.map((label,i)=>{
        const cel = haviNum(wk.cel[i]), van = haviNum(wk.van[i]);
        const raw = cel ? (van/cel*100) : 0;
        const width = Math.min(100, raw);
        const color = raw>=80 ? '#16a34a' : (raw>=40 ? '#eab308' : '#dc2626');
        return `<div class="plan-box">
            <span class="plan-ic" style="background:${PLAN_IC_BG};color:${PLAN_IC_COLOR}">${svgIc(HAVI_ICONS[i])}</span>
            <div class="label">${label}</div>
            <div class="plan-nums"><span class="cel">${cel}</span><span class="sep">/</span><span class="van" style="color:${color}">${van}</span></div>
            <div class="plan-bar"><span style="width:${width}%; background:${color}"></span></div>
        </div>`;
    }).join('');
    const s = new Date(ft); s.setDate(ft.getDate()+weekIdx*7);
    const e = new Date(s); e.setDate(s.getDate()+6);
    const f = d => `${d.getFullYear()}. ${String(d.getMonth()+1).padStart(2,'0')}. ${String(d.getDate()).padStart(2,'0')}.`;
    const wr = document.getElementById('planWeekRange');
    if(wr) wr.innerHTML = `A hét: <b>${f(s)}</b> – <b>${f(e)}</b>`;
    const sw = document.getElementById('planWeekSwitch');
    if(sw) sw.querySelectorAll('button').forEach(b => b.classList.toggle('active', +b.dataset.off === planWeekOffset));
}


// ===== RESULT BADGE / SELECT =====
function resBadge(r){
    if(r==="ok") return '<span class="res ok">✓</span>';
    if(r==="no") return '<span class="res no">✕</span>';
    return '<span class="res pending">–</span>';
}
function resSelect(i, r){
    return `<select data-i="${i}" data-f="res">
        <option value="ok"${r==='ok'?' selected':''}>✓</option>
        <option value="no"${r==='no'?' selected':''}>✕</option>
        <option value="pending"${r==='pending'?' selected':''}>–</option>
    </select>`;
}

// A 3-2-1 táblák 10 sor után görgethetők. A magasságot a 11. sor tetejéből
// mérjük, mert a cellamagasság az oldalsávban és széles nézetben is más.
const TBL_MAX_ROWS = 10;
function capTableRows(tb){
    const wrap = tb && tb.closest('.tbl-scroll'); if(!wrap) return;
    const rows = tb.rows;
    if(rows.length <= TBL_MAX_ROWS){ wrap.style.maxHeight = ''; return; }
    const h = rows[TBL_MAX_ROWS].getBoundingClientRect().top - rows[0].getBoundingClientRect().top;
    // Rejtett panelnél minden méret 0 – ilyenkor marad a CSS-beli tartalék.
    if(h <= 0){ wrap.style.maxHeight = ''; return; }
    const head = wrap.querySelector('thead');
    wrap.style.maxHeight = Math.round((head ? head.getBoundingClientRect().height : 0) + h) + 'px';
}
// ===== 3-2-1 közös: a Havi terv „Aktuális hét” és a Sikerfüzet oldalsáv ugyanezt használja =====
const HET_SOR = { penz: 20, karr: 12 };
const HET_TIPUS = ['Hívás', 'Üzenet', 'Személyes', 'Online'];
// a lista mezői a nyilvántartás rekordján: zászló, eredmény, jegyzet, típus
const HET_MEZO = { penz: { tp: 'tp', e: 'resPenz', j: 'tp321j', t: 'tp321t', c: 'tp321c' }, karr: { tp: 'karrierTp', e: 'resKarrier', j: 'kar321j', t: 'kar321t', c: 'kar321c' } };
// mire hívta fel: ügyfélnél Elemzés / Tanácsadás / Szerviz, munkatárs-jelöltnél Felvételi 1 / 2 (mini chip a név mellett)
// a karrier „mire” típusai az Erfolgsjournal 3-2-1 táblájával egyeznek (FI, TOB, PG, Info, Kávés találkozó)
const HET_CEL = { penz: [['E', 'Elemzés'], ['TA', 'Tanácsadás'], ['SZ', 'Szerviz']], karr: [['FI', 'Felvételi interjú'], ['TOB', 'TOB'], ['PG', 'PG'], ['Info', 'Info'], ['Kávés', 'Kávés találkozó']] };
// a korábbi F1 / F2 jelölés az új típusokra
const H321_REGI = { F1: 'FI', F2: 'TOB' };
const h321C = (l, r) => { const c = (r && r[HET_MEZO[l].c]) || ''; return l === 'karr' ? (H321_REGI[c] || c) : c; };
// egy 3-2-1 sor – ugyanez a Havi terv „Aktuális hét” nézetében és a Sikerfüzet oldalsávjában (ott húzható a naptárba)
function het321SorHtml(l, r, gi, sav){
    const m = HET_MEZO[l], c = h321C(l, r);
    const celSel = `<select class="h321-cel" data-h321="${l}:${gi}:c" data-v="${esc(c)}" title="Mire hívta fel" aria-label="Mire hívta fel"><option value="">mire?</option>${HET_CEL[l].map(([k, n]) => `<option value="${k}"${c === k ? ' selected' : ''} title="${n}">${k}</option>`).join('')}</select>`;
    // oldalsáv: kompakt sor – név, alatta telefon · mire · típus · jegyzet, jobbra ✕ / – / ✓ kapcsoló
    if(sav){ const e = r[m.e] || 'pending', kov = { pending: 'ok', ok: 'no', no: 'pending' }[e] || 'ok';
        const jel = { ok: ['g', '✓', 'Lebeszélve'], no: ['p', '✕', 'Nem sikerült'], pending: ['y', '?', 'Még nincs'] }[e] || ['y', '?', ''];
        return `<tr draggable="true" data-name="${esc(r.name)}" data-list="${l === 'penz' ? 'money' : 'career'}" data-regidx="${gi}" title="Húzd a naptárba">
            <td class="s3-n"><strong>${esc(r.name) || '(névtelen)'}</strong></td>
            <td class="ps-j">${r.phone ? `<a class="s3-tel" href="tel:${esc(String(r.phone).replace(/\s/g, ''))}" draggable="false">${esc(r.phone)}</a>` : (r[m.j] ? esc(r[m.j]) : '<span class="tp-ures">–</span>')}</td>
            <td class="ps-t"><select class="h321-cel ps-cel" data-h321="${l}:${gi}:c" data-v="${esc(c)}" title="Típus (mire hívta fel)" aria-label="Típus"><option value="">–</option>${HET_CEL[l].map(([k, n]) => `<option value="${k}"${c === k ? ' selected' : ''} title="${n}">${k}</option>`).join('')}</select></td>
            <td class="het-e ps-e ${jel[0]}"><button type="button" data-h321r="${l}:${gi}:${kov}" title="${jel[2]} – kattints a váltáshoz">${jel[1]}</button></td></tr>`; }
    return `<tr${sav ? ` draggable="true" data-name="${esc(r.name)}" data-list="${l === 'penz' ? 'money' : 'career'}" data-regidx="${gi}" title="Húzd a naptárba"` : ''}>
        <td><div class="h321-nev"><strong>${esc(r.name) || '(névtelen)'}</strong>
            <select class="h321-cel" data-h321="${l}:${gi}:c" data-v="${esc(c)}" title="Mire hívta fel" aria-label="Mire hívta fel"><option value="">mire?</option>${HET_CEL[l].map(([k, n]) => `<option value="${k}"${c === k ? ' selected' : ''} title="${n}">${k}</option>`).join('')}</select></div>
            ${r.phone ? `<small>${esc(r.phone)}</small>` : ''}</td>
        <td><input data-h321="${l}:${gi}:j" value="${esc(r[m.j] || '')}" placeholder="—"></td>
        <td><select data-h321="${l}:${gi}:t"><option value="">—</option>${HET_TIPUS.map(t => `<option${r[m.t] === t ? ' selected' : ''}>${t}</option>`).join('')}</select></td>
        <td class="het-e"><span class="res-cyc" data-h321e="${l}:${gi}" title="Kattints az eredmény váltásához">${resBadge(r[m.e] || 'pending')}</span></td></tr>`;
}
const hetSorok = l => registry.map((r, gi) => ({ r, gi })).filter(x => x.r && x.r[HET_MEZO[l].tp]);
// ===== RENDER: PÉNZEM (a nyilvántartó TP jelöléséből) =====
// gépelés közben nem rajzoljuk újra (elveszne a fókusz) – a mező értéke már a rekordon van
const sav321Szerk = tb => { const a = document.activeElement; return !!(a && tb.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName)); };
const sav321Szuro = { penz: 'mind', karr: 'mind' };
// a kompakt 3-2-1 lista feje (állapotsáv + szűrő) és a szűrt sorok – az oldalsáv és a Havi terv „Aktuális hét” közös része
function sav321Fej(l, list){
    const e = x => x.r[HET_MEZO[l].e] || 'pending';
    const db = { ok: list.filter(x => e(x) === 'ok').length, no: list.filter(x => e(x) === 'no').length }; db.pending = list.length - db.ok - db.no;
    if(sav321Szuro[l] !== 'mind' && !db[sav321Szuro[l]]) sav321Szuro[l] = 'mind';
    const cel = HET_SOR[l], pc = n => Math.min(100, n / Math.max(cel, list.length, 1) * 100);
    const html = list.length ? `<div class="s3-sav" title="${db.ok} lebeszélve · ${db.no} nem sikerült · ${db.pending} még nincs"><i style="width:${pc(db.ok)}%;background:#16a34a"></i><i style="width:${pc(db.no)}%;background:#dc2626"></i></div>
        <div class="s3-szuro">${[['mind', `Mind ${list.length}`], ['pending', `Még nincs ${db.pending}`], ['ok', `✓ ${db.ok}`], ['no', `✕ ${db.no}`]].map(([k, n]) =>
            `<button type="button" data-s3sz="${l}:${k}" class="${sav321Szuro[l] === k ? 'on' : ''}">${n}</button>`).join('')}</div>` : '';
    return { html, lat: sav321Szuro[l] === 'mind' ? list : list.filter(x => e(x) === sav321Szuro[l]) };
}
function sav321Render(l, tbId, dbId, ures){
    const tb = document.getElementById(tbId); if(!tb || sav321Szerk(tb)) return;
    const list = hetSorok(l);
    const wrap = tb.closest('.tbl-scroll');
    let fej = wrap && wrap.previousElementSibling && wrap.previousElementSibling.classList.contains('s3-fej') ? wrap.previousElementSibling : null;
    if(wrap && !fej){ fej = document.createElement('div'); fej.className = 's3-fej'; wrap.before(fej); }
    const f = sav321Fej(l, list); if(fej) fej.innerHTML = f.html;
    const lat = tb.closest('.ps-321') ? list : f.lat;   // a kezdőlap dobozában nincs szűrő-sor: mindig mind látszik
    tb.innerHTML = lat.length ? lat.map(({ r, gi }) => het321SorHtml(l, r, gi, true)).join('') : `<tr><td colspan="4" class="hv-ures-sz" style="padding:14px 6px">${ures}</td></tr>`;
    const dbEl = document.getElementById(dbId); if(dbEl) dbEl.textContent = dbEl.closest('.ps-ful') ? (list.length || '') : `${list.length} / ${HET_SOR[l]}`;
    capTableRows(tb);
    if(typeof window.sfStatTp === 'function') window.sfStatTp();
}
// Statisztikák „K” (kontaktus) doboza: a 3-2-1 és a Saját KARRIEREM listában elért személyek –
// akinél már van eredmény (✓ sikeres vagy ✕ sikertelen)
window.sfStatTp = function(){
    const el = document.getElementById('statTp'); if(!el) return;
    let ok = 0, no = 0;
    ['penz', 'karr'].forEach(l => hetSorok(l).forEach(({ r }) => { const e = r[HET_MEZO[l].e]; if(e === 'ok') ok++; else if(e === 'no') no++; }));
    el.innerHTML = `<div class="stat-label">K</div><div class="stat-num">${ok + no}</div><span class="trend flat">✓ ${ok} · ✕ ${no}</span><div class="stat-sub">elért kontaktus (sikeres + sikertelen)</div>`;
};
function renderMoney(){ sav321Render('penz', 'moneyTable', 'moneyDb', 'Nincs TP-vel jelölt ügyfél – a 10 perces füzetben jelölhető.'); hlRender(); }
// ===== Hívólista (kezdőlap jobb oszlop): a 3-2-1 nyitott emberei sorban; a „Később” a sor végére teszi =====
// a kezdőlap jobb sávja összecsukható (keskeny sáv ikonokkal és darabszámmal); eszközönként megjegyezve
function psCsukAllit(csuk){
    const c = document.querySelector('#page-home .content'); if(!c) return;
    c.classList.toggle('ps-csuk', !!csuk);
    try { localStorage.setItem('sf_ps_csuk', csuk ? '1' : ''); } catch(_){}
    setTimeout(() => { if(typeof window.sfCalUjraMer === 'function') window.sfCalUjraMer(); window.dispatchEvent(new Event('resize')); }, 30);
}
document.addEventListener('click', e => { if(e.target.closest && e.target.closest('[data-pscsuk]')){ const c = document.querySelector('#page-home .content'); psCsukAllit(!(c && c.classList.contains('ps-csuk'))); } });
(function(){ let v = ''; try { v = localStorage.getItem('sf_ps_csuk') || ''; } catch(_){} if(v){ const go = () => psCsukAllit(true); if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); } })();
let hlJNyit = null;
// jegyzet a hívásról: a 3-2-1 jegyzet-mezőjébe és az ügyfél adatlapjának jegyzetei közé is
function hlJegyMent(l, gi, text){
    const r = registry[+gi], t = String(text || '').trim(); if(!r || !t) return false;
    const elo = `📞 Hívás (${l === 'karr' ? 'Karrierem' : '3-2-1'}): `, idK = HET_MEZO[l].j + 'Id';
    r[HET_MEZO[l].j] = t;
    const meglevo = r[idK] && Array.isArray(r.jegyzetek) && r.jegyzetek.find(n => n.id === r[idK]);
    if(meglevo){ meglevo.text = elo + t; meglevo.edited = new Date().toISOString();
        store.save('sf_registry', registry); persistReg(+gi);
        if(r.id && typeof window.sfSaveClient === 'function') window.sfSaveClient(r.id, { jegyzetek: r.jegyzetek }); }
    else { store.save('sf_registry', registry);
        if(typeof cliAddNote === 'function' && cliAddNote(+gi, elo + t)){ const l2 = registry[+gi].jegyzetek || []; if(l2.length) registry[+gi][idK] = l2[l2.length - 1].id; store.save('sf_registry', registry); }
        persistReg(+gi); }
    return true;
}
document.addEventListener('keydown', e => {
    const m = e.target.closest && e.target.closest('#hlKartya [data-hljegy]'); if(!m || e.key !== 'Enter') return;
    e.preventDefault(); const [l, gi] = m.dataset.hljegy.split(':');
    if(hlJegyMent(l, gi, m.value)){ m.value = ''; hlJNyit = null; hlRender(); }
});
let hlUjNyit = null, hlUjKer = '', hlUjAkt = 0;      // melyik üres hívás-helyen nyitott a kereső
// Az üres hívás-helyen a 10 perces (MT fülön a 2 órás) füzetből lehet keresni: a kiválasztott ember TP-jelet kap,
// és az adataival (név, telefon, típus, jegyzet) a hívólistára kerül.
function hlUjJeloltek(l){
    const q = String(hlUjKer || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    const tp = HET_MEZO[l].tp, szam = q.replace(/\D/g, '');
    return registry.map((r, gi) => ({ r, gi })).filter(x => x.r && x.r.name && !x.r[tp] && (l === 'karr' ? !!x.r.mt : !x.r.mt))
        .filter(x => { if(!q) return true; const n = String(x.r.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
            return n.includes(q) || (szam.length >= 3 && String(x.r.phone || '').replace(/\D/g, '').includes(szam)); })
        .sort((a, b) => String(a.r.name).localeCompare(String(b.r.name), 'hu')).slice(0, 7);
}
function hlUjTalalatHtml(l){
    const t = hlUjJeloltek(l); if(hlUjAkt >= t.length) hlUjAkt = 0;
    if(!t.length) return `<div class="hl-uj-nincs">${hlUjKer ? 'Nincs ilyen nevű ' + (l === 'karr' ? 'jelölt a 2 órás füzetben.' : 'ügyfél a 10 perces füzetben.') : 'Nincs több felvehető ' + (l === 'karr' ? 'jelölt.' : 'ügyfél.')}</div>`;
    return t.map((x, k) => `<button type="button" class="hl-uj-s${k === hlUjAkt ? ' on' : ''}" data-hlujvalaszt="${x.gi}"><b>${esc(x.r.name)}</b><small>${esc([x.r.phone, x.r.lakhely, x.r.status].filter(Boolean).join(' · '))}</small></button>`).join('');
}
function hlUjValaszt(gi){
    const l = (() => { try { return localStorage.getItem('sf_hlful') || 'penz'; } catch(_){ return 'penz'; } })(), r = registry[+gi]; if(!r) return;
    r[HET_MEZO[l].tp] = true; store.save('sf_registry', registry); persistReg(+gi);
    hlUjNyit = null; hlUjKer = ''; hlUjAkt = 0;
    if(typeof renderMoney === 'function') renderMoney(); if(typeof renderCareer === 'function') renderCareer(); if(typeof renderRegistry === 'function') try { renderRegistry(); } catch(_){}
    hlRender();
}
const hlUjTalFrissit = () => { const b = document.querySelector('#hlKartya [data-hlujtal]'); if(!b) return;
    const l = (() => { try { return localStorage.getItem('sf_hlful') || 'penz'; } catch(_){ return 'penz'; } })(); b.innerHTML = hlUjTalalatHtml(l); };
document.addEventListener('input', e => { const k = e.target.closest && e.target.closest('#hlKartya [data-hlujker]'); if(!k) return; hlUjKer = k.value; hlUjAkt = 0; hlUjTalFrissit(); });
document.addEventListener('keydown', e => {
    const k = e.target.closest && e.target.closest('#hlKartya [data-hlujker]'); if(!k) return;
    const db = document.querySelectorAll('#hlKartya [data-hlujvalaszt]').length;
    if(e.key === 'ArrowDown' && db){ e.preventDefault(); hlUjAkt = (hlUjAkt + 1) % db; hlUjTalFrissit(); }
    else if(e.key === 'ArrowUp' && db){ e.preventDefault(); hlUjAkt = (hlUjAkt - 1 + db) % db; hlUjTalFrissit(); }
    else if(e.key === 'Enter'){ e.preventDefault(); const v = document.querySelectorAll('#hlKartya [data-hlujvalaszt]')[hlUjAkt]; if(v) hlUjValaszt(v.dataset.hlujvalaszt); }
    else if(e.key === 'Escape'){ hlUjNyit = null; hlUjKer = ''; hlRender(); }
});
// ===== Csengő: ha a Hívólistán egy ember ? → ✓ (lebeszélve) lesz – hang + rövid üzenet; a fejléc 🔔 gombjával ki-be =====
// A hangot a böngésző állítja elő (Web Audio), nincs hangfájl. Beállítás eszközönként: sf_csengo = { be, hang }.
const HL_HANGOK = [['csengo', 'Csengő'], ['gong', 'Gong'], ['taps', 'Taps']];
function hlCsengoAll(){ const d = store.load('sf_csengo', null) || {}; return { be: d.be !== false, hang: HL_HANGOK.some(h => h[0] === d.hang) ? d.hang : 'csengo' }; }
let hlAudio = null;
function hlHang(fajta){
    try {
        hlAudio = hlAudio || new (window.AudioContext || window.webkitAudioContext)();
        const ac = hlAudio; if(ac.state === 'suspended') ac.resume();
        const t0 = ac.currentTime + .02, ki = ac.createGain(); ki.gain.value = .5; ki.connect(ac.destination);
        const hang = (f, ido, hossz, hangero, tipus) => { const o = ac.createOscillator(), g = ac.createGain();
            o.type = tipus || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, ido); g.gain.linearRampToValueAtTime(hangero, ido + .01);
            g.gain.exponentialRampToValueAtTime(.0001, ido + hossz); o.connect(g); g.connect(ki); o.start(ido); o.stop(ido + hossz + .05); };
        if(fajta === 'gong') [[110, 1], [220, .6], [331, .35], [445, .2], [662, .1]].forEach(([f, h]) => hang(f, t0, 3.2, .5 * h));
        else if(fajta === 'taps'){ const zaj = ac.createBuffer(1, ac.sampleRate * .06, ac.sampleRate), d = zaj.getChannelData(0);
            for(let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length / 5));
            for(let k = 0; k < 14; k++){ const s = ac.createBufferSource(), g = ac.createGain(), sz = ac.createBiquadFilter();
                sz.type = 'bandpass'; sz.frequency.value = 1200 + Math.random() * 1500; s.buffer = zaj; g.gain.value = .5 + Math.random() * .5;
                s.connect(sz); sz.connect(g); g.connect(ki); s.start(t0 + k * .085 + Math.random() * .04); } }
        else [[0, 1318.5], [.16, 1046.5]].forEach(([d, f]) => { [1, 2.76, 5.4].forEach((m, i) => hang(f * m, t0 + d, 1.6 - i * .4, [.45, .12, .05][i])); });
    } catch(_){}
}
function hlCsengo(r){
    if(!hlCsengoAll().be) return;
    hlHang(hlCsengoAll().hang);
    document.querySelectorAll('.hl-ding').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'hl-ding'; d.setAttribute('role', 'status');
    d.innerHTML = `<span class="hl-ding-ik">🔔</span><div><b>Ding! Időpont lebeszélve</b><small>${esc((r && r.name) || '')} – szép volt!</small></div>`;
    document.body.appendChild(d); setTimeout(() => d.classList.add('el'), 3200); setTimeout(() => d.remove(), 3700);
}
function hlCsengoBeall(gomb){
    const reg = document.querySelector('.hl-csb'); if(reg){ reg.remove(); return; }
    const rajz = () => { const a = hlCsengoAll();
        return `<div class="hl-csb-f"><b>🔔 Csengő hang</b><button type="button" class="hl-csb-x" data-csbx aria-label="Bezárás">✕</button></div>
            <label class="sf-kapcs"><input type="checkbox" data-csbbe${a.be ? ' checked' : ''}><i></i><span>Szóljon, ha a Hívólistán ✓ lebeszélve lesz valaki</span></label>
            <div class="hl-csb-c">Hang</div><div class="hl-csb-h">${HL_HANGOK.map(([k, n]) => `<button type="button" class="${a.hang === k ? 'on' : ''}" data-csbhang="${k}">${n}</button>`).join('')}<button type="button" data-csbproba>▶ Meghallgat</button></div>`; };
    const p = document.createElement('div'); p.className = 'hl-csb'; p.innerHTML = rajz();
    const b = gomb.getBoundingClientRect(); p.style.top = (b.bottom + 8) + 'px'; p.style.right = Math.max(8, innerWidth - b.right) + 'px';
    document.body.appendChild(p);
    const ment = v => { store.save('sf_csengo', Object.assign(hlCsengoAll(), v)); p.innerHTML = rajz(); hlCsengoGomb(); };
    p.addEventListener('change', e => { if(e.target.matches('[data-csbbe]')) ment({ be: e.target.checked }); });
    p.addEventListener('click', e => {
        if(e.target.closest('[data-csbx]')){ p.remove(); return; }
        const h = e.target.closest('[data-csbhang]'); if(h){ ment({ hang: h.dataset.csbhang }); hlHang(h.dataset.csbhang); return; }
        if(e.target.closest('[data-csbproba]')) hlHang(hlCsengoAll().hang);
    });
    setTimeout(() => document.addEventListener('click', function ki(e){ if(!p.isConnected){ document.removeEventListener('click', ki); return; }
        if(!p.contains(e.target) && !e.target.closest('[data-hlcsengo]')){ p.remove(); document.removeEventListener('click', ki); } }), 0);
}
function hlCsengoGomb(){ const g = document.querySelector('[data-hlcsengo]'); if(g){ const be = hlCsengoAll().be; g.classList.toggle('ki', !be); g.title = `Csengő lebeszélt időpontnál: ${be ? 'bekapcsolva' : 'kikapcsolva'} – beállítás`; } }
document.addEventListener('DOMContentLoaded', hlCsengoGomb); if(document.readyState !== 'loading') setTimeout(hlCsengoGomb, 0);
function hlKesobb(){ return store.load('sf_hl_kesobb', {}); }
function hlMono(n){ return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?'; }
function hlRender(){
    const box = document.getElementById('hlBody'); if(!box) return;
    const kes = hlKesobb(), e = x => x.r[HET_MEZO[x.l].e] || 'pending';
    const hlFul = (() => { try { return localStorage.getItem('sf_hlful') || 'penz'; } catch(_){ return 'penz'; } })();
    document.querySelectorAll('[data-hlful]').forEach(b => b.classList.toggle('on', b.dataset.hlful === hlFul));
    const nyitDb = l => hetSorok(l).filter(x => (x.r[HET_MEZO[l].e] || 'pending') === 'pending').length;
    const dP = document.getElementById('hlDbP'), dK = document.getElementById('hlDbK'); if(dP) dP.textContent = nyitDb('penz') || ''; if(dK) dK.textContent = nyitDb('karr') || '';
    const sor = hetSorok(hlFul).map(x => ({ ...x, l: hlFul }));
    // állandó sorrend: az eredmény (? → ✓ / ✕) változásától nem ugrik a sor; csak a „Később” tesz a végére
    const rend = [...sor].sort((a, b) => (kes[a.gi] || 0) - (kes[b.gi] || 0));
    const nyit = rend.filter(x => e(x) === 'pending');
    const kov = nyit[0];
    const mh = document.getElementById('psMiniH'); if(mh) mh.textContent = (nyitDb('penz') + nyitDb('karr')) || '';
    const ossz = document.getElementById('hlOssz'); if(ossz) ossz.textContent = `${hetSorok(hlFul).length} / ${HET_SOR[hlFul]}`;
    const tip = x => h321C(x.l, x.r);
    const huz = x => `draggable="true" data-name="${esc(x.r.name)}" data-list="${x.l === 'penz' ? 'money' : 'career'}" data-regidx="${x.gi}" title="Húzd a naptárba"`;
    const JEL = { ok: ['g', '✓', 'Lebeszélve'], no: ['p', '✕', 'Nem sikerült'], pending: ['y', '?', 'Még nincs'] };
    const szam = t => { const d = String(t || '').replace(/\D/g, ''); return d.length === 11 && d.startsWith('06') ? `${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : (t || ''); };
    const hely = kov ? nyit.indexOf(kov) + 1 : 0;
    // B elrendezés: fent kis kártya a következő hívandóval, alatta táblázat (név · jegyzet, telefon, típus, eredmény);
    // a sorra kattintva lenyílik a jegyzet és az eredmény (✓ Lebeszélve / ✕ Nem / ⏱ Később)
    const jegy = x => x.r[HET_MEZO[x.l].j] || '';
    const tel = x => x.r.phone ? String(x.r.phone).replace(/\s/g, '') : '';
    // a kiemelt kártyán van minden teendő (jegyzet, eredmény); a listában is szerepel, jelölve
    const lista = rend;
    // avatar a 10 perces füzet soraihoz hasonlóan: monogram, a névből számolt pasztell színnel
    const av = x => { const n = x.r.name || ''; let c = null; try { c = n.trim() ? avatarColor(n) : null; } catch(_){}   // induláskor a paletta még nem kész
        return `<span class="hl-av"${c ? ` style="background:${c.bg};color:${c.fg}"` : ''}>${esc(regInitials(n))}</span>`; };
    const tipSel = x => `<select class="hl-pill hl-tsel${tip(x) ? '' : ' ures'}" data-hltip="${x.l}:${x.gi}" style="width:calc(${(tip(x) || '+ típus').length}ch + 16px)" title="Típus – kattints a módosításhoz" aria-label="Típus"><option value="">+ típus</option>${HET_CEL[x.l].map(([k, n]) => `<option value="${k}"${tip(x) === k ? ' selected' : ''} title="${n}">${k}</option>`).join('')}</select>`;
    const eredGombok = x => `<div class="hl-ered"><button type="button" class="g" data-hl="${x.l}:${x.gi}:ok">✓ Lebeszélve</button><button type="button" class="p" data-hl="${x.l}:${x.gi}:no">✕ Nem</button>${e(x) === 'pending' ? `<button type="button" class="y" data-hlk="${x.gi}">⏱ Később</button>` : `<button type="button" class="y" data-hl="${x.l}:${x.gi}:pending">? Még nincs</button>`}</div>`;
    // kiemelt kártya: a következő hívandó, rajta a jegyzet és az eredmény (✓ Lebeszélve / ✕ Nem / ⏱ Később)
    const kart = kov ? `<div class="hl-kb" ${huz(kov)}><div class="hl-kb-f">${av(kov)}<div class="hl-kb-t"><small>Következő · ${hely} / ${nyit.length}${kes[kov.gi] ? ' · újra' : ''}${kov.l === 'karr' ? ' · Karrier' : ''}</small>
            <div class="hl-kb-n"><b data-hlnev="${kov.gi}">${esc(kov.r.name || '(névtelen)')}</b>${tipSel(kov)}</div>
            <small class="hl-kb-a">${tel(kov) ? `<a href="tel:${esc(tel(kov))}" draggable="false">${esc(szam(kov.r.phone))}</a>` : 'Nincs telefonszám'}</small></div>
            ${tel(kov) ? `<a class="hl-ka-hiv" href="tel:${esc(tel(kov))}" draggable="false" title="Hívás" aria-label="Hívás">📞</a>` : ''}</div>
            <div class="hl-sjm hl-ka"><input type="text" class="hl-jegy" data-hljegy="${kov.l}:${kov.gi}" value="${esc(jegy(kov))}" placeholder="Mi történt? Jegyzet a hívásról… (Enter: mentés)" maxlength="300"><button type="button" data-hljment="${kov.l}:${kov.gi}">Mentés</button></div>
            ${eredGombok(kov)}</div>`
        : `<div class="hl-kesz">${sor.length ? '🎉 Mindenkit felhívtál ezen a héten.' : hlFul === 'karr' ? 'Még nincs TP-vel jelölt MT-jelölt – a 2 órás füzetben jelölhető.' : 'Még nincs TP-vel jelölt ügyfél – a 10 perces füzetben jelölhető.'}</div>`;
    // lista: a 10 perces füzet sorai mintájára kártyasor (avatar · név + típus · alatta telefon és jegyzet · jobbra az eredmény)
    const sorHtml = x => { const j = JEL[e(x)] || JEL.pending, kv = { pending: 'ok', ok: 'no', no: 'pending' }[e(x)], ny = hlJNyit === x.gi;
        return `<div class="hl-li${x === kov ? ' kov' : ''}${ny ? ' ny' : ''}" data-hlsor="${x.gi}" ${huz(x)}>
            <div class="hl-li-f">${av(x)}<div class="hl-li-t"><div class="hl-li1"><b data-hlnev="${x.gi}">${esc(x.r.name || '(névtelen)')}</b>${tipSel(x)}</div>
            <div class="hl-li2">${tel(x) ? `<a href="tel:${esc(tel(x))}" draggable="false" title="Hívás">${esc(szam(x.r.phone))}</a>` : '<span class="hl-mh">Nincs telefonszám</span>'}${jegy(x) ? `<span class="hl-li-j"> · 📝 ${esc(jegy(x))}</span>` : ''}</div></div>
            <button type="button" class="hl-e ${j[0]}" data-hl="${x.l}:${x.gi}:${kv}" title="${j[2]} – kattints a váltáshoz">${j[1]}</button></div>
            ${ny ? `<div class="hl-li-ny"><div class="hl-sjm"><input type="text" class="hl-jegy" data-hljegy="${x.l}:${x.gi}" value="${esc(jegy(x))}" placeholder="Jegyzet a hívásról… (Enter: mentés)" maxlength="300"><button type="button" data-hljment="${x.l}:${x.gi}">Mentés</button></div>
                ${eredGombok(x)}</div>` : ''}</div>`; };
    // Felül nincs külön „Következő” kártya: a lista első nyitott sora a következő. Mindig legalább 10 hívás-hely
    // látszik – az üresek halvány helykitöltők, hogy érződjön: ennyi hívásnak kellene lennie.
    void kart;
    const HL_MIN = 10, hianyzik = Math.max(0, HL_MIN - lista.length), cel = hlFul === 'karr' ? 'ketoras' : 'ugyfelek';
    void cel;
    // az üres helyre kattintva ott helyben felvehető egy új ügyfél / MT-jelölt (név + telefon), rögtön a hívólistára kerül
    const ures = i => hlUjNyit === i ? `<div class="hl-li hl-ures hl-ures-ny" data-hluresi="${i}"><div class="hl-uj-f">
            <input type="search" class="hl-uj-k" data-hlujker placeholder="${hlFul === 'karr' ? 'Keresés a 2 órás füzetben…' : 'Keresés a 10 perces füzetben…'}" value="${esc(hlUjKer)}" maxlength="80" autocomplete="off">
            <div class="hl-uj-tal" data-hlujtal>${hlUjTalalatHtml(hlFul)}</div>
            <div class="hl-uj-g"><button type="button" class="hl-uj-x" data-hlujmegse>Mégse</button></div></div></div>`
        : `<div class="hl-li hl-ures" data-hluresi="${i}" role="button" tabindex="0" title="${hlFul === 'karr' ? 'Új MT-jelölt felvétele' : 'Új ügyfél felvétele'} a hívólistára">
        <div class="hl-li-f"><span class="hl-av hl-av-ures">${lista.length + i + 1}</span><div class="hl-li-t"><div class="hl-li1"><b>Hívás helye</b></div>
        <div class="hl-li2"><span class="hl-mh">+ ${hlFul === 'karr' ? 'jelölt a 2 órás füzetből' : 'ügyfél a 10 perces füzetből'} – kattints</span></div></div><span class="hl-e hl-e-ures">+</span></div></div>`;
    box.innerHTML = `<div class="hl-lista3">${lista.map(sorHtml).join('')}${Array.from({ length: hianyzik }, (_, i) => ures(i)).join('')}</div>`
        + (!nyit.length && sor.length ? '<div class="hl-kesz">🎉 Mindenkit felhívtál ezen a héten.</div>' : '');
}
document.addEventListener('click', e => {
    const k = e.target.closest && e.target.closest('#hlKartya'); if(!k) return;
    if(e.target.closest('[data-hlujmegse]')){ hlUjNyit = null; hlUjKer = ''; hlRender(); return; }
    const vl = e.target.closest('[data-hlujvalaszt]'); if(vl){ hlUjValaszt(vl.dataset.hlujvalaszt); return; }
    const ur = e.target.closest('[data-hluresi]');
    if(ur && !ur.classList.contains('hl-ures-ny')){ hlUjNyit = +ur.dataset.hluresi; hlUjKer = ''; hlUjAkt = 0; hlRender(); setTimeout(() => document.querySelector('#hlKartya [data-hlujker]')?.focus(), 0); return; }
    const tr = e.target.closest('[data-hlsor]');
    if(tr && !e.target.closest('a, button, select, input, [data-hlnev], .hl-li-ny')){ const gi = +tr.dataset.hlsor; hlJNyit = hlJNyit === gi ? null : gi; hlRender();
        setTimeout(() => { const i = document.querySelector('#hlKartya .hl-li-ny input'); if(i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); return; }
    const js = e.target.closest('[data-hljszerk]');
    if(js){ const inp = js.parentElement.querySelector('.hl-jegy'), [l, gi] = inp.dataset.hljegy.split(':'); inp.value = registry[+gi][HET_MEZO[l].j] || ''; inp.focus(); inp.select(); return; }
    const sj = e.target.closest('.hl-sor .hl-sj'); if(sj){ const b = sj.closest('.hl-sor').querySelector('[data-hljnyit]'); if(b) b.click(); return; }
    const jn = e.target.closest('[data-hljnyit]');
    if(jn){ hlJNyit = hlJNyit === +jn.dataset.hljnyit ? null : +jn.dataset.hljnyit; hlRender(); setTimeout(() => { const i = document.querySelector('#hlKartya .hl-sjm input'); if(i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); return; }
    const jm = e.target.closest('[data-hljment]');
    if(jm){ const [l, gi] = jm.dataset.hljment.split(':'), inp = jm.parentElement.querySelector('input'); if(hlJegyMent(l, gi, inp.value)){ hlJNyit = null; hlRender(); } return; }
    const b = e.target.closest('[data-hl]');
    if(b){ const [l, gi, v] = b.dataset.hl.split(':'); const r = registry[+gi]; if(!r) return;
        // ha a kártyán írt jegyzetet, az eredménnyel együtt elmentjük
        const kj = document.querySelector(`#hlKartya .hl-ka [data-hljegy="${l}:${gi}"]`); if(kj && kj.value.trim() !== (r[HET_MEZO[l].j] || '')) hlJegyMent(l, gi, kj.value);
        const nyj = document.querySelector(`#hlKartya .hl-li-ny [data-hljegy="${l}:${gi}"]`); if(nyj && nyj.value.trim() !== (r[HET_MEZO[l].j] || '')) hlJegyMent(l, gi, nyj.value);
        if(b.closest('.hl-li-ny')) hlJNyit = null;
        if(v === 'ok' && (r[HET_MEZO[l].e] || 'pending') !== 'ok') hlCsengo(r);
        r[HET_MEZO[l].e] = v; store.save('sf_registry', registry); persistReg(+gi); renderMoney(); renderCareer(); return; }
    if(e.target.closest('[data-hlcsengo]')){ hlCsengoBeall(e.target.closest('[data-hlcsengo]')); return; }
    const hf = e.target.closest('[data-hlful]');
    if(hf){ try { localStorage.setItem('sf_hlful', hf.dataset.hlful); } catch(_){} hlRender(); return; }
    const kb = e.target.closest('[data-hlk]');
    if(kb){ const kes = hlKesobb(); kes[kb.dataset.hlk] = Date.now(); store.save('sf_hl_kesobb', kes); hlJNyit = null; hlRender(); return; }
    const nv = e.target.closest('[data-hlnev]'); if(nv && typeof ugyModalNyit === 'function') ugyModalNyit(+nv.dataset.hlnev);
});
// ===== Jobb panel: a Hívólista és a Teendők közti húzható elválasztó (az arány eszközönként megmarad) =====
(function(){
    const o = document.getElementById('psOszto'); if(!o) return;
    const hl = () => document.getElementById('hlKartya'), mt = () => document.getElementById('mtKartya');
    const alkalmaz = arany => { const a = hl(), b = mt(); if(!a || !b) return;
        if(!arany){ a.style.removeProperty('flex'); b.style.removeProperty('flex'); return; }
        a.style.setProperty('flex', `${arany} 1 0`, 'important'); b.style.setProperty('flex', `${1 - arany} 1 0`, 'important'); };
    let mentett = 0; try { mentett = parseFloat(localStorage.getItem('sf_ps_arany')) || 0; } catch(_){}
    if(mentett > 0.1 && mentett < 0.9) alkalmaz(mentett);
    o.addEventListener('pointerdown', e => {
        const a = hl(), b = mt(); if(!a || !b) return; e.preventDefault();
        const fent = a.getBoundingClientRect().top, ossz = a.getBoundingClientRect().height + b.getBoundingClientRect().height;
        document.body.classList.add('ps-osztas'); o.setPointerCapture(e.pointerId);
        const mozog = ev => { const h = Math.min(ossz - 120, Math.max(120, ev.clientY - fent)); mentett = h / ossz; alkalmaz(mentett); };
        const vege = () => { document.body.classList.remove('ps-osztas'); o.removeEventListener('pointermove', mozog); o.removeEventListener('pointerup', vege); o.removeEventListener('pointercancel', vege);
            try { localStorage.setItem('sf_ps_arany', String(mentett.toFixed(3))); } catch(_){} };
        o.addEventListener('pointermove', mozog); o.addEventListener('pointerup', vege); o.addEventListener('pointercancel', vege);
    });
    o.addEventListener('dblclick', () => { mentett = 0; alkalmaz(0); try { localStorage.removeItem('sf_ps_arany'); } catch(_){} });
    // A Hívólista (3-2-1) vagy a Teendők összecsukható: akkor csak a fejléce marad, a másik kitölti a helyet.
    const sv = document.getElementById('sideViewSikerfuzet');
    let csuk = ''; try { csuk = localStorage.getItem('sf_ps_csuk') || ''; } catch(_){}
    const csukAlk = () => { if(!sv) return;
        sv.classList.toggle('ps-csuk-hl', csuk === 'hl'); sv.classList.toggle('ps-csuk-mt', csuk === 'mt');
        sv.querySelectorAll('[data-pskart]').forEach(b => { const on = b.dataset.pskart === csuk; b.classList.toggle('on', on); b.setAttribute('aria-expanded', String(!on)); });
        if(csuk) alkalmaz(0); else if(mentett > 0.1 && mentett < 0.9) alkalmaz(mentett); };
    csukAlk();
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#sideViewSikerfuzet [data-pskart]'); if(!b) return;
        e.stopPropagation(); csuk = csuk === b.dataset.pskart ? '' : b.dataset.pskart; try { localStorage.setItem('sf_ps_csuk', csuk); } catch(_){} csukAlk(); });
})();
// Hívólista: a típus (E/TA/SZ, F1/F2) a sorban módosítható
document.addEventListener('change', e => {
    const t = e.target.closest && e.target.closest('select[data-hltip]'); if(!t) return;
    const [l, gi] = t.dataset.hltip.split(':'); const r = registry[+gi]; if(!r) return;
    if(t.value) r[HET_MEZO[l].c] = t.value; else delete r[HET_MEZO[l].c];
    store.save('sf_registry', registry); persistReg(+gi); renderMoney(); renderCareer();
});
document.addEventListener('dragstart', e => {
    const el = e.target.closest && e.target.closest('#hlKartya [data-regidx]'); if(!el) return;
    e.dataTransfer.setData('text/plain', JSON.stringify({ name: el.dataset.name, list: el.dataset.list, regidx: +el.dataset.regidx }));
    e.dataTransfer.effectAllowed = 'copy';
});
// ===== RENDER: KARRIEREM (a 2 órás füzet TP jelöléséből) =====
function renderCareer(){ sav321Render('karr', 'careerTable', 'careerDb', 'Nincs TP-vel jelölt karrier-jelölt – a 2 órás füzetben jelölhető.'); hlRender(); }
function cycleRes(v){ return v==='pending'?'ok':(v==='ok'?'no':'pending'); }
// ===== RENDER: INFO RÉSZTVEVŐK =====
// egy INFO-résztvevő neve (a régi lista szövegeket, az új { n: név, v: vezető tag-id, vn: vezető neve } objektumokat tárol)
const infoNev = x => x && typeof x === 'object' ? String(x.n || '') : String(x || '');
function renderInfo(){
    const el = document.getElementById('infoList'); if(!el) return;
    if(editMode.info){
        el.className = 'info-edit-wrap';
        el.innerHTML = info.map((n,i)=>`<div class="info-edit-row">
            <span class="info-num">${i+1}</span>
            <input data-i="${i}" data-f="name" value="${esc(infoNev(n))}" placeholder="Név">
            <button class="row-del" data-del="${i}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button>
        </div>`).join('') + `<div style="padding-top:6px;"><button class="add-row" data-add="1">+ Új résztvevő</button></div>`;
    } else {
        el.className = 'info-list';
        el.innerHTML = info.length ? info.map((n,i)=>`<a href="#">
            <span class="info-num">${i+1}</span><span class="info-name">${esc(infoNev(n))}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg></a>`).join('')
            : `<a href="#" style="color:var(--muted);">Nincs résztvevő.</a>`;
    }
}

// ===== EDIT TOGGLE =====
// Az "INFO résztvevők" megosztott csapatlista, ezért minden mentés a felhőbe is
// eljut (window.sfSaveInfoParticipants – a modul-script hidalja a config/app-hoz),
// hogy minden munkatárs ugyanazt lássa, ne csak a saját böngészőjében élő másolatot.
function syncInfoToCloud(){
    if (typeof window.sfSaveInfoParticipants === 'function') window.sfSaveInfoParticipants(info);
}
const cfg = {
    info:   { arr:()=>info,   set:v=>info=v,   key:'sf_info',   render:renderInfo,   btn:'infoEditBtn',   blank:()=>'',   sync:syncInfoToCloud },
};
function toggleEdit(which){
    editMode[which] = !editMode[which];
    const btn = document.getElementById(cfg[which].btn);
    btn.innerHTML = editMode[which]
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg> Kész'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg> Szerkesztés';
    if(!editMode[which]){ store.save(cfg[which].key, cfg[which].arr()); cfg[which].sync && cfg[which].sync(); }
    cfg[which].render();
}
// A modul-script hívja meg, amikor a megosztott "INFO résztvevők" lista
// megérkezett/frissült a felhőből (config/app.infoParticipants).
window.sfSetInfo = function(list){
    info = Array.isArray(list) ? list : [];
    store.save('sf_info', info);
    if (!editMode.info) renderInfo();
};

// ===== EDIT EVENT DELEGATION =====
function wire(containerId, which){
    const el = document.getElementById(containerId); if(!el) return;
    el.addEventListener('input', e=>{
        const t = e.target;
        if(t.dataset.i === undefined || !t.dataset.f) return;
        const arr = cfg[which].arr();
        const i = +t.dataset.i;
        if(which === 'info'){ if(arr[i] && typeof arr[i] === 'object') arr[i].n = t.value; else arr[i] = t.value; }
        else arr[i][t.dataset.f] = t.value;
    });
    el.addEventListener('change', e=>{
        const t = e.target;
        if(t.tagName === 'SELECT' && t.dataset.f === 'res'){
            cfg[which].arr()[+t.dataset.i].res = t.value;
            store.save(cfg[which].key, cfg[which].arr());
            cfg[which].render();
        }
    });
    el.addEventListener('click', e=>{
        const del = e.target.closest('[data-del]');
        const add = e.target.closest('[data-add]');
        if(del){
            const arr = cfg[which].arr(); arr.splice(+del.dataset.del, 1);
            store.save(cfg[which].key, arr); cfg[which].sync && cfg[which].sync(); cfg[which].render();
        } else if(add){
            const arr = cfg[which].arr(); arr.push(cfg[which].blank());
            store.save(cfg[which].key, arr); cfg[which].sync && cfg[which].sync(); cfg[which].render();
        }
    });
}
wire('infoList','info');

// Eredmény váltás kattintással (PÉNZEM / KARRIEREM) – a helyi mentés mellett
// a Firestore-ba is el kell jutnia (persistReg), különben a következő
// szinkronizáláskor (pl. egy sima oldalfrissítéskor) a felhőből visszatöltött,
// e nélkül a mező nélküli rekord felülírja a csak helyben elmentett váltást.
// Oldalsáv: Pénzem / Karrierem fül, Feladatok fül
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-sbful]'); if(!b) return;
    const d = b.closest('.ps-321'); d.querySelectorAll('[data-sbful]').forEach(x => x.classList.toggle('on', x === b));
    d.querySelectorAll('[data-sblap]').forEach(x => { x.hidden = x.dataset.sblap !== b.dataset.sbful; });
    try { localStorage.setItem('sf_sb321', b.dataset.sbful); } catch(_){}
});
try { const f = localStorage.getItem('sf_sb321'); if(f === 'karr') setTimeout(() => document.querySelector('[data-sbful="karr"]')?.click(), 0); } catch(_){}
// Oldalsáv 3-2-1: ugyanazok a mezők, mint a Havi terv „Aktuális hét” nézetében (jegyzet, típus, mire, eredmény)
['moneyTable', 'careerTable'].forEach(id => {
    const tb = document.getElementById(id);
    tb.addEventListener('click', e=>{
        const nv=e.target.closest('.s3-n');
        if(nv && !e.target.closest('input, select, a, button')){ const tr=nv.closest('tr[data-regidx]'); if(tr && typeof ugyModalNyit === 'function') ugyModalNyit(+tr.dataset.regidx); return; }
        const rb=e.target.closest('[data-h321r]');
        if(rb){ const [l, gi, v]=rb.dataset.h321r.split(':'); const r=registry[+gi]; if(!r) return;
            r[HET_MEZO[l].e]=v; store.save('sf_registry', registry); persistReg(+gi); (l === 'penz' ? renderMoney : renderCareer)(); return; }
        const ee=e.target.closest('[data-h321e]'); if(!ee) return;
        const [l, gi]=ee.dataset.h321e.split(':'); const r=registry[+gi]; if(!r) return; const k=HET_MEZO[l].e;
        r[k]=cycleRes(r[k]||'pending'); ee.innerHTML=resBadge(r[k]); store.save('sf_registry', registry); persistReg(+gi);
    });
    tb.addEventListener('input', e=>{
        const t=e.target.closest('[data-h321]'); if(!t) return;
        const [l, gi, f]=t.dataset.h321.split(':'); const r=registry[+gi]; if(!r) return;
        r[HET_MEZO[l][f]]=t.value; if(t.classList.contains('h321-cel') || t.classList.contains('s3-tip')) t.dataset.v=t.value;
        clearTimeout(window.__s321T); window.__s321T=setTimeout(()=>{ store.save('sf_registry', registry); persistReg(+gi); }, t.tagName==='SELECT' ? 0 : 600);
    });
    tb.addEventListener('focusout', ()=> setTimeout(()=>{ if(!sav321Szerk(tb)) (id === 'moneyTable' ? renderMoney : renderCareer)(); }, 0));
    tb.closest('.sav-321')?.addEventListener('click', e=>{ const b=e.target.closest('[data-s3sz]'); if(!b) return;
        const [l, k]=b.dataset.s3sz.split(':'); sav321Szuro[l]=k; (l === 'penz' ? renderMoney : renderCareer)(); });
});

// ===== Ügyfél-adatlap modálban (a 3-2-1 listákból) =====
// A 10 perces / 2 órás füzet saját kinyitott adatlapját mutatjuk modálban: a kezelők ugyanazok
// (a regExpandedIdx / ketorasExpandedIdx alapján), így minden mező ugyanúgy ment.
let ugyM = null;   // { gi, ket, elozo }
function ugyModalRajz(){
    if(!ugyM) return;
    const ov = document.getElementById('ugyModal'), reg = document.getElementById('ugyMReg'), ket = document.getElementById('ugyMKet');
    const nyitott = ugyM.ket ? ketorasExpandedIdx : regExpandedIdx;
    if(nyitott !== ugyM.gi || !registry[ugyM.gi]){ ugyModalZar(true); return; }   // az adatlapon belül bezárták / átkerült
    const a = document.activeElement; if(a && ov.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;
    const gorg = ov.querySelector('.ugy-m').scrollTop;
    // ugyanaz a kártyás adatlap, mint a füzetek oldalpanelében
    reg.innerHTML = ugyM.ket ? '' : regCardDetailMobil(ugyM.gi, true);
    ket.innerHTML = ugyM.ket ? ketCardDetailMobil(ugyM.gi, true) : '';
    ov.querySelector('.ugy-m').classList.toggle('szeles', typeof adlSzeles !== 'undefined' && adlSzeles);
    ov.querySelector('.ugy-m').scrollTop = gorg;
}
function ugyModalNyit(gi){
    const r = registry[gi]; if(!r) return;
    if(ugyM) ugyModalZar(true);
    const ket = !!r.mt;
    ugyM = { gi, ket, elozo: ket ? ketorasExpandedIdx : regExpandedIdx };
    if(ket){ ketorasExpandedIdx = gi; ketDetailTab = ''; } else { regExpandedIdx = gi; regDetailTab = ''; }
    if(typeof cliMarkSeen === 'function') cliMarkSeen(gi);
    document.getElementById('ugyModal').hidden = false; document.body.classList.add('ugy-m-nyitva');
    ugyModalRajz();
}
function ugyModalZar(csendes){
    if(!ugyM) return;
    const { ket, elozo, gi } = ugyM; ugyM = null;
    document.getElementById('ugyModal').hidden = true; document.body.classList.remove('ugy-m-nyitva');
    document.getElementById('ugyMReg').innerHTML = ''; document.getElementById('ugyMKet').innerHTML = '';
    if(ket){ if(ketorasExpandedIdx === gi) ketorasExpandedIdx = elozo; } else if(regExpandedIdx === gi) regExpandedIdx = elozo;
    if(!csendes){ renderRegistry(); if(typeof renderKetorasList === 'function') renderKetorasList(); }
    refreshMoneyCareer();
}
document.getElementById('ugyModal').addEventListener('click', e => { if(e.target.id === 'ugyModal' || e.target.closest('[data-ugymzar]')) ugyModalZar(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && ugyM && !document.querySelector('.modal-overlay:not(#ugyModal):not([hidden])')) ugyModalZar(); });
// a füzetek újrarajzolásakor a modál is frissül (fülváltás, jelölők, státusz…)
{ const rr = renderRegistry; renderRegistry = function(){ const v = rr.apply(this, arguments); if(ugyM && !ugyM.ket) ugyModalRajz(); return v; }; }
window.addEventListener('load', () => { if(typeof renderKetorasList !== 'function') return; const rk = renderKetorasList;
    renderKetorasList = function(){ const v = rk.apply(this, arguments); if(ugyM && ugyM.ket) ugyModalRajz(); return v; }; });

// ===== DRAG: PÉNZEM / KARRIEREM sor húzása a naptárba =====
function enableRowDrag(tbodyId){
    const el = document.getElementById(tbodyId);
    el.addEventListener('dragstart', e=>{
        const tr = e.target.closest('tr[data-name]');
        if(!tr){ return; }
        const payload = { name: tr.dataset.name, list: tr.dataset.list, regidx: +tr.dataset.regidx };
        e.dataTransfer.setData('text/plain', JSON.stringify(payload));
        e.dataTransfer.effectAllowed = 'copy';
        // Húzás közben csak a név látszódjon (nem a teljes sor)
        const ghost = document.createElement('div');
        ghost.textContent = tr.dataset.name;
        ghost.style.cssText = 'position:absolute;top:-1000px;left:-1000px;padding:6px 12px;background:#1f5fd0;color:#fff;border-radius:8px;font-size:12px;font-weight:600;box-shadow:0 4px 12px rgba(15,47,95,.3);';
        document.body.appendChild(ghost);
        e.dataTransfer.setDragImage(ghost, 12, 12);
        setTimeout(() => ghost.remove(), 0);
    });
}
enableRowDrag('moneyTable');
enableRowDrag('careerTable');

// Telefonon a 10 perces / 2 órás füzetben a szűrő-kereső sáv lefelé görgetve és ügyfél megnyitásakor elbújik, felfelé görgetve visszajön.
(function(){
    let utolso = window.scrollY, csendIg = 0;
    const lap = () => ['ugyfelek', 'ketoras'].some(p => { const e = document.getElementById('page-' + p); return e && !e.hidden; });
    const mob = () => window.matchMedia('(max-width:760px)').matches;
    const rejt = b => document.body.classList.toggle('regbar-rejt', !!b);
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        if(!mob() || !lap()){ rejt(false); utolso = y; return; }
        if(Date.now() < csendIg){ utolso = y; return; }
        if(y < 30) rejt(false);
        else if(y > utolso + 6) rejt(true);
        else if(y < utolso - 6) rejt(false);
        if(Math.abs(y - utolso) > 6) utolso = y;
    }, { passive: true });
    document.addEventListener('click', e => {
        if(!mob() || !lap()) return;
        const sor = e.target.closest('[data-open], [data-ketopen]');
        if(sor && !e.target.closest('.rc.open .rc-detail, .rc.open .rcm, .reg-bar')){ csendIg = Date.now() + 700; setTimeout(() => rejt(true), 0); }
    });
    // lapváltáskor alaphelyzet
    document.addEventListener('click', e => { if(e.target.closest('.nav a[data-page], .mobile-bar a, [data-page]')) rejt(false); }, true);
})();

// Sikerfüzet oldal: a jobb oldalsáv szélessége a bal szélén (középen a fogantyú) húzva állítható; dupla kattintás: alapméret.
(function(){
    const fog = document.getElementById('sideMeretezo'), cont = fog && fog.closest('.content'); if(!fog || !cont) return;
    const MIN = 340, MAX = 820;
    try { const w = +localStorage.getItem('sf_side_w'); if(w >= MIN && w <= MAX) cont.style.setProperty('--side-w', w + 'px'); } catch(_){}
    const ujraMer = () => { window.dispatchEvent(new Event('resize')); if(typeof window.sfCalUjraMer === 'function') window.sfCalUjraMer(); };
    fog.addEventListener('pointerdown', e => {
        if(e.button > 0) return; e.preventDefault();
        document.body.classList.add('side-meretez');
        const r = cont.getBoundingClientRect();
        const mozog = ev => { const max = Math.max(MIN, Math.min(MAX, r.width - 480)); cont.style.setProperty('--side-w', Math.round(Math.max(MIN, Math.min(max, r.right - ev.clientX))) + 'px'); };
        const vege = () => {
            window.removeEventListener('pointermove', mozog); window.removeEventListener('pointerup', vege); window.removeEventListener('pointercancel', vege);
            document.body.classList.remove('side-meretez');
            try { localStorage.setItem('sf_side_w', parseInt(cont.style.getPropertyValue('--side-w'), 10) || ''); } catch(_){}
            ujraMer();
        };
        window.addEventListener('pointermove', mozog); window.addEventListener('pointerup', vege); window.addEventListener('pointercancel', vege);
    });
    fog.addEventListener('dblclick', () => { cont.style.removeProperty('--side-w'); try { localStorage.removeItem('sf_side_w'); } catch(_){} ujraMer(); });
})();

// A naptárba mentés utáni kezdeti eredmény (az esemény állapotától függően).
window.sfMarkResult = function(list, regIdx, result){
    const r = registry[regIdx]; if(!r) return;
    if(list === 'money') r.resPenz = result || 'ok';
    else if(list === 'career') r.resKarrier = result || 'ok';
    else return;
    store.save('sf_registry', registry);
    renderMoney(); renderCareer();
};

// Egy naptári esemény ✅/❌/(nincs) állapotváltása alapján frissíti a hozzá
// kötött ügyfél-sor (PÉNZEM/KARRIEREM) eredményét, ha az eseményhez el volt
// mentve a kapcsolat (extendedProperties.private.sfList/sfRegId).
window.sfApplyResultFromEvent = function(ev, result){
    const priv = ev && ev.extendedProperties && ev.extendedProperties.private;
    if (!priv || !priv.sfList) return;
    let idx = -1;
    if (priv.sfRegId){
        idx = registry.findIndex(r => r.id != null && String(r.id) === priv.sfRegId);
    }
    if (idx < 0 && priv.sfRegIdx !== undefined && priv.sfRegIdx !== "" && registry[+priv.sfRegIdx]){
        idx = +priv.sfRegIdx;
    }
    if (idx < 0) return;
    const r = registry[idx];
    if (priv.sfList === 'money') r.resPenz = result;
    else if (priv.sfList === 'career') r.resKarrier = result;
    else return;
    store.save('sf_registry', registry);
    persistReg(idx);
    renderMoney(); renderCareer();
};

// ===== Lebeszélt időpont a TP-s ügyfeleknél (a Telefonparty oldalhoz) =====
// A munkatárs naptárából: ha egy esemény a 3-2-1 listából lett behúzva (sfRegId), vagy a címében benne van
// a TP-s ügyfél neve és egy (E) / (TA) / (SZ) jelölés, az ügyfél rekordjára felírjuk: r.tpIdopont = { at, cim }.
// A rekord a közös adatbázisba megy, így a vezető a Telefonparty oldalon a csapattagokét is látja.
window.sfTpIdopontSync = function(items, tol, ig, torolhet){
    if(!Array.isArray(items)) return;
    const me = window.sfCurrentUser || {};
    const nk = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    // jelöltek: a saját TP-s ügyfeleim (registry) + vezetőként a csapat TP-s ügyfelei (sfAllClients) – a közös naptárakban az ő eseményeik is ott lehetnek
    const jeloltek = [], latott = new Set();
    registry.forEach((r, i) => { if(r && r.tp && !r.mt && nk(r.name).split(' ').length >= 2){ jeloltek.push({ r, i, sajat: !r.ownerUid || !me.uid || r.ownerUid === me.uid }); if(r.id) latott.add(r.id); } });
    (window.sfAllClients || []).forEach(r => { if(r && r.tp && !r.mt && r.id && !latott.has(r.id) && nk(r.name).split(' ').length >= 2){ jeloltek.push({ r, i: -1, sajat: false }); latott.add(r.id); } });
    if(!jeloltek.length) return;
    const talalt = new Map();   // jelölt -> { at, cim }
    for(const ev of items){
        if(!ev || ev.status === 'cancelled' || !ev.start || !ev.start.dateTime) continue;
        const cim = String(ev.summary || ''); if(/^\s*❌/.test(cim)) continue;          // elmaradt
        const priv = (ev.extendedProperties && ev.extendedProperties.private) || {};
        let j = null;
        if(priv.sfList === 'money' && priv.sfRegId) j = jeloltek.find(x => x.r.id != null && String(x.r.id) === priv.sfRegId) || null;
        // a címben benne van az ügyfél teljes neve (ékezet- és írásjel-függetlenül); a leghosszabb egyező név nyer
        if(!j){ const c = ' ' + nk(cim) + ' '; let leg = 0; for(const x of jeloltek){ const n = nk(x.r.name); if(n.length > leg && c.includes(' ' + n + ' ')){ j = x; leg = n.length; } } }
        if(!j) continue;
        const at = ev.start.dateTime, v = talalt.get(j);
        if(!v || at > v.at) talalt.set(j, { at, cim: cim.replace(/^\s*✅\s*/, '') });
    }
    const t0 = tol instanceof Date ? tol.toISOString() : '', t1 = ig instanceof Date ? ig.toISOString() : '';
    let mentes = false;
    jeloltek.forEach(x => {
        const r = x.r, uj = talalt.get(x), regi = r.tpIdopont;
        let kell = null;
        if(uj && (!regi || regi.at !== uj.at && (uj.at > regi.at || (regi.at >= t0 && regi.at < t1)))) kell = uj;          // új vagy áthelyezett
        else if(torolhet && x.sajat && !uj && regi && t0 && regi.at >= t0 && regi.at < t1) kell = false;                                 // a saját naptáramban a lekért időszakban már nincs meg
        if(kell === null) return;
        if(kell) r.tpIdopont = kell; else delete r.tpIdopont;
        if(x.i >= 0) mentes = true;
        if(r.id && typeof window.sfSaveClient === 'function') window.sfSaveClient(r.id, { tpIdopont: kell || null });
    });
    if(mentes) store.save('sf_registry', registry);
};

// (A "Következő INFO" kártyát a modul-script tölti fel a megosztott config alapján.)

// ===== JOBB OLDALI RAIL NÉZETVÁLTÁS (Sikerfüzet / Info / Feladatok) =====
// Egy már aktív rail-fülre újra kattintva a jobb oldali panel össze-/
// kinyílik, a naptár pedig kitölti a felszabaduló helyet.
const SF_SIDE_VIEWS = {
    mainap:     { view: 'sideViewMaiNap',     btn: 'railBtnMaiNap', onShow: () => { if (typeof window.sfMaiFrissit === 'function') window.sfMaiFrissit(); } },
    sikerfuzet: { view: 'sideViewSikerfuzet', btn: 'railBtnSikerfuzet', onShow: () => refreshMoneyCareer() },
    terv:       { view: 'sideViewTerv',       btn: 'railBtnTerv', onShow: () => renderPlan() },
    info:       { view: 'sideViewInfo',       btn: 'railBtnInfo' },
    feladatok:  { view: 'sideViewFeladatok',  btn: 'railBtnFeladatok', onShow: () => { if (typeof window.sfShowRailFeladatok === 'function') window.sfShowRailFeladatok(); } },
};
// kesleltet: az induló híváskor a nézet kirajzolása csak a szkript végigfutása után jön –
// a Heti terv (renderPlan) olyan konstansokat használ (HAVI_METRICS, HAVI_ICONS), amelyek
// a fájlban később jönnek létre; korábban ez induláskor hibát dobott, és leállította a
// teljes induló szkriptet (a bal oldali menü sem kapott kattintás-kezelőt).
// A kezdőlap jobb oldala egyetlen oszlop (3-2-1 + Feladatok); az Info a bal menüben saját lapot kapott
(function(){
    const at = () => { const v = document.getElementById('sideViewInfo'); if(!v) return;
        const fontos = [...v.querySelectorAll(':scope > section')].find(k => k.querySelector('#importantInfos'));
        // a Fontos infók egy ablakba kerül (a bal menü ⓘ gombja nyitja)
        let ov = document.getElementById('fiOv');
        if(!ov){ ov = document.createElement('div'); ov.id = 'fiOv'; ov.className = 'modal-overlay fi-ov'; ov.hidden = true;
            ov.innerHTML = '<div class="modal fi-m" role="dialog" aria-label="Fontos infók"><div class="fi-fej"><b>Fontos infók</b><button type="button" data-fizar aria-label="Bezárás">✕</button></div><div class="fi-b"></div></div>';
            document.body.appendChild(ov);
            ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-fizar]')) ov.hidden = true; });
            document.addEventListener('keydown', e => { if(e.key === 'Escape') ov.hidden = true; }); }
        const lista = document.getElementById('importantInfos'); if(lista) ov.querySelector('.fi-b').appendChild(lista);
        if(fontos) fontos.remove(); };
    document.addEventListener('click', e => { if(e.target.closest && e.target.closest('#navFontos')){ const ov = document.getElementById('fiOv'); if(ov) ov.hidden = false; } });
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', at); else at();
    setTimeout(() => { try { store.save('sf_side_collapsed', false); window.sfSelectView && window.sfSelectView('sikerfuzet', true); } catch(_){} }, 0);
})();
window.sfSelectView = function(v, kesleltet){
    const panel = document.getElementById('sidePanel');
    const content = document.querySelector('.content');
    const target = SF_SIDE_VIEWS[v] ? v : 'sikerfuzet';
    const targetBtn = document.getElementById(SF_SIDE_VIEWS[target].btn);
    const alreadyActive = targetBtn && targetBtn.classList.contains('active');
    if(alreadyActive && !kesleltet && panel && !panel.classList.contains('collapsed')){   // induláskor (kesleltet) nem csukjuk össze
        panel.classList.add('collapsed');
        if(content) content.classList.add('side-collapsed');
        store.save('sf_side_collapsed', true);
        return;
    }
    if(panel && panel.classList.contains('collapsed')){
        panel.classList.remove('collapsed');
        if(content) content.classList.remove('side-collapsed');
        store.save('sf_side_collapsed', false);
    }
    Object.keys(SF_SIDE_VIEWS).forEach(k => {
        const cfg = SF_SIDE_VIEWS[k];
        const el = document.getElementById(cfg.view), btn = document.getElementById(cfg.btn);
        if(el) el.hidden = (k !== target);
        if(btn) btn.classList.toggle('active', k === target);
    });
    store.save('sf_side_view', target);
    const show = SF_SIDE_VIEWS[target].onShow;
    if(show){
        // egy panel hibája se vigye magával az egész oldalt
        const fut = () => { try { show(); } catch(e){ console.warn('Oldalpanel (' + target + '):', e); } };
        if(kesleltet) setTimeout(fut, 0); else fut();
    }
};
// a Mai nap új fül: egyszer (a bevezetésekor) mindenkinél ez nyílik meg
// a Mai nap panel megszűnt: aki azon hagyta, a Sikerfüzetet kapja
if(store.load('sf_side_view', 'sikerfuzet') === 'mainap') store.save('sf_side_view', 'sikerfuzet');
sfSelectView(store.load('sf_side_view', 'sikerfuzet'), true);
// egyszeri javítás: a Mai nap kivétele után induláskor tévesen összecsukódott (és így mentődött) az oldalsáv
if(!store.load('sf_side_fix1', false)){ store.save('sf_side_fix1', true); store.save('sf_side_collapsed', false); }
if(store.load('sf_side_collapsed', false)){
    const p = document.getElementById('sidePanel'), c = document.querySelector('.content');
    if(p) p.classList.add('collapsed');
    if(c) c.classList.add('side-collapsed');
}

// Telefonon a Sikerfüzet kezdőlap oldalsó paneljei a felső sáv ikonjaiból nyílnak alsó lapként.
(function(){
    const zar = () => { document.body.classList.remove('sf-mob-oldal'); document.getElementById('mbOldalHatter')?.remove();
        document.querySelectorAll('[data-mboldal]').forEach(b => b.classList.remove('on')); };
    document.addEventListener('click', e => {
        if(e.target.id === 'mbOldalHatter'){ zar(); return; }
        const b = e.target.closest('[data-mboldal]'); if(!b) return;
        const v = b.dataset.mboldal, nyitva = document.body.classList.contains('sf-mob-oldal');
        if(nyitva && b.classList.contains('on')){ zar(); return; }
        const panel = document.getElementById('sidePanel');
        if(panel && panel.classList.contains('collapsed')){ panel.classList.remove('collapsed'); document.querySelector('.content')?.classList.remove('side-collapsed'); }
        const btn = document.getElementById(SF_SIDE_VIEWS[v].btn);
        if(btn && btn.classList.contains('active')){ const show = SF_SIDE_VIEWS[v].onShow; if(show) try { show(); } catch(err){} }
        else sfSelectView(v);
        document.querySelectorAll('[data-mboldal]').forEach(x => x.classList.toggle('on', x === b));
        if(!nyitva){ const h = document.createElement('div'); h.id = 'mbOldalHatter'; const cs = document.querySelector('#page-home .col-side'); (cs?.parentNode || document.body).insertBefore(h, cs || null); document.body.classList.add('sf-mob-oldal'); }
        const cs = document.querySelector('#page-home .col-side'); if(cs) cs.scrollTop = 0;
    });
    // másik oldalra lépve vagy széles képernyőn ne maradjon nyitva
    document.addEventListener('click', e => { if(e.target.closest('.nav a[data-page]')) zar(); });
    window.addEventListener('resize', () => { if(innerWidth > 1000) zar(); });
})();

// ===== ÖSSZECSUKHATÓ MENÜCSOPORTOK =====
// A csoportcímre kattintva nyílik/csukódik; alapból csak az aktív oldal csoportja
// van nyitva. A nyitott csoportokat megjegyezzük (sf_navnyit). A Jegyzetek az OVB
// részben az Eszközökhöz, privátban a Gondolatokhoz tartozik.
(function(){
    const nav = document.querySelector('.sidebar .nav:not(.sidebar-extlinks)'); if(!nav) return;
    const IK = {
        terv:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
        ugyf:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
        csap:'<path d="M3 20h18"/><rect x="5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="7" width="3" height="10" rx="1"/><rect x="16" y="4" width="3" height="13" rx="1"/>',
        eszk:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
        link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
        vez:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/>',
        fejl:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
        test:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
        gond:'<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>',
        elet:'<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 14.5c3 0 6 1.5 6 5"/>'
    };
    const CH = '<svg class="ng-ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
    const grps = [...nav.querySelectorAll('.nav-grp[data-navcsop]')];
    grps.forEach(g => {
        const k = g.dataset.navcsop, cim = g.textContent.trim();
        g.classList.add('ng'); g.setAttribute('role', 'button'); g.tabIndex = 0;
        g.innerHTML = `<svg class="ng-ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IK[k] || ''}</svg><span class="nav-label">${cim}</span><i class="ng-pont"></i><span class="ng-n"></span>${CH}`;
    });
    // csoportkártyák: minden csoport (fejléc + pontjai) egy dobozba kerül; a csoport nélküli fő pontok (Áttekintés, Feladatok…) is egy dobozba
    const kcs = {};
    const dobozOf = (k, ter) => { if(!kcs[k]){ const d = document.createElement('div'); d.className = 'nav-kcs'; d.dataset.kcs = k; if(ter) d.dataset.ter = ter; kcs[k] = d; } return kcs[k]; };
    [...nav.children].forEach(el => {
        let k = null, ter = el.dataset ? el.dataset.ter : '';
        if(el.matches('.nav-grp[data-navcsop]')) k = el.dataset.navcsop;
        else if(el.matches('a[data-page], a[data-navcs]')) k = el.dataset.page === 'jegyzetek' ? 'eszk' : (el.dataset.navcs || 'fo-' + ter);
        if(!k) return;
        const d = dobozOf(k, ter === 'mind' ? '' : ter);
        if(!d.parentNode) nav.insertBefore(d, el);
        d.appendChild(el);
    });
    // a csukott/nyitott állapot: alapból minden csoport nyitva, csak az Eszközök és a Vezetői csukva
    let nyit = store.load('sf_navnyit2', null);
    if(!nyit){ nyit = {}; grps.forEach(g => { nyit[g.dataset.navcsop] = !['eszk', 'vez'].includes(g.dataset.navcsop); }); store.save('sf_navnyit2', nyit); }
    const csopOf = a => a.dataset.navcs || (a.dataset.page === 'jegyzetek' ? (document.body.classList.contains('sf-privat') ? 'gond' : 'eszk') : '');
    // Lapos menü: minden pont mindig látszik, a csoportnév csak kis felirat (nincs lenyitás).
    const LAPOS = false;
    if(LAPOS){ nav.classList.add('lapos'); grps.forEach(g => { g.removeAttribute('role'); g.removeAttribute('tabindex'); }); }
    let fut = false;
    const frissit = () => {
        fut = false;
        const links = [...nav.querySelectorAll('a[data-page], a[data-vizsgak]')];
        const akt = links.find(a => a.classList.contains('active'));
        const aktCs = akt ? csopOf(akt) : '';
        // a Jegyzetek az aktuális rész csoportjának dobozába kerül (céges: Eszközök, magán: Gondolatok)
        const jg = links.find(a => a.dataset.page === 'jegyzetek'), jd = jg && kcs[csopOf(jg)];
        if(jd && jg.parentNode !== jd){ const fej = jd.querySelector('.nav-grp'); if(fej) fej.after(jg); else jd.prepend(jg); }
        grps.forEach(g => {
            const k = g.dataset.navcsop;
            const tagok = links.filter(a => csopOf(a) === k);
            const priv = document.body.classList.contains('sf-privat');
            const lathato = tagok.filter(a => !a.hidden && !a.classList.contains('nav-belso') && a.dataset.ter !== (priv ? 'ovb' : 'priv'));
            const ny = LAPOS || !!nyit[k];
            tagok.forEach(a => { if(!a.classList.contains('ng-al')) a.classList.add('ng-al'); if(a.classList.contains('ng-zart') === ny) a.classList.toggle('ng-zart', !ny); });
            // csak a valódi változást írjuk vissza: a menüt figyelő MutationObserver különben minden képkockában újra lefuttatná
            const kap = (el, c, v) => { if(el.classList.contains(c) !== v) el.classList.toggle(c, v); };
            kap(g, 'nyit', ny);
            kap(g, 'van-akt', tagok.includes(akt));
            kap(g, 'van-jel', tagok.some(a => a.querySelector('.nav-badge:not([hidden])')));
            const n = g.querySelector('.ng-n'), db = String(lathato.length || '');
            if(n && n.textContent !== db) n.textContent = db;
            if(g.getAttribute('aria-expanded') !== String(ny)) g.setAttribute('aria-expanded', String(ny));
        });
        // A Jegyzetek csak az aktuális rész csoportjába tartozik.
        links.forEach(a => { if(!csopOf(a) && (a.classList.contains('ng-al') || a.classList.contains('ng-zart'))) a.classList.remove('ng-al', 'ng-zart'); });
    };
    const kesobb = () => { if(!fut){ fut = true; requestAnimationFrame(frissit); } };
    const valt = g => {
        const k = g.dataset.navcsop; nyit = nyit || {};
        nyit[k] = !nyit[k]; store.save('sf_navnyit2', nyit); frissit();
    };
    nav.addEventListener('click', e => { const g = e.target.closest('.nav-grp.ng'); if(g && !LAPOS) valt(g); });
    nav.addEventListener('keydown', e => { const g = e.target.closest('.nav-grp.ng'); if(g && !LAPOS && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); valt(g); } });
    // Ha egy csukott csoport oldalára jutunk (pl. másik oldalról ugrással), kinyitjuk.
    let elozoAkt = null;
    new MutationObserver(() => {
        const akt = nav.querySelector('a[data-page].active, a[data-vizsgak].active');
        if(akt && akt !== elozoAkt){ elozoAkt = akt; const k = csopOf(akt); if(k && nyit && !nyit[k]){ nyit[k] = true; store.save('sf_navnyit2', nyit); } }
        kesobb();
    }).observe(nav, { subtree:true, attributes:true, attributeFilter:['class','hidden'], childList:true });
    new MutationObserver(kesobb).observe(document.body, { attributes:true, attributeFilter:['class'] });
    frissit();
})();

// ===== INITIAL RENDER =====
renderMoney(); renderCareer(); renderInfo();

// Telefonon a felső sáv már kiírja az oldal címét: az oldal tetején ugyanez a cím (kártyában vagy fejlécben) elrejtve, az alcím marad.
function sfDuplaCim(){
    if(!matchMedia('(max-width:1000px)').matches) return;
    const pg = document.querySelector('.main .page:not([hidden])'), mb = document.getElementById('mbTitle'); if(!pg || !mb) return;
    const n = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    const cim = n(mb.textContent); if(!cim) return;
    [...pg.querySelectorAll('h1, h2')].slice(0, 3).forEach(h => { const t = n(h.textContent); if(t && (t === cim || t.startsWith(cim) && t.length - cim.length <= 2)) h.classList.add('sf-dupla'); });
}
new MutationObserver(() => { clearTimeout(sfDuplaCim._t); sfDuplaCim._t = setTimeout(sfDuplaCim, 80); }).observe(document.querySelector('.main') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
// Oldalváltáskor az új oldal rövid beúszó animációt kap (az osztály utána lekerül, így újrarajzoláskor nem ismétlődik).
function sfLapBeusz(pg, vissza){
    if(!pg) return;
    pg.classList.remove('sf-lap-be', 'sf-lap-vissza'); void pg.offsetWidth; pg.classList.add('sf-lap-be'); if(vissza) pg.classList.add('sf-lap-vissza');
    clearTimeout(pg._sfLapBe); pg._sfLapBe = setTimeout(() => pg.classList.remove('sf-lap-be', 'sf-lap-vissza'), 700);
    if(typeof window.sfHaviZarEllenoriz === 'function') setTimeout(window.sfHaviZarEllenoriz, 50);
}
// Oldal-előzmény: a menüből nyitott oldalak a böngésző előzményébe kerülnek, így a „vissza” (és telefonon a bal szélről
// jobbra húzás) az előző oldalra lép – visszafelé animációval.
let sfLapMelyseg = 0;
window.addEventListener('popstate', e => {
    const p = e.state && e.state.sfLap; if(!p) return;
    const a = document.querySelector(`.nav a[data-page="${p}"]`); if(!a || a.classList.contains('active')) return;
    sfLapMelyseg = Math.max(0, sfLapMelyseg - 1);
    window.__sfLapVissza = true; try { a.click(); } finally { window.__sfLapVissza = false; }
});
(function(){
    let h = null;
    document.addEventListener('touchstart', e => {
        h = null; if(e.touches.length !== 1 || !sfLapMelyseg || !matchMedia('(max-width:1000px)').matches) return;
        const x = e.touches[0].clientX; if(x > 22) return;
        if(document.querySelector('.modal-overlay, .nlw-ov, .gk-ov, .org-modal-ov, .tt-modal, .ct-modal, body > .ef, .pzi-vetito, .sidebar.open')) return;
        h = { x0: x, y0: e.touches[0].clientY };
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        if(!h) return; const dx = e.touches[0].clientX - h.x0, dy = e.touches[0].clientY - h.y0;
        if(Math.abs(dy) > 40 && Math.abs(dy) > dx){ h = null; return; }
        if(dx > 70){ h = null; history.back(); }
    }, { passive: true });
    document.addEventListener('touchend', () => { h = null; });
})();
// ===== Billentyűzet (telefon) =====
// iPhone-on a nyitott billentyűzet nem szűkíti a rögzített (position:fixed) elemek területét, így az alulról nyíló
// lapok alja – benne a Hozzáadás / Mentés gomb – a billentyűzet mögé bújna. A takart magasságot CSS-változóba tesszük
// (--sf-kb), a látható magasságot is (--sf-vvh); a lapok ezek fölé igazodnak (stilus-1-08).
(function(){
    const vv = window.visualViewport; if(!vv) return;
    const html = document.documentElement;
    const igazit = () => {
        const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)), nyit = window.innerHeight - vv.height > 120;
        html.style.setProperty('--sf-kb', (nyit ? kb : 0) + 'px');
        html.style.setProperty('--sf-vvh', Math.round(vv.height) + 'px');
        html.classList.toggle('sf-kb', nyit);
        // a fókuszált mező (és a lap gombja) maradjon látható
        const f = document.activeElement;
        if(nyit && f && f.matches && f.matches('input, textarea, [contenteditable="true"]') && f.scrollIntoView) setTimeout(() => f.scrollIntoView({ block: 'nearest' }), 40);
    };
    vv.addEventListener('resize', igazit); vv.addEventListener('scroll', igazit);
    document.addEventListener('focusin', () => setTimeout(igazit, 80)); document.addEventListener('focusout', () => setTimeout(igazit, 150));
    igazit();
})();
// ===== OLDAL-VÁLTÁS (menü) =====
(function(){
    const links = Array.from(document.querySelectorAll('[data-page]'));
    links.forEach(a => a.addEventListener('click', e => {
        e.preventDefault();
        if(a.classList.contains('active')){
            const sb = document.getElementById('sidebar');
            if(sb && window.innerWidth > 1000){
                const collapsed = sb.classList.toggle('collapsed');
                store.save('sf_sidebar_collapsed_ovb', collapsed);
            }
            return;
        }
        const p = a.dataset.page;
        if(window.sfBlockedPages && window.sfBlockedPages.has(p)) return;
        // Ha épp jegyzetet írtunk, a lapváltás előtt mentsük ki.
        if(typeof window.sfLeaveJegyzetek === 'function') window.sfLeaveJegyzetek();
        const vissza = !!window.__sfLapVissza;
        if(!vissza){ try { if(!history.state || !history.state.sfLap){ const elozo = document.querySelector('.page:not([hidden])'); history.replaceState({ ...(history.state || {}), sfLap: elozo ? elozo.id.replace('page-', '') : 'home' }, ''); }
            history.pushState({ sfLap: p }, ''); sfLapMelyseg++; } catch(_){} }
        document.querySelectorAll('.page').forEach(pg => pg.hidden = (pg.id !== 'page-' + p));
        sfLapBeusz(document.getElementById('page-' + p), vissza);
        links.forEach(x => x.classList.remove('active'));
        a.classList.add('active');
        if(p === 'home' && typeof window.sfCalUjraMer === 'function') requestAnimationFrame(window.sfCalUjraMer);
        if(p === 'havi') renderHavi();
        if(p === 'eves') renderEves();
        if(p === 'kovetkezo') renderKov();
        if(p === 'csapatterv' && typeof window.sfShowCsapatterv === 'function') window.sfShowCsapatterv();
        if(p === 'pg' && typeof window.sfShowPG === 'function') window.sfShowPG();
        if(p === 'csendes' && typeof window.sfShowCsendes === 'function') window.sfShowCsendes();
        if(p === 'struktura' && typeof window.sfShowStruktura === 'function') window.sfShowStruktura();
        if(p === 'ugyfelek' && typeof window.sfShowUgyfelek === 'function') window.sfShowUgyfelek();
        if(p === 'ketoras') renderKetorasList();
        if(p === 'jegyzetek' && typeof window.sfShowJegyzetek === 'function') window.sfShowJegyzetek();
        stopPageTimer('regTimer');
        stopPageTimer('ketorasTimer');
        if(p === 'ugyfelek'){
            startPageTimer({ domId:'regTimer', storeKey:`sf_timer_10p_${todayKey()}`, targetSeconds:600, fmt:fmtMinSec, firestoreCol:'10p', firestoreDoc:todayKey() });
        }
        if(p === 'ketoras'){
            startPageTimer({ domId:'ketorasTimer', storeKey:`sf_timer_2o_${isoWeekKey(new Date())}`, targetSeconds:7200, fmt:fmtHourMin, firestoreCol:'2o', firestoreDoc:isoWeekKey(new Date()) });
        }
        if(p === 'kiertekelo' && typeof window.sfShowKiertekelo === 'function') window.sfShowKiertekelo();
        if(p === 'telefonparty') renderTelefonparty();
        if(p === 'onismeret' && typeof window.sfShowOnismeret === 'function') window.sfShowOnismeret();
        if(p === 'sablonok' && typeof window.sfShowSablonok === 'function') window.sfShowSablonok();
        if(p === 'prezik' && typeof window.sfShowPrezik === 'function') window.sfShowPrezik();
        if(p === 'tervezet' && typeof window.sfShowTervezet === 'function') window.sfShowTervezet();
        if(p === 'idd' && typeof window.sfShowIdd === 'function') window.sfShowIdd();
        if(p === 'gst' && typeof window.sfShowGst === 'function') window.sfShowGst();
        if(p === 'tudastar' && typeof window.sfShowTudastar === 'function') window.sfShowTudastar();
        if(p === 'statisztika' && typeof window.sfShowStatisztika === 'function') window.sfShowStatisztika();
        if(p === 'iroda' && typeof window.sfShowIroda === 'function') window.sfShowIroda();
        if(p === 'penzugyek' && typeof window.sfShowPenzugyek === 'function') window.sfShowPenzugyek();
        if(p === 'celok' && typeof window.sfShowCelok === 'function') window.sfShowCelok();
        if(p === 'edzes' && typeof window.sfShowEdzes === 'function') window.sfShowEdzes();
        if(p === 'privma' && typeof window.sfShowPrivMa === 'function') window.sfShowPrivMa();
        if(p === 'en' && typeof window.sfShowEn === 'function') window.sfShowEn();
        if(p === 'szokasok' && typeof window.sfShowSzokasok === 'function') window.sfShowSzokasok();
        if(p === 'egeszseg' && typeof window.sfShowEgeszseg === 'function') window.sfShowEgeszseg();
        if(p === 'mentesek' && typeof window.sfShowMentesek === 'function') window.sfShowMentesek();
        if(p === 'minaplo' && typeof window.sfShowMiNaplo === 'function') window.sfShowMiNaplo();
        if(p === 'kiszemelt' && typeof window.sfShowKiszemelt === 'function') window.sfShowKiszemelt();
        if(p === 'gardrob' && typeof window.sfShowGardrob === 'function') window.sfShowGardrob();
        if(p === 'teendok' && typeof window.tdMaNezet === 'function') window.tdMaNezet();
        if(p === 'teendok' && typeof window.renderTeendok === 'function') window.renderTeendok();
        if(p === 'emberek' && typeof window.sfShowEmberek === 'function') window.sfShowEmberek();
        if(p === 'konyvek' && typeof window.sfShowKonyvek === 'function') window.sfShowKonyvek();
        if(p === 'enaplo' && typeof window.sfShowNaplo === 'function') window.sfShowNaplo();
        if(p === 'feladatok' && typeof window.sfFdMa === 'function') window.sfFdMa();
        if(p === 'feladatok' && typeof window.sfShowFeladatok === 'function') window.sfShowFeladatok();
        if(p === 'admin' && typeof window.sfShowBeallitasok === 'function') window.sfShowBeallitasok();
        const mbt = document.getElementById('mbTitle');
        if(mbt) mbt.textContent = ((a.querySelector('.nav-label') || a).textContent || '').trim() || 'Sikerfüzet';   // a számláló-jelvény nélkül
    }));
})();

// ===== OVB / PRIVÁT KAPCSOLÓ =====
// A menü egyszerre az egyik részt mutatja (data-ter a menüpontokon). Amelyik
// lapra épp átmész, annak a része kapcsol be – így egy máshonnan indított
// ugrás (pl. a Strava-visszairányítás az Edzésekre) is jó állásba teszi.
// Mindkét részben megjegyezzük az utoljára nyitott lapot. A jegyzetek modul
// a window.sfTer értékét és az "sf-ter" eseményt figyeli.
(function(){
    const box = document.getElementById('sfTerBox'); if(!box) return;
    const lapTer = p => { const a = document.querySelector(`.nav a[data-page="${p}"]`); const t = a && a.dataset.ter; return t === 'priv' || t === 'ovb' ? t : null; };
    const ALAP = { ovb: 'home', priv: 'teendok' };   // a magán „Ma” oldal megszűnt: a Feladatok a kezdőlap
    let ter = store.load('sf_ter', 'ovb') === 'priv' ? 'priv' : 'ovb';
    const utolso = Object.assign({}, ALAP, store.load('sf_ter_lap', {}));
    function alkalmaz(){
        window.sfTer = ter;
        // a SZEM privát: belépéskor visszaállunk a saját nézetre (a vezetői ránézés csak a Sikerfüzetben van)
        if(ter === 'priv' && typeof window.sfViewAsSajat === 'function') window.sfViewAsSajat();
        document.body.classList.toggle('sf-privat', ter === 'priv');
        // A telefon státuszsora a lap tetejének színét kapja (a színes sáv legfelső árnyalata).
        const teteje = window.sfOvbTemaTeteje ? window.sfOvbTemaTeteje() : '#f0f3f7';   // egy app: a Személyes rész is a Sikerfüzet színével   // OVB: sima háttér, nincs színes sáv
        document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', teteje));
        document.documentElement.style.backgroundColor = teteje;
        box.querySelectorAll('[data-terpont]').forEach(b => b.setAttribute('aria-selected', b.dataset.terpont === ter ? 'true' : 'false'));
        store.save('sf_ter', ter);
        window.dispatchEvent(new CustomEvent('sf-ter', { detail: ter }));
    }
    const aktLap = () => { const a = document.querySelector('.nav a[data-page].active'); return a ? a.dataset.page : 'home'; };
    // Az adott rész lapja: az utoljára nyitott, ha még elérhető, különben az első látható.
    function menj(t){
        const ok = p => { const a = document.querySelector(`.nav a[data-page="${p}"]`); return a && !a.hidden && lapTer(p) === t && !(window.sfBlockedPages && window.sfBlockedPages.has(p)); };
        // Privát módban mindig a Feladatok nyílik (ha elérhető), különben az utoljára nyitott lap.
        let p = (t === 'priv' ? [ALAP[t], utolso[t]] : [utolso[t], ALAP[t]]).find(ok);
        if(!p){ const a = [...document.querySelectorAll(`.nav a[data-ter="${t}"][data-page]`)].find(x => ok(x.dataset.page)); p = a ? a.dataset.page : 'jegyzetek'; }
        const a = document.querySelector(`.nav a[data-page="${p}"]`); if(a && !a.classList.contains('active')) a.click();
    }
    window.sfTerValt = function(uj){
        if(uj === ter) return;
        // Egy app: a kapcsoló helyben vált (nincs újratöltés, nincs külön Stoa-app).
        const fut = () => { ter = uj; alkalmaz(); const t = lapTer(aktLap()); if(t && t !== ter) menj(ter); };
        // Áttűnés: a menü és a tartalom a váltás irányába kicsúszik, a másik rész a túloldalról becsúszik
        // (Üzleti → Magán: balra, vissza: jobbra). View Transitions, ahol van; különben egyszerű becsúszás.
        const html = document.documentElement, ir = uj === 'priv' ? 'elore' : 'vissza';
        const csendes = document.hidden || !document.querySelector('.sidebar') || matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(!csendes && typeof document.startViewTransition === 'function'){
            html.dataset.terIrany = ir;
            try { const vt = document.startViewTransition(fut); vt.finished.finally(() => { if(html.dataset.terIrany === ir) delete html.dataset.terIrany; }); return; }
            catch(_){ delete html.dataset.terIrany; }
        }
        fut();
        if(csendes) return;
        document.querySelectorAll('.sidebar-scroll, .main > .content').forEach(el => { el.classList.remove('sf-ter-be-b', 'sf-ter-be-j'); void el.offsetWidth; el.classList.add(ir === 'elore' ? 'sf-ter-be-j' : 'sf-ter-be-b'); });
    };
    box.addEventListener('click', e => { const b = e.target.closest('[data-terpont]'); if(b) window.sfTerValt(b.dataset.terpont); });
    box.addEventListener('keydown', e => { if(e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); window.sfTerValt(e.key === 'ArrowRight' ? 'priv' : 'ovb');
        const b = box.querySelector(`[data-terpont="${ter}"]`); if(b) b.focus(); } });
    // A menüben oldalra húzva vált a két rész között (balra: Személyes, jobbra: Üzleti), mint a lapozópontoknál:
    // érintőképernyőn ujjal, gépen két ujjal a trackpaden (vízszintes görgetés). Egy mozdulat egy váltás.
    (function(){ const sb = document.querySelector('.sidebar'); if(!sb) return;
        const mehet = () => !box.hidden && !sb.classList.contains('collapsed');
        const valt = cel => { if(cel !== ter) window.sfTerValt(cel); };
        let x0 = null, y0 = 0;
        sb.addEventListener('touchstart', e => { if(!mehet() || e.touches.length !== 1 || e.target.closest('input, textarea, select')){ x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
        sb.addEventListener('touchend', e => { if(x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
            if(Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) valt(dx < 0 ? 'priv' : 'ovb'); }, { passive: true });
        // trackpad: a vízszintes görgetés összeadva; egy gesztus (rövid szünetig) legfeljebb egyszer vált
        let osszeg = 0, zar = false, ido = 0;
        sb.addEventListener('wheel', e => {
            if(!mehet() || e.ctrlKey) return;
            const dx = e.deltaX, dy = e.deltaY;
            clearTimeout(ido); ido = setTimeout(() => { osszeg = 0; zar = false; }, 220);
            if(Math.abs(dx) <= Math.abs(dy) * 1.2) return;   // függőleges görgetés: a menü görög, nem váltunk
            e.preventDefault();
            if(zar) return;
            osszeg += dx;
            if(Math.abs(osszeg) > 50){ zar = true; valt(osszeg > 0 ? 'priv' : 'ovb'); osszeg = 0; }
        }, { passive: false });
    })();
    document.querySelectorAll('.nav a[data-page]').forEach(a => a.addEventListener('click', () => {
        const t = lapTer(a.dataset.page);
        if(!t) return;
        utolso[t] = a.dataset.page; store.save('sf_ter_lap', utolso);
        if(t !== ter){ ter = t; alkalmaz(); }
    }));
    alkalmaz();
    // Privát állásban nyitottuk meg az appot: a bejelentkezés után a privát
    // rész lapjára lépünk (addig a lapok még nem tudnak adatot tölteni).
    if(ter === 'priv'){
        const indit = () => {
            if(!window.sfCurrentUser){ setTimeout(indit, 300); return; }
            if(ter === 'priv' && lapTer(aktLap()) === 'ovb') menj('priv');
            if(aktLap() !== 'privma' && window.sfSplashLe) setTimeout(window.sfSplashLe, 900);
        };
        indit();
    }
})();

// ===== Álló nézet telefonon =====
(function(){
    const d = document.createElement('div'); d.id = 'sfAllo'; d.setAttribute('role', 'alert');
    d.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>Fordítsd vissza álló helyzetbe<small>Az app álló nézetben használható.</small>';
    document.body.appendChild(d);
    // (a telepített appot a manifest „portrait-primary” beállítása eleve álló helyzetben tartja – Androidon)
})();
// ===== SZEM APP-IKON + a Beállítások fogaskerék =====
// (A privát rész korábbi eszközönkénti zára – PIN / arc / ujjlenyomat – megszűnt; a régi beállítást töröljük,
// hogy egy korábban bekapcsolt zár se zárja le a privát részt.)
(function(){
    try { localStorage.removeItem('sf_zar'); localStorage.removeItem('sf_zar_kilepett'); } catch(e){}
    const zbtn = document.getElementById('sfZarBtn');
    // host: a Beállítások → Megjelenés és ikonok alá ágyazva (resz = 'ikon')
    async function beallit(host, resz){
        if(!host || resz !== 'ikon') return;
        const m = document.createElement('div'); m.className = 'zb-beagy';
        const r = uzi => {
            m.innerHTML = `<div class="zb-ikonok">${Object.entries(window.SF_ELET_ICONS || {}).map(([k, n]) => `<button type="button" class="${window.sfEletIkon && window.sfEletIkon() === k ? 'on' : ''}" data-zbikon="${k}" aria-pressed="${window.sfEletIkon && window.sfEletIkon() === k}"><img src="icons/${k}/icon-192.png" alt="" width="64" height="64"><span>${esc(n)}</span></button>`).join('')}</div>
                <p class="pv-megj zb-bev">Ha a privát részből adod a kezdőképernyőhöz („Hozzáadás a kezdőképernyőhöz”), külön <b>Stoa</b> appként kerül fel ezzel az ikonnal, és mindig a privát rész nyílik. Ikoncserénél a már kirakott ikont töröld, és add hozzá újra.</p>
                <p class="zb-uzi" role="status">${esc(uzi || '')}</p>`;
        };
        r(); host.innerHTML = ''; host.appendChild(m);
        m.addEventListener('click', e => {
            const ik = e.target.closest('[data-zbikon]'); if(!ik) return;
            try { localStorage.setItem('sf_elet_icon', JSON.stringify(ik.dataset.zbikon)); } catch(_){}
            if(window.sfEletMod) window.sfEletAlkalmaz(true); r('A Stoa ikonja: ' + (window.SF_ELET_ICONS[ik.dataset.zbikon] || '') + '.');
        });
    }
    window.sfSzemBeallit = beallit;
    // a fogaskerék a Beállítások oldalt nyitja
    if(zbtn) zbtn.addEventListener('click', () => { const pg = document.getElementById('page-admin'); if(window.sfBeallNyit) window.sfBeallNyit(null); if(pg && !pg.hidden){ window.sfShowBeallitasok && window.sfShowBeallitasok(); return; } document.getElementById('adminInfoBtn')?.click(); });
})();

// ===================== ÖNISMERET: Életkerék + Szabályaim + Hawkins-skála + Havi vállalás =====================
// onismeret/{uid}: { kerek: [{ id, d, p:{terület:1–10}, i:{terület:'indoklás'} }], hawk: [{ id, d, ido, sz, megj }] }
// A Szem (privát) része: a privat/{uid}_onismeret dokumentumban, csak a gazdája látja.
// A régi onismeret/{uid} dokumentumot (amit a felettes és az admin is olvashatott) első
// betöltéskor átmásoljuk ide, és sikeres mentés után töröljük.
// A hat terület ugyanaz, mint a Szabályaimban (OVB „Standards”): egy kerék, mellette a terület szabályai.
const OI_TER = [
    ['egeszseg', 'Egészségem',             '<path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z"/>', '#ef4444'],
    ['penz',     'Pénzügyeim',             '<path d="M5 20v-6M10 20V10M15 20V6M20 20V3"/>', '#7c3aed'],
    ['kapcs',    'Kapcsolataim',           '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5M14.5 15.6c.8-.4 1.7-.6 2.5-.6 2.5 0 4 1.8 4 4.5"/>', '#22c55e'],
    ['munka',    'Munkám / karrierem',     '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>', '#f97316'],
    ['cel',      'Életigény / céljaim',    '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', '#3b82f6'],
    ['hobbi',    'Önmegvalósítás / hobbi', '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', '#eab308'],
];
// Mit foglal magában egy terület – a régi kilenc területből átemelve (*), kiegészítve. Mindenhol a terület neve alatt látszik.
const OI_TART = {
    egeszseg: ['Egészség és energiaszint*', 'Sport és fizikai állapot*', 'Étkezés és regeneráció*', 'Mentális állapot*'],
    penz: ['Pénzügyi rendezettség*', 'Megtakarítás és befektetés', 'Kiadások és tartalék'],
    kapcs: ['Párkapcsolat és család*', 'Kapcsolatok és környezet*', 'Barátok'],
    munka: ['Vezetői teljesítmény*', 'Ügyfelek és csapat', 'Szakmai fejlődés'],
    cel: ['Hosszú távú célok', 'Életszínvonal, életigény', 'Tervek és álmok'],
    hobbi: ['Öröm és életminőség*', 'Hobbi és kikapcsolódás', 'Önfejlesztés'],
};
const oiTart = ik => (OI_TART[ik] || []).map(x => x.replace('*', '')).join(' · ');
// A régi, kilenc területes felmérések átszámítása: a csoport átlaga, az indoklások összefűzve.
const OI_REGI = { egeszseg: ['eg', 'sport', 'etk', 'ment'], penz: ['penz'], kapcs: ['csal', 'kapcs'], munka: ['vez'], hobbi: ['orom'] };
const oiRegiE = x => ['eg', 'sport', 'etk', 'ment', 'csal', 'vez', 'orom'].some(k => (x.p || {})[k] != null || (x.i || {})[k]);
function oiAtszamol(x){
    const p = x.p || {}, i = x.i || {}, np = {}, ni = {};
    Object.entries(OI_REGI).forEach(([k, regi]) => {
        const v = regi.map(r => p[r]).filter(n => n > 0); if(v.length) np[k] = Math.round(v.reduce((s2, n) => s2 + n, 0) / v.length);
        const t = regi.map(r => i[r]).filter(Boolean); if(t.length) ni[k] = t.join(' · ');
    });
    x.p = np; x.i = ni;
}
// 1 (fejlesztendő, piros) → 5 (közepes, sárga) → 10 (erős, zöld)
const OI_SZIN = ['#e5484d', '#ee5d43', '#f26b4f', '#f59e0b', '#f5b83d', '#f6c544', '#86d36b', '#4cc35f', '#22a855', '#15803d'];
const oiSzin = n => OI_SZIN[Math.min(10, Math.max(1, n)) - 1];
const oiSzov = n => n >= 4 && n <= 6 ? '#3f2d00' : '#fff';
// Hawkins tudatossági térképe: [érték, szint, érzelem, életszemlélet, folyamat, szín]
const OI_HAWK = [
    [700, 'Megvilágosodás', 'Kimondhatatlan', 'Van', 'Tiszta tudatosság', '#a855f7'],
    [600, 'Béke', 'Üdvösség', 'Tökéletes', 'Megvilágosodás', '#8b5cf6'],
    [540, 'Öröm', 'Derű', 'Teljes', 'Átlényegülés', '#6366f1'],
    [500, 'Szeretet', 'Tisztelet', 'Jóindulatú', 'Kinyilatkoztatás', '#3b82f6'],
    [400, 'Értelem', 'Megértés', 'Értelmes', 'Absztrakció', '#0ea5e9'],
    [350, 'Elfogadás', 'Megbocsátás', 'Harmonikus', 'Meghaladás', '#06b6d4'],
    [310, 'Hajlandóság', 'Optimizmus', 'Reményteli', 'Szándék', '#14b8a6'],
    [250, 'Semlegesség', 'Bizalom', 'Kielégítő', 'Elengedés', '#10b981'],
    [200, 'Bátorság', 'Megerősítés', 'Megvalósítható', 'Felhatalmazás', '#22c55e'],
    [175, 'Büszkeség', 'Megvetés', 'Követelőző', 'Felfuvalkodás', '#eab308'],
    [150, 'Harag', 'Gyűlölet', 'Ellenséges', 'Agresszió', '#f59e0b'],
    [125, 'Vágy', 'Sóvárgás', 'Kiábrándító', 'Rabság', '#f97316'],
    [100, 'Félelem', 'Szorongás', 'Ijesztő', 'Visszahúzódás', '#ef4444'],
    [75, 'Gyász', 'Megbánás', 'Tragikus', 'Csüggedés', '#dc2626'],
    [50, 'Apátia', 'Kétségbeesés', 'Reménytelen', 'Lemondás', '#b91c1c'],
    [30, 'Bűntudat', 'Hibáztatás', 'Gonosz', 'Pusztítás', '#991b1b'],
    [20, 'Szégyen', 'Megalázottság', 'Nyomorúságos', 'Megsemmisülés', '#7f1d1d'],
];
const oiHawkOf = sz => OI_HAWK.find(x => x[0] === sz) || null;
// Havi (30 napos) vállalás: öt kategória, mindegyik a Célok egy életterületéhez kötve.
// vall: { 'YYYY-MM': { v: { kategória: 'vállalás szövege' }, p: { 'YYYY-MM-DD': [kategória, …] } } }
const OI_VALL = [
    ['eg', 'Egészség és energiaszint', 'eg'],
    ['sp', 'Sport és regeneráció', 'sp'],
    ['ka', 'Kapcsolat', 'cs'],
    ['me', 'Mentális fejlődés', 'sz'],
    ['ve', 'Vezetői működés', 'ov'],
];
// Témakörönként öt javaslat – naponta kipipálható, konkrét vállalások. Kattintásra a mezőbe kerül.
const OI_VALL_JAV = {
    eg: ['Minden nap 7 óra alvás', 'Napi 2 liter víz', 'Nincs cukor és édesség', 'Nincs alkohol', 'Lefekvés este 22:30-ig'],
    sp: ['Napi 10 000 lépés', 'Minden nap 20 perc mozgás', 'Az edzésterv minden edzése', 'Napi 10 perc nyújtás', 'Napi 50 fekvőtámasz'],
    ka: ['Napi 20 perc minőségi idő a páromnak', 'Minden nap egy üzenet vagy hívás egy barátnak', 'Telefon nélküli vacsora', 'Minden nap egy őszinte dicséret', 'Esti beszélgetés a napról'],
    me: ['Napi 10 perc olvasás', 'Napi 10 perc meditáció', 'Esti napló: 3 dolog, amiért hálás vagyok', 'Napi 15 perc tanulás', 'Közösségi média legfeljebb 30 perc'],
    ve: ['Minden nap egy visszajelzés a csapatnak', 'Reggel 10 perc tervezés', 'A napi 3 legfontosabb feladat lezárva', 'Minden nap egy coaching-beszélgetés', 'Napi 20 hívás vagy kapcsolatfelvétel'],
};
const OI_HO = ['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
let oiHo = '';   // a Havi vállalás fülön nézett hónap ('' = az aktuális)
const oiHoLep = (ho, n) => { const [y, m] = ho.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const oiHoNapok = ho => { const [y, m] = ho.split('-').map(Number); return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${ho}-${String(i + 1).padStart(2, '0')}`); };
const oiHoNev = ho => `${ho.slice(0, 4)}. ${OI_HO[+ho.slice(5, 7) - 1]}`;
const oiVallHo = (a, ho) => ((a && a.vall) || {})[ho] || { v: {}, p: {} };
const oiVallKesz = (h, nap, k) => ((h.p || {})[nap] || []).includes(k);
function oiVallStat(h, ho, k){
    const ma = oiMaStr(), napok = oiHoNapok(ho), eddig = napok.filter(d => d <= ma);
    const db = napok.filter(d => oiVallKesz(h, d, k)).length;
    let sor = 0;
    for(let i = eddig.length - 1; i >= 0; i--){ if(oiVallKesz(h, eddig[i], k)) sor++; else if(eddig[i] !== ma) break; }
    return { db, ossz: napok.length, eddig: eddig.length, sor };
}
// Pipa be/ki egy napra – a Ma oldalról és az Önismeretből is.
function oiVallValt(ho, nap, k){
    const a = PRV.onismeret; if(!a || nap > oiMaStr()) return;
    const v = (a.vall = a.vall && typeof a.vall === 'object' ? a.vall : {});
    const h = (v[ho] = v[ho] || { v: {}, p: {} }); h.p = h.p || {};
    const l = h.p[nap] || [];
    h.p[nap] = l.includes(k) ? l.filter(x => x !== k) : [...l, k];
    if(!h.p[nap].length) delete h.p[nap];
    prvMent('onismeret');
}
const oiVallSzin = k => { const t = prvTer((OI_VALL.find(x => x[0] === k) || [])[2]); return `--c:${t.c};--b:${t.b}`; };
const oiVallIk = k => prvTerIk(prvTer((OI_VALL.find(x => x[0] === k) || [])[2]));
const oiPipaSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
// A mai pipák gombsora (Önismeret és a Ma oldal kártyája is ezt használja).
function oiVallMaHtml(a){
    const ma = oiMaStr(), ho = ma.slice(0, 7), h = oiVallHo(a, ho);
    const l = OI_VALL.filter(([k]) => (h.v || {})[k]);
    if(!l.length) return '';
    // csütörtökön emlékeztető, amíg az e heti beszámoló el nem ment
    const csut = new Date().getDay() === 4 && !oiKuldveEhet();
    return `${csut ? `<button type="button" class="oi-kuld-emlek" data-oivkuld><b>Csütörtök – küldd el a havi vállalásodat</b><span>E-mail-sablon és képernyőkép egy helyen ›</span></button>` : ''}<div class="oi-v-ma">${l.map(([k, n]) => { const on = oiVallKesz(h, ma, k);
        return `<button type="button" class="oi-v-mab${on ? ' on' : ''}" data-oivnap="${ma}|${k}" aria-pressed="${on}" style="${oiVallSzin(k)}">
            <i>${on ? oiPipaSvg : oiVallIk(k)}</i><span><b>${esc(n)}</b><em>${esc(h.v[k])}</em></span></button>`; }).join('')}</div>`;
}
function oiVallHtml(a){
    const ma = oiMaStr(), akt = ma.slice(0, 7), ho = oiHo || akt, h = oiVallHo(a, ho), napok = oiHoNapok(ho);
    const vall = OI_VALL.filter(([k]) => (h.v || {})[k]), elozo = oiVallHo(a, oiHoLep(ho, -1));
    const maiDb = ho === akt ? vall.filter(([k]) => oiVallKesz(h, ma, k)).length : 0;
    const eddig = napok.filter(d => d <= ma).length;
    const kesz = vall.reduce((s, [k]) => s + oiVallStat(h, ho, k).db, 0), lehet = vall.length * eddig;
    const fej = `<div class="oi-v-fej"><button type="button" data-oivho="-1" aria-label="Előző hónap">‹</button><b>${esc(oiHoNev(ho))}</b>
        <button type="button" data-oivho="1" aria-label="Következő hónap"${ho >= oiHoLep(akt, 1) ? ' disabled' : ''}>›</button>${ho !== akt ? '<button type="button" class="oi-v-most" data-oivho="0">Ugrás a mostanira</button>' : ''}</div>`;
    const hos = `<section class="card oi-v-hos"><div class="k"><span class="c">${ho === akt ? 'Havi vállalás · 30 nap' : ho < akt ? 'Lezárt hónap' : 'Tervezés a következő hónapra'}</span>
            <b>${vall.length ? `${vall.length} vállalás` : 'Még nincs vállalásod'}</b>
            <span class="s">${vall.length ? (ho === akt ? `Ma: <b>${maiDb} / ${vall.length}</b> kész · eddig ${kesz} / ${lehet} pipa` : ho < akt ? `${kesz} / ${lehet} pipa a hónapban` : 'A hónap elején indul.')
                : 'Írd be kategóriánként, mit vállalsz erre a hónapra – utána naponta kipipálhatod, hogy megvolt.'}</span></div>
            ${vall.length && lehet ? `<div class="oi-v-pct"><b>${Math.round(kesz / lehet * 100)}%</b><span>teljesítve</span></div>` : ''}</section>`;
    const atvesz = !vall.length && OI_VALL.some(([k]) => (elozo.v || {})[k]) ? `<button type="button" class="oi-v-atvesz" data-oivatvesz>Az előző havi vállalások átvétele</button>` : '';
    const kartyak = OI_VALL.map(([k, n, ter]) => {
        const t = prvTer(ter), szov = (h.v || {})[k] || '', st = oiVallStat(h, ho, k);
        const racs = napok.map(d => { const on = oiVallKesz(h, d, k), jovo = d > ma || !szov;
            return `<button type="button" class="${on ? 'on' : ''}${d === ma ? ' ma' : ''}" data-oivnap="${d}|${k}"${jovo ? ' disabled' : ''} aria-pressed="${on}" title="${esc(oiDatum(d))}">${+d.slice(8)}</button>`; }).join('');
        return `<section class="card oi-v-k${szov ? '' : ' ures'}" style="${oiVallSzin(k)}">
            <div class="oi-v-kf"><span class="ik">${prvTerIk(t)}</span><div class="k"><b>${esc(n)}</b><em>Célok: ${esc(t.nt)}</em></div>
                ${szov ? `<span class="db"><b>${st.db}</b> / ${st.ossz} nap${st.sor >= 2 ? `<em>${sfIkon('lang')} ${st.sor} nap egymás után</em>` : ''}</span>` : ''}</div>
            <textarea data-oivtxt="${k}" rows="1" maxlength="200" placeholder="Mit vállalsz erre a hónapra? pl. minden nap 7 óra alvás">${esc(szov)}</textarea>
            ${szov ? '' : `<div class="oi-v-jav" role="group" aria-label="Javaslatok">${(OI_VALL_JAV[k] || []).map(j => `<button type="button" data-oivjav="${k}" data-szov="${esc(j)}">${esc(j)}</button>`).join('')}</div>`}
            ${szov ? `<div class="oi-v-sav"><i style="width:${Math.round(st.db / st.ossz * 100)}%"></i></div>` : ''}
            <div class="oi-v-racs" role="group" aria-label="${esc(n)} – napok">${racs}</div></section>`;
    }).join('');
    const kuldG = ho === akt && vall.length ? `<button type="button" class="oi-kuld-g" data-oivkuld>Heti beszámoló küldése</button>` : '';
    return fej + hos + kuldG + (ho === akt ? oiVallMaHtml(a) : '') + atvesz + `<div class="oi-v-lista">${kartyak}</div>
        <p class="oi-v-megj">A vállalások a Célok életterületeihez tartoznak: a Célok → Területek nézetben az adott területnél is látszik, hogy állsz.</p>`;
}
// ===== Heti beszámoló a havi vállalásról (csütörtökönként) =====
// E-mail-sablon (címzett, tárgy, szöveg – külön másolhatók), képernyőkép a vállalásokról,
// és csütörtökön emlékeztető a Ma oldalon / az Önismeretben, amíg az adott hétre el nem ment.
const OI_KULD_ALAP = { to: 'nyujto.ferenc@ovb.hu', koszon: 'Szia Árnyék tesó!' };
const oiKuldBeall = () => Object.assign({}, OI_KULD_ALAP, store.load('sf_oi_kuld', {}) || {});
const oiHetKulcs = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + 3 - ((x.getDay() + 6) % 7));
    const j = new Date(x.getFullYear(), 0, 4); return x.getFullYear() + '-W' + (1 + Math.round(((x - j) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7)); };
const oiKuldveEhet = () => store.load('sf_oi_kuldve', '') === oiHetKulcs(new Date());
// A beszámoló adatai: a hónap eddigi napjai és az aktuális hét (hétfőtől máig, a hónapon belül).
function oiKuldAdat(a){
    const ma = oiMaStr(), ho = ma.slice(0, 7), h = oiVallHo(a, ho);
    const vall = OI_VALL.filter(([k]) => (h.v || {})[k]);
    const napok = oiHoNapok(ho).filter(d => d <= ma);
    const hetfo = (() => { const d = new Date(ma + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; })();
    const het = napok.filter(d => new Date(d + 'T00:00:00') >= hetfo);
    const sor = vall.map(([k, n]) => { const db = napok.filter(d => oiVallKesz(h, d, k)).length, hdb = het.filter(d => oiVallKesz(h, d, k)).length;
        return { k, n, t: h.v[k], db, hdb, pct: napok.length ? Math.round(db / napok.length * 100) : 0 }; });
    const ossz = sor.reduce((s, x) => s + x.db, 0), lehet = vall.length * napok.length;
    const hossz = sor.reduce((s, x) => s + x.hdb, 0), hlehet = vall.length * het.length;
    return { ho, nap: napok.length, het, sor, pct: lehet ? Math.round(ossz / lehet * 100) : 0, hossz, hlehet };
}
function oiKuldSzoveg(a){
    const b = oiKuldBeall(), x = oiKuldAdat(a);
    const nev = ((window.sfCurrentUser && window.sfCurrentUser.displayName) || '').trim().split(/\s+/).pop() || '';
    const honev = OI_HO[+x.ho.slice(5, 7) - 1];
    const hetCim = x.het.length ? `${honev.slice(0, 3)}. ${+x.het[0].slice(8)}–${+x.het[x.het.length - 1].slice(8)}.` : '';
    const targy = `Havi vállalásom – ${x.ho.slice(0, 4)}. ${honev}, ${x.nap}. nap`;
    const sorok = x.sor.map(s => `${s.pct >= 80 ? '✅' : s.pct >= 50 ? '🟡' : '⬜'} ${s.n}: ${s.t} – ${s.db}/${x.nap} nap (${s.pct}%)${x.het.length ? `, a héten ${s.hdb}/${x.het.length}` : ''}`);
    const szoveg = [b.koszon, '', `Küldöm a havi vállalásaim állását (${x.ho.slice(0, 4)}. ${honev}, ${x.nap}. nap):`, '',
        ...(sorok.length ? sorok : ['Erre a hónapra még nem rögzítettem vállalást.']), '',
        sorok.length ? `Összesen: ${x.pct}%${x.hlehet ? ` · ezen a héten (${hetCim}) ${x.hossz}/${x.hlehet} pipa` : ''}` : '', '',
        'Üdv,', nev].join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return { to: b.to, targy, szoveg, adat: x };
}
// Képernyőkép: egy külön, letisztult kártya a vállalásokról (html2canvas), megosztásra vagy mentésre.
async function oiKuldKep(a){
    await window.sfH2C();
    const { targy, adat: x } = oiKuldSzoveg(a);
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:-10000px;top:0;width:440px;padding:22px;background:#f9fbfe;font-family:-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#121d35;';
    el.innerHTML = `<div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#7c6a9a">Magán · Havi vállalás</div>
        <div style="font-size:21px;font-weight:800;margin:4px 0 2px">${esc(targy.replace('Havi vállalásom – ', ''))}</div>
        <div style="font-size:14px;color:#6b7280;margin-bottom:14px">Összesen <b style="color:#3566cc">${x.pct}%</b>${x.hlehet ? ` · a héten ${x.hossz}/${x.hlehet} pipa` : ''}</div>
        ${x.sor.map(s => { const t = prvTer((OI_VALL.find(v => v[0] === s.k) || [])[2]);
            return `<div style="background:#fff;border-radius:14px;padding:12px 14px;margin-bottom:8px;border-left:4px solid ${t.c}">
                <div style="display:flex;justify-content:space-between;gap:10px;font-size:12px;font-weight:700;color:${t.c}"><span>${esc(s.n)}</span><span>${s.db}/${x.nap} nap</span></div>
                <div style="font-size:15px;font-weight:700;margin:3px 0 8px">${esc(s.t)}</div>
                <div style="height:7px;border-radius:9px;background:${t.b}"><div style="height:7px;border-radius:9px;width:${s.pct}%;background:${t.c}"></div></div></div>`; }).join('')
            || '<div style="font-size:14px;color:#6b7280">Erre a hónapra még nincs vállalás.</div>'}`;
    document.body.appendChild(el);
    try {
        const c = await window.html2canvas(el, { backgroundColor: '#f9fbfe', scale: 2 });
        return await new Promise(r => c.toBlob(r, 'image/png'));
    } finally { el.remove(); }
}
function oiKuldModal(){
    const a = PRV.onismeret; if(!a){ alert('Az Önismeret adatai még töltődnek, próbáld újra egy pillanat múlva.'); return; }
    const b = oiKuldBeall(), sz = oiKuldSzoveg(a);
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pv-modal oi-kuld"><div class="modal-head"><h3>Heti beszámoló</h3><button class="modal-x" data-okx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body">
            <div class="oi-kuld-mezo"><label for="okTo">Címzett</label><div><input id="okTo" type="email" value="${esc(b.to)}"><button type="button" class="btn" data-okmas="okTo">Másolás</button></div></div>
            <div class="oi-kuld-mezo"><label for="okTargy">Tárgy</label><div><input id="okTargy" type="text" value="${esc(sz.targy)}"><button type="button" class="btn" data-okmas="okTargy">Másolás</button></div></div>
            <div class="oi-kuld-mezo"><label for="okSzov">Levél</label><textarea id="okSzov" rows="12">${esc(sz.szoveg)}</textarea></div>
            <div class="oi-kuld-gombok">
                <button type="button" class="pv-ment" data-okmas="okSzov">Levél másolása</button>
                <button type="button" class="btn" data-okkep>Képernyőkép</button>
                <a class="btn" data-okmail href="#">Megnyitás levélben</a>
            </div>
            <p class="pv-megj" id="okAll">A képernyőképet a levélhez csatolhatod (megosztás vagy mentés után).</p>
        </div></div>`;
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id), all = t => { $('okAll').textContent = t; };
    const kesz = () => { try { store.save('sf_oi_kuldve', oiHetKulcs(new Date())); } catch(e){}
        try { store.save('sf_oi_kuld', { to: $('okTo').value.trim() || OI_KULD_ALAP.to, koszon: oiKuldBeall().koszon }); } catch(e){}
        if(typeof renderPrivMa === 'function' && document.getElementById('privMaBody')?.offsetParent) renderPrivMa(); };
    const masol = async id => { const v = $(id).value;
        try { await navigator.clipboard.writeText(v); } catch(e){ $(id).select(); document.execCommand && document.execCommand('copy'); }
        all(id === 'okSzov' ? 'A levél szövege a vágólapon – illeszd be a levélbe.' : 'Kimásolva.'); if(id === 'okSzov') kesz(); };
    const frissMail = () => { ov.querySelector('[data-okmail]').href = `mailto:${encodeURIComponent($('okTo').value.trim())}?subject=${encodeURIComponent($('okTargy').value)}&body=${encodeURIComponent($('okSzov').value)}`; };
    frissMail(); ov.addEventListener('input', frissMail);
    ov.addEventListener('click', async e => {
        if(e.target === ov || e.target.closest('[data-okx]')){ ov.remove(); return; }
        const m = e.target.closest('[data-okmas]'); if(m){ masol(m.dataset.okmas); return; }
        if(e.target.closest('[data-okmail]')){ kesz(); return; }
        const kb = e.target.closest('[data-okkep]');
        if(kb){
            kb.disabled = true; all('Kép készül…');
            try {
                const blob = await oiKuldKep(a);
                const f = new File([blob], `havi-vallalas-${oiMaStr()}.png`, { type: 'image/png' });
                if(navigator.canShare && navigator.canShare({ files: [f] })){ await navigator.share({ files: [f], title: $('okTargy').value }); all('Megosztva.'); }
                else { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); all('A kép letöltve – csatold a levélhez.'); }
                kesz();
            } catch(err){ if(err && err.name !== 'AbortError') all('A kép nem készült el: ' + (err.message || err)); else all(''); }
            kb.disabled = false;
        }
    });
}
document.addEventListener('click', e => { if(e.target.closest('[data-oivkuld]')) oiKuldModal(); });
window.sfVallElore = () => ezMasNezet() ? Promise.resolve(null) : prvBetolt('onismeret');
// A Célok területi paneljének: a terület havi vállalásai és állásuk.
window.sfVallTerStat = function(ter){
    if(ezMasNezet() || !PRV.onismeret) return null;
    const ho = oiMaStr().slice(0, 7), h = oiVallHo(PRV.onismeret, ho);
    const l = OI_VALL.filter(([k, , t]) => t === ter && (h.v || {})[k]).map(([k, n]) => ({ k, n, t: h.v[k], ...oiVallStat(h, ho, k) }));
    return l.length ? { ho: OI_HO[+ho.slice(5, 7) - 1], l } : null;
};
const oiHawkErtek = x => x[0] === 700 ? '700–1000' : String(x[0]);
let oiAdat = null, oiUid = null, oiTab = store.load('sf_oi_tab', 'kerek'), oiKerekSel = null, oiHawkNyit = false;
const oiIk = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const oiMaStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const oiDatum = s => { const [y, m, d] = s.split('-').map(Number); return `${y}. ${['jan.','febr.','márc.','ápr.','máj.','jún.','júl.','aug.','szept.','okt.','nov.','dec.'][m - 1]} ${d}.`; };
const oiId = () => 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
async function oiBetolt(){
    const uid = ezUid();
    if(oiUid !== uid){ oiUid = uid; oiKerekSel = null; }
    const a = await prvBetolt('onismeret');
    if(!Array.isArray(a.kerek)) a.kerek = [];
    if(!Array.isArray(a.hawk)) a.hawk = [];
    oiAdat = a;
    if(!a.kerek.length && !a.hawk.length && !prvNemFriss('onismeret')) await oiAtkoltoztet(uid, a);
    if(PRV.onismeret !== a || prvNemFriss('onismeret')) return oiAdat;
    let valt = false;
    if(a.kerek.some(oiRegiE)){
        if(!a.kerek9) a.kerek9 = JSON.parse(JSON.stringify(a.kerek));   // biztonsági másolat a régi felosztásról
        a.kerek.filter(oiRegiE).forEach(oiAtszamol); valt = true;
    }
    // a Szabályaim korábbi kiértékelései (0–10) beolvadnak a kerékbe – azonos napon a meglévő pont az erősebb
    const sz = await szAdat();
    if(sz.ert.length && !sz.ertAt && !prvNemFriss('szabalyok')){
        sz.ert.forEach(e => {
            const dt = new Date(e.d), nap = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
            let x = a.kerek.find(y => y.d === nap); if(!x) a.kerek.push(x = { id: oiId(), d: nap, p: {}, i: {} });
            x.p = x.p || {};
            sz.temak.forEach(t => { const v = e.p[t.id]; if(v != null && OI_TER.some(o => o[0] === t.ik) && !(x.p[t.ik] > 0)) x.p[t.ik] = Math.max(1, v); });
            if(e.m && !x.m) x.m = e.m;
        });
        sz.ertAt = 1; prvMent('szabalyok'); valt = true;
    }
    if(valt) oiMent();
    return oiAdat;
}
let oiSzabNyit = '';
let oiAtkNezve = '';   // ebben a munkamenetben már megnéztük a régi helyet
async function oiAtkoltoztet(uid, a){
    if(!uid || typeof window.sfGetOnismeret !== 'function' || typeof window.sfSavePrivat !== 'function') return;
    if(oiAtkNezve === uid) return;
    try {
        const r = await sfVarakozik(sfEredmeny(window.sfGetOnismeret(uid)));
        if(!r || !r.ok) return;   // lassú vagy elérhetetlen szerver: most kihagyjuk, legközelebb újra
        oiAtkNezve = uid;
        const regi = r.v || store.load('sf_oi_' + uid, null);
        if(!regi || PRV.onismeret !== a || a.kerek.length || a.hawk.length) return;
        if(Array.isArray(regi.kerek)) a.kerek = regi.kerek;
        if(Array.isArray(regi.hawk)) a.hawk = regi.hawk;
        if(!a.kerek.length && !a.hawk.length) return;
        store.save(prvKulcs('onismeret'), a);
        await window.sfSavePrivat(uid, 'onismeret', JSON.parse(JSON.stringify(a)));
        if(typeof window.sfDeleteOnismeret === 'function') await window.sfDeleteOnismeret(uid);
        try { localStorage.removeItem('sf_oi_' + uid); } catch(e){}
    } catch(e){ console.warn('Az önismereti adat átköltöztetése nem sikerült (később újra próbáljuk):', e); }
}
function oiMent(){ if(oiAdat && PRV.onismeret === oiAdat) prvMent('onismeret'); }
async function renderOnismeret(){
    const host = document.getElementById('onismeretBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">Az Önismeret privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const a = await oiBetolt();
    await szAdat();   // a terület szabályai a kerék mellett
    if(!prvLap('onismeret')) return;
    // Az Önismeret a Napló része: a Napló fülsora látszik, az Életkerék / Szabályaim fül aktív (a Havi vállalás és a külön Hawkins fül megszűnt)
    if(oiTab !== 'kerek' && oiTab !== 'szab' && oiTab !== 'vall') oiTab = 'kerek';
    const fulek = typeof nlFulHtml === 'function' ? nlFulHtml('oi-' + oiTab) : '';
    const hawkOv = oiHawkNyit ? `<div class="ez-kapcs-ov" data-oihawkbg><div class="ez-kapcs-ab oi-hawk-ab" role="dialog" aria-label="Hawkins-skála"><div class="ez-kapcs-fej"><b>Hawkins-skála</b><button type="button" data-oihawk aria-label="Bezárás">×</button></div>${oiHawkHtml(a)}</div></div>` : '';
    const hiba = prvHiba.has('onismeret') ? '<div class="oi-hiba">Most nem érem el a szervert – újrapróbálom, addig a változások ezen az eszközön mentődnek. <button type="button" class="pv-link" data-prvujra>Újra</button></div>' : '';
    const y = window.scrollY;
    host.innerHTML = hiba + fulek + (oiTab === 'szab' ? '<div id="szabBody"></div>' : oiTab === 'vall' ? oiVallHtml(a) : oiKerekHtml(a)) + hawkOv;
    window.scrollTo(0, y);
    host.querySelectorAll('textarea[data-oiind], textarea[data-oivtxt]').forEach(oiNyujt);
    if(oiTab === 'szab') await renderSzabalyok();
    // az oldalsávban a „Napló és önismeret” pont legyen kiemelve
    const nlA = document.querySelector('.nav a[data-page="enaplo"]'); if(nlA) nlA.classList.add('active');
}
document.addEventListener('keydown', e => { if(e.key === 'Escape' && oiHawkNyit && document.querySelector('[data-oihawkbg]')){ oiHawkNyit = false; renderOnismeret(); } });
window.sfShowOnismeret = function(){ renderOnismeret(); };
const oiNyujt = t => { t.style.height = 'auto'; t.style.height = Math.max(34, t.scrollHeight) + 'px'; };

// ---- Életkerék ----
// Kör alakú kerék: a cikkek a hat terület, a kitöltöttség a pontszám (1–10). Cikkre kattintva a terület szabályai nyílnak.
function oiKerekSvg(p, meret){
    const n = OI_TER.length, R = 100, r = 52, c = 120, pont = (a, rr) => [c + rr * Math.sin(a), c - rr * Math.cos(a)];
    const cikk = (i, rr) => { const a0 = i / n * 2 * Math.PI + .02, a1 = (i + 1) / n * 2 * Math.PI - .02, nagy = a1 - a0 > Math.PI ? 1 : 0;
        const [x0, y0] = pont(a0, rr), [x1, y1] = pont(a1, rr), [x2, y2] = pont(a1, r), [x3, y3] = pont(a0, r);
        return `M${x0} ${y0}A${rr} ${rr} 0 ${nagy} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${nagy} 0 ${x3} ${y3}Z`; };
    const reszek = OI_TER.map(([k, nev], i) => { const v = p[k] > 0 ? p[k] : null, am = (i + .5) / n * 2 * Math.PI, [ix, iy] = pont(am, (R + r) / 2);
        return `<g class="szb-cikk" data-oikerek="${k}"><title>${esc(nev)}${v != null ? ': ' + v + '/10' : ''}</title><path class="hatter" d="${cikk(i, R)}"/>${v != null ? `<path class="tele" d="${cikk(i, r + (R - r) * v / 10)}"/>` : ''}
            ${v != null ? `<text x="${ix}" y="${iy + 5}"${v < 5 ? ' class="gyenge"' : ''}>${v}</text>` : `<g transform="translate(${ix - 9} ${iy - 9}) scale(.75)" class="ik">${SZB_IK[k] || ''}</g>`}</g>`; }).join('');
    const v = OI_TER.map(t => p[t[0]]).filter(x => x > 0), atlag = v.length ? v.reduce((a, x) => a + x, 0) / v.length : null;
    return `<svg class="szb-kerek" viewBox="0 0 240 240" width="${meret || 240}" height="${meret || 240}" role="img" aria-label="Életkerék">${reszek}
        <text class="kozep" x="120" y="${atlag != null ? 120 : 128}">${atlag != null ? String(atlag.toFixed(1)).replace('.', ',') : '–'}</text>${atlag != null ? '<text class="kozep-al" x="120" y="140">átlag</text>' : ''}</svg>`;
}
function oiKerekHtml(a){
    const l = a.kerek.slice().sort((x, y) => x.d.localeCompare(y.d));
    const jel = `<div class="card oi-jel"><div class="oi-jel-csik"></div><div class="oi-jel-sz">${Array.from({ length: 10 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>
        <div class="oi-jel-sz oi-jel-cim"><span>Fejlesztendő</span><span>Közepes</span><span>Erős</span></div></div>`;
    if(!l.length) return `<div class="oi-fej"><div><h2>Életkerék</h2><p>Hőtérkép – a jelenlegi állapotod (1–10)</p></div><div class="oi-fej-j"><button type="button" class="oi-hawk-g" id="oiHawkG" data-oihawk>Hawkins-skála</button>${jel}</div></div>
        <section class="card oi-intro"><div class="card-body"><p>Pontozd <b>1–10</b> között, hol tartasz most a hat életterületen, és írd mellé röviden, <b>mi indokolja</b>. Minden terület mellett ott vannak a Szabályaim pontjai – ahhoz mérd magad.
            Negyedévente érdemes újra kitölteni – így látod, merre mozdultál, és hová érdemes a következő időszakban figyelmet tenni.</p>
            <button type="button" class="btn primary" id="oiUjG" data-oiuj style="background:var(--blue);color:#fff;border-color:var(--blue);">Kitöltöm most</button></div></section>`;
    const sel = l.find(x => x.id === oiKerekSel) || l[l.length - 1], idx = l.indexOf(sel), elozo = idx > 0 ? l[idx - 1] : null;
    const p = sel.p || (sel.p = {}), ind = sel.i || (sel.i = {});
    const kit = OI_TER.filter(t => p[t[0]] > 0), atl = kit.length ? kit.reduce((s2, t) => s2 + p[t[0]], 0) / kit.length : 0;
    const atlE = elozo ? (k => k.length ? k.reduce((s2, t) => s2 + elozo.p[t[0]], 0) / k.length : 0)(OI_TER.filter(t => (elozo.p || {})[t[0]] > 0)) : 0;
    const rend = kit.slice().sort((x, y) => p[y[0]] - p[x[0]]);
    const szam = v => String(Math.round(v * 10) / 10).replace('.', ',');
    const delta = (k) => { if(!elozo || !(p[k] > 0) || !((elozo.p || {})[k] > 0)) return ''; const d = p[k] - elozo.p[k]; return d ? `<em class="oi-d ${d > 0 ? 'fel' : 'le'}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</em>` : ''; };
    const szb = PRV.szabalyok, szabok = k => szb ? szb.lista.filter(x => (szb.temak.find(t => t.id === x.t) || {}).ik === k) : [];
    const sorok = OI_TER.map(([k, nev, ik, c]) => { const n = p[k] || 0, sl = szabok(k), ny = oiSzabNyit === k && sl.length;
        return `<div class="oi-sor">
            <span class="oi-nev"><i style="color:${c}">${oiIk(SZB_IK[k] || ik)}</i><span>${esc(nev)}<small class="oi-tart">${esc(oiTart(k))}</small>${sl.length ? `<button type="button" class="oi-szab-g${ny ? ' on' : ''}" data-oiszab="${k}" aria-expanded="${!!ny}">${sl.length} szabály ${ny ? '▴' : '▾'}</button>` : ''}</span></span>
            <span class="oi-pont${n ? '' : ' ures'}" style="${n ? `--pb:${oiSzin(n)};--pf:${oiSzov(n)}` : ''}">${n || '–'}${delta(k)}</span>
            <span class="oi-sav" role="radiogroup" aria-label="${esc(nev)} – pontszám">${Array.from({ length: 10 }, (_, i) => i + 1).map(v =>
                `<button type="button" role="radio" aria-checked="${v === n}" aria-label="${v}" data-oipont="${k}|${v}" class="${v <= n ? 'on' : ''}"${v <= n ? ` style="--s:${oiSzin(n)}"` : ''}></button>`).join('')}</span>
            <span class="oi-ind"><textarea data-oiind="${k}" rows="1" maxlength="400" placeholder="Mi indokolja?">${esc(ind[k] || '')}</textarea></span>
            ${ny ? `<ol class="oi-szab-l">${sl.map(x => `<li><button type="button" data-oiszabny="${esc(x.id)}">${x.p ? '★ ' : ''}${esc(x.c)}</button></li>`).join('')}</ol>` : ''}
        </div>`; }).join('');
    return `<div class="oi-fej"><div><h2>Életkerék</h2><p>Hőtérkép – ${esc(oiDatum(sel.d))} állapot (1–10)</p></div><div class="oi-fej-j"><button type="button" class="oi-hawk-g" id="oiHawkG" data-oihawk>Hawkins-skála</button>${jel}</div></div>
        <div class="oi-felm">${l.slice(-8).map(x => `<button type="button" data-oisel="${x.id}" class="${x === sel ? 'on' : ''}">${esc(oiDatum(x.d))}</button>`).join('')}
            <button type="button" class="oi-uj" id="oiUjG" data-oiuj>+ Új felmérés</button>
            <span class="oi-jel-mini" title="Fejlesztendő → Közepes → Erős"><em>1</em><i></i><em>10</em></span></div>
        <div class="oi-hos"><section class="card oi-kerek-k">${oiKerekSvg(p)}</section>
        <div class="oi-kpi">
            <div class="card"><span>Átlag</span><b>${kit.length ? szam(atl) : '–'}<small> / 10</small></b>${elozo && atlE && kit.length ? (Math.abs(atl - atlE) < .05 ? '<em>ugyanannyi, mint az előző</em>' : `<em class="oi-d ${atl - atlE > 0 ? 'fel' : 'le'}">${atl - atlE > 0 ? '▲' : '▼'} ${szam(Math.abs(atl - atlE))} az előzőhöz</em>`) : `<em>${kit.length}/${OI_TER.length} terület kitöltve</em>`}</div>
            <div class="card"><span>Legerősebb</span><b class="kis">${rend.length ? esc(rend[0][1]) : '–'}</b>${rend.length ? `<em>${p[rend[0][0]]} pont</em>` : ''}</div>
            <div class="card"><span>Fejlesztendő</span><b class="kis">${rend.length > 1 ? esc(rend[rend.length - 1][1]) : '–'}</b>${rend.length > 1 ? `<em>${p[rend[rend.length - 1][0]]} pont</em>` : ''}</div>
        </div></div>
        <section class="card oi-tabla">
            <div class="oi-sor oi-fejsor"><span>Életterület</span><span>Pontszám (1–10)</span><span>Koppints a sávra a pontozáshoz</span><span>Mi indokolja?</span></div>
            ${sorok}
        </section>
        ${sel.m ? `<p class="oi-megj">„${esc(sel.m)}”</p>` : ''}
        <div class="oi-labl"><span>${elozo ? `Az ▲/▼ az előző (${esc(oiDatum(elozo.d))}) felméréshez képest.` : 'Negyedévente tölts ki egy újat – a kettőt itt össze is veti.'}</span>
            <button type="button" class="link" data-oitorol="${sel.id}">Felmérés törlése</button></div>`;
}

// ---- Hawkins-skála ----
function oiHawkHtml(a){
    const l = a.hawk.slice().sort((x, y) => (x.d + (x.ido || '')).localeCompare(y.d + (y.ido || '')));
    const ut = l[l.length - 1], utH = ut ? oiHawkOf(ut.sz) : null;
    const db = sz => l.filter(x => x.sz === sz).length;
    const hos = utH ? `<section class="card oi-h-hos" style="--c:${utH[5]}">
            <span class="c">Legutóbb · ${esc(oiDatum(ut.d))}${ut.ido ? ' ' + esc(ut.ido) : ''}</span>
            <b>${esc(utH[1])}<small>${esc(oiHawkErtek(utH))}</small></b>
            <span class="s">${esc(utH[2])} · ${esc(utH[3])} · ${esc(utH[4])}</span>${ut.megj ? `<p>„${esc(ut.megj)}”</p>` : ''}
            <span class="t">Hol tartasz most? Koppints a szintre a létrán.</span></section>`
        : `<section class="card oi-h-hos ures"><b>Hol tartasz most?</b><span class="s">Koppints arra a szintre a létrán, amelyik ma a legjobban leírja, honnan működsz. Nem ítélet – csak észrevétel.</span></section>`;
    // trend: az utolsó 30 bejegyzés, a függőleges tengely a szintek sorrendje (egyenletes közök)
    let graf = '';
    const pont = l.slice(-30);
    if(pont.length >= 2){
        const W = 640, H = 220, ml = 132, mr = 14, mt = 12, mb = 22, n = OI_HAWK.length;
        const Y = sz => mt + OI_HAWK.findIndex(x => x[0] === sz) / (n - 1) * (H - mt - mb);
        const X = i => ml + (pont.length === 1 ? 0 : i / (pont.length - 1)) * (W - ml - mr);
        const cimkek = [700, 500, 350, 200, 100, 20].map(sz => { const h = oiHawkOf(sz); return `<text x="${ml - 8}" y="${Y(sz) + 4}" text-anchor="end">${esc(h[1])} ${h[0] === 700 ? '700+' : h[0]}</text><line x1="${ml}" x2="${W - mr}" y1="${Y(sz)}" y2="${Y(sz)}" class="${sz === 200 ? 'hatar' : 'r'}"/>`; }).join('');
        const vonal = pont.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x.sz).toFixed(1)}`).join(' ');
        graf = `<section class="card oi-h-graf"><h4>Alakulás<span>utolsó ${pont.length} bejegyzés</span></h4>
            <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A Hawkins-szint alakulása">${cimkek}<path d="${vonal}" class="v"/>
            ${pont.map((x, i) => { const h = oiHawkOf(x.sz) || OI_HAWK[8]; return `<circle cx="${X(i).toFixed(1)}" cy="${Y(x.sz).toFixed(1)}" r="5" fill="${h[5]}"><title>${esc(oiDatum(x.d))}: ${esc(h[1])} (${esc(oiHawkErtek(h))})</title></circle>`; }).join('')}
            <text x="${ml}" y="${H - 4}">${esc(oiDatum(pont[0].d))}</text><text x="${W - mr}" y="${H - 4}" text-anchor="end">${esc(oiDatum(pont[pont.length - 1].d))}</text></svg></section>`;
    }
    const letra = OI_HAWK.map(h => { const on = utH && h[0] === utH[0], d = db(h[0]);
        return `${h[0] === 200 ? '<div class="oi-h-hatar"><span>200 – a határ: alatta kényszer (force), fölötte valódi erő (power)</span></div>' : ''}
        <button type="button" class="oi-h-sor${on ? ' on' : ''}" data-oihawk="${h[0]}" style="--c:${h[5]}">
            <span class="e">${esc(oiHawkErtek(h))}</span><span class="n"><b>${esc(h[1])}</b><em>${esc(h[2])} · ${esc(h[3])}</em></span>
            <span class="f">${esc(h[4])}</span>${on ? '<span class="te">most</span>' : d ? `<span class="db">${d}×</span>` : '<span class="db"></span>'}</button>`; }).join('');
    const tort = l.slice(-12).reverse().map(x => { const h = oiHawkOf(x.sz) || OI_HAWK[8];
        return `<div class="oi-h-tsor"><i style="background:${h[5]}"></i><span class="d">${esc(oiDatum(x.d))}${x.ido ? ' ' + esc(x.ido) : ''}</span><b>${esc(h[1])} <small>${esc(oiHawkErtek(h))}</small></b>
            <span class="m">${esc(x.megj || '')}</span><button type="button" class="oi-h-x" data-oihtorol="${x.id}" aria-label="Bejegyzés törlése">×</button></div>`; }).join('');
    return `<div class="oi-fej oi-fej-hawk"><div><p>A tudatosság térképe – honnan működsz ma?</p></div></div>
        <div class="oi-h-racs"><div>${hos}${graf}
            ${tort ? `<section class="card oi-h-tort"><h4>Bejegyzések</h4>${tort}</section>` : ''}
            <section class="card oi-h-info"><div class="card-body"><p><b>David R. Hawkins</b> tudatossági térképe 20-tól 1000-ig rendezi a belső állapotokat.
                <b>200 alatt</b> (szégyen, bűntudat, félelem, vágy, harag, büszkeség) a kényszer mozgat: energiát von el. <b>200-tól</b> (bátorság) indul az építő, valódi erő:
                elfogadás, szeretet, öröm, béke. A szint nem érték-ítélet – arra jó, hogy észrevedd, honnan döntesz, és mi visz egy szinttel feljebb.</p></div></section>
        </div><section class="card oi-h-letra">${letra}</section></div>`;
}
function oiHawkModal(sz){
    const h = oiHawkOf(sz); if(!h) return;
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pv-modal" style="max-width:460px;"><div class="modal-head"><h3><span class="oi-h-pont" style="background:${h[5]}"></span>${esc(h[1])} · ${esc(oiHawkErtek(h))}</h3><button class="modal-x" data-oix aria-label="Bezárás">&times;</button></div>
        <div class="modal-body"><p class="oi-h-mleir"><b>Érzelem:</b> ${esc(h[2])} · <b>Életszemlélet:</b> ${esc(h[3])} · <b>Folyamat:</b> ${esc(h[4])}</p>
            <label class="pv-mezo"><span>Mi tart most itt? <i>nem kötelező</i></span><textarea data-oimegj rows="3" maxlength="300" placeholder="pl. határidő-nyomás, feszült ügyfélhívás után…"></textarea></label></div>
        <div class="modal-foot"><button class="btn" data-oix>Mégse</button><button class="pv-ment" data-oihment>Rögzítés: ma itt vagyok</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-oix]')) return ov.remove();
        if(!e.target.closest('[data-oihment]')) return;
        const d = new Date();
        oiAdat.hawk.push({ id: oiId(), d: oiMaStr(), ido: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, sz, ...(ov.querySelector('[data-oimegj]').value.trim() ? { megj: ov.querySelector('[data-oimegj]').value.trim() } : {}) });
        oiMent(); ov.remove(); renderOnismeret();
    });
    setTimeout(() => { const t = ov.querySelector('textarea'); if(t && pzFinom()) t.focus(); }, 30);
}
document.addEventListener('click', e => {
    if(!e.target.closest('#page-onismeret') || !oiAdat) return;
    if(e.target.closest('[data-oihawk]') || e.target.matches('[data-oihawkbg]')){ oiHawkNyit = !!e.target.closest('.oi-hawk-g'); renderOnismeret(); return; }
    const tb = e.target.closest('[data-oitab]'); if(tb){ oiTab = tb.dataset.oitab; store.save('sf_oi_tab', oiTab); renderOnismeret(); return; }
    const pt = e.target.closest('[data-oipont]');
    if(pt){
        const [k, v] = pt.dataset.oipont.split('|');
        const l = oiAdat.kerek, sel = l.find(x => x.id === oiKerekSel) || l.slice().sort((x, y) => x.d.localeCompare(y.d)).pop(); if(!sel) return;
        (sel.p || (sel.p = {}))[k] = +v; oiMent(); renderOnismeret(); return;
    }
    if(e.target.closest('[data-oiuj]')){
        const l = oiAdat.kerek.slice().sort((x, y) => x.d.localeCompare(y.d)), ma = oiMaStr(), ut = l[l.length - 1];
        if(ut && ut.d === ma){ oiKerekSel = ut.id; renderOnismeret(); return; }
        const uj = { id: oiId(), d: ma, p: ut ? { ...(ut.p || {}) } : {}, i: {} };
        oiAdat.kerek.push(uj); oiKerekSel = uj.id; oiMent(); renderOnismeret(); return;
    }
    const sl = e.target.closest('[data-oisel]'); if(sl){ oiKerekSel = sl.dataset.oisel; renderOnismeret(); return; }
    const kc = e.target.closest('[data-oikerek]');
    if(kc){ oiSzabNyit = kc.dataset.oikerek; renderOnismeret().then(() => document.querySelector(`#page-onismeret [data-oiszab="${oiSzabNyit}"], #page-onismeret [data-oipont^="${oiSzabNyit}|"]`)?.closest('.oi-sor')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); return; }
    const sg = e.target.closest('[data-oiszab]'); if(sg){ oiSzabNyit = oiSzabNyit === sg.dataset.oiszab ? '' : sg.dataset.oiszab; renderOnismeret(); return; }
    const sn = e.target.closest('[data-oiszabny]'); if(sn){ window.sfSzabalyNyit(sn.dataset.oiszabny); return; }
    const tr = e.target.closest('[data-oitorol]');
    if(tr){ const x = oiAdat.kerek.find(y => y.id === tr.dataset.oitorol); if(!x || !confirm(`Törlöd a ${oiDatum(x.d)} felmérést?`)) return;
        oiAdat.kerek = oiAdat.kerek.filter(y => y !== x); oiKerekSel = null; oiMent(); renderOnismeret(); return; }
    const vh = e.target.closest('[data-oivho]');
    if(vh){ const n = +vh.dataset.oivho, akt = oiMaStr().slice(0, 7); oiHo = n ? oiHoLep(oiHo || akt, n) : ''; if(oiHo === akt) oiHo = ''; renderOnismeret(); return; }
    if(e.target.closest('[data-oivatvesz]')){
        const ho = oiHo || oiMaStr().slice(0, 7), el = oiVallHo(oiAdat, oiHoLep(ho, -1));
        oiAdat.vall = oiAdat.vall || {}; const h = (oiAdat.vall[ho] = oiAdat.vall[ho] || { v: {}, p: {} });
        h.v = { ...(el.v || {}) }; oiMent(); renderOnismeret(); return;
    }
    const hw = e.target.closest('[data-oihawk]'); if(hw){ oiHawkModal(+hw.dataset.oihawk); return; }
    const ht = e.target.closest('[data-oihtorol]');
    if(ht){ if(!confirm('Törlöd ezt a bejegyzést?')) return; oiAdat.hawk = oiAdat.hawk.filter(x => x.id !== ht.dataset.oihtorol); oiMent(); renderOnismeret(); }
});
document.addEventListener('input', e => { if(e.target.matches && e.target.matches('#page-onismeret textarea[data-oiind], #page-onismeret textarea[data-oivtxt]')) oiNyujt(e.target); });
// Havi vállalás szövege: elhagyáskor mentjük (Enter = kész).
document.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.matches && e.target.matches('textarea[data-oivtxt]')){ e.preventDefault(); e.target.blur(); } });
document.addEventListener('change', e => {
    if(!(e.target.matches && e.target.matches('#page-onismeret textarea[data-oivtxt]')) || !oiAdat) return;
    const ho = oiHo || oiMaStr().slice(0, 7), k = e.target.dataset.oivtxt, v = e.target.value.replace(/\s+/g, ' ').trim();
    oiAdat.vall = oiAdat.vall || {}; const h = (oiAdat.vall[ho] = oiAdat.vall[ho] || { v: {}, p: {} }); h.v = h.v || {};
    if(v) h.v[k] = v; else delete h.v[k];
    if(!Object.keys(h.v).length && !Object.keys(h.p || {}).length) delete oiAdat.vall[ho];
    oiMent(); renderOnismeret();
});
// Javaslatra kattintva a vállalás szövege lesz (ugyanaz a mentés, mint kézi beírásnál).
document.addEventListener('click', e => {
    const j = e.target.closest('#page-onismeret [data-oivjav]'); if(!j) return;
    const t = document.querySelector(`#page-onismeret textarea[data-oivtxt="${j.dataset.oivjav}"]`); if(!t) return;
    t.value = j.dataset.szov; t.dispatchEvent(new Event('change', { bubbles: true }));
});
// Napi pipa – az Önismeret rácsán, a mai gombsoron és a Ma oldal kártyáján is.
document.addEventListener('click', e => {
    const b = e.target.closest('[data-oivnap]'); if(!b || b.disabled) return;
    const [nap, k] = b.dataset.oivnap.split('|');
    oiVallValt(nap.slice(0, 7), nap, k);
    if(prvLap('onismeret')) renderOnismeret();
    const mk = document.querySelector('#privMaBody [data-mavall]');
    if(mk && PRV.onismeret){
        mk.innerHTML = oiVallMaHtml(PRV.onismeret);
        const sz = mk.closest('section').querySelector('.pv-szam'); if(sz) sz.textContent = `${mk.querySelectorAll('.oi-v-mab.on').length} / ${mk.querySelectorAll('.oi-v-mab').length}`;
    }
});
document.addEventListener('click', e => { if(e.target.closest('[data-oivugr]')){ oiTab = 'vall'; oiHo = ''; store.save('sf_oi_tab', oiTab); prvMenj('onismeret'); } });
document.addEventListener('change', e => {
    if(!(e.target.matches && e.target.matches('#page-onismeret textarea[data-oiind]')) || !oiAdat) return;
    const l = oiAdat.kerek, sel = l.find(x => x.id === oiKerekSel) || l.slice().sort((x, y) => x.d.localeCompare(y.d)).pop(); if(!sel) return;
    const k = e.target.dataset.oiind, v = e.target.value.trim();
    sel.i = sel.i || {}; if(v) sel.i[k] = v; else delete sel.i[k];
    oiMent();
});
